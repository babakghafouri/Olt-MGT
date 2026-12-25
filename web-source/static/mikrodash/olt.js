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

(() => {
  const find = id => document.getElementById(id);
  const operator = document.body.classList.contains('index');
  const clock = () => {find('tobarClock').textContent = new Date().toTimeString().slice(0,8);};
  clock();
  setInterval(clock,1000);
  const groups = document.querySelectorAll('.nav-group');
  for(const group of groups) {
    const button=group.querySelector('.nav-group-hdr');
    button.onclick=()=>button.setAttribute('aria-expanded',String(group.classList.toggle('is-open')));
  }
  function showTitle(name) {
    const item = operator ? document.querySelector('#tabs [data-tab="'+name+'"]') :
      document.querySelector('#tabs .active');
    for(const group of groups) group.classList.toggle('has-active', !!item && group.contains(item));
    find('pageTitle').textContent=item?.querySelector('.nav-label').textContent ||
      (name==='detail'?'جزئیات ONT':'اتصال به OLT');
    if(item)find('pageTitleIcon').replaceChildren(item.querySelector('svg').cloneNode(true));
    if(operator) {
      find('dashEditBtn').hidden=name!=='dashboard';
      find('gridReset').hidden=find('gridCancel').hidden=name!=='dashboard'||!dashEditing;
      find('dashRefresh').hidden=name!=='dashboard';
      find('routerSelectBtn').textContent=S.connected?S.deviceId+' ▾':'OLT ▾';
      if(S.connected)find('routerSelectBtn').textContent=find('connText').textContent.split(' ')[0]+' ▾';
    }
  }
  document.addEventListener('olt-view',e=>showTitle(e.detail));
  showTitle(document.querySelector('#tabs [aria-selected=true]')?.dataset.tab || 'dashboard');
  find('notifToggleBtn').onclick=()=>operator?setTab('alarms'):location.assign('/#alarms');

  // Keyboard navigation works in the operator, management and FTTH consoles.
  const search=document.createElement('dialog');
  search.id='commandPalette';
  search.innerHTML='<input type="search" aria-label="جست‌وجوی صفحه" placeholder="جست‌وجوی صفحه…"><div></div>';
  document.body.append(search);
  const input=search.firstChild;
  for(const link of document.querySelectorAll('#tabs a')) {
    const button=document.createElement('button');
    button.textContent=link.querySelector('.nav-label').textContent;
    button.onclick=()=>{search.close();link.click();};
    search.lastChild.append(button);
  }
  input.oninput=()=>{
    for(const btn of search.lastChild.children)
      btn.hidden=!btn.textContent.toLowerCase().includes(input.value.toLowerCase().trim());
  };
  input.onkeydown=e=>{
    if(e.key==='Enter')search.querySelector('button:not([hidden])')?.click();
    if(e.key==='ArrowDown')search.querySelector('button:not([hidden])')?.focus();
  };
  const launch=document.createElement('button');
  launch.id='searchPages';
  launch.textContent='⌘ K';
  launch.title='جست‌وجوی صفحه (Ctrl+K)';
  launch.onclick=()=>{input.value='';input.oninput();search.showModal();input.focus();};
  find('notifToggleBtn').before(launch);
  document.addEventListener('keydown',e=>{
    if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&!document.querySelector('dialog[open]')){
      e.preventDefault();launch.click();
    }
  });
  if(!operator)return;
  const dialog=find('routerDropdown'), list=find('routerDropdownList');
  const filter=find('routerDropdownSearch');
  find('routerSelectBtn').onclick=async()=>{
    filter.value='';
    list.textContent='در حال دریافت…';
    dialog.showModal();
    filter.focus();
    try {
      const {devices}=await api('/api/devices');
      list.textContent='';
      for(const d of devices) {
        const button=document.createElement('button');
        button.textContent=(d.connected?'● ':'○ ')+d.name+' · '+d.host;
        button.onclick=async()=>{
          button.disabled=true;
          try {
            if(d.connected) {
              await api('/api/select-device',{device_id:d.id});
              location.reload();
            } else {
              await refreshDevices();
              find('deviceSelect').value=d.id;
              await find('deviceSelect').onchange();
              dialog.close();
              setTab('connect');
            }
          } catch(e){dialog.close();toast(e.message,true);}
          finally {button.disabled=false;}
        };
        list.append(button);
      }
      if(!devices.length)list.textContent='دستگاهی ذخیره نشده است.';
    }catch(e){list.textContent=e.message;}
  };
  filter.oninput=()=>{
    for(const button of list.children)
      button.hidden=!button.textContent.toLowerCase().includes(filter.value.trim().toLowerCase());
  };
  new MutationObserver(()=>{
    updateDashChart();
    if(!find('viewTraffic').hidden)renderTrafficChart();
  }).observe(document.documentElement,
    {attributes:true,attributeFilter:['data-theme','data-palette']});
})();
