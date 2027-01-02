// 베리트365 — 누구나, 그리고 각 교회로
// 화면은 주소 끝(#/home 등)에 따라 바뀐다. 자료는 data/*.json (깃허브 액션이 날마다 새로 씀).
// 1단계: 기록은 이 기기에만 저장된다(로그인·나눔은 2단계에서 파이어베이스로).
(function () {
  'use strict';
  const $app = document.getElementById('app');
  const D = { today: null, sermon: null, churches: [] };

  // ---------- 저장(이 기기) ----------
  const store = {
    get(k, d) { try { const v = localStorage.getItem('berith.' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('berith.' + k, JSON.stringify(v)); } catch (e) { /* 사생활 보호 창 등 */ } }
  };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function toast(msg, ms = 1800) { const t = document.getElementById('toast'); t.textContent = msg; t.classList.add('show'); setTimeout(() => t.classList.remove('show'), ms); }
  function todayKey() { const d = new Date(Date.now() + 9 * 3600e3); return d.toISOString().slice(0, 10); }  // 한국 날짜
  function dateLabel(iso) { const d = new Date(iso + 'T00:00:00+09:00'); return `${d.getMonth() + 1}월 ${d.getDate()}일 ${'일월화수목금토'[d.getDay()]}요일`; }

  // ---------- 아이콘 ----------
  const I = {
    home: '<path d="M4 11l8-7 8 7v9H4z"/>',
    book: '<path d="M4 5c3-1 6-1 8 1 2-2 5-2 8-1v14c-3-1-6-1-8 1-2-2-5-2-8-1z"/><path d="M12 6v14"/>',
    mark: '<path d="M6 3h12v18l-6-4-6 4z"/>',
    church: '<path d="M12 2v6M9 5h6M5 21V12l7-4 7 4v9z"/><path d="M10 21v-5h4v5"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>', next: '<path d="M9 5l7 7-7 7"/>', back: '<path d="M15 5l-7 7 7 7"/>',
    play: '<path d="M8 5v14l11-7z"/>', pen: '<path d="M4 20l4-1 11-11-3-3L5 16z"/>',
    heart: '<path d="M12 21s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 5.5-7 10-7 10z"/>',
    check: '<path d="M5 12l5 5 9-10"/>',
    food: '<path d="M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M17 3c-2 1-3 3.5-3 7h3v11"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
    gift: '<rect x="4" y="10" width="16" height="10" rx="1.5"/><path d="M3 10h18M12 10v10M12 10c-2.6 0-4.6-.9-4.6-2.9 0-2.6 3.2-2.8 4.6 2.9zm0 0c2.6 0 4.6-.9 4.6-2.9 0-2.6-3.2-2.8-4.6 2.9z"/>',
    wheel: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.2"/><path d="M12 3v6.8M12 14.2V21M3 12h6.8M14.2 12H21M5.64 5.64l4.8 4.8M13.56 13.56l4.8 4.8M18.36 5.64l-4.8 4.8M10.44 13.56l-4.8 4.8"/>', user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',
    ext: '<path d="M14 4h6v6M20 4l-9 9M18 14v6H4V6h6"/>',
    cal: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    bible: '<path d="M6 3h11a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M11 7v7M8.5 9.5h5"/>', plus: '<path d="M12 5v14M5 12h14"/>',
    pause: '<rect x="6.5" y="5" width="3.5" height="14" rx="1"/><rect x="14" y="5" width="3.5" height="14" rx="1"/>'
  };
  const ico = (n, color, size) => `<svg class="icon" width="${size || 22}" height="${size || 22}" viewBox="0 0 24 24" fill="none" stroke="${color || 'currentColor'}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[n]}</svg>`;

  function tabbar(on) {
    // 수레바퀴 = 묵상·기도·감사·간증·전도·암송 기록 화면 (예전의 '말씀'·'기록' 자리를 하나로 합침)
    const t = [['home', '홈', 'home'], ['bible', '성경', 'bible'], ['record', '수레바퀴', 'wheel'], ['calendar', '일정', 'cal'], ['church', '나의 교회+', 'church']];
    return `<nav class="tabbar" aria-label="주 메뉴">${t.map(([r, n, i]) =>
      // 이름이 긴 메뉴(나의 교회+)는 글자가 옆으로 넘치지 않게 조금 작게
      `<a href="#/${r}" class="${on === r ? 'on' : ''}"${on === r ? ' aria-current="page"' : ''}${n.length > 4 ? ' style="font-size:11.5px;letter-spacing:-.05em"' : ''}>${ico(i)}${n}</a>`).join('')}</nav>`;
  }
  const yt = id => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
  const bibleUrl = (book, ch, ver) => `https://www.bskorea.or.kr/bible/korbibReadpage.php?version=${ver || 'SAENEW'}&book=${String(book).toLowerCase()}&chap=${ch}`;
  const watched = () => store.get('watched', {});        // { '2026-11-01': {sec, done} }

  // ---------- 화면들 ----------
  function viewStart() {
    document.body.classList.remove('paper');
    return `<section class="start">
      <svg class="rings" width="420" height="440" viewBox="0 0 420 440" aria-hidden="true">
        ${[150, 215, 285, 360].map((r, i) => `<circle cx="210" cy="490" r="${r}" fill="none" stroke="rgba(198,230,163,${[.32, .2, .12, .07][i]})"/>`).join('')}
        <circle cx="210" cy="340" r="5" fill="#C6E6A3"/></svg>
      <div style="position:relative;display:flex;flex-direction:column;align-items:center;gap:10px;text-align:center">
        <img src="images/berith-logo.png" alt="Berith planner 베리트" width="112" height="112" style="border-radius:26px;box-shadow:0 10px 30px rgba(0,0,0,.35)">
        <span class="serif" style="margin-top:6px;font-size:30px;font-weight:700;letter-spacing:.06em">베리트 365</span>
        <span class="muted" style="font-size:14px">하나님과 맺는 매일의 언약</span>
        <span style="margin-top:6px;padding:6px 14px;border-radius:16px;border:1px solid rgba(198,230,163,.45);font-size:13px;letter-spacing:.08em;color:var(--accent-hi)">누구나, 그리고 각 교회로</span>
      </div>
      <div style="position:relative;display:flex;flex-direction:column;gap:14px;text-align:center;padding-top:110px">
        <h1 style="font-weight:600">당신의 매일이<br>예배 되기를</h1>
        <p class="muted" style="margin:0;font-size:14px;line-height:1.7">교회에 다니지 않아도 괜찮습니다.<br>오늘 하루, 말씀 한 장으로 시작해 보세요.</p>
      </div>
      <div style="position:relative;display:flex;flex-direction:column;gap:12px">
        <a class="btn btn-primary" href="#/home" data-start>로그인 없이 바로 시작 ${ico('arrow', '#11281A', 18)}</a>
        <a class="btn btn-ghost" href="#/login">계정으로 로그인 · 기록 이어 쓰기</a>
        <a href="#/church" data-start style="min-height:44px;display:flex;align-items:center;justify-content:center;gap:6px;font-size:14px;color:var(--accent)">${ico('church', '#C6E6A3', 16)}우리 교회 찾아 들어가기</a>
      </div></section>`;
  }

  function viewLogin() {
    return `<main><a href="#/" class="muted" style="display:flex;align-items:center;gap:6px;min-height:44px">${ico('back')}처음으로</a>
      <h1>로그인은 곧 열립니다</h1>
      <p class="muted" style="margin:0;line-height:1.8">교회 성도 계정으로 로그인하면 휴대폰을 바꿔도 기록이 이어지고, '함께 기도해요'로 기도제목을 나눌 수 있습니다. 지금은 준비 중이라, 로그인 없이 시작하시면 이 휴대폰에 기록이 저장됩니다.</p>
      <a class="btn btn-primary" href="#/home" data-start>로그인 없이 시작하기</a></main>`;
  }

  function viewHome() {
    const t = D.today, w = watched()[todayKey()] || {};
    const pct = t ? Math.round(t.day / 365 * 100) : 0;
    return `<main>
      <div style="display:flex;justify-content:space-between;align-items:center">
        <span style="display:flex;align-items:center;gap:10px"><img src="images/berith-logo.png" alt="" width="34" height="34" style="border-radius:9px"><span class="serif" style="font-size:20px;font-weight:700;letter-spacing:.06em">베리트 365</span></span>
        <a href="#/login" aria-label="내 정보" style="width:44px;height:44px;border-radius:22px;background:var(--surface);display:flex;align-items:center;justify-content:center">${ico('user', '#A9BBA5', 20)}</a>
      </div>
      <div style="display:flex;flex-direction:column;gap:6px">
        <span style="font-size:13px;color:var(--accent)">${dateLabel(todayKey())}${t ? ` · ${t.day}일째` : ''}</span>
        <h1 style="font-weight:600">오늘도 말씀 앞에<br>머무는 시간</h1>
      </div>
      ${t ? `<div style="position:relative;display:flex;flex-direction:column;gap:10px;padding:22px 24px;border-radius:22px;background:var(--deep);overflow:hidden">
        <svg width="220" height="220" viewBox="0 0 220 220" aria-hidden="true" style="position:absolute;right:-70px;top:-70px"><circle cx="110" cy="110" r="60" fill="none" stroke="rgba(238,244,234,.22)"/><circle cx="110" cy="110" r="90" fill="none" stroke="rgba(238,244,234,.14)"/><circle cx="110" cy="110" r="108" fill="none" stroke="rgba(238,244,234,.08)"/></svg>
        <span style="font-size:12px;letter-spacing:.22em;font-weight:700;color:var(--accent-hi)">오늘의 베리트 · ${t.day}일째</span>
        <span class="serif" style="font-size:25px;font-weight:700">${esc(t.range)}</span>
      </div>
      <div style="display:flex;flex-direction:column;gap:10px">
        <div class="video" id="vbox">
          <img src="${yt(t.video)}" alt="">
          <button class="play" id="vplay" aria-label="오늘의 말씀 영상 재생"><span>${ico('play', '#C6E6A3', 24)}</span></button>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;font-size:12px">
          <span class="muted">유튜브 베리트365</span>
          <span id="vstate">${w.done ? `<span class="done" style="color:var(--accent)">${ico('check', '#C6E6A3', 14)}시청 완료</span>` : '<span class="muted">70% 넘게 보면 완료로 표시됩니다</span>'}</span>
        </div>
      </div>
      <div style="display:flex;flex-direction:column;gap:10px">
        <span style="font-size:13px;font-weight:700;color:var(--accent)">오늘 읽을 말씀 · 개역한글</span>
        ${dayItems(t).map(({ b, c }) => `<a class="chap" href="#/bible/${b.code}/${c}" style="background:var(--surface);border-color:rgba(238,244,234,.12);color:var(--text)">${esc(b.name)} ${c}${b.code === 'psa' ? '편' : '장'} <span style="display:flex;align-items:center;gap:6px;font-family:var(--sans);font-size:12px;color:var(--muted)">읽기 ${ico('next', '#A9BBA5', 16)}</span></a>`).join('')}
        <span class="muted" style="font-size:12px;line-height:1.6">누르면 앱 안의 성경(개역한글)에서 그 장이 바로 열립니다.</span>
      </div>` : `<div class="card muted">오늘의 말씀을 불러오는 중입니다…</div>`}
      ${t ? `<div class="card" style="display:flex;flex-direction:column;gap:10px">
        <div style="display:flex;justify-content:space-between;font-size:13px"><span class="muted">일 년 성경 통독</span><b>${t.day} / 365</b></div>
        <div class="bar"><i style="width:${pct}%"></i></div>
        <span class="muted" style="font-size:12px">${t.dleft != null ? `완주까지 D-${t.dleft} · ` : ''}오늘부터 시작해도 함께 걸어요</span>
      </div>` : ''}
      <a href="#/record" class="outline" style="display:flex;align-items:center;gap:14px">${ico('wheel', '#C6E6A3')}<span style="flex:1;display:flex;flex-direction:column;gap:4px"><span style="font-size:15px;font-weight:500">수레바퀴</span><span class="muted" style="font-size:12px">묵상 · 기도 · 감사 · 간증 · 전도 · 암송 기록</span></span>${ico('next', '#A9BBA5', 18)}</a>
    </main>${tabbar('home')}`;
  }

  const TYPES = ['성경읽기', '묵상', '암송', '기도', '전도', '감사'];   // 수레바퀴 메뉴 차례 (예전 '간증' 글은 목록에 그대로 남는다)
  const SHARE = [['me', '나에게', '나만 보기'], ['church', '우리 교회에게', '교회 식구와'], ['all', '모두에게', '누구나 함께']];
  const SHARE_NAME = { me: '나에게', church: '우리 교회에게', all: '모두에게' };
  // ---------- 기록 목록: 한 줄(바)로 제목만 보이고, 누르면 펼쳐져 내용과 '수정'·'저장'이 나온다 ----------
  let recOpen = -1, recEdit = false;   // 펼친 글(저장된 차례 번호)과 고치는 중인지
  function recList() {
    const view = store.get('rview', 'me'), recs = store.get('records', []);
    // 내 기록 = 내가 쓴 모든 글, 우리 교회 = 교회·모두로 올린 글, 모두 = 모두로 올린 글
    const shown = recs.map((r, i) => ({ r, i })).reverse().filter(({ r }) => view === 'me' || (view === 'church' ? r.share === 'church' || r.share === 'all' : r.share === 'all')).slice(0, 20);
    if (!shown.length) return '<p class="muted" style="margin:0;font-size:17px">아직 올린 글이 없습니다.</p>';
    return shown.map(({ r, i }) => {
      const open = i === recOpen, title = r.verse || r.note.split('\n')[0];
      return `<div style="border-radius:14px;border:1px solid ${open ? '#CFAE67' : 'rgba(238,244,234,.12)'};background:var(--surface);overflow:hidden">
        <button data-rec="${i}" aria-expanded="${open}" style="display:flex;align-items:center;gap:10px;width:100%;min-height:52px;padding:8px 12px;border:0;background:none;color:var(--text);text-align:left">
          <span style="flex-shrink:0;height:24px;padding:0 10px;border-radius:12px;background:var(--bg);color:var(--accent);font-size:14px;display:flex;align-items:center">${esc(r.type)}</span>
          <span style="flex:1;min-width:0;font-size:14px;font-weight:400;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(title)}</span>
          <span class="muted" style="flex-shrink:0;font-size:14px">${esc(r.date.slice(5))}</span>
          <span style="flex-shrink:0;display:flex;transform:rotate(${open ? 90 : 0}deg)">${ico('next', '#9DB3A1', 16)}</span>
        </button>
        ${open ? `<div style="display:flex;flex-direction:column;gap:10px;padding:4px 12px 12px">
          <span class="muted" style="font-size:14px">${esc(r.date)}${r.range ? ' · ' + esc(r.range) : ''} · ${esc(SHARE_NAME[r.share || 'me'])}</span>
          ${recEdit ? `<label style="position:absolute;width:1px;height:1px;overflow:hidden" for="rectitle">제목</label><input type="text" autocomplete="off" id="rectitle" value="${esc(r.verse || '')}" placeholder="제목" style="padding:8px 12px;font-size:14px;line-height:1.6;background:var(--bg)">
            <label style="position:absolute;width:1px;height:1px;overflow:hidden" for="recnote">내용</label><textarea autocomplete="off" id="recnote" style="min-height:200px;font-size:14px;background:var(--bg)">${esc(r.note)}</textarea>`
            : `<span id="recbody" style="font-size:14px;line-height:1.75;white-space:pre-wrap">${esc(r.note)}</span>`}
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
            <button data-recedit class="chip gchip${recEdit ? ' on' : ''}" aria-pressed="${recEdit}" style="height:36px;font-size:14px">수정</button>
            <button data-recsave class="chip gchip" style="height:36px;font-size:14px">저장</button>
          </div>
        </div>` : ''}
      </div>`;
    }).join('');
  }
  const NOTE_LABEL = { 성경읽기: '읽은 말씀', 기도: '나의 기도제목', 감사: '오늘의 감사', 간증: '나의 간증', 전도: '전도한 이야기', 암송: '암송한 말씀' };
  const TYPE_SHORT = { 성경읽기: '읽기' };   // 날짜별 표의 좁은 칸에 쓰는 짧은 이름
  const NOTE_HINT = { 성경읽기: '오늘 읽은 말씀과 마음에 남은 구절을 적어 보세요.', 묵상: '말씀을 붙여 넣으시고 묵상한 내용을 적어 보세요.', 전도: '누구에게 어떻게 복음을 전했는지 적어 보세요.', 암송: '외운 말씀을 적어 보세요.' };
  // 날짜별 체크표: 최근 14일 동안 어느 날 무엇을 기록했는지 한눈에 본다 (내가 쓴 모든 글 기준)
  function recChecks() {
    const by = {}; store.get('records', []).forEach(r => { (by[r.date] = by[r.date] || new Set()).add(r.type); });
    const [y, m, d] = todayKey().split('-').map(Number), rows = [];
    for (let i = 0; i < 14; i++) rows.push(new Date(Date.UTC(y, m - 1, d - i)).toISOString().slice(0, 10));
    const cols = `grid-template-columns:76px repeat(${TYPES.length},1fr)`;
    const mark = on => on ? `<span style="width:24px;height:24px;border-radius:12px;background:var(--accent);display:flex;align-items:center;justify-content:center">${ico('check', '#11281A', 15)}</span>`
      : '<span style="width:7px;height:7px;border-radius:4px;background:rgba(238,244,234,.16)"></span>';
    return `<div style="display:flex;flex-direction:column;gap:8px">
        <div style="display:flex;justify-content:space-between;align-items:baseline"><span class="lab">날짜별 기록</span><span class="muted" style="font-size:13px">최근 14일</span></div>
        <div role="table" aria-label="날짜별 기록 체크표" style="border-radius:14px;border:1px solid rgba(238,244,234,.12);background:var(--surface);overflow:hidden">
          <div role="row" style="display:grid;${cols};align-items:center;height:38px;background:rgba(0,0,0,.18);color:var(--accent);font-size:14px;font-weight:700;text-align:center">
            <span role="columnheader" style="text-align:left;padding-left:12px">날짜</span>${TYPES.map(x => `<span role="columnheader">${TYPE_SHORT[x] || x}</span>`).join('')}</div>
          ${rows.map((k, i) => { const set = by[k] || new Set(), dt = new Date(k + 'T00:00:00+09:00');
            return `<div role="row" style="display:grid;${cols};align-items:center;height:36px;border-top:1px solid rgba(238,244,234,.07);${i ? '' : 'background:rgba(198,230,163,.10)'}">
              <span role="rowheader" style="padding-left:12px;font-size:14px;${i ? 'color:var(--muted)' : 'color:var(--accent);font-weight:700'};white-space:nowrap">${Number(k.slice(5, 7))}/${Number(k.slice(8))} ${'일월화수목금토'[dt.getDay()]}</span>
              ${TYPES.map(x => `<span role="cell" aria-label="${x} ${set.has(x) ? '기록함' : '없음'}" style="display:flex;justify-content:center">${mark(set.has(x))}</span>`).join('')}</div>`; }).join('')}
        </div>
      </div>`;
  }
  function viewRecord() {
    const t = D.today, type = TYPES.includes(store.get('rtype', '묵상')) ? store.get('rtype', '묵상') : '묵상', view = store.get('rview', 'me');
    return `<main class="recbig" style="gap:20px">
      <div style="display:flex;flex-direction:column;gap:6px">
        <span class="eyebrow">${t ? esc(t.range) : ''}</span>
        <h1>나의 베리트</h1>
        <span class="muted" style="font-size:17px;line-height:1.6">오늘 말씀 앞에서 받은 마음을 기록해 보세요.</span>
      </div>
      <div role="tablist" aria-label="기록 종류" style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px 8px">
        ${TYPES.map(x => `<button role="tab" aria-selected="${x === type}" data-type="${x}" style="height:50px;border-radius:14px;font-size:17px;${x === type ? 'border:1px solid var(--accent);background:var(--accent);color:var(--bg);font-weight:700' : 'border:1px solid rgba(238,244,234,.22);background:var(--surface);color:var(--text)'}">${x}</button>`).join('')}
      </div>
      <div style="display:flex;flex-direction:column;gap:8px"><label class="lab" for="verse">제목</label>
        <input type="text" autocomplete="off" id="verse" style="padding:8px 14px;font-size:18px;line-height:1.6"></div>
      <div style="display:flex;flex-direction:column;gap:8px"><label class="lab" for="note">${NOTE_LABEL[type] || '하나님이 주신 말씀'}</label>
        <div style="position:relative;margin:0 -16px">
          <textarea autocomplete="off" id="note" style="min-height:max(260px,46vh);padding:14px 16px 84px;resize:none"${NOTE_HINT[type] ? ` placeholder="${NOTE_HINT[type]}"` : ''}></textarea>
          <button data-save="me" class="gsave" aria-label="저장" style="position:absolute;right:12px;bottom:14px;width:66px;height:66px;border-radius:33px;border-width:2.5px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px"><span style="font-size:22px;font-weight:800;line-height:1.15">저장</span><span style="font-size:12px;font-weight:700;line-height:1.1">Save</span></button>
        </div></div>
      <span id="savenote" class="muted" style="font-size:16px;margin-top:-14px;text-align:center">저장한 글은 나만 볼 수 있습니다.</span>
      <div style="display:flex;flex-direction:column;gap:8px">
        <span class="lab">나누면서 저장</span>
        <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:8px">
          ${SHARE.slice(1).map(([v, n, d]) => `<button data-save="${v}" style="min-height:52px;border-radius:16px;border:1px solid rgba(198,230,163,.45);background:var(--surface);color:var(--text);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;font-size:15px;font-weight:600">${n}<span style="font-size:12px;font-weight:400;opacity:.8">${d}</span></button>`).join('')}
        </div>
      </div>
      ${recChecks()}
      <div role="tablist" aria-label="기록 보기" class="chips" style="margin-top:6px">
        ${SHARE.map(([v, n]) => `<button class="chip${v === view ? ' on' : ''}" role="tab" aria-selected="${v === view}" data-rview="${v}">${v === 'me' ? '내 기록' : v === 'church' ? '우리 교회 나눔' : '모두의 나눔'}</button>`).join('')}
      </div>
      ${view !== 'me' ? `<span class="muted" style="font-size:16px;line-height:1.6">로그인 기능이 열리면 이곳에 ${view === 'church' ? '새암교회 식구들' : '베리트365를 쓰는 모든 분들'}의 나눔이 함께 올라옵니다. 지금은 이 휴대폰에서 올린 글만 보입니다.</span>` : ''}
      <div id="reclist" style="display:flex;flex-direction:column;gap:8px">${recList()}</div>
    </main>${tabbar('record')}`;
  }

  // ---------- 성경: 개역한글 본문(저작권 기간 끝남 — data/bible/krv/*.json)을 앱 안에서 읽고, 다른 번역은 대한성서공회로 연결 ----------
  const BOOKS = ('gen 창세기 50|exo 출애굽기 40|lev 레위기 27|num 민수기 36|deu 신명기 34|jos 여호수아 24|jdg 사사기 21|rut 룻기 4|1sa 사무엘상 31|2sa 사무엘하 24|1ki 열왕기상 22|2ki 열왕기하 25|1ch 역대상 29|2ch 역대하 36|ezr 에스라 10|neh 느헤미야 13|est 에스더 10|job 욥기 42|psa 시편 150|pro 잠언 31|ecc 전도서 12|sng 아가 8|isa 이사야 66|jer 예레미야 52|lam 예레미야애가 5|ezk 에스겔 48|dan 다니엘 12|hos 호세아 14|jol 요엘 3|amo 아모스 9|oba 오바댜 1|jnh 요나 4|mic 미가 7|nam 나훔 3|hab 하박국 3|zep 스바냐 3|hag 학개 2|zec 스가랴 14|mal 말라기 4|'
    + 'mat 마태복음 28|mrk 마가복음 16|luk 누가복음 24|jhn 요한복음 21|act 사도행전 28|rom 로마서 16|1co 고린도전서 16|2co 고린도후서 13|gal 갈라디아서 6|eph 에베소서 6|php 빌립보서 4|col 골로새서 4|1th 데살로니가전서 5|2th 데살로니가후서 3|1ti 디모데전서 6|2ti 디모데후서 4|tit 디도서 3|phm 빌레몬서 1|heb 히브리서 13|jas 야고보서 5|1pe 베드로전서 5|2pe 베드로후서 3|1jn 요한일서 5|2jn 요한이서 1|3jn 요한삼서 1|jud 유다서 1|rev 요한계시록 22')
    .split('|').map(s => { const [code, name, n] = s.split(' '); return { code, name, n: Number(n) }; });
  const VERSIONS = [['SAENEW', '새번역'], ['GAE', '개역개정'], ['COGNEW', '공동번역 개정'], ['SAE', '표준새번역'], ['CEV', 'CEV 영어']];
  const bibleCache = {};
  // ---------- 오늘의 말씀 = 베리트 묵상 범위: 범위 글자("요한계시록 15-16장", "요이, 요삼, 유다서")에서 책과 장을 읽어 낸다 ----------
  const ABBR = '창 출 레 민 신 수 삿 룻 삼상 삼하 왕상 왕하 대상 대하 스 느 에 욥 시 잠 전 아 사 렘 애 겔 단 호 욜 암 옵 욘 미 나 합 습 학 슥 말 마 막 눅 요 행 롬 고전 고후 갈 엡 빌 골 살전 살후 딤전 딤후 딛 몬 히 약 벧전 벧후 요일 요이 요삼 유 계'.split(' ');
  function findBook(name) {
    name = name.replace(/\s/g, ''); const bare = x => x.replace(/[서기]$/, '');
    return BOOKS.find(b => b.name === name) || BOOKS[ABBR.indexOf(name)] || BOOKS.find(b => bare(b.name) === bare(name)) || null;
  }
  function rangeItems(range) {   // → [{ b: 책, c: 장 }, …]  읽어 내지 못하면 빈 목록
    const items = []; let book = null;
    for (const part of String(range || '').split(/[,·ㆍ]/)) {
      const m = part.trim().match(/^(.*?)\s*(?:(\d+)\s*(?:[-~–]\s*(\d+))?\s*(?:장|편)?)?$/);
      if (!m) return [];
      if (m[1].trim()) book = findBook(m[1]);
      if (!book) return [];
      const a = m[2] ? Number(m[2]) : 1, z = m[3] ? Number(m[3]) : m[2] ? a : book.n;   // 장 번호가 없으면 그 책 전체
      if (a < 1 || z < a || z > book.n) return [];
      for (let c = a; c <= z; c++) items.push({ b: book, c });
    }
    return items;
  }
  function normDay(t) {   // 책·장 번호를 범위 글자에 맞춘다 — 자료의 번호가 비었거나 달라도 범위가 기준이다
    if (!t || !t.range) return t;
    const items = rangeItems(t.range);
    if (items.length) { const own = items.filter(x => x.b === items[0].b); t.items = items; t.book = items[0].b.code; t.start = own[0].c; t.end = own[own.length - 1].c; }
    return t;
  }
  function dayItems(t) {   // 그날 읽을 장 목록 (범위를 읽어 내지 못했으면 자료의 책·장 번호로)
    if (t.items && t.items.length) return t.items;
    const b = BOOKS.find(x => x.code === String(t.book).toLowerCase()), r = [];
    if (b) for (let c = t.start; c >= 1 && c <= t.end && c <= b.n; c++) r.push({ b, c });
    return r;
  }
  const EASY_BOOKS = ['gen', 'exo', 'lev', 'num', 'deu', 'jos', 'jdg', 'rut', '1sa', '2sa', '1ki', '2ki', '1ch', '2ch', 'ezr', 'neh', 'est', 'job', 'psa', 'pro', 'ecc', 'sng', 'isa', 'jer', 'lam', 'ezk', 'dan', 'hos', 'jol', 'amo', 'oba', 'jnh', 'mic', 'nam', 'hab', 'zep', 'hag', 'zec', 'mal', 'mat', 'mrk', 'luk', 'jhn', 'act', 'rom', '1co', '2co', 'gal', 'eph', 'php', 'col', '1th', '2th', '1ti', '2ti', 'tit', 'phm', 'heb', 'jas', '1pe', '2pe', '1jn', '2jn', '3jn', 'jud', 'rev'];   // 「오늘의 말로 풀어 읽기」가 준비된 책 (data/bible/easy/<책>.json)
  function bibleSpot() {   // 처음엔 오늘 읽을 본문, 그다음엔 마지막으로 본 곳
    const t = D.today, def = t ? { book: String(t.book).toLowerCase(), chap: t.start, view: 'read' } : { book: 'gen', chap: 1, view: 'books' };
    const s = Object.assign({}, def, store.get('bible', {})), b = BOOKS.find(x => x.code === s.book) || BOOKS[0];
    return { b, chap: Math.min(Math.max(1, s.chap), b.n), view: s.view || 'read', nt: s.nt != null ? s.nt : BOOKS.indexOf(b) >= 39, verse: s.verse || 0 };
  }
  const setBible = o => store.set('bible', Object.assign({}, store.get('bible', {}), o));
  // ---------- 성경 낱말 검색: 개역한글과 「오늘의 말로」를 함께 찾는다 ----------
  // 찾을 곳(전체·구약·신약·지금 책)의 책만 그때 불러온다. 여러 낱말을 띄어 쓰면 모두 들어 있는 절을 찾는다.
  const bs = { q: '', scope: 'all', ver: 'both', res: null, busy: false, prog: '', shown: 100, run: 0, from: 'read', failed: 0 };
  function searchBooks() {
    return bs.scope === 'ot' ? BOOKS.slice(0, 39) : bs.scope === 'nt' ? BOOKS.slice(39) : bs.scope === 'book' ? [bibleSpot().b] : BOOKS;
  }
  function searchResults() {
    if (bs.busy) return `<p class="muted" style="margin:0;font-size:14px">성경을 불러오며 찾는 중입니다… ${esc(bs.prog)}</p>`;
    if (!bs.res) return '<p class="muted" style="margin:0;font-size:13px;line-height:1.7">낱말을 적고 검색을 누르세요. 낱말을 띄어 여러 개 적으면 모두 들어 있는 절을 찾습니다.</p>';
    const words = bs.q.split(/\s+/).filter(Boolean), rx = new RegExp('(' + words.map(w => esc(w).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')', 'g');
    const hl = t => esc(t).replace(rx, '<mark style="background:rgba(198,230,163,.38);color:inherit;border-radius:3px;padding:0 1px">$1</mark>');
    const head = `<p style="margin:0;font-size:14px"><b style="color:var(--accent)">'${esc(bs.q)}'</b> · 모두 ${bs.res.length.toLocaleString()}절${bs.failed ? ` <span class="muted">(불러오지 못한 책 ${bs.failed}개는 빠졌습니다)</span>` : ''}</p>`;
    if (!bs.res.length) return head + '<p class="muted" style="margin:0;font-size:14px">찾은 절이 없습니다. 찾을 곳이나 낱말을 바꿔 보세요.</p>';
    return head + bs.res.slice(0, bs.shown).map(r => `<button data-bshit="${r.b.code}:${r.c}:${r.v}" style="display:flex;flex-direction:column;gap:6px;width:100%;padding:12px 14px;border-radius:14px;border:1px solid rgba(238,244,234,.12);background:var(--surface);color:var(--text);text-align:left">
        <span style="font-size:13px;font-weight:700;color:var(--accent)">${esc(r.b.name)} ${r.c}:${r.v}</span>
        ${r.krv ? `<span class="serif" style="font-size:15px;line-height:1.7">${hl(r.krv)}</span>` : ''}
        ${r.easy ? `<span style="font-size:14px;line-height:1.7;color:var(--soft);padding-left:10px;border-left:3px solid #9FD07A">${hl(r.easy)}</span>` : ''}
      </button>`).join('') + (bs.res.length > bs.shown ? `<button id="bsmore" class="btn btn-ghost" style="min-height:48px;font-size:14px">더 보기 (남은 ${(bs.res.length - bs.shown).toLocaleString()}절)</button>` : '');
  }
  function searchPaint() { const box = document.getElementById('bsres'); if (box) box.innerHTML = searchResults(); }
  async function runSearch() {
    const inp = document.getElementById('bsq'); if (inp) { bs.q = inp.value.trim().replace(/\s+/g, ' '); inp.blur(); }
    const words = bs.q.split(' ').filter(Boolean);
    if (bs.q.replace(/\s/g, '').length < 2) { toast('두 글자 이상 적어 주세요'); return; }
    const books = searchBooks(), run = ++bs.run, need = [];
    books.forEach(b => {
      if (bs.ver !== 'easy' && !bibleCache[b.code]) need.push([b.code, `data/bible/krv/${b.code}.json`]);
      if (bs.ver !== 'krv' && EASY_BOOKS.includes(b.code) && !bibleCache['easy:' + b.code]) need.push(['easy:' + b.code, `data/bible/easy/${b.code}.json`]);
    });
    bs.busy = true; bs.res = null; bs.failed = 0; bs.prog = need.length ? `0/${need.length}` : ''; searchPaint();
    let next = 0, done = 0;
    const worker = async () => {   // 여섯 개씩 나란히 받는다
      while (next < need.length && bs.run === run) {
        const [key, url] = need[next++];
        try { const r = await fetch(url); if (!r.ok) throw 0; bibleCache[key] = await r.json(); } catch (e) { bs.failed++; }
        done++; if (bs.run === run) { bs.prog = `${done}/${need.length}`; searchPaint(); }
      }
    };
    await Promise.all(Array.from({ length: 6 }, worker));
    if (bs.run !== run) return;   // 그 사이 다른 검색을 시작했다
    const res = [];
    for (const b of books) {
      const k = bs.ver !== 'easy' ? bibleCache[b.code] : null, e = bs.ver !== 'krv' ? bibleCache['easy:' + b.code] : null;
      for (let c = 0; c < b.n; c++) {
        const kv = k ? k.chapters[c] || [] : [], ev = e ? e.chapters[c] || [] : [];
        for (let v = 0, n = Math.max(kv.length, ev.length); v < n; v++) {
          const hk = kv[v] && words.every(w => kv[v].includes(w)), he = ev[v] && words.every(w => ev[v].includes(w));
          if (hk || he) res.push({ b, c: c + 1, v: v + 1, krv: hk ? kv[v] : '', easy: he ? ev[v] : '' });
        }
      }
    }
    bs.res = res; bs.busy = false; bs.shown = 100; searchPaint();
  }
  function viewBible() {
    const { b, chap, view, nt, verse } = bibleSpot();
    const chip = (on, attrs, label) => `<button class="chip${on ? ' on' : ''}" ${attrs}>${label}</button>`;
    const head = (title, back) => `<div style="display:flex;align-items:center;gap:8px">
        ${back ? `<button ${back} aria-label="뒤로" style="width:44px;height:44px;flex-shrink:0;border-radius:22px;border:1px solid rgba(238,244,234,.14);background:none;display:flex;align-items:center;justify-content:center">${ico('back', '#EEF4EA', 18)}</button>` : ''}
        <h1 style="font-size:22px;flex:1;min-width:0">${title}</h1><span class="muted" style="font-size:12px;flex-shrink:0">개역한글</span>
        ${view === 'search' ? '' : `<button data-bview="search" aria-label="성경 낱말 검색" style="width:44px;height:44px;flex-shrink:0;border-radius:22px;border:1px solid rgba(198,230,163,.5);background:none;display:flex;align-items:center;justify-content:center">${ico('search', '#C6E6A3', 20)}</button>`}</div>`;
    // 오른쪽: 같은 곳을 다른 번역으로 (대한성서공회 누리집)
    const others = `<div style="display:flex;flex-wrap:wrap;gap:6px;justify-content:flex-end;align-items:center">
        <span class="muted" style="font-size:11px">다른 번역</span>
        ${VERSIONS.map(([v, n]) => `<a href="${bibleUrl(b.code, chap, v)}" target="_blank" rel="noopener" style="height:30px;padding:0 11px;border-radius:15px;border:1px solid rgba(198,230,163,.45);color:var(--accent);font-size:12px;display:flex;align-items:center">${n}</a>`).join('')}</div>`;
    if (view === 'search') {
      return `<main style="gap:14px">${head('성경 검색', `data-bview="${bs.from}"`)}
        <div style="display:flex;gap:8px">
          <input type="text" id="bsq" value="${esc(bs.q)}" placeholder="찾을 낱말 (예: 사랑, 믿음 소망)" autocomplete="off" enterkeyhint="search" aria-label="찾을 낱말" style="flex:1;min-width:0;padding:10px 14px;font-size:16px;font-family:var(--sans)">
          <button id="bsgo" class="btn btn-primary" style="min-height:48px;padding:0 18px;font-size:15px;flex-shrink:0">검색</button>
        </div>
        <div class="chips" role="group" aria-label="찾을 곳">${[['all', '성경 전체'], ['ot', '구약'], ['nt', '신약'], ['book', b.name]].map(([v, n]) => chip(bs.scope === v, `data-bsscope="${v}" aria-pressed="${bs.scope === v}"`, n)).join('')}</div>
        <div class="chips" role="group" aria-label="찾을 글">${[['both', '개역한글 + 오늘의 말로'], ['krv', '개역한글'], ['easy', '오늘의 말로']].map(([v, n]) => chip(bs.ver === v, `data-bsver="${v}" aria-pressed="${bs.ver === v}"`, n)).join('')}</div>
        <div id="bsres" style="display:flex;flex-direction:column;gap:10px">${searchResults()}</div>
      </main>${tabbar('bible')}`;
    }
    if (view === 'books') {
      const list = nt ? BOOKS.slice(39) : BOOKS.slice(0, 39);
      return `<main style="gap:16px">${head('성경')}
        <div class="chips" role="tablist" aria-label="구약 신약">${chip(!nt, 'data-bnt="0" role="tab"', '구약 39권')}${chip(nt, 'data-bnt="1" role="tab"', '신약 27권')}</div>
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px">${list.map(x => `<button data-bbook="${x.code}" style="min-height:48px;border-radius:12px;border:0;background:${x === b ? 'var(--deep)' : 'var(--surface)'};color:var(--text);font-size:14px">${x.name}</button>`).join('')}</div>
      </main>${tabbar('bible')}`;
    }
    if (view === 'chapters') {
      return `<main style="gap:16px">${head(b.name, 'data-bview="books"')}
        <span class="muted" style="font-size:13px">장을 고르세요 · 모두 ${b.n}장</span>
        <div style="display:grid;grid-template-columns:repeat(6,1fr);gap:8px">${Array.from({ length: b.n }, (_, k) => `<button data-bchap="${k + 1}" style="height:46px;border-radius:12px;border:0;background:${k + 1 === chap ? 'var(--deep)' : 'var(--surface)'};color:var(--text);font-size:14px">${k + 1}</button>`).join('')}</div>
      </main>${tabbar('bible')}`;
    }
    const data = bibleCache[b.code];
    if (!data) {
      fetch(`data/bible/krv/${b.code}.json`).then(r => r.json()).then(j => { bibleCache[b.code] = j; if (location.hash === '#/bible') route(); }).catch(() => toast('성경을 불러오지 못했습니다'));
    }
    const vs = data ? data.chapters[chap - 1] || [] : [];
    // 「오늘의 말로 풀어 읽기」가 있는 책이면 함께 보기 / 개역한글 / 오늘의 말로 를 고른다
    const hasEasy = EASY_BOOKS.includes(b.code), easyKey = 'easy:' + b.code;
    if (hasEasy && !bibleCache[easyKey]) {
      fetch(`data/bible/easy/${b.code}.json`).then(r => r.json()).then(j => { bibleCache[easyKey] = j; if (location.hash === '#/bible') route(); }).catch(() => {});
    }
    const ez = hasEasy && bibleCache[easyKey] ? bibleCache[easyKey].chapters[chap - 1] || [] : [];
    const mode = hasEasy ? store.get('bmode', 'both') : 'krv';
    const verseHtml = (t, k) => {
      const e = ez[k] || '';
      const krv = `<span>${esc(t)}</span>`, easy = `<span style="font-family:var(--sans);font-size:16px;line-height:1.8;color:#2D5A3A">${esc(e)}</span>`;
      if (mode === 'easy' && e) return easy;
      if (mode === 'both' && e) return `${krv}<span style="display:block;margin-top:6px;padding-left:10px;border-left:3px solid #9FD07A">${easy}</span>`;
      return krv;
    };
    return `<main style="gap:14px">${head(`${b.name} ${chap}장`, 'data-bview="chapters"')}
      ${bs.res ? `<button data-bview="search" class="chip" style="align-self:flex-start;display:flex;align-items:center;gap:6px;border-color:rgba(198,230,163,.5);color:var(--accent)">${ico('back', '#C6E6A3', 14)}'${esc(bs.q)}' 검색 결과로</button>` : ''}
      ${others}
      ${hasEasy ? `<div class="chips" role="tablist" aria-label="보는 방식">${[['both', '함께 보기'], ['krv', '개역한글'], ['easy', '오늘의 말로']].map(([m, n]) => chip(m === mode, `data-bmode="${m}" role="tab" aria-selected="${m === mode}"`, n)).join('')}</div>
      ${mode !== 'krv' ? '<span class="muted" style="font-size:11px;margin-top:-6px">오늘의 말로 풀어 읽기 — 성경 번역이 아니라, 개역한글을 오늘의 말로 풀어 이해를 돕는 글이에요.</span>' : ''}` : ''}
      ${ttsBar()}
      ${vs.length ? `<div style="display:flex;gap:6px;overflow-x:auto;padding-bottom:4px;-webkit-overflow-scrolling:touch" aria-label="절로 가기">${vs.map((_, k) => `<button data-bverse="${k + 1}" style="flex-shrink:0;min-width:40px;height:36px;border-radius:18px;border:1px solid rgba(238,244,234,.16);background:${k + 1 === verse ? 'var(--accent)' : 'none'};color:${k + 1 === verse ? 'var(--bg)' : 'var(--soft)'};font-size:13px">${k + 1}절</button>`).join('')}</div>` : ''}
      <article style="display:flex;flex-direction:column;gap:12px;padding:22px 20px;border-radius:18px;background:var(--paper);color:var(--ink);font-family:var(--serif);font-size:17px;line-height:1.9">
        ${data ? vs.map((t, k) => `<p id="v${k + 1}" style="margin:0;cursor:pointer"><sup style="font-family:var(--sans);font-size:11px;color:var(--deep);margin-right:6px;font-weight:700">${k + 1}</sup>${verseHtml(t, k)}</p>`).join('') : '<p class="muted" style="margin:0">불러오는 중입니다…</p>'}
      </article>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
        <button data-bmove="-1" class="btn btn-ghost" style="min-height:48px">${ico('back', '#EEF4EA', 16)}앞 장</button>
        <button data-bmove="1" class="btn btn-ghost" style="min-height:48px">다음 장${ico('next', '#EEF4EA', 16)}</button>
      </div>
      <span class="muted" style="font-size:11px;text-align:center">개역한글판(1961) · 대한성서공회 · 저작권 보호기간 만료</span>
    </main>${copyFab()}${ttsFab()}${tabbar('bible')}`;
  }

  // ---------- 성경 음성 읽기: 휴대폰에 들어 있는 글자 읽어 주기(TTS)로 한 절씩 읽는다 ----------
  // 「오늘의 말로」가 보이는 방식(함께 보기·오늘의 말로)이면 오늘의 말로를, 개역한글만 볼 때는 개역한글을 읽는다.
  // 자동 읽기(기본 꺼짐)를 켜 두면 성경 장을 열 때마다 바로 읽기 시작한다.
  const synth = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window ? window.speechSynthesis : null;
  const tts = { on: false, q: [], i: 0, key: '', autoKey: '', run: 0, u: null, pair: null };
  // 목소리: 기기에 한국어 남성 음성이 있으면 그것으로 (앞에 있는 이름일수록 먼저 고른다), 음을 조금 낮추고 천천히 읽어 중후하게 들리게 한다.
  // 이름 출처: readium/speech json/ko.json — Edge InJoon·Hyunsu, 애플 Minsu, 안드로이드·크롬OS 'Google 한국어 3·4' (ko-kr-x-koc·kod)
  // 한국어 Windows의 Edge는 이름을 한글로 보여 준다 ('Microsoft 인준 Online (Natural) - Korean (Korea)') — 한글 이름도 함께 찾는다
  const MALE_KO = [/injoon|인준/i, /hyunsu|현수/i, /bongjin|gookmin|봉진|국민/i, /minsu|민수/i,/한국어 [34]\b|ko-kr-x-ko[cd]/i, /남성|\bmale\b/i];
  const VOICE = { male: { pitch: 0.85, rate: 0.85 }, other: { pitch: 0.8, rate: 0.85 } };   // 남성 음성은 조금만, 다른 음성은 더 낮춘다
  let koVoice = null, koVoiceTried = false;
  function koMale() {   // 한국어 남성 음성 (없으면 null) · 목록이 아직 비어 있으면 다음에 다시 찾는다
    const all = synth ? synth.getVoices() : [];
    if (!all.length) return null;
    koVoiceTried = true;
    const ko = all.filter(v => /^ko([-_]|$)/i.test(v.lang || ''));
    for (const re of MALE_KO) { const v = ko.find(x => re.test(`${x.name} ${x.voiceURI}`)); if (v) return v; }
    return null;
  }
  if (synth) { koVoice = koMale(); if (synth.addEventListener) synth.addEventListener('voiceschanged', () => { koVoice = koMale(); }); }
  function voiceTip() {   // 남성 음성이 없는 기기: 바꾸는 방법을 한 번만 알려 드린다
    if (koVoice || !koVoiceTried || store.get('maleTip', false)) return;
    store.set('maleTip', true);
    const ua = navigator.userAgent || '';
    toast(/Android/i.test(ua) ? '남자 목소리로 들으시려면: 휴대폰 설정 → 일반 → 글자 읽어주기 → 기본 엔진 옆 ⚙ 에서 한국어 남자 목소리를 들어 보고 골라 주세요'
      : /iPhone|iPad/i.test(ua) || (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1) ? '남자 목소리로 들으시려면: 설정 → 손쉬운 사용 에서 읽어 주는 목소리를 한국어 남자 목소리(민수)로 받아 주세요'
      : '남자 목소리로 들으시려면 이 앱을 Edge 브라우저로 열어 주세요', 7000);
  }
  function sinoNum(n) {   // 16 → 십육, 150 → 백오십 (장 수를 '열여섯'이 아니라 '십육'으로 읽게 한다)
    const d = ['', '일', '이', '삼', '사', '오', '육', '칠', '팔', '구'], h = Math.floor(n / 100), t = Math.floor(n % 100 / 10);
    return (h ? (h > 1 ? d[h] : '') + '백' : '') + (t ? (t > 1 ? d[t] : '') + '십' : '') + d[n % 10];
  }
  function ttsSource() {   // 지금 펼친 장에서 읽을 글
    const { b, chap, view } = bibleSpot();
    if (view !== 'read') return { key: '', ck: '', lines: [], ready: false, easy: false };
    const hasEasy = EASY_BOOKS.includes(b.code), mode = hasEasy ? store.get('bmode', 'both') : 'krv';
    const data = bibleCache[b.code], ezData = bibleCache['easy:' + b.code];
    const vs = data ? data.chapters[chap - 1] || [] : [];
    const wantEasy = mode !== 'krv', ez = wantEasy && ezData ? ezData.chapters[chap - 1] || [] : [];
    const lines = [{ n: 0, text: `${b.name} ${sinoNum(chap)}${b.code === 'psa' ? '편' : '장'}` }];   // 십육장처럼 한자어 수로 읽는다 (시편은 '편')
    vs.forEach((t, k) => { const text = String(ez[k] || t || '').trim(); if (text) lines.push({ n: k + 1, text }); });
    return { key: `${b.code}:${chap}:${mode}`, ck: `${b.code}:${chap}`, lines: lines.length > 1 ? lines : [], ready: !!data && (!wantEasy || !!ezData), easy: wantEasy };
  }
  // 멈춘 자리: { k: '책:장', n: 절 } — 멈췄다가 다시 누르면 그 절부터 이어 읽는다. 절 단추를 누르면 그 절이 시작 자리가 된다.
  // 반복: 한 장(지금 장만 되풀이) · 두 장 · 세 장(그 묶음을 차례로 되풀이) · 현재 성경(그 책을 끝까지 읽고 1장부터 다시)
  const REPEATS = [['one', '한 장 반복'], ['two', '두 장 반복'], ['three', '세 장 반복'], ['book', '현재 성경 반복']];
  const GROUP = { two: 2, three: 3 };
  function ttsPair(b, chap, n) {   // 두 장·세 장 반복의 묶음: 오늘 읽을 말씀이 꼭 그만큼이고 그 안에 있으면 그 장들, 아니면 지금 장부터 (책 끝에서는 마지막 장들)
    const p = tts.pair; if (p && p.k === b.code && p.n === n && chap >= p.a && chap <= p.b) return p;
    const t = D.today; let a = chap;
    if (t && String(t.book).toLowerCase() === b.code && t.end - t.start === n - 1 && chap >= t.start && chap <= t.end) a = t.start;
    else if (chap + n - 1 > b.n) a = Math.max(1, b.n - n + 1);
    return (tts.pair = { k: b.code, n, a, b: Math.min(a + n - 1, b.n) });
  }
  function ttsAfter() {   // 한 장을 다 읽은 뒤 이어 읽을 장 (없으면 0)
    const mode = store.get('ttsRep', 'off'), [code, c] = tts.key.split(':'), chap = Number(c), b = BOOKS.find(x => x.code === code);
    if (!b || mode === 'off') return 0;
    if (mode === 'one') return chap;
    if (GROUP[mode]) { const p = ttsPair(b, chap, GROUP[mode]); return chap < p.b ? chap + 1 : p.a; }
    return chap < b.n ? chap + 1 : 1;
  }
  function ttsPos(ck) { const p = store.get('ttsPos', null); return p && p.k === ck && p.n > 1 ? p.n : 0; }
  function ttsBar() {
    if (!synth) return '<span class="muted" style="font-size:12px">이 기기에서는 음성으로 읽어 주기를 쓸 수 없습니다.</span>';
    const auto = store.get('autoRead', false), mode = store.get('ttsRep', 'off');
    // 여섯 단추를 세 칸씩 두 줄에 맞춘다 (좁은 화면에서는 글자가 조금 작아진다)
    const fit = 'height:42px;padding:0 4px;font-size:clamp(11px,3.4vw,13px);white-space:nowrap;overflow:hidden';
    return `<div role="group" aria-label="읽기 메뉴" style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px">
        <button id="ttsbtn" class="chip gchip${tts.on ? ' on' : ''}" style="${fit}" aria-pressed="${tts.on}">${ttsLabel()}</button>
        ${REPEATS.map(([v, n]) => `<button data-ttsrep="${v}" class="chip gchip${v === mode ? ' on' : ''}" style="${fit}" aria-pressed="${v === mode}">${n}</button>`).join('')}
        <button id="ttsauto" role="switch" aria-checked="${auto}" class="chip gchip${auto ? ' on' : ''}" style="${fit}">자동읽기</button>
      </div>`;
  }
  function fabIco() {   // 금색으로 채운 ▶ · ⏸
    return `<svg width="26" height="26" viewBox="0 0 24 24" fill="#E8D28A" aria-hidden="true">${tts.on ? '<rect x="5.5" y="4.5" width="4.6" height="15" rx="1.2"/><rect x="13.9" y="4.5" width="4.6" height="15" rx="1.2"/>' : '<path d="M8.2 4.6c-.8-.5-1.7 0-1.7.9v13c0 .9.9 1.4 1.7.9l10.4-6.5c.7-.4.7-1.4 0-1.8z"/>'}</svg>`;
  }
  // ---------- 절 복사: 본문의 절을 누르는 대로 연두색이 되고(여러 절 가능) 왼쪽 아래 동그란 '복사' 단추로 한꺼번에 복사한다 ----------
  let copySel = [];   // 고른 절들 (누른 차례와 상관없이 절 번호 순서로 둔다)
  const copyToggle = n => { copySel = copySel.includes(n) ? copySel.filter(x => x !== n) : copySel.concat(n).sort((a, b) => a - b); };
  function copyRef() {   // 16,17,18,20 → '16-18, 20'
    const out = []; let a = null, z = null;
    copySel.concat(NaN).forEach(n => { if (a !== null && n === z + 1) { z = n; return; } if (a !== null) out.push(a === z ? '' + a : a + '-' + z); a = z = n; });
    return out.join(', ');
  }
  function copyFab() {
    return `<button id="vcopy" class="gfab" aria-label="고른 절 복사" style="position:fixed;z-index:6;left:max(16px,calc(50% - 224px));bottom:calc(96px + env(safe-area-inset-bottom));width:66px;height:66px;border-radius:33px;display:none;flex-direction:column;align-items:center;justify-content:center;color:#E8D28A"><span style="font-size:18px;font-weight:800;line-height:1.15">복사</span><span style="font-size:10px;font-weight:700;line-height:1.1">Copy</span></button>`;
  }
  function copyPaint() {
    document.querySelectorAll('article p[id]').forEach(p => p.classList.toggle('vsel', copySel.includes(Number(p.id.slice(1)))));   // 고른 절은 글자색만 조금 진하게
    const b = document.getElementById('vcopy'); if (b) b.style.display = copySel.length ? 'flex' : 'none';
  }
  function copyText() {   // 지금 보는 방식대로: 개역한글 / 오늘의 말로 / 둘 다
    const { b, chap } = bibleSpot(), data = bibleCache[b.code], ezData = bibleCache['easy:' + b.code];
    const mode = EASY_BOOKS.includes(b.code) ? store.get('bmode', 'both') : 'krv';
    const many = copySel.length > 1, kind = mode === 'easy' ? '오늘의 말로' : mode === 'both' ? '개역한글 · 오늘의 말로' : '개역한글';
    const parts = copySel.map(n => {
      const t = data ? (data.chapters[chap - 1] || [])[n - 1] || '' : '', e = mode !== 'krv' && ezData ? (ezData.chapters[chap - 1] || [])[n - 1] || '' : '';
      const body = mode === 'easy' && e ? e : mode === 'both' && e ? `${t}\n${e}` : t;
      return body ? (many ? `${n} ${body}` : body) : '';
    }).filter(Boolean);
    return parts.length ? `${parts.join(mode === 'both' && many ? '\n\n' : '\n')}\n— ${b.name} ${chap}:${copyRef()} (${kind})` : '';
  }
  function copyVerse() {
    const text = copyText(), n = copySel.length > 1 ? `${copySel.length}개 절` : `${copySel[0]}절`;
    if (!text) return;
    const done = () => { toast(`${n}을 복사했습니다`); copySel = []; copyPaint(); };
    const old = () => {   // 예전 방식 (클립보드 기능이 막혀 있을 때)
      const ta = document.createElement('textarea'); ta.value = text; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;left:-9999px;top:0';
      document.body.appendChild(ta); ta.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (e) {} ta.remove();
      if (ok) done(); else toast('복사하지 못했습니다');
    };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, old); else old();
  }
  function ttsFab() {   // 본문을 내려 읽는 동안에도 손이 닿게, 본문 오른쪽 아래에 떠 있는 재생·일시정지 단추
    if (!synth) return '';
    return `<button id="ttsfab" aria-label="${tts.on ? '일시정지' : '말씀 듣기'}" style="position:fixed;z-index:6;right:max(16px,calc(50% - 224px));bottom:calc(96px + env(safe-area-inset-bottom));width:58px;height:58px;border-radius:29px;display:flex;align-items:center;justify-content:center" class="gfab">${fabIco()}</button>`;
  }
  function ttsLabel() { return '읽어주기'; }   // 위쪽 '읽어주기'는 펼친 장을 처음부터 읽는다. 이어 읽기·일시정지는 떠 있는 ▶·⏸ 단추가 맡는다.
  // 읽어 주는 동안에는 화면이 저절로 꺼지지 않게 붙들어 둔다 (화면이 꺼지면 휴대폰이 음성을 끊기 때문). 멈추면 놓아준다.
  let wake = null, wakeBusy = false;
  function wakeSync() {
    if (!('wakeLock' in navigator)) return;
    if (tts.on && !wake && !wakeBusy && document.visibilityState === 'visible') {
      wakeBusy = true;
      navigator.wakeLock.request('screen').then(w => { wakeBusy = false; wake = w; w.addEventListener('release', () => { if (wake === w) wake = null; }); if (!tts.on) wakeSync(); }, () => { wakeBusy = false; });
    } else if (!tts.on && wake) { const w = wake; wake = null; w.release().catch(() => {}); }
  }
  document.addEventListener('visibilitychange', () => {   // 화면을 다시 켰을 때: 다시 붙들고, 읽다가 끊겼으면 그 절부터 이어 읽는다
    if (document.visibilityState !== 'visible' || !tts.on) return;
    wakeSync();
    setTimeout(() => { if (tts.on && synth && !synth.speaking && !synth.pending) { tts.run++; synth.cancel(); ttsNext(); } }, 600);
  });
  // 화면이 꺼져도 이어 읽기: 읽는 동안 들리지 않는 소리를 함께 틀어, 휴대폰이 앱을 '소리 재생 중'으로 보고 재우지 않게 한다.
  // 잠금 화면·알림창에 재생/멈춤 단추도 생긴다. (휴대폰에 따라 듣지 않을 수 있어 화면 켜 두기도 함께 쓴다)
  let bg = null;
  function bgAudio() {
    if (bg) return bg;
    const rate = 8000, n = rate * 2, buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf), w = (o, t) => [...t].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
    w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 2, true);
    for (let i = 0; i < n; i++) v.setInt16(44 + i * 2, Math.round(6 * Math.sin(2 * Math.PI * 20 * i / rate)), true);   // 귀에 들리지 않을 만큼 작은 낮은 소리
    bg = new Audio(URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }))); bg.loop = true;
    return bg;
  }
  function bgSync() {
    try {
      if (tts.on) {
        const a = bgAudio(); if (a.paused) { const pr = a.play(); if (pr && pr.catch) pr.catch(() => {}); }
        if ('mediaSession' in navigator) {
          const [code, c] = tts.key.split(':'), bk = BOOKS.find(x => x.code === code);
          if (bk && window.MediaMetadata) navigator.mediaSession.metadata = new MediaMetadata({ title: `${bk.name} ${c}${code === 'psa' ? '편' : '장'}`, artist: '베리트365 성경 읽어 주기' });
          navigator.mediaSession.playbackState = 'playing';
          navigator.mediaSession.setActionHandler('pause', () => ttsStop());
          navigator.mediaSession.setActionHandler('play', () => ttsStart(true));
        }
      } else if (bg && !bg.paused) { bg.pause(); if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'paused'; }
    } catch (e) {}
  }
  function ttsPaint() {   // 화면을 새로 그리지 않고 단추와 읽는 절 표시만 고친다
    wakeSync();
    bgSync();
    const btn = document.getElementById('ttsbtn');   // 읽는 동안에만 켜진 색
    if (btn) { btn.classList.toggle('on', tts.on); btn.setAttribute('aria-pressed', tts.on); }
    const fab = document.getElementById('ttsfab');
    if (fab) { fab.innerHTML = fabIco(); fab.setAttribute('aria-label', tts.on ? '일시정지' : '말씀 듣기'); }
    const cur = tts.on && tts.q[tts.i] ? tts.q[tts.i].n : 0;
    document.querySelectorAll('article p[id]').forEach(p => p.classList.toggle('vread', !!cur && p.id === 'v' + cur));   // 읽는 절도 글자색만 조금 진하게
  }
  function ttsStop() {
    if (tts.on && tts.q[tts.i]) store.set('ttsPos', { k: tts.key.split(':').slice(0, 2).join(':'), n: tts.q[tts.i].n });   // 읽던 절을 기억해 둔다
    tts.on = false; tts.q = []; tts.run++;
    if (synth) synth.cancel();
    ttsPaint();
  }
  function ttsNext() {
    if (!tts.on) return;
    if (tts.i >= tts.q.length) {   // 한 장을 다 읽었다: 반복이 켜져 있으면 이어 읽을 장으로 간다
      store.set('ttsPos', null);
      const next = ttsAfter(), [code, c] = tts.key.split(':');
      if (!next) { tts.on = false; ttsPaint(); return; }
      if (next === Number(c)) { tts.i = 0; ttsNext(); return; }
      tts.on = false; tts.q = [];
      setBible({ book: code, chap: next, view: 'read', verse: 0 }); route();
      if (!tts.on) ttsStart(true);
      return;
    }
    const run = tts.run, line = tts.q[tts.i], u = new SpeechSynthesisUtterance(line.text);
    u.lang = 'ko-KR';
    if (!koVoiceTried) koVoice = koMale();
    const vset = koVoice ? VOICE.male : VOICE.other;
    if (koVoice) u.voice = koVoice;
    u.pitch = vset.pitch; u.rate = vset.rate;
    u.onend = () => { if (tts.run !== run) return; tts.i++; ttsNext(); };
    u.onerror = e => {
      if (tts.run !== run || e.error === 'interrupted' || e.error === 'canceled') return;
      tts.on = false; ttsPaint();
      toast(e.error === 'not-allowed' ? '듣기 단추를 눌러 주세요' : '음성으로 읽지 못했습니다. 휴대폰의 글자 읽어 주기(TTS) 설정을 확인해 주세요');
    };
    tts.u = u;   // 읽는 도중 지워지지 않게 붙들어 둔다
    ttsPaint();
    if (line.n) { const p = document.getElementById('v' + line.n); if (p) p.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
    synth.speak(u);
  }
  function ttsStart(manual, fromVerse, top) {   // top: 멈춘 자리를 잊고 장의 처음부터
    if (!synth) return;
    const src = ttsSource();
    if (!src.lines.length || (!manual && !src.ready)) { if (manual) toast('말씀을 불러오는 중입니다'); return; }
    if (top) { store.set('ttsPos', null); fromVerse = 0; }
    else if (!fromVerse) fromVerse = ttsPos(src.ck);   // 멈춘 자리가 있으면 거기서부터
    synth.cancel();
    tts.run++; tts.on = true; tts.q = src.lines; tts.key = src.key;
    tts.i = fromVerse ? Math.max(0, src.lines.findIndex(l => l.n >= fromVerse)) : 0;
    ttsNext();
    if (manual) voiceTip();
  }
  function ttsSync(onBible) {   // 화면이 바뀔 때마다: 다른 곳으로 가면 멈추고, 자동 읽기가 켜져 있으면 새 장을 읽기 시작한다
    if (!synth) return;
    const src = onBible ? ttsSource() : { key: '' };
    if (tts.on && tts.key !== src.key) ttsStop();
    if (!src.key) { tts.autoKey = ''; return; }
    if (tts.on) { ttsPaint(); return; }
    if (store.get('autoRead', false) && tts.autoKey !== src.key && src.ready && src.lines.length) { tts.autoKey = src.key; ttsStart(false); }
  }
  if (synth) window.addEventListener('pagehide', () => synth.cancel());

  // ---------- 일정: 달력 + 나의 베리트 예배 기록 + 내 일정 ----------
  // 그날 '베리트 예배'를 드린 것으로 치는 때: 말씀 영상을 70% 넘게 봤거나, 그날 나의 베리트를 하나라도 썼을 때
  function worshipDays() {
    const set = new Set();
    Object.entries(watched()).forEach(([d, w]) => { if (w.done) set.add(d); });
    store.get('records', []).forEach(r => set.add(r.date));
    return set;
  }
  const ymd = (y, m, d) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  // 일정 한 건: { id, time, title, text(내용) } — 예전에 적은 일정은 text 가 제목이다
  const evTitle = e => e.title || e.text || '', evBody = e => e.title ? (e.text || '') : '';
  function evFields(pre, e) {   // 제목 → 내용 → 시간 차례로 적는다 (pre: 'ev' 새 일정, 'ed' 고치기)
    const box = 'border-radius:12px;border:1px solid rgba(238,244,234,.14);background:var(--bg);color:var(--text);font-family:var(--sans);font-size:15px;line-height:1.6';
    return `<label class="lab" for="${pre}title">제목</label>
          <input type="text" autocomplete="off" id="${pre}title" value="${e ? esc(evTitle(e)) : ''}" placeholder="일정 제목" style="${box};padding:10px 14px">
          <label class="lab" for="${pre}text">내용</label>
          <textarea autocomplete="off" id="${pre}text" placeholder="내용" style="${box};min-height:92px;padding:10px 14px">${e ? esc(evBody(e)) : ''}</textarea>
          <label class="lab" for="${pre}time">시간</label>
          <input type="time" id="${pre}time" value="${e ? esc(e.time || '') : ''}" style="${box};height:46px;width:160px;padding:0 12px;color-scheme:dark">`;
  }
  function viewCalendar() {
    const today = todayKey(), sel = store.get('calSel', today);
    const [cy, cm] = store.get('calMonth', today.slice(0, 7)).split('-').map(Number);
    const days = worshipDays(), events = store.get('events', {});
    // 위의 세 칸: 올해 몇 번 · 이번 달 몇 번 · 오늘 했는지 (달력을 넘겨도 늘 오늘 기준)
    const [ty, tm] = today.split('-').map(Number);
    const yearCount = [...days].filter(d => d.startsWith(String(ty))).length;
    const monthCount = [...days].filter(d => d.startsWith(today.slice(0, 7))).length;
    const stat = (n, label, hi) => `<div class="card" style="padding:14px 10px;display:flex;flex-direction:column;align-items:center;gap:2px"><span class="serif" style="font-size:26px;font-weight:700;color:${hi === false ? 'var(--muted)' : 'var(--accent)'}">${n}</span><span class="muted" style="font-size:12px">${label}</span></div>`;
    // 세는 것: 이번 달 · 연속 · 모두
    const wAll = watched(), recDays = new Set(store.get('records', []).map(r => r.date));
    const first = new Date(Date.UTC(cy, cm - 1, 1)).getUTCDay(), last = new Date(Date.UTC(cy, cm, 0)).getUTCDate();
    const cells = [];
    for (let i = 0; i < first; i++) cells.push('<span></span>');
    for (let d = 1; d <= last; d++) {
      const k = ymd(cy, cm, d), dow = (first + d - 1) % 7, ev = (events[k] || []).length;
      const isSel = k === sel, isToday = k === today, worship = !!(wAll[k] && wAll[k].done), med = recDays.has(k);
      // 점 색: 베리트 예배(영상) 형광 분홍 · 묵상(기록) 파랑 · 일정 연한 녹색
      const dot = c => `<i style="width:7px;height:7px;border-radius:4px;background:${c}"></i>`;
      cells.push(`<button data-day="${k}" aria-label="${cm}월 ${d}일${worship ? ', 베리트 예배' : ''}${med ? ', 묵상 기록' : ''}${ev ? `, 일정 ${ev}개` : ''}" aria-pressed="${isSel}" style="height:50px;border:0;background:none;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;padding:0">
        <span style="width:32px;height:32px;line-height:32px;border-radius:16px;font-size:14px;${isSel ? 'background:var(--accent);color:var(--bg);font-weight:700' : isToday ? 'border:1px solid var(--accent);color:var(--accent);font-weight:700' : `color:${dow === 0 ? '#E6A98F' : 'var(--text)'}`}">${d}</span>
        <span style="display:flex;gap:3px;height:7px">${worship ? dot('#FF4FC4') : ''}${med ? dot('#4DA3FF') : ''}${ev ? dot('#C6E6A3') : ''}</span></button>`);
    }
    const sd = new Date(sel + 'T00:00:00+09:00'), selRecs = store.get('records', []).filter(r => r.date === sel);
    const selPlan = (D.today && D.today.date === sel && D.today) || (D.plan || {})[sel.slice(5)];   // 그날의 베리트365 영상
    const selW = watched()[sel] || {}, selEv = (events[sel] || []).slice().sort((a, b) => (a.time || '').localeCompare(b.time || ''));
    const editId = store.get('evEdit', null);
    return `<main style="gap:20px">
      <div style="display:flex;flex-direction:column;gap:6px"><span class="eyebrow">나의 베리트 예배</span><h1>일정</h1></div>
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px">
        ${stat(yearCount + '일', `${ty}년 한 해`)}${stat(monthCount + '일', `${tm}월 한 달`)}${stat(days.has(today) ? '완료' : '아직', '오늘', days.has(today))}
      </div>
      <div style="display:flex;flex-direction:column;gap:6px">
        <div style="display:flex;align-items:center;justify-content:space-between">
          <button data-cal="-1" aria-label="이전 달" style="width:44px;height:44px;border-radius:22px;border:1px solid rgba(238,244,234,.14);background:none;color:var(--text);display:flex;align-items:center;justify-content:center">${ico('back', '#EEF4EA', 18)}</button>
          <span class="serif" style="font-size:19px;font-weight:700">${cy}년 ${cm}월</span>
          <button data-cal="1" aria-label="다음 달" style="width:44px;height:44px;border-radius:22px;border:1px solid rgba(238,244,234,.14);background:none;color:var(--text);display:flex;align-items:center;justify-content:center">${ico('next', '#EEF4EA', 18)}</button>
        </div>
        <div style="display:grid;grid-template-columns:repeat(7,1fr);text-align:center;font-size:12px;color:var(--muted);padding-top:6px">${'일월화수목금토'.split('').map((d, i) => `<span style="${i ? '' : 'color:#E6A98F'}">${d}</span>`).join('')}</div>
        <div style="display:grid;grid-template-columns:repeat(7,1fr);row-gap:2px;text-align:center">${cells.join('')}</div>
      </div>
      <div class="card" style="display:flex;flex-direction:column;gap:14px">
        <span class="serif" style="font-size:17px;font-weight:700">${sd.getMonth() + 1}월 ${sd.getDate()}일 ${'일월화수목금토'[sd.getDay()]}요일</span>
        <div style="display:flex;flex-direction:column;gap:6px;font-size:14px">
          ${days.has(sel) ? `<span class="done" style="color:var(--accent);font-size:14px">${ico('check', '#C6E6A3', 16)}베리트 예배를 드렸습니다</span>` : `<span class="muted">${sel > today ? '아직 오지 않은 날입니다' : '이날은 베리트 예배 기록이 없습니다'}</span>`}
          ${selW.done ? '<span class="muted" style="font-size:12px">· 말씀 영상 시청 완료</span>' : ''}
          ${selRecs.map(r => `<span class="muted" style="font-size:12px">· ${esc(r.type)} 기록: ${esc(r.note.slice(0, 40))}${r.note.length > 40 ? '…' : ''}</span>`).join('')}
        </div>
        ${selPlan ? `<div style="display:flex;justify-content:space-between;align-items:center;gap:10px">
            <span style="display:flex;flex-direction:column;gap:2px"><span class="eyebrow" style="font-size:11px">${selPlan.day}일째 베리트</span><span style="font-size:15px">${esc(selPlan.range)}</span></span>
            ${selPlan.book ? `<a href="#/bible/${esc(selPlan.book)}/${selPlan.start}" class="chip" style="display:flex;align-items:center;flex-shrink:0">말씀 읽기</a>` : ''}
          </div>` : ''}
        <div style="height:1px;background:var(--line)"></div>
        ${selEv.map(e => e.id === editId
          // 누른 일정: 그 자리에서 바로 고친다 (제목 · 내용 · 시간)
          ? `<div style="display:flex;flex-direction:column;gap:8px;margin:0 -10px;padding:12px 10px;border-radius:14px;background:rgba(198,230,163,.12)">
              ${evFields('ed', e)}
              <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;margin-top:4px">
                <button id="edsave" class="btn btn-primary" style="min-height:44px;font-size:14px;padding:0 8px;white-space:nowrap">수정</button>
                <button data-evdel="${e.id}" class="btn btn-ghost" style="min-height:44px;font-size:14px;padding:0 8px;white-space:nowrap">삭제</button>
                <button data-evcancel="1" class="btn btn-ghost" style="min-height:44px;font-size:14px;padding:0 8px;white-space:nowrap">닫기</button>
              </div></div>`
          : `<button data-evedit="${e.id}" aria-label="${esc(evTitle(e))} 일정 열기" style="display:flex;align-items:center;gap:12px;min-height:48px;padding:4px 0;border:0;background:none;color:var(--text);text-align:left;width:100%">
              <span class="serif" style="width:52px;flex-shrink:0;color:var(--accent);font-weight:600;font-size:15px">${esc(e.time || '종일')}</span>
              <span style="flex:1;min-width:0;display:flex;flex-direction:column;gap:2px"><span style="font-size:15px;font-weight:600">${esc(evTitle(e))}</span>${evBody(e) ? `<span class="muted" style="font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(evBody(e).split('\n')[0])}</span>` : ''}</span>${ico('next', '#A9BBA5', 16)}</button>`).join('')}
        ${selEv.length ? '<span class="muted" style="font-size:11px;margin-top:-6px">일정을 누르면 수정하거나 삭제할 수 있습니다</span>' : '<span class="muted" style="font-size:13px">적어 둔 일정이 없습니다.</span>'}
        <div id="evform" style="display:flex;flex-direction:column;gap:8px">
          <span class="serif" style="font-size:15px;font-weight:700;color:var(--accent)">새 일정</span>
          ${evFields('ev', null)}
          <button id="evadd" class="btn btn-primary" style="min-height:48px;font-size:15px;margin-top:4px">일정 저장</button>
        </div>
      </div>
    </main>${tabbar('calendar')}`;
  }

  // '교회+' 화면의 '그 외' 메뉴 — 여기에 한 줄씩 더하면 카드가 늘어난다 (누르면 그 앱·누리집이 따로 열린다)
  const MORE = [
    { name: '나눔마켓', desc: '우리 교회 나눔 · 교인끼리 물건과 재능을 돈 없이 나누는 곳', url: 'https://saechang888-code.github.io/nanum/', icon: 'gift' },
    { name: '나의 홈페이지', desc: '독서주특기 · 설교 예화, 독후감, 시', url: 'https://saechang888-code.github.io/', icon: 'home' },
    { name: '세아기', desc: '세상에서 가장 아름다운 이야기', url: 'https://claude.ai/artifact/QFhCAhgkE7TKPpDNuugHid', icon: 'book' },
    { name: '엄맛집', desc: '용인 맛집 · 엄선한 음식점 안내', url: 'https://claude.ai/artifact/3WmKWgQ32US3zPKJMbA2zW', icon: 'food' }
  ];
  function viewChurches() {
    return `<main style="gap:22px">
      <div style="display:flex;flex-direction:column;gap:6px">
        <span class="eyebrow">CHURCH · MORE</span><h1>교회와 그 외</h1>
      </div>
      <div style="display:flex;flex-direction:column;gap:4px;margin-bottom:-10px">
        <span class="serif" style="font-size:18px;font-weight:700;color:var(--accent)">교회</span>
        <span class="muted" style="font-size:13px">교회를 누르면 그 교회의 소식·설교·예배로 들어갑니다.</span>
      </div>
      ${D.churches.map((c, i) => `<a href="#/church/${c.id}" style="position:relative;height:200px;border-radius:22px;overflow:hidden;display:block">
        <img src="${esc(c.photo)}" alt="${esc(c.name)}" style="width:100%;height:100%;object-fit:cover">
        <span style="position:absolute;inset:0;background:linear-gradient(180deg,rgba(17,40,26,.05) 30%,rgba(17,40,26,.92))"></span>
        ${i === 0 ? '<span class="badge" style="top:14px;left:14px">새암교회</span>' : ''}
        <span style="position:absolute;left:20px;right:20px;bottom:16px;display:flex;justify-content:space-between;align-items:flex-end">
          <span style="display:flex;flex-direction:column;gap:4px"><span class="serif" style="font-size:22px;font-weight:700">${esc(c.name)}</span>
          <span style="font-size:12px;color:var(--soft)">${esc(c.area)} · ${esc(c.worship.slice(0, 2).map(w => w.time.replace('오전 ', '')).join(' · '))}</span></span>
          <span style="width:40px;height:40px;border-radius:20px;background:rgba(238,244,234,.16);display:flex;align-items:center;justify-content:center">${ico('arrow', '#EEF4EA', 18)}</span>
        </span></a>`).join('')}
      <a href="https://saechang888-code.github.io/seamchurch/location.html" target="_blank" rel="noopener" style="display:flex;align-items:center;justify-content:center;gap:8px;min-height:50px;border-radius:25px;border:1px dashed rgba(198,230,163,.6);color:var(--accent);font-size:14px">우리 교회도 베리트와 함께하기 · 문의</a>
      <div style="display:flex;flex-direction:column;gap:12px;margin-top:6px">
        <span class="serif" style="font-size:18px;font-weight:700;color:var(--accent)">그 외</span>
        ${MORE.map(m => `<a href="${esc(m.url)}" target="_blank" rel="noopener" class="outline" style="display:flex;align-items:center;gap:14px;background:var(--surface)">
          <span style="width:44px;height:44px;border-radius:22px;background:var(--bg);display:flex;align-items:center;justify-content:center;flex-shrink:0">${ico(m.icon, '#C6E6A3')}</span>
          <span style="flex:1;min-width:0;display:flex;flex-direction:column;gap:4px"><span style="font-size:16px;font-weight:700">${esc(m.name)}</span><span class="muted" style="font-size:12px;line-height:1.5">${esc(m.desc)}</span></span>
          ${ico('ext', '#A9BBA5', 18)}</a>`).join('')}
      </div>
    </main>${tabbar('church')}`;
  }

  function viewChurch(id) {
    const c = D.churches.find(x => x.id === id);
    if (!c) return viewChurches();
    const tab = store.get('ctab', '소식'), s = D.sermon;
    const sermonCard = s ? `<div style="display:flex;flex-direction:column;border-radius:16px;overflow:hidden;background:var(--surface)">
        <div class="video" id="sbox" style="border-radius:0"><span class="badge">이주의 설교</span><img src="${yt(s.video)}" alt="">
          <button class="play" id="splay" aria-label="이주의 설교 영상 재생"><span>${ico('play', '#C6E6A3', 22)}</span></button></div>
        <div style="display:flex;flex-direction:column;gap:3px;padding:12px 14px"><span class="serif" style="font-size:16px;font-weight:600">${esc(s.title)}</span>
          <span class="muted" style="font-size:12px">${esc(s.when)} · ${esc(s.preacher)}</span></div></div>` : '';
    const body = {
      '소식': sermonCard + `<div class="list"><span class="lab" style="display:block;padding-bottom:4px">교회 소식</span>
        ${c.news.map(n => `<a href="${esc(n.url)}" target="_blank" rel="noopener"><span style="width:48px;height:48px;border-radius:12px;background:var(--deep);display:flex;flex-direction:column;align-items:center;justify-content:center;flex-shrink:0"><span style="font-size:10px;color:var(--accent-hi)">${esc(n.month)}</span><span class="serif" style="font-size:17px;font-weight:700;line-height:1">${esc(n.day)}</span></span>
          <span class="grow"><span style="font-size:15px">${esc(n.title)}</span><span class="sub">${esc(n.desc)}</span></span>${ico('next', '#A9BBA5', 16)}</a>`).join('')}</div>`,
      '설교': sermonCard + `<a class="btn btn-ghost" href="https://www.youtube.com/@seamvision" target="_blank" rel="noopener">지난 설교 모두 보기 (유튜브)</a>`,
      '예배': `<div class="grid2" style="gap:10px">${c.worship.map(w => `<div class="card" style="padding:14px 16px;display:flex;flex-direction:column;gap:4px"><span class="muted" style="font-size:12px">${esc(w.name)}</span><span class="serif" style="font-size:17px;font-weight:600">${esc(w.time)}</span></div>`).join('')}</div>
        <div class="card" style="display:flex;flex-direction:column;gap:4px"><span class="muted" style="font-size:12px">주소</span><span style="font-size:14px;line-height:1.6">${esc(c.address)}</span></div>`,
      '소개': `<div class="card" style="line-height:1.8;font-size:14px">${esc(c.denom)} ${esc(c.name)}입니다. ${esc(c.area)}에서 말씀과 기도로 함께 걸어갑니다.</div>
        <div class="list">${c.links.map(l => `<a href="${esc(l.url)}" target="_blank" rel="noopener"><span class="grow"><span style="font-size:15px">${esc(l.name)}</span></span>${ico('ext', '#A9BBA5', 16)}</a>`).join('')}</div>`
    };
    return `<main style="gap:16px">
      <div class="hero"><img src="${esc(c.photo)}" alt="${esc(c.name)} 전경">
        <a href="#/church" class="back" aria-label="교회 목록으로">${ico('back', '#EEF4EA', 20)}</a>
        <div class="cap"><span style="font-size:11px;letter-spacing:.26em;color:var(--accent)">${esc(c.en)}</span><span class="serif" style="font-size:28px;font-weight:700">${esc(c.name)}</span>
        <span style="font-size:12px;color:var(--soft)">${esc(c.denom)} · ${esc(c.area)}</span></div></div>
      <div class="chips" role="tablist" aria-label="교회 메뉴">${Object.keys(body).map(k => `<button class="chip${k === tab ? ' on' : ''}" role="tab" aria-selected="${k === tab}" data-ctab="${k}">${k}</button>`).join('')}</div>
      ${body[tab] || body['소식']}
    </main>${tabbar('church')}`;
  }

  // ---------- 유튜브 재생 + 70% 시청 기록 ----------
  let ytReady = null;
  function loadYT() {
    if (ytReady) return ytReady;
    ytReady = new Promise(res => {
      window.onYouTubeIframeAPIReady = res;
      const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; document.head.appendChild(s);
    });
    return ytReady;
  }
  function mountPlayer(box, vid, track) {
    box.innerHTML = '<div id="ytp"></div>';
    loadYT().then(() => {
      let last = null, timer = null;
      const p = new YT.Player('ytp', {
        videoId: vid, playerVars: { autoplay: 1, playsinline: 1, rel: 0 },
        events: {
          onStateChange: e => {
            if (!track) return;
            clearInterval(timer);
            if (e.data !== YT.PlayerState.PLAYING) return;
            timer = setInterval(() => {
              const cur = p.getCurrentTime(), dur = p.getDuration();
              const all = watched(), k = todayKey(), w = all[k] || { sec: 0 };
              if (last != null && cur > last && cur - last < 5) w.sec += cur - last;   // 실제로 본 시간만 센다(건너뛰기 제외)
              last = cur;
              if (!w.done && dur > 0 && w.sec >= dur * 0.7) {
                w.done = true; toast('오늘 말씀 영상을 다 보셨어요');
                const st = document.getElementById('vstate'); if (st) st.innerHTML = `<span class="done" style="color:var(--accent)">${ico('check', '#C6E6A3', 14)}시청 완료</span>`;
              }
              all[k] = w; store.set('watched', all);
            }, 1000);
          }
        }
      });
    });
  }

  // ---------- 길 찾기 ----------
  let lastTab = null;
  function route() {
    const h = location.hash.replace(/^#\/?/, '');
    if (!h && store.get('started', false)) { location.replace('#/home'); return; }
    document.body.classList.remove('paper');
    const [a, b, c] = h.split('/');
    if (a === 'word') { location.replace('#/home'); return; }   // 예전 '말씀' 화면은 홈으로 옮겼다
    copySel = [];   // 화면을 새로 그리면 고른 절은 풀린다
    // 성경 탭에 새로 들어오면(다른 탭에서 오거나 앱을 다시 열면) 검색 화면이 아니라 성경 본문부터 보여 준다
    if (a === 'bible' && lastTab !== 'bible' && store.get('bible', {}).view === 'search') setBible({ view: 'read' });
    lastTab = a;
    if (a === 'bible' && b) { setBible({ book: b, chap: Number(c) || 1, view: 'read', verse: 0 }); history.replaceState(null, '', '#/bible'); }   // #/bible/jhn/3 처럼 바로 열기
    $app.innerHTML = !a || a === 'start' ? viewStart() : a === 'login' ? viewLogin() : a === 'record' ? viewRecord() : a === 'calendar' ? viewCalendar() : a === 'bible' ? viewBible()
      : a === 'church' ? (b ? viewChurch(b) : viewChurches()) : viewHome();
    document.querySelector('meta[name=theme-color]').content = document.body.classList.contains('paper') ? '#F2F8EC' : '#11281A';
    window.scrollTo(0, 0);
    ttsSync(a === 'bible');
  }

  document.addEventListener('click', e => {
    const sb = e.target.closest('#bsgo,#bsmore,[data-bsscope],[data-bsver],[data-bshit]');
    if (sb) {   // 성경 검색
      if (sb.id === 'bsgo') { runSearch(); return; }
      if (sb.id === 'bsmore') { bs.shown += 100; searchPaint(); return; }
      if (sb.dataset.bshit) {   // 찾은 절로 가기: 그 장을 열고 그 절을 고른 상태로 보여 준다
        const [code, c, v] = sb.dataset.bshit.split(':');
        setBible({ book: code, chap: Number(c), view: 'read', verse: 0, nt: BOOKS.findIndex(x => x.code === code) >= 39 }); route();
        const open = () => { const pv = document.getElementById('v' + v); if (!pv) return false; copySel = [Number(v)]; copyPaint(); pv.scrollIntoView({ block: 'center' }); return true; };
        if (!open()) { let n = 0; const t = setInterval(() => { if (open() || ++n > 40) clearInterval(t); }, 150); }   // 그 책을 아직 불러오는 중이면 잠깐 기다린다
        return;
      }
      const q = document.getElementById('bsq'); if (q) bs.q = q.value.trim();
      if (sb.dataset.bsscope) bs.scope = sb.dataset.bsscope; else bs.ver = sb.dataset.bsver;
      bs.res = null; bs.run++; bs.busy = false; route();
      if (bs.q.replace(/\s/g, '').length >= 2) runSearch();   // 찾을 곳·글을 바꾸면 바로 다시 찾는다
      return;
    }
    const rb = e.target.closest('[data-rec],[data-recedit],[data-recsave]');
    if (rb) {   // 기록 목록: 바를 누르면 펼치고 접는다 · 수정 · 저장 (화면 전체를 새로 그리지 않아 자리가 그대로다)
      if (rb.dataset.rec !== undefined) { const i = Number(rb.dataset.rec); recOpen = recOpen === i ? -1 : i; recEdit = false; }
      else if (rb.dataset.recedit !== undefined) recEdit = !recEdit;
      else {
        const recs = store.get('records', []), r = recs[recOpen];
        if (r && recEdit) {
          const note = document.getElementById('recnote').value.trim();
          if (!note) { toast('내용을 한 줄이라도 적어 주세요'); return; }
          r.verse = document.getElementById('rectitle').value.trim(); r.note = note; store.set('records', recs);
        }
        recEdit = false; toast('저장되었습니다!');
      }
      document.getElementById('reclist').innerHTML = recList();
      if (recEdit) document.getElementById('recnote').focus();
      return;
    }
    if (e.target.closest('#vcopy')) { copyVerse(); return; }
    const pv = e.target.closest('article p[id^="v"]');
    if (pv) {   // 본문의 절을 누르면 그 절을 고른다(복사 단추가 뜬다). 읽는 중이면 그 절부터 이어 읽고, 아니면 ▶의 시작 자리가 된다.
      const n = Number(pv.id.slice(1));
      copyToggle(n);   // 누르는 절마다 연두색이 되고, 다시 누르면 풀린다
      if (tts.on) ttsStart(true, n);
      else if (synth && copySel.includes(n)) store.set('ttsPos', { k: ttsSource().ck, n });
      copyPaint(); return;
    }
    const rel = e.target.closest('[data-ttsrep]');
    if (rel) {   // 반복 고르기: 같은 것을 다시 누르면 끈다. 켜면 바로 읽기 시작한다.
      const mode = rel.dataset.ttsrep === store.get('ttsRep', 'off') ? 'off' : rel.dataset.ttsrep;
      store.set('ttsRep', mode); tts.pair = null;
      document.querySelectorAll('[data-ttsrep]').forEach(x => { const on = x.dataset.ttsrep === mode; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); });
      const { b, chap } = bibleSpot(), u = b.code === 'psa' ? '편' : '장', p = GROUP[mode] ? ttsPair(b, chap, GROUP[mode]) : null;
      toast(mode === 'one' ? `${chap}${u}을 되풀이해서 읽습니다` : p ? (p.a === p.b ? `${p.a}${u}을 되풀이해서 읽습니다` : p.b - p.a === 1 ? `${p.a}${u}과 ${p.b}${u}을 번갈아 되풀이해서 읽습니다` : `${p.a}${u}부터 ${p.b}${u}까지 되풀이해서 읽습니다`) : mode === 'book' ? `${b.name} 전체를 되풀이해서 읽습니다` : '반복을 껐습니다');
      if (mode !== 'off' && !tts.on) ttsStart(true);
      return;
    }
    const tel = e.target.closest('#ttsbtn,#ttsfab,#ttsauto');
    if (tel) {
      if (tel.id === 'ttsbtn') { if (tts.on) ttsStop(); else { ttsStart(true, 0, true); window.scrollTo(0, 0); } return; }   // 읽어주기: 펼친 장의 처음부터 (읽는 중에 누르면 끈다)
      if (tel.id === 'ttsfab') { if (tts.on) ttsStop(); else ttsStart(true); return; }   // ▶·⏸: 일시정지, 멈춘 절부터 이어 읽기
      const on = !store.get('autoRead', false);   // 자동 읽기 켜기·끄기
      store.set('autoRead', on); tts.autoKey = '';
      if (!on) ttsStop();
      toast(on ? '자동읽기를 켰습니다 · 성경을 열면 바로 읽어 드려요' : '자동읽기를 껐습니다');
      route(); return;
    }
    const bel = e.target.closest('[data-bmove],[data-bnt],[data-bbook],[data-bchap],[data-bview],[data-bverse],[data-bmode]');
    if (bel) {
      const d = bel.dataset;
      if (d.bmode) { store.set('bmode', d.bmode); route(); return; }
      if (d.bverse) {   // 절로 가기: 그 절로 내려간다 (본문 바탕색은 바꾸지 않는다)
        setBible({ verse: Number(d.bverse) });
        document.querySelectorAll('[data-bverse]').forEach(x => { const on = x === bel; x.style.background = on ? 'var(--accent)' : 'none'; x.style.color = on ? 'var(--bg)' : 'var(--soft)'; });
        const t = document.getElementById('v' + d.bverse); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'center' });
        if (tts.on) ttsStart(true, Number(d.bverse));   // 읽는 중이면 그 절부터 이어 읽는다
        else if (synth) { store.set('ttsPos', { k: ttsSource().ck, n: Number(d.bverse) }); ttsPaint(); }   // 아니면 그 절을 시작 자리로 삼는다
        return;
      }
      if (d.bnt) setBible({ nt: d.bnt === '1' });
      if (d.bbook) setBible({ book: d.bbook, chap: 1, view: 'chapters', verse: 0 });
      if (d.bchap) setBible({ chap: Number(d.bchap), view: 'read', verse: 0 });
      if (d.bview === 'search') { const cur = bibleSpot().view; if (cur !== 'search') bs.from = cur; }
      if (d.bview) setBible({ view: d.bview, nt: BOOKS.indexOf(bibleSpot().b) >= 39 });
      if (d.bmove) {   // 앞 장 · 다음 장 (책 끝에서는 다음 책으로 넘어간다)
        const { b, chap } = bibleSpot(), i = BOOKS.indexOf(b);
        let nb = b, nc = chap + Number(d.bmove);
        if (nc < 1 && i > 0) { nb = BOOKS[i - 1]; nc = nb.n; } else if (nc > b.n && i < BOOKS.length - 1) { nb = BOOKS[i + 1]; nc = 1; }
        setBible({ book: nb.code, chap: Math.min(Math.max(1, nc), nb.n), view: 'read', verse: 0 });
      }
      route(); return;
    }
    const el = e.target.closest('[data-start],[data-type],[data-save],[data-rview],[data-ctab],[data-day],[data-cal],[data-evdel],[data-evedit],[data-evcancel],#evadd,#edsave,#vplay,#splay,#cplay');
    if (!el) return;
    if (el.dataset.day) {   // 날짜를 누르면 그날의 일정 쓰는 곳이 보이게 내려간다
      store.set('calSel', el.dataset.day); store.set('evEdit', null); route();
      const f = document.getElementById('evform'); if (f) f.scrollIntoView({ block: 'center' });
      return;
    }
    if (el.dataset.evedit || el.dataset.evcancel) {
      store.set('evEdit', el.dataset.evedit || null); route();
      const t = document.getElementById('edtitle'); if (t) { t.scrollIntoView({ block: 'center' }); t.focus(); t.setSelectionRange(t.value.length, t.value.length); }
      return;
    }
    if (el.dataset.cal) {
      const [y, m] = store.get('calMonth', todayKey().slice(0, 7)).split('-').map(Number);
      const d = new Date(Date.UTC(y, m - 1 + Number(el.dataset.cal), 1));
      store.set('calMonth', d.toISOString().slice(0, 7)); route(); return;
    }
    if (el.id === 'evadd' || el.id === 'edsave' || el.dataset.evdel) {
      const sel = store.get('calSel', todayKey()), ev = store.get('events', {});
      if (el.id === 'evadd') {
        const title = document.getElementById('evtitle').value.trim();
        if (!title) { toast('일정 제목을 적어 주세요'); return; }
        (ev[sel] = ev[sel] || []).push({ id: Date.now().toString(36), time: document.getElementById('evtime').value, title, text: document.getElementById('evtext').value.trim() });
        toast('일정을 저장했습니다');
      } else if (el.id === 'edsave') {
        const title = document.getElementById('edtitle').value.trim();
        if (!title) { toast('일정 제목을 적어 주세요'); return; }
        const found = (ev[sel] || []).find(x => x.id === store.get('evEdit', null));
        if (found) { found.time = document.getElementById('edtime').value; found.title = title; found.text = document.getElementById('edtext').value.trim(); toast('일정을 수정했습니다'); }
        store.set('evEdit', null);
      } else {
        ev[sel] = (ev[sel] || []).filter(x => x.id !== el.dataset.evdel);
        if (!ev[sel].length) delete ev[sel];
        store.set('evEdit', null); toast('일정을 삭제했습니다');
      }
      store.set('events', ev); route(); return;
    }
    if (el.hasAttribute('data-start')) store.set('started', true);
    if (el.dataset.type) {   // 종류를 바꿔도 쓰던 글은 그대로 둔다
      const keep = { v: (document.getElementById('verse') || {}).value, n: (document.getElementById('note') || {}).value };
      store.set('rtype', el.dataset.type);
      route();
      if (keep.v) document.getElementById('verse').value = keep.v;
      if (keep.n) document.getElementById('note').value = keep.n;
      return;
    }
    if (el.dataset.rview) { store.set('rview', el.dataset.rview); recOpen = -1; recEdit = false; route(); }
    if (el.dataset.ctab) { store.set('ctab', el.dataset.ctab); route(); }
    if (el.id === 'vplay') mountPlayer(document.getElementById('vbox'), D.today.video, true);
    if (el.id === 'splay') mountPlayer(document.getElementById('sbox'), D.sermon.video, false);
    if (el.id === 'cplay') mountPlayer(document.getElementById('cbox'), el.dataset.vid, store.get('calSel', todayKey()) === todayKey());
    if (el.dataset.save) {
      const note = document.getElementById('note').value.trim();
      if (!note) { toast('받은 마음을 한 줄이라도 적어 주세요'); return; }
      const recs = store.get('records', []);
      const share = el.dataset.save;
      const rec = { date: todayKey(), type: TYPES.includes(store.get('rtype', '묵상')) ? store.get('rtype', '묵상') : '묵상', share, range: D.today ? D.today.range : '', verse: document.getElementById('verse').value.trim(), note, ts: Date.now() };
      recs.push(rec);
      store.set('records', recs); store.set('rview', share);
      toast(share === 'me' ? '저장되었습니다!' : share === 'church' ? '우리 교회에게 나눴습니다' : '모두에게 나눴습니다'); route();
    }
  });
  document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'bsq') { e.preventDefault(); runSearch(); } });   // 자판의 '검색'·엔터로도 찾는다
  window.addEventListener('hashchange', route);

  const bust = '?d=' + todayKey();
  Promise.all(['today', 'sermon', 'churches', 'plan'].map(n => fetch('data/' + n + '.json' + bust).then(r => r.ok ? r.json() : null).catch(() => null)))
    .then(([t, s, c, p]) => { D.today = normDay(t); D.sermon = s; D.churches = c || []; D.plan = p || {}; Object.values(D.plan).forEach(normDay); route(); });
  route();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
