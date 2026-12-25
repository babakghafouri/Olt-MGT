// Restore before loading the theme CSS so navigation never flashes a different palette.
const oltAppearance = (() => {
  const root = document.documentElement;
  function set(palette, mode) {
    root.dataset.theme = mode === 'light' ? 'light' : 'dark';
    if (palette && palette !== 'default') root.dataset.palette = palette;
    else delete root.dataset.palette;
  }
  function restore() {
    try {
      set(localStorage.getItem('olt.palette'), JSON.parse(localStorage.getItem('olt.theme')));
    } catch { set('default', 'dark'); }
  }
  function apply(palette, mode) {
    set(palette, mode);
    try {
      localStorage.setItem('olt.palette', palette);
      localStorage.setItem('olt.theme', JSON.stringify(mode));
    } catch { /* The active document still works with storage blocked. */ }
  }
  restore();
  return { apply, restore };
})();
