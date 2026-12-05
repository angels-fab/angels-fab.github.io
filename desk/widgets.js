/*
  바탕화면 위젯 그리기(2026-12-02, 시안 v3 '이대로 구현') — 바탕화면 판(index.html)과 꾸미기 화면(edit.html)이 같이 쓴다. 모양은 widgets.css.
  값 짜임(S = PC 하나의 꾸민 값, DB desk_keys.cfg):
    { theme, ac, alpha, blur, fs, k(전체 크기), r, head, link, bg('photo'|'black'|'color'), bgc, arr('right'|'left'|'top'|'bottom'|'grid'|'free'), name(PC 이름),
      order: [위젯 id…], w: { id: { type, on, size(너비 's'|'m'|'l'), hs(높이 's'|'m'|'l'), view, x, y, …종류별 값 } } }
    위젯 id = 종류 이름(cal · work · eq · rule · ip) 이거나 '하나 더'(cal2 · cal3 …).
  데이터(feed) = DB desk_data 가 준 것(docs/db/desk-widget.sql): events · works · eq{items, sched, notes} · rules{list, recent} · ip · me · can.
  Lively 제약(메모리 desk-widget-lively): 글자 입력 · 휠 굴림이 안 된다 → 입력칸 없음, 목록은 높이에 들어가는 만큼 + '외 n건', 포털 열기는 제목 줄 ↗ 와 검색 단추만.
  장비 단계 = src/pages/EquipmentNext/stage.ts buildStage · src/store/slices/eqSlice.ts buildGroups 와 같은 규칙 — 그쪽을 고치면 여기도.
*/
(function () {
  'use strict';

  /* list = '건수'를 고를 수 있는 보기 */
  var W = {
    cal: { name: '업무일정', path: '#/calendar', views: [['today', '오늘'], ['week', '주간'], ['month', '월간'], ['list', '목록']], list: ['today', 'week', 'list'] },
    work: { name: '업무현황', path: '#/work', views: [['list', '목록'], ['line', '한 줄'], ['sum', '요약']], list: ['list', 'line'] },
    eq: { name: '장비관리', path: '#/equipment', views: [['stage', '단계 요약'], ['mine', '내 담당'], ['next', '다가오는 일정']], list: ['mine', 'next'] },
    rule: { name: '원내 규정', path: '#/resources?tab=rules', views: [['search', '주제 찾기'], ['recent', '최근 개정'], ['both', '둘 다']], list: ['recent', 'both'] },
    ip: { name: 'IP 현황', path: '#/network', views: [['sum', '요약']], list: [] }
  };
  /* 위젯 아이콘 = 포털 메뉴 · 통합검색과 같은 그림(src/components/ds/icons.tsx 의 CalendarMonth · Assessment · Monitor · Gavel · Lan 을 그대로 떠 옴, 2026-12-03 사용자 '포털 아이콘이랑 일치시켜'). 그쪽 그림을 바꾸면 여기도. */
  var ICON = {
    cal: ['0 -960 960 960', '<path d="M180-80q-24 0-42-18t-18-42v-620q0-24 18-42t42-18h65v-28q0-13.6 9-22.8 9-9.2 23.02-9.2t23.5 9.2Q310-861.6 310-848v28h340v-28q0-13.6 9-22.8 9-9.2 23.02-9.2t23.5 9.2Q715-861.6 715-848v28h65q24 0 42 18t18 42v620q0 24-18 42t-42 18H180Zm0-60h600v-430H180v430Zm300-260q-17 0-28.5-11.5T440-440q0-17 11.5-28.5T480-480q17 0 28.5 11.5T520-440q0 17-11.5 28.5T480-400Zm-188.5-11.5Q280-423 280-440t11.5-28.5Q303-480 320-480t28.5 11.5Q360-457 360-440t-11.5 28.5Q337-400 320-400t-28.5-11.5ZM640-400q-17 0-28.5-11.5T600-440q0-17 11.5-28.5T640-480q17 0 28.5 11.5T680-440q0 17-11.5 28.5T640-400ZM480-240q-17 0-28.5-11.5T440-280q0-17 11.5-28.5T480-320q17 0 28.5 11.5T520-280q0 17-11.5 28.5T480-240Zm-188.5-11.5Q280-263 280-280t11.5-28.5Q303-320 320-320t28.5 11.5Q360-297 360-280t-11.5 28.5Q337-240 320-240t-28.5-11.5ZM640-240q-17 0-28.5-11.5T600-280q0-17 11.5-28.5T640-320q17 0 28.5 11.5T680-280q0 17-11.5 28.5T640-240Z"/>'],
    work: ['0 -960 960 960', '<path d="M180-120q-24 0-42-18t-18-42v-600q0-24 18-42t42-18h600q24 0 42 18t18 42v600q0 24-18 42t-42 18H180Zm112.5-423.38Q284-534.75 284-522v215q0 12.75 8.68 21.37 8.67 8.63 21.5 8.63 12.82 0 21.32-8.63 8.5-8.62 8.5-21.37v-215q0-12.75-8.68-21.38-8.67-8.62-21.5-8.62-12.82 0-21.32 8.62Zm166-131Q450-665.75 450-653v346q0 12.75 8.68 21.37 8.67 8.63 21.5 8.63 12.82 0 21.32-8.63 8.5-8.62 8.5-21.37v-346q0-12.75-8.68-21.38-8.67-8.62-21.5-8.62-12.82 0-21.32 8.62Zm166 258Q616-407.75 616-395v88q0 12.75 8.68 21.37 8.67 8.63 21.5 8.63 12.82 0 21.32-8.63 8.5-8.62 8.5-21.37v-88q0-12.75-8.68-21.38-8.67-8.62-21.5-8.62-12.82 0-21.32 8.62Z"/>'],
    eq: ['0 0 24 24', '<path fill-rule="evenodd" d="M11 2H13A1.25 1.25 0 0 1 14.25 3.25V10L13 11.25H17A.5 .5 0 0 1 17.5 11.75V15.25A.5 .5 0 0 1 17 15.75H7A.5 .5 0 0 1 6.5 15.25V11.75A.5 .5 0 0 1 7 11.25H11L9.75 10V3.25A1.25 1.25 0 0 1 11 2ZM5 16.5H19A1 1 0 0 1 20 17.5V21A1 1 0 0 1 19 22H5A1 1 0 0 1 4 21V17.5A1 1 0 0 1 5 16.5ZM11.75 17.5H12.25V21H11.75Z"/><rect x="-1.5" y="-7" width="3" height="7" rx=".5" transform="translate(8.5 12.75) rotate(-40)"/><rect x="-1" y="-6" width="2" height="6" rx=".5" transform="translate(15.5 12.75) rotate(40)"/><rect x="17" y="12.5" width="4" height="2" rx=".5"/>'],
    rule: ['0 -960 960 960', '<path d="M190-180h420q13 0 21.5 8.5T640-150q0 13-8.5 21.5T610-120H190q-13 0-21.5-8.5T160-150q0-13 8.5-21.5T190-180Zm150-194L202-512q-17-17-17.5-41.5T201-596l29-30 224 222-30 30q-17 17-42 17t-42-17Zm296-212L414-810l30-29q18-17 42.5-16.5T528-838l138 138q17 17 17 42t-17 42l-30 30Zm181 405L302-696l42-42 515 515q9 9 9 21t-9 21q-9 9-21 9t-21-9Z"/>'],
    ip: ['0 -960 960 960', '<path d="M120-140v-150q0-24.75 17.63-42.38Q155.25-350 180-350h60v-100q0-24.75 17.63-42.38Q275.25-510 300-510h150v-100h-60q-24.75 0-42.37-17.63Q330-645.25 330-670v-150q0-24.75 17.63-42.38Q365.25-880 390-880h180q24.75 0 42.38 17.62Q630-844.75 630-820v150q0 24.75-17.62 42.37Q594.75-610 570-610h-60v100h150q24.75 0 42.38 17.62Q720-474.75 720-450v100h60q24.75 0 42.38 17.62Q840-314.75 840-290v150q0 24.75-17.62 42.37Q804.75-80 780-80H600q-24.75 0-42.37-17.63Q540-115.25 540-140v-150q0-24.75 17.63-42.38Q575.25-350 600-350h60v-100H300v100h60q24.75 0 42.38 17.62Q420-314.75 420-290v150q0 24.75-17.62 42.37Q384.75-80 360-80H180q-24.75 0-42.37-17.63Q120-115.25 120-140Z"/>']
  };
  function icon(t) { var a = ICON[t]; return '<svg class="ic" viewBox="' + a[0] + '" fill="currentColor" aria-hidden="true">' + a[1] + '</svg>'; }
  var TYPES = ['cal', 'work', 'eq', 'rule', 'ip'];
  var NEW = {
    cal: { size: 'm', hs: 'm', view: 'list', common: true, mask: false },
    work: { size: 'm', hs: 'm', view: 'list', scope: 'all' },
    eq: { size: 'm', hs: 'm', view: 'stage' },
    rule: { size: 's', hs: 's', view: 'search' },
    ip: { size: 's', hs: 'm', view: 'sum' }
  };
  /* 너비 · 높이는 따로 고른다(2026-12-03 사용자 '높이 · 너비 개별 조절 · 끄트머리를 잡고 조절'). 높이는 늘 정한다 — 그 높이에 들어가는 만큼 채우고
     넘치는 줄은 덜어 내 '외 n건'(fit). 화면 px = 값 × 전체 크기(k).
     각각 3단계(2026-12-04 사용자 '아예 자동 높이를 빼 · 너비 · 높이를 각각 3단계로' — 높이 자동 · '건수' · 아주 넓게 · 아주 높게를 걷음.
     예전 값은 fix 가 맞춰 옮긴다: 아주 → 넓게 · 높게, 자동 → 월간 달력은 높게 · 규정은 낮게 · 나머지는 보통).
     단계는 칸으로 맞춘다(2026-12-04 사용자 '모든 창 사이 여백 · 크기 일괄 정리 — 세련되게'): 너비 = 120px 칸 2 · 3 · 4개, 높이 = 90px 칸 2 · 3 · 4개(칸 사이 = 간격 G).
     그래서 나란히 · 겹쳐 놓으면 딱 맞는다 — 좁게 둘 = 넓게 · 낮게 둘 = 높게 (예전 280 · 380 · 500 · 640 / 180 · 290 · 420 · 580) */
  var WIDTH = { s: 260, m: 400, l: 540 };
  var HEIGHT = { s: 200, m: 310, l: 420 }, RANK = { s: 1, m: 2, l: 3 };
  var SIZES = [['s', '좁게'], ['m', '보통'], ['l', '넓게']];
  var HSIZES = [['s', '낮게'], ['m', '보통'], ['l', '높게']];
  var THEMES = [['glass', '유리'], ['dark', '어두운 판'], ['light', '밝은 판'], ['line', '테두리만'], ['bare', '글자만']];
  var ACS = [['#5b9dff', '파랑'], ['#2cc7b8', '청록'], ['#5fc66a', '초록'], ['#f2a33a', '주황'], ['#f06a9b', '분홍'], ['#9b8cff', '보라'], ['#dfe3ea', '흰색']];
  var ARRS = [['right', '오른쪽'], ['left', '왼쪽'], ['top', '위'], ['bottom', '아래'], ['grid', '격자 이동'], ['free', '자유 이동']];
  var ALPHA0 = { glass: 52, dark: 90, light: 94 };
  var KS = [[0.85, '작게'], [1, '보통'], [1.2, '크게'], [1.4, '아주 크게']];
  var FSS = [[0.92, '작게'], [1, '보통'], [1.14, '크게'], [1.3, '아주 크게']];
  var M = 36, G = 20, TASKBAR = 48;
  /* 밝은 판에서는 흰 강조색이 안 보인다 — 무채색(흰색)을 고르면 그 판에서만 진한 색으로 */
  var NEUTRAL = '#dfe3ea', NEUTRAL_ON_LIGHT = '#2b3340';
  var WD = ['일', '월', '화', '수', '목', '금', '토'];
  var RULE_TAGS = ['여비', '구매', '연구장비', '보안'];

  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function mk(type, over) { var x = clone(NEW[type]); x.type = type; x.on = true; if (over) Object.keys(over).forEach(function (k) { x[k] = over[k]; }); return x; }
  function defState(can) {
    var s = { theme: 'glass', ac: '#5b9dff', alpha: 52, blur: 22, fs: 1, k: 1, r: 14, head: true, link: true, bg: 'photo', bgc: '#20304f', arr: 'right', name: '', rtags: RULE_TAGS.slice(),
      order: ['cal', 'work', 'eq', 'rule'], w: { cal: mk('cal'), work: mk('work'), eq: mk('eq'), rule: mk('rule', { on: false }) } };
    if (can && can.ip) { s.order.push('ip'); s.w.ip = mk('ip', { on: false }); }
    return s;
  }
  /* 저장된 값을 지금 판에 맞춘다 — 빠진 값 채우기 · 모르는 위젯 빼기 · IP 는 볼 수 있는 사람만.
     저장된 값은 믿지 않는다(바탕화면 조절 창은 로그인 없이 그 PC 열쇠만으로 저장한다 — desk_cfg_put): 아는 칸만 새로 담고,
     고르는 값은 정해진 것 중 하나 · 숫자는 숫자 · 색은 #rrggbb · 위젯 id 는 '종류(+숫자)'만. 여기서 걸러 두므로 그리는 쪽은 값을 그대로 HTML 에 넣는다 */
  var HEX = /^#[0-9a-f]{6}$/i, BGS = ['photo', 'black', 'color'];
  function has(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  function isNum(v) { return typeof v === 'number' && isFinite(v); }
  function num(v, d, lo, hi) { return Math.max(lo, Math.min(hi, isNum(v) ? v : d)); }
  function oneOf(list, v, d) { return list.some(function (t) { return t[0] === v; }) ? v : d; }
  function hex(v, d) { return typeof v === 'string' && HEX.test(v) ? v : d; }
  function flag(v, d) { return v === undefined ? d : !!v; }
  /* 규정 주제(꾸미기 화면에서 친 글) — 꺾쇠 · 따옴표 같은 글자는 빼고 12자 · 8개까지, 같은 것은 하나만 */
  function cleanTag(t) { return typeof t === 'string' ? t.replace(/[<>"&'`\\]/g, '').replace(/\s+/g, ' ').trim().slice(0, 12) : ''; }
  function tagList(v, d) {
    if (!Array.isArray(v)) return d.slice();
    var out = [];
    v.forEach(function (t) { t = cleanTag(t); if (t && out.indexOf(t) < 0 && out.length < 8) out.push(t); });
    return out;
  }
  function fix(cfg, can) {
    var d = defState(can), c = cfg && typeof cfg === 'object' ? cfg : null;
    if (!c || !c.w || typeof c.w !== 'object' || !Array.isArray(c.order)) return d;
    var s = {
      theme: oneOf(THEMES, c.theme, d.theme), ac: hex(c.ac, d.ac), alpha: num(c.alpha, d.alpha, 20, 100), blur: num(c.blur, d.blur, 0, 40),
      fs: num(c.fs, d.fs, 0.6, 2), k: num(c.k, d.k, 0.6, 2), r: num(c.r, d.r, 0, 40), head: flag(c.head, d.head), link: flag(c.link, d.link),
      bg: BGS.indexOf(c.bg) >= 0 ? c.bg : d.bg, bgc: hex(c.bgc, d.bgc), arr: oneOf(ARRS, c.arr, d.arr),
      name: typeof c.name === 'string' ? c.name.slice(0, 20) : '', rtags: tagList(c.rtags, d.rtags), order: [], w: {}
    };
    c.order.forEach(function (id) {
      var o = typeof id === 'string' && has(c.w, id) ? c.w[id] : null, t = o && typeof o === 'object' ? o.type : null;
      if (typeof t !== 'string' || !has(W, t) || has(s.w, id) || (t === 'ip' && !(can && can.ip))) return;
      if (id !== t && !(id.indexOf(t) === 0 && /^\d{1,3}$/.test(id.slice(t.length)))) return;
      var n = NEW[t], xy = isNum(o.x) && isNum(o.y);
      var vw = oneOf(W[t].views, o.view, n.view), hs = o.hs === 'xl' ? 'l' : o.hs === 'a' ? (t === 'rule' ? 's' : vw === 'month' ? 'l' : 'm') : o.hs;
      var x = { type: t, on: !!o.on, size: oneOf(SIZES, o.size === 'xl' ? 'l' : o.size, n.size), hs: oneOf(HSIZES, hs, n.hs), view: vw, x: xy ? o.x : null, y: xy ? o.y : null };
      if (t === 'cal') { x.common = flag(o.common, n.common); x.mask = !!o.mask; }
      if (t === 'work') x.scope = o.scope === 'mine' ? 'mine' : 'all';
      s.w[id] = x; s.order.push(id);
    });
    d.order.forEach(function (t) { if (!has(s.w, t)) { s.w[t] = mk(t, { on: false }); s.order.push(t); } });
    return s;
  }
  /* 목록에 보이는 차례 — 종류 차례(TYPES) · 같은 종류는 만든 차례(cal · cal2 …). S.order 는 놓는 차례(나중에 켠 위젯이 뒤)라 따로 둔다 */
  function listOrder(S) {
    function n(id) { return +id.replace(/^[a-z]+/, '') || 1; }
    return S.order.slice().sort(function (a, b) { return TYPES.indexOf(S.w[a].type) - TYPES.indexOf(S.w[b].type) || n(a) - n(b); });
  }
  function acEff(S, c) { return S.theme === 'light' && c === NEUTRAL ? NEUTRAL_ON_LIGHT : c; }
  function ruleView(S, o) { return S.link ? o.view : 'recent'; }
  function viewOf(S, o) { return o.type === 'rule' ? ruleView(S, o) : o.view; }

  /* ── 날짜 ── */
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function ymd(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function parseDay(s) { var a = String(s).slice(0, 10).split('-'); return new Date(+a[0], +a[1] - 1, +a[2]); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (ch) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]; }); }
  function find(a, f) { for (var i = 0; i < a.length; i++) if (f(a[i])) return a[i]; return null; }

  /* 일정 종류 — src/store/slices/calSlice.ts classifyTag 와 같은 규칙(제목 앞 [구분] 먼저, 없으면 낱말) */
  function kindOf(title) {
    var m = (title || '').match(/^\s*\[([^\]]+)\]/), s = m ? m[1] : (title || '');
    if (m && /연차|반차|휴가|사가/.test(s)) return 'leave';
    if (/회의|미팅|보고|위원회/.test(s)) return 'meeting';
    if (m && /업무/.test(s)) return 'work';
    if (/행사|교육|세미나|워크숍|강의|학회|심포지엄/.test(s)) return 'edu';
    if (/출장|실사|방문/.test(s)) return 'trip';
    return 'etc';
  }
  /* 보이는 제목 — members.ts eventContent 와 같게: [구분] · '@참석자' 떼고, 출장은 국내/국외 · 괄호 벗김 */
  function cleanTitle(title, kind) {
    var t = (title || '').replace(/^\s*\[[^\]]*\]\s*/, '');
    var at = t.indexOf('@');
    if (at >= 0) t = t.slice(0, at);
    t = t.trim();
    if (kind === 'trip') t = t.replace(/^\s*(국내|국외|해외)\s*/, '').replace(/\(([^)]*)\)/g, '$1').trim();
    return t || (title || '').trim();
  }

  /* 한 번 그릴 때 쓰는 것들 — 오늘 · 날짜 계산 */
  function makeCtx(S, feed, env) {
    var now = env.now || new Date(), T0 = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    var c = { S: S, feed: feed || {}, env: env, now: now, T0: T0, nowHm: pad(now.getHours()) + ':' + pad(now.getMinutes()) };
    c.off = function (s) { return Math.round((parseDay(s) - T0) / 864e5); };
    c.addD = function (n) { var d = new Date(T0); d.setDate(d.getDate() + n); return d; };
    c.md = function (n) { var d = c.addD(n); return (d.getMonth() + 1) + '/' + d.getDate(); };
    return c;
  }
  function ddc(dd) {
    if (dd == null) return '';
    if (dd < 0) return '<span class="dd hot">' + (-dd) + '일 지남</span>';
    return '<span class="dd ' + (dd <= 2 ? 'hot' : dd <= 7 ? 'warm' : 'cool') + '">' + (dd === 0 ? 'D-day' : 'D-' + dd) + '</span>';
  }
  function more(total, cap) { return total > cap ? '<div class="more">외 ' + (total - cap) + '건</div>' : ''; }
  var WAIT = { cnt: '', html: '<div class="none">불러오는 중…</div>' };

  /* ── 크기에 따른 배치(2026-12-03 사용자 '크기 조합별 내용 배치도 디자인 고민 잘해서' → 같은 날 '크기 · 비율별 배치가 마음에 안 든다'(넓은 IP 위젯이 절반 넘게 비어 있었다) → 2차) ──
     원칙: 높이를 정한 판은 비워 두지 않는다 — ① 큰 숫자 · 날짜 · 칸은 남는 높이만큼 늘어난다 ② 자리가 남으면 덜 중요한 내용을 더 그린다(뒤 날짜 일정 · 다가오는 장비 일정 · IP 자리 하나하나) ③ 맨 아래 줄(재승인 · 확인)은 바닥에 붙인다.
     fh 높이를 정함(12/4 부터 늘) → 줄을 넉넉히(cap 30) 그리고 fit 이 넘치는 줄을 덜어 냄.
     two 아주 넓게 → 목록 두 단. land 가로로 긴 모양(보통 너비 이상 · 너비 단계 > 높이 단계) → 왼쪽에 날짜 · 숫자 · 달력을 세우고 오른쪽에 목록.
     tiles 낮게(180)인 넓은 장비 단계 → 막대 대신 4×2 칸(보통 높이부터는 막대 | 다가오는 일정) */
  function boxOf(o) {
    var fh = o.hs !== 'a', R = RANK[o.size], H = RANK[o.hs], land = fh && R >= 2 && R > H;
    return { fh: fh, R: R, H: H, cap: fh ? 30 : o.n, two: o.size === 'xl', land: land, tiles: land && H === 1 };
  }
  /* 목록 묶음 — 줄(.fx) + '외 n건'. data-tot = 전체 수(fit 이 줄을 덜어 내면 '외 n건'을 다시 쓴다). two = true 두 단 · 글자면 그 모양 이름(sg = 자리 칸). tc = 시간 칸 너비 · unit = 세는 말(없으면 건) */
  function lst(rows, shown, total, two, tc, unit) {
    return '<div class="lst' + (two === true ? ' c2' : two ? ' ' + two : '') + '" data-tot="' + total + '"' + (unit ? ' data-u="' + unit + '"' : '') + (tc ? ' style="--tc:' + tc + '"' : '') + '><div class="li">' + rows + '</div><div class="more">' + (total > shown ? '외 ' + (total - shown) + (unit || '건') : '') + '</div></div>';
  }
  /* 높이를 정한 위젯 — 본문(.bd)이 넘치면 줄(.fx)을 하나씩 감춘다: 중요도(data-p, 작을수록 먼저 · 없으면 1)가 낮은 것부터, 같으면 뒤에서부터.
     줄이 다 빠진 묶음(.grp — 날짜 머리 · 내일 · 구분선)은 같이 감추고, 목록마다 '외 n건'을 고쳐 쓴다 */
  function fit(el) {
    var bd = el.querySelector('.bd'); if (!bd) return;
    /* 넘침 = 본문 밖으로 나감, 또는 남는 높이를 나눠 갖는 칸(자리 칸 · 월간 달력)이 제 높이보다 커서 아래 줄(바닥 줄 · 다가오는 일정)을 덮음 */
    var tight = bd.querySelectorAll('.lst.sg > .li, .mg');
    /* 칸의 마지막 줄이 칸 바닥을 넘었나(반 픽셀까지는 봐준다) */
    function spill(t) {
      var q = t.querySelectorAll(t.classList.contains('mg') ? '.mw:not(.gone) > *' : '.fx:not(.gone)'), k = q[q.length - 1];
      return !!k && k.getBoundingClientRect().bottom > t.getBoundingClientRect().bottom + 0.5;
    }
    function over() {
      if (bd.scrollHeight > bd.clientHeight + 1 || bd.scrollWidth > bd.clientWidth + 1) return true;
      for (var i = 0; i < tight.length; i++) if (spill(tight[i])) return true;
      return false;
    }
    function sync() {
      [].forEach.call(bd.querySelectorAll('.grp'), function (g) { g.classList.toggle('gone', !g.querySelector('.fx:not(.gone)')); });
      [].forEach.call(bd.querySelectorAll('.lst'), function (l) {
        var shown = l.querySelectorAll('.fx:not(.gone)').length, rest = +l.dataset.tot - shown;
        /* 자리 칸은 한 곳도 못 그리면 '외 n곳'도 뺀다(제목 줄에 '자리 n곳'이 있다) */
        l.lastChild.textContent = rest > 0 && (shown || !l.classList.contains('sg')) ? '외 ' + rest + (l.dataset.u || '건') : '';
      });
    }
    /* 자리 칸(.lst.sg — IP 자리) — 안 넘치는 한에서 단 수를 줄여 줄을 늘린다(자리가 적어도 판이 찬다 · 줄 높이는 남는 만큼 늘어난다) */
    var sg = bd.querySelector('.lst.sg > .li');
    if (sg) {
      var sc = +getComputedStyle(sg).getPropertyValue('--sc') || 2;
      for (var q = 1; q < sc; q++) { sg.style.setProperty('--sc', q); if (!over()) break; sg.style.removeProperty('--sc'); }
    }
    if (!over()) return;
    /* 가로로 긴 모양(.land)은 왼쪽 · 오른쪽 칸이 따로 논다 — 넘치지 않는 칸의 줄은 건드리지 않는다(달력이 넘친다고 오른쪽 일정을 덜어 내지 않게) */
    function colOf(x) { var l = x.closest('.land'); if (!l) return null; while (x.parentNode !== l) x = x.parentNode; return x; }
    function colOver(c) {
      if (c.scrollHeight > c.clientHeight + 1 || c.scrollWidth > c.clientWidth + 1) return true;
      for (var i = 0; i < tight.length; i++) if (c.contains(tight[i]) && spill(tight[i])) return true;
      return false;
    }
    var L = [].map.call(bd.querySelectorAll('.fx'), function (x, i) { return { x: x, i: i, p: x.dataset.p == null ? 1 : +x.dataset.p, c: colOf(x) }; });
    L.sort(function (a, b) { return a.p - b.p || b.i - a.i; });
    for (var k = 0; k < L.length && over(); k++) { if (L[k].c && !colOver(L[k].c)) continue; L[k].x.classList.add('gone'); sync(); }
  }
  /* 끝 잡고 크기 바꾸기 — (x, y) 가 위젯 가장자리 띠(안으로 inn · 밖으로 out) 안이면 그쪽('n' · 's' + 'e' · 'w', 모서리는 둘 다 · 넉넉히), 아니면 ''. 좌표는 위젯이 놓인 판 기준.
     띠가 위젯 밖으로도 나가 있다 — 가장자리를 조금 벗어나 눌러도 잡힌다(2026-12-03 사용자 '모서리가 잘 안 잡힌다') */
  function edge(el, x, y, inn, out) {
    var l = el.offsetLeft, t = el.offsetTop, dl = x - l, dr = l + el.offsetWidth - x, dt = y - t, db = t + el.offsetHeight - y, c = inn * 2.4;
    if (Math.min(dl, dr, dt, db) < -(out || 0)) return '';
    var v = dt < inn ? 'n' : db < inn ? 's' : '', h = dl < inn ? 'w' : dr < inn ? 'e' : '';
    if (v && !h) h = dl < c ? 'w' : dr < c ? 'e' : '';
    else if (h && !v) v = dt < c ? 'n' : db < c ? 's' : '';
    return v + h;
  }
  /* 끈 크기(화면 px)를 가장 가까운 단계로 — 가로로 끌면 너비, 세로로 끌면 높이 */
  function snapSize(S, o, z, w, h) {
    function near(T, v, f) { var best = null, bd = Infinity; Object.keys(T).forEach(function (key) { var d = Math.abs(T[key] * S.k * (f || 1) - v); if (d < bd) { bd = d; best = key; } }); return best; }
    return { size: /[ew]/.test(z) ? near(WIDTH, w) : o.size, hs: /[ns]/.test(z) ? near(HEIGHT, h, Math.max(1, S.fs)) : o.hs };
  }
  /* 정한 높이(px) — 글자를 키우면 같은 비율로 커진다(글자만 커지면 낮게에서 기본 줄도 안 들어간다). 줄일 땐 그대로 */
  function hpx(S, hs) { return Math.round(HEIGHT[hs] * S.k * Math.max(1, S.fs)); }
  function sizeName(o) {
    function lb(L, v) { return L.filter(function (x) { return x[0] === v; })[0][1]; }
    return '너비 ' + lb(SIZES, o.size) + ' · 높이 ' + lb(HSIZES, o.hs);
  }

  /* ── 업무일정 ── */
  /* 일정 한 건 = 한 줄. 여러 날 일정은 보이는 첫날(지금 진행 중이면 오늘)에 한 번만, 시간 자리에 '~끝날' */
  function calItems(c) {
    if (c.cal) return c.cal;
    var out = (c.feed.events || []).map(function (e) {
      var sd = String(e.start).slice(0, 10), ed = String(e.end || e.start).slice(0, 10);
      if (ed < sd) ed = sd;
      var s = c.off(sd), en = c.off(ed), kind = kindOf(e.title);
      var d = s < 0 && en >= 0 ? 0 : s;
      var t = e.allDay ? '' : String(e.start).slice(11, 16), label, sortT = '';
      if (en > s && (e.allDay || s < d)) label = '~' + (parseDay(ed).getMonth() + 1) + '/' + parseDay(ed).getDate();
      else if (!t) label = '종일';
      else { label = t.replace(/^0/, ''); sortT = t; }
      var endT = !e.allDay && String(e.end || '').length > 10 ? String(e.end).slice(11, 16) : '';
      var past = en < 0 || (d === 0 && en === 0 && !!sortT && (endT ? endT <= c.nowHm : t < c.nowHm));
      return { s: s, e: en, d: d, t: sortT, label: label, k: kind, n: cleanTitle(e.title, kind), loc: e.loc || '', c: !!e.common, past: past };
    }).sort(function (a, b) { return a.d - b.d || (a.t < b.t ? -1 : a.t > b.t ? 1 : 0); });
    var nx = false;
    out.forEach(function (x) { if (!nx && x.d === 0 && x.t && !x.past) { x.now = true; nx = true; } });
    c.cal = out;
    return out;
  }
  /* 가리기 = 연차와 내 개인 일정(구분 없는 내 일정)은 시간만 남기고 제목 · 장소 · 종류 색을 감춘다. 공통 일정은 개인 일정이 아니다 */
  function calHid(o) { return function (e) { return o.mask && (e.k === 'leave' || (e.k === 'etc' && !e.c)); }; }
  /* 날짜 칸 · 일정 줄을 누르면 뜨는 그날 일정(2026-12-03 사용자 '+1 을 눌러 볼 수가 없다 · 잘린 제목을 보고 싶다' → 월간, 이어서 '주간도') — 칸에서는 잘리는 제목을 끝까지, '+n' 으로 접힌 것까지 모두.
     누를 수 있는 것 = data-d(오늘에서 며칠 뒤)가 붙은 것: 월간 날짜 칸 · 주간 요일 칸(일정 있는 날만) · 모든 보기의 일정 줄. 띄우는 건 바탕화면 판(index.html)이 한다. tc = 시간 칸 너비(여러 날 일정은 '12/3~12/5') */
  function dayPop(S, feed, env, id, off) {
    var o = S.w[id];
    if (!o || o.type !== 'cal' || !feed || !feed.events) return null;
    var c = makeCtx(S, feed, env), hid = calHid(o), d = c.addD(off), wide = false;
    var L = calItems(c).filter(function (e) { return (o.common || !e.c) && e.s <= off && off <= e.e; });
    if (!L.length) return null;
    var h = L.map(function (e) {
      var m = hid(e), label = e.label;
      if (e.e > e.s) { label = c.md(e.s) + '~' + c.md(e.e); wide = true; }
      return '<div class="ev"><span class="t">' + label + '</span><span class="chip ' + (m ? 'k-mask' : 'k-' + e.k) + '"><b>' + (m ? '개인 일정' : esc(e.n)) + '</b>' + (e.loc && !m ? '<i>' + esc(e.loc) + '</i>' : '') + '</span></div>';
    }).join('');
    return { title: (d.getMonth() + 1) + '월 ' + d.getDate() + '일 (' + WD[d.getDay()] + ')', html: h, tc: wide ? '6.2em' : '3.4em' };
  }
  function calBody(o, c) {
    if (!c.feed.events) return WAIT;
    var b = boxOf(o), R = b.R, h = '', cnt = '', cap = b.cap, T0 = c.T0;
    var E = calItems(c).filter(function (e) { return o.common || !e.c; });
    var hid = calHid(o);
    function nm(e) { return hid(e) ? '개인 일정' : esc(e.n); }
    function kc(e) { return hid(e) ? 'k-mask' : 'k-' + e.k; }
    function on(e, x) { return e.s <= x && x <= e.e; }
    /* p = 덜어 낼 차례(작을수록 먼저) — 내일 · 다가오는 일정은 0 */
    function row(e, label, p) {
      return '<div class="ev fx' + (e.past ? ' past' : e.now ? ' now' : '') + '" data-d="' + e.d + '"' + (p != null ? ' data-p="' + p + '"' : '') + '><span class="t">' + label + '</span><span class="chip ' + kc(e) + '"><b>' + nm(e) + '</b>' + (R > 1 && e.loc && !hid(e) ? '<i>' + esc(e.loc) + '</i>' : '') + '</span></div>';
    }
    function dots(a) { return a.slice(0, 3).map(function (e) { return '<u class="' + kc(e) + '"></u>'; }).join(''); }
    /* 날짜마다 묶은 줄 — name(며칠 뒤) = 날짜 머리 글 · p(일정) = 덜어 낼 차례 · lab(일정) = 시간 칸 글 */
    function byDay(list, name, p, lab) {
      var last = null, g = '';
      list.forEach(function (e) {
        if (e.d !== last) { if (last != null) g += '</div>'; last = e.d; g += '<div class="grp"><div class="day">' + name(e.d) + '</div>'; }
        g += row(e, lab ? lab(e) : e.label, p ? p(e) : null);
      });
      return last != null ? g + '</div>' : '';
    }
    function mdw(n) { var d = c.addD(n); return (d.getMonth() + 1) + '월 ' + d.getDate() + '일 (' + WD[d.getDay()] + ')'; }
    /* 뒤 날짜 일정은 먼 날부터 덜어 낸다 */
    function far(e) { return 1 - e.d; }
    var L;
    if (o.view === 'list') {
      /* 높이를 정했으면 7일 뒤 일정도 이어서 — 자리가 모자라면 먼 날부터 빠진다 */
      var n7 = E.filter(function (e) { return e.d >= 0 && e.d <= 6; }).length;
      L = E.filter(function (e) { return e.d >= 0 && (b.fh || e.d <= 6); });
      h = L.length ? lst(byDay(L.slice(0, cap), function (n) { return (n === 0 ? '오늘 · ' : n === 1 ? '내일 · ' : '') + mdw(n); }, function (e) { return e.d <= 6 ? null : far(e); }), Math.min(L.length, cap), L.length, b.two)
        : '<div class="none">' + (b.fh ? '다가오는 일정이 없습니다' : '7일 안에 일정이 없습니다') + '</div>';
      cnt = '7일 ' + n7 + '건';
    } else if (o.view === 'today') {
      /* 가로로 긴 모양이면 날짜를 왼쪽에 세우고 일정은 오른쪽. 높이를 정했으면 내일 · 그 뒤 날짜 일정을 이어서(먼 날부터 빠진다) */
      L = E.filter(function (e) { return e.d === 0; });
      var tm = E.filter(function (e) { return e.d === 1; }), tmN = R === 1 ? 0 : R >= 3 ? 3 : 1;
      var td = L.length ? lst(L.slice(0, cap).map(function (e) { return row(e, e.label); }).join(''), Math.min(L.length, cap), L.length, b.two && !b.land) : '<div class="none">오늘 일정 없음</div>';
      if (b.fh) td += byDay(E.filter(function (e) { return e.d >= 1; }).slice(0, cap), function (n) { return n === 1 ? '내일' : mdw(n); }, far);
      else if (tmN && tm.length) td += '<div class="grp"><div class="day">내일</div>' + tm.slice(0, tmN).map(function (e) { return row(e, e.label, 0); }).join('') + '</div>';
      h = '<div class="td' + (b.land ? ' land' : '') + '"><div class="big"><b>' + T0.getDate() + '</b><span>' + (T0.getMonth() + 1) + '월 · ' + WD[T0.getDay()] + '요일</span></div><div class="tdl">' + td + '</div></div>';
      cnt = '오늘 ' + L.length + '건';
    } else if (o.view === 'week') {
      var dow = T0.getDay(), st = -dow;
      h = '<div class="ws">';
      for (var i = 0; i < 7; i++) {
        var wE = E.filter(function (e) { return on(e, st + i); });
        h += '<div class="wd' + (i === dow ? ' on' : '') + (i === 0 ? ' sun' : '') + '"' + (wE.length ? ' data-d="' + (st + i) + '"' : '') + '><span>' + WD[i] + '</span><b>' + c.addD(st + i).getDate() + '</b><i>' + dots(wE) + '</i></div>';
      }
      h += '</div>';
      L = E.filter(function (e) { return e.d >= 0 && e.d <= st + 6; });
      h += L.length ? lst(L.slice(0, cap).map(function (e) { return row(e, WD[c.addD(e.d).getDay()] + ' ' + e.label); }).join(''), Math.min(L.length, cap), L.length, b.two, '5em') : '<div class="none">이번 주 남은 일정 없음</div>';
      /* 높이를 정했으면 다음 주부터의 일정을 이어서(먼 날부터 빠진다) */
      var nxw = b.fh ? E.filter(function (e) { return e.d > st + 6; }).slice(0, cap) : [];
      if (nxw.length) h += '<div class="grp"><div class="hr"></div><div style="--tc:5.4em">' + nxw.map(function (e) { return row(e, c.md(e.d) + (e.label !== '종일' ? ' ' + e.label : ''), far(e)); }).join('') + '</div></div>';
      cnt = '이번 주 ' + E.filter(function (e) { return e.s <= st + 6 && e.e >= st; }).length + '건';
    } else {
      /* 월간 — 높이를 정하면 칸이 남는 높이를 나눠 갖고, 모자라면 지난 주부터(그다음 먼 주부터) 접어 이번 주가 남는다.
         일정 이름은 칸이 넉넉할 때(넓게 이상 · 높이를 정했으면 높게 이상), 아니면 점. 가로로 긴 모양이면 달력은 왼쪽 · 다가오는 일정은 오른쪽(이름은 오른쪽 목록에 있으니 칸에는 점) */
      var y = T0.getFullYear(), m = T0.getMonth(), first = new Date(y, m, 1), n = new Date(y, m + 1, 0).getDate(), lead = first.getDay(), base = Math.round((first - T0) / 864e5);
      var names = !b.land && R >= 3 && (!b.fh || b.H >= 3), cells = [];
      for (var bl = 0; bl < lead; bl++) cells.push('<div></div>');
      for (var d = 1; d <= n; d++) {
        var off = base + d - 1, dayE = E.filter(function (e) { return on(e, off); });
        /* 일정이 있는 날은 누를 수 있다(data-d = 오늘에서 며칠 뒤) — 누르면 판이 dayPop 으로 그날 일정을 띄운다 */
        var cell = '<div class="mc' + (off === 0 ? ' on' : '') + ((lead + d - 1) % 7 === 0 ? ' sun' : '') + (off < 0 ? ' old' : '') + '"' + (dayE.length ? ' data-d="' + off + '"' : '') + '><b>' + d + '</b>';
        if (names) cell += dayE.length ? '<em class="' + kc(dayE[0]) + '">' + nm(dayE[0]) + '</em>' + (dayE.length > 1 ? '<s>+' + (dayE.length - 1) + '</s>' : '') : '';
        else cell += '<i>' + dots(dayE) + '</i>';
        cells.push(cell + '</div>');
      }
      var cw = Math.floor((lead + T0.getDate() - 1) / 7), weeks = Math.ceil(cells.length / 7);
      h = '<div class="mt">' + y + '년 ' + (m + 1) + '월</div><div class="mg' + (names ? ' nm' : '') + '">' + WD.map(function (w) { return '<div class="mh">' + w + '</div>'; }).join('');
      for (var wi = 0; wi < weeks; wi++) h += '<div class="mw' + (wi === cw ? '' : ' fx') + '"' + (wi === cw ? '' : ' data-p="' + (wi < cw ? wi + 1 : 20 - (wi - cw)) + '"') + '>' + cells.slice(wi * 7, wi * 7 + 7).join('') + '</div>';
      h += '</div>';
      var up = R > 1 ? E.filter(function (e) { return e.d >= 0; }).slice(0, b.land ? cap : b.fh ? 5 : R >= 3 ? 3 : 2) : [];
      var upRows = up.map(function (e) { return row(e, c.md(e.d) + (e.label !== '종일' ? ' ' + e.label : ''), 0); }).join('');
      if (b.land) h = '<div class="mo land"><div class="mol">' + h + '</div><div class="mor" style="--tc:5.4em">' + (upRows || '<div class="none">다가오는 일정 없음</div>') + '</div></div>';
      else if (up.length) h += '<div class="grp up"><div class="hr"></div><div style="--tc:5.4em">' + upRows + '</div></div>';
      cnt = (m + 1) + '월 ' + E.filter(function (e) { return e.s <= base + n - 1 && e.e >= base; }).length + '건';
    }
    return { cnt: cnt, html: h };
  }

  /* ── 업무현황 ── 진행 중(내 담당 + 센터 공통), 마감 있는 것 먼저 */
  function workBody(o, c) {
    if (!c.feed.works) return WAIT;
    var b = boxOf(o);
    var A = c.feed.works.filter(function (x) { return o.scope === 'all' || x.mine; }).map(function (x) {
      return { n: x.title, p: x.project || '', team: x.team && !x.mine, dd: /^\d{4}-\d{2}-\d{2}/.test(x.plan || '') ? c.off(x.plan) : null };
    }).sort(function (a, b) { return (a.dd == null) - (b.dd == null) || (a.dd || 0) - (b.dd || 0); });
    var h = '';
    function line(x) { return '<div class="wk one fx"><div><b>' + esc(x.n) + '</b></div>' + ddc(x.dd) + '</div>'; }
    if (o.view === 'sum') {
      /* 요약 — 숫자 셋 + 마감 가까운 업무. 가로로 긴 모양이면 숫자를 왼쪽에 세로로 */
      var late = A.filter(function (x) { return x.dd != null && x.dd < 0; }).length, soon = A.filter(function (x) { return x.dd != null && x.dd >= 0 && x.dd <= 7; }).length;
      var top = A.slice(0, b.fh ? b.cap : [0, 1, 2, 3, 4][b.R]);
      h = '<div class="sm' + (b.land ? ' land' : '') + '"><div class="nums"><div><b>' + A.length + '</b><span>진행 중</span></div><div><b>' + soon + '</b><span>7일 안 마감</span></div><div class="' + (late ? 'bad' : '') + '"><b>' + late + '</b><span>기한 지남</span></div></div>'
        + (top.length ? '<div class="grp">' + (b.land ? '' : '<div class="hr"></div>') + top.map(line).join('') + '</div>' : '') + '</div>';
    } else {
      h = A.length ? lst(A.slice(0, b.cap).map(o.view === 'line' ? line : function (x) {
        return '<div class="wk fx"><div><b>' + esc(x.n) + '</b><span>' + esc([x.p, x.team ? '센터 공통' : ''].filter(Boolean).join(' · ')) + '&nbsp;</span></div>' + ddc(x.dd) + '</div>';
      }).join(''), Math.min(A.length, b.cap), A.length, b.two) : '<div class="none">진행 중인 업무 없음</div>';
    }
    return { cnt: '진행 중 ' + A.length + '건', html: h };
  }

  /* ── 장비관리 ── 단계는 장비 화면(EquipmentNext)과 같은 규칙으로 여기서 센다 */
  var FLOW = ['prep', 'pre', 'bid', 'eval', 'nego', 'make', 'install', 'edu'];
  var ST_LABEL = { prep: '도입 준비', pre: '사전규격', bid: '구매공고', eval: '기술평가', nego: '기술협상', make: '장비제작', install: '장비설치', edu: '담당자 교육', done: '도입 완료', hold: '보류' };
  var STAGE_RULE = { pre: { days: 6, biz: true }, bid: { days: 42 }, eval: { days: 14 }, nego: { days: 14 } };
  var RE_DAYS = 12, EXT_MAX = 4, SCHED_KEYS = ['pre', 'bid', 'eval', 'nego', 'make', 'install'];
  var DAY = 864e5;
  function dayOf(iso) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || ''); return m ? Math.round(Date.UTC(+m[1], +m[2] - 1, +m[3]) / DAY) : null; }
  function isoOf(n) { return new Date(n * DAY).toISOString().slice(0, 10); }
  /* 공휴일 = holidays.json(scripts/gen-desk-holidays.mjs 가 @hyunbinseo/holidays-kr 에서 뽑는다 — 장비 화면과 같은 자료). 못 받았거나 자료가 없는 해는 날짜가 고정된 공휴일만 */
  var HOL = null, FIXED_HOL = { '01-01': 1, '03-01': 1, '05-05': 1, '06-06': 1, '08-15': 1, '10-03': 1, '10-09': 1, '12-25': 1 };
  function setHolidays(j) {
    if (!j || !Array.isArray(j.days)) return;
    HOL = { years: {}, days: {} };
    j.days.forEach(function (d) { HOL.days[d] = 1; HOL.years[d.slice(0, 4)] = 1; });
  }
  function isBizDay(n) {
    var w = new Date(n * DAY).getUTCDay();
    if (w === 0 || w === 6) return false;
    var d = isoOf(n);
    return HOL && HOL.years[d.slice(0, 4)] ? !HOL.days[d] : !FIXED_HOL[d.slice(5)];
  }
  /* 기간은 시작일 다음 날부터 센다 */
  function addBiz(start, days) { var d = start, n = days; while (n > 0) { d++; if (isBizDay(d)) n--; } return d; }
  function baseName(n) { var m = String(n || '').match(/^([^(]+)\s*\(/); return m ? m[1].trim() : String(n || '').trim(); }
  function eqViews(c) {
    if (c.eq) return c.eq;
    var eq = c.feed.eq, today = dayOf(ymd(c.T0)), sched = {}, byCode = {}, map = {}, groups = [];
    (eq.sched || []).forEach(function (s) { sched[s.code] = s; });
    function sig(code) { var s = sched[code]; return s ? s.start + '|' + SCHED_KEYS.map(function (k) { return s[k] == null ? '0' : s[k]; }).join(',') : '∅'; }
    /* 묶기 — 이름(괄호 앞) + 도입일정 + 담당자 + 내/외자가 모두 같을 때만 한 종 */
    (eq.items || []).forEach(function (it) {
      if (it.code) byCode[it.code] = it;
      var sc = sched[it.code], key = baseName(it.name) + '|||' + sig(it.code) + '|||' + it.mgr + '|||' + it.type, g = map[key];
      if (!g) { g = map[key] = { name: baseName(it.name), mgr: it.mgr || '', mgr2: it.mgr2 || '', codes: [], rep: it.code || '', start: (sc && sc.start) || '', sc: sc || null }; groups.push(g); }
      if (it.code) { g.codes.push(it.code); if (!g.rep) g.rep = it.code; }
      if (!g.start && sc && sc.start) { g.start = sc.start; g.sc = sc; }
    });
    c.eq = groups.map(function (g) {
      var st = (eq.notes || []).filter(function (n) { return g.codes.indexOf(n.code) >= 0; }), plan = {};
      SCHED_KEYS.forEach(function (k) { var d = Math.round(Math.max(0, Number((g.sc && g.sc[k]) || 0)) * 30.44); if (d > 0) plan[k] = d; });
      function defDays(k) { return STAGE_RULE[k] ? STAGE_RULE[k].days : plan[k] != null ? plan[k] : null; }
      function act(key, start, days) { return { key: key, start: start, days: key === 'prep' ? null : days, biz: !!(STAGE_RULE[key] && STAGE_RULE[key].biz), ext: 0, re: null }; }
      var acts = [];
      FLOW.forEach(function (k) { var r = find(st, function (x) { return x.stage === k; }); if (r) acts.push(act(k, dayOf(r.on), r.days != null ? r.days : defDays(k))); });
      /* 단계 줄이 없으면 옛 단계 값(대표 관리번호) — 견적 · 데모 · 사양 = 도입 준비, 구매 절차 값은 그 단계 */
      if (!acts.length) {
        var rep = byCode[g.rep], leg = (rep && rep.stage) || '', at = dayOf(String((rep && rep.at) || '').slice(0, 10));
        if (['quote', 'demo', 'spec'].indexOf(leg) >= 0) acts.push(act('prep', at, null));
        else if (FLOW.indexOf(leg) >= 0 && leg !== 'prep' && leg !== 'edu') acts.push(act(leg, at, defDays(leg)));
      }
      var bid = find(acts, function (a) { return a.key === 'bid'; });
      if (bid) {
        var re = find(st, function (x) { return x.stage === 'rebid'; }), rs = re ? dayOf(re.on) : null;
        if (re && rs != null) bid.re = { start: rs, days: re.days != null ? re.days : RE_DAYS };
        var ex = find(st, function (x) { return x.stage === 'ext'; });
        if (ex) bid.ext = Math.min(EXT_MAX, Math.max(0, ex.days || 0));
      }
      var done = find(st, function (x) { return x.stage === 'done'; });
      var hr = done ? null : find(st, function (x) { return x.stage === 'hold' || x.stage === 'resume'; });
      var held = !!hr && hr.stage === 'hold', last = acts.length ? acts[acts.length - 1] : null;
      var phase = held ? 'hold' : done ? 'done' : last ? last.key : 'prep', end = null;
      if (!held && !done && last && last.key !== 'prep') {
        var b = last.re ? last.re.start + last.re.days : last.start == null || last.days == null ? null : last.biz ? addBiz(last.start, last.days) : last.start + last.days;
        end = b == null ? null : b + last.ext;
      }
      return { name: g.name, mgr: g.mgr, mgr2: g.mgr2, phase: phase, end: end, dn: end != null ? end - today : null };
    });
    return c.eq;
  }
  function eqBody(o, c) {
    if (!c.feed.eq) return WAIT;
    var b = boxOf(o), V = eqViews(c), live = V.filter(function (v) { return v.phase !== 'hold' && v.phase !== 'done'; }), h = '';
    var cnt = '장비 ' + V.filter(function (v) { return v.phase !== 'hold'; }).length + '종';
    function day(n) { var d = new Date(n * DAY); return (d.getUTCMonth() + 1) + '/' + d.getUTCDate(); }
    /* 다가오는 일정 줄(단계 종료 예정) — '다가오는 일정' 보기 · 단계 요약의 남는 자리에 같이 쓴다 */
    function nextList(p, two) {
      var B = live.filter(function (v) { return v.end != null; }).sort(function (a, b) { return a.end - b.end; });
      return B.length ? lst(B.slice(0, b.cap).map(function (v) {
        return '<div class="wk fx"' + (p != null ? ' data-p="' + p + '"' : '') + '><div><b>' + ST_LABEL[v.phase] + ' 종료 예정</b><span>' + esc(v.name) + ' · ' + day(v.end) + ' (' + WD[new Date(v.end * DAY).getUTCDay()] + ')</span></div>' + ddc(v.dn) + '</div>';
      }).join(''), Math.min(B.length, b.cap), B.length, two) : '';
    }
    if (o.view === 'stage') {
      /* 단계 막대 — 높이를 정했으면 빈 단계부터 접는다. 낮고 넓으면 막대 대신 4×2 칸(단계 이름 + 수 — 남는 높이만큼 칸이 커진다).
         높이를 정했고 자리가 남으면 다가오는 일정을 이어서(먼저 빠진다): 가로로 길면 오른쪽, 아니면 아래 */
      var N = {}, mx = 1;
      FLOW.forEach(function (k) { N[k] = live.filter(function (v) { return v.phase === k; }).length; mx = Math.max(mx, N[k]); });
      if (b.tiles) h = '<div class="stg tl">' + FLOW.map(function (k) { return '<div class="sg' + (N[k] ? '' : ' zero') + '"><b>' + N[k] + '</b><span>' + ST_LABEL[k] + '</span></div>'; }).join('') + '</div>';
      else FLOW.forEach(function (k) {
        if (!b.fh && b.R === 1 && !N[k]) return;
        h += '<div class="st fx' + (N[k] ? '' : ' zero') + '" data-p="' + (N[k] ? 1 : 0) + '"><span>' + ST_LABEL[k] + '</span><i><u style="width:' + (N[k] / mx * 100) + '%"></u></i><b>' + N[k] + '</b></div>';
      });
      if (!live.length && !b.tiles) h = '<div class="none">진행 중인 장비가 없습니다</div>';
      var rest = [['hold', '보류'], ['done', '도입 완료']].map(function (x) { var n = V.filter(function (v) { return v.phase === x[0]; }).length; return n ? x[1] + ' ' + n : ''; }).filter(Boolean);
      if (rest.length) h += '<div class="more fx" data-p="0">' + rest.join(' · ') + '</div>';
      var nx = b.fh && !b.tiles && live.length ? nextList(-1, false) : '';
      if (nx) h = b.land ? '<div class="eqw land"><div>' + h + '</div><div>' + nx + '</div></div>' : h + '<div class="grp"><div class="hr"></div>' + nx + '</div>';
    } else if (o.view === 'mine') {
      var me = c.feed.me || '';
      var A = live.filter(function (v) { return v.mgr === me || v.mgr2 === me; }).sort(function (a, b) {
        return (a.dn == null) - (b.dn == null) || (a.dn || 0) - (b.dn || 0) || FLOW.indexOf(b.phase) - FLOW.indexOf(a.phase) || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0);
      });
      h = A.length ? lst(A.slice(0, b.cap).map(function (v) {
        return '<div class="wk fx"><div><b>' + esc(v.name) + '</b><span>' + ST_LABEL[v.phase] + (v.end != null ? ' · ' + day(v.end) + ' 종료 예정' : '') + '</span></div>' + ddc(v.dn) + '</div>';
      }).join(''), Math.min(A.length, b.cap), A.length, b.two) : '<div class="none">내가 담당인 장비가 없습니다</div>';
    } else {
      h = nextList(null, b.two) || '<div class="none">날짜가 잡힌 단계가 없습니다</div>';
    }
    return { cnt: cnt, html: h };
  }

  /* ── 원내 규정 ── 위젯 안에서는 글자를 칠 수 없다 — 검색은 '누르면 포털 통합검색(규정 탭)이 열리는 단추'. 누르기를 꺼 두면 최근 개정만 */
  function ruleBody(o, c) {
    var b = boxOf(o), v = ruleView(c.S, o), h = '', R = c.feed.rules, edit = c.env.edit;
    /* 주제 단추 — 누르면 판이 위젯 옆 카드에 찾은 조문을 띄운다(rulePop). 전엔 포털 통합검색을 열었다(2026-12-03 사용자 '검색을 위젯에서 · 결과도 바로 위젯에서').
       주제는 꾸미기 화면에서 고친다(cfg.rtags — 바탕화면에서는 한글을 칠 수 없다) */
    var tags = c.S.rtags || RULE_TAGS;
    /* 주제만 보는 보기에서 높이를 정하면 주제 단추가 판을 나눠 채운다 */
    var tl = b.fh && v === 'search', tn = Math.max(1, tags.length), cols = b.land ? Math.min(tn, 4) : b.R === 4 && tn > 4 ? 4 : b.H === 1 && tn > 6 ? 3 : Math.min(tn, 2);
    if (v !== 'recent') h += '<div class="tags' + (tl ? ' tl" style="--tn:' + cols : '') + '">' + (tags.length ? tags.map(function (t) { return '<span' + (edit ? '' : ' data-rq="' + esc(t) + '"') + '>' + esc(t) + '</span>'; }).join('') : '<span>주제 없음</span>') + '</div>';
    if (v !== 'search') {
      if (!R) return WAIT;
      var y = c.T0.getFullYear(), L = R.list || [], cap = b.fh ? b.cap : o.n;
      var rows = L.slice(0, cap).map(function (x) {
        var d = parseDay(x.rev), when = (d.getFullYear() === y ? '' : String(d.getFullYear()).slice(2) + '.') + (d.getMonth() + 1) + '/' + d.getDate();
        return '<div class="wk one fx"><div><b>' + esc(x.title) + '</b></div><span class="dd cool">' + when + '</span></div>';
      }).join('');
      var list = L.length ? lst(rows, Math.min(L.length, cap), Math.max(L.length, Math.min(R.recent || 0, 99)), b.two) : '<div class="none">개정 기록이 없습니다</div>';
      h += v === 'both' ? '<div class="grp"><div class="day">최근 개정</div>' + list + '</div>' : list;
    }
    return { cnt: v === 'search' ? '' : '최근 개정', html: h };
  }

  /* ── IP 현황 ── 연결 · 끊김 · 잠금 칸(누르면 그 자리들 — ipPop) + 끊긴 자리(이름 · 몇 분째) · 다음 재승인 · 마지막 확인.
     바탕화면은 남에게 보이는 화면이지만 이름까지 보이기로 사용자가 정함(2026-12-03 '누가 연결 · 누가 끊김 · 왜 잠금').
     15분 넘게 확인이 없으면 '확인 멈춤' — 연결 · 끊김은 모르므로 '–' 이고 누를 수 없다 */
  var IPK = { on: '연결', off: '끊김', lock: '잠금' };
  /* 승인 프로그램 로고(2026-12-04 사용자 'ip현황에 승인프로그램 목록도 아이콘으로') — 포털 IP 현황과 같은 그림 · 같은 이름 표
     (src/pages/Network/logos.tsx BY_NAME 차례 그대로 · 그림은 src/assets/apps 를 public/desk/apps 에 떠 옴 — 그쪽을 바꾸면 여기도). 그림이 없으면 이름 첫 글자 */
  var LOGO = [[/드롭박스|dropbox/i, 'dropbox.png'], [/카카오톡|카톡|kakao\s*talk/i, 'kakaotalk.svg'], [/구글\s*드라이브|google\s*drive/i, 'gdrive.png'],
    [/구글\s*포토|google\s*photos?/i, 'gphotos.png'], [/원\s*드라이브|onedrive/i, 'onedrive.svg'], [/gmail|지메일/i, 'gmail.png'],
    [/apple\s*mail|애플\s*메일/i, 'applemail.svg'], [/my\s*mail/i, 'mymail.png'], [/^mailbox/i, 'mailbox.png'], [/네이버\s*(메일|mybox|마이박스)|naver/i, 'naver.png'],
    [/야후|yahoo/i, 'yahoomail.png'], [/teamviewer|팀뷰어/i, 'teamviewer.png'], [/anydesk|애니데스크/i, 'anydesk.png'], [/원격\s*데스크톱|rdp/i, 'rdp.png'],
    [/vnc/i, 'vnc.png'], [/텔레그램|telegram/i, 'telegram.png'], [/라인|^line/i, 'line.png'], [/skype|스카이프/i, 'skype.svg'], [/zenmate/i, 'zenmate.png'],
    [/expressvpn/i, 'expressvpn.png'], [/nordvpn/i, 'nordvpn.png'], [/aws|아마존/i, 'aws.png'], [/icloud|아이클라우드/i, 'icloud.png'], [/teams|팀즈/i, 'teams.svg'],
    [/위챗|wechat/i, 'wechat.png'], [/네이트|nate/i, 'nate.png'], [/proton/i, 'proton.png'], [/mega/i, 'mega.png'], [/wetransfer/i, 'wetransfer.jpg'],
    [/pcloud/i, 'pcloud.png'], [/send\s*anywhere|센드애니웨어/i, 'sendanywhere.png'], [/다음|daum/i, 'daum.png'], [/디스코드|discord/i, 'discord.png'],
    [/왓츠앱|whatsapp/i, 'whatsapp.png'], [/페이스북\s*메신저|messenger/i, 'messenger.png'], [/slack|슬랙/i, 'slack.svg'], [/잔디|jandi/i, 'jandi.png']];
  function logo(name) {
    var f = LOGO.filter(function (x) { return x[0].test(name); })[0];
    return f ? '<img class="lg" src="apps/' + f[1] + '" alt="" title="' + esc(name) + '" draggable="false">'
      : '<i class="lg" title="' + esc(name) + '">' + esc(String(name).replace(/[^0-9A-Za-z가-힣]/g, '').slice(0, 1).toUpperCase()) + '</i>';
  }
  /* 다음 재승인 = 1 · 4 · 7 · 10월 1일(포털 IP 현황 nextRenewal 과 같은 규칙), 오늘이 그날이면 오늘 */
  function renewal(T0) {
    var m = T0.getMonth();
    if (T0.getDate() === 1 && m % 3 === 0) return T0;
    var n = Math.floor(m / 3) * 3 + 3;
    return new Date(T0.getFullYear() + (n > 11 ? 1 : 0), n % 12, 1);
  }
  /* 끊긴 지 — 마지막 응답부터 */
  function ago(iso, now) {
    if (!iso) return '응답 없음';
    var m = Math.max(1, Math.floor((now - new Date(iso)) / 6e4));
    return m < 60 ? m + '분째' : m < 1440 ? Math.floor(m / 60) + '시간째' : Math.floor(m / 1440) + '일째';
  }
  function seat(s, now, sub) {
    return '<div class="wk fx' + (sub ? '' : ' one') + '"><div><b><em>.' + s.n + '</em>' + esc(s.name || '이름 없음') + '</b>' + (sub ? '<span>' + esc(sub) + '</span>' : '') + '</div>' + (s.st === 'off' ? '<span class="dd hot">' + ago(s.seen, now) + '</span>' : '') + '</div>';
  }
  function ipBody(o, c) {
    var p = c.feed.ip;
    if (!p) return WAIT;
    var b = boxOf(o), ok = p.fresh, edit = c.env.edit;
    function box(k, n, cls) { return '<div' + (cls ? ' class="' + cls + '"' : '') + (edit || (!ok && k !== 'lock') ? '' : ' data-ipk="' + k + '"') + '><b>' + n + '</b><span>' + IPK[k] + '</span></div>'; }
    var nums = '<div class="nums">' + box('on', ok ? p.on : '–', ok ? 'ok' : '') + box('off', ok ? p.off : '–', ok && p.off ? 'bad' : '') + box('lock', p.lock, '') + '</div>';
    var seats = p.seats || [], off = seats.filter(function (s) { return s.st === 'off'; }), h = '';
    if (!b.fh) {
      /* 높이 자동 — 끊긴 자리만(이름 · 몇 분째) */
      var cap = b.R === 1 ? 3 : 5;
      h = off.length ? lst(off.slice(0, cap).map(function (s) { return seat(s, c.now); }).join(''), Math.min(off.length, cap), off.length, false) : '';
    } else if (ok && seats.length) {
      /* 높이를 정했으면 자리를 하나하나(끊김 → 잠금 → 연결 차례 · 점 색 = 상태) — 자리가 모자라면 연결된 자리부터 빠지고 '외 n곳' */
      var ORD = { off: 0, lock: 1, on: 2 }, A = seats.slice().sort(function (x, y) { return ORD[x.st] - ORD[y.st] || x.n - y.n; });
      h = lst(A.map(function (s) {
        return '<div class="se fx s-' + s.st + '" data-p="' + (s.st === 'off' ? 1 : s.st === 'lock' ? 0 : -1) + '"><u></u><em>.' + s.n + '</em><b>' + esc(s.name || '이름 없음') + '</b>' + (s.st === 'off' ? '<i>' + ago(s.seen, c.now) + '</i>' : s.st === 'lock' && s.memo ? '<i>' + esc(s.memo) + '</i>' : '') + '</div>';
      }).join(''), A.length, A.length, 'sg', null, '곳');
    }
    /* 바닥 줄 — 다음 재승인 · 마지막 확인(높이를 정하면 판 바닥에 붙는다). 덜어 낼 땐 마지막 확인(잘 돌고 있을 때) → 자리(연결 → 잠금 → 끊김) → 다음 재승인 순. 확인이 멈췄으면 마지막 확인이 가장 늦게 빠진다 */
    var R = renewal(c.T0), dd = Math.round((R - c.T0) / 864e5);
    var ft = '<div class="wk one fx" data-p="3"><div><b><em>다음 재승인</em>' + (R.getMonth() + 1) + '월 ' + R.getDate() + '일</b></div><span class="dd ' + (dd <= 0 ? 'hot' : dd <= 7 ? 'warm' : 'good') + '">' + (dd === 0 ? 'D-day' : 'D-' + dd) + '</span></div>';
    var at = p.at ? new Date(p.at) : null, when = !at ? '없음' : (at < c.T0 ? (at.getMonth() + 1) + '/' + at.getDate() + ' ' : '') + pad(at.getHours()) + ':' + pad(at.getMinutes());
    ft += '<div class="wk one fx" data-p="' + (ok ? -2 : 4) + '"><div><b><em>마지막 확인</em>' + when + '</b></div>' + (ok ? '' : '<span class="dd hot">멈춤</span>') + '</div>';
    /* 승인 프로그램 — 로고 한 줄(이름은 올리면). 다음 재승인 위에 둔다(재승인 받을 것들). 덜어 낼 땐 자리 · 마지막 확인 다음, 재승인보다 먼저 */
    if (p.apps && p.apps.length) ft = '<div class="wk one fx" data-p="2"><div><b class="lgs"><em>승인 프로그램</em>' + p.apps.map(logo).join('') + '</b></div></div>' + ft;
    if (b.fh) ft = '<div class="ft">' + ft + '</div>';
    /* 가로로 긴 모양 — 숫자 셋을 왼쪽에 세로로(판 높이를 나눠 갖는다), 자리 · 재승인 · 확인은 오른쪽 */
    return { cnt: ok ? '자리 ' + p.total + '곳' : '확인 멈춤', html: b.land ? '<div class="ipw land">' + nums + '<div class="ipr">' + h + ft + '</div></div>' : nums + h + ft };
  }
  /* 칸을 누르면 뜨는 카드(판의 #pop) — 그 칸의 자리들: 끝자리 · 이름, 끊김은 몇 분째, 잠금은 까닭(이름 칸 = 잠근 까닭 + 메모) */
  function ipPop(feed, k, env) {
    var p = feed && feed.ip;
    if (!p || !IPK[k] || (k !== 'lock' && !p.fresh)) return null;
    var now = env.now || new Date(), L = (p.seats || []).filter(function (s) { return s.st === k; });
    var h = L.map(function (s) { return seat(s, now, k === 'lock' ? s.memo : ''); }).join('') || '<div class="none">' + { on: '연결된', off: '끊긴', lock: '잠긴' }[k] + ' 자리가 없습니다</div>';
    return { title: IPK[k] + ' ' + L.length + '곳', html: h, tc: '3.4em' };
  }
  var BODY = { cal: calBody, work: workBody, eq: eqBody, rule: ruleBody, ip: ipBody };

  /* ── 원내 규정 카드(판의 #pop) ── 주제 단추 → 찾은 조문 목록(6줄씩 넘김) → 줄을 누르면 그 조문 글(카드 안에서 넘김) → ← 로 목록.
     Lively 는 굴림이 안 돼 긴 글은 쪽으로 나눈다(rulePages — 한 줄 28자 · 14줄 어림 · 글 첫 줄이 조 제목과 같으면 뺀다 — 카드 위에 이미 있다). 상태 st 는 판이 들고 있다:
     { mode: wait · list · err · artWait · art, q, list[{doc,title,ord,kind,heading,ab}], page, i(고른 줄), art{doc,title,ord,heading,body,more}, pages }
     초성 찾기(머리 줄 돋보기)는 mode key 에서 시작한다: { keys(누른 초성), idx(규정 이름 전부 · 받는 중 null · 못 받음 false), hits(맞는 규정) } →
     규정을 고르면 doc{d,t} 를 들고 wait → list(그 규정의 조문 차례 · 10줄씩 · lead = 제목 없는 덩어리의 첫 구절) → 조문 글. ← 는 한 단계씩 되돌아간다.
     글자를 칠 수 있을 때는 keys 에 친 낱자 · 글자가 섞여 들어온다(live = 이 카드에서 글쇠가 왔다 → 커서를 그린다 · pk = 판이 직접 한글을 짓는 중 → 한/A 표시).
     다 친 말이면 '조문 속 찾기'(fk: 그 목록이 초성 카드에서 왔다 → ← 가 초성 카드로) */
  var RPER = 6, KPER = 6, TPER = 10;
  /* ── 초성으로 규정 이름 찾기 ── 바탕화면에서는 한글을 칠 수 없어 ㄱ~ㅎ 단추 14개로 고른다(2026-12-03 사용자 '초성 단추 검색 넣어 줘').
     한글 음절의 첫소리만 잇는다(쌍자음은 홑자음으로 · 한글 아닌 글자는 빼고 낱말 경계로만 친다). 차례 = 이름 맨 앞 → 낱말 앞 → 중간, 폐지는 뒤.
     idx = desk_rule_list 가 준 [{d, t, ab}] — 첫소리 줄(c) · 낱말 자리(w)는 처음 쓸 때 붙여 둔다 */
  var CHO = 'ㄱㄱㄴㄷㄷㄹㅁㅂㅂㅅㅅㅇㅈㅈㅊㅋㅌㅍㅎ', RKEYS = 'ㄱㄴㄷㄹㅁㅂㅅㅇㅈㅊㅋㅌㅍㅎ';
  function choOf(s) {
    var c = '', w = {}, gap = true;
    for (var i = 0; i < s.length; i++) {
      var n = s.charCodeAt(i) - 0xAC00;
      if (n < 0 || n > 11171) { gap = true; continue; }
      if (gap) w[c.length] = 1;
      c += CHO.charAt(Math.floor(n / 588)); gap = false;
    }
    return { c: c, w: w };
  }
  /* ── 한글 짓기 ── 바탕화면(Lively)이 넘겨주는 글쇠는 영문 자리값뿐이라(입력기가 끼지 않는다) 판이 직접 두벌식으로 짓는다.
     hanKey: 영문 글쇠 → 낱자(R = ㄲ 처럼 윗글쇠 7개만 따로, 나머지 대문자는 소문자와 같다)
     hanJoin: 낱자를 이어 글자로 — 겹모음(ㅗㅏ → ㅘ) · 겹받침(ㄹㄱ → ㄺ) · 받침이 다음 글자 첫소리로 넘어가기(각 + ㅏ → 가가). 낱자가 아닌 글자(이미 지어진 한글 · 영문 · 숫자)는 그대로 두고 거기서 끊는다
     hanSplit: 글자 하나를 친 차례의 낱자로(여 → ㅇㅕ · 값 → ㄱㅏㅂㅅ) — 치는 도중의 말(엽)이 다 친 말(여비)의 앞머리가 되게 견주려고 */
  var H_CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ', H_JUNG = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ', H_JONG = ' ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ';
  var H_VV = { 'ㅗㅏ': 'ㅘ', 'ㅗㅐ': 'ㅙ', 'ㅗㅣ': 'ㅚ', 'ㅜㅓ': 'ㅝ', 'ㅜㅔ': 'ㅞ', 'ㅜㅣ': 'ㅟ', 'ㅡㅣ': 'ㅢ' };
  var H_CC = { 'ㄱㅅ': 'ㄳ', 'ㄴㅈ': 'ㄵ', 'ㄴㅎ': 'ㄶ', 'ㄹㄱ': 'ㄺ', 'ㄹㅁ': 'ㄻ', 'ㄹㅂ': 'ㄼ', 'ㄹㅅ': 'ㄽ', 'ㄹㅌ': 'ㄾ', 'ㄹㅍ': 'ㄿ', 'ㄹㅎ': 'ㅀ', 'ㅂㅅ': 'ㅄ' };
  var H_SP = {}, H_KEY = { q: 'ㅂ', w: 'ㅈ', e: 'ㄷ', r: 'ㄱ', t: 'ㅅ', y: 'ㅛ', u: 'ㅕ', i: 'ㅑ', o: 'ㅐ', p: 'ㅔ', a: 'ㅁ', s: 'ㄴ', d: 'ㅇ', f: 'ㄹ', g: 'ㅎ', h: 'ㅗ', j: 'ㅓ', k: 'ㅏ', l: 'ㅣ',
    z: 'ㅋ', x: 'ㅌ', c: 'ㅊ', v: 'ㅍ', b: 'ㅠ', n: 'ㅜ', m: 'ㅡ', Q: 'ㅃ', W: 'ㅉ', E: 'ㄸ', R: 'ㄲ', T: 'ㅆ', O: 'ㅒ', P: 'ㅖ' };
  [H_VV, H_CC].forEach(function (M) { Object.keys(M).forEach(function (k) { H_SP[M[k]] = k; }); });
  function hanKey(ch) { return H_KEY[ch] || H_KEY[String(ch).toLowerCase()] || ''; }
  function hanJoin(s) {
    var out = '', c = '', v = '', f = '';
    function put() {
      out += c && v ? String.fromCharCode(0xAC00 + (H_CHO.indexOf(c) * 21 + H_JUNG.indexOf(v)) * 28 + (f ? H_JONG.indexOf(H_CC[f] || f) : 0)) : c + v;
      c = v = f = '';
    }
    function one(ch) {
      if (H_JUNG.indexOf(ch) >= 0) {
        if (f) { var m = f.slice(-1); f = f.slice(0, -1); put(); c = m; v = ch; }
        else if (v) { if (H_VV[v + ch]) v = H_VV[v + ch]; else { put(); v = ch; } }
        else v = ch;
      } else if (H_CHO.indexOf(ch) >= 0) {
        if (c && v && !f && H_JONG.indexOf(ch) > 0) f = ch;
        else if (c && v && f.length === 1 && H_CC[f + ch]) f += ch;
        else { put(); c = ch; }
      } else { put(); out += ch; }
    }
    s = String(s || '');
    for (var i = 0; i < s.length; i++) { var ch = s.charAt(i), sp = H_SP[ch]; if (sp) { one(sp.charAt(0)); one(sp.charAt(1)); } else one(ch); }
    put();
    return out;
  }
  function hanSplit(ch) {
    var n = ch.charCodeAt(0) - 0xAC00;
    if (n < 0 || n > 11171) return H_SP[ch] || ch.toLowerCase();
    var j = H_JUNG.charAt(Math.floor(n / 28) % 21), f = H_JONG.charAt(n % 28);
    return H_CHO.charAt(Math.floor(n / 588)) + (H_SP[j] || j) + (n % 28 ? H_SP[f] || f : '');
  }
  /* hanOpen: 맨 끝 글자가 이미 지어진 한글이면 낱자로 풀어 둔다(그 밖은 그대로) — 판이 직접 지을 때, 지어져 굳은 글자 뒤에서 이어 치거나(가 + ㄱ → 각) 지울 때(여비 → 여ㅂ)
     낱자로 친 글과 똑같이 다루려고. 글자가 굳는 때 = 초성 단추를 눌렀을 때(그 앞의 친 글을 지어 둔다). 판이 직접 짓는 PC 에서만 쓴다(index.html keyFlush) */
  function hanOpen(s) {
    s = String(s || '');
    var c = s.slice(-1), n = c ? c.charCodeAt(0) - 0xAC00 : -1;
    return n >= 0 && n <= 11171 ? s.slice(0, -1) + hanSplit(c) : s;
  }
  /* 거르기 — q 는 누른 초성이거나 친 말(낱자 · 글자 섞여도 된다). 닿소리뿐이면 첫소리끼리 견주고(쌍자음은 홑자음으로),
     홀소리가 섞였으면 낱자로 풀어 글자 머리부터 견준다 — 치는 도중의 '엽' 이 '여비' 에 맞고, 다 치면 '엽서' 는 빠진다.
     초성과 글자를 섞어 쳐도 된다('ㅇㅂ규' · 'ㅇ비' · '여비ㄱㅈ' — 초성 단추를 누르다 글자를 친 때) */
  function ruleMatch(idx, q) {
    var out = [], T = [];
    /* 띄어 친 말은 낱말마다 따로 본다('안전 규정' = 둘 다 들어 있는 이름 · 차례는 안 본다) — 낱말 하나 = { qs 낱자 줄 · cs 첫소리 줄 · pure 닿소리뿐인가 ·
       ok 첫소리로 읽을 낱자 자리(초성과 글자를 섞어 친 말일 때만 — 아래 mixAt) } */
    String(q || '').split(/\s+/).forEach(function (w) {
      var qs = '', cs = '', pure = true, ok = null, n, m, k;
      for (n = 0; n < w.length; n++) {
        var s = hanSplit(w.charAt(n));
        qs += s;
        for (m = 0; pure && m < s.length; m++) { var ci = H_CHO.indexOf(s.charAt(m)); if (ci < 0) pure = false; else cs += CHO.charAt(ci); }
      }
      if (!qs) return;
      if (!pure) {
        /* 카드에 보이는 대로 지어 놓고 보아(hanJoin) 홀로 남은 닿소리가 있으면 초성과 글자를 섞어 친 말이다('ㅇㅂ규' · 'ㅇ비' · '여비ㄱㅈ') — 그 닿소리는 첫소리로 읽는다.
           글자에 받침으로 붙어 보이는 닿소리('여빅' 의 ㄱ)는 건드리지 않는다 — 그것까지 첫소리로 읽으면 '직제' 를 치는 도중(직ㅈ)에 '지급지침' 이 끼어든다 */
        var d = hanJoin(w);
        for (n = k = 0; n < d.length; n++) { var e = d.charAt(n); if (H_CHO.indexOf(e) >= 0) (ok = ok || {})[k] = 1; k += hanSplit(e).length; }
      }
      T.push({ qs: qs, cs: cs, pure: pure, ok: ok });
    });
    if (!T.length) return out;
    (idx || []).forEach(function (x, i) {
      if (x.c == null) { var k = choOf(String(x.t || '')); x.c = k.c; x.w = k.w; }
      var sum = 0;
      for (var n = 0; n < T.length; n++) {
        var t = T[n], best = 3, p;
        if (t.pure) for (p = x.c.indexOf(t.cs); p >= 0 && best > 0; p = x.c.indexOf(t.cs, p + 1)) best = Math.min(best, p === 0 ? 0 : x.w[p] ? 1 : 2);
        else {
          /* 낱자 줄(s) · 글자가 시작하는 자리(o 차례대로 · b: 0 맨 앞 · 1 낱말 앞 · 2 그 밖)는 처음 쓸 때 붙여 둔다.
             빈칸과 '·' '(' 같은 부호는 낱자 줄에 넣지 않는다 — 칠 수 없는 글자라, 넣어 두면 '석사박사' 로 '석사·박사…' 를 못 찾는다.
             부호 뒤 글자는 낱말 앞으로 친다(초성 쪽 choOf 와 같게 — '연구·학술' 의 '학술') */
          if (x.o == null) {
            var nm = String(x.t || ''), gap = true, first = true; x.s = ''; x.b = {}; x.o = [];
            for (var a = 0; a < nm.length; a++) {
              var ch = nm.charAt(a);
              if (!/[가-힣A-Za-z0-9]/.test(ch)) { gap = true; continue; }
              x.b[x.s.length] = first ? 0 : gap ? 1 : 2; x.o.push(x.s.length); first = gap = false;
              x.s += hanSplit(ch);
            }
          }
          for (p = x.s.indexOf(t.qs); p >= 0 && best > 0; p = x.s.indexOf(t.qs, p + 1)) if (x.b[p] != null) best = Math.min(best, x.b[p]);
          if (t.ok) for (p = 0; p < x.o.length && best > 0; p++) if (x.b[x.o[p]] < best && mixAt(x, t, 0, p)) best = x.b[x.o[p]];
        }
        if (best > 2) return;
        sum += best;
      }
      out.push({ x: x, r: sum + (x.ab ? 100 : 0), i: i });
    });
    out.sort(function (a, b) { return a.r - b.r || a.i - b.i; });
    return out.map(function (m) { return m.x; });
  }
  /* 섞어 친 말 견주기 — 낱자 줄의 qi 째부터를 이름의 ui 째 글자부터 맞춘다. 글자 하나는 통째로(말끝에서는 앞머리만) 맞거나,
     첫소리로 읽을 닿소리(t.ok)면 그 글자의 첫소리만 맞는다(쌍자음은 홑자음으로 — 초성 견주기와 같게) */
  function mixAt(x, t, qi, ui) {
    if (qi >= t.qs.length) return true;
    if (ui >= x.o.length) return false;
    var a = x.o[ui], j = x.s.slice(a, ui + 1 < x.o.length ? x.o[ui + 1] : x.s.length), ci;
    if (t.qs.length - qi < j.length ? j.indexOf(t.qs.slice(qi)) === 0 : t.qs.slice(qi, qi + j.length) === j && mixAt(x, t, qi + j.length, ui + 1)) return true;
    return !!t.ok[qi] && (ci = H_CHO.indexOf(j.charAt(0))) >= 0 && CHO.charAt(ci) === CHO.charAt(H_CHO.indexOf(t.qs.charAt(qi))) && mixAt(x, t, qi + 1, ui + 1);
  }
  function rulePages(body, more, head) {
    var W = 28, MAX = 14, pages = [], cur = [], n = 0, L = String(body || '').replace(/\r/g, '').replace(/\n{3,}/g, '\n\n').trim().split('\n');
    if (head && L.length > 1 && L[0].trim() === String(head).trim()) L = L.slice(1).join('\n').trim().split('\n');
    L.forEach(function (line) {
      for (;;) {
        var need = Math.max(1, Math.ceil(line.length / W));
        if (n + need <= MAX) { cur.push(line); n += need; return; }
        var room = (MAX - n) * W;
        if (room >= W * 2) {
          var cut = line.lastIndexOf(' ', room);
          if (cut < room * 0.6) cut = room;
          cur.push(line.slice(0, cut)); line = line.slice(cut).replace(/^ /, '');
        }
        pages.push(cur.join('\n')); cur = []; n = 0;
      }
    });
    if (cur.length) pages.push(cur.join('\n'));
    if (!pages.length) pages.push('');
    if (more) pages[pages.length - 1] += '\n…';
    return pages;
  }
  function rulePop(st, opt) {
    function pg(n) {
      st.page = Math.max(0, Math.min(n - 1, st.page || 0));
      return n > 1 ? '<div class="pg"><span class="ms' + (st.page > 0 ? '' : ' off') + '" data-rp="prev">chevron_left</span><i>' + (st.page + 1) + ' / ' + n + '</i><span class="ms' + (st.page < n - 1 ? '' : ' off') + '" data-rp="next">chevron_right</span></div>' : '';
    }
    function go(href) { return opt.link ? '<a class="pgo" href="' + opt.portal + href + '" target="_blank" rel="noopener">포털<span class="ms">open_in_new</span></a>' : ''; }
    function card(title, h, foot) { return { title: title, html: h + (foot ? '<div class="pf">' + foot + '</div>' : ''), tc: '3.4em' }; }
    var L = st.list || [], D = st.doc;
    function nm(r) { return r.heading || (D ? r.lead || '본문' : r.title); }
    if (st.mode === 'key') {
      /* 단추 줄은 카드 맨 위 · 결과 칸(.kl)과 넘김 줄(.kf)은 늘 같은 높이 — 누를 때마다 단추가 손 밑에서 움직이지 않게.
         opt.han = 판이 영문 글쇠를 한글로 짓는 중인가(true 한 · false A · 그런 때가 아니면 null — 표시 없음)
         opt.kb = 키보드 PC(Lively 가 글쇠를 넘긴다) — 초성 단추 없이 커서만. 아무것도 안 쳤을 때만 바닥 줄에 '초성 단추'(data-rp pad — Lively 를 마우스로 되돌린 PC 가 빠져나갈 길).
         커서 줄을 누르면 초성 단추로 바뀌던 것은 걷었다(2026-12-04 사용자 '검색 누르고 한/영 했더니 갑자기 마우스 클릭용 자음이 나온다' — 입력 칸은 누구나 눌러 보는 곳이다) */
      /* st.ft = 이름에 맞는 규정이 없어 조문에서 찾은 것 { q, list(받는 중 null · 못 받음 false) } — 판이 맞춰 둔다(이름이 맞거나 다 친 말이 아니면 null).
         그 줄은 이름 줄과 같은 한 줄(규정 이름 흐리게 + 조 제목) — 결과 칸 높이가 그대로다 */
      var H = st.hits || [], F = st.ft, FL = F && F.list, q = hanJoin(st.keys), fx = !F && /^[가-힣A-Za-z0-9 ]+$/.test(q) && q.replace(/ /g, '').length >= 2;
      var kf = pg(Math.ceil((FL ? FL.length : H.length) / KPER));
      var keys = RKEYS.split('').map(function (k) { return '<span data-rp="k" data-k="' + k + '">' + k + '</span>'; }).join('') + '<span class="ms bs' + (st.keys ? '' : ' off') + '" data-rp="bs">backspace</span>';
      var rows = st.idx === false ? '<div class="none">불러오지 못했습니다</div>' : !q ? '' : !st.idx ? '<div class="none">불러오는 중…</div>'
        : F ? (FL === null ? '<div class="none">조문에서 찾는 중…</div>' : FL === false ? '<div class="none">찾지 못했습니다</div>' : !FL.length ? '<div class="none">맞는 규정 · 조문이 없습니다</div>'
          : FL.slice(st.page * KPER, st.page * KPER + KPER).map(function (r, k) {
            return '<div class="wk rr" data-rp="fa" data-i="' + (st.page * KPER + k) + '"><div><b>' + (r.heading ? '<em>' + esc(r.title) + '</em>' + esc(r.heading) : esc(r.title)) + '</b></div>' + (r.ab ? '<span class="dd cool">폐지</span>' : '') + '</div>';
          }).join(''))
        : !H.length ? '<div class="none">맞는 규정이 없습니다</div>'
        : H.slice(st.page * KPER, st.page * KPER + KPER).map(function (x, k) {
          return '<div class="wk rr" data-rp="t" data-i="' + (st.page * KPER + k) + '"><div><b>' + esc(x.t) + '</b></div>' + (x.ab ? '<span class="dd cool">폐지</span>' : '') + '</div>';
        }).join('');
      return { title: '<span class="pop-t kq' + (/^[ㄱ-ㅎ]*$/.test(q) ? '' : ' ks') + '">' + esc(q) + (st.live ? '<u></u>' : '') + (q ? (F ? (FL ? '<i>조문 ' + (FL.length >= 30 ? '30건 이상' : FL.length + '건') + '</i>' : '') : st.idx ? '<i>' + H.length + '건</i>' : '') : '<em>' + (st.live ? '원내 규정을 검색해보세요.' : '규정 이름 초성') + '</em>') + '</span>'
          + (st.pk && opt.han != null ? '<span class="km" data-rp="han">' + (opt.han ? '한' : 'A') + '</span>' : ''),
        html: (opt.kb ? '' : '<div class="kp">' + keys + '</div>') + '<div class="kl">' + rows + '</div><div class="pf kf">' + kf + (fx ? '<span class="pgo" data-rp="fx">조문 속 찾기<span class="ms">chevron_right</span></span>' : opt.kb && !q ? '<span class="pgo" data-rp="pad">초성 단추<span class="ms">chevron_right</span></span>' : '') + '</div>', tc: '3.4em' };
    }
    if (st.mode === 'art' || st.mode === 'artWait') {
      var x = st.mode === 'art' ? st.art : L[st.i], art = st.mode === 'art';
      var af = art ? pg(st.pages.length) + go('#/resources?tab=rules&doc=' + x.doc + '&a=' + x.ord + (D ? '' : '&q=' + encodeURIComponent(st.q))) : '';
      return card('<span class="ms pop-b" data-rp="back">arrow_back</span><span class="pop-t">' + esc(x.title) + '</span>',
        '<div class="rh">' + esc(x.heading || (D && L[st.i] && L[st.i].lead) || x.title) + '</div>' + (art ? '<div class="rb">' + esc(st.pages[st.page]) + '</div>' : '<div class="none">불러오는 중…</div>'), af);
    }
    var title = D ? '<span class="ms pop-b" data-rp="keys">arrow_back</span><span class="pop-t">' + esc(D.t) + (st.mode === 'list' ? '<i>' + L.length + '개</i>' : '') + '</span>'
      : (st.fk ? '<span class="ms pop-b" data-rp="keys">arrow_back</span>' : '') + '<span class="pop-t">' + esc(st.q) + (st.mode === 'list' ? '<i>' + (L.length >= 30 ? '30건 이상' : L.length + '건') + '</i>' : '') + '</span>';
    var all = D ? '#/resources?tab=rules&doc=' + D.d : '#/resources?tab=rules&in=rule&find=' + encodeURIComponent(st.q);
    if (st.mode === 'wait') return card(title, '<div class="none">' + (D ? '불러오는 중…' : '찾는 중…') + '</div>');
    if (st.mode === 'err') return card(title, '<div class="none">' + (D ? '불러오지 못했습니다' : '찾지 못했습니다') + '</div>');
    if (!L.length) return card(title, '<div class="none">' + (D ? '글이 없는 규정입니다' : '맞는 조문이 없습니다') + '</div>', go(all));
    var per = D ? TPER : RPER, foot = pg(Math.ceil(L.length / per)) + go(all);
    return card(title, L.slice(st.page * per, st.page * per + per).map(function (r, k) {
      return '<div class="wk rr" data-rp="a" data-i="' + (st.page * per + k) + '"><div><b>' + esc(nm(r)) + '</b>' + (!D && r.heading ? '<span>' + esc(r.title) + (r.ab ? ' · 폐지' : '') + '</span>' : '') + '</div></div>';
    }).join(''), foot);
  }

  /* ── 놓기 ── env = { W, H(화면 크기), edit(꾸미기 화면), sel, keep(자리를 먼저 잡는 위젯 — arrange 의 first), portal, now, note(첫 위젯 아래 한 줄) } */
  function applyVars(root, S) {
    var ac = acEff(S, S.ac);
    root.dataset.theme = S.theme;
    root.style.setProperty('--a', S.alpha / 100);
    root.style.setProperty('--blur', S.blur + 'px');
    root.style.setProperty('--fs', (S.fs * S.k).toFixed(3));
    root.style.setProperty('--r', S.r + 'px');
    root.style.setProperty('--ac', ac);
    root.style.setProperty('--onac', ac === NEUTRAL_ON_LIGHT ? '#fff' : '#0c1016');
  }
  /* 자유 배치의 빈자리 찾기 — 오른쪽 위부터 아래로, 다 차면 왼쪽 줄로(다른 위젯과 간격 G 이상) */
  function spot(layer, S, env, me) {
    var w = me.offsetWidth, h = me.offsetHeight, DW = env.W, BOT = env.H - TASKBAR;
    function hit(x, y) {
      return [].some.call(layer.children, function (el) {
        var o = S.w[el.dataset.id]; if (el === me || !o || o.x == null) return false;
        return x < o.x + el.offsetWidth + G && x + w + G > o.x && y < o.y + el.offsetHeight + G && y + h + G > o.y;
      });
    }
    for (var x = DW - M - w; x >= M; x -= 12) for (var y = M; y + h <= BOT - M; y += 12) if (!hit(x, y)) return [x, y];
    return [DW - M - w, M];
  }
  /* 배치 — 위젯 크기(놓는 차례, 격자 · 자유는 지금 자리 x · y 도) [{w,h,x,y}] → 자리 [{x,y,h?}].
     오른쪽 · 왼쪽 = 세로 줄(다 못 들어가면 옆 줄), 위 · 아래 = 가로 줄 — 한 줄의 위젯은 그 줄에서 가장 높은 위젯 높이로 맞춘다(h, 2026-12-03 사용자 '위 · 아래 배열 때 높이가 안 맞는다').
     격자 이동 · 자유 이동 = 지금 자리 그대로, 앞 위젯과 겹치면 가장 가까운 빈자리로(settle).
     first = 자리를 먼저 잡는 위젯(차례 번호) — 지금 고르거나 크기를 바꾸는 위젯은 제자리에 있고, 겹치게 된 다른 위젯이 비켜난다
     (2026-12-03 사용자 '크기 바꾸다가 놓친다' — 키운 위젯이 옆 위젯과 겹치면 키우던 위젯이 딴 데로 튀었다).
     바탕화면 설정 창의 '배치' 미리보기도 이것으로 그린다(미리보기 = 실제) */
  function arrange(L, mode, DW, BOT, first) {
    var out = [];
    if (mode === 'grid' || mode === 'free') {
      /* 이미 자리 잡힌 판은 그대로 둔다 — 위젯마다 지금 자리에서 나머지 위젯 전부를 두고 놓아 봐도 제자리면 다시 놓지 않는다.
         고른 위젯(first)이 바뀔 때마다 놓는 차례가 바뀌어 틈 메우기 · 붙기가 달라지며 위젯이 들썩였다(2026-12-04 사용자 '설정 누르고 선택하면 창 위치가 흔들리는 창들이 있다') */
      var still = L.every(function (s, i) {
        if (s.x == null || s.y == null) return false;
        var q = settle(mode, s.x, s.y, s.w, s.h, DW, BOT, L.filter(function (r, j) { return j !== i; }));
        return Math.abs(q.x - s.x) < 0.5 && Math.abs(q.y - s.y) < 0.5;
      });
      if (still) return L.map(function (s) { return { x: s.x, y: s.y }; });
      var taken = [], idx = L.map(function (s, i) { return i; });
      if (first > 0) { idx.splice(first, 1); idx.unshift(first); }
      idx.forEach(function (i) { var s = L[i], q = settle(mode, s.x, s.y, s.w, s.h, DW, BOT, taken); out[i] = q; taken.push({ x: q.x, y: q.y, w: s.w, h: s.h }); });
    } else if (mode === 'right' || mode === 'left') {
      var x = mode === 'right' ? DW - M : M, y = M, colW = 0;
      L.forEach(function (s) {
        if (y + s.h > BOT - M && y > M) { x += (mode === 'right' ? -1 : 1) * (colW + G); y = M; colW = 0; }
        out.push({ x: mode === 'right' ? x - s.w : x, y: y }); y += s.h + G; colW = Math.max(colW, s.w);
      });
    } else {
      var rx = DW - M, ry = mode === 'top' ? M : BOT - M, rowH = 0, row = [], ri = 0;
      var close = function () { row.forEach(function (q) { q.h = rowH; q.y = mode === 'top' ? ry : ry - rowH; }); row = []; };
      L.forEach(function (s) {
        if (rx - s.w < M && rx < DW - M) { close(); ry += (mode === 'top' ? 1 : -1) * (rowH + G); rx = DW - M; rowH = 0; ri++; }
        var q = { x: rx - s.w, y: 0, row: ri }; out.push(q); row.push(q); rx -= s.w + G; rowH = Math.max(rowH, s.h);
      });
      close();
    }
    return out;
  }
  /* 한 위젯을 놓을 자리(끌어 놓을 때 · 배치할 때 같이 씀) — 다른 위젯(taken [{x,y,w,h}])과 간격 G 보다 가까우면(겹치면) 가장 가까운 빈자리로.
     붙는 자리(near) = 화면 여백 줄 · 옆 위젯과 가장자리 맞춤 · 옆 위젯에 간격 G 로 붙기(2026-12-04 사용자 'IP 현황과 원내 규정 사이가 너무 큰데 더 못 붙인다 · 여백 · 크기 일괄 정리').
     격자 이동: 오른쪽 가장자리를 오른쪽 여백부터 GX 씩, 위 가장자리를 위 여백부터 GY 씩(= 크기 한 단계 + 간격 — 크기 단계가 격자에 딱 맞는다) 또는 붙는 자리 중 가장 가까운 곳.
       위 · 옆 위젯과 한 칸이 안 되는 틈은 메운다 — 틈은 간격 G 이거나 한 칸 이상(높이가 저절로인 위젯 아래가 격자 줄까지 비던 것).
     자유 이동: 그 자리 그대로, 붙는 자리가 SNAP 안이면 거기로. 겹치면 12px 씩 옮기거나 붙는 자리에서 찾는다. 빈자리가 없으면 가장 가까운 자리(겹침) */
  var GX = 140, GY = 110, SNAP = 14, GRID = GX;
  function settle(mode, x, y, w, h, DW, BOT, taken) {
    var grid = mode === 'grid';
    x = Math.max(0, Math.min(DW - w, x)); y = Math.max(0, Math.min(BOT - h, y));
    function near(len, end, k, kl) {
      var c = [M, end - M - len];
      taken.forEach(function (r) { c.push(r[k], r[k] + r[kl] - len, r[k] + r[kl] + G, r[k] - len - G); });
      return c.filter(function (e) { return e >= 0 && e <= end - len; });
    }
    function axis(a, len, end, k, kl) {
      var c = near(len, end, k, kl), v;
      if (grid) {
        if (k === 'x') for (v = end - M - len; v >= 0; v -= GX) c.push(v);
        else for (v = M; v <= end - len; v += GY) c.push(v);
      } else for (v = a % 12; v <= end - len; v += 12) c.push(v);
      if (!c.length) c.push(Math.max(0, end - len));
      return c.sort(function (p, q) { return Math.abs(p - a) - Math.abs(q - a); });
    }
    function hit(px, py) { return taken.some(function (r) { return px < r.x + r.w + G && px + w + G > r.x && py < r.y + r.h + G && py + h + G > r.y; }); }
    /* 틈 메우기(격자) — 오른쪽(옆 위젯 · 화면 여백) → 위(위 위젯 · 화면 여백) 차례. 놓은 자리(x · y)가 한 칸(GX · GY)보다 가까우면 붙인다(격자 줄로 뛰기 전 자리로 잰다) */
    function fill(px, py) {
      var R = DW - M, U = M;
      taken.forEach(function (r) {
        if (y < r.y + r.h && y + h > r.y && r.x >= x + w) R = Math.min(R, r.x - G);
      });
      if (R - (x + w) >= 0 && R - (x + w) < GX) px = R - w;
      taken.forEach(function (r) {
        if (px < r.x + r.w && px + w > r.x && r.y + r.h <= y) U = Math.max(U, r.y + r.h + G);
      });
      if (y - U >= 0 && y - U < GY) py = U;
      return { x: px, y: py };
    }
    var xs = axis(x, w, DW, 'x', 'w'), ys = axis(y, h, BOT, 'y', 'h');
    if (!grid) {
      var nx = near(w, DW, 'x', 'w').sort(function (p, q) { return Math.abs(p - x) - Math.abs(q - x); })[0], ny = near(h, BOT, 'y', 'h').sort(function (p, q) { return Math.abs(p - y) - Math.abs(q - y); })[0];
      var fx = nx != null && Math.abs(nx - x) <= SNAP ? nx : x, fy = ny != null && Math.abs(ny - y) <= SNAP ? ny : y;
      if (!hit(fx, fy)) return { x: fx, y: fy };
    }
    if (grid) { var g = fill(xs[0], ys[0]); if (!hit(g.x, g.y)) return g; if (!hit(xs[0], ys[0])) return { x: xs[0], y: ys[0] }; }
    var best = { x: xs[0], y: ys[0] }, bd = Infinity;
    xs.forEach(function (cx) { ys.forEach(function (cy) {
      var d = (cx - x) * (cx - x) + (cy - y) * (cy - y);
      if (d < bd && !hit(cx, cy)) { bd = d; best = { x: cx, y: cy }; }
    }); });
    return best;
  }
  function layout(layer, S, env) {
    var els = [].filter.call(layer.children, function (el) { return S.w[el.dataset.id]; }), mode = S.arr, DW = env.W, BOT = env.H - TASKBAR;
    els.forEach(function (el) { el.style.minHeight = ''; });
    /* 처음 놓는 위젯(자리 없음)은 빈자리부터 — 격자 · 자유 */
    if (mode === 'free' || mode === 'grid') els.forEach(function (el) { var o = S.w[el.dataset.id]; if (o.x != null) return; var p = spot(layer, S, env, el); o.x = p[0]; o.y = p[1]; });
    var L = els.map(function (el) { var o = S.w[el.dataset.id]; return { w: el.offsetWidth, h: el.offsetHeight, x: o.x, y: o.y }; });
    var first = -1;
    els.forEach(function (el, i) { if (env.keep && el.dataset.id === env.keep) first = i; });
    var P = arrange(L, mode, DW, BOT, first);
    return els.map(function (el, i) {
      var o = S.w[el.dataset.id];
      if (P[i].h) el.style.minHeight = P[i].h + 'px';
      o.x = Math.max(0, Math.min(DW - el.offsetWidth, P[i].x)); o.y = Math.max(0, Math.min(BOT - el.offsetHeight, P[i].y));
      el.style.left = o.x + 'px'; el.style.top = o.y + 'px';
      /* 높이를 정한 위젯은 넘치는 줄을 덜어 낸다(줄 높이를 맞춘 뒤에 — 늘어난 만큼 더 보인다) */
      if (el.classList.contains('fh')) fit(el);
      return { id: el.dataset.id, x: o.x, y: o.y, w: el.offsetWidth, h: el.offsetHeight, nh: L[i].h, row: P[i].row };
    });
  }
  /* 고른 위젯의 손잡이 여덟 — 모양은 widgets.css '손잡이'. 잡는 자리는 손잡이가 아니라 가장자리 띠(edge) */
  var HDL = ['nw', 'ne', 'sw', 'se'].map(function (z) { return '<i class="hdl c h-' + z + '"></i>'; }).join('') + ['n', 's', 'e', 'w'].map(function (z) { return '<i class="hdl b h-' + z + '"></i>'; }).join('');
  function render(layer, S, feed, env) {
    var c = makeCtx(S, feed, env), first = true;
    layer.innerHTML = S.order.filter(function (id) { return S.w[id] && S.w[id].on; }).map(function (id) {
      var o = S.w[id], t = o.type, r = BODY[t](o, c), go = '';
      if (S.link) go = env.edit ? '<span class="ms go">open_in_new</span>' : '<a class="ms go" href="' + (env.portal || '') + W[t].path + '" target="_blank" rel="noopener" title="포털에서 열기">open_in_new</a>';
      /* 새 일정 — 포털의 새 일정 창을 바로 연다(#/calendar?new=1). 바탕화면에서는 한글을 칠 수 없어 여기서 적지는 못한다 */
      var add = t === 'cal' && S.link ? (env.edit ? '<span class="ms add">add</span>' : '<a class="ms add" href="' + (env.portal || '') + '#/calendar?new=1" target="_blank" rel="noopener" title="새 일정">add</a>')
        : t === 'rule' ? '<span class="ms add"' + (env.edit ? '' : ' data-rk="1"') + '>search</span>' : '';
      var hd = S.head ? '<div class="hd"><span class="ms">' + icon(t) + '</span>' + W[t].name + (r.cnt ? '<span class="cnt">' + r.cnt + '</span>' : '') + add + go + '</div>' : '';
      var note = first && env.note ? '<div class="more">' + env.note + '</div>' : '';
      first = false;
      var fh = o.hs !== 'a', sel = env.edit && id === env.sel;
      return '<div class="w sz-' + o.size + ' hs-' + o.hs + (fh ? ' fh' : '') + (sel ? ' sel' : '') + '" data-id="' + id + '" style="width:' + Math.round(WIDTH[o.size] * S.k) + 'px' + (fh ? ';height:' + hpx(S, o.hs) + 'px' : '') + '">' + hd + '<div class="bd">' + r.html + note + '</div>' + (sel ? HDL : '') + '</div>';
    }).join('');
    return layout(layer, S, env);
  }
  /* 위젯 대신 안내 한 장(열쇠 없음 · 끊김 · 불러오는 중) — 오른쪽 위 */
  function message(layer, S, env, text) {
    layer.innerHTML = '<div class="w sz-m" style="width:' + Math.round(WIDTH.m * S.k) + 'px"><div class="msg">' + text + '</div></div>';
    var el = layer.firstChild, x = Math.max(0, env.W - M - el.offsetWidth);
    el.style.left = x + 'px'; el.style.top = M + 'px';
    return [{ id: '', x: x, y: M, w: el.offsetWidth, h: el.offsetHeight }];
  }

  window.DeskW = {
    W: W, TYPES: TYPES, NEW: NEW, WIDTH: WIDTH, HEIGHT: HEIGHT, SIZES: SIZES, HSIZES: HSIZES, THEMES: THEMES, ACS: ACS, ARRS: ARRS, ALPHA0: ALPHA0, KS: KS, FSS: FSS, TASKBAR: TASKBAR, GRID: GRID, GX: GX, GY: GY, G: G, M: M, HDL: HDL, hpx: hpx,
    clone: clone, mk: mk, defState: defState, fix: fix, acEff: acEff, viewOf: viewOf, esc: esc, ymd: ymd,
    setHolidays: setHolidays, applyVars: applyVars, arrange: arrange, icon: icon, listOrder: listOrder, settle: settle, layout: layout, render: render, message: message, dayPop: dayPop, ipPop: ipPop, rulePop: rulePop, ruleMatch: ruleMatch, hanKey: hanKey, hanJoin: hanJoin, hanOpen: hanOpen, rulePages: rulePages, cleanTag: cleanTag, edge: edge, snapSize: snapSize, sizeName: sizeName
  };
})();
