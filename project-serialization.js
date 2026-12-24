(function (root) {
  'use strict';

  function normalizeItem(item, fallbackColor) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) throw new Error('invalid project item');
    const numeric = ['x', 'y', 'w', 'h'].map(key => Number(item[key]));
    if (!numeric.every(Number.isFinite) ||
        Math.abs(numeric[0]) > 100000 || Math.abs(numeric[1]) > 100000 ||
        numeric[2] <= 0 || numeric[3] <= 0 ||
        numeric[2] > 100000 || numeric[3] > 100000 ||
        typeof item.name !== 'string' || item.name.length > 120) {
      throw new Error('invalid project geometry');
    }

    // Keep every imported program-specific field (including nested metadata).
    // Only the shared workspace geometry and display fields are normalized.
    return {
      ...item,
      x: numeric[0],
      y: numeric[1],
      w: numeric[2],
      h: numeric[3],
      name: item.name,
      color: typeof item.color === 'string' && /^#[0-9a-f]{6}$/i.test(item.color)
        ? item.color
        : fallbackColor,
      kind: typeof item.kind === 'string' && /^[a-z][a-z0-9-]{0,63}$/.test(item.kind)
        ? item.kind
        : 'brand'
    };
  }

  function importProject(data, fallbackName, fallbackColor) {
    if (!data || typeof data !== 'object' || Array.isArray(data) ||
        !Array.isArray(data.items) || data.items.length > 10000) {
      throw new Error('invalid project file');
    }
    const items = data.items.map(item => normalizeItem(item, fallbackColor));
    const zoomValue = Number(data.zoom) || 1;
    return {
      items,
      specialty: String(data.specialty || ''),
      program: String(data.program || ''),
      zoom: Math.min(2.2, Math.max(0.55, zoomValue)),
      name: String(data.name || fallbackName || 'مشروع دون اسم')
    };
  }

  root.LOVA_PROJECT_SERIALIZATION = Object.freeze({ importProject });
})(window);
