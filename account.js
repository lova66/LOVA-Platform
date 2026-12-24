(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const config = window.LOVA_AUTH_CONFIG;
  const status = $('accountStatus');
  const forms = $('accountForms');
  const badge = $('accountStatusBadge');
  if (!config || config.enabled !== true) {
    status.textContent = 'المصادقة قيد الإعداد ولم تُفعّل بعد. يجري استكمال مراجعة روابط تأكيد البريد والاسترداد قبل فتح التسجيل والدخول.';
    return;
  }
  if (!window.LOVA_AUTH || !config.url || !config.publishableKey) {
    status.textContent = 'تعذر تحميل إعدادات الحساب. أعد المحاولة لاحقاً.';
    return;
  }
  let auth;
  try { auth = window.LOVA_AUTH.createAuthClient(config); }
  catch (error) { status.textContent = error.message; return; }
  forms.hidden = false;
  badge.textContent = 'متاح';
  badge.classList.add('is-enabled');
  function message(value, error) {
    status.textContent = value;
    status.classList.toggle('is-error', Boolean(error));
  }
  function showTab(tab) {
    document.querySelectorAll('[data-account-tab]').forEach(button => button.classList.toggle('active', button.dataset.accountTab === tab));
    document.querySelectorAll('[data-account-panel]').forEach(panel => panel.hidden = panel.dataset.accountPanel !== tab);
  }
  document.querySelectorAll('[data-account-tab]').forEach(button => button.addEventListener('click', () => showTab(button.dataset.accountTab)));
  function values(form) { return Object.fromEntries(new FormData(form).entries()); }
  function checkPasswords(data) {
    if (data.password !== data.confirmPassword) throw new Error('كلمتا المرور غير متطابقتين.');
  }
  $('signinForm').addEventListener('submit', async event => {
    event.preventDefault();
    const data = values(event.currentTarget);
    try { await auth.signInWithPassword(data); await renderSession(); message('تم تسجيل الدخول بنجاح.'); }
    catch (error) { message(error.message, true); }
  });
  $('signupForm').addEventListener('submit', async event => {
    event.preventDefault();
    const data = values(event.currentTarget);
    try {
      checkPasswords(data);
      const result = await auth.signUp({ ...data, emailRedirectTo: window.location.origin + window.location.pathname });
      if (result.needsEmailConfirmation) message('تم استلام طلب إنشاء الحساب. افحص بريدك الإلكتروني لتأكيده قبل تسجيل الدخول.');
      else { message('تم إنشاء الحساب وتسجيل الدخول.'); await renderSession(); }
    } catch (error) { message(error.message, true); }
  });
  $('recoveryForm').addEventListener('submit', async event => {
    event.preventDefault();
    try { await auth.resetPasswordForEmail(values(event.currentTarget).email, window.location.origin + window.location.pathname); message('إذا كان البريد مسجلاً، ستصلك تعليمات الاستعادة.'); }
    catch (error) { message(error.message, true); }
  });
  $('newPasswordForm').addEventListener('submit', async event => {
    event.preventDefault();
    try { const data = values(event.currentTarget); checkPasswords(data); await auth.updatePassword(data.password); message('تم تحديث كلمة المرور. يمكنك الآن تسجيل الدخول.'); event.currentTarget.hidden = true; showTab('signin'); }
    catch (error) { message(error.message, true); }
  });
  $('signOutButton').addEventListener('click', async () => {
    try { await auth.signOut(); await renderSession(); message('تم تسجيل الخروج.'); }
    catch (error) { message(error.message, true); }
  });
  async function renderSession() {
    try {
      const session = await auth.getSession();
      $('accountSession').hidden = !session;
      document.querySelectorAll('[data-account-tab]').forEach(button => button.disabled = Boolean(session));
      if (session) {
        const user = await auth.getUser();
        $('accountUserEmail').textContent = user.email || 'حساب LOVA';
      }
    } catch (error) { message(error.message, true); }
  }
  async function initialize() {
    try {
      const callback = await auth.handleAuthCallback(window.location.href);
      if (callback && callback.type === 'recovery') {
        $('newPasswordForm').hidden = false;
        document.querySelectorAll('[data-account-panel]').forEach(panel => panel.hidden = true);
        message('تم التحقق من رابط الاستعادة. أدخل كلمة مرور جديدة.');
      } else if (callback) message('تم التحقق من رابط البريد. يمكنك تسجيل الدخول.');
    } catch (error) { message(error.message, true); }
    auth.onAuthStateChange(event => { if (event !== 'INITIAL_SESSION') renderSession(); });
    await renderSession();
  }
  initialize();
})();
