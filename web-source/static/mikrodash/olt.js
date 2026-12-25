(() => {
  const root = document.documentElement;
  const theme = document.querySelector('#theme');
  const dialog = document.querySelector('#appearance');
  const swatches = [...dialog.querySelectorAll('.theme-swatch')];
  const picker = document.createElement('button');
  picker.type = 'button';
  picker.id = 'palette';
  picker.title = 'انتخاب تم MikroDash';
  picker.setAttribute('aria-label', picker.title);
  picker.setAttribute('aria-haspopup', 'dialog');
  theme.before(picker);
  picker.onclick = () => {
    dialog.showModal();
    dialog.querySelector('.active')?.focus();
  };
  function update() {
    const dark = root.dataset.theme === 'dark';
    theme.textContent = dark ? '☼' : '☾';
    theme.title = dark ? 'تم روشن' : 'تم تیره';
    theme.setAttribute('aria-label', theme.title);
    for (const item of swatches) {
      const current = item.dataset.mode === root.dataset.theme &&
        item.dataset.palette === (root.dataset.palette || 'default');
      item.classList.toggle('active', current);
      item.setAttribute('aria-pressed', String(current));
    }
  }
  for (const item of swatches) {
    item.onclick = () => {
      oltAppearance.apply(item.dataset.palette, item.dataset.mode);
      update();
      dialog.close();
    };
  }
  theme.onclick = () => {
    const mode = root.dataset.theme === 'dark' ? 'light' : 'dark';
    const match = swatches.find(item => item.dataset.mode === mode &&
      item.dataset.palette === root.dataset.palette);
    oltAppearance.apply(match?.dataset.palette || 'default', mode);
    update();
  };
  update();
  window.addEventListener('storage', event => {
    if (['olt.theme', 'olt.palette', null].includes(event.key)) {
      oltAppearance.restore();
      update();
    }
  });
  const rail = document.querySelector('#sidenav');
  const burger = document.querySelector('#burgerBtn');
  const overlay = document.querySelector('#navOverlay');
  const toggle = open => {
    burger.setAttribute('aria-expanded', String(open));
    rail.classList.toggle('mobile-open', open);
    overlay.classList.toggle('show', open);
    rail.inert = !open && mobile.matches;
  };
  const mobile = matchMedia('(max-width:767px)');
  mobile.onchange = () => toggle(false);
  toggle(false);
  burger.onclick = () => toggle(!rail.classList.contains('mobile-open'));
  overlay.onclick = () => toggle(false);
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && rail.classList.contains('mobile-open')) {
      toggle(false);
      burger.focus();
    }
  });
  rail.querySelectorAll('a').forEach(item => {
    item.title = item.textContent.trim();
    if (item.pathname === location.pathname && !item.hash) item.classList.add('active');
    item.addEventListener('click', () => toggle(false));
  });
})();
