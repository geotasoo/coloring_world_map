/* 지명 검색 (한반도·세계 색칠 공용)
   - 글자를 치면 그 글자로 시작하는 이름이 먼저, 그다음 글자가 들어 있는 이름을 보여요.
   - 자음만 치면 초성으로 찾아요. 예) "ㄱ" → 가·거·경…, "ㅅㅇ" → 서울·수원…
   - 결과를 누르면 onPick(item) 을 불러요. */
(function () {
  const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
  const isJamo = ch => CHO.includes(ch);
  const cho = ch => { const c = ch.charCodeAt(0) - 0xAC00; return c < 0 || c > 11171 ? ch : CHO[Math.floor(c / 588)]; };
  const norm = s => String(s).replace(/\s+/g, '');
  // 이름 name 의 위치 at 부터 q 가 맞는지 (자음 한 글자는 초성으로 비교)
  function matchAt(name, at, q) {
    for (let i = 0; i < q.length; i++) {
      const a = name[at + i]; if (a === undefined) return false;
      const b = q[i];
      if (isJamo(b) ? cho(a) !== b : a !== b) return false;
    }
    return true;
  }
  function search(items, query, limit = 300) {
    const q = norm(query).toLowerCase(); if (!q) return [];
    const pre = [], inside = [];
    for (const it of items) {
      const n = norm(it.name).toLowerCase();
      if (matchAt(n, 0, q)) pre.push(it);
      else { for (let i = 1; i < n.length; i++) if (matchAt(n, i, q)) { inside.push(it); break; } }
      if (pre.length >= limit) break;
    }
    return pre.concat(inside).slice(0, limit);
  }

  const CSS = `
  .ps-btn{display:inline-flex;align-items:center;gap:6px}
  .ps-btn svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
  .ps-panel{position:fixed;z-index:60;width:min(320px,calc(100vw - 16px));background:#fff;border:1px solid #d6dbe2;border-radius:12px;box-shadow:0 12px 32px rgba(20,30,45,.18);padding:10px;display:none;font:500 14px/1.4 system-ui,"Malgun Gothic",sans-serif;color:#1d2733}
  .ps-panel.open{display:block}
  .ps-input{width:100%;box-sizing:border-box;height:36px;border:1px solid #c9d0d9;border-radius:8px;padding:0 10px;font:inherit;outline:none}
  .ps-input:focus{border-color:#5DA9E9;box-shadow:0 0 0 3px rgba(93,169,233,.18)}
  .ps-hint{margin:6px 2px 4px;color:#6b7785;font-size:12px}
  .ps-list{margin:0;padding:0;list-style:none;max-height:min(340px,50vh);overflow:auto}
  .ps-list li{display:flex;justify-content:space-between;gap:8px;padding:7px 8px;border-radius:7px;cursor:pointer}
  .ps-list li:hover,.ps-list li.on{background:#eef5fd}
  .ps-list li small{color:#7a8594;white-space:nowrap}
  .ps-empty{padding:10px 8px;color:#7a8594}`;

  function injectCss() {
    if (document.getElementById('ps-css')) return;
    const st = document.createElement('style'); st.id = 'ps-css'; st.textContent = CSS; document.head.appendChild(st);
  }

  // opts: { after: 이 요소 뒤에 놓을 알약 버튼, placeholder: 입력창 예시, items: () => [{name, sub, ...}], onPick(item), title }
  function init(opts) {
    injectCss();
    const btn = document.createElement('button');
    btn.className = 'pill ps-btn'; btn.id = 'searchBtn';
    btn.title = opts.title || '지명 검색'; btn.setAttribute('aria-label', opts.title || '지명 검색');
    btn.innerHTML = '<svg viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m20 20-4.6-4.6"/></svg><span>찾아서 색칠하기</span>';
    opts.after.insertAdjacentElement('afterend', btn);

    const panel = document.createElement('div');
    panel.className = 'ps-panel'; panel.id = 'searchPanel';
    panel.innerHTML = '<input class="ps-input" type="search" placeholder="' + (opts.placeholder || '이름 검색') + '" autocomplete="off" spellcheck="false"><div class="ps-hint"></div><ul class="ps-list"></ul>';
    document.body.appendChild(panel);
    const input = panel.querySelector('input'), hint = panel.querySelector('.ps-hint'), list = panel.querySelector('.ps-list');
    let shown = [], sel = 0, all = null;

    function place() {
      const r = btn.getBoundingClientRect();
      panel.style.top = (r.bottom + 6) + 'px';
      panel.style.left = Math.max(8, Math.min(r.right - 320, window.innerWidth - 328)) + 'px';
    }
    function open() { all = opts.items(); place(); panel.classList.add('open'); btn.classList.add('on'); input.value = ''; render(); input.focus(); }
    function close() { panel.classList.remove('open'); btn.classList.remove('on'); }
    function pick(it) { close(); opts.onPick(it); }
    function render() {
      const q = input.value;
      shown = search(all || [], q);
      if (sel >= shown.length) sel = 0;
      hint.textContent = !norm(q) ? `${(all || []).length}개 중 찾기 · 자음만 쳐도 찾아요` : shown.length ? `${shown.length}개` + (shown.length >= 300 ? ' (처음 300개만)' : '') : '결과가 없어요';
      list.innerHTML = shown.map((it, i) => `<li data-i="${i}" class="${i === sel ? 'on' : ''}"><span>${it.name}</span>${it.sub ? `<small>${it.sub}</small>` : ''}</li>`).join('');
    }
    btn.addEventListener('click', e => { e.stopPropagation(); panel.classList.contains('open') ? close() : open(); });
    input.addEventListener('input', () => { sel = 0; render(); });
    input.addEventListener('keydown', e => {
      if (e.isComposing) return;
      if (e.key === 'ArrowDown') { sel = Math.min(sel + 1, shown.length - 1); render(); list.children[sel] && list.children[sel].scrollIntoView({ block: 'nearest' }); e.preventDefault(); }
      else if (e.key === 'ArrowUp') { sel = Math.max(sel - 1, 0); render(); list.children[sel] && list.children[sel].scrollIntoView({ block: 'nearest' }); e.preventDefault(); }
      else if (e.key === 'Enter') { if (shown[sel]) pick(shown[sel]); e.preventDefault(); }
      else if (e.key === 'Escape') close();
    });
    list.addEventListener('click', e => { const li = e.target.closest('li'); if (li) pick(shown[+li.dataset.i]); });
    document.addEventListener('pointerdown', e => { if (panel.classList.contains('open') && !panel.contains(e.target) && e.target !== btn && !btn.contains(e.target)) close(); });
    window.addEventListener('resize', () => { if (panel.classList.contains('open')) place(); });
    return { open, close };
  }

  window.PlaceSearch = { init, search };
})();
