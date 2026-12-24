(function (root) {
  'use strict';
  // Public browser configuration only. Keep enabled=false until Supabase Auth
  // Site URL, redirect allow-list, email confirmation, and recovery templates
  // have been verified in the project dashboard.
  root.LOVA_AUTH_CONFIG = Object.freeze({
    enabled: false,
    url: 'https://leagipruoiurxmmfjnli.supabase.co',
    publishableKey: 'sb_publishable_M0-tdWe6Th1PTwKafueZIw_5DIZBBsG'
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
