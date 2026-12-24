/*
  바탕화면 위젯 그리기(2026-12-02, 시안 v3 '이대로 구현') — 바탕화면 판(index.html)과 꾸미기 화면(edit.html)이 같이 쓴다. 모양은 widgets.css.
  값 짜임(S = PC 하나의 꾸민 값, DB desk_keys.cfg):
    { theme, ac, alpha, blur, fs, k(전체 크기), r, head, link, bg('photo'|'black'|'color'), bgc, arr('right'|'left'|'top'|'bottom'|'grid'|'free'), name(PC 이름),
      order: [위젯 id…], w: { id: { type, on, size(너비 's'|'m'|'l'), hs(높이 's'|'m'|'l'), view, x, y, …종류별 값 } } }
    위젯 id = 종류 이름(cal · work · todo · eq · rule · ip) 이거나 '하나 더'(cal2 · cal3 …).
  데이터(feed) = DB desk_data 가 준 것(docs/db/desk-widget.sql): events · works · todos · eq{items, sched, notes} · rules{list, recent} · ip · me · can.
  Lively 제약(메모리 desk-widget-lively): 글자 입력 · 휠 굴림이 안 된다 → 입력칸 없음, 목록은 높이에 들어가는 만큼 + '외 n건', 포털 열기는 제목 줄 ↗ 와 검색 단추만.
  장비 단계 = src/pages/EquipmentNext/stage.ts buildStage · src/store/slices/eqSlice.ts buildGroups 와 같은 규칙 — 그쪽을 고치면 여기도.
*/
(function () {
  'use strict';

  /* list = '건수'를 고를 수 있는 보기 */
  var W = {
    cal: { name: '업무일정', path: '#/calendar', views: [['today', '오늘'], ['week', '주간'], ['month', '월간'], ['list', '목록']], list: ['today', 'week', 'list'] },
    work: { name: '업무현황', path: '#/work', views: [['list', '목록'], ['line', '한 줄'], ['sum', '요약']], list: ['list', 'line'] },
    todo: { name: '할 일 메모', path: '#/todo', views: [['list', '목록']], list: ['list'] },
    eq: { name: '장비관리', path: '#/equipment', views: [['stage', '단계 요약'], ['mine', '내 담당'], ['next', '다가오는 일정']], list: ['mine', 'next'] },
    rule: { name: '원내 규정', path: '#/resources?tab=rules', views: [['search', '주제 찾기'], ['recent', '최근 개정'], ['both', '둘 다']], list: ['recent', 'both'] },
    meal: { name: '오늘 중식', path: '#/', views: [['today', '오늘']], list: [] },
    ip: { name: 'IP 현황', path: '#/network', views: [['sum', '요약']], list: [] }
  };
  /* 위젯 아이콘 = 포털 메뉴 · 통합검색과 같은 그림(src/components/ds/icons.tsx 의 CalendarMonth · Assessment · Monitor · Gavel · Lan 을 그대로 떠 옴, 2026-12-03 사용자 '포털 아이콘이랑 일치시켜'). 그쪽 그림을 바꾸면 여기도. */
  var ICON = {
    cal: ['0 -960 960 960', '<path d="M180-80q-24 0-42-18t-18-42v-620q0-24 18-42t42-18h65v-28q0-13.6 9-22.8 9-9.2 23.02-9.2t23.5 9.2Q310-861.6 310-848v28h340v-28q0-13.6 9-22.8 9-9.2 23.02-9.2t23.5 9.2Q715-861.6 715-848v28h65q24 0 42 18t18 42v620q0 24-18 42t-42 18H180Zm0-60h600v-430H180v430Zm300-260q-17 0-28.5-11.5T440-440q0-17 11.5-28.5T480-480q17 0 28.5 11.5T520-440q0 17-11.5 28.5T480-400Zm-188.5-11.5Q280-423 280-440t11.5-28.5Q303-480 320-480t28.5 11.5Q360-457 360-440t-11.5 28.5Q337-400 320-400t-28.5-11.5ZM640-400q-17 0-28.5-11.5T600-440q0-17 11.5-28.5T640-480q17 0 28.5 11.5T680-440q0 17-11.5 28.5T640-400ZM480-240q-17 0-28.5-11.5T440-280q0-17 11.5-28.5T480-320q17 0 28.5 11.5T520-280q0 17-11.5 28.5T480-240Zm-188.5-11.5Q280-263 280-280t11.5-28.5Q303-320 320-320t28.5 11.5Q360-297 360-280t-11.5 28.5Q337-240 320-240t-28.5-11.5ZM640-240q-17 0-28.5-11.5T600-280q0-17 11.5-28.5T640-320q17 0 28.5 11.5T680-280q0 17-11.5 28.5T640-240Z"/>'],
    work: ['0 -960 960 960', '<path d="M180-120q-24 0-42-18t-18-42v-600q0-24 18-42t42-18h600q24 0 42 18t18 42v600q0 24-18 42t-42 18H180Zm112.5-423.38Q284-534.75 284-522v215q0 12.75 8.68 21.37 8.67 8.63 21.5 8.63 12.82 0 21.32-8.63 8.5-8.62 8.5-21.37v-215q0-12.75-8.68-21.38-8.67-8.62-21.5-8.62-12.82 0-21.32 8.62Zm166-131Q450-665.75 450-653v346q0 12.75 8.68 21.37 8.67 8.63 21.5 8.63 12.82 0 21.32-8.63 8.5-8.62 8.5-21.37v-346q0-12.75-8.68-21.38-8.67-8.62-21.5-8.62-12.82 0-21.32 8.62Zm166 258Q616-407.75 616-395v88q0 12.75 8.68 21.37 8.67 8.63 21.5 8.63 12.82 0 21.32-8.63 8.5-8.62 8.5-21.37v-88q0-12.75-8.68-21.38-8.67-8.62-21.5-8.62-12.82 0-21.32 8.62Z"/>'],
    /* 할 일 메모 = 상단바 할 일 메모 단추(TaskAlt) · 줄의 동그라미 = '할 일' 화면의 체크(RadioButtonUnchecked · Check — src/pages/Todo/TaskRow.tsx) */
    todo: ['0 -960 960 960', '<path d="M480-80q-85 0-158-30.5T195-195q-54-54-84.5-127T80-480q0-84 30.5-157T195-764q54-54 127-85t158-31q60 0 117 17.5T704-811q11 7 13.5 19t-5.5 22q-8 10-20 11t-23-6q-42-27-90-41t-99-14q-145 0-242.5 97.5T140-480q0 145 97.5 242.5T480-140q145 0 242.5-97.5T820-480q0-19-1.5-37t-5.5-35q-2-13 4-24t18-13q13-3 24 4.5t13 20.5q4 20 6 41t2 43q0 85-31 158t-85 127q-54 54-127 84.5T480-80Zm-59-309 392-392q9-9 22-9t23 9q10 10 10 23t-10 23L442-319q-9 9-21 9t-21-9L278-442q-9-9-8.5-22.5T279-487q9-9 22.5-9t22.5 9l97 98Z"/>'],
    ck0: ['0 -960 960 960', '<path d="M480-80q-82 0-155-31.5t-127.5-86Q143-252 111.5-325T80-480q0-83 31.5-156t86-127Q252-817 325-848.5T480-880q83 0 156 31.5T763-763q54 54 85.5 127T880-480q0 82-31.5 155T763-197.5q-54 54.5-127 86T480-80Zm0-60q142 0 241-99.5T820-480q0-142-99-241t-241-99q-141 0-240.5 99T140-480q0 141 99.5 240.5T480-140Z"/>'],
    ck1: ['0 -960 960 960', '<path d="m378-332 363-363q9-9 21.5-9t21.5 9q9 9 9 21.5t-9 21.5L399-267q-9 9-21 9t-21-9L175-449q-9-9-8.5-21.5T176-492q9-9 21.5-9t21.5 9l159 160Z"/>'],
    eq: ['0 0 24 24', '<path fill-rule="evenodd" d="M11 2H13A1.25 1.25 0 0 1 14.25 3.25V10L13 11.25H17A.5 .5 0 0 1 17.5 11.75V15.25A.5 .5 0 0 1 17 15.75H7A.5 .5 0 0 1 6.5 15.25V11.75A.5 .5 0 0 1 7 11.25H11L9.75 10V3.25A1.25 1.25 0 0 1 11 2ZM5 16.5H19A1 1 0 0 1 20 17.5V21A1 1 0 0 1 19 22H5A1 1 0 0 1 4 21V17.5A1 1 0 0 1 5 16.5ZM11.75 17.5H12.25V21H11.75Z"/><rect x="-1.5" y="-7" width="3" height="7" rx=".5" transform="translate(8.5 12.75) rotate(-40)"/><rect x="-1" y="-6" width="2" height="6" rx=".5" transform="translate(15.5 12.75) rotate(40)"/><rect x="17" y="12.5" width="4" height="2" rx=".5"/>'],
    rule: ['0 -960 960 960', '<path d="M190-180h420q13 0 21.5 8.5T640-150q0 13-8.5 21.5T610-120H190q-13 0-21.5-8.5T160-150q0-13 8.5-21.5T190-180Zm150-194L202-512q-17-17-17.5-41.5T201-596l29-30 224 222-30 30q-17 17-42 17t-42-17Zm296-212L414-810l30-29q18-17 42.5-16.5T528-838l138 138q17 17 17 42t-17 42l-30 30Zm181 405L302-696l42-42 515 515q9 9 9 21t-9 21q-9 9-21 9t-21-9Z"/>'],
    meal: ['0 -960 960 960', '<path d="M285-600v-250q0-12.75 8.68-21.38 8.67-8.62 21.5-8.62 12.82 0 21.32 8.62 8.5 8.63 8.5 21.38v250h65v-250q0-12.75 8.68-21.38 8.67-8.62 21.5-8.62 12.82 0 21.32 8.62 8.5 8.63 8.5 21.38v249.73q0 58.27-36.5 99.77Q397-459 345-448v338q0 12.75-8.68 21.37-8.67 8.63-21.5 8.63-12.82 0-21.32-8.63Q285-97.25 285-110v-338q-52-11-88.5-52.5T160-600.27V-850q0-12.75 8.68-21.38 8.67-8.62 21.5-8.62 12.82 0 21.32 8.62 8.5 8.63 8.5 21.38v250h65Zm415 200h-85q-12.75 0-21.37-8.63Q585-417.25 585-430v-275q0-69 42.5-122t98.5-53q14 0 24 10.13T760-846v736q0 12.75-8.68 21.37-8.67 8.63-21.5 8.63-12.82 0-21.32-8.63Q700-97.25 700-110v-290Z"/>'],
    ip: ['0 -960 960 960', '<path d="M120-140v-150q0-24.75 17.63-42.38Q155.25-350 180-350h60v-100q0-24.75 17.63-42.38Q275.25-510 300-510h150v-100h-60q-24.75 0-42.37-17.63Q330-645.25 330-670v-150q0-24.75 17.63-42.38Q365.25-880 390-880h180q24.75 0 42.38 17.62Q630-844.75 630-820v150q0 24.75-17.62 42.37Q594.75-610 570-610h-60v100h150q24.75 0 42.38 17.62Q720-474.75 720-450v100h60q24.75 0 42.38 17.62Q840-314.75 840-290v150q0 24.75-17.62 42.37Q804.75-80 780-80H600q-24.75 0-42.37-17.63Q540-115.25 540-140v-150q0-24.75 17.63-42.38Q575.25-350 600-350h60v-100H300v100h60q24.75 0 42.38 17.62Q420-314.75 420-290v150q0 24.75-17.62 42.37Q384.75-80 360-80H180q-24.75 0-42.37-17.63Q120-115.25 120-140Z"/>'],
    search: ['0 -960 960 960', '<path d="M378-329q-108.16 0-183.08-75Q120-479 120-585t75-181q75-75 181.5-75t181 75Q632-691 632-584.85 632-542 618-502q-14 40-42 75l242 240q9 8.56 9 21.78T818-143q-9 9-22.22 9-13.22 0-21.78-9L533-384q-30 26-69.96 40.5Q423.08-329 378-329Zm-1-60q81.25 0 138.13-57.5Q572-504 572-585t-56.87-138.5Q458.25-781 377-781q-82.08 0-139.54 57.5Q180-666 180-585t57.46 138.5Q294.92-389 377-389Z\"/>']
  };
  /* 일정 종류 아이콘 = 포털 달력 칩과 같은 그림(src/pages/Calendar/ChipContent.tsx CAT_ICON — icons.tsx 의 Groups · Work · CoPresent · DirectionsCar(국내출장) · Flight(국외출장) · BeachAccess · MoreHoriz,
     가린 일정은 Lock 을 그대로 떠 옴. 2026-12-09 사용자 '업무일정에 종류별 아이콘도 넣어줘'). 그쪽 그림을 바꾸면 여기도. */
  var KIC = {
    meeting: ['0 0 24 24', '<path d="M14.75 10c.97 0 1.75.78 1.75 1.75v4.75a4.5 4.5 0 0 1-9 0v-4.75c0-.97.79-1.75 1.75-1.75zm-7.62 0q-.54.64-.62 1.53v4.97q0 1.29.52 2.36Q6.55 19 6 19a4 4 0 0 1-4-4v-3.25c0-.92.7-1.67 1.6-1.74l.15-.01zm9.74 0h3.38c.97 0 1.75.78 1.75 1.75V15a4 4 0 0 1-5.03 3.87q.45-.95.53-2.06v-5.06q-.02-1.02-.63-1.75M12 3a3 3 0 1 1 0 6 3 3 0 0 1 0-6m6.5 1a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5m-13 0a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5"/>'],
    work: ['0 -960 960 960', '<path d="M140-120q-24 0-42-18t-18-42v-480q0-24 18-42t42-18h180v-100q0-24 18-42t42-18h200q24 0 42 18t18 42v100h180q24 0 42 18t18 42v480q0 24-18 42t-42 18H140Zm240-600h200v-100H380v100Z"/>'],
    edu: ['0 -960 960 960', '<path d="M860-131v-649H100v290q0 13-8.5 21.5T70-460q-13 0-21.5-8.5T40-490v-290q0-25 17.5-42.5T100-840h760q25 0 42.5 17.5T920-780v580q0 26-17 45.5T860-131ZM252-443q-42-42-42-108t42-108q42-42 108-42t108 42q42 42 42 108t-42 108q-42 42-108 42t-108-42ZM100-80q-25 0-42.5-17.5T40-140v-34q0-38 19-65t49-41q67-30 128.5-45T360-340q62 0 123 15.5T611-280q31 14 50 41t19 65v34q0 25-17.5 42.5T620-80H100Z"/>'],
    trip: ['0 -960 960 960', '<path d="M200-204v44q0 16.67-11.74 28.33Q176.53-120 159.76-120q-16.76 0-28.26-11.67Q120-143.33 120-160v-304q0-4.67.5-9.33.5-4.67 2.5-9.67l78-236q6-19 21.75-30T258-760h444q19.5 0 35.25 11T759-719l78 236q2 5 2.5 9.67.5 4.66.5 9.33v304q0 16.67-11.74 28.33Q816.53-120 799.76-120 783-120 771-131.96T759-161v-43H200Zm3-330h554l-55-166H258l-55 166Zm82.76 220q23.24 0 38.74-15.75Q340-345.5 340-368q0-23.33-15.75-39.67Q308.5-424 286-424q-23.33 0-39.67 16.26Q230-391.47 230-368.24q0 23.24 16.26 38.74 16.27 15.5 39.5 15.5ZM675-314q23.33 0 39.67-15.75Q731-345.5 731-368q0-23.33-16.26-39.67Q698.47-424 675.24-424q-23.24 0-38.74 16.26-15.5 16.27-15.5 39.5 0 23.24 15.75 38.74Q652.5-314 675-314Z"/>'],
    tripx: ['0 -960 960 960', '<path d="M409-421 137-311q-20 8-38.5-4T80-350v-18q0-11 5-19.5T98-402l311-219v-188q0-29 21-50t50-21q29 0 50 21t21 50v188l311 219q8 6 13 14.5t5 19.5v18q0 23-18.5 35t-38.5 4L551-421v172l109 76q7 5 11 12.5t4 15.5v19q0 17-13.5 27.5T631-93l-151-46-151 46q-17 5-30.5-5.5T285-126v-19q0-8 4-15.5t11-12.5l109-76v-172Z"/>'],
    leave: ['0 -960 960 960', '<path d="M772-151 555-368q-10-10-10-23t10-23q10-10 23-10t23 10l217 217q10 10 10 23t-10 23q-10 10-23 10t-23-10Zm-519-51q-12 12-27.5 11T200-205q-70-95-78.5-210.5T166-633q2 33 14.5 73.5T216-475q23 44 55 91t72 92l-90 90Zm131-131q-49-50-85-106.5t-54.5-109Q226-601 226-645t22-68q24-26 69.5-27T418-723q55 18 113 53.5T636-585L384-333Zm380-436q13 10 14 25.5T767-716l-90 90q-44-40-90.5-72t-92-54.5Q449-775 407-787t-76-13q103-55 220-47.5T764-769Z"/>'],
    etc: ['0 -960 960 960', '<path d="M207.86-432Q188-432 174-446.14t-14-34Q160-500 174.14-514t34-14Q228-528 242-513.86t14 34Q256-460 241.86-446t-34 14Zm272 0Q460-432 446-446.14t-14-34Q432-500 446.14-514t34-14Q500-528 514-513.86t14 34Q528-460 513.86-446t-34 14Zm272 0Q732-432 718-446.14t-14-34Q704-500 718.14-514t34-14Q772-528 786-513.86t14 34Q800-460 785.86-446t-34 14Z"/>'],
    mask: ['0 -960 960 960', '<path d="M220-80q-24.75 0-42.37-17.63Q160-115.25 160-140v-434q0-24.75 17.63-42.38Q195.25-634 220-634h70v-96q0-78.85 55.61-134.42Q401.21-920 480.11-920q78.89 0 134.39 55.58Q670-808.85 670-730v96h70q24.75 0 42.38 17.62Q800-598.75 800-574v434q0 24.75-17.62 42.37Q764.75-80 740-80H220Zm314.5-222.03Q557-324.06 557-355q0-30-22.67-54.5t-54.5-24.5q-31.83 0-54.33 24.5t-22.5 55q0 30.5 22.67 52.5t54.5 22q31.83 0 54.33-22.03ZM350-634h260v-96q0-54.17-37.88-92.08-37.88-37.92-92-37.92T388-822.08q-38 37.91-38 92.08v96Z"/>']
  };
  /* 누르는 그림(바로가기 · 옮기기 · 설정 · 닫기 · +) — 글꼴 글자가 아니라 그림으로 그린다. 글꼴은 밑줄 자리가 정수 px 로 내려 잡혀 네모 · 동그라미 가운데에서 위로 1px 남짓 어긋났다
     (2026-12-11 사용자 '파란네모와 아이콘이 중심이 안맞다'). 모양은 쓰던 Material Symbols Rounded 그대로(굵기만 작은 글꼴에 맞춰 선 14) */
  var BIC = {
    go: ['0 -960 960 960', '<path stroke="currentColor" stroke-width="14" d="M180-120q-24 0-42-18t-18-42v-600q0-24 18-42t42-18h249q12.75 0 21.38 8.68 8.62 8.67 8.62 21.5 0 12.82-8.62 21.32-8.63 8.5-21.38 8.5H180v600h600v-249q0-12.75 8.68-21.38 8.67-8.62 21.5-8.62 12.82 0 21.32 8.62 8.5 8.63 8.5 21.38v249q0 24-18 42t-42 18H180Zm600-617L403-360q-9 9-21 8.5t-21-9.5q-9-9-9-21t9-21l377-377H549q-12.75 0-21.37-8.68-8.63-8.67-8.63-21.5 0-12.82 8.63-21.32 8.62-8.5 21.37-8.5h261q12.75 0 21.38 8.62Q840-822.75 840-810v261q0 12.75-8.68 21.37-8.67 8.63-21.5 8.63-12.82 0-21.32-8.63-8.5-8.62-8.5-21.37v-188Z"/>'],
    mv: ['0 -960 960 960', '<path stroke="currentColor" stroke-width="14" d="M349.91-160q-28.91 0-49.41-20.59-20.5-20.59-20.5-49.5t20.59-49.41q20.59-20.5 49.5-20.5t49.41 20.59q20.5 20.59 20.5 49.5t-20.59 49.41q-20.59 20.5-49.5 20.5Zm260 0q-28.91 0-49.41-20.59-20.5-20.59-20.5-49.5t20.59-49.41q20.59-20.5 49.5-20.5t49.41 20.59q20.5 20.59 20.5 49.5t-20.59 49.41q-20.59 20.5-49.5 20.5Zm-260-250q-28.91 0-49.41-20.59-20.5-20.59-20.5-49.5t20.59-49.41q20.59-20.5 49.5-20.5t49.41 20.59q20.5 20.59 20.5 49.5t-20.59 49.41q-20.59 20.5-49.5 20.5Zm260 0q-28.91 0-49.41-20.59-20.5-20.59-20.5-49.5t20.59-49.41q20.59-20.5 49.5-20.5t49.41 20.59q20.5 20.59 20.5 49.5t-20.59 49.41q-20.59 20.5-49.5 20.5Zm-260-250q-28.91 0-49.41-20.59-20.5-20.59-20.5-49.5t20.59-49.41q20.59-20.5 49.5-20.5t49.41 20.59q20.5 20.59 20.5 49.5t-20.59 49.41q-20.59 20.5-49.5 20.5Zm260 0q-28.91 0-49.41-20.59-20.5-20.59-20.5-49.5t20.59-49.41q20.59-20.5 49.5-20.5t49.41 20.59q20.5 20.59 20.5 49.5t-20.59 49.41q-20.59 20.5-49.5 20.5Z"/>'],
    gear: ['0 -960 960 960', '<path stroke="currentColor" stroke-width="14" d="M421-80q-14 0-25-9t-13-23l-15-94q-19-7-40-19t-37-25l-86 40q-14 6-28 1.5T155-226L97-330q-8-13-4.5-27t15.5-23l80-59q-2-9-2.5-20.5T185-480q0-9 .5-20.5T188-521l-80-59q-12-9-15.5-23t4.5-27l58-104q8-13 22-17.5t28 1.5l86 40q16-13 37-25t40-18l15-95q2-14 13-23t25-9h118q14 0 25 9t13 23l15 94q19 7 40.5 18.5T669-710l86-40q14-6 27.5-1.5T804-734l59 104q8 13 4.5 27.5T852-580l-80 57q2 10 2.5 21.5t.5 21.5q0 10-.5 21t-2.5 21l80 58q12 8 15.5 22.5T863-330l-58 104q-8 13-22 17.5t-28-1.5l-86-40q-16 13-36.5 25.5T592-206l-15 94q-2 14-13 23t-25 9H421Zm15-60h88l14-112q33-8 62.5-25t53.5-41l106 46 40-72-94-69q4-17 6.5-33.5T715-480q0-17-2-33.5t-7-33.5l94-69-40-72-106 46q-23-26-52-43.5T538-708l-14-112h-88l-14 112q-34 7-63.5 24T306-642l-106-46-40 72 94 69q-4 17-6.5 33.5T245-480q0 17 2.5 33.5T254-413l-94 69 40 72 106-46q24 24 53.5 41t62.5 25l14 112Zm44-210q54 0 92-38t38-92q0-54-38-92t-92-38q-54 0-92 38t-38 92q0 54 38 92t92 38Zm0-130Z"/>'],
    off: ['0 -960 960 960', '<path stroke="currentColor" stroke-width="14" d="M480-438 270-228q-9 9-21 9t-21-9q-9-9-9-21t9-21l210-210-210-210q-9-9-9-21t9-21q9-9 21-9t21 9l210 210 210-210q9-9 21-9t21 9q9 9 9 21t-9 21L522-480l210 210q9 9 9 21t-9 21q-9 9-21 9t-21-9L480-438Z"/>'],
    add: ['0 -960 960 960', '<path stroke="currentColor" stroke-width="14" d="M450-450H230q-12.75 0-21.37-8.68-8.63-8.67-8.63-21.5 0-12.82 8.63-21.32 8.62-8.5 21.37-8.5h220v-220q0-12.75 8.68-21.38 8.67-8.62 21.5-8.62 12.82 0 21.32 8.62 8.5 8.63 8.5 21.38v220h220q12.75 0 21.38 8.68 8.62 8.67 8.62 21.5 0 12.82-8.62 21.32-8.63 8.5-21.38 8.5H510v220q0 12.75-8.68 21.37-8.67 8.63-21.5 8.63-12.82 0-21.32-8.63-8.5-8.62-8.5-21.37v-220Z"/>']
  };
  function icon(t, set) { var a = (set || ICON)[t]; return '<svg class="ic" viewBox="' + a[0] + '" fill="currentColor" aria-hidden="true">' + a[1] + '</svg>'; }
  /* 단추 그림 — 둘레에 바탕(네모 · 동그라미) 몫을 두고 그린다(바탕이 그림의 r 배). 그림과 바탕이 한 상자라 크기가 어떻든 가운데가 같다 */
  function bic(t, r) { var p = 480 * (r || 1.6); return '<svg class="ic" viewBox="' + [480 - p, -480 - p, p * 2, p * 2].join(' ') + '" fill="currentColor" aria-hidden="true">' + (BIC[t] || ICON[t])[1] + '</svg>'; }
  var TYPES = ['cal', 'work', 'todo', 'eq', 'rule', 'meal', 'ip'];
  var NEW = {
    cal: { size: 'm', hs: 'm', view: 'list', common: true, team: true, mask: false },
    work: { size: 'm', hs: 'm', view: 'list', scope: 'all' },
    todo: { size: 's', hs: 'm', view: 'list' },
    eq: { size: 'm', hs: 'm', view: 'stage' },
    rule: { size: 's', hs: 's', view: 'search' },
    meal: { size: 'm', hs: 'm', view: 'today', pl: 'all' },
    ip: { size: 's', hs: 'm', view: 'sum' }
  };
  /* 너비 · 높이는 따로 고른다(2026-12-03 사용자 '높이 · 너비 개별 조절 · 끄트머리를 잡고 조절'). 높이는 늘 정한다 — 그 높이에 들어가는 만큼 채우고
     넘치는 줄은 덜어 내 '외 n건'(fit). 화면 px = 값 × 전체 크기(k).
     각각 3단계(2026-12-04 사용자 '아예 자동 높이를 빼 · 너비 · 높이를 각각 3단계로' — 높이 자동 · '건수' · 아주 넓게 · 아주 높게를 걷음.
     예전 값은 fix 가 맞춰 옮긴다: 아주 → 넓게 · 높게, 자동 → 월간 달력은 높게 · 규정은 낮게 · 나머지는 보통).
     단계는 칸으로 맞춘다(2026-12-04 사용자 '모든 창 사이 여백 · 크기 일괄 정리 — 세련되게'): 너비 = 129px 칸 2 · 3 · 4개, 높이 = 99px 칸 2 · 3 · 4개(칸 사이 = 간격 G).
     그래서 나란히 · 겹쳐 놓으면 딱 맞는다 — 좁게 둘 = 넓게 · 낮게 둘 = 높게 (예전 280 · 380 · 500 · 640 / 180 · 290 · 420 · 580) */
  var WIDTH = { s: 266, m: 403, l: 540 };
  var HEIGHT = { xs: 48, t2: 99, t3: 152, s: 206, m: 313, l: 420 }, RANK = { s: 1, m: 2, l: 3 };
  var SIZES = [['s', '좁게'], ['m', '보통'], ['l', '넓게']];
  var HSIZES = [['s', '낮게'], ['m', '보통'], ['l', '높게']];
  /* 원내 규정만 한 단계 더 낮게 — 검색 한 줄(2026-12-07 사용자 '원내규정의 경우 검색만 가능하게 창높이가 완전 낮아도 괜찮아') */
  /* 한 줄 높이(xs)가 있는 위젯 — 규정 '검색만'(검색 한 줄) · IP '숫자만'(연결 · 끊김 · 잠금 숫자 한 줄, 2026-12-09 사용자 'ip현황 위젯도 더 낮은 모드 있으면 좋겠다'). 설정에서는 보기 줄에서 고른다 */
  var BAR = { rule: '검색만', ip: '숫자만' };
  /* 중식은 '낮게' 밑으로 두 단계 더(식당 하나면 두 줄뿐이라 낮게도 빈다 — 2026-12-12 사용자 '중식위젯높이 더 줄일수있게 해줘') */
  function hsizes(t) { return BAR[t] ? [['xs', BAR[t]]].concat(HSIZES) : t === 'meal' ? [['t2', '가장 낮게'], ['t3', '더 낮게']].concat(HSIZES) : HSIZES; }
  /* '낮게'보다 낮은 높이 — 위 · 아래 배치에서 한 줄의 높이를 맞출 때 빠진다 */
  function lowHs(hs) { return CH[hs] < CH.s; }
  var THEMES = [['glass', '유리'], ['dark', '어두운 판'], ['light', '밝은 판'], ['line', '테두리만'], ['bare', '글자만']];
  var ACS = [['#5b9dff', '파랑'], ['#2cc7b8', '청록'], ['#5fc66a', '초록'], ['#f2a33a', '주황'], ['#f06a9b', '분홍'], ['#9b8cff', '보라'], ['#dfe3ea', '흰색']];
  var ARRS = [['right', '오른쪽'], ['left', '왼쪽'], ['top', '위'], ['bottom', '아래'], ['grid', '격자 이동'], ['free', '자유 이동']];
  var ALPHA0 = { glass: 52, dark: 90, light: 94 };
  /* 배율 다섯 단계 — 이름은 윈도우 디스플레이 설정과 같은 말(글자 · 창 · 간격을 한꺼번에) · 값은 % (2026-12-10 사용자 '배율로 바꿔' — 전: '전체 크기' 작게 ~ 가장 크게).
     100% 가 가운데(2026-12-11 사용자 '100%가 가운데 와야하는거 아니야?' → '추천대로 해' — 전: 85 · 100 · 120 · 140 · 170%). 170% 는 걷었다 — 주 모니터에 다 못 들어가 위젯끼리 겹쳤다.
     예전 값으로 저장된 판은 가장 가까운 단계로 읽는다(fix — 85 → 90 · 120 → 125 · 140 · 170 → 150). 자리는 layout 이 옮긴다(S.cell) */
  var KS = [[0.75, '75%'], [0.9, '90%'], [1, '100%'], [1.25, '125%'], [1.5, '150%']];
  function nearK(v) { return KS.reduce(function (a, b) { return Math.abs(b[0] - v) < Math.abs(a - v) ? b[0] : a; }, KS[0][0]); }
  /* 글자 크기 다섯 단계(2026-12-08 사용자 '4k 모니터에서 최대로 해도 부족 — 지금의 작게를 아주 작게로 밀고, 남는 아주 크게 자리에 더 키운 것')
     — 값은 그대로 이름만 한 칸씩 밀려 저장된 판은 전과 똑같이 보인다. 맨 끝 1.6 이 새 단계 */
  var FSS = [[0.92, '아주 작게'], [1, '작게'], [1.14, '보통'], [1.3, '크게'], [1.6, '아주 크게']];
  /* M 화면 가 · G 위젯 사이(2026-12-07 사용자 '위젯창끼리 여백이 너무 넓다' — 20 → 8. 칸 크기도 같이 바꿔 '좁게 둘 = 넓게'가 그대로 맞는다) */
  /* 화면 가 36 → 16 (2026-12-09 사용자 '상하좌우 모니터 모서리와 여백을 더 줄여줘' — 위젯 사이의 두 배. 위 모서리 단추가 12px 쯤 밖으로 나와 그보다는 넓게).
     예전 여백에 맞춰 놓아 둔 판은 한 번만 새 여백으로 당긴다(아래 pull · S.mg) */
  var M = 16, G = 8, TASKBAR = 48, M_WAS = 36;
  /* 밝은 판에서는 흰 강조색이 안 보인다 — 무채색(흰색)을 고르면 그 판에서만 진한 색으로 */
  var NEUTRAL = '#dfe3ea', NEUTRAL_ON_LIGHT = '#2b3340';
  var WD = ['일', '월', '화', '수', '목', '금', '토'];
  var RULE_TAGS = ['여비', '구매', '연구장비', '보안'];

  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function mk(type, over) { var x = clone(NEW[type]); x.type = type; x.on = true; if (over) Object.keys(over).forEach(function (k) { x[k] = over[k]; }); return x; }
  function defState(can) {
    var s = { theme: 'glass', ac: '#5b9dff', alpha: 52, blur: 22, fs: 1, k: 1, r: 14, head: true, link: true, bg: 'photo', bgc: '#20304f', arr: 'right', name: '', rtags: RULE_TAGS.slice(), mons: [], gap: G, mg: M, cell: '1/1',
      order: ['cal', 'work', 'eq', 'rule', 'meal'], w: { cal: mk('cal'), work: mk('work'), eq: mk('eq', { hs: 's' }), rule: mk('rule', { on: false }), meal: mk('meal', { on: false }) } };
    /* 처음 쓰는 PC 의 장비는 낮게 — 1920×1080 오른쪽 줄의 달력 · 업무 아래에 들어가 끝이 맞는다(보통이면 옆 줄로 밀려 혼자 어긋났다).
       NEW.eq.hs(보통)는 그대로 — 저장된 값에 높이가 빠졌을 때(fix) · 꾸미기에서 새로 더할 때는 예전과 같다 (2026-12-04 고도화) */
    /* 할 일 메모는 서버가 줄 수 있을 때만(can.todo — DB 에 desk_data 의 'todo' 몫 · desk_todo_check 가 들어간 뒤). 처음엔 꺼 둔다 — 켜는 것은 설정에서 */
    if (can && can.todo) { s.order.push('todo'); s.w.todo = mk('todo', { on: false }); }
    if (can && can.ip) { s.order.push('ip'); s.w.ip = mk('ip', { on: false }); }
    return s;
  }
  /* 저장된 값을 지금 판에 맞춘다 — 빠진 값 채우기 · 모르는 위젯 빼기 · IP 는 볼 수 있는 사람만.
     저장된 값은 믿지 않는다(바탕화면 조절 창은 로그인 없이 그 PC 열쇠만으로 저장한다 — desk_cfg_put): 아는 칸만 새로 담고,
     고르는 값은 정해진 것 중 하나 · 숫자는 숫자 · 색은 #rrggbb · 위젯 id 는 '종류(+숫자)'만. 여기서 걸러 두므로 그리는 쪽은 값을 그대로 HTML 에 넣는다 */
  var HEX = /^#[0-9a-f]{6}$/i, BGS = ['photo', 'black', 'color'];
  /* ── 모니터 ── (2026-12-07 사용자 'lively 안 들어가고 위젯창의 설정에서 다른모니터에 위젯띄우기 쉽게')
     Lively 에서 배치 방식을 '복제'로 두면 모니터마다 같은 판이 하나씩 뜬다 → 판마다 제 모니터 몫의 위젯만 그린다.
     모니터 이름(id) = '너비x높이'(주 모니터) · '너비x높이_왼쪽_위'(나머지 — 그 PC 에서 놓인 자리). 어느 모니터인지는 판이 안다(index.html '모니터').
     위젯의 m = 띄울 모니터 · 'all' 모두. 없거나 그 모니터가 지금 없으면 주 모니터에만 — 복제로 바꿔도 위젯은 주 모니터에 그대로 있고, 끌어서 다른 모니터로 옮긴다
     (2026-12-07 사용자 '위젯창을 잡고 옮겨서 다른 모니터위로 올리고싶어' — 전에는 없으면 모두라 같은 위젯이 모니터마다 하나씩 떴다).
     S.mons = 그 PC 에서 본 모니터들(꾸미기 주소가 쓴다). mon = { me 이 모니터, list 지금 있는 모니터들 } */
  var MON = /^(\d{3,5})x(\d{3,5})(?:_(-?\d{1,5})_(-?\d{1,5}))?$/;
  function monIds(v) {
    var out = [];
    if (Array.isArray(v)) v.forEach(function (m) { if (typeof m === 'string' && MON.test(m) && out.indexOf(m) < 0 && out.length < 8) out.push(m); });
    return out;
  }
  /* 주 모니터(자리가 안 적힌 것). 여럿이면(자리를 못 읽는 PC · 같은 열쇠를 쓰는 다른 PC) 모두 주 모니터로 친다 — 위젯이 아무 데도 없는 화면이 생기지 않게 */
  function monHome(list) { var a = list.filter(function (id) { return id.indexOf('_') < 0; }); return a.length ? a : list.slice(0, 1); }
  /* 그 위젯이 뜨는 모니터 — 모니터 id 또는 'all' */
  function monOf(o, list) { if (o.m === 'all' || list.indexOf(o.m) >= 0) return o.m; var h = monHome(list); return h.length > 1 ? 'all' : h[0]; }
  function onMon(o, mon) {
    if (!mon || o.m === 'all') return true;
    return (mon.list.indexOf(o.m) >= 0 ? [o.m] : monHome(mon.list)).indexOf(mon.me) >= 0;
  }
  /* 모니터들의 크기 · 자리 [{id, w, h, x, y}] — 왼쪽부터 차례로(= 1 · 2 · 3). 자리를 몰라 서로 겹치면 한 줄로 늘어놓는다 */
  function monitors(list) {
    var L = list.map(function (id) { var a = MON.exec(id); return { id: id, w: +a[1], h: +a[2], x: +a[3] || 0, y: +a[4] || 0 }; }), at = 0;
    L.sort(function (a, b) { return a.x - b.x || a.y - b.y || (a.id < b.id ? -1 : 1); });
    function over(a, b) { return Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y)) > Math.min(a.w * a.h, b.w * b.h) / 4; }
    if (L.some(function (a, i) { return L.some(function (b, j) { return j > i && over(a, b); }); })) L.forEach(function (m) { m.x = at; m.y = 0; at += m.w; });
    return L;
  }
  function has(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  function isNum(v) { return typeof v === 'number' && isFinite(v); }
  function num(v, d, lo, hi) { return Math.max(lo, Math.min(hi, isNum(v) ? v : d)); }
  function oneOf(list, v, d) { return list.some(function (t) { return t[0] === v; }) ? v : d; }
  function hex(v, d) { return typeof v === 'string' && HEX.test(v) ? v : d; }
  function flag(v, d) { return v === undefined ? d : !!v; }
  /* 규정 주제(설정 창에서 친 글) — 꺾쇠 · 큰따옴표 · 백틱 · 역슬래시는 빼고 12자 · 8개까지, 같은 것은 하나만.
     & 와 작은따옴표는 둔다('R&D' — 그릴 때 esc 가 & 를 바꾸고, data-rq 는 큰따옴표 속성이다, 2026-12-04 고도화) */
  function cleanTag(t) { return typeof t === 'string' ? t.replace(/[<>"`\\]/g, '').replace(/\s+/g, ' ').trim().slice(0, 12) : ''; }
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
      fs: num(c.fs, d.fs, 0.6, 2), k: nearK(num(c.k, d.k, 0.6, 2)), r: num(c.r, d.r, 0, 40), head: flag(c.head, d.head), link: flag(c.link, d.link),
      bg: BGS.indexOf(c.bg) >= 0 ? c.bg : d.bg, bgc: hex(c.bgc, d.bgc), arr: oneOf(ARRS, c.arr, d.arr),
      name: typeof c.name === 'string' ? c.name.slice(0, 20) : '', rtags: tagList(c.rtags, d.rtags), mons: monIds(c.mons), gap: c.gap === G ? G : 0, mg: c.mg === M ? M : 0, cell: cellOf(c.cell), order: [], w: {}
    };
    /* 자리를 놓던 때의 모니터 칸 · 배율(layout 의 S.zm — [[l, t, r, b, 배율]…]) */
    if (Array.isArray(c.zm) && c.zm.length <= 8 && c.zm.every(function (a) { return Array.isArray(a) && a.length === 5 && a.every(isNum) && a[4] >= 0.5 && a[4] <= 3; })) s.zm = c.zm.map(function (a) { return a.slice(); });
    c.order.forEach(function (id) {
      var o = typeof id === 'string' && has(c.w, id) ? c.w[id] : null, t = o && typeof o === 'object' ? o.type : null;
      if (typeof t !== 'string' || !has(W, t) || has(s.w, id) || ((t === 'ip' || t === 'todo') && !(can && can[t]))) return;
      if (id !== t && !(id.indexOf(t) === 0 && /^\d{1,3}$/.test(id.slice(t.length)))) return;
      var n = NEW[t], xy = isNum(o.x) && isNum(o.y);
      var vw = oneOf(W[t].views, o.view, n.view), hs = o.hs === 'xl' ? 'l' : o.hs === 'a' ? (t === 'rule' ? 's' : vw === 'month' ? 'l' : 'm') : o.hs;
      var x = { type: t, on: !!o.on, size: oneOf(SIZES, o.size === 'xl' ? 'l' : o.size, n.size), hs: oneOf(hsizes(t), hs, n.hs), view: vw, x: xy ? o.x : null, y: xy ? o.y : null };
      if (t === 'cal') { x.common = flag(o.common, n.common); x.team = flag(o.team, n.team); x.mask = !!o.mask; }
      if (t === 'work') x.scope = o.scope === 'mine' ? 'mine' : 'all';
      if (t === 'meal') x.pl = o.pl === '1' || o.pl === '2' ? o.pl : 'all';
      if (typeof o.m === 'string' && (o.m === 'all' || MON.test(o.m))) x.m = o.m;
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
  /* 밝은 판 강조색 — 흰 판 위에서 3:1 이 안 되는 색은 넘는 만큼만 어둡게(색 채널을 같은 비율로 줄여 밝기 .25 까지 — 진하기 94 판에서 3.1:1).
     다른 판은 고른 색 그대로 (2026-12-04 고도화) */
  function lum(r, g, b) { function l(v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); } return 0.2126 * l(r) + 0.7152 * l(g) + 0.0722 * l(b); }
  function acEff(S, c) {
    if (S.theme !== 'light') return c;
    if (c === NEUTRAL) return NEUTRAL_ON_LIGHT;
    if (!HEX.test(c)) return c;
    var n = parseInt(c.slice(1), 16), rgb = [n >> 16 & 255, n >> 8 & 255, n & 255], lo = 0, hi = 1, f, i;
    if (lum(rgb[0], rgb[1], rgb[2]) <= 0.25) return c;
    for (i = 0; i < 14; i++) { f = (lo + hi) / 2; if (lum(rgb[0] * f, rgb[1] * f, rgb[2] * f) <= 0.25) lo = f; else hi = f; }
    return '#' + rgb.map(function (v) { v = Math.floor(v * lo); return (v < 16 ? '0' : '') + v.toString(16); }).join('');
  }
  /* 주제 찾기는 판 안 카드로 뜬다 — '눌러 포털 열기'를 꺼도 그대로(예전엔 주제 단추가 포털로 가서 꺼 두면 최근 개정만 보였다, 2026-12-04 고도화) */
  function ruleView(S, o) { return o.view; }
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
  /* 마감 표 — 지난 것은 꽉 찬 빨강(late)으로 D-day · D-1(옅은 빨강 hot)과 가른다. 날짜가 없으면 표도 없다 — 업무 줄의 흐린 '—' 상자는 D-9 표와 같은 무게로 보여 걷었다 (2026-12-09 사용자가 고른 정보 위계 손질)
     soft = 업무 줄: 지난 마감은 D-day · D-1 과 같은 옅은 빨강으로 — 장비 표만 꽉 찬 빨강 (2026-12-06 사용자 '업무현황의 지난마감 눈에띄게하지마') */
  function ddc(dd, soft) {
    if (dd == null) return '';
    if (dd < 0) return '<span class="dd ' + (soft ? 'hot' : 'late') + '">' + (-dd) + '일 지남</span>';
    return '<span class="dd ' + (dd <= 2 ? 'hot' : dd <= 7 ? 'warm' : 'cool') + '">' + (dd === 0 ? 'D-day' : 'D-' + dd) + '</span>';
  }
  function more(total, cap) { return total > cap ? '<div class="more">외 ' + (total - cap) + '건</div>' : ''; }
  var WAIT = { cnt: '', html: '<div class="none">불러오는 중…</div>' };

  /* ── 크기에 따른 배치(2026-12-03 사용자 '크기 조합별 내용 배치도 디자인 고민 잘해서' → 같은 날 '크기 · 비율별 배치가 마음에 안 든다'(넓은 IP 위젯이 절반 넘게 비어 있었다) → 2차) ──
     원칙: 높이를 정한 판은 비워 두지 않는다 — ① 큰 숫자 · 날짜 · 칸은 남는 높이만큼 늘어난다 ② 자리가 남으면 덜 중요한 내용을 더 그린다(뒤 날짜 일정 · 다가오는 장비 일정 · IP 자리 하나하나) ③ 맨 아래 줄(재승인 · 확인)은 바닥에 붙인다.
     높이는 늘 정해져 있다(12/4 부터 — 옛 '높이 자동'은 fix() 가 옮긴다) → 줄을 넉넉히(cap 30) 그리고 fit 이 넘치는 줄을 덜어 냄.
     land 가로로 긴 모양(보통 너비 이상 · 너비 단계 > 높이 단계) → 왼쪽에 날짜 · 숫자 · 달력을 세우고 오른쪽에 목록. */
  function boxOf(o) {
    var R = RANK[o.size], H = RANK[o.hs], land = R >= 2 && R > H;
    return { R: R, H: H, cap: 30, land: land };
  }
  /* 목록 묶음 — 줄(.fx) + '외 n건'. data-tot = 전체 수(fit 이 줄을 덜어 내면 '외 n건'을 다시 쓴다). two = 그 모양 이름(sg = 자리 칸). tc = 시간 칸 너비 · unit = 세는 말(없으면 건) */
  function lst(rows, shown, total, two, tc, unit) {
    return '<div class="lst' + (two ? ' ' + two : '') + '" data-tot="' + total + '"' + (unit ? ' data-u="' + unit + '"' : '') + (tc ? ' style="--tc:' + tc + '"' : '') + '><div class="li">' + rows + '</div><div class="more">' + (total > shown ? '외 ' + (total - shown) + (unit || '건') : '') + '</div></div>';
  }
  /* 높이를 정한 위젯 — 본문(.bd)이 넘치면 줄(.fx)을 하나씩 감춘다: 중요도(data-p, 작을수록 먼저 · 없으면 1)가 낮은 것부터, 같으면 뒤에서부터.
     줄이 다 빠진 묶음(.grp — 날짜 머리 · 내일 · 구분선)은 같이 감추고, 목록마다 '외 n건'을 고쳐 쓴다 */
  /* 글자 크기는 창을 안 바꾼다(2026-12-10 사용자 '배율로 바꿔') — 큰 글자에 작은 창이면 ① 줄을 다 덜어도 못 덜어 내는 덩어리(머리 줄 단추 · 주간 띠 · 월간 칸 · 요약 숫자)가 넘치거나
     ② 목록 줄이 하나도 안 남는다(업무 요약 좁게 × 낮게 × 글자 크게 — 전엔 글자 크기가 높이를 키워 한 줄은 남았다).
     그때만 그 위젯의 글자를 줄여(--fit — widgets.css .w) 처음 그림부터 다시 맞춘다 — 글자 '보통'(FIT_LO 1.14) 밑으로는 안 줄인다(그래서 '보통' 이하에서는 일어나지 않는다).
     ②만 남았는데 끝까지 줄여도 줄이 안 생기면 ①이 풀린 가장 큰 글자로 돌아간다(괜히 작아지지 않게).
     ③ 잘리면 안 되는 글이 잘려도 줄인다(clipped) — 그래서 글자 크기를 올려도 위젯마다 제 한계에서 멈춘다(좁은 장비 단계가 멈춰도 업무일정은 더 커진다). 설정 창은 켠 위젯이 모두 멈춘 크기를 흐리게 한다(layout 의 full)
     (2026-12-11 사용자 '그 배율의 창이 감당할수있는 최소-최대 글자크기로 · 단어가 다 잘리는 모습을 보고싶은사람은 없거든' → '네, 바꿔').
     줄이는 걸음은 0.05 씩 같은 자리(1.55 · 1.5 …) — '크게'에서 멈추나 '아주 크게'에서 멈추나 같은 크기가 되게 */
  var FIT_LO = 1.14;
  function fit(el, S) {
    var fs = (S && S.fs) || 1;
    var h0 = el.querySelector('.hd'), b0 = el.querySelector('.bd'), hs = h0 && h0.outerHTML, bs = b0 && b0.innerHTML, f = 1, lo = Math.min(1, FIT_LO / fs), best = null, r;
    function at(v) {
      f = v; if (v < 1) el.style.setProperty('--fit', v.toFixed(4)); else el.style.removeProperty('--fit');
      if (hs) el.querySelector('.hd').outerHTML = hs;
      if (b0) el.querySelector('.bd').innerHTML = bs;
    }
    el.style.removeProperty('--fit');
    while ((r = fit1(el)) && f > lo + 0.001) { if (r === 1 && best == null) best = f; at(Math.max(lo, (Math.ceil(f * fs * 20 - 0.01) - 1) / 20 / fs)); }
    if (r === 1 && best != null && best > f) { at(best); fit1(el); }
  }
  /* 맞춘 뒤의 모양 — 0 다 들어감 · 1 목록 줄이 하나도 안 남음 · 2 넘침 */
  function fit1(el) {
    /* 머리 글이 잘리거나 단추가 머리 줄을 넘치면 '새 일정 · 새 업무' 글을 빼고 + 만 · 단추 사이를 좁힌다(tiny).
       그래도 모자라면(톱니가 제목 줄에 들어온 뒤 좁게 · 글자 크게에서 — 2026-12-08): 알리는 머리 글('확인 멈춤' — .al)은 살리고 맨 앞 종류 그림을 뺀다(min — 이름은 남는다).
       보기 이름('최근 개정')은 잘리면 그 글을 뺀다(종류 그림은 남는다 — 전에는 '최…' 로 잘린 채 남았다, 2026-12-11) */
    var hh = el.querySelector('.hd'), cn = hh && hh.querySelector('.cnt'), le = hh && hh.lastElementChild;
    function past() { return le.offsetLeft + le.offsetWidth > hh.offsetLeft + hh.offsetWidth; }
    function lack() { return (cn && cn.scrollWidth > cn.clientWidth) || past(); }
    if (hh && lack()) {
      hh.classList.add('tiny');
      /* 짧은 글이 따로 있으면 그것으로(중식의 날짜 '12/12 (토)') — 그래도 모자라면 맨 앞 종류 그림을 먼저 뺀다 */
      if (cn && cn.dataset.s) { cn.textContent = cn.dataset.s; if (lack()) hh.classList.add('min'); }
      if (cn && cn.classList.contains('al')) { if (lack()) hh.classList.add('min'); }
      else if (cn && lack()) { hh.removeChild(cn); cn = null; hh.classList.remove('min'); }
      /* 그래도 단추가 넘치면(좁게 × 글자 아주 크게 — 2026-12-10 부터 창이 같이 안 커진다) 맨 앞 종류 그림을 뺀다 */
      if (past()) hh.classList.add('min');
    }
    var bd = el.querySelector('.bd'); if (!bd) return hh && past() ? 2 : 0;
    /* IP '숫자만' — 상태 칸에 글이 여백(양쪽 .35em)을 두고 안 들어가면(좁게 × 글자 아주 크게) 칸 바탕을 걷고 붙여 쓴다(.bare — widgets.css) (2026-12-09) */
    var ipb = bd.querySelector('.ipb'), ipCut = false, nmCut = false;
    function ipIn(pad) {
      return [].some.call(ipb.querySelectorAll(':scope > span:not(.ms), :scope > em'), function (x) {
        var g = document.createRange(); g.selectNodeContents(x);
        return g.getBoundingClientRect().width > x.clientWidth - pad * parseFloat(getComputedStyle(x).fontSize);
      });
    }
    if (ipb) {
      ipb.classList.remove('bare');
      if (ipIn(0.7)) ipb.classList.add('bare');
      /* 붙여 써도 글이 칸보다 길면 넘침으로 친다 — 글자를 줄여 다시 맞춘다(fit) */
      ipCut = ipb.classList.contains('bare') && ipIn(-0.02);
    }
    /* 칸 안에서 잘리는 글 · 칸 — 칸이 감춰(overflow) 넘침으로 안 잡힌다: 업무 요약 숫자 칸이 본문 바닥 밑으로(정수로 재는 넘침의 1px 봐줌 안 — 업무 0건 · 좁게 × 낮게 × 글자 크게에서 1.05px) ·
       IP 승인 프로그램 줄의 '+n' 이 줄 밖 · 규정 주제 단추 글이 단추 밖(낮게가 아니면 두 줄로 꺾여도) ·
       이름(장비 단계 · IP 자리)은 한 글자도 안 잘리게 · 제목(일정 · 업무 · 할 일)은 끝이 잘려도 되지만 여섯 글자쯤은 보이게 (2026-12-11) */
    function clipped() {
      var B = bd.getBoundingClientRect().bottom + 0.5;
      if ([].some.call(bd.querySelectorAll('.sg span, .se > b'), function (n) {
        var g = document.createRange(); g.selectNodeContents(n);
        return !n.closest('.gone') && g.getBoundingClientRect().width > n.getBoundingClientRect().width + 0.1;
      })) return true;
      if ([].some.call(bd.querySelectorAll('.chip > b, .wk b, .tdo > b'), function (n) { return n.scrollWidth > n.clientWidth + 1 && !n.closest('.gone') && n.clientWidth < 6 * parseFloat(getComputedStyle(n).fontSize); })) return true;
      if ([].some.call(bd.querySelectorAll('.sm > .nums'), function (n) { return n.getBoundingClientRect().bottom > B; })) return true;
      if ([].some.call(bd.querySelectorAll('.lgs'), function (b) { var n = b.querySelector('.lgn'); return !!n && !!n.textContent && !b.closest('.gone') && n.getBoundingClientRect().right > b.getBoundingClientRect().right + 0.5; })) return true;
      return [].some.call(bd.querySelectorAll('.tags.tl span'), function (s) {
        var g = document.createRange(); g.selectNodeContents(s);
        var q = g.getBoundingClientRect(), b = s.getBoundingClientRect(), R = g.getClientRects(), top = R.length ? Math.round(R[0].top) : 0;
        if (q.left < b.left - 0.5 || q.right > b.right + 0.5 || q.top < b.top - 0.5 || q.bottom > b.bottom + 0.5) return true;
        return !el.classList.contains('hs-s') && [].some.call(R, function (x) { return Math.round(x.top) !== top; });
      });
    }
    /* 끝난 모양(fit 이 본다) — 머리 줄 · IP 글 · 월간 이름 띠 · 칸 안 글이 넘치면 2, 보일 것이 있는데 위젯 전체에 목록 줄이 하나도 없으면 1.
       목록 하나만 비는 것(오늘 보기의 뒤 날짜 등) · 판이 따로 있는 보기(주간 띠 · 월간 칸 · 장비 단계 칸)의 목록 · IP 자리 칸(숫자 칸이 대신한다)은 일부러 덜어 낸 것이라 치지 않는다 */
    function done() {
      if (ipCut || nmCut || (!!hh && past()) || over() || clipped()) return 2;
      if (bd.querySelector('.mls .gone')) return 2; /* 식단 항목(일품)이나 식당이 빠졌다 */
      if (bd.querySelector('.mls.cut')) return 1; /* 메뉴가 잘렸다 */
      if (bd.querySelector('.ws, .mg, .stg')) return 0;
      var L = [].filter.call(bd.querySelectorAll('.lst:not(.sg)'), function (l) { return +l.dataset.tot > 0; });
      return L.length && !L.some(function (l) { return l.querySelector('.fx:not(.gone)'); }) ? 1 : 0;
    }
    /* 업무 요약 세로 — 숫자 칸 늘이기(.full, widgets.css)는 줄을 다 잰 뒤에. 늘인 칸으로 재면 다 들어가던 줄까지 덜어 냈다 · 붙여서 넘치면 뗀다 (2026-12-05 최종 검증) */
    var sm = bd.querySelector('.sm:not(.land)'); if (sm) sm.classList.remove('full');
    function full() { if (sm && !sm.querySelector('.fx.gone')) { sm.classList.add('full'); if (over()) sm.classList.remove('full'); } }
    /* 승인 프로그램 로고 줄(IP) — 줄 폭을 넘는 로고는 뒤에서부터 감추고 끝에 '+n'(올리면 감춘 이름). 반쯤 잘린 로고가 남던 것 (2026-12-04 고도화) */
    [].forEach.call(bd.querySelectorAll('.lgs'), function (b) {
      var L = b.querySelectorAll('.lg'), n = b.querySelector('.lgn'), k = L.length, R = b.getBoundingClientRect().right + 0.5;
      if (!n) return;
      /* 끝 = 빈 '+n' 자리 — 마지막 로고 상자만 보면 그 뒤 여백이 줄을 넘쳐 마지막 로고가 '…'로 덮였다(글자 아주 크게 · 좁게) */
      while (k > 0 && n.getBoundingClientRect().right > R) { L[--k].classList.add('gone'); n.textContent = '+' + (L.length - k); }
      if (k < L.length) n.title = [].slice.call(L, k).map(function (x) { return x.getAttribute('title'); }).join(', ');
    });
    /* 넘침 = 본문 밖으로 나감, 또는 남는 높이를 나눠 갖는 칸(자리 칸 · 월간 달력)이 제 높이보다 커서 아래 줄(바닥 줄 · 다가오는 일정)을 덮음 */
    var tight = bd.querySelectorAll('.lst.sg > .li, .mg');
    /* 칸의 마지막 줄이 칸 바닥을 넘었나(반 픽셀까지는 봐준다) */
    function spill(t) {
      var q = t.querySelectorAll(t.classList.contains('mg') ? '.mw:not(.gone) > *' : '.fx:not(.gone)'), k = q[q.length - 1];
      return !!k && k.getBoundingClientRect().bottom > t.getBoundingClientRect().bottom + 0.5;
    }
    /* 일정 목록 · 오늘 보기(세 칸 — .lst.ag)는 날짜 사이 여백 때문에 높이가 소수로 떨어진다 — 정수로 재는 아래 1px 봐줌으로는 '외 n건'이 본문 바닥 아래로 1.7px 내려갔다. 이 목록은 반 픽셀까지 잰다 (2026-12-09) */
    var ag = bd.querySelectorAll('.lst.ag');
    function low() { var y = bd.getBoundingClientRect().bottom + 0.5; return [].some.call(ag, function (l) { return l.getBoundingClientRect().bottom > y; }); }
    function over() {
      if (bd.scrollHeight > bd.clientHeight + 1 || bd.scrollWidth > bd.clientWidth + 1 || low()) return true;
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
    /* 끊김 · 잠금 자리는 한 줄씩 — 그대로는 자리가 다 안 들어갈 때만, 끊김 · 잠금 자리가 모두 한 칸에 다 들어가면(이름 · 몇 분째 · 메모가 안 잘리면) 한 칸씩(.cell)으로도 잰다.
       하나라도 잘리면 그 단 수에선 모두 한 줄씩. 다 들어가는 판까지 한 칸씩으로 줄이면 자리 아래가 비었다(넓게 × 높게 27 → 69px).
       어느 모양으로도 넘치면 자리가 가장 많이 보이는 모양(같으면 예전 — 기본 단 수 · 한 줄씩) (2026-12-06 사용자 '추천대로 적용' · 검토) */
    function lay(q, c) {
      sg.style.setProperty('--sc', q); sg.classList.remove('cell');
      if (!c) return true;
      sg.classList.add('cell');
      if ([].some.call(sg.querySelectorAll('.se.s-off > b, .se.s-off > i, .se.s-lock > b, .se.s-lock > i'), function (x) { return x.scrollWidth > x.clientWidth; })) { sg.classList.remove('cell'); return false; }
      return true;
    }
    function seen() { var b = sg.getBoundingClientRect().bottom + 0.5; return [].filter.call(sg.children, function (x) { return x.getBoundingClientRect().bottom <= b; }).length; }
    if (sg) {
      /* 두 번 맞춰도(꾸미기 화면이 끈 뒤 다시 놓는다) 처음과 같게 — 남은 단 수 · 칸 표시를 걷고 잰다 */
      sg.style.removeProperty('--sc'); sg.classList.remove('cell');
      var sc = +getComputedStyle(sg).getPropertyValue('--sc') || 2, C = [], best = null, q;
      for (q = 1; q <= sc; q++) C.push([q, false]);
      for (q = 2; q <= sc; q++) C.push([q, true]);
      lay(sc, false); best = { q: sc, c: false, n: seen() };
      for (var i = 0; i < C.length; i++) {
        if (!lay(C[i][0], C[i][1])) continue;
        if (!over()) { best = null; break; }
        var n = seen(); if (n > best.n) best = { q: C[i][0], c: C[i][1], n: n };
      }
      if (best) lay(best.q, best.c);
    }
    /* 이름이 보이는 월간(넓게 × 높게) — 이름 띠가 칸 아래로 잘리면 다가오는 일정 줄(먼저 빠지는 줄)을 뒤에서부터 덜어 칸을 키운다(전: 띠가 4 ~ 6px 잘렸다).
       칸은 잘린 글을 감춰(overflow) 넘침으로 안 잡힌다 — 그래서 넘침을 다 덜어 낸 뒤 따로 본다 (2026-12-05 최종 검증) */
    function names() {
      var g = bd.querySelector('.mg.nm'), up = [].slice.call(bd.querySelectorAll('.grp.up .fx:not(.gone)'));
      function cut() { return !!g && [].some.call(g.querySelectorAll('.mw:not(.gone) .mc > em'), function (e) { return e.getBoundingClientRect().bottom > e.parentNode.getBoundingClientRect().bottom + 0.5; }); }
      while (up.length && cut()) { up.pop().classList.add('gone'); sync(); }
      /* 덜 줄이 없는데도 잘리면 넘침으로 친다 — 6주 달 × 글자 크게(2026-12-10 부터 글자가 창을 안 키운다) · fit 이 글자를 줄여 다시 맞춘다 */
      nmCut = cut();
    }
    /* 일정 칩의 장소 — 제목이 먼저 자리를 갖고(widgets.css .chip i) 남는 자리에 든다. 서너 글자도 안 들어가면 뺀다 — 제목 옆에 '제…' 한 글자만 남았다(올리면 뜨는 글 · 누르면 뜨는 카드에는 그대로).
       줄을 다 덜어 낸 뒤에 잰다 — 목록 보기는 보이는 줄에 따라 칩 너비가 달라진다 (2026-12-09) */
    function locs() {
      var I = bd.querySelectorAll('.chip > i'), f = I.length ? parseFloat(getComputedStyle(I[0]).fontSize) : 0, k;
      for (k = 0; k < I.length; k++) I[k].hidden = false;
      for (k = 0; k < I.length; k++) if (I[k].scrollWidth > I[k].clientWidth && I[k].clientWidth < f * 3.5) I[k].hidden = true;
    }
    /* 식단 — 일품 · 한식을 다 남기는 것이 먼저다(2026-12-12 사용자 '항목은 남겨줘'): 넘치면 메뉴를 3 · 2 · 1줄까지만(올리면 전체 글),
       그래도 넘치면 덜 급한 항목(일품)을 빼고(식당마다 하나는 남긴다) 그만큼 메뉴 줄을 되돌린다. 글자를 더 줄일 수 있으면 fit 이 먼저 줄인다(done) */
    var ml = bd.querySelector('.mls');
    if (ml) {
      var clamp = function (n) { ml.classList.toggle('cut', n < 4); ml.style.setProperty('--mc', n); }, mc = 4;
      clamp(4);
      while (mc > 1 && over()) clamp(--mc);
      [].map.call(ml.querySelectorAll('.fx'), function (x, i) { return { x: x, i: i, p: +x.dataset.p }; }).sort(function (a, b) { return a.p - b.p || b.i - a.i; }).forEach(function (a) {
        if (over() && a.x.parentNode.querySelectorAll('.fx:not(.gone)').length > 1) a.x.classList.add('gone');
      });
      while (mc < 4) { clamp(mc + 1); if (over()) { clamp(mc); break; } mc++; }
    }
    if (!over()) { names(); full(); locs(); return done(); }
    /* 가로로 긴 모양(.land)은 왼쪽 · 오른쪽 칸이 따로 논다 — 넘치지 않는 칸의 줄은 건드리지 않는다(달력이 넘친다고 오른쪽 일정을 덜어 내지 않게) */
    function colOf(x) { var l = x.closest('.land'); if (!l) return null; while (x.parentNode !== l) x = x.parentNode; return x; }
    function colOver(c) {
      if (c.scrollHeight > c.clientHeight + 1 || c.scrollWidth > c.clientWidth + 1 || (c.querySelector('.lst.ag') && low())) return true;
      for (var i = 0; i < tight.length; i++) if (c.contains(tight[i]) && spill(tight[i])) return true;
      return false;
    }
    var L = [].map.call(bd.querySelectorAll('.fx'), function (x, i) { return { x: x, i: i, p: x.dataset.p == null ? 1 : +x.dataset.p, c: colOf(x) }; });
    L.sort(function (a, b) { return a.p - b.p || b.i - a.i; });
    for (var k = 0; k < L.length && over(); k++) {
      if (L[k].c && !colOver(L[k].c)) continue; L[k].x.classList.add('gone'); sync();
      /* 업무 요약 목록이 통째로 빠지려 하면 '외 n건'을 먼저 비우고 한 줄은 남긴다 — 줄 · 구분선이 같이 빠져 큰 글자 좁은 판 밑이 비었다(전체 수는 첫 칸에 있다, 2026-12-04 고도화) */
      var sl = L[k].x.closest('.sm .lst');
      if (sl && !sl.querySelector('.fx:not(.gone)')) { L[k].x.classList.remove('gone'); sync(); sl.lastChild.textContent = ''; if (over()) { L[k].x.classList.add('gone'); sync(); } }
    }
    /* 월간 가로의 오른쪽 목록 — 시간 칸은 보이는 줄 가운데 가장 긴 시간 글만큼이라(widgets.css '월간 가로'), 날짜와 시각이 다 있는 줄('12/5 10:00') 하나가 보이면 모든 줄의 제목 자리가 좁아진다.
       제목 자리가 4.3em(글자 크기 1 에서 60px) 아래면 뒤 줄부터 덜어 낸다(한 줄은 남긴다). 전엔 그 줄이 높이에 안 들어가 가려져 있었는데,
       크기 단계가 화면마다 몇 px 달라지며 한 줄 더 들어오는 화면이 생겼다(2560×1440 의 보통 × 낮게: 높이 206 → 211 · 2026-12-09 '칸') */
    var mor = bd.querySelector('.mo.land .mor');
    if (mor) {
      var thin = function () { var b = mor.querySelector('.ev:not(.gone) .chip b'); return !!b && b.getBoundingClientRect().width < 4.3 * parseFloat(getComputedStyle(mor).fontSize); };
      for (var m = 0; m < L.length && mor.querySelectorAll('.ev:not(.gone)').length > 1 && thin(); m++) if (mor.contains(L[m].x) && !L[m].x.classList.contains('gone')) { L[m].x.classList.add('gone'); sync(); }
    }
    names(); full(); locs();
    return done();
  }
  /* 끝 잡고 크기 바꾸기 — (x, y) 가 위젯 가장자리 띠(안으로 inn · 밖으로 out) 안이면 그쪽('n' · 's' + 'e' · 'w', 모서리는 둘 다 · 넉넉히), 아니면 ''. 좌표는 위젯이 놓인 판 기준.
     띠가 위젯 밖으로도 나가 있다 — 가장자리를 조금 벗어나 눌러도 잡힌다(2026-12-03 사용자 '모서리가 잘 안 잡힌다') */
  function edge(el, x, y, inn, out) {
    var l = el.offsetLeft, t = el.offsetTop, H = el.offsetHeight, dl = x - l, dr = l + el.offsetWidth - x, dt = y - t, db = t + H - y, c = inn * 2.4;
    /* 검색만 높이(한 줄)에서도 옮기려고 잡을 가운데가 남게 — 위 · 아래 띠는 높이의 1/4 까지 */
    var iv = Math.min(inn, H / 4), cv = Math.min(c, H * 0.4);
    if (Math.min(dl, dr, dt, db) < -(out || 0)) return '';
    var v = dt < iv ? 'n' : db < iv ? 's' : '', h = dl < inn ? 'w' : dr < inn ? 'e' : '';
    if (v && !h) h = dl < c ? 'w' : dr < c ? 'e' : '';
    else if (h && !v) v = dt < cv ? 'n' : db < cv ? 's' : '';
    return v + h;
  }
  /* 끈 크기(화면 px)를 가장 가까운 단계로 — 가로로 끌면 너비, 세로로 끌면 높이 */
  function snapSize(S, o, z, w, h, C) {
    function near(L, v, px) { var best = null, bd = Infinity; L.forEach(function (a) { var d = Math.abs(px(a[0]) - v); if (d < bd) { bd = d; best = a[0]; } }); return best; }
    return { size: /[ew]/.test(z) ? near(SIZES, w, function (k) { return wpx(S, k, C); }) : o.size, hs: /[ns]/.test(z) ? near(hsizes(o.type), h, function (k) { return hpx(S, k, C); }) : o.hs };
  }
  /* 끄는 동안의 네모 — 가장 작은 · 큰 크기에서 멈춘다. 더 바꿀 수 없는데 네모만 마우스를 따라가면 아직 되는 줄 안다
     (2026-12-07 사용자 '더이상 크기조절이 안되는 상황인데 크기조절창이 움직여서 … 왜 아무반응이 없지?'). g = 잡기 전 네 변 { l0, t0, r0, b0 } */
  function rzBox(S, o, z, g, dx, dy, C) {
    var b = { l: g.l0, t: g.t0, r: g.r0, b: g.b0 };
    function lim(v, L) { return Math.max(Math.min.apply(null, L), Math.min(Math.max.apply(null, L), v)); }
    function w(v) { return lim(v, SIZES.map(function (a) { return wpx(S, a[0], C); })); }
    function h(v) { return lim(v, hsizes(o.type).map(function (a) { return hpx(S, a[0], C); })); }
    if (/e/.test(z)) b.r = g.l0 + w(g.r0 - g.l0 + dx); else if (/w/.test(z)) b.l = g.r0 - w(g.r0 - g.l0 - dx);
    if (/s/.test(z)) b.b = g.t0 + h(g.b0 - g.t0 + dy); else if (/n/.test(z)) b.t = g.b0 - h(g.b0 - g.t0 - dy);
    return b;
  }
  /* 창 크기(너비 · 높이 · 칸)는 배율(k)만 따른다 — 글자 크기는 글자만 바꾼다 (2026-12-10 사용자 '창 크기는 위젯창 자체에서 마우스로 가능하니까 글자크기만 바꾸도록' → '배율로 바꿔').
     전엔 글자 크기도 높이(× 글자 크기) · '아주 크게'의 너비(× 글자 크기 ÷ 1.3)를 키웠다. 그때 놓아 둔 자리(S.cell 'k/글자 크기')를 읽을 때만 그 셈을 쓴다 — gf = 그때의 글자 몫(지금 판은 1).
     C = 그 위젯이 놓인 화면의 칸(아래 lat) — 주면 그 화면에 맞춘 크기, 없으면 어느 화면에도 안 맞춘 기준 크기(안내 한 장 · 예전 자리를 읽을 때) */
  function gf(S) { return S.gf || 1; }
  function hpx(S, hs, C) { return C ? C.nh(CH[hs]) : Math.round(HEIGHT[hs] * S.k * gf(S)); }
  var FSW = 1.3;
  function wk(S) { return S.k * Math.max(1, gf(S) / FSW); }
  function wpx(S, size, C) { return C ? C.nw(CW[size]) : Math.round(WIDTH[size] * wk(S)); }
  /* ── 칸 ── 크기 단계를 화면(모니터 칸)마다 딱 맞춘다 (2026-12-09 사용자 '딱 들어맞지 않고 어긋난다. 높이/너비 단계별 수치를 다시 정해야하나?' → '위젯크기단계 모니터마다 딱맞도록 바꿔').
     전엔 크기가 어느 화면에서나 같은 px(너비 266 · 403 · 540 · 높이 48 · 206 · 313 · 420)이라, 화면 길이가 그 걸음(137 · 107)의 배수가 아니면 자투리가 남았다 —
     위에서 쌓은 위젯과 아래 끝에 붙인 위젯이 그만큼 엇갈렸고(주 모니터 세로 84px), 끝자리와 옆 위젯에 붙는 자리가 한 칸 안에서 다퉈 위젯이 끝을 피해 갔다.
     이제 양쪽 여백 사이를 칸으로 똑같이 나눈다: 가로 한 칸 ≈ GX(137) · 세로 반 칸 ≈ GY / 2(53.5) — 전체 크기 · 글자 크기를 따라 커진다.
     칸 수 = 기준 길이로 들어가는 만큼(내림) — 그래서 한 칸은 기준보다 같거나 조금 길고(화면에 따라 0 ~ 몇 %), 크기 단계가 전보다 작아지지 않는다:
     위젯 안의 줄 수는 전 크기에 맞춰 둔 것이라, 높이가 몇 px 만 줄어도 줄 하나가 빠진다(가까운 쪽으로 반올림했더니 2560×1440 에서 IP 좁게 × 보통의 자리 줄이 빠졌다).
     다만 한 칸이 거의 다 들어가는 화면(기준 길이를 0.5% 만 줄이면 들어간다 — NEAR)은 그 칸까지 센다: 사용자 노트북 모니터(2560×1516)는 세로 27.89칸인데 27칸으로 내리니
     '높게' 셋 + '낮게' 하나(28칸)가 반 칸 모자라 안 들어갔다(크기도 3.3% 커졌다). 28칸이면 딱 차고, 크기는 예전 값에서 1 ~ 2px(420 → 418) 차이다 (2026-12-09 저녁).
     위젯은 칸 줄에서 시작해 칸 줄에서 끝난다(끝에서 사이 G 를 뺀다): 너비 2 · 3 · 4 칸(CW), 높이 1(검색만) · 2 · 3(중식) · 4 · 6 · 8 반 칸(CH).
     칸 줄은 정수 px 에 서므로 같은 단계라도 놓인 칸에 따라 1px 다를 수 있다 — w(x, 칸 수) · h(y, 칸 수) = 그 자리에서의 크기(칸 줄 위가 아니면 첫 칸 크기 nw · nh).
     U = { bx, by } 한 칸의 기준 길이(unit(S) — 없으면 전체 크기 1). 좌표는 그 화면(칸)의 왼쪽 위가 0 */
  var CW = { s: 2, m: 3, l: 4 }, CH = { xs: 1, t2: 2, t3: 3, s: 4, m: 6, l: 8 }, NEAR = 1.005;
  function unit(S) { return { bx: GX * wk(S), by: GY / 2 * S.k * gf(S) }; }
  /* ── 모니터 배율 ── Lively '확장'은 판 하나가 모니터 여러 대에 걸치는데 판의 배율은 하나(판이 가장 많이 걸친 모니터의 것)라, 윈도우 배율이 판과 다른 모니터에서는
     위젯만 다른 프로그램과 크기가 달랐다 — 사무실 노트북(175%)은 0.57배로 작게, 집 세로 모니터(100% · 판 150%)는 1.5배로 크게.
     그 모니터 칸의 k(monSolve — 그 모니터 배율 ÷ 판 배율)만큼 칸(= 위젯 크기)과 글자(layout 의 --z)를 키워 다른 프로그램과 같은 크기로 보이게 한다.
     화면 여백(M) · 위젯 사이(G)는 그대로 둔다(12/9 밤 세 모니터에서 '여백도 적당'으로 맞춘 값). 모니터 칸이 하나면(R 없음 · 따로 띄운 판) 1
     (2026-12-10 사용자 '모니터 해상도마다 크기 차이가 심한데 해상도 인식해서 적정크기로 자동조절하게는 안돼?' → '자동 크기 먼저') */
  function zk(g) { return g && g.k > 0 ? Math.max(0.5, Math.min(3, g.k)) : 1; }
  function zU(U, z) { return z === 1 || (U && U.raw) ? U : { bx: ((U && U.bx) || GX) * z, by: ((U && U.by) || GY / 2) * z, cw: U && U.cw, ch: U && U.ch }; }
  /* S.cell = 적어 둔 자리(x · y)가 어느 칸에 맞춘 것인가 — '배율_글자 몫'(예 '1_1'). 칸의 길이는 이 둘이 정한다.
     글자 몫은 이제 늘 1(글자 크기가 창을 안 바꾼다) — 그 전에 적힌 '1_1.14' 같은 값은 그때의 칸으로 읽는다(layout 의 So).
     비었으면 칸이 생기기 전에 놓은 판, 지금 값과 다르면 크기를 바꾼 판 — 둘 다 layout 이 한 번 옮긴다(recell).
     가르는 글자는 '_' — 처음 쓴 '/' 는 운영 DB desk_cfg_put 이 받지 않는 글자라(영문 · 숫자 · 일부 기호만) 12/9 저녁부터 저장이 모두 거절됐고,
     못 저장한 판은 새 판으로 다시 열지도 못했다(2026-12-10 사용자 '아직적용안된거같아'). 그때 이 PC 에 남은 '1/1' 도 같은 값으로 읽는다(cellOf) */
  var CELL_KEY = /^\d+(\.\d+)?[\/_]\d+(\.\d+)?$/;
  function cellKey(S) { return S.k + '_1'; }
  function cellOf(v) { return CELL_KEY.test(v) ? v.replace('/', '_') : ''; }
  function lat(DW, BOT, U) {
    var bx = (U && U.bx) || GX, by = (U && U.by) || GY / 2, sx = DW - 2 * M + G, sy = BOT - 2 * M + G;
    var nx = Math.max(1, Math.floor(sx / bx * NEAR)), ny = Math.max(1, Math.floor(sy / by * NEAR)), ux = sx > bx / 2 ? sx / nx : bx, uy = sy > by / 2 ? sy / ny : by;
    function X(j) { return M + Math.round(j * ux); }
    function Y(i) { return M + Math.round(i * uy); }
    function at(v, u, n, F) { var j = Math.round((v - M) / u); return j >= 0 && j <= n && F(j) === v ? j : -1; }
    function list(F, n, c) { var a = [], j; for (j = 0; j <= Math.max(0, n - c); j++) a.push(F(j)); return a; }
    return {
      nx: nx, ny: ny, ux: ux, uy: uy, X: X, Y: Y,
      /* 그 자리가 칸 줄이면 몇째 줄인가(아니면 -1) */
      jx: function (x) { return at(x, ux, nx, X); }, jy: function (y) { return at(y, uy, ny, Y); },
      nw: function (c) { return Math.round(c * ux) - G; }, nh: function (c) { return Math.round(c * uy) - G; },
      w: function (x, c) { var j = at(x, ux, nx, X); return (j >= 0 && j + c <= nx ? X(j + c) - x : Math.round(c * ux)) - G; },
      h: function (y, c) { var i = at(y, uy, ny, Y); return (i >= 0 && i + c <= ny ? Y(i + c) - y : Math.round(c * uy)) - G; },
      /* 칸 줄에서 1px 안이면 그 줄로(옆 위젯에 맞춘 자리가 반올림으로 1px 비낄 때) */
      sx: function (v) { var j = Math.round((v - M) / ux); return j >= 0 && j <= nx && Math.abs(X(j) - v) <= 1 ? X(j) : v; },
      sy: function (v) { var i = Math.round((v - M) / uy); return i >= 0 && i <= ny && Math.abs(Y(i) - v) <= 1 ? Y(i) : v; },
      /* px 크기 → 칸 수(크기 단계를 모르고 px 만 받았을 때) */
      cw: function (w) { return Math.max(1, Math.round((w + G) / ux)); }, ch: function (h) { return Math.max(1, Math.round((h + G) / uy)); },
      /* 그 칸 수의 위젯이 설 수 있는 줄들 */
      xs: function (c) { return list(X, nx, c); }, ys: function (c) { return list(Y, ny, c); }
    };
  }
  /* 위젯 o 를 놓을 때 settle 에 넘기는 것 — 한 칸의 기준 길이 + 그 위젯의 칸 수 */
  function cellU(S, o) { var u = unit(S); u.cw = CW[o.size]; u.ch = CH[o.hs]; return u; }
  /* 그 네모(판 좌표)가 놓인 화면의 칸 — 크기 조절 · 설정 창이 그 화면의 크기 단계를 물을 때 */
  function latAt(S, R, DW, BOT, r) { return latIn(S, multi(R) ? regAt(R, r.x + r.w / 2, r.y + r.h / 2) : { l: 0, t: 0, r: DW, b: BOT }); }
  /* 화면 g { l, t, r, b }(판 좌표)의 칸 — l · t = 그 화면의 왼쪽 위(칸 좌표를 판 좌표로 옮길 때) */
  function latIn(S, g) { var C = lat(g.r - g.l, g.b - g.t, zU(unit(S), zk(g))); C.l = g.l; C.t = g.t; return C; }
  /* 오른쪽(아래) 끝 r0(판 좌표)을 그 자리에 둔 채 그 크기 단계가 되려면 왼쪽(위)이 어디여야 하나 — 끝이 칸 줄이면 칸 줄로(1px 도 안 어긋나게), 아니면 첫 칸 크기만큼 */
  function backX(C, r0, size) { var j = C.jx(r0 + G - C.l), c = CW[size]; return j >= c ? C.l + C.X(j - c) : r0 - C.nw(c); }
  function backY(C, b0, hs) { var i = C.jy(b0 + G - C.t), c = CH[hs]; return i >= c ? C.t + C.Y(i - c) : b0 - C.nh(c); }
  function sizeName(o) {
    function lb(L, v) { return L.filter(function (x) { return x[0] === v; })[0][1]; }
    return '너비 ' + lb(SIZES, o.size) + ' · 높이 ' + lb(hsizes(o.type), o.hs);
  }

  /* ── 업무일정 ── */
  /* 일정 한 건 = 한 줄. 여러 날 일정은 보이는 첫날(지금 진행 중이면 오늘)에 한 번만, 시간 자리에 '~끝날' */
  function calItems(c) {
    if (c.cal) return c.cal;
    /* 팀원 일정(feed.team — who = 담당자 이름들) — 이름을 앞에 붙인다(2026-12-08 사용자 '업무일정은 다른 사람 것도 나오게'). '@센터'로 적은 것은 공통 일정이다 */
    var out = (c.feed.events || []).concat((Array.isArray(c.feed.team) ? c.feed.team : []).filter(function (e) { return Array.isArray(e.who) && e.who.length; })).map(function (e) {
      var sd = String(e.start).slice(0, 10), ed = String(e.end || e.start).slice(0, 10);
      if (ed < sd) ed = sd;
      var s = c.off(sd), en = c.off(ed), kind = kindOf(e.title);
      var d = s < 0 && en >= 0 ? 0 : s;
      /* 시각은 HH:MM 꼴일 때만 — 서버 값이 그대로 HTML 에 들어가는 자리다(아니면 종일로) (2026-12-04 고도화) */
      var t = e.allDay ? '' : String(e.start).slice(11, 16), label, sortT = '';
      if (!/^\d\d:\d\d$/.test(t)) t = '';
      if (en > s && (e.allDay || s < d)) label = '~' + (parseDay(ed).getMonth() + 1) + '/' + parseDay(ed).getDate();
      else if (!t) label = '종일';
      else { label = t.replace(/^0/, ''); sortT = t; }
      var endT = !e.allDay && String(e.end || '').length > 10 ? String(e.end).slice(11, 16) : '';
      if (!/^\d\d:\d\d$/.test(endT)) endT = '';
      /* 어제 밤에 시작해 오늘 새벽에 끝난 일정(여러 날 · 시각 있음)도 끝 시각이 지났으면 지남 (2026-12-04 고도화) */
      var past = en < 0 || (d === 0 && en === 0 && (sortT ? (endT ? endT <= c.nowHm : t < c.nowHm) : (!e.allDay && en > s && !!endT && endT <= c.nowHm)));
      var n = cleanTitle(e.title, kind), who = e.who || [], all = who.indexOf('센터') >= 0, w = '';
      if (who.length && !all) {
        w = who[0] + (who.length > 1 ? ' 외 ' + (who.length - 1) : '');
        /* 제목이 이름뿐이면('[연차] 박주봉') 구분이 제목이다 · 제목에 이름이 이미 있으면 안 붙인다 */
        if (n === who[0]) { var tag = /^\s*\[([^\]]+)\]/.exec(e.title || ''); if (tag) n = tag[1].trim(); else w = ''; }
        else if (who.every(function (x) { return n.indexOf(x) >= 0; })) w = '';
      }
      /* span = 시작 ~ 끝(같은 날 · 끝 시각이 있는 것만) · hm = 여러 날 일정의 시각(그날 일정 창) */
      var t1 = t.replace(/^0/, ''), t2 = endT.replace(/^0/, '');
      return { s: s, e: en, d: d, t: sortT, label: label, span: sortT && en === s && endT > t ? t1 + '~' + t2 : label, hm: t && en > s ? t1 + (endT ? '~' + t2 : '') : '',
        k: kind, ki: kind === 'trip' && /국외|해외/.test(e.title || '') ? 'tripx' : kind, n: n, w: w, loc: e.loc || '', c: !!e.common || all, tm: who.length > 0 && !all, past: past };
    }).sort(function (a, b) { return a.d - b.d || (a.t < b.t ? -1 : a.t > b.t ? 1 : 0); });
    var nx = false;
    out.forEach(function (x) { if (!nx && x.d === 0 && x.t && !x.past && !x.tm) { x.now = true; nx = true; } });
    c.cal = out;
    return out;
  }
  /* 이 위젯에 보일 일정 — 공통 · 팀원 일정은 위젯마다 끌 수 있다. 가리기를 켜면 팀원의 연차는 아예 뺀다 — '박주봉 개인 일정'으로 남아 있던 것
     (2026-12-08 사용자 '연차/개인일정 가리기해도 박주봉 개인일정이 나오네') */
  function calOn(o) { return function (e) { return (o.common || !e.c) && (o.team || !e.tm) && !(o.mask && e.tm && e.k === 'leave'); }; }
  /* 가리기 = 내 연차와 내 개인 일정(구분 없는 내 일정)은 시간만 남기고 제목 · 장소 · 종류 색을 감춘다. 공통 일정 · 팀원의 구분 없는 일정은 내 개인 일정이 아니다 */
  function calHid(o) { return function (e) { return o.mask && (e.k === 'leave' || (e.k === 'etc' && !e.c && !e.tm)); }; }
  /* 일정 칩 안의 종류 아이콘(ki — 국외출장은 비행기 · 가린 일정은 자물쇠. bare 면 뺀다) · 이름 · 제목 */
  function calName(e, m, bare) { return (bare ? '' : icon(m ? 'mask' : e.ki, KIC)) + (e.w ? '<u>' + esc(e.w) + '</u>' : '') + '<b>' + (m ? '개인 일정' : esc(e.n)) + '</b>'; }
  /* 날짜 칸 · 일정 줄을 누르면 뜨는 그날 일정(2026-12-03 사용자 '+1 을 눌러 볼 수가 없다 · 잘린 제목을 보고 싶다' → 월간, 이어서 '주간도') — 칸에서는 잘리는 제목을 끝까지, '+n' 으로 접힌 것까지 모두.
     누를 수 있는 것 = data-d(오늘에서 며칠 뒤)가 붙은 것: 월간 날짜 칸 · 주간 요일 칸(일정 있는 날만) · 모든 보기의 일정 줄. 띄우는 건 바탕화면 판(index.html)이 한다. tc = 시간 칸 너비(여러 날 일정은 '12/3~12/5') */
  function dayPop(S, feed, env, id, off) {
    var o = S.w[id];
    if (!o || o.type !== 'cal' || !feed || !feed.events) return null;
    var c = makeCtx(S, feed, env), hid = calHid(o), d = c.addD(off), wide = false;
    var L = calItems(c).filter(calOn(o)).filter(function (e) { return e.s <= off && off <= e.e; });
    if (!L.length) return null;
    var h = L.map(function (e) {
      var m = hid(e), label = e.span;
      if (e.e > e.s) label = c.md(e.s) + '~' + c.md(e.e) + (e.hm ? '<br>' + e.hm : '');
      if (label.indexOf('~') > 0) wide = true;
      /* 오늘 카드는 위젯 줄처럼 끝난 일정은 흐리게 · 다음 일정은 테두리 (2026-12-05 최종 검증) */
      return '<div class="ev' + (off === 0 ? (e.past ? ' past' : e.now ? ' now' : '') : '') + '"><span class="t">' + label + '</span><span class="chip ' + (m ? 'k-mask' : 'k-' + e.k) + '">' + calName(e, m) + (e.loc && !m ? '<i>' + esc(e.loc) + '</i>' : '') + '</span></div>';
    }).join('');
    return { title: (d.getMonth() + 1) + '월 ' + d.getDate() + '일 (' + WD[d.getDay()] + ')', html: h, tc: wide ? '5.95em' : '3.3em' };
  }
  function calBody(o, c) {
    if (c.feed.events === undefined) return WAIT;
    var b = boxOf(o), R = b.R, h = '', cap = b.cap, T0 = c.T0;
    var E = calItems(c).filter(calOn(o));
    var hid = calHid(o);
    function nm(e) { return (e.w ? esc(e.w) + ' ' : '') + (hid(e) ? '개인 일정' : esc(e.n)); }
    /* 시간 칸 — 좁게(너비) · 폭이 모자란 가로 모양은 시작 시각만, 그 밖은 '14:00~15:00' (2026-12-08 사용자 '시간이 표기된 일정은 시간도 나오게') */
    function tl(e) { return R > 1 && !(b.land && R < 3) ? e.span : e.label; }
    function kc(e) { return hid(e) ? 'k-mask' : 'k-' + e.k; }
    /* 좁게(너비) · 글자 크게부터는 종류 아이콘을 뺀다 — 제목 자리가 여섯 글자쯤뿐이라 아이콘이 한 글자 반을 더 가져간다(종류는 칩 색으로 남는다) */
    var bare = R === 1 && c.S.fs > 1.14;
    function on(e, x) { return e.s <= x && x <= e.e; }
    /* p = 덜어 낼 차례(작을수록 먼저) — 내일 · 다가오는 일정은 0. 끝난 일정은 0.5 — 오늘 남은 일정보다 먼저 빠진다(끝난 줄이 다음 일정을 '외 n건'에 묻던 것, 2026-12-04 고도화) */
    function row(e, label, p, dt) {
      /* 자리가 모자라면 팀원 일정이 내 일정보다 먼저 빠진다 */
      if (p == null && (e.past || e.tm)) p = e.past ? 0.5 : 0.8;
      /* ln = 날짜 + 여러 날 끝날('12/13 ~12/15') · rg = 시작 ~ 끝('14:00~15:00') — 시간 칸(3.3em · 5.2em)보다 길다. 그런 줄이 보이면 시간 칸을 넓힌다(widgets.css) (2026-12-05 최종 검증)
         dt = 날짜 칸 글(목록 · 오늘 · 주간 보기 — 맨 앞 칸) */
      return '<div class="ev fx' + (e.past ? ' past' : e.now ? ' now' : '') + '" data-d="' + e.d + '"' + (p != null ? ' data-p="' + p + '"' : '') + '>' + (dt ? '<span class="dt' + (e.d === 0 ? ' today' : '') + '" title="' + mdw(e.d) + '">' + dt + '</span>' : '') + '<span class="t' + (/^\d+\/\d+ ~/.test(label) ? ' ln' : /^\d+:\d+~/.test(label) ? ' rg' : '') + '">' + label + '</span><span class="chip ' + kc(e) + '" title="' + nm(e) + (e.loc && !hid(e) ? ' · ' + esc(e.loc) : '') + '">' + calName(e, hid(e), bare) + (R > 1 && e.loc && !hid(e) ? '<i>' + esc(e.loc) + '</i>' : '') + '</span></div>';
    }
    function dots(a) { return a.slice(0, 3).map(function (e) { return '<u class="' + kc(e) + '"></u>'; }).join(''); }
    /* 날짜마다 묶은 줄 — name(며칠 뒤) = 날짜 머리 글 · p(일정) = 덜어 낼 차례 · lab(일정) = 시간 칸 글
       col = 날짜를 머리 줄 대신 줄마다 맨 앞 칸에(목록 보기 — 그날 보이는 첫 줄의 것만 보인다, widgets.css .lst.ag) */
    function byDay(list, name, p, lab, col) {
      var last = null, g = '';
      list.forEach(function (e) {
        if (e.d !== last) { if (last != null) g += '</div>'; last = e.d; g += '<div class="grp">' + (col ? '' : '<div class="day' + (e.d === 0 ? ' today' : '') + '">' + name(e.d) + '</div>'); }
        g += row(e, lab ? lab(e) : tl(e), p ? p(e) : null, col ? name(e.d) : null);
      });
      return last != null ? g + '</div>' : '';
    }
    function mdw(n) { var d = c.addD(n); return (d.getMonth() + 1) + '월 ' + d.getDate() + '일 (' + WD[d.getDay()] + ')'; }
    /* 날짜 칸 글 — '오늘' · '내일' · '12/10 목' */
    function dnm(n) { return n === 0 ? '오늘' : n === 1 ? '내일' : c.md(n) + ' ' + WD[c.addD(n).getDay()]; }
    /* 주간 보기의 날짜 글 — '12/10 (수)' */
    function wdn(n) { return c.md(n) + ' (' + WD[c.addD(n).getDay()] + ')'; }
    /* 뒤 날짜 일정은 먼 날부터 덜어 낸다 */
    function far(e) { return 1 - e.d; }
    var L;
    if (o.view === 'list') {
      /* 높이를 정했으면 7일 뒤 일정도 이어서 — 자리가 모자라면 먼 날부터 빠진다.
         날짜는 왼쪽 칸에('오늘' · '내일' · '12/10 목') — 일정 한 건 = 한 줄. 전: 날짜마다 머리 줄이 따로 붙어 하루 한 건씩이면 4건이 8줄이었다 (2026-12-09 사용자가 고른 정보 위계 손질).
         좁게(너비)는 전처럼 날짜 머리 줄 — 세 칸으로 나누면 글자 크게에서 제목이 두 글자만 남았다 */
      L = E.filter(function (e) { return e.d >= 0; });
      var ag = R > 1;
      h = L.length ? lst(byDay(L.slice(0, cap), ag ? dnm : function (n) { return (n === 0 ? '오늘 · ' : n === 1 ? '내일 · ' : '') + mdw(n); },
        function (e) { return e.d <= 6 ? null : far(e); }, null, ag), Math.min(L.length, cap), L.length, ag ? 'ag' : '')
        : '<div class="none">다가오는 일정이 없어요</div>';
    } else if (o.view === 'today') {
      /* 가로로 긴 모양이면 날짜를 왼쪽에 세우고 일정은 오른쪽. 높이를 정했으면 내일 · 그 뒤 날짜 일정을 이어서(먼 날부터 빠진다) */
      L = E.filter(function (e) { return e.d === 0; });
      var nxd = E.filter(function (e) { return e.d >= 1; });
      /* 목록 보기처럼 날짜를 왼쪽 칸에(일정 한 건 = 한 줄) — 오늘 줄과 뒤 날짜 줄이 세 칸을 같이 쓴다(widgets.css .tdl.ag). 전: 뒤 날짜마다 머리 줄이 따로 붙었다 (2026-12-09 사용자 '네, 맞춰줘').
         폭이 모자란 좁게(너비) · 보통 × 낮게는 전처럼 날짜 머리 줄 */
      var tg = nxd.length > 0 && R > 1 && !(b.land && R < 3);
      var td = L.length ? lst(tg ? byDay(L.slice(0, cap), dnm, null, null, true) : L.slice(0, cap).map(function (e) { return row(e, tl(e)); }).join(''), Math.min(L.length, cap), L.length, tg ? 'ag' : '') : '<div class="none">오늘 일정이 없어요</div>';
      /* 뒤 날짜 줄도 목록으로 묶어 덜리면 '외 n건' — 다 빠지면 묶음째 감춘다(오늘 줄의 '외 n건'과 둘이 같이 보이지 않게) (2026-12-04 고도화) */
      if (nxd.length) td += lst(byDay(nxd.slice(0, cap), tg ? dnm : function (n) { return n === 1 ? '내일' : mdw(n); }, far, null, tg), Math.min(nxd.length, cap), nxd.length, tg ? 'grp ag' : 'grp');
      h = '<div class="td' + (b.land ? ' land' : '') + '"><div class="big"><b>' + T0.getDate() + '</b><span>' + (T0.getMonth() + 1) + '월 · ' + WD[T0.getDay()] + '요일</span></div><div class="tdl' + (tg ? ' ag' : '') + '">' + td + '</div></div>';
    } else if (o.view === 'week') {
      var dow = T0.getDay(), st = -dow;
      h = '<div class="ws">';
      for (var i = 0; i < 7; i++) {
        var wE = E.filter(function (e) { return on(e, st + i); }), hol = isHol(ymd(c.addD(st + i)));
        /* 일요일 · 공휴일은 빨강(sun) · 토요일은 파랑(sat), 지난 요일은 월간처럼 흐리게(old) (2026-12-04 고도화). 공휴일은 올리면 '공휴일' — 평일 빨간 날이 왜 빨간지 (2026-12-05 최종 검증) */
        h += '<div class="wd' + (i === dow ? ' on' : '') + (i === 0 || hol ? ' sun' : i === 6 ? ' sat' : '') + (st + i < 0 ? ' old' : '') + '"' + (wE.length ? ' data-d="' + (st + i) + '"' : '') + (hol ? ' title="공휴일"' : '') + '><span>' + WD[i] + '</span><b>' + c.addD(st + i).getDate() + '</b><i>' + dots(wE) + '</i></div>';
      }
      h += '</div>';
      /* 줄 = 날짜 (요일) · 시간(없으면 종일) · 일정 — 이번 주 · 다음 주 · 그 뒤가 한 목록에서 같은 꼴로 칸도 같이 쓰고, 묶음 머리('이번 주' · '다음 주')로 가른다.
         전: 이번 주 줄은 '수 14:00' · 다음 주 줄은 '12/15 9:00'(종일은 날짜만)이라 왼쪽 글이 줄마다 달랐고, 어디부터 다음 주인지는 구분선뿐이었다
         (2026-12-09 사용자 '왼쪽 표기가 그때그때 다르네 · 날짜 (요일) 시간or종일 로 바꿔줘' · '이번주 다음주 표기가 없어서 불편해').
         날짜는 그날 보이는 첫 줄에만(목록 보기와 같게 — widgets.css .lst.ag). 좁게(너비)는 날짜를 머리 줄로 — 세 칸이면 글자 크게에서 제목이 두세 글자만 남는다.
         다음 주부터의 줄은 먼 날부터 빠지고, 줄이 다 빠진 묶음은 머리째 감춘다(fit) */
      var WKN = ['이번 주', '다음 주', '이후'], wg = R > 1, sx = -1, dx = null, wh = '';
      L = E.filter(function (e) { return e.d >= 0; });
      L.slice(0, cap).forEach(function (e) {
        var s = e.d <= st + 6 ? 0 : e.d <= st + 13 ? 1 : 2;
        if (s !== sx) { wh += (dx != null ? '</div>' : '') + (sx >= 0 ? '</div>' : '') + '<div class="grp wks">' + (wg ? '<div class="day wkh">' + WKN[s] + '</div>' : ''); sx = s; dx = null; }
        if (e.d !== dx) { wh += (dx != null ? '</div>' : '') + '<div class="grp">' + (wg ? '' : '<div class="day' + (e.d === 0 ? ' today' : '') + '"><i>' + WKN[s] + '</i>' + wdn(e.d) + '</div>'); dx = e.d; }
        wh += row(e, tl(e), s ? far(e) : null, wg ? wdn(e.d) : null);
      });
      if (!L.length || L[0].d > st + 6) h += '<div class="none">이번 주 남은 일정이 없어요</div>';
      if (L.length) h += lst(wh + '</div></div>', Math.min(L.length, cap), L.length, wg ? 'ag' : '');
    } else {
      /* 월간 — 높이를 정하면 칸이 남는 높이를 나눠 갖고, 모자라면 지난 주부터(그다음 먼 주부터) 접어 이번 주가 남는다.
         일정 이름은 칸이 넉넉할 때(넓게 이상 · 높이를 정했으면 높게 이상), 아니면 점. 가로로 긴 모양이면 달력은 왼쪽 · 다가오는 일정은 오른쪽(이름은 오른쪽 목록에 있으니 칸에는 점) */
      var y = T0.getFullYear(), m = T0.getMonth(), first = new Date(y, m, 1), n = new Date(y, m + 1, 0).getDate(), lead = first.getDay(), base = Math.round((first - T0) / 864e5);
      var names = !b.land && R >= 3 && b.H >= 3, cells = [];
      for (var bl = 0; bl < lead; bl++) cells.push('<div></div>');
      for (var d = 1; d <= n; d++) {
        var off = base + d - 1, dayE = E.filter(function (e) { return on(e, off); });
        /* 일정이 있는 날은 누를 수 있다(data-d = 오늘에서 며칠 뒤) — 누르면 판이 dayPop 으로 그날 일정을 띄운다 */
        var dw = (lead + d - 1) % 7, hol = isHol(ymd(new Date(y, m, d))), cell = '<div class="mc' + (off === 0 ? ' on' : '') + (dw === 0 || hol ? ' sun' : dw === 6 ? ' sat' : '') + (off < 0 ? ' old' : '') + '"' + (dayE.length ? ' data-d="' + off + '"' : '') + (hol ? ' title="공휴일"' : '') + '><b>' + d + '</b>';
        /* '+n' 은 날짜 숫자 옆 — 이름 띠 아래 줄에 있어 칸 밖으로 밀려 안 보였다 (2026-12-05 최종 검증) */
        var hm0 = dayE.length && dayE[0].t && dayE[0].s === off ? dayE[0].label + ' ' : ''; /* 이름 앞 시작 시각 */
        if (names) cell += dayE.length ? (dayE.length > 1 ? '<s>+' + (dayE.length - 1) + '</s>' : '') + '<em class="' + kc(dayE[0]) + '" title="' + hm0 + nm(dayE[0]) + '">' + hm0 + nm(dayE[0]) + '</em>' : '';
        else cell += '<i>' + dots(dayE) + '</i>';
        cells.push(cell + '</div>');
      }
      var cw = Math.floor((lead + T0.getDate() - 1) / 7), weeks = Math.ceil(cells.length / 7);
      h = '<div class="mt">' + y + '년 ' + (m + 1) + '월</div><div class="mg' + (names ? ' nm' : '') + '">' + WD.map(function (w) { return '<div class="mh">' + w + '</div>'; }).join('');
      for (var wi = 0; wi < weeks; wi++) h += '<div class="mw' + (wi === cw ? '' : ' fx') + '"' + (wi === cw ? '' : ' data-p="' + (wi < cw ? wi + 1 : 20 - (wi - cw)) + '"') + '>' + cells.slice(wi * 7, wi * 7 + 7).join('') + '</div>';
      h += '</div>';
      /* 다가오는 일정 — 끝난 일정은 빼고, 오늘 일정은 날짜 없이 시각만(가로 모양 오른쪽 칸에서 제목이 한두 글자만 남던 것, 2026-12-04 고도화) */
      var up = R > 1 ? E.filter(function (e) { return e.d >= 0 && !e.past; }).slice(0, b.land ? cap : 5) : [];
      var upRows = up.map(function (e) { return row(e, e.d === 0 ? e.label : c.md(e.d) + (e.label !== '종일' ? ' ' + e.label : ''), 0); }).join('');
      if (b.land) h = '<div class="mo land"><div class="mol">' + h + '</div><div class="mor" style="--tc:5.2em">' + (upRows || '<div class="none">다가오는 일정이 없어요</div>') + '</div></div>';
      else if (up.length) h += '<div class="grp up"><div class="hr"></div><div style="--tc:5.2em">' + upRows + '</div></div>';
    }
    return { cnt: '', html: h };
  }

  /* ── 업무현황 ── 진행 중(내 담당 + 센터 공통), 마감 있는 것 먼저 */
  function workBody(o, c) {
    if (c.feed.works === undefined) return WAIT;
    var b = boxOf(o);
    var A = c.feed.works.filter(function (x) { return o.scope === 'all' || x.mine; }).map(function (x) {
      return { n: x.title, p: x.project || '', team: x.team && !x.mine, dd: /^\d{4}-\d{2}-\d{2}/.test(x.plan || '') ? c.off(x.plan) : null };
    }).sort(function (a, b) { return (a.dd == null) - (b.dd == null) || (a.dd || 0) - (b.dd || 0); });
    var h = '';
    function line(x) { return '<div class="wk one fx" title="' + esc(x.n) + '"><div><b>' + esc(x.n) + '</b></div>' + ddc(x.dd, true) + '</div>'; }
    if (o.view === 'sum') {
      /* 요약 — 숫자 셋 + 마감 가까운 업무. 가로로 긴 모양이면 숫자를 왼쪽에 세로로. 좁은 판은 타일 이름 '7일 안 마감'이 두 줄로 꺾여 '7일 안'으로 줄인다(줄바꿈 막기는 가로로 넘친다, 2026-12-04 고도화) */
      var late = A.filter(function (x) { return x.dd != null && x.dd < 0; }).length, soon = A.filter(function (x) { return x.dd != null && x.dd >= 0 && x.dd <= 7; }).length;
      var top = A.slice(0, b.cap);
      h = '<div class="sm' + (b.land ? ' land' : '') + '"><div class="nums"><div><b>' + A.length + '</b><span>진행 중</span></div><div><b>' + soon + '</b><span>' + (b.R === 1 ? '7일 안' : '7일 안 마감') + '</span></div><div class="' + (late ? 'bad' : '') + '"><b>' + late + '</b><span>기한 지남</span></div></div>'
        + (top.length ? '<div class="grp">' + (b.land ? '' : '<div class="hr"></div>') + lst(top.map(line).join(''), top.length, A.length) + '</div>' : '') + '</div>';
    } else {
      h = A.length ? lst(A.slice(0, b.cap).map(o.view === 'line' ? line : function (x) {
        return '<div class="wk wt fx" title="' + esc([x.n, x.p, x.team ? '센터 공통' : ''].filter(Boolean).join(' · ')) + '"><div><b>' + esc(x.n) + '</b><span>' + esc([x.p, x.team ? '센터 공통' : ''].filter(Boolean).join(' · ')) + '&nbsp;</span></div>' + ddc(x.dd, true) + '</div>';
      }).join(''), Math.min(A.length, b.cap), A.length) : '<div class="none">진행 중인 업무가 없어요</div>';
    }
    return { cnt: '', html: h };
  }

  /* ── 할 일 메모 ── 포털 '할 일'(quick_todos)의 내 것 — 보기 · 체크만(2026-12-09 사용자 '할일메모는 보기/체크만으로 만들어'). 글 쓰기 · 지우기 · 옮기기는 포털에서.
     차례는 포털과 같다(서버가 sort_order 로 준다) · 하위 할 일은 위 할 일 바로 아래에 들여서 · 오늘 끝낸 것은 줄을 긋고 맨 아래(자리가 모자라면 먼저 빠진다 · 다음 날이면 서버가 안 준다).
     동그라미(data-td = 그 할 일 · data-on = 끝냈나)를 누르면 판(index.html todoTap)이 체크를 바꾼다 — 줄 전체가 아니라 동그라미만(바탕화면을 누르다 잘못 체크하지 않게) */
  function todoBody(o, c) {
    var L = c.feed.todos;
    if (L === undefined) return WAIT;
    var b = boxOf(o), open = L.filter(function (t) { return !t.done; }), done = L.filter(function (t) { return t.done; }), ids = {}, kids = {}, A = [];
    open.forEach(function (t) { ids[t.id] = 1; });
    function sub(t) { return t.parent != null && ids[t.parent] === 1; }
    open.forEach(function (t) { if (sub(t)) (kids[t.parent] = kids[t.parent] || []).push(t); });
    open.forEach(function (t) { if (!sub(t)) { A.push([t, false]); (kids[t.id] || []).forEach(function (k) { A.push([k, true]); }); } });
    function line(x) {
      var t = x[0], on = !!t.done, dd = !on && /^\d{4}-\d{2}-\d{2}/.test(t.due || '') ? c.off(t.due) : null;
      return '<div class="tdo fx' + (x[1] ? ' sub' : '') + (on ? ' ok" data-p="0' : '') + '" title="' + esc(t.title) + '"><i class="ck" data-td="' + (+t.id || 0) + '" data-on="' + (on ? 1 : 0) + '">' + icon(on ? 'ck1' : 'ck0') + '</i><b>' + esc(t.title) + '</b>' + ddc(dd, true) + '</div>';
    }
    var h = A.length ? lst(A.slice(0, b.cap).map(line).join(''), Math.min(A.length, b.cap), A.length) : '<div class="none">남은 할 일이 없어요</div>';
    if (done.length) h += '<div class="grp"><div class="hr"></div>' + done.slice(0, b.cap).map(function (t) { return line([t, false]); }).join('') + '</div>';
    return { cnt: '', html: h };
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
  /* 공휴일인가('YYYY-MM-DD') — 장비 영업일 세기와 달력의 빨간 날이 같이 쓴다 (2026-12-04 고도화) */
  function isHol(d) { return HOL && HOL.years[d.slice(0, 4)] ? !!HOL.days[d] : !!FIXED_HOL[d.slice(5)]; }
  function isBizDay(n) {
    var w = new Date(n * DAY).getUTCDay();
    if (w === 0 || w === 6) return false;
    return !isHol(isoOf(n));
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
      /* 기간은 10년(3650일)까지만 — 영업일 세기(addBiz)는 하루씩 돌아 아주 큰 값이면 판이 멈춘다 (2026-12-04 고도화) */
      FLOW.forEach(function (k) { var r = find(st, function (x) { return x.stage === k; }); if (r) acts.push(act(k, dayOf(r.on), r.days != null ? Math.min(3650, Math.max(0, +r.days || 0)) : defDays(k))); });
      /* 단계 줄이 없으면 옛 단계 값(대표 관리번호) — 견적 · 데모 · 사양 = 도입 준비, 구매 절차 값은 그 단계 */
      if (!acts.length) {
        var rep = byCode[g.rep], leg = (rep && rep.stage) || '', at = dayOf(String((rep && rep.at) || '').slice(0, 10));
        if (['quote', 'demo', 'spec'].indexOf(leg) >= 0) acts.push(act('prep', at, null));
        else if (FLOW.indexOf(leg) >= 0 && leg !== 'prep' && leg !== 'edu') acts.push(act(leg, at, defDays(leg)));
      }
      var bid = find(acts, function (a) { return a.key === 'bid'; });
      if (bid) {
        var re = find(st, function (x) { return x.stage === 'rebid'; }), rs = re ? dayOf(re.on) : null;
        if (re && rs != null) bid.re = { start: rs, days: re.days != null ? Math.min(3650, Math.max(0, +re.days || 0)) : RE_DAYS };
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
      /* re = 재공고 중(마지막 단계가 구매공고이고 재공고 줄이 있다) — 줄 글에 '재공고'로 (2026-12-04 고도화) */
      return { name: g.name, mgr: g.mgr, mgr2: g.mgr2, phase: phase, end: end, dn: end != null ? end - today : null, re: !!(last && last.re) };
    });
    return c.eq;
  }
  function eqBody(o, c) {
    if (c.feed.eq === undefined) return WAIT;
    var b = boxOf(o), V = eqViews(c), live = V.filter(function (v) { return v.phase !== 'hold' && v.phase !== 'done'; }), h = '';
    function day(n) { var d = new Date(n * DAY); return (d.getUTCMonth() + 1) + '/' + d.getUTCDate(); }
    /* 줄 아래 글 — 단계(재공고 중이면 '재공고') + 끝날. 굵은 글은 장비 이름(다가오는 일정 · 내 담당 같은 모양, 2026-12-04 고도화) */
    function when(v) { return (v.re ? '재공고' : ST_LABEL[v.phase]) + (v.end != null ? ' 끝 · ' + day(v.end) + ' (' + WD[new Date(v.end * DAY).getUTCDay()] + ')' : ''); }
    /* 다가오는 일정 줄(단계 종료 예정) — '다가오는 일정' 보기 · 단계 요약의 남는 자리에 같이 쓴다 */
    function nextList(p) {
      var B = live.filter(function (v) { return v.end != null; }).sort(function (a, b) { return a.end - b.end; });
      return B.length ? lst(B.slice(0, b.cap).map(function (v) {
        return '<div class="wk fx"' + (p != null ? ' data-p="' + p + '"' : '') + ' title="' + esc(v.name) + ' · ' + when(v) + '"><div><b>' + esc(v.name) + '</b><span>' + when(v) + '</span></div>' + ddc(v.dn) + '</div>';
      }).join(''), Math.min(B.length, b.cap), B.length) : '';
    }
    if (o.view === 'stage') {
      /* 단계 칸 8개 — 막대는 걷었다(건수가 작아 이름 · 수면 충분 · 8줄이 높이를 다 차지해 다가오는 일정이 안 보였다, 2026-12-07 사용자 '3안으로').
         보통 · 넓게 너비 = 4 × 2 칸(수 위 · 이름 아래), 좁게 = 2 × 4 칸(ln — 이름 왼쪽 · 수 오른쪽 한 줄 · 2026-12-06 사용자 '시안대로 넣어').
         보통 높이부터는 다가오는 일정을 이어서(먼저 빠진다): 가로로 길면 오른쪽(칸은 왼쪽 절반이라 2 × 4), 아니면 아래. 낮게엔 잇지 않는다 — 칸이 납작해진다 */
      var N = {}, nx = b.H > 1 && live.length ? nextList(-1) : '', ln = b.R === 1 || (b.land && !!nx);
      FLOW.forEach(function (k) { N[k] = live.filter(function (v) { return v.phase === k; }).length; });
      h = '<div class="stg tl' + (ln ? ' ln' : '') + '">' + FLOW.map(function (k) {
        var n = '<b>' + N[k] + '</b>', s = '<span>' + ST_LABEL[k] + '</span>';
        return '<div class="sg' + (N[k] ? '' : ' zero') + '" title="' + ST_LABEL[k] + ' ' + N[k] + '">' + (ln ? s + n : n + s) + '</div>';
      }).join('') + '</div>';
      if (!live.length) h = '<div class="none">진행 중인 장비가 없어요</div>'; /* 낮고 넓은 판도 '0' 칸 8개 대신 빈 상태 글 — 같은 상태가 크기마다 달라 보였다 (2026-12-04 고도화) */
      var rest = [['hold', '보류'], ['done', '도입 완료']].map(function (x) { var n = V.filter(function (v) { return v.phase === x[0]; }).length; return n ? x[1] + ' ' + n : ''; }).filter(Boolean);
      if (rest.length) h += '<div class="more fx" data-p="0">' + rest.join(' · ') + '</div>';
      if (nx) h = b.land ? '<div class="eqw land"><div>' + h + '</div><div>' + nx + '</div></div>' : h + '<div class="grp"><div class="hr"></div>' + nx + '</div>';
    } else if (o.view === 'mine') {
      var me = c.feed.me || '';
      var A = live.filter(function (v) { return v.mgr === me || v.mgr2 === me; }).sort(function (a, b) {
        return (a.dn == null) - (b.dn == null) || (a.dn || 0) - (b.dn || 0) || FLOW.indexOf(b.phase) - FLOW.indexOf(a.phase) || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0);
      });
      h = A.length ? lst(A.slice(0, b.cap).map(function (v) {
        return '<div class="wk fx" title="' + esc(v.name) + ' · ' + when(v) + '"><div><b>' + esc(v.name) + '</b><span>' + when(v) + '</span></div>' + ddc(v.dn) + '</div>';
      }).join(''), Math.min(A.length, b.cap), A.length) : '<div class="none">내가 담당인 장비가 없어요</div>';
    } else {
      h = nextList(null) || '<div class="none">날짜가 잡힌 단계가 없어요</div>';
    }
    return { cnt: '', html: h };
  }

  /* ── 원내 규정 ── 위젯 안에서는 글자를 칠 수 없다 — 검색은 '누르면 포털 통합검색(규정 탭)이 열리는 단추'. 누르기를 꺼 두어도 주제 찾기는 판 안 카드로 된다(ruleView) */
  function ruleBody(o, c) {
    /* 검색만 — 판 전체가 검색 단추(제목 줄도 ↗ 도 없다 — render) */
    if (o.hs === 'xs') return { cnt: '', html: '<div class="rs"' + (c.env.edit ? '' : ' data-rk="1"') + '><span class="ms">' + icon('search') + '</span><span>원내 규정 검색</span></div>' };
    var b = boxOf(o), v = ruleView(c.S, o), h = '', R = c.feed.rules, edit = c.env.edit;
    /* 주제 단추 — 누르면 판이 위젯 옆 카드에 찾은 조문을 띄운다(rulePop). 전엔 포털 통합검색을 열었다(2026-12-03 사용자 '검색을 위젯에서 · 결과도 바로 위젯에서').
       주제는 설정 창에서 고친다(cfg.rtags) */
    var tags = c.S.rtags || RULE_TAGS;
    /* 주제만 보는 보기에서 높이를 정하면 주제 단추가 판을 나눠 채운다 — 가로 모양도 보통 높이 이상이고 주제가 4개까지면 2단(세로 기둥이던 것, 2026-12-04 고도화) */
    var tl = v === 'search', tn = Math.max(1, tags.length), cols = b.land ? (b.H >= 2 && tn <= 4 ? Math.min(tn, 2) : Math.min(tn, 4)) : b.H === 1 && tn > 6 ? 3 : Math.min(tn, 2);
    if (v !== 'recent') h += '<div class="tags' + (tl ? ' tl" style="--tn:' + cols : '') + '">' + (tags.length ? tags.map(function (t) { return '<span' + (edit ? '' : ' data-rq="' + esc(t) + '"') + '>' + esc(t) + '</span>'; }).join('') : '<span>주제 없음</span>') + '</div>';
    if (v !== 'search') {
      if (R === undefined) return WAIT;
      var y = c.T0.getFullYear(), L = R.list || [], cap = b.cap;
      var rows = L.slice(0, cap).map(function (x) {
        var d = parseDay(x.rev), when = (d.getFullYear() === y ? '' : String(d.getFullYear()).slice(2) + '.') + (d.getMonth() + 1) + '/' + d.getDate();
        return '<div class="wk one fx" title="' + esc(x.title) + '"><div><b>' + esc(x.title) + '</b></div><span class="dd cool">' + when + '</span></div>';
      }).join('');
      var list = L.length ? lst(rows, Math.min(L.length, cap), Math.max(L.length, Math.min(R.recent || 0, 99))) : '<div class="none">개정 기록이 없어요</div>';
      h += v === 'both' ? '<div class="grp"><div class="day">최근 개정</div>' + list + '</div>' : list;
    }
    /* '둘 다' 보기는 본문 무리 이름이 '최근 개정'이라 머리에는 안 쓴다 — 두 번 나오던 것 (2026-12-04 고도화) */
    return { cnt: v === 'recent' ? '최근 개정' : '', html: h };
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
    return '<div class="wk fx' + (sub ? '' : ' one') + '" title="' + esc(s.name || '이름 없음') + (sub ? ' · ' + esc(sub) : '') + '"><div><b><em>.' + (+s.n | 0) + '</em>' + esc(s.name || '이름 없음') + '</b>' + (sub ? '<span>' + esc(sub) + '</span>' : '') + '</div>' + (s.st === 'off' ? '<span class="dd cool">' + ago(s.seen, now) + '</span>' : '') + '</div>';
  }
  function ipBody(o, c) {
    var p = c.feed.ip;
    if (p === undefined) return WAIT;
    /* 서버의 fresh 는 받은 때 값이다 — 캐시로 그린 판(망이 끊겨 하루 지난 자료)이 '연결 6' 으로 남지 않게 여기서도 15분(서버 규칙과 같게)을 잰다 (2026-12-04 고도화) */
    var b = boxOf(o), ok = !!(p.fresh && p.at && c.now - new Date(p.at) < 15 * 6e4), edit = c.env.edit;
    /* '숫자만'(높이 xs) — 한 줄에 연결 · 끊김 · 잠금 숫자만. 숫자를 누르면 여느 높이처럼 그 자리들이 카드로 뜬다. 확인이 멈췄으면 모르는 연결 · 끊김 대신 '확인 멈춤'.
       상태마다 칸 하나 — 앞의 점은 자리 줄(.se)과 같은 뜻: 연결 초록 · 끊김 회색 · 잠금 빈 원 (2026-12-09 사용자 '각 앞에 색깔동그라미라도 놔줘 · 가장 낮은 창 ui가 너무 대충') */
    if (o.hs === 'xs') {
      var one = function (k, n) { return '<span class="s-' + k + '"' + (edit ? '' : ' data-ipk="' + k + '"') + '><u></u>' + IPK[k] + '<b>' + esc(n) + '</b></span>'; };
      return { cnt: '', html: '<div class="ipb"><span class="ms">' + icon('ip') + '</span>' + (ok ? one('on', p.on) + one('off', p.off) : '<em>확인 멈춤</em>') + one('lock', p.lock) + '</div>' };
    }
    function box(k, n, cls) { return '<div' + (cls ? ' class="' + cls + '"' : '') + (edit || (!ok && k !== 'lock') ? '' : ' data-ipk="' + k + '"') + '><b>' + esc(n) + '</b><span>' + IPK[k] + '</span></div>'; }
    /* 끊김은 알리는 색을 쓰지 않는다 — 컴퓨터를 끄고 퇴근한 자리일 뿐 고장이 아니다. 숫자 · 자리 줄 · 카드의 '몇 시간째' 모두 여느 글 색
       (2026-12-09 사용자 '비정상적인게 아니라서 강조해서 나타낼필요가 없어' — 전: 빨간 숫자 · 붉은 바탕 줄 · 빨간 굵은 글) */
    var nums = '<div class="nums">' + box('on', ok ? p.on : '–', ok ? 'ok' : '') + box('off', ok ? p.off : '–', '') + box('lock', p.lock, '') + '</div>';
    var seats = p.seats || [], off = seats.filter(function (s) { return s.st === 'off'; }), h = '';
    if (seats.length) {
      /* 높이를 정했으면 자리를 하나하나(끊김 → 잠금 → 연결 차례 · 점 색 = 상태) — 자리가 모자라면 연결된 자리부터 빠지고 '외 n곳'.
         확인이 멈췄으면 연결 · 끊김을 모르니 마지막으로 안 자리 이름만 흐리게(use — 회색 점 · 몇 분째 없음), 잠금은 그대로 — 판 가운데가 텅 비던 것 (2026-12-04 고도화) */
      var ORD = { off: 0, lock: 1, use: 1.5, on: 2 }, A = seats.map(function (s) { return !ok && s.st !== 'lock' ? { n: s.n, name: s.name, st: 'use' } : s; })
        .sort(function (x, y) { return (ORD[x.st] == null ? 2 : ORD[x.st]) - (ORD[y.st] == null ? 2 : ORD[y.st]) || x.n - y.n; });
      h = lst(A.map(function (s) {
        return '<div class="se fx s-' + esc(s.st) + '" data-p="' + (s.st === 'off' ? 1 : s.st === 'lock' ? 0 : -1) + '" title="' + esc(s.name || '이름 없음') + (s.st === 'off' ? ' · ' + ago(s.seen, c.now) : s.st === 'lock' && s.memo ? ' · ' + esc(s.memo) : '') + '"><u></u><em>.' + (+s.n | 0) + '</em><b>' + esc(s.name || '이름 없음') + '</b>' + (s.st === 'off' ? '<i>' + ago(s.seen, c.now) + '</i>' : s.st === 'lock' && s.memo ? '<i>' + esc(s.memo) + '</i>' : '') + '</div>';
      }).join(''), A.length, A.length, 'sg', null, '곳');
    }
    /* 바닥 줄 — 다음 재승인 · 마지막 확인(높이를 정하면 판 바닥에 붙는다). 덜어 낼 땐 마지막 확인(잘 돌고 있을 때) → 자리(연결 → 잠금 → 끊김) → 다음 재승인 순. 확인이 멈췄으면 마지막 확인이 가장 늦게 빠진다 */
    var R = renewal(c.T0), dd = Math.round((R - c.T0) / 864e5);
    var ft = '<div class="wk one fx" data-p="3" title="다음 재승인 ' + (R.getMonth() + 1) + '월 ' + R.getDate() + '일"><div><b><em>다음 재승인</em>' + (R.getMonth() + 1) + '월 ' + R.getDate() + '일</b></div><span class="dd ' + (dd <= 0 ? 'hot' : dd <= 7 ? 'warm' : 'good') + '">' + (dd === 0 ? 'D-day' : 'D-' + dd) + '</span></div>';
    var at = p.at ? new Date(p.at) : null, when = !at ? '없음' : (at < c.T0 ? (at.getMonth() + 1) + '/' + at.getDate() + ' ' : '') + pad(at.getHours()) + ':' + pad(at.getMinutes());
    ft += '<div class="wk one fx" data-p="' + (ok ? -2 : 4) + '" title="마지막 확인 ' + when + '"><div><b><em>마지막 확인</em>' + when + '</b></div>' + (ok ? '' : '<span class="dd hot">멈춤</span>') + '</div>';
    /* 승인 프로그램 — 로고 한 줄(이름은 올리면). 다음 재승인 위에 둔다(재승인 받을 것들). 덜어 낼 땐 자리 · 마지막 확인 다음, 재승인보다 먼저 */
    /* 줄 폭을 넘는 로고는 fit 이 뒤에서부터 감추고 끝(.lgn)에 '+n' (2026-12-04 고도화) */
    if (p.apps && p.apps.length) ft = '<div class="wk one fx" data-p="2" title="승인 프로그램 · ' + esc(p.apps.join(', ')) + '"><div><b class="lgs"><em>승인 프로그램</em>' + p.apps.map(logo).join('') + '<i class="lgn"></i></b></div></div>' + ft;
    ft = '<div class="ft">' + ft + '</div>';
    /* 가로로 긴 모양 — 숫자 셋을 왼쪽에 세로로(판 높이를 나눠 갖는다), 자리 · 재승인 · 확인은 오른쪽 */
    return { cnt: ok ? '' : '확인 멈춤', al: true, html: b.land ? '<div class="ipw land">' + nums + '<div class="ipr">' + h + ft + '</div></div>' : nums + h + ft };
  }
  /* 칸을 누르면 뜨는 카드(판의 #pop) — 그 칸의 자리들: 끝자리 · 이름, 끊김은 몇 분째, 잠금은 까닭(이름 칸 = 잠근 까닭 + 메모).
     10곳보다 많으면 쪽으로 나눈다(굴림이 안 된다) — 쪽을 다 그려 한 칸(.ipl)에 겹쳐 두고 하나만 보인다: 카드 높이 = 가장 긴 쪽이라
     넘겨도 넘김 단추가 손 밑에서 안 움직인다. 넘김은 판이 ipTurn 으로 (2026-12-04 고도화 — 자리가 많으면 카드가 화면 밖으로 넘쳤다) */
  var IPER = 10;
  function ipPop(feed, k, env) {
    var p = feed && feed.ip;
    if (!p || !IPK[k] || (k !== 'lock' && !p.fresh)) return null;
    var now = env.now || new Date(), L = (p.seats || []).filter(function (s) { return s.st === k; });
    var rows = L.map(function (s) { return seat(s, now, k === 'lock' ? s.memo : ''); }), n = Math.ceil(L.length / IPER), h = '';
    if (n > 1) {
      for (var i = 0; i < n; i++) h += '<div' + (i ? '' : ' class="on"') + '>' + rows.slice(i * IPER, i * IPER + IPER).join('') + '</div>';
      h = '<div class="ipl">' + h + '</div><div class="pf"><div class="pg"><span class="ms off" data-ip="prev">chevron_left</span><i>1 / ' + n + '</i><span class="ms" data-ip="next">chevron_right</span></div></div>';
    } else h = rows.join('') || '<div class="none">' + { on: '연결된', off: '끊긴', lock: '잠긴' }[k] + ' 자리가 없어요</div>';
    return { title: IPK[k] + ' ' + L.length + '곳', html: h, tc: '3.4em' };
  }
  /* IP 카드 쪽 넘김 — root = 카드, d = 1 다음 · -1 앞. 넘겼으면 true */
  function ipTurn(root, d) {
    var P = root.querySelectorAll('.ipl > div'), n = P.length, i = 0, g = root.querySelector('.pg');
    for (var j = 0; j < n; j++) if (P[j].classList.contains('on')) i = j;
    var t = Math.max(0, Math.min(n - 1, i + d));
    if (!n || !g || t === i) return false;
    P[i].classList.remove('on'); P[t].classList.add('on');
    g.querySelector('i').textContent = (t + 1) + ' / ' + n;
    g.querySelector('[data-ip="prev"]').classList.toggle('off', t === 0);
    g.querySelector('[data-ip="next"]').classList.toggle('off', t === n - 1);
    return true;
  }
  /* ── 식단 ── 교내 식당의 오늘 메뉴(2026-12-11 사용자 '홈화면카드와 위젯 모두 · 1학, 2학 모두 데이터를 불러오되 보고싶은 것만 볼수있게해줘').
     서버 함수 meal(학교 홈페이지 식단표를 읽어 준다 — 공개 키를 실어 부른다)에서 한 시간마다 받아 이 PC 에 담아 둔다. 판이 그릴 때마다 mealFeed 를 부르고, 새로 받으면 again 이 다시 그린다 */
  var MEAL = 'https://rmvutlhdcfkqubzrckqf.supabase.co/functions/v1/meal', MEAL_KEY = 'angels.desk.meal', mealV, mealAt = 0, mealTry = 0;
  function mealFeed(again, key) {
    if (mealV === undefined) try { var m = JSON.parse(localStorage.getItem(MEAL_KEY) || 'null'); if (m && Array.isArray(m.places)) { mealV = m.places; mealAt = m.at; } } catch (e) {}
    if (Date.now() - mealAt > 36e5 && Date.now() - mealTry > 5e4) {
      mealTry = Date.now();
      var ac = window.AbortController ? new AbortController() : null, t = ac && setTimeout(function () { ac.abort(); }, 4e4);
      fetch(MEAL, { headers: key ? { apikey: key, Authorization: 'Bearer ' + key } : {}, signal: ac ? ac.signal : undefined }).then(function (r) { return r.json(); }).then(function (j) {
        if (!Array.isArray(j.places)) throw j;
        mealV = j.places; mealAt = Date.now();
        try { localStorage.setItem(MEAL_KEY, JSON.stringify({ at: mealAt, places: mealV })); } catch (e) {}
      }).catch(function () { if (!mealV) mealV = null; }).then(function () { clearTimeout(t); again(); });
    }
    return mealV;
  }
  /* 오늘 중식만(2026-12-11 사용자 '어차피 중식만 중요하니 … 모든데이터중에 중식만 표시하거나해'). 메뉴는 이어 적는다(줄이 넘치면 일품부터 빠진다) */
  function mealBody(o, c) {
    var L = c.feed.meal, d = ymd(c.T0);
    if (L === undefined) return WAIT;
    if (!L) return { cnt: '', html: '<div class="none">식단을 불러오지 못했어요</div>' };
    function line(name, items, p) {
      var t = esc((items || []).join('\u00a0· '));
      return '<div class="mll fx" data-p="' + p + '"' + (t ? ' title="' + t + '"' : '') + '><i>' + name + '</i><span>' + (t || '-') + '</span></div>';
    }
    /* 날짜는 제목 줄 오른쪽에(제목 줄이 없거나 좁아 빠지면 본문 맨 위 .mdt) · 없는 날(주말의 일품)도 항목은 남기고 '-' · 식당은 늘 위아래로
       (2026-12-12 사용자 '날짜가 안나오네 · 일품 한식 항목은 표시하고 안나오면 - · 1학 2학 좌우배치 말고 상하배치해') */
    var wd = ' (' + WD[c.T0.getDay()] + ')', day = (c.T0.getMonth() + 1) + '월 ' + c.T0.getDate() + '일' + wd;
    var G2 = L.filter(function (p) { return o.pl === 'all' || String(p.id) === o.pl; }).map(function (p) {
      var x = find(p.days || [], function (e) { return e.date === d; }) || {};
      return '<div class="grp"><div class="day" data-s="' + esc(p.id) + '학"><span>' + esc(p.name) + '</span></div>' + line('일품', x.special, 1) + line('한식', x.lunch, 2) + '</div>';
    });
    return { cnt: day, cs: c.md(0) + wd, html: '<div class="mls"><div class="mdt">' + day + '</div>' + G2.join('') + '</div>' };
  }
  var BODY = { cal: calBody, work: workBody, todo: todoBody, eq: eqBody, rule: ruleBody, meal: mealBody, ip: ipBody };

  /* ── 원내 규정 카드(판의 #pop) ── 포털 '원내 규정'처럼: 찾은 곳 목록(규정마다 묶어 조 제목 · 찾은 말 둘레 글) → 누르면 그 규정 전문이 그 조문 자리에서 열린다(찾은 말 칠하기 · 다음 곳 · 목차 · 굴리기).
     (2026-12-08 사용자 '포털에서 검색하는것처럼 검색어 하이라이트되고 검색어가 포함된 전문이 나오고 스크롤도 되고 … 지금은 기능이 너무 최소화돼있는거같다' — 전에는 한 줄 목록 · 조문 하나만 쪽으로 넘겨 봤다)
     Lively 는 휠을 안 넘긴다(설치된 2.7.1 에도 없다) → 굴리기는 판이 한다(index.html '규정 카드 굴리기').
     상태 st 는 판이 들고 있다 — mode: key 규정 찾기(돋보기) · wait · err · list 찾은 곳(주제 단추) · docWait · docErr · doc 전문 · toc 목차
     { q 주제, list 찾은 곳[{doc, title, ord, kind, heading, ab, sn}], d 전문{doc, title, ab, list[{ord, kind, heading, body}]}, at 가리킨 조문(ord), hq 전문에서 칠할 말, from 전문의 ← 가 돌아갈 곳 }
     규정 찾기: { keys(친 글 · 누른 초성), idx(규정 이름 전부 · 받는 중 null · 못 받음 false), hits(이름이 맞는 규정), all(다 보기), ft(조문에서 찾은 것 {q, list — 받는 중 null · 못 받음 false}),
     live = 이 카드에서 글쇠가 왔다 → 커서를 그린다 · pk = 판이 직접 한글을 짓는 중 → 한/A 표시 } */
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
  /* 조문 글에서 조 제목을 뗀 나머지 — 조문 글은 '제1조(목적) ① …' 처럼 제목과 첫 구절이 한 줄이라, 첫 줄이 제목으로 시작하면 그 앞머리만 뗀다(공백은 빼고 견준다) */
  function ruleRest(body, head) {
    var L = String(body || '').replace(/\r/g, '').replace(/\n{3,}/g, '\n\n').trim().split('\n'), h0 = String(head || '').replace(/\s+/g, ''), l0 = L[0], i = 0, n = 0;
    if (!h0) return L.join('\n');
    for (; i < l0.length && n < h0.length; i++) if (!/\s/.test(l0.charAt(i))) { if (l0.charAt(i) !== h0.charAt(n)) break; n++; }
    if (n === h0.length) L[0] = l0.slice(i).trim();
    return L.join('\n').trim();
  }
  /* 찾은 말 칠하기 — 낱말마다(포털 규정 찾기와 같게: AND · OR · 빼는 말 · filetype 은 빼고, 긴 것부터). 초성만 친 것은 칠할 말이 아니다 */
  function ruleRe(q) {
    var w = [];
    String(q || '').toLowerCase().replace(/"/g, ' ').split(/[\s|]+/).forEach(function (x) { if (x && x.charAt(0) !== '-' && !/^(and|or|[ㄱ-ㅎ]+)$/.test(x) && !/^(filetype|ext):/.test(x) && w.indexOf(x) < 0) w.push(x); });
    w.sort(function (a, b) { return b.length - a.length; });
    return w.length ? new RegExp('(' + w.map(function (x) { return x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('|') + ')', 'gi') : null;
  }
  function mark(s, re) { return re ? String(s == null ? '' : s).split(re).map(function (p, i) { return i % 2 ? '<mark>' + esc(p) + '</mark>' : esc(p); }).join('') : esc(s); }
  var RKIND = { addenda: '부칙', attach: '첨부', appendix: '별표', pdf: '원본 PDF', head: '머리', body: '본문' };
  /* 찾은 곳 목록 — 규정마다 묶는다(이름 · 몇 곳), 그 아래 조 제목과 찾은 말 둘레 글(sn) 세 곳까지(exp 에 든 규정은 다). 줄의 data-i 는 L 의 차례 */
  function ruleHits(L, re, exp) {
    var by = {}, G = [];
    L.forEach(function (r, i) { if (!by[r.doc]) G.push(by[r.doc] = { r: r, n: [] }); by[r.doc].n.push(i); });
    return G.map(function (g) {
      var show = exp && exp[g.r.doc] ? g.n : g.n.slice(0, 3), more = g.n.length - show.length;
      return '<div class="rg"><div class="rr rt" data-rp="a" data-i="' + g.n[0] + '"><b>' + mark(g.r.title, re) + '</b>' + (g.r.ab ? '<span class="dd cool">폐지</span>' : '') + '<i>' + g.n.length + '곳</i></div>' + show.map(function (i) {
        var r = L[i], h = String(r.heading || '').replace(/\s+/g, ' ').trim(), s = String(r.sn || '').replace(/\s+/g, ' ').trim();
        /* 첨부 표의 칸 구분은 ' · ' 로 · 글 조각이 조 제목으로 시작하면 제목은 위 줄에 있으니 뺀다 */
        if (r.kind === 'attach') s = s.replace(/\s*\|(?:\s*\|)*\s*/g, ' · ').replace(/^(?:\s*·\s*)+|(?:\s*·\s*)+$/g, '').trim();
        if (h && s.indexOf(h) === 0) s = s.slice(h.length).trim();
        if (r.kind !== 'article') h = [RKIND[r.kind], h].filter(Boolean).join(' · ');
        return h || s ? '<div class="rr rx" data-rp="a" data-i="' + i + '">' + (h ? '<b>' + mark(h, re) + '</b>' : '') + (s ? '<p>' + mark(s, re) + '</p>' : '') + '</div>' : '';
      }).join('') + (more ? '<div class="rr rx rm" data-rp="more" data-d="' + esc(g.r.doc) + '">' + more + '곳 더</div>' : '') + '</div>';
    }).join('');
  }
  /* 전문의 조문들 · 그 밖(첨부 — 원본 PDF 별표 글은 첨부 한글 파일에 없는 별표가 있을 때만. 포털 RulesReader 와 같게) */
  function ruleParts(d, at) {
    var P = { head: [], main: [], addenda: [], rest: [] }, A = d.list.filter(function (b) { return b.kind === 'attach'; });
    function norm(s) { return String(s || '').replace(/[\s[\]【】]/g, ''); }
    var names = norm(A.map(function (b) { return b.heading; }).join(' '));
    d.list.forEach(function (b) {
      if (b.kind === 'appendix' && A.length && b.ord !== at && !(String(b.body || '').match(/[[【]\s*(?:별표|별지|서식|붙임|별첨)\s*[0-9제호의\-\s]{0,10}[\]】]/g) || []).some(function (m) { return names.indexOf(norm(m)) < 0; })) return;
      (b.kind === 'head' ? P.head : b.kind === 'addenda' ? P.addenda : RKIND[b.kind] && b.kind !== 'body' ? P.rest : P.main).push(b);
    });
    return P;
  }
  /* 규정 전문 — 조문은 다 펴고, 개정 이력 · 부칙 · 첨부는 접는다(찾은 말이 든 것과 가리킨 조문 at 은 편다). 항 · 호 · 목은 번호를 따로 세워 둘째 줄을 번호 뒤에 맞춘다 */
  var ANNOT = /(<(?:\d{4}\.|개정|신설|삭제|전문개정|본조신설|제목개정|조번호개정|종전)[^<>]{0,90}>|\[(?:전문개정|본조신설|제목개정|조번호개정|종전)[^\]]{0,60}\])/g;
  function ruleDoc(d, re, at) {
    var P = ruleParts(d, at);
    function rich(t) { return String(t).split(ANNOT).map(function (p, i) { return i % 2 ? '<small>' + mark(p, re) + '</small>' : mark(p, re); }).join(''); }
    function lines(text) {
      var ls = String(text).split('\n'), out = '', i, l, m, T, n;
      for (i = 0; i < ls.length; i++) {
        l = ls[i];
        if (l.indexOf('|') >= 0) {
          for (T = []; i < ls.length && ls[i].indexOf('|') >= 0; i++) T.push(ls[i].split('|'));
          i--; n = Math.max.apply(null, T.map(function (r) { return r.length; }));
          out += '<table>' + T.map(function (r) { while (r.length < n) r.push(''); return '<tr>' + r.map(function (c) { return '<td>' + c.trim().split(' / ').map(rich).join('<br>') + '</td>'; }).join('') + '</tr>'; }).join('') + '</table>';
          continue;
        }
        if (/^제\s*\d+\s*(장|절|관)(\s|$)/.test(l)) { out += '<h4>' + mark(l, re) + '</h4>'; continue; }
        m = /^([①-⑳]|\d+\.(?=\s)|[가-하]\.(?=\s)|[-·※])\s*(.*)$/.exec(l);
        out += m ? '<p class="' + (/^[①-⑳]/.test(l) ? 'na' : /^\d/.test(l) ? 'nb' : /^[가-하]/.test(l) ? 'nc' : 'nd') + '"><i>' + esc(m[1]) + '</i><span>' + rich(m[2]) + '</span></p>' : '<p>' + rich(l) + '</p>';
      }
      return out;
    }
    function sec(b, h) { return '<div class="ra" data-ord="' + esc(b.ord) + '">' + (h ? '<div class="rhd"><h3>' + mark(h, re) + '</h3>' + (b.kind === 'article' ? '<span class="ms cp" data-rp="copy" title="근거 복사">content_copy</span>' : '') + '</div>' : '') + lines(ruleRest(b.body, b.heading)) + '</div>'; }
    function open(L) { return L.some(function (b) { return b.ord === at || (re && (b.heading + ' ' + b.body).search(re) >= 0); }); }
    function fold(name, L, html, n) { return '<div class="rf' + (open(L) ? ' on' : '') + '"><div class="rr" data-rp="fold"><span class="ms">chevron_right</span><b>' + mark(name, re) + '</b>' + (n > 1 ? '<i>' + n + '</i>' : '') + '</div><div class="rfb">' + html + '</div></div>'; }
    return P.head.map(function (b) {
      var t = String(b.body || '').split('\n').join(' '), n = (t.match(/\[[^\]]*개정[^\]]*\]/g) || []).length, h = '<div class="ra" data-ord="' + esc(b.ord) + '"><p><small>' + mark(t, re) + '</small></p></div>';
      return n < 2 ? h : fold('개정 이력', [b], h, n);
    }).join('') + P.main.map(function (b) { return sec(b, b.heading); }).join('')
      + (P.addenda.length ? fold('부칙', P.addenda, P.addenda.map(function (b) { return sec(b, b.heading); }).join(''), P.addenda.length) : '')
      + P.rest.map(function (b) { return fold(b.heading || RKIND[b.kind], [b], sec(b), 0); }).join('');
  }
  function rulePop(st, opt) {
    function go(href) { return opt.link ? '<a class="pgo" href="' + opt.portal + href + '" target="_blank" rel="noopener">포털<span class="ms">open_in_new</span></a>' : ''; }
    function none(t) { return '<div class="none">' + t + '</div>'; }
    /* 굴리는 칸(.rs) + 막대(.rsb — 판이 크기 · 자리를 맞춘다) */
    function card(title, h, foot) { return { title: title, html: '<div class="rsw"><div class="rs">' + h + '</div><div class="rsb"><i></i></div></div><div class="pf kf">' + (foot || '') + '</div>', tc: '3.4em' }; }
    function cnt(n) { return n >= 200 ? '200곳 이상' : n + '곳'; }
    function back(to) { return '<span class="ms pop-b" data-rp="' + to + '">arrow_back</span>'; }
    var L = st.list || [], find = '#/resources?tab=rules&in=rule&find=';
    if (st.mode === 'key') {
      /* opt.han = 판이 영문 글쇠를 한글로 짓는 중인가(true 한 · false A · 그런 때가 아니면 null — 표시 없음)
         opt.kb = 키보드 PC(Lively 가 글쇠를 넘긴다) — 초성 단추 없이 커서만. 아무것도 안 쳤을 때만 바닥 줄에 '초성 단추'(data-rp pad — Lively 를 마우스로 되돌린 PC 가 빠져나갈 길).
         커서 줄을 누르면 초성 단추로 바뀌던 것은 걷었다(2026-12-04 사용자 '검색 누르고 한/영 했더니 갑자기 마우스 클릭용 자음이 나온다' — 입력 칸은 누구나 눌러 보는 곳이다) */
      /* 이름이 맞는 규정(조문에서도 찾는 말이면 다섯까지 — st.all 이면 다) → 조문에서 찾은 곳(st.ft — 다 친 말일 때만. 판이 맞춰 둔다). 찾은 곳에 나온 규정은 이름 줄에서 뺀다(두 번 보이지 않게) */
      var F = st.ft, FL = F && F.list, q = hanJoin(st.keys), re = ruleRe(q), docs = {};
      (FL || []).forEach(function (r) { docs[r.doc] = 1; });
      var H = (st.hits || []).map(function (x, i) { return { x: x, i: i }; }).filter(function (h) { return !docs[h.x.d]; }), cut = F && !st.all && H.length > 6 ? 5 : H.length;
      var keys = RKEYS.split('').map(function (k) { return '<span data-rp="k" data-k="' + k + '">' + k + '</span>'; }).join('') + '<span class="ms bs' + (st.keys ? '' : ' off') + '" data-rp="bs">backspace</span>';
      var rows = st.idx === false ? none('불러오지 못했어요') : !st.idx ? none('불러오는 중…')
        : (H.length ? '<div class="rg">' + H.slice(0, cut).map(function (h) { return '<div class="rr rt" data-rp="t" data-i="' + h.i + '"><b>' + mark(h.x.t, re) + '</b>' + (h.x.ab ? '<span class="dd cool">폐지</span>' : '') + '</div>'; }).join('')
            + (cut < H.length ? '<div class="rr rm" data-rp="all">' + (H.length - cut) + '개 더</div>' : '') + '</div>' : '')
          + (F ? FL === null ? none('조문에서 찾는 중…') : FL === false ? none('불러오지 못했어요') : FL.length ? ruleHits(FL, re, st.exp) : H.length ? '' : none('맞는 규정 · 조문이 없어요') : H.length ? '' : none('맞는 규정이 없어요'));
      var c = card('', rows, F && FL && FL.length ? go(find + encodeURIComponent(F.q)) : '');
      var n = H.length + Object.keys(docs).length; n = n ? '규정 ' + n + '개' + (FL && FL.length ? ' · ' + cnt(FL.length) : '') : F && !FL ? '' : '0건';
      c.title = '<span class="pop-t kq' + (/^[ㄱ-ㅎ]*$/.test(q) ? '' : ' ks') + '">' + esc(q) + (st.live ? '<u></u>' : '') + (q ? st.idx && n ? '<i>' + n + '</i>' : '' : '<em>' + (st.live ? '원내 규정 검색' : '규정 이름 초성') + '</em>') + '</span>'
        + (st.pk && opt.han != null ? '<span class="km" data-rp="han">' + (opt.han ? '한' : 'A') + '</span>' : '');
      if (!q) c.html = '<div class="kl"></div><div class="pf kf">' + (opt.kb ? '<span class="pgo" data-rp="pad">초성 단추<span class="ms">chevron_right</span></span>' : '') + '</div>';
      if (!opt.kb) c.html = '<div class="kp">' + keys + '</div>' + c.html;
      return c;
    }
    if (st.mode === 'doc' || st.mode === 'docWait' || st.mode === 'docErr' || st.mode === 'toc') {
      var d = st.d, P = st.mode === 'doc' || st.mode === 'toc' ? ruleParts(d, st.at) : null, T = P && P.main.concat(P.addenda.slice(0, 1), P.rest);
      if (st.mode === 'toc') return card(back('doc') + '<span class="pop-t">' + esc(d.title) + '<i>목차</i></span>', T.map(function (b) {
        return '<div class="rr rj" data-rp="j" data-o="' + esc(b.ord) + '"><b>' + esc(b.kind === 'addenda' ? '부칙' : b.heading || ruleRest(b.body).split('\n')[0].slice(0, 40) || RKIND[b.kind]) + '</b></div>';
      }).join(''));
      var head = back('back') + '<span class="pop-t">' + esc(d.title) + '</span>';
      if (st.mode === 'docWait') return card(head, none('불러오는 중…'));
      /* 못 받아도 목록으로 튕기지 않고 이 화면에(← 로 돌아가 다시 누르면 다시 받는다) */
      if (st.mode === 'docErr') return card(head, none('불러오지 못했어요'));
      var body = ruleDoc(d, ruleRe(st.hq), st.at);
      /* 찾은 말 세기 · 다음 곳 — 수는 판이 그린 뒤 센다(하나도 없으면 감춘다) */
      return card(head + '<span class="rn" hidden><i></i><span class="ms" data-rp="up">keyboard_arrow_up</span><span class="ms" data-rp="dn">keyboard_arrow_down</span></span>', body || none('글이 없는 규정입니다'),
        (T.length > 5 ? '<span class="pgo lt" data-rp="toc">목차</span>' : '') + go('#/resources?tab=rules&doc=' + encodeURIComponent(d.doc) + (st.at != null ? '&a=' + encodeURIComponent(st.at) : '') + (ruleRe(st.hq) ? '&q=' + encodeURIComponent(st.hq) : '')));
    }
    /* 주제 단추 — 찾은 곳 */
    var title = '<span class="pop-t">' + esc(st.q) + (st.mode === 'list' ? '<i>' + (L.length ? cnt(L.length) : '0건') + '</i>' : '') + '</span>';
    if (st.mode === 'wait') return card(title, none('찾는 중…'));
    if (st.mode === 'err') return card(title, none('불러오지 못했어요'));
    return card(title, L.length ? ruleHits(L, ruleRe(st.q), st.exp) : none('맞는 조문이 없어요'), go(find + encodeURIComponent(st.q)));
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
    /* 칸 줄에서 찾는다(아래 '칸') — 위젯 크기는 그 자리의 것. 다른 위젯의 크기도 적어 둔 자리로 셈한다(아직 그리기 전이라 잴 수 없다) */
    var A = multi(env.regs) ? env.regs[0] : { l: 0, t: 0, r: env.W, b: env.H - TASKBAR }, C = latIn(S, A), m = S.w[me.dataset.id], cw = CW[m.size], ch = CH[m.hs];
    var put = [].filter.call(layer.children, function (el) { var o = S.w[el.dataset.id]; return el !== me && o && o.x != null; }).map(function (el) {
      var o = S.w[el.dataset.id], K = latAt(S, env.regs, env.W, env.H - TASKBAR, { x: o.x, y: o.y, w: wpx(S, o.size), h: hpx(S, o.hs) });
      return { x: o.x, y: o.y, w: K.w(o.x - K.l, CW[o.size]), h: K.h(o.y - K.t, CH[o.hs]) };
    });
    function hit(x, y) { var w = C.w(x - A.l, cw), h = C.h(y - A.t, ch); return put.some(function (r) { return x < r.x + r.w + G && x + w + G > r.x && y < r.y + r.h + G && y + h + G > r.y; }); }
    var xs = C.xs(cw).reverse(), ys = C.ys(ch), i, j;
    for (i = 0; i < xs.length; i++) for (j = 0; j < ys.length; j++) if (!hit(A.l + xs[i], A.t + ys[j])) return [A.l + xs[i], A.t + ys[j]];
    return [A.l + xs[0], A.t + ys[0]];
  }
  /* ── 모니터 칸(R) ── Lively 배치 방식이 '확장'이면 판 하나가 모니터 여러 대에 걸친다. 판은 모니터 경계를 몰라 화면 여백 · 격자를 판 전체의 끝에서만 쟀다 —
     모니터마다 가장자리 여백이 달랐다(2026-12-08 사용자 '모니터마다 여백이 일관성이 없어보인다 · 여백이 너무크고' — 4K 오른쪽 끝 69px · 옆 세로 모니터 왼쪽 끝 107px).
     R = [{ l, t, r, b }] — 바탕화면 판(index.html regs)이 아는 만큼 나눈 칸들. 첫 칸 = 주 모니터(자동 배치 · 처음 놓는 자리는 여기). 없거나 하나면 전과 같다.
     위젯은 가운데가 놓인 칸에 든다: 여백 · 격자 · 붙는 자리를 그 칸 끝에서 재고(= 모니터마다 같은 여백), 칸 경계에 걸치지 않는다 */
  function multi(R) { return !!R && R.length > 1; }
  function regAt(R, cx, cy) {
    var best = R[0], bd = Infinity;
    R.forEach(function (g) {
      var dx = Math.max(g.l - cx, 0, cx - g.r), dy = Math.max(g.t - cy, 0, cy - g.b), d = dx * dx + dy * dy;
      if (d < bd) { bd = d; best = g; }
    });
    return best;
  }
  /* ── 모니터 알아내기 ── Lively '확장'이면 판 하나가 모니터 여러 대에 걸치는데, 판이 아는 것은 셋뿐이다(2026-12-09 사무실 PC 실측 — 모니터 3대 · 배율 100/125/175%):
       ① 판이 가장 많이 걸친 모니터 하나(window.screen — 주 모니터가 아닐 수 있다. 사무실은 노트북 화면)의 크기 · 작업 영역 · 자리(주 모니터 왼쪽 위에서 잰 값)
       ② 판의 왼쪽 위가 화면 좌표로 어디인가(window.screenX · Y) — 주 모니터의 왼쪽 위가 판의 어디인지는 ①과 함께 푼다(아래 monOrg)
       ③ 마우스 자리 — 판 좌표(clientX)와 화면 좌표(screenX)가 모니터마다 다른 직선으로 이어진다: 판 = a + k × 화면, k = 그 모니터 배율 ÷ 판 배율(사무실 1 · 1.25 · 1.75)
     다른 모니터의 크기는 어디서도 안 온다(작은 창을 띄워 물어도 ①의 모니터에만 뜬다 · 창 배치 권한은 Lively 에서 늘 거절) → 흔한 해상도 표에서 고른다:
     이미 아는 모니터 · 판 끝에 변이 맞닿고, 그 모니터에서 본 마우스 자리를 다 담고, 맞닿은 모니터의 좌표 식과 이어지는 것.
     작업 표시줄 높이 = 48 × k(①의 모니터는 진짜 값). 마우스가 아직 안 간 모니터는 배율 100% 로 치고, 가면 그때 맞춘다.
     전엔 마우스 두 자리로 판 자리(배율 하나)를 재고 window.screen 을 주 모니터로 쳤다 — 배율이 모니터마다 다른 PC 에서는 마우스가 어느 모니터에 있었느냐에 따라
     칸이 통째로 어긋났고(사무실: 주 모니터 칸이 360px 아래로), 판이 새로 뜰 때마다 다시 재서 위젯이 들썩였다(2026-12-09 사용자 '모니터마다 여백이 다 달라 · 한쪽이 넓고 한쪽이 좁고 · 튕긴다') */
  /* 흔한 순 — 같은 점수면 앞의 것 */
  var RES = [[1920, 1080], [2560, 1440], [3840, 2160], [1366, 768], [1920, 1200], [2560, 1600], [1600, 900], [1280, 720], [3440, 1440], [2560, 1080], [1680, 1050], [1440, 900], [1280, 800],
    [2880, 1800], [3840, 2400], [3200, 1800], [2880, 1620], [3000, 2000], [2256, 1504], [2160, 1440], [2736, 1824], [2880, 1920], [3200, 2000], [2240, 1400], [1920, 1280], [2400, 1600],
    [3840, 1600], [5120, 1440], [3840, 1080], [5120, 2880], [5120, 2160], [1280, 1024], [1024, 768], [1600, 1200], [2048, 1536], [2560, 2880], [3456, 2160], [3072, 1920], [2520, 1680], [1360, 768]];
  var MCELL = 64, MPTS = 300;
  function mapFits(m, p) { var e = m.k + 1.5; return Math.abs(p.cx - (m.ax + m.k * p.sx)) <= e && Math.abs(p.cy - (m.ay + m.k * p.sy)) <= e; }
  /* 마우스 자리 하나를 배운다 — st = { maps: [{ k, ax, ay, n, pts: [[x, y]…] }], pend: [] } · p = { cx, cy(판 좌표), sx, sy(화면 좌표) } · D = 판 배율. 근거가 달라졌으면 true.
     pts = 그 식으로 본 자리(64px 칸마다 하나). 두 식에 다 맞는 자리(식이 만나는 모서리 근처)는 근거로 안 쓴다 */
  function monLearn(st, p, D) {
    var hit = null, n = 0, i, j, q, m;
    for (i = 0; i < st.maps.length; i++) if (mapFits(st.maps[i], p)) { n++; if (!hit) hit = st.maps[i]; }
    if (n > 1) return false;
    if (hit) return monMark(st, hit, p);
    st.pend.push(p); if (st.pend.length > 40) st.pend.shift();
    for (i = st.pend.length - 2; i >= 0; i--) {
      q = st.pend[i];
      var dx = p.sx - q.sx, dy = p.sy - q.sy, far = Math.abs(dx) >= Math.abs(dy) ? [p.cx - q.cx, dx] : [p.cy - q.cy, dy];
      if (Math.abs(far[1]) < 120) continue;
      /* 윈도우 배율은 25% 걸음 — k = 배율 ÷ 판 배율 */
      var ke = far[0] / far[1], sc = Math.round(ke * D * 4) / 4, k = sc / D;
      if (!(sc >= 1 && sc <= 5) || Math.abs(ke - k) > 0.03 * k) continue;
      m = { k: k, ax: (p.cx - k * p.sx + q.cx - k * q.sx) / 2, ay: (p.cy - k * p.sy + q.cy - k * q.sy) / 2, n: 0, pts: [] };
      var fit = st.pend.filter(function (r) { return mapFits(m, r); });
      if (fit.length < 5) continue;
      m.ax = fit.reduce(function (a, r) { return a + r.cx - k * r.sx; }, 0) / fit.length; m.ay = fit.reduce(function (a, r) { return a + r.cy - k * r.sy; }, 0) / fit.length;
      st.maps.push(m);
      st.pend = st.pend.filter(function (r) { return !mapFits(m, r); });
      for (j = 0; j < fit.length; j++) monMark(st, m, fit[j]);
      return true;
    }
    return false;
  }
  function monMark(st, m, p) {
    var cx = Math.floor(p.cx / MCELL), cy = Math.floor(p.cy / MCELL), same = function (t) { return Math.floor(t[0] / MCELL) === cx && Math.floor(t[1] / MCELL) === cy; };
    /* 처음 60 자리까지는 식의 자리(a)를 평균으로 다듬는다 */
    if (m.n < 60) { m.ax = (m.ax * m.n + p.cx - m.k * p.sx) / (m.n + 1); m.ay = (m.ay * m.n + p.cy - m.k * p.sy) / (m.n + 1); }
    m.n++;
    if (m.pts.some(same) || m.pts.length >= MPTS) return false;
    m.pts.push([Math.round(p.cx), Math.round(p.cy)]);
    /* 다른 식이 적어 둔 칸이면 그 칸은 지운다. 그 칸이 저쪽 자리들의 한가운데면(양옆 또는 위아래 칸에도 저쪽 자리가 있다) 저쪽은 옛 식이다 —
       모니터를 다시 배치했거나 배율을 바꿨다. 통째로 버린다(모니터 경계에 걸친 칸은 한쪽에만 저쪽 자리가 있어 안 걸린다) */
    st.maps = st.maps.filter(function (o) {
      if (o === m || !o.pts.some(same)) return true;
      var has = function (dx, dy) { return o.pts.some(function (t) { return Math.floor(t[0] / MCELL) === cx + dx && Math.floor(t[1] / MCELL) === cy + dy; }); };
      if ((has(-1, 0) && has(1, 0)) || (has(0, -1) && has(0, 1))) return false;
      o.pts = o.pts.filter(function (t) { return !same(t); });
      return o.pts.length > 0;
    });
    return true;
  }
  /* 주 모니터의 왼쪽 위가 판의 어디인가 — 판이 아는 화면(①)은 주 모니터에서 잰 자리(al · at)를 판 배율로, 판 자리(screenX · Y)는 화면 좌표로 적는데, 둘은 배율이 같을 때만 같은 자다:
       screenX = ①의 화면 좌표(= 주 모니터에서 잰 실제 px ÷ 그 사이 모니터의 배율 c) − ①의 판 좌표  →  주 모니터 = −screenX + al × (판 배율 ÷ c − 1)
     12/9 에는 −screenX 만 믿었다. ①이 노트북(주 모니터 바로 아래 · 판 배율 100%)이던 그날은 맞았는데, 모니터를 뽑거나 다시 배치해 ①이 왼쪽 세로 모니터(125%)가 되거나
     판 배율이 125% 가 되면 288px 어긋나 판을 못 나눴다 → 판 전체를 모니터 하나로 쳐서 위젯이 두 모니터에 걸쳤다
     (2026-12-14 사용자 '위젯창이 모니터 사이로 넘어가지말라고했는데 넘어가네' — 그 PC 의 값 둘은 tests/desk/accept/mons.mjs).
     c 는 모르니 윈도우 배율마다 풀어 보고, 판 밖으로 나가는 것을 버린 뒤 고른다: 마우스가 배운 식(주 모니터의 식은 a = 이 자리다) > ① · 주 모니터가 판 끝에 닿는 것 > 앞의 것(배율이 같은 흔한 PC = −screenX) */
  var SCALES = [1, 1.25, 1.5, 1.75, 2, 2.25, 2.5, 3, 3.5];
  function monOrg(I, maps) {
    var D = I.D || 1, s = I.scr, best = null, bs = -1;
    function axis(v, a, len, size) {
      var L = [v];
      if (a) { SCALES.forEach(function (c) { L.push(v + a * (D / c - 1)); }); L.push(0, -a, size - len - a); }
      return L.filter(function (o) { return o >= -2 && o < size - 100 && o + a >= -2 && o + a + len <= size + 2; })
        .map(function (o) { return { o: o, n: Math.min(Math.abs(o), Math.abs(o + a), Math.abs(size - len - o - a)) <= 2 ? 1 : 0 }; });
    }
    var ys = axis(I.org.y, +s.at || 0, s.h, I.H);
    axis(I.org.x, +s.al || 0, s.w, I.W).forEach(function (x) { ys.forEach(function (y) {
      var n = x.n + y.n + (maps.some(function (m) { return Math.abs(m.ax - x.o) <= 3 && Math.abs(m.ay - y.o) <= 3; }) ? 4 : 0);
      if (n > bs) { bs = n; best = { x: x.o, y: y.o }; }
    }); });
    return best;
  }
  /* 모니터 칸 — I = { W, H(판 크기), D(판 배율), scr: { w, h, al, at, ah }(window.screen), org: { x, y }(−window.screenX · Y), maps }.
     → [{ l, t, r, b(작업 표시줄 위), mb(모니터 아래 끝), k }] 첫 칸 = 주 모니터. 판 안에 놓을 수 없는 값이면(자리를 잘못 읽었다) null */
  function monSolve(I) {
    var W = I.W, H = I.H, D = I.D || 1, s = I.scr, E = 1.5, IN = 8, maps = (I.maps || []).filter(function (m) { return m.pts && m.pts.length; }), O = I.org && s && monOrg(I, maps);
    if (!O) return null;
    var S = { l: O.x + (+s.al || 0), t: O.y + (+s.at || 0) };
    S.r = S.l + s.w; S.mb = S.t + s.h;
    S.l = Math.max(0, S.l); S.t = Math.max(0, S.t); S.r = Math.min(W, S.r); S.mb = Math.min(H, S.mb);
    S.bar = Math.max(0, s.h - (s.ah || s.h));
    S.main = Math.abs(S.l - O.x) <= 2 && Math.abs(S.t - O.y) <= 2;
    var P = [S];
    function inside(c, x, y, e) { return x >= c.l - e && x <= c.r + e && y >= c.t - e && y <= c.mb + e; }
    function lap(a, b) { return Math.min(a.r, b.r) - Math.max(a.l, b.l) > E && Math.min(a.mb, b.mb) - Math.max(a.t, b.t) > E; }
    /* 맞닿았나 — c 가 n 의 어느 쪽에(l 왼쪽 · r 오른쪽 · t 위 · b 아래) */
    function touch(c, n) {
      var v = Math.min(c.mb, n.mb) - Math.max(c.t, n.t) > E, h = Math.min(c.r, n.r) - Math.max(c.l, n.l) > E;
      return v && Math.abs(c.r - n.l) <= E ? 'l' : v && Math.abs(c.l - n.r) <= E ? 'r' : h && Math.abs(c.mb - n.t) <= E ? 't' : h && Math.abs(c.t - n.mb) <= E ? 'b' : '';
    }
    function sameMap(a, b) { return Math.abs(a.k - b.k) < 0.01 && Math.abs(a.ax - b.ax) <= 3 && Math.abs(a.ay - b.ay) <= 3; }
    /* 그 모니터에서 가장 많이 본 식 */
    function mapOf(c) {
      var best = null, bn = 0;
      maps.forEach(function (m) { var n = m.pts.filter(function (t) { return inside(c, t[0], t[1], 0); }).length; if (n > bn) { bn = n; best = m; } });
      return best;
    }
    /* 아직 어느 모니터에도 안 담긴 자리 */
    function loose(m) { return m.pts.filter(function (t) { return !P.some(function (c) { return inside(c, t[0], t[1], IN) && (!c.map || sameMap(c.map, m)); }); }); }
    /* 맞닿은 모니터의 식과 이어지나 — 크롬은 모니터들의 화면 좌표를 맞닿은 변이 그대로 맞닿게 잇는다(위 · 아래 끝이 같으면 그대로, 아니면 어긋난 만큼을 저쪽 배율로).
       2 = 맞닿은 변과 변을 따라 놓인 자리가 다 맞다 · 1 = 맞닿은 변만 · 0 = 모른다 · −1 = 주 모니터와 맞닿았는데 안 맞다 */
    function joins(c, map) {
      var best = 0, bad = false, k = map.k, tol = 2 * k + 2;
      P.forEach(function (n) {
        if (!n.map || sameMap(n.map, map)) return;
        var side = touch(c, n); if (!side) return;
        var nk = n.map.k, d = { l: (n.l - n.map.ax) / nk, r: (n.r - n.map.ax) / nk, t: (n.t - n.map.ay) / nk, b: (n.mb - n.map.ay) / nk }, ok, pa, ok2;
        if (side === 'l') ok = Math.abs(map.ax + k * d.l - n.l) <= tol;
        else if (side === 'r') ok = Math.abs(map.ax + k * d.r - n.r) <= tol;
        else if (side === 't') ok = Math.abs(map.ay + k * d.t - n.t) <= tol;
        else ok = Math.abs(map.ay + k * d.b - n.mb) <= tol;
        if (side === 'l' || side === 'r') {
          pa = [c.t - k * (d.t + (c.t - n.t) / nk)]; if (Math.abs(c.mb - n.mb) <= E) pa.push(c.mb - k * d.b);
          ok2 = pa.some(function (v) { return Math.abs(map.ay - v) <= tol; });
        } else {
          pa = [c.l - k * (d.l + (c.l - n.l) / nk)]; if (Math.abs(c.r - n.r) <= E) pa.push(c.r - k * d.r);
          ok2 = pa.some(function (v) { return Math.abs(map.ax - v) <= tol; });
        }
        if (!ok && n.main) bad = true;
        best = Math.max(best, ok ? (ok2 ? 2 : 1) : 0);
      });
      return best || (bad ? -1 : 0);
    }
    function edgeFree(side) { return !P.some(function (c) { return side === 'l' ? c.l <= E : side === 'r' ? c.r >= W - E : side === 't' ? c.t <= E : c.mb >= H - E; }); }
    /* 모니터 하나를 놓는다 — q = { fix: 왼쪽 위 자리, map: 그 모니터의 식, pts: 담을 자리들, seed: 꼭 담을 자리, edge: 꼭 닿을 판 끝 } */
    function place(q) {
      var best = null, bs = -Infinity, need = ['l', 'r', 't', 'b'].filter(edgeFree);
      RES.forEach(function (res, pi) {
        [[res[0], res[1]], [res[1], res[0]]].forEach(function (z) {
          var w = z[0] / D, h = z[1] / D, xs = [0, W - w], ys = [0, H - h];
          if (w > W + E || h > H + E) return;
          P.forEach(function (c) { xs.push(c.r, c.l - w, c.l, c.r - w); ys.push(c.mb, c.t - h, c.t, c.mb - h); });
          /* 어긋나게 맞닿은 모니터 — 변을 따라 놓인 자리를 식에서 거꾸로 푼다(배율이 다를 때만 풀린다) */
          if (q.map) P.forEach(function (n) {
            if (!n.map || Math.abs(1 - q.map.k / n.map.k) < 0.05) return;
            var nk = n.map.k, f = 1 - q.map.k / nk;
            xs.push((q.map.ax + q.map.k * ((n.l - n.map.ax) / nk - n.l / nk)) / f); ys.push((q.map.ay + q.map.k * ((n.t - n.map.ay) / nk - n.t / nk)) / f);
          });
          if (q.fix) { xs = [q.fix.x]; ys = [q.fix.y]; }
          xs.forEach(function (x) { ys.forEach(function (y) {
            var c = { l: x, t: y, r: x + w, mb: y + h };
            if (x < -E || y < -E || c.r > W + E || c.mb > H + E || P.some(function (n) { return lap(c, n); })) return;
            var tch = P.map(function (n) { return touch(c, n); });
            if (!tch.some(Boolean)) return;
            if (q.seed && !inside(c, q.seed[0], q.seed[1], IN)) return;
            if (q.edge && !(q.edge === 'l' ? x <= E : q.edge === 'r' ? c.r >= W - E : q.edge === 't' ? y <= E : c.mb >= H - E)) return;
            /* 다른 식으로 본 자리가 안에 있으면 그 모니터가 아니다 */
            if (maps.some(function (m) { return (!q.map || !sameMap(m, q.map)) && m.pts.some(function (t) { return inside(c, t[0], t[1], -IN); }); })) return;
            var sc = -0.15 * pi, on = { l: x <= E, r: c.r >= W - E, t: y <= E, b: c.mb >= H - E };
            tch.forEach(function (t, i) {
              if (!t) return;
              on[t === 'l' ? 'r' : t === 'r' ? 'l' : t === 't' ? 'b' : 't'] = true;
              var n = P[i];
              if (t === 'l' || t === 'r') sc += Math.abs(c.t - n.t) <= E ? 0.3 : Math.abs(c.mb - n.mb) <= E ? 0.2 : 0; else sc += Math.abs(c.l - n.l) <= E ? 0.3 : Math.abs(c.r - n.r) <= E ? 0.2 : 0;
            });
            sc += (on.l ? 1 : 0) + (on.r ? 1 : 0) + (on.t ? 1 : 0) + (on.b ? 1 : 0);
            need.forEach(function (e) { if (e === 'l' ? x <= E : e === 'r' ? c.r >= W - E : e === 't' ? y <= E : c.mb >= H - E) sc += 2; });
            if (q.pts && q.pts.length) sc += 3 * q.pts.filter(function (t) { return inside(c, t[0], t[1], IN); }).length / q.pts.length;
            if (q.map) sc += 3 * joins(c, q.map);
            if (sc > bs) { bs = sc; best = c; }
          }); });
        });
      });
      return best;
    }
    /* 표에 맞는 것이 없으면 — 그 자리에서 아는 모니터 · 판 끝까지 넓힌 네모(전처럼 '띠') */
    function grow(x, y) {
      var c = { l: 0, r: W, t: y, mb: y };
      P.forEach(function (n) { if (y >= n.t - E && y <= n.mb + E) { if (n.r <= x + E) c.l = Math.max(c.l, n.r); if (n.l >= x - E) c.r = Math.min(c.r, n.l); } });
      c.t = 0; c.mb = H;
      P.forEach(function (n) { if (Math.min(c.r, n.r) - Math.max(c.l, n.l) > E) { if (n.mb <= y + E) c.t = Math.max(c.t, n.mb); if (n.t >= y - E) c.mb = Math.min(c.mb, n.t); } });
      return c.r - c.l > 100 && c.mb - c.t > 100 && !P.some(function (n) { return lap(c, n); }) ? c : null;
    }
    function add(c, map, main) { if (!c) return false; c.map = map || mapOf(c); c.main = !!main; P.push(c); return true; }
    S.map = mapOf(S);
    /* 주 모니터 — 왼쪽 위 자리는 안다(org). 식은 a = org 인 것 가운데 주 모니터 쪽(org 의 오른쪽 아래)에서 가장 많이 본 것(옆 모니터의 식도 a = org 일 수 있다 — 사무실 왼쪽 모니터) */
    if (!S.main && O.x >= -E && O.y >= -E && O.x < W - 100 && O.y < H - 100 && !inside(S, O.x + 50, O.y + 50, 0)) {
      var pn = function (m) { return m.pts.filter(function (t) { return t[0] >= O.x - IN && t[1] >= O.y - IN; }).length; };
      var pm = maps.filter(function (m) { return Math.abs(m.ax - O.x) <= 3 && Math.abs(m.ay - O.y) <= 3 && pn(m); }).sort(function (a, b) { return pn(b) - pn(a); })[0];
      add(place({ fix: O, map: pm, pts: pm ? loose(pm) : null }) || grow(O.x + 50, O.y + 50), pm, true);
    }
    /* 마우스가 가 본 모니터 — 많이 본 식부터. 같은 식의 모니터가 여럿일 수 있다(배율이 같은 모니터가 나란히) */
    maps.slice().sort(function (a, b) { return b.pts.length - a.pts.length; }).forEach(function (m) {
      for (var i = 0, L; i < 4 && (L = loose(m)).length; i++) if (!add(place({ map: m, pts: L, seed: L[0] }) || grow(L[0][0], L[0][1]), m)) break;
    });
    /* 아무 모니터도 안 닿은 판 끝이 있으면 거기 모니터가 하나 더 있다(판 = 모니터를 다 두른 네모) */
    ['l', 'r', 't', 'b'].forEach(function (e) {
      if (!edgeFree(e)) return;
      var c = place({ edge: e }), lo, hi;
      if (!c) {
        if (e === 'l' || e === 'r') { lo = Math.min.apply(null, P.map(function (n) { return n.l; })); hi = Math.max.apply(null, P.map(function (n) { return n.r; })); c = e === 'l' ? { l: 0, r: lo, t: 0, mb: H } : { l: hi, r: W, t: 0, mb: H }; }
        else { lo = Math.min.apply(null, P.map(function (n) { return n.t; })); hi = Math.max.apply(null, P.map(function (n) { return n.mb; })); c = e === 't' ? { l: 0, r: W, t: 0, mb: lo } : { l: 0, r: W, t: hi, mb: H }; }
        if (c.r - c.l <= 100 || c.mb - c.t <= 100 || P.some(function (n) { return lap(c, n); })) c = null;
      }
      add(c);
    });
    /* 작업 표시줄 — 아는 모니터(S)는 진짜 값. 나머지는 48 × k(주 모니터는 모르면 k = 1 — 판 배율이 곧 주 모니터 배율인 것이 보통).
       S 에 작업 표시줄이 없으면('모든 디스플레이에 표시'를 껐거나 자동 숨김) 주 모니터에만 둔다 */
    var others = S.bar > 0;
    var out = P.map(function (c) {
      var k = c.map ? c.map.k : c.main ? 1 : 1 / D, bar = c === S ? S.bar : c.main || others ? TASKBAR * k : 0;
      return { l: Math.round(c.l), t: Math.round(c.t), r: Math.round(c.r), b: Math.round(c.mb - bar), mb: Math.round(c.mb), k: Math.round(k * 1000) / 1000, main: !!c.main };
    });
    out.sort(function (a, b) { return (b.main ? 1 : 0) - (a.main ? 1 : 0); });
    out.forEach(function (c) { delete c.main; });
    return out;
  }
  /* 배치 — 위젯 크기(놓는 차례, 격자 · 자유는 지금 자리 x · y 도) [{w,h,x,y}] → 자리 [{x,y,h?}].
     오른쪽 · 왼쪽 = 세로 줄(다 못 들어가면 옆 줄), 위 · 아래 = 가로 줄 — 한 줄의 위젯은 그 줄에서 가장 높은 위젯 높이로 맞춘다(h, 2026-12-03 사용자 '위 · 아래 배열 때 높이가 안 맞는다'). 검색만 높이(low)는 늘리지 않는다.
     격자 이동 · 자유 이동 = 지금 자리 그대로, 앞 위젯과 겹치면 가장 가까운 빈자리로(settle).
     first = 자리를 먼저 잡는 위젯(차례 번호) — 지금 고르거나 크기를 바꾸는 위젯은 제자리에 있고, 겹치게 된 다른 위젯이 비켜난다
     (2026-12-03 사용자 '크기 바꾸다가 놓친다' — 키운 위젯이 옆 위젯과 겹치면 키우던 위젯이 딴 데로 튀었다).
     바탕화면 설정 창의 '배치' 미리보기도 이것으로 그린다(미리보기 = 실제) */
  /* 자동 배치의 쌓기 — 오른쪽 · 왼쪽 = 위에서 아래로 쌓다가 넘치면 옆 줄, 위 · 아래 = 오른쪽에서 왼쪽으로 놓다가 넘치면 다음 줄(줄 높이는 그 줄의 가장 높은 위젯, 검색만 줄 low 는 제 높이).
     M = 화면 여백 · G = 사이 — px 로 쌓을 때는 판의 값, 칸 수로 쌓을 때는 0(arrange). over = 화면 밖으로 나간 첫 위젯(없으면 -1) */
  function pile(L, mode, DW, BOT, M, G) {
    var out = [], over = -1;
    if (mode === 'right' || mode === 'left') {
      var x = mode === 'right' ? DW - M : M, y = M, colW = 0;
      L.forEach(function (s, i) {
        if (y + s.h > BOT - M && y > M) { x += (mode === 'right' ? -1 : 1) * (colW + G); y = M; colW = 0; }
        if (over < 0 && (mode === 'right' ? x - s.w < 0 : x + s.w > DW)) over = i;
        out.push({ x: mode === 'right' ? x - s.w : x, y: y }); y += s.h + G; colW = Math.max(colW, s.w);
      });
    } else {
      var rx = DW - M, ry = mode === 'top' ? M : BOT - M, rowH = 0, row = [], ri = 0;
      var close = function () { row.forEach(function (q) { q.h = q.low || rowH; q.y = mode === 'top' ? ry : ry - q.h; }); row = []; };
      L.forEach(function (s, i) {
        if (rx - s.w < M && rx < DW - M) { close(); ry += (mode === 'top' ? 1 : -1) * (rowH + G); rx = DW - M; rowH = 0; ri++; }
        if (over < 0 && ri > 0 && (mode === 'top' ? ry + Math.max(rowH, s.h) > BOT : ry - Math.max(rowH, s.h) < 0)) over = i;
        var q = { x: rx - s.w, y: 0, row: ri, low: s.low && s.h }; out.push(q); rx -= s.w + G;
        if (over < 0) { row.push(q); rowH = Math.max(rowH, s.h); } else q.y = mode === 'top' ? ry : ry - s.h;
      });
      close();
    }
    return { out: out, over: over };
  }
  function arrange(L, mode, DW, BOT, first, R, U0) {
    var out = [];
    /* 모니터 칸이 여럿이면 자동 배치(오른쪽 · 왼쪽 · 위 · 아래)는 주 모니터 안에서 — 전엔 판 전체의 끝(= 옆 모니터의 끝)부터 쌓였다 */
    if (multi(R) && mode !== 'grid' && mode !== 'free') return arrange(L, mode, R[0].r - R[0].l, R[0].b - R[0].t, first, null, zU(U0, zk(R[0]))).map(function (q) { q.x += R[0].l; q.y += R[0].t; return q; });
    /* 위젯 s 를 놓을 때 settle 에 넘기는 것(한 칸의 기준 길이 + 그 위젯의 칸 수) */
    var Uof = function (s) { return { bx: U0 && U0.bx, by: U0 && U0.by, cw: s.cw, ch: s.ch }; };
    if (mode === 'grid' || mode === 'free') {
      /* 격자 · 자유 — 위젯 크기는 놓인 화면 · 놓인 자리의 것(위 '칸'). 여기서 { x, y, w, h } 를 다 정해 돌려준다. 받은 w · h 는 어느 화면인지 가리고 칸 수를 어림하는 데만 쓴다 */
      var regOf = function (s) { return multi(R) ? regAt(R, s.x + s.w / 2, s.y + s.h / 2) : { l: 0, t: 0, r: DW, b: BOT }; };
      var latOf = function (g) { return lat(g.r - g.l, g.b - g.t, zU(U0, zk(g))); };
      L = L.map(function (s) {
        if (s.x == null || s.y == null) return s;
        var g = regOf(s), C = latOf(g), cw = s.cw || C.cw(s.w), ch = s.ch || C.ch(s.h);
        return { x: s.x, y: s.y, w: C.w(s.x - g.l, cw), h: C.h(s.y - g.t, ch), cw: cw, ch: ch, low: s.low };
      });
      var rc = function (s) { return { x: s.x, y: s.y, w: s.w, h: s.h }; };
      /* 이미 자리 잡힌 판은 그대로 둔다 — 위젯마다 지금 자리에서 나머지 위젯 전부를 두고 놓아 봐도 제자리면 다시 놓지 않는다.
         고른 위젯(first)이 바뀔 때마다 놓는 차례가 바뀌어 틈 메우기 · 붙기가 달라지며 위젯이 들썩였다(2026-12-04 사용자 '설정 누르고 선택하면 창 위치가 흔들리는 창들이 있다') */
      /* (지난 일) 12/9 낮까지는 격자 줄이 위젯 크기마다 달라(양쪽 여백 사이를 그 위젯 길이로 고르게 나눴다), 놓인 위젯을 줄에 다시 세우면 맞춰 둔 판이 저절로 움직였다
         (집 PC: 4K 의 세 위젯이 3015 한 줄 → 3048 · 3021) — 그래서 놓인 위젯은 화면 안이고 간격만 지키면 그대로 뒀다. 모니터 칸이 여럿이면 칸 끝에서 여백(M)까지 봤다
         (2026-12-09 사용자 '어떤 모니터는 한쪽이 넓고 한쪽이 좁고' — 칸을 잘못 알던 때 놓인 위젯이 모니터 끝 · 작업 표시줄에 바짝 붙어 남았다) */
      /* 격자 이동의 '그대로' = 그 화면의 칸 줄 위에 서 있고(칸 줄은 여백 안이다) 다른 위젯과 간격을 지킨다. 칸 줄은 위젯 크기와 상관없이 화면마다 하나라,
         줄에서 벗어난 위젯(화면 · 전체 크기가 바뀌었다 · 자유 이동에서 넘어왔다)만 가장 가까운 줄로 간다 — 줄 위의 판은 몇 번을 다시 놓아도 제자리 (2026-12-09 '칸') */
      var stay = function (s, rest) {
        if (mode !== 'grid' || s.x == null || s.y == null) return false;
        var g = regOf(s), C = latOf(g), j = C.jx(s.x - g.l), i = C.jy(s.y - g.t);
        return j >= 0 && i >= 0 && j <= Math.max(0, C.nx - s.cw) && i <= Math.max(0, C.ny - s.ch)
          && !rest.some(function (r) { return s.x < r.x + r.w + G && s.x + s.w + G > r.x && s.y < r.y + r.h + G && s.y + s.h + G > r.y; });
      };
      var calm = function (L) {
        return L.every(function (s, i) {
          if (s.x == null || s.y == null) return false;
          var rest = L.filter(function (r, j) { return j !== i; });
          if (mode === 'grid') return stay(s, rest);
          var q = settle(mode, s.x, s.y, s.w, s.h, DW, BOT, rest, 0, R, Uof(s));
          return Math.abs(q.x - s.x) < 0.5 && Math.abs(q.y - s.y) < 0.5;
        });
      };
      if (calm(L)) return L.map(rc);
      var taken = [], idx = L.map(function (s, i) { return i; });
      if (first > 0) { idx.splice(first, 1); idx.unshift(first); }
      idx.forEach(function (i) { var s = L[i], q = stay(s, taken) ? rc(s) : settle(mode, s.x, s.y, s.w, s.h, DW, BOT, taken, 0, R, Uof(s)); out[i] = q; taken.push(rc(q)); });
    } else if (L.length && L.every(function (s) { return s.cw && s.ch; })) {
      /* 자동 배치도 칸으로 쌓는다(위젯의 칸 수를 알 때 — 판 · 설정 창의 미리보기) — 칸 수로 쌓은 뒤(여백 0 · 사이 0 · 화면 = 칸 수) 칸 줄의 px 로 바꾼다.
         px 로 쌓으면 반올림이 모여, 칸 수로는 딱 들어가는 줄이 1 ~ 2px 넘쳐 다음 줄로 갔다(1920 '위' 배치: 3 + 3 + 3 + 2 + 2 = 13칸인데 넘침).
         { x, y, w, h } — 크기도 그 자리의 것. 위 · 아래 배치의 h 는 줄 높이로 늘린 높이(검색만 줄은 제 높이) */
      var C = lat(DW, BOT, U0), A = pile(L.map(function (s) { return { w: s.cw, h: s.ch, low: s.low }; }), mode, C.nx, C.ny, 0, 0), over = A.over;
      out = A.out.map(function (q, i) {
        var x = C.X(q.x), y = C.Y(q.y), o = { x: x, y: y, w: C.X(q.x + L[i].cw) - x - G, h: C.Y(q.y + (q.h || L[i].ch)) - y - G };
        if (q.row != null) { o.row = q.row; o.low = q.low && o.h; }
        return o;
      });
      L = L.map(function (s, i) { return { w: out[i].w, h: C.nh(s.ch) }; });
    } else { var A = pile(L, mode, DW, BOT, M, G), over = A.over; out = A.out; }
    /* 화면이 모자라 옆 줄(다음 줄)이 화면 밖으로 나가면 — 전에는 화면 가 0 으로 눌려 서로 겹쳐 쌓였다. 그 뒤 위젯 가운데 겹치는 것만 남은 빈자리로 옮긴다
       (빈자리가 없으면 전 자리 그대로). 화면 안에 다 들어가는 판은 전과 한 픽셀도 같다 (2026-12-04 고도화) */
    if (over >= 0) {
      var box = out.map(function (q, i) { var h = q.h || L[i].h; return { x: Math.max(0, Math.min(DW - L[i].w, q.x)), y: Math.max(0, Math.min(BOT - h, q.y)), w: L[i].w, h: h }; });
      var cross = function (a, b) { return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y; };
      var move = box.map(function (b, i) { return i >= over && box.some(function (c, j) { return j !== i && cross(b, c); }); });
      var taken = box.filter(function (b, i) { return !move[i]; });
      box.forEach(function (b, i) {
        if (!move[i]) return;
        var rest = taken.concat(box.filter(function (c, j) { return j > i && move[j]; }));
        /* 자동 배치의 크기는 자리와 상관없이 하나다 — 받은 px 그대로(raw) */
        var q = settle('free', Math.max(M, Math.min(DW - M - b.w, b.x)), Math.max(M, Math.min(BOT - M - L[i].h, b.y)), b.w, L[i].h, DW, BOT, rest, 0, null, { raw: true }), nb = { x: q.x, y: q.y, w: b.w, h: L[i].h };
        if (rest.some(function (c) { return cross(nb, c); })) taken.push(b); else { out[i] = { x: q.x, y: q.y }; taken.push(nb); }
      });
    }
    return out;
  }
  /* 한 위젯을 놓을 자리(끌어 놓을 때 · 배치할 때 같이 씀) — 다른 위젯(taken [{x,y,w,h}])과 간격 G 보다 가까우면(겹치면) 가장 가까운 빈자리로.
     붙는 자리(near) = 화면 여백 줄 · 옆 위젯과 가장자리 맞춤 · 옆 위젯에 간격 G 로 붙기(2026-12-04 사용자 'IP 현황과 원내 규정 사이가 너무 큰데 더 못 붙인다 · 여백 · 크기 일괄 정리').
     격자 이동: 그 화면의 칸 줄(위 '칸' — 양쪽 여백 사이를 똑같이 나눈 줄, 한 칸 ≈ 가로 GX · 세로 GY / 2) 가운데 가장 가까운 빈 곳. 위젯마다 같은 줄에 서서 붙는 자리가 따로 없다.
     자유 이동: 그 자리 그대로, 붙는 자리가 SNAP 안이면 거기로. 겹치면 12px 씩 옮기거나 붙는 자리에서 찾는다. 빈자리가 없으면 가장 가까운 자리(겹침) */
  var GX = 137, GY = 107, SNAP = 14, GRID = GX;
  /* R = 모니터 칸들(위 '모니터 칸') — 여럿이면 위젯 가운데가 놓인 칸을 화면 한 장으로 치고 그 안에서 놓는다. on = 그 칸을 미리 정했으면(끄는 중 — 마우스가 있는 모니터) */
  function settle(mode, x, y, w, h, DW, BOT, taken, snap, R, U, on) {
    if (!multi(R)) return settle1(mode, x, y, w, h, DW, BOT, taken, snap, U);
    var g = on || regAt(R, x + w / 2, y + h / 2);
    /* 옆 위젯은 같은 모니터의 것만 — 옆 모니터의 위젯까지 치면 그 가장자리에 줄을 맞춰 이쪽 줄이 들쭉날쭉해지고(주 모니터에 위젯이 있으면 왼쪽 모니터의 세로 걸음이 56 · 107 · 5 · 51 …),
       그 위젯에 붙으려고 모니터 경계를 넘는다(사무실 칸으로 계산: 왼쪽 모니터 오른쪽 끝 여백 -28 · 노트북 위 끝 -76)
       (2026-12-09 사용자 '여전히 창 이동시 한 모니터 내에서 상하좌우 끝에 있을때 여백정도가 다 다른데?') */
    var mine = taken.filter(function (r) { return regAt(R, r.x + r.w / 2, r.y + r.h / 2) === g; });
    var q = settle1(mode, x - g.l, y - g.t, w, h, g.r - g.l, g.b - g.t, mine.map(function (r) { return { x: r.x - g.l, y: r.y - g.t, w: r.w, h: r.h }; }), snap, zU(U, zk(g)));
    return { x: q.x + g.l, y: q.y + g.t, w: q.w, h: q.h };
  }
  /* U = { bx, by 한 칸의 기준 길이 · cw, ch 이 위젯의 칸 수 }(cellU) — 칸 수가 없으면 받은 px 크기로 어림한다. U.raw = 칸에 안 맞추고 받은 px 크기 그대로(예전 판을 옮길 때 — tight).
     돌려주는 값 { x, y, w, h } — 크기는 그 화면 · 그 자리의 것이다(다른 모니터에서 끌고 오면 달라진다) */
  function settle1(mode, x, y, w, h, DW, BOT, taken, snap, U) {
    var grid = mode === 'grid', raw = !!(U && U.raw), C = lat(DW, BOT, U), cw = (U && U.cw) || C.cw(w), ch = (U && U.ch) || C.ch(h);
    var Wd = raw ? function () { return w; } : function (px) { return C.w(px, cw); }, Hd = raw ? function () { return h; } : function (py) { return C.h(py, ch); };
    if (!raw) { w = C.nw(cw); h = C.nh(ch); }
    x = Math.max(0, Math.min(DW - w, x)); y = Math.max(0, Math.min(BOT - h, y));
    function at(px, py) { return { x: px, y: py, w: Wd(px), h: Hd(py) }; }
    function hit(px, py) { var pw = Wd(px), ph = Hd(py); return taken.some(function (r) { return px < r.x + r.w + G && px + pw + G > r.x && py < r.y + r.h + G && py + ph + G > r.y; }); }
    function by(a) { return function (p, q) { return Math.abs(p - a) - Math.abs(q - a); }; }
    var xs, ys;
    if (grid && !raw) {
      /* 격자 이동 — 칸 줄에만 선다. 모든 위젯이 같은 줄에 서므로 옆 위젯에 붙는 자리 · 화면 끝자리가 곧 칸 줄이다(전엔 위젯 크기마다 줄이 달라 붙는 자리 · 틈 메우기를 따로 셈했고,
         끝자리가 위 위젯에서 한 칸이 안 되면 틈 메우기가 끝자리를 이겼다 — 2026-12-09 사용자 '이쪽에 뭐가 있나? 피해서 가네?': 노트북 화면 아래 끝 98px 에 못 놓았다) */
      xs = C.xs(cw).sort(by(x)); ys = C.ys(ch).sort(by(y));
    } else {
      /* 자유 이동 — 그 자리 그대로. 붙는 자리(화면 여백 줄 · 옆 위젯과 가장자리 맞춤 · 옆 위젯에 간격 G 로 붙기)가 SNAP 안이면 거기로 */
      var near = function (len, end, k, kl, far) {
        var c = [M, far];
        taken.forEach(function (r) { c.push(r[k], r[k] + r[kl] - len, r[k] + r[kl] + G, r[k] - len - G); });
        if (!raw) c = c.map(k === 'x' ? C.sx : C.sy);
        return c.filter(function (e) { return e >= 0 && e <= end - len; });
      };
      var axis = function (a, c, len, end) {
        for (var v = a % 12; v <= end - len; v += 12) c.push(v);
        if (!c.length) c.push(Math.max(0, end - len));
        return c.sort(by(a));
      };
      /* 먼 쪽 여백 줄은 마지막 칸 줄이다(그 자리의 크기가 끝 여백에 딱 닿는다) */
      var cx = near(w, DW, 'x', 'w', raw ? DW - M - w : C.X(Math.max(0, C.nx - cw))), cy = near(h, BOT, 'y', 'h', raw ? BOT - M - h : C.Y(Math.max(0, C.ny - ch)));
      var nx = cx.slice().sort(by(x))[0], ny = cy.slice().sort(by(y))[0];
      var sn = snap || SNAP, fx = nx != null && Math.abs(nx - x) <= sn ? nx : x, fy = ny != null && Math.abs(ny - y) <= sn ? ny : y;
      if (!hit(fx, fy)) return at(fx, fy);
      xs = axis(x, cx, w, DW); ys = axis(y, cy, h, BOT);
    }
    if (!hit(xs[0], ys[0])) return at(xs[0], ys[0]);
    var best = { x: xs[0], y: ys[0] }, bd = Infinity;
    xs.forEach(function (px) { ys.forEach(function (py) {
      var d = (px - x) * (px - x) + (py - y) * (py - y);
      if (d < bd && !hit(px, py)) { bd = d; best = { x: px, y: py }; }
    }); });
    return at(best.x, best.y);
  }
  /* 예전 간격(20)으로 놓아 둔 판을 새 간격으로 당긴다 — 한 번만(S.gap). 화면 가에 가까운 줄부터 차례로, 40px 안의 붙는 자리로(옆 위젯이 당겨진 만큼 따라간다) */
  function tight(L, DW, BOT, R) {
    var right = DW - Math.max.apply(null, L.map(function (r) { return r.x + r.w; })) < Math.min.apply(null, L.map(function (r) { return r.x; })), taken = [];
    L.slice().sort(function (a, b) { return (right ? b.x + b.w - a.x - a.w : a.x - b.x) || a.y - b.y; }).forEach(function (s) {
      /* 예전 간격 판은 화면 여백도 예전 것(M_WAS)이다 — 줄어든 여백만큼 더 멀리서도 붙는다(세 번째 줄은 12 + 12 + 20 을 가야 한다).
         그때의 크기(px) 그대로 셈한다(raw) — 칸에 맞추는 것은 그다음(recell) */
      var q = settle('free', s.x, s.y, s.w, s.h, DW, BOT, taken, 40 + M_WAS - M, R, { raw: true });
      s.x = q.x; s.y = q.y; taken.push(s);
    });
  }
  /* 화면 여백을 줄였다(M_WAS → M) — 예전 여백에 맞춰 놓아 둔 판을 새 여백으로 당긴다, 한 번만(S.mg).
     화면(모니터 칸) 끝에서 예전 여백만큼 떨어진 위젯과, 그 위젯에 줄을 맞췄거나(같은 시작 · 같은 끝) 간격 G 로 줄줄이 붙은 위젯을 그 끝 쪽으로 같은 만큼 옮긴다 —
     붙여 둔 줄 · 맞춰 둔 가장자리는 그대로 따라간다. 양쪽 끝에 다 걸린 줄(화면을 꽉 채운 줄)은 그대로 둔다. 겹치게 되면 arrange 가 다시 놓는다 */
  function pull(L, DW, BOT, R) {
    var d = M_WAS - M, E = 1.5, eq = function (a, b) { return Math.abs(a - b) <= E; };
    (multi(R) ? R : [{ l: 0, t: 0, r: DW, b: BOT }]).forEach(function (g) {
      var own = L.filter(function (s) { return s.x != null && s.y != null && (!multi(R) || regAt(R, s.x + s.w / 2, s.y + s.h / 2) === g); });
      [['x', 'w', g.l, g.r], ['y', 'h', g.t, g.b]].forEach(function (a) {
        var k = a[0], kl = a[1];
        function chain(seed, fwd) {
          var set = own.filter(seed), more = true;
          while (more) {
            more = false;
            own.forEach(function (s) {
              if (set.indexOf(s) >= 0) return;
              if (set.some(function (m) { return eq(s[k], m[k]) || eq(s[k] + s[kl], m[k] + m[kl]) || (fwd ? eq(s[k], m[k] + m[kl] + G) : eq(s[k] + s[kl] + G, m[k])); })) { set.push(s); more = true; }
            });
          }
          return set;
        }
        var lo = chain(function (s) { return eq(s[k], a[2] + M_WAS); }, true), hi = chain(function (s) { return eq(s[k] + s[kl], a[3] - M_WAS); }, false);
        lo.filter(function (s) { return hi.indexOf(s) < 0; }).forEach(function (s) { s[k] -= d; });
        hi.filter(function (s) { return lo.indexOf(s) < 0; }).forEach(function (s) { s[k] += d; });
      });
    });
  }
  /* 놓아 둔 판을 지금 칸 줄로 옮긴다(S.cell 이 지금 것과 다를 때 한 번) — 두 가지 판:
       ① 칸이 생기기 전의 판(was 없음) — 크기가 어느 화면에서나 같은 px 이던 때. L 의 w · h = 그때의 크기, 걸음 = 한 칸의 기준 길이(Uo)
       ② 전체 크기 · 글자 크기를 바꾼 판 — 바꾸기 전 칸(Uo)의 줄에 서 있다
     위젯마다 가까운 쪽 화면 끝에서 몇 칸째였는지 세어, 새 칸 줄의 같은 칸째에 세운다 — 오른쪽 · 아래 끝에 붙여 둔 위젯은 그 끝에, 쌓아 둔 줄은 쌓은 차례 그대로.
     가장 가까운 새 줄로만 옮기면 끝에서 쌓은 셋째 · 넷째 위젯이 한 칸씩 밀려 차례가 섞인다(①은 크기가 2 ~ 3%, ②는 20% 넘게 달라진다).
     자유 이동 판은 칸 자리(±10px)에 맞춰 둔 위젯만 옮긴다 — 아무 데나 놓아 둔 위젯은 그 자리 그대로(크기만 달라진다). 겹치게 되면 arrange 가 다시 놓는다 */
  /* ③ 놓인 모니터의 배율(위 '모니터 배율')이 그 자리를 놓던 때(s.zo — 판에 적은 S.zm)와 다른 판 — 칸이 모니터 배율만큼 커지거나 작아졌다. 셈은 ②와 같다.
     keep = 칸도 배율도 그대로인 위젯은 건너뛴다 */
  function recell(L, mode, DW, BOT, R, Uo, Un, was) {
    L.forEach(function (s) {
      if (s.x == null || s.y == null || s.keep) return;
      var g = multi(R) ? regAt(R, s.x + s.w / 2, s.y + s.h / 2) : { l: 0, t: 0, r: DW, b: BOT }, uo = zU(Uo, s.zo || 1), Co = lat(g.r - g.l, g.b - g.t, uo), Cn = lat(g.r - g.l, g.b - g.t, zU(Un, zk(g)));
      /* 어느 끝에서 세나 — 칸에 더 딱 맞는 쪽(그 끝에서 쌓아 둔 줄이다: 위에서 쌓은 줄의 셋째 위젯은 화면 아래쪽에 있어도 위에서 센다). 둘 다 맞으면 가까운 쪽 */
      function at(v, len, lo, hi, step, n, c, F) {
        var a = v - lo - M, b = hi - M - (v + len), ra = Math.abs(a - Math.round(a / step) * step), rb = Math.abs(b - Math.round(b / step) * step);
        var far = Math.abs(ra - rb) <= 2 ? b < a : rb < ra, d = far ? b : a, j = Math.round(d / step);
        if (mode !== 'grid' && Math.abs(d - j * step) > 10) return v;
        return lo + F(Math.max(0, Math.min(Math.max(0, n - c), far ? n - c - j : j)));
      }
      var w = was ? Co.w(s.x - g.l, s.cw) : s.w, h = was ? Co.h(s.y - g.t, s.ch) : s.h;
      var x = at(s.x, w, g.l, g.r, was ? Co.ux : uo.bx, Cn.nx, s.cw, Cn.X), y = at(s.y, h, g.t, g.b, was ? Co.uy : uo.by, Cn.ny, s.ch, Cn.Y);
      s.x = x; s.y = y;
    });
  }
  /* 위젯들(ids)이 놓일 자리 · 크기의 셈 — 그리지는 않는다(layout 이 그린다 · fits 는 셈만 본다). had = 위젯마다 자리가 이미 적혀 있었나 · S 에는 이 자리를 놓은 칸 · 여백 · 모니터 배율을 적는다.
     돌려주는 값 { P 자리(arrange) · L 받은 크기 · 칸 수 · zNow · old 예전 판을 옮겼나 } */
  function seats(ids, S, env, had) {
    var mode = S.arr, DW = env.W, BOT = env.H - TASKBAR, R = env.regs, U0 = unit(S), free = mode === 'free' || mode === 'grid';
    /* 크기 — 자동 배치(오른쪽 · 왼쪽 · 위 · 아래)는 주 모니터(화면)의 첫 칸 크기 하나. 격자 · 자유는 놓인 화면 · 놓인 자리의 크기(arrange 가 정한다 — 여기 w · h 는 어느 화면인지 가리는 데만 쓰인다) */
    var A = multi(R) ? R[0] : { l: 0, t: 0, r: DW, b: BOT }, C0 = lat(A.r - A.l, A.b - A.t, zU(U0, zk(A)));
    var L = ids.map(function (id) { var o = S.w[id], cw = CW[o.size], ch = CH[o.hs]; return { w: C0.nw(cw), h: C0.nh(ch), cw: cw, ch: ch, x: o.x, y: o.y, low: lowHs(o.hs) }; });
    /* 모니터 배율(위 '모니터 배율') — zNow = 지금 그 위젯이 놓인 모니터의 배율, zOld = 그 자리를 놓던 때의 배율(S.zm — 그때의 모니터 칸들. 없으면 1).
       위젯의 왼쪽 위 한 점으로 가린다(위젯은 모니터 하나 안에 있다 — 가운데는 크기가 배율 따라 달라진다). 모니터 칸이 하나면(꾸미기 화면 · 따로 띄운 판) 둘 다 1 */
    var zNow = function (o) { return multi(R) ? zk(regAt(R, o.x + 1, o.y + 1)) : 1; };
    var zOld = function (o) { var z = 1; if (multi(R) && S.zm) S.zm.forEach(function (a) { if (o.x + 1 >= a[0] && o.x + 1 < a[2] && o.y + 1 >= a[1] && o.y + 1 < a[3]) z = a[4]; }); return z; };
    /* 배율이 달라진 모니터에 놓아 둔 위젯 — 그 모니터의 칸이 배율만큼 커졌다(작아졌다). 이번에 처음 놓은 위젯(had 아님)은 이미 지금 칸에 섰다 */
    var zs = free && ids.some(function (id, i) { var o = S.w[id]; return had[i] && Math.abs(zOld(o) - zNow(o)) > 0.001; });
    var first = -1, wide = S.mg !== M, key = cellKey(S), was = cellOf(S.cell) ? cellOf(S.cell).split('_') : null, cells = cellOf(S.cell) !== key, old = S.gap !== G || wide || cells || zs;
    if (old && free && L.length) {
      /* 예전 판 — 그때의 크기로 자리를 읽어 한 번씩 옮긴다: 간격(tight — 화면 여백까지 같이 당긴다, 40px 안의 붙는 자리) 또는 여백(pull) → 칸(recell).
         So = 그 자리를 놓던 때의 배율 · 글자 몫(칸이 생기기 전의 판은 지금 배율 · 글자 크기 — 그때는 글자 크기도 창을 키웠다) · zo = 그때의 모니터 배율 */
      var So = { k: was ? +was[0] : S.k, gf: Math.max(1, was ? +was[1] : S.fs) };
      var L0 = ids.map(function (id, i) {
        var o = S.w[id], zo = o.x == null ? 1 : had[i] ? zOld(o) : zNow(o);
        /* keep = 칸도 배율도 그대로인 위젯(배율이 바뀐 모니터의 위젯 때문에 옮기는 판) — 그 자리 그대로 */
        return { w: Math.round(wpx(So, o.size) * zo), h: Math.round(hpx(So, o.hs) * zo), cw: L[i].cw, ch: L[i].ch, x: o.x, y: o.y, zo: zo, keep: !cells && o.x != null && Math.abs(zo - zNow(o)) <= 0.001 };
      });
      if (S.gap !== G) tight(L0, DW, BOT, R); else if (wide) pull(L0, DW, BOT, R);
      if (cells || zs) recell(L0, mode, DW, BOT, R, unit(So), U0, !!was);
      L0.forEach(function (s, i) { L[i].x = s.x; L[i].y = s.y; });
    }
    S.gap = G; S.mg = M; S.cell = key;
    if (multi(R)) {
      var zm = R.map(function (g) { return [g.l, g.t, g.r, g.mb || g.b, zk(g)]; });
      if (zm.some(function (a) { return a[4] !== 1; })) S.zm = zm; else delete S.zm;
    }
    ids.forEach(function (id, i) { if (env.keep && id === env.keep) first = i; });
    return { P: arrange(L, mode, DW, BOT, first, R, U0), L: L, zNow: zNow, old: old };
  }
  /* 배율을 v 로 바꿔도 위젯끼리 안 겹치나 — 켜 둔 위젯을 그 배율로 놓아 본다(x = { W, H, regs, mon } 이 화면). 자리가 모자라는 배율은 설정 창에서 흐리게 · 못 고른다
     (2026-12-11 사용자 '배율이 커지면 위젯창끼리 겹쳐버리는데' → '추천대로 해') */
  function fits(S, v, x) {
    var T = clone(S), free = T.arr === 'free' || T.arr === 'grid', BOT = x.H - TASKBAR;
    var ids = T.order.filter(function (id) { var o = T.w[id]; return o.on && onMon(o, x.mon) && (!free || o.x != null); });
    T.k = v;
    var Q = seats(ids, T, x, ids.map(function (id) { return T.w[id].x != null; }));
    var B = Q.P.map(function (p, i) { var w = p.w || Q.L[i].w, h = p.h || Q.L[i].h; return { x: Math.max(0, Math.min(x.W - w, p.x)), y: Math.max(0, Math.min(BOT - h, p.y)), w: w, h: h }; });
    return !B.some(function (a, i) { return B.some(function (b, j) { return j > i && a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h; }); });
  }
  function layout(layer, S, env) {
    var els = [].filter.call(layer.children, function (el) { return S.w[el.dataset.id]; }), ids = els.map(function (el) { return el.dataset.id; }), DW = env.W, BOT = env.H - TASKBAR;
    /* 여러 모니터에 같이 뜨는 위젯('모두')은 자리가 하나뿐이다 — 이 모니터에 맞춰 옮긴 자리는 그리기만 하고 적지 않는다(작은 모니터에서 설정을 만져도 큰 모니터의 자리가 그대로) */
    var free = S.arr === 'free' || S.arr === 'grid', many = free && env.mon && env.mon.list.length > 1, had = ids.map(function (id) { return S.w[id].x != null; });
    els.forEach(function (el) { el.style.minHeight = ''; });
    /* 처음 놓는 위젯(자리 없음)은 빈자리부터 — 격자 · 자유 */
    if (free) els.forEach(function (el) { var o = S.w[el.dataset.id]; if (o.x != null) return; var p = spot(layer, S, env, el); o.x = p[0]; o.y = p[1]; });
    var Q = seats(ids, S, env, had), P = Q.P, L = Q.L, zNow = Q.zNow, old = Q.old;
    return els.map(function (el, i) {
      /* 크기 = 놓인 자리의 것(arrange). 자동 배치가 넘쳐 빈자리로 옮긴 위젯만 첫 칸 크기 */
      var o = S.w[el.dataset.id], w = P[i].w || L[i].w, h = P[i].h || L[i].h, z = zNow(P[i]);
      el.style.width = w + 'px'; el.style.height = h + 'px';
      /* 글자도 그 모니터 배율만큼(widgets.css .w 의 --z) — 크기(칸)와 같이 커져야 줄 수가 같다 */
      el.style.setProperty('--z', z !== 1 ? String(z) : '');
      /* 한 칸이 기준보다 조금 짧은 화면(NEAR)은 높이가 예전 값보다 1 ~ 2px 낮다 — 그만큼을 안쪽 아래 여백에서 덜어(widgets.css .w 의 --tight) 본문 높이를 예전과 같게 둔다.
         줄 수는 예전 높이에 맞춰 둔 것이라 2px 에도 한 줄이 빠졌다(노트북 28칸 · 높게 418px: 업무 요약 · IP 좁게) */
      el.style.setProperty('--tight', Math.max(0, Math.round(hpx(S, o.hs) * z) - h) + 'px');
      var x = Math.max(0, Math.min(DW - el.offsetWidth, P[i].x)), y = Math.max(0, Math.min(BOT - el.offsetHeight, P[i].y));
      if (!many || old || !had[i] || monOf(o, env.mon.list) !== 'all') { o.x = x; o.y = y; }
      el.style.left = x + 'px'; el.style.top = y + 'px';
      /* 높이를 정한 위젯은 넘치는 줄을 덜어 낸다(줄 높이를 맞춘 뒤에 — 늘어난 만큼 더 보인다) */
      if (el.classList.contains('fh')) fit(el, S);
      /* full = 이 글자 크기를 다 못 쓰고 제 한계에서 멈췄다(fit) */
      return { id: el.dataset.id, x: x, y: y, w: el.offsetWidth, h: el.offsetHeight, nh: h, row: P[i].row, low: L[i].low, cw: L[i].cw, ch: L[i].ch, full: !!el.style.getPropertyValue('--fit') };
    });
  }
  /* 고른 위젯의 손잡이 여덟 — 모양은 widgets.css '손잡이'. 잡는 자리는 손잡이가 아니라 가장자리 띠(edge) */
  var HDL = ['nw', 'ne', 'sw', 'se'].map(function (z) { return '<i class="hdl c h-' + z + '"></i>'; }).join('') + ['n', 's', 'e', 'w'].map(function (z) { return '<i class="hdl b h-' + z + '"></i>'; }).join('');
  /* 옮기기 손잡이 — 머리 줄의 옮기기를 켠 동안(env.bare) 위젯마다 가운데에. 여기만 잡히는 것이 아니라 위젯 어디든 잡힌다는 표시 */
  var GRIP = '<span class="grip"><span class="ms">' + icon('mv', BIC) + '</span></span>';
  /* 칩 안의 글을 세로 한가운데로 — 브라우저가 글의 밑줄 자리를 정수 px 로 내려 잡아 글이 위로 1px 남짓 치우친다(글자 크기마다 다르다).
     그려질 밑줄 자리를 미리 셈해, 한글의 가운데(Pretendard — 밑줄에서 글자 크기의 .36 위)가 칩 가운데에 오게 정수 px 만큼 옮긴다
     (2026-12-11 사용자 '+새일정 +새업무도 칩, 글자 중심이 안맞네'). 어긋나면 시험(tests/desk/accept/center.mjs)이 잡는다 */
  function mid(t, box) {
    var d = window.devicePixelRatio || 1, f = parseFloat(getComputedStyle(t).fontSize) * d, g = document.createRange(), b = box.getBoundingClientRect();
    g.selectNodeContents(t);
    t.style.top = Math.round((Math.round(b.top * d) + Math.round(b.bottom * d)) / 2 + f * 0.36 - Math.round(g.getBoundingClientRect().top * d + Math.round(f * 0.952))) / d + 'px';
  }
  function render(layer, S, feed, env) {
    var c = makeCtx(S, feed, env), first = true;
    layer.innerHTML = S.order.filter(function (id) { return S.w[id] && S.w[id].on && onMon(S.w[id], env.mon); }).map(function (id) {
      var o = S.w[id], t = o.type, xs = o.hs === 'xs', r, go = '';
      /* 자료 하나가 모양이 깨져 와도 그 위젯만 빈 상태로 — 전에는 판 전체가 안 그려졌다 (2026-12-04 고도화) */
      try { r = BODY[t](o, c); } catch (e) { r = { cnt: '', html: '<div class="none">자료를 읽지 못했어요</div>' }; }
      if (S.link) go = env.edit ? '<span class="ms go">' + bic('go') + '</span>' : '<a class="ms go" href="' + (env.portal || '') + W[t].path + '" target="_blank" rel="noopener" title="포털에서 열기">' + bic('go') + '</a>';
      /* 새 일정 · 새 업무 — 포털의 새 일정 창 · 새 업무 칸을 바로 연다(?new=1). 바탕화면에서는 한글을 칠 수 없어 여기서 적지는 못한다 */
      var nw = t === 'cal' ? '새 일정' : t === 'work' ? '새 업무' : '', np = '<span class="ms">' + icon('add', BIC) + '</span><b>' + nw + '</b>';
      var add = nw && S.link ? (env.edit ? '<span class="add pl">' + np + '</span>' : '<a class="add pl" href="' + (env.portal || '') + W[t].path + '?new=1" target="_blank" rel="noopener" title="' + nw + '">' + np + '</a>')
        : t === 'rule' ? '<span class="ms add"' + (env.edit ? '' : ' data-rk="1"') + '>' + bic('search', 1.45) + '</span>' : '';
      /* 옮기기 · 크기 단추(env.mv) — 설정 창 없이 잡아 옮긴다. 누르는 것은 바탕화면 판(index.html)이 받는다. 제목 줄이 없으면 톱니 옆에 뜬다.
         그림은 점 여섯 개(끌기 손잡이) — 네 방향 화살표는 바로 옆 톱니와 비슷해 보였다(2026-12-10 사용자 '화살표십자가랑 설정 버튼이 비슷해보여' → '추천대로 해') */
      var sel = env.edit && id === env.sel, pos = 0;
      /* 제목 줄이 없는 위젯의 모서리 단추 — 오른쪽 끝에서 몇째(--n · index.html '.w > .tn-c') */
      function nth() { return S.head && !xs ? '' : ' style="--n:' + pos++ + '"'; }
      /* 닫기(끄기) — 톱니 오른쪽, 줄의 맨 끝. 켠 위젯이 하나뿐이면 없다(다 닫으면 설정을 열 톱니가 남지 않는다). 다시 켜기는 설정 창의 스위치
         (2026-12-11 사용자 '열려있는 위젯창에서 해당 창을 닫을수있는 버튼도 있으면 좋겠다') */
      var off = !env.gear || (env.rz && !(S.head && !xs)) || onCount(S) < 2 ? '' : '<span class="ms tn-off" title="닫기"' + nth() + '>' + bic('off') + '</span>';
      /* ✕ 를 누르면 그 위젯 위에 한 번 묻는다(env.ask = 묻는 위젯 — 누르는 것은 index.html askOpen) (2026-12-11 사용자 'x로 닫으려하면 한번 물어봐줘') */
      var ask = off && env.ask === id ? '<div class="ask"><span>' + (xs && o.size === 's' ? '' : W[t].name + ' 위젯을 ') + '닫을까요?</span><div><button type="button" data-ask="0"><b>취소</b></button><button type="button" data-ask="1" class="go1"><b>닫기</b></button></div></div>' : '';
      /* 설정 톱니(env.gear — 바탕화면 판만 · env.cog = 설정 창이 떠 있는 위젯) — 제목 줄 오른쪽 끝, 옮기기 옆에 늘 보인다
         (2026-12-08 사용자 '꼭지점에 있어서 누르기 쉽지않다 · 까딱하면 바탕화면으로 나가 다시 사라진다' — 전엔 위젯 오른쪽 위 모서리 밖에, 올렸을 때만 떴다).
         제목 줄이 없는 위젯은 전처럼 위 가장자리에 걸쳐 뜬다 — 끝을 잡고 크기를 바꾸는 중(env.rz)에는 뺀다 */
      /* 켜진 표시는 두 단계 — on = 켜져 있다(설정 창이 떠 있다 · 옮기는 중이다 — 위젯마다), me = 그 가운데 지금 이 위젯
         (2026-12-11 사용자 '켜져있다는 표시와 현재창에 해당된다는 표시 두단계로 · 이동버튼과 설정버튼 둘다') */
      var cog = id === env.cog, gear = !env.gear || (env.rz && !(S.head && !xs)) ? '' : '<span class="ms tn-gear' + (env.tune ? ' on' : '') + (cog ? ' me' : '') + '" title="' + (cog && !env.far ? '설정 닫기' : '설정') + '"' + nth() + '>' + bic('gear') + '</span>';
      var mv = !env.mv ? '' : '<span class="ms ' + (S.head && !xs ? 'mv' : 'tn-mv mv') + (env.bare ? ' on' + (id === env.sel ? ' me' : '') : '') + '" title="옮기기 · 크기"' + nth() + '>' + bic('mv') + '</span>';
      /* 포털에서 열기는 이름 바로 옆 · 머리 글(cnt)은 달라진 상태를 알리는 말만(확인 멈춤 · 최근 개정) — 늘 같은 건수는 걷었다
         (2026-12-08 사용자 '바로가기버튼은 메뉴명 바로 오른쪽에 · 전체19종, 12월17건, 진행중7건, 자리7곳은 위젯에서 아무쓸데없는 정보') */
      var hd = S.head && !xs ? '<div class="hd"><span class="ms">' + icon(t) + '</span><span class="nm">' + W[t].name + '</span>' + go + '<i class="sp"></i>' + (r.cnt ? '<span class="cnt' + (r.al ? ' al' : '') + '"' + (r.cs ? ' data-s="' + esc(r.cs) + '"' : '') + ' title="' + esc(r.cnt) + '">' + r.cnt + '</span>' : '') + add + mv + gear + off + '</div>' : '';
      var note = first && env.note && !xs ? '<div class="more">' + env.note + '</div>' : '';
      if (!xs) first = false;
      /* 제목 줄을 끄면 거기 있던 포털 열기 · 새 일정/새 업무 · 규정 찾기도 옮기기 · 톱니처럼 위 가장자리에 걸쳐 뜬다 — 왼쪽부터 제목 줄과 같은 차례(열기 · 새로 · 옮기기 · 톱니),
         자리(--n)는 오른쪽 끝에서 몇째인가(2026-12-09 사용자 '제목줄을 끄면 바로가기버튼과 새일정/새업무 버튼이 사라져버린다 · 십자화살표 설정 버튼처럼 모서리에 호버형식으로').
         바탕화면 판만(env.gear) · 규정 '검색만' 한 줄 판은 줄 자체가 찾기라 뺀다(IP '숫자만'은 제목 줄이 없으니 포털 열기를 여기에) · 조절 중(env.edit)에는 눌리지 않는 그림만 */
      var cn = '';
      if (!hd && !(xs && t === 'rule') && env.gear) {
        var n = pos, url = (env.portal || '') + W[t].path;
        var cb = function (cls, ic, tip, href, more) {
          return (href && !env.edit ? '<a href="' + href + '" target="_blank" rel="noopener"' : '<span') + ' class="ms tn-c ' + cls + '" style="--n:' + n++ + '" title="' + tip + '"' + (env.edit ? '' : more || '') + '>' + bic(ic) + (href && !env.edit ? '</a>' : '</span>');
        };
        var cadd = nw && S.link ? cb('tn-new', 'add', nw, url + '?new=1') : t === 'rule' ? cb('tn-new', 'search', '규정 찾기', '', ' data-rk="1"') : '';
        cn = (S.link ? cb('tn-go', 'go', '포털에서 열기', url) : '') + cadd;
      }
      return '<div class="w sz-' + o.size + ' hs-' + o.hs + ' fh' + (sel ? ' sel' : '') + (env.bare ? ' held' : '') + '" data-id="' + id + '" style="width:' + wpx(S, o.size) + 'px;height:' + hpx(S, o.hs) + 'px">' + hd + '<div class="bd">' + r.html + note + '</div>' + (hd ? '' : cn + mv + gear + off) + (sel ? HDL : '') + (env.bare ? GRIP : '') + ask + '</div>';
    }).join('');
    var R = layout(layer, S, env);
    [].forEach.call(layer.querySelectorAll('.hd .add.pl b, .ask button b'), function (t) { mid(t, t.parentNode); });
    return R;
  }
  /* 위젯 대신 안내 한 장(열쇠 없음 · 끊김 · 불러오는 중) — 오른쪽 위 */
  function message(layer, S, env, text) {
    layer.innerHTML = '<div class="w sz-m" style="width:' + wpx(S, 'm') + 'px"><div class="msg">' + text + '</div></div>';
    var el = layer.firstChild, x = Math.max(0, env.W - M - el.offsetWidth);
    el.style.left = x + 'px'; el.style.top = M + 'px';
    return [{ id: '', x: x, y: M, w: el.offsetWidth, h: el.offsetHeight }];
  }

  /* ── 설정 창(#tn) ── 바탕화면의 톱니(index.html)와 꾸미기 주소(edit.html)가 같은 창을 쓴다
     (2026-12-07 사용자 '꾸미기 주소에서 할 수 있는 걸 위젯 설정에서도 그대로 · 두 곳 어디서나 비슷한 감각 · 디자인도 통일').
     모양은 톱니 창 쪽을 따른다 — 바탕화면(Lively)은 굴림 · 끄는 손잡이가 안 되어 한 화면에 다 들어가는 누르는 단추여야 한다.
     panel = 그리기(창 안의 HTML), tune = 눌린 단추를 값에 반영. 창을 놓는 자리 · 저장 · 글자 치기는 부르는 쪽 일이다.
     P = 창 상태 { sec 오른쪽에 펼친 것(위젯 id | 'add' 위젯 추가 | 'mon' 모니터(모니터마다 판을 따로 띄운 PC 만) | 'lay' 배치 · 크기 | 'look' 모양 | 'pc' 이 PC), ask '처음 상태로'를 한 번 더 묻는 중 }
     x = { W, H 화면 크기 · rects 놓인 위젯들 · can · msg 머리 줄 글(bad 면 빨강) · screen 이 PC 화면 크기(모르면 null) · label 이 PC 의 처음 이름 · mon 모니터들({ me, list, go 그림의 모니터를 누를 수 있나 } — 하나뿐이거나 모르면 null),
           web 꾸미기 주소(진짜 입력 칸 · 키보드로 누르기) · pcs · pc 연결된 PC 들(둘 이상이면 고르기 · 가져오기) · icons 미리보기의 예시 아이콘,
           front 맨 앞 창으로 띄울 수 있는 바탕화면 · nokey 글쇠가 안 오는 바탕화면 · ed 바탕화면에서 치는 중인 칸 { f: 'tag' | 'name', text, han 한/영(없으면 null) } } */
  /* 고를 주제 — 처음 주제 넷(뺐다가 도로 넣을 수 있게) + 원내 규정 이름 · 조문에 자주 나오는 낱말(docs/gist-rules 에서 세어 고름) */
  var SUG = RULE_TAGS.concat(['출장', '휴가', '복무', '인사', '채용', '평가', '급여', '수당', '계약', '물품', '자산', '예산', '회계', '연구비', '회의비', '안전', '시설', '감사', '위임전결', '외부강의']);
  var BGC = ['#20304f', '#12151b', '#2b303a', '#143a3c', '#1d3a26', '#35254a', '#46242f', '#4a3a22', '#8e98a8'];
  /* '모니터'는 고를 것이 있을 때만 — Lively '복제'로 모니터마다 판을 따로 띄운 PC(x.mon 의 모니터가 둘 이상). 모니터가 하나이거나 '확장'이면 Lively 에서 할 일을 적은 안내 글만 있던 칸이라 걷었다 —
     그 안내는 포털 안내(움직이는 매뉴얼 '다른 모니터로')가 한다 (2026-12-09 사용자 '설정의 모니터는 꺼도되겠다. 포털설정의 매뉴얼로 대체한다') */
  var SECS = [['mon', 'desktop_windows', '모니터'], ['lay', 'dashboard', '배치 · 크기'], ['look', 'palette', '모양'], ['pc', 'computer', '이 PC']];
  function secs(x) { var many = x.mon && x.mon.list.length > 1; return SECS.filter(function (a) { return a[0] !== 'mon' || many; }); }
  function types(can) { return TYPES.filter(function (t) { return (t !== 'ip' && t !== 'todo') || (can && can[t]); }); }
  function onCount(S) { return S.order.filter(function (i) { return S.w[i].on; }).length; }
  /* '위젯 추가'로 하나 더 놓을 때의 보기 — 그 종류가 아직 안 쓰는 첫 보기(다 쓰고 있으면 처음 보기). 단추에 적는 이름과 실제로 더하는 것이 이 값을 같이 쓴다 */
  function addView(S, t) {
    var used = S.order.filter(function (i) { return S.w[i].type === t; }).map(function (i) { return S.w[i].view; });
    return W[t].views.map(function (a) { return a[0]; }).filter(function (a) { return used.indexOf(a) < 0; })[0] || NEW[t].view;
  }
  function nameIn(list, v) { var f = list.filter(function (a) { return String(a[0]) === String(v); })[0]; return f ? f[1] : ''; }
  function pct(a, b) { return (a / b * 100).toFixed(2) + '%'; }
  /* 배치 미리보기에서 격자 · 자유 이동은 지금 자리 대신 흩어 둔 자리로 그 느낌만(2026-12-04 사용자 '미리보기 창들이 우측 정렬돼 있다 — 자유는 아무 데나 두고 정렬 안 됨 · 격자는 아무 데나 두되 격자에 맞게').
     같은 흩은 자리를 자유는 그대로, 격자는 실제 규칙(settle)대로 격자 줄에 붙여 그린다. 흩을 자리는 화면 비율로 — 앞 위젯과 겹치면 다음 자리를 써 본다 */
  var SCAT = [[.88, .05], [.2, .13], [.57, .38], [.06, .7], [.8, .8], [.4, .92], [.3, .55], [.68, .22], [.97, .5], [.14, .9]];
  function scatter(L, DW, bot) {
    var put = [];
    function spot(a, s) { return { w: s.w, h: s.h, cw: s.cw, ch: s.ch, low: s.low, x: Math.round(M + a[0] * Math.max(0, DW - 2 * M - s.w)), y: Math.round(M + a[1] * Math.max(0, bot - 2 * M - s.h)) }; }
    return L.map(function (s, i) {
      var at = null, j, c;
      for (j = 0; j < SCAT.length && !at; j++) {
        c = spot(SCAT[(i + j) % SCAT.length], s);
        if (!put.some(function (r) { return c.x < r.x + r.w + G && c.x + s.w + G > r.x && c.y < r.y + r.h + G && c.y + s.h + G > r.y; })) at = c;
      }
      at = at || spot(SCAT[i % SCAT.length], s);
      put.push(at); return at;
    });
  }
  function panel(S, P, x) {
    var SX = secs(x);
    if (!S.w[P.sec] && P.sec !== 'add' && !SX.some(function (a) { return a[0] === P.sec; })) P.sec = listOrder(S)[0];
    var o = S.w[P.sec], onN = onCount(S), tab = x.web ? ' tabindex="0"' : '', p = '', h;
    function seg(act, opts, cur, wrap, id) {
      return '<div class="tn-seg' + (wrap ? ' wrap' : opts.length > 4 ? ' n5' : '') + '">' + opts.map(function (a) {
        var on = String(a[0]) === String(cur);
        return '<button type="button" data-act="' + act + '" data-v="' + a[0] + '"' + (id ? ' data-id="' + id + '"' : '') + ' aria-pressed="' + on + '"' + (on ? ' class="on"' : '') + '>' + esc(a[1]) + '</button>';
      }).join('') + '</div>';
    }
    function row(label, inner, cls, tip) { return '<div class="tn-row' + (cls ? ' ' + cls : '') + '"><label' + (tip ? ' title="' + esc(tip) + '"' : '') + '>' + label + '</label>' + inner + '</div>'; }
    function sw(act, on, id, dis) {
      return '<span class="tn-sw' + (on ? ' on' : '') + (dis ? ' dis' : '') + '" role="switch" aria-checked="' + !!on + '"' + (dis ? ' aria-disabled="true"' : tab) + ' data-act="' + act + '"' + (id ? ' data-id="' + id + '"' : '') + '></span>';
    }
    /* 불투명도 · 배경 흐림 — 누르는 칸 줄(누른 칸까지 켜짐 · 오른쪽 수 = 지금 값). 예전에 칸 사이 값으로 맞춰 둔 것도 그대로 보인다 */
    function lvl(label, key, min, max, step, dis) {
      var b = '';
      for (var v = min; v <= max; v += step) b += '<button type="button" data-act="lvl" data-k="' + key + '" data-v="' + v + '" aria-label="' + label + ' ' + v + '"' + (dis ? ' disabled' : '') + (v <= S[key] ? ' class="on"' : '') + '></button>';
      return row(label, '<div class="tn-rng"><div class="tn-lvl">' + b + '</div><output>' + S[key] + '</output></div>', dis ? 'dis' : '');
    }
    /* 단계 슬라이더 — 칸마다 위에 그 단계의 그림(pv), 아래에 줄과 점(고른 칸 = 손잡이 · 그 앞 칸까지 줄이 켜진다). 칸은 단추라 눌러도 되고, 누른 채 옆으로 움직여도 고른다(sldStart · sldAt).
       지금 값이 단계에 없으면(손으로 넣은 옛 값) 가장 가까운 칸. 이름은 올리면 뜨는 글로만 */
    /* no(값) = 못 고르는 칸(흐리게 — 값을 안 적어 눌러도 · 끌어도 안 잡힌다) */
    function sld(act, opts, cur, pv, no) {
      var at = 0; opts.forEach(function (a, i) { if (Math.abs(a[0] - cur) < Math.abs(opts[at][0] - cur)) at = i; });
      return '<div class="tn-sld" data-sl="' + act + '">' + opts.map(function (a, i) {
        if (no && i !== at && no(a[0])) return '<button type="button" class="no' + (i < at ? ' lo' : '') + '" aria-disabled="true" title="자리가 모자라 선택할 수 없어요">' + pv(a[0]) + '</button>';
        return '<button type="button" data-act="' + act + '" data-v="' + a[0] + '" aria-pressed="' + (i === at) + '" aria-label="' + a[1] + '" title="' + a[1] + '"' + (i === at ? ' class="on"' : i < at ? ' class="lo"' : '') + '>' + pv(a[0]) + '</button>';
      }).join('') + '</div>';
    }
    /* 고르는 단추마다 작은 미리보기 */
    function tiles(label, act, opts, cur, pv, cols) {
      return '<div class="tn-blk"><label>' + label + '</label><div class="tn-tiles" style="grid-template-columns:repeat(' + (cols || opts.length) + ',minmax(0,1fr))">' + opts.map(function (a) {
        var on = String(a[0]) === String(cur);
        return '<button type="button" data-act="' + act + '" data-v="' + a[0] + '" aria-pressed="' + on + '"' + (on ? ' class="on"' : '') + '>' + pv(a[0]) + '<span>' + a[1] + '</span></button>';
      }).join('') + '</div></div>';
    }
    function dots(act, list, cur) {
      return list.map(function (c) { return '<span data-act="' + act + '" data-v="' + c[0] + '" role="button" aria-pressed="' + (c[0] === cur) + '"' + (c[1] ? ' title="' + c[1] + '" aria-label="' + c[1] + '"' : '') + tab + (c[0] === cur ? ' class="on"' : '') + ' style="background:' + c[0] + '"></span>'; }).join('');
    }
    /* 배치 미리보기 — 지금 켜 둔 위젯을 그 배치로 놓으면(실제 배치 규칙 그대로) */
    function scr(arr) {
      var bot = x.H - TASKBAR, L = x.rects.map(function (r) { return { w: r.w, h: r.nh || r.h, x: r.x, y: r.y, low: r.low, cw: r.cw, ch: r.ch }; });
      if (arr === 'grid' || arr === 'free') L = scatter(L, x.W, bot);
      var A = arrange(L, arr, x.W, bot, -1, null, unit(S));
      return '<i class="pv scr' + (arr === 'grid' ? ' gr' : '') + '" style="aspect-ratio:' + x.W + ' / ' + x.H + '">' + L.map(function (s, i) {
        var sw = A[i].w || s.w, sh = A[i].h || s.h, sx = Math.max(0, Math.min(x.W - sw, A[i].x)), sy = Math.max(0, Math.min(bot - sh, A[i].y));
        return '<b style="left:' + pct(sx, x.W) + ';top:' + pct(sy, x.H) + ';width:' + pct(sw, x.W) + ';height:' + pct(sh, x.H) + '"></b>';
      }).join('') + '<u style="height:' + pct(TASKBAR, x.H) + '"></u></i>';
    }
    /* 디자인 미리보기 — 위젯 한 장(불투명도는 그 디자인의 처음 값) · 지금 모서리 · 강조색 */
    function card(theme) {
      return '<i class="pv th"><b class="card t-' + theme + '" style="border-radius:' + (S.r / 14 * 0.42).toFixed(2) + 'em' + (ALPHA0[theme] ? ';--a:' + ALPHA0[theme] / 100 : '') + ';--ac:' + acEff({ theme: theme }, S.ac) + '"><s></s><s></s><s></s></b></i>';
    }
    /* 모서리 미리보기 — 귀퉁이를 크게(둥근 정도는 실제와 같은 비율) */
    function corner(r) { return '<i class="pv cr"><b style="border-radius:' + (r * 0.09).toFixed(2) + 'em"></b></i>'; }
    /* 글 칸 — 꾸미기 주소는 진짜 입력 칸, 바탕화면은 누르면 커서가 깜빡이는 칸(글쇠는 판이 받아 text 로 준다 — index.html '글자 치기') */
    function field(f, cls, val, ph, max) {
      if (x.web) return '<input class="tn-in ' + cls + '" data-f="' + f + '" maxlength="' + max + '" value="' + esc(val) + '" placeholder="' + esc(ph) + '" autocomplete="off" spellcheck="false">';
      var e = x.ed && x.ed.f === f ? x.ed : null, t = e ? e.text : val;
      return '<span class="tn-in ' + cls + (e ? ' on' : '') + '" data-act="ed" data-v="' + f + '"' + (x.nokey ? ' title="Lively 설정의 배경화면 입력이 키보드일 때 입력할 수 있어요"' : '') + '>' + (t || e ? '<b>' + esc(t) + '</b>' : '<em>' + esc(ph) + '</em>') + (e ? '<u></u>' : '') + '</span>'
        + (e && e.han != null ? '<button type="button" class="tn-han" data-act="han">' + (e.han ? '한' : 'A') + '</button>' : '');
    }
    /* 위젯 이름 — 같은 위젯이 둘이면 보기 이름(보기도 같으면 번호까지)을 붙여 가른다 */
    function wname(id) {
      var a = S.w[id], v = viewOf(S, a), same = S.order.filter(function (i) { return S.w[i].type === a.type; }), twin = same.filter(function (i) { return viewOf(S, S.w[i]) === v; });
      return W[a.type].name + (same.length > 1 ? ' · ' + nameIn(W[a.type].views, v) + (twin.length > 1 ? ' ' + (twin.indexOf(id) + 1) : '') : '');
    }
    /* 모니터 그림 — 실제로 놓인 대로(왼쪽부터 1 · 2 · 3), 강조한 것이 지금 보는 모니터 */
    function monMap(L) {
      var x0 = Math.min.apply(null, L.map(function (m) { return m.x; })), y0 = Math.min.apply(null, L.map(function (m) { return m.y; }));
      var w = Math.max.apply(null, L.map(function (m) { return m.x + m.w; })) - x0, hh = Math.max.apply(null, L.map(function (m) { return m.y + m.h; })) - y0, tag = x.mon.go ? 'button' : 'span';
      return '<div class="tn-mons" style="aspect-ratio:' + w + ' / ' + hh + ';width:min(100%, ' + (9.5 * w / hh).toFixed(2) + 'em)">' + L.map(function (m, i) {
        var me = m.id === x.mon.me;
        return '<' + tag + (x.mon.go ? ' type="button" data-act="mview" data-v="' + m.id + '" aria-pressed="' + me + '"' : '') + (me ? ' class="on"' : '') + ' title="' + m.w + ' × ' + m.h + '" style="left:' + pct(m.x - x0, w) + ';top:' + pct(m.y - y0, hh) + ';width:' + pct(m.w, w) + ';height:' + pct(m.h, hh) + '"><b>' + (i + 1) + '</b></' + tag + '>';
      }).join('') + '</div>';
    }
    h = '<div class="tn-hd"><b>위젯 설정</b><span class="tn-st' + (x.bad ? ' bad' : '') + '">' + esc(x.msg || '') + '</span>' + (x.front ? '<button type="button" class="tn-x" data-act="front" title="맨 앞 창으로" aria-label="맨 앞 창으로"><span class="ms">open_in_new</span></button>' : '') + '<button type="button" class="tn-x" data-act="close" aria-label="닫기"><span class="ms">close</span></button></div>';
    /* 더한 위젯은 줄에 올리면 지우기가 나온다. 마지막 남은 하나는 끄지도 지우지도 못한다 — 바탕화면에서 다시 켤 길이 없어진다 */
    h += '<div class="tn-bd"><div class="tn-nav">' + listOrder(S).map(function (id) {
      var a = S.w[id], lone = a.on && onN < 2;
      return '<div class="tn-it' + (P.sec === id ? ' on' : '') + (a.on ? '' : ' off') + '" data-act="sec" data-v="' + id + '"' + tab + '><span class="ms">' + icon(a.type) + '</span><b>' + wname(id) + '</b>'
        + (id !== a.type && !lone ? '<span class="ms x" role="button" aria-label="이 위젯 삭제" title="삭제" data-act="del" data-v="' + id + '"' + tab + '>close</span>' : '') + sw('tog', a.on, id, lone) + '</div>';
    }).join('') + '<div class="tn-it' + (P.sec === 'add' ? ' on' : '') + '" data-act="sec" data-v="add"' + tab + '><span class="ms">add</span><b>위젯 추가</b></div><div class="tn-sep"></div>' + SX.map(function (a) {
      return '<div class="tn-it' + (P.sec === a[0] ? ' on' : '') + '" data-act="sec" data-v="' + a[0] + '"' + tab + '><span class="ms">' + a[1] + '</span><b>' + a[2] + '</b></div>';
    }).join('') + '</div>';
    if (o) {
      /* 규정 '검색만' · IP '숫자만'(한 줄 — 값은 높이 xs · BAR)은 보기 줄에서 고른다. 고르면 높이 줄은 못 누른다 — 높이가 한 줄로 정해진다
         (2026-12-09 사용자 '검색만 이 보기탭에 가야할것같아. 검색만 누르면 높이부분은 비활성화' — 전: 높이 줄의 맨 앞 칸) */
      var t = o.type, vw = viewOf(S, o), bar = o.hs === 'xs', views = BAR[t] ? W[t].views.concat([['xs', BAR[t]]]) : W[t].views;
      p += row('너비', seg('w.size', SIZES, o.size)) + row('높이', bar ? seg('w.hs', HSIZES, '').replace(/<button /g, '<button disabled ') : seg('w.hs', BAR[t] ? HSIZES : hsizes(t), o.hs), bar ? 'dis' : '');
      if (views.length > 1) p += row('보기', seg('w.view', views, bar ? 'xs' : vw));
      if (t === 'cal') p += row('공통 일정', sw('w.common', o.common), 'wide') + row('팀원 일정', sw('w.team', o.team), 'wide') + row('연차 · 개인 일정 가리기', sw('w.mask', o.mask), 'wide');
      if (t === 'meal') p += row('식당', seg('w.pl', [['all', '모두'], ['1', '제1학생식당'], ['2', '제2학생식당']], o.pl));
      if (t === 'work') p += row('범위', seg('w.scope', [['mine', '내 업무만'], ['all', '센터 공통 포함']], o.scope));
      /* 규정 주제 — 이 PC 의 모든 규정 위젯이 같이 쓴다(8개까지). '주제 추가'를 누르면 고를 주제(SUG — 아직 안 넣은 것)와 쳐서 넣는 칸이 그 아래 펼쳐진다
         (2026-12-09 사용자 '+주제 누르면 … 아예 새로 써야해서 당황스러움 · 추천 탭부분을 모두 삭제하고 +주제 누르면 나와서 고르게' — 전: 쳐서 넣는 칸 + 그 아래 '추천' 줄) */
      if (t === 'rule' && !bar && vw !== 'recent') {
        var full = S.rtags.length >= 8, pk = P.pick && !full;
        p += row('주제', '<div class="tn-tgw"><div class="tn-tags">' + S.rtags.map(function (g, i) { return '<span class="tg">' + esc(g) + '<button type="button" data-act="tagdel" data-v="' + i + '" aria-label="빼기"><span class="ms">close</span></button></span>'; }).join('')
          + (full ? '' : '<button type="button" class="tn-add' + (pk ? ' on' : '') + '" data-act="tagpick" aria-expanded="' + !!pk + '"><span class="ms">add</span>주제</button>') + '</div>'
          + (pk ? '<div class="tn-tags pk">' + SUG.filter(function (g) { return S.rtags.indexOf(g) < 0; }).map(function (g) { return '<button type="button" data-act="tagadd" data-v="' + g + '">' + g + '</button>'; }).join('') + field('tag', 'tag', '', '직접 입력', 12) + '</div>' : '') + '</div>', 'top');
      }
      /* 꺼 둔 위젯의 설정은 흐리게(켜야 바꿀 수 있다) — 키보드로도 닿지 않게 */
      if (!o.on) p = p.replace(/<(button|input) /g, '<$1 disabled ').replace(/ tabindex="0"/g, '');
    } else if (P.sec === 'add') {
      /* 단추에 더해질 것을 적는다 — 켜 둔 위젯은 하나 더 놓일 보기(이름 아래 줄 · 왼쪽 목록에 붙을 이름과 같다), 꺼 둔 위젯은 그 위젯을 켠다(이름만)
         (2026-12-10 사용자 '위젯추가에는 왜 이미 있는메뉴가 또나와?' → '붙여 줘' — 전: 종류 이름만 적혀 왼쪽 목록과 같은 것이 또 나온 것처럼 보였다) */
      p += '<div class="tn-pick">' + types(x.can).map(function (g) {
        var a = S.w[g], v = addView(S, g), twin = S.order.filter(function (i) { return S.w[i].type === g && S.w[i].view === v; }).length;
        var nm = a && !a.on ? wname(g).split(' · ') : [W[g].name, nameIn(W[g].views, v) + (twin ? ' ' + (twin + 1) : '')];
        return '<button type="button" data-act="add" data-v="' + g + '"><span class="ms">' + icon(g) + '</span>' + nm[0] + (nm[1] ? '<em>' + nm[1] + '</em>' : '') + '</button>';
      }).join('') + '</div>';
    } else if (P.sec === 'mon') {
      var ML = monitors(x.mon.list);
      p += monMap(ML) + listOrder(S).filter(function (i) { return S.w[i].on; }).map(function (i) {
        return row('<span class="ms">' + icon(S.w[i].type) + '</span>' + wname(i), seg('mon', [['all', '모두']].concat(ML.map(function (a, n) { return [a.id, n + 1]; })), monOf(S.w[i], x.mon.list), false, i), 'mon');
      }).join('');
    } else if (P.sec === 'lay') {
      p += tiles('배치', 'arr', ARRS, S.arr, scr, 3);
      /* 크기는 이름('아주 작게' …) 대신 그 크기의 그림으로 — 전체 크기 = 위젯 판 · 글자 크기 = '가'(실제 비율 그대로), 줄 위의 점을 누르거나 끌어 고른다
         (2026-12-09 사용자 "직관적이지 않으니 한글 '가'의 크기를 작게에서 크게까지 나눠주고 슬라이더로 · 전체크기도 5단계로 나눠서 상징성있는걸로 두고 슬라이더로").
         배율은 점 아래에 값(%)도 — 이름이 '배율'이라 몇 배인지가 보여야 읽힌다 (2026-12-10 '배율로 바꿔').
         글자 크기도 점 아래에 실제 크기(px — 배율 × 글자 크기)를 — 배율을 올리면 글자가 커지는데 이 줄은 그대로라 '직관적이지 않아' (2026-12-11 사용자 → '추천대로 해') */
      p += row('배율', sld('k', KS, S.k, function (v) { return '<i class="wg" style="font-size:' + v + 'em"></i><b>' + Math.round(v * 100) + '%</b>'; }, function (v) { return !fits(S, v, x); }), 'sl')
        + row('글자 크기', sld('fs', FSS, S.fs, function (v) { return '<i class="ga" style="font-size:' + v + 'em">가</i><b>' + Math.round(14 * v * S.k) + '</b>'; }, function (v) { return v > S.fs && x.rects.length && x.rects.every(function (r) { return r.full; }); }), 'sl');
    } else if (P.sec === 'look') {
      p += tiles('디자인', 'theme', THEMES, S.theme, card);
      p += tiles('모서리', 'r', [[4, '각지게'], [14, '둥글게'], [24, '많이 둥글게']], S.r, corner);
      /* 점은 고르는 색 그대로 — 설정 창은 판 디자인과 상관없이 늘 어두워, 밝은 판에서 흰색을 어둡게 바꿔 칠하면 창 바탕에 묻혔다 (2026-12-04 고도화) */
      p += row('강조색', '<div class="tn-dots">' + dots('ac', ACS, S.ac) + '</div>');
      p += lvl('불투명도', 'alpha', 20, 100, 10, S.theme === 'line' || S.theme === 'bare');
      p += lvl('배경 흐림', 'blur', 0, 40, 5, S.theme !== 'glass');
      p += row('바탕', seg('bg', [['photo', '사진'], ['black', '검정'], ['color', '색']], S.bg), '', '사진 = Lively 의 바탕화면 사진에서 고른 사진(안 골랐으면 검정)');
      /* 늘어놓은 색에 없는 색을 쓰고 있으면 그 색도 점 하나로 — 꾸미기 주소에서는 아무 색이나 고르는 점이 그 몫까지 한다(한 줄에 10개) */
      if (S.bg === 'color') p += row('바탕색', '<div class="tn-dots bgc">' + dots('bgc', (x.web || BGC.indexOf(S.bgc) >= 0 ? [] : [S.bgc]).concat(BGC).map(function (c) { return [c]; }), S.bgc) + (x.web ? '<input type="color" data-f="bgc"' + (BGC.indexOf(S.bgc) < 0 ? ' class="on"' : '') + ' value="' + S.bgc + '" aria-label="다른 색" title="다른 색">' : '') + '</div>');
      p += row('제목 줄', sw('head', S.head), 'wide') + row('<span class="ms" style="font-size:1.1em;vertical-align:-.12em">open_in_new</span> 눌러 포털 열기', sw('link', S.link), 'wide', '바탕화면 아이콘이 가끔 안 눌리면 Lively 설정의 배경화면 입력을 끄고 이 스위치도 꺼 주세요');
    } else {
      var many = x.pcs && x.pcs.length > 1;
      if (many) p += row('PC', seg('pc', x.pcs, x.pc, true));
      p += row('이름', '<div class="tn-nm">' + field('name', 'nm', S.name || '', x.label || '이 PC', 20) + '</div>') + row('화면', '<span class="tn-val">' + (x.screen ? x.screen.w + ' × ' + x.screen.h : '연결 전') + '</span>');
      if (many) p += row('가져오기', '<div class="tn-tags">' + x.pcs.filter(function (a) { return String(a[0]) !== String(x.pc); }).map(function (a) { return '<button type="button" data-act="import" data-v="' + a[0] + '">' + esc(a[1]) + '</button>'; }).join('') + '</div>', 'top');
      if (x.icons != null) p += row('예시 아이콘', sw('icons', x.icons), 'wide');
      p += '<div class="tn-rst">' + (P.ask ? '<button type="button" data-act="no">취소</button><button type="button" class="bad" data-act="reset">되돌리기</button>' : '<button type="button" data-act="ask">처음 상태로</button>') + '</div>';
    }
    return h + '<div class="tn-pane' + (o && !o.on ? ' dis' : '') + '">' + p + '</div></div>';
  }
  /* '격자 이동' 미리보기 바탕에 격자 줄(2026-12-03 사용자 '배경에 그리드를 새겨줘') — 실제처럼 양쪽 여백 사이를 고르게 나눈다(한 걸음 ≈ GX · GY — settle 의 lines.
     줄이 여백에서 시작해 여백에서 끝난다), 너무 촘촘하면(7px 아래) 칸 수를 줄여서. 창을 그려 넣은 뒤(칸 크기를 잴 수 있을 때) 부른다 */
  function panelGrid(el, DW, S) {
    var gr = el.querySelector('.pv.scr.gr'); if (!gr) return;
    var gf = gr.offsetWidth / DW, m = M * gf, uw = gr.offsetWidth - 2 * m, uh = gr.offsetHeight - TASKBAR * gf - 2 * m;
    /* 실제 칸(위 '칸')과 같은 줄 — 가로는 한 칸, 세로는 두 반 칸(= 한 줄)마다. 걸음 = (여백 사이 + 사이 G) ÷ 칸 수 */
    var U = S ? unit(S) : { bx: GX, by: GY / 2 }, g = G * gf, px = (uw + g) / Math.max(1, Math.round((uw + g) / (U.bx * gf))), py = 2 * (uh + g) / Math.max(1, Math.round((uh + g) / (U.by * gf)));
    while (px < 7) px *= 2;
    while (py < 7) py *= 2;
    gr.style.backgroundSize = px.toFixed(3) + 'px ' + py.toFixed(3) + 'px'; gr.style.backgroundPosition = m.toFixed(2) + 'px ' + m.toFixed(2) + 'px';
  }
  /* 단계 슬라이더 끌기 — 누를 때 줄의 자리를 재 두고(st) 그 자리로 셈한다: 고르면 창을 다시 그리는데, 글자 · 전체 크기는 설정 창 크기도 바꿔 줄이 손 밑에서 움직인다(그때마다 다시 재면 칸이 왔다 갔다 한다).
     sldAt = 그 x 에 가장 가까운 칸의 값(글) · sldMark = 다시 그리지 않고 손잡이만 옮긴다(진짜 창 — 누르는 사이에는 다시 그리지 않는다) */
  function sldStart(el) {
    var r = el.getBoundingClientRect(), on = el.querySelector('.on');
    return { act: el.dataset.sl, l: r.left, w: r.width, t: r.top, b: r.bottom, v: on ? on.dataset.v : '', vals: [].map.call(el.children, function (b) { return b.dataset.v; }) };
  }
  /* 못 고르는 칸(값이 없다 — sld 의 no)이면 고를 수 있는 가장 가까운 칸 */
  function sldAt(st, x) {
    var n = st.vals.length, i = Math.max(0, Math.min(n - 1, Math.floor((x - st.l) / st.w * n))), d;
    for (d = 0; d < n; d++) { if (st.vals[i - d]) return st.vals[i - d]; if (st.vals[i + d]) return st.vals[i + d]; }
    return st.v;
  }
  function sldMark(tn, act, v) {
    var el = tn.querySelector('.tn-sld[data-sl="' + act + '"]'), hit = false; if (!el) return;
    [].forEach.call(el.children, function (b) { var me = b.dataset.v === v; if (me) hit = true; b.className = (b.dataset.v ? '' : 'no ') + (me ? 'on' : hit ? '' : 'lo'); b.setAttribute('aria-pressed', me); });
  }
  /* 창을 통째로 새로 그리면 스위치가 움직임 없이 바뀐다 — 새 스위치를 전 상태(누른 스위치 el 그대로)로 놓았다가(움직임 없이) 새 상태로 돌려 미끄러지게 */
  function slideSw(tn, el) {
    var n = el.classList.contains('tn-sw') && tn.querySelector('.tn-sw[data-act="' + el.dataset.act + '"]' + (el.dataset.id ? '[data-id="' + el.dataset.id + '"]' : '')); if (!n) return;
    var on = n.classList.contains('on');
    n.classList.add('still'); n.classList.toggle('on', el.classList.contains('on')); void n.offsetWidth;
    n.classList.remove('still'); n.classList.toggle('on', on);
  }
  /* 높이 — 위 · 아래 배치면 같은 줄 위젯도 함께(한 줄은 높이를 맞추므로 하나만 바꾸면 안 바뀌어 보인다). 검색만은 그 위젯 혼자다 */
  function setHs(S, id, v, rects) {
    var r0 = rects.filter(function (r) { return r.id === id; })[0];
    S.w[id].hs = v;
    if (!lowHs(v) && (S.arr === 'top' || S.arr === 'bottom') && r0 && r0.row != null) rects.forEach(function (r) { if (r.row === r0.row && S.w[r.id] && !lowHs(S.w[r.id].hs)) S.w[r.id].hs = v; });
  }
  function addTag(S, v) { var t = cleanTag(v); if (!t || S.rtags.indexOf(t) >= 0 || S.rtags.length >= 8) return false; S.rtags.push(t); return true; }
  /* 눌린 단추(d = 그 단추의 dataset)를 값에 반영한다(x = { rects 놓인 위젯들 · can · mon · box 위젯이 있는 화면 { l, t, r, b } }). 바뀐 것이 없으면 null, 있으면
     { S 값(처음 상태로 = 새 값) · look 값은 그대로 창만 바뀜 · now 새로 켠 위젯이 있다(데이터를 받아야 한다) · move 위젯 자리가 바뀔 수 있다 · grow 크기를 바꾼 위젯 } */
  function tune(S, P, d, x) {
    var act = d.act, v = d.v, id = d.id, o = S.w[P.sec], r = { S: S }, asked = P.ask, n;
    function show(i) { var a = S.w[i]; a.on = true; a.x = a.y = null; /* 새로 켠 위젯은 놓는 차례 맨 뒤로 — 먼저 켜 둔 위젯 자리를 빼앗지 않게(2026-12-03 사용자 'IP 현황 켰다가 원내 규정 켜면 IP 현황 자리가 뺏긴다'). 왼쪽 목록은 종류 차례(listOrder)라 줄은 그대로 */
      S.order = S.order.filter(function (k) { return k !== i; }).concat(i); P.sec = i; r.now = r.move = true; }
    P.ask = false;
    /* 규정 '검색만' · IP '숫자만'은 보기 줄에 있지만 값은 높이(xs)다 — 높이를 바꾸는 길을 그대로 탄다(붙여 둔 쪽에 붙은 채 줄고 늘기 · 같은 줄 높이 맞추기).
       다른 보기로 돌아가면 한 줄을 누르기 전 높이로(P.hb — 설정을 연 동안만 기억한다 · 없으면 낮게) */
    if (act === 'w.view' && o && o.on && BAR[o.type] && (v === 'xs' || o.hs === 'xs')) {
      if (v === 'xs') { if (o.hs === 'xs') return null; P.hb = { id: P.sec, hs: o.hs }; }
      else { o.view = v; v = P.hb && P.hb.id === P.sec ? P.hb.hs : 's'; }
      act = 'w.hs';
    }
    if (act !== 'sec' && act !== 'w.size' && act !== 'w.hs') P.base = null;
    if (act !== 'tagpick' && act !== 'tagadd' && act !== 'tagdel') P.pick = false;
    if (act === 'sec') { P.sec = v; r.look = true; }
    else if (act === 'tagpick') { if (!o || !o.on) return null; P.pick = !P.pick; r.look = true; }
    else if (act === 'ask' || act === 'no') { P.ask = act === 'ask'; r.look = true; }
    else if (act === 'reset') { if (!asked) return null; n = defState(x.can); n.name = S.name; n.mons = S.mons; r.S = n; r.now = r.move = true; }
    else if (act === 'tog') { o = S.w[id]; if (!o || (o.on && onCount(S) < 2)) return null; if (o.on) { o.on = false; } else show(id); }
    else if (act === 'add') {
      /* 꺼 둔 위젯이면 켜고, 이미 켜 뒀으면 하나 더 — 쓰고 있는 보기와 다른 보기로 시작한다 */
      if (S.w[v] && !S.w[v].on) show(v);
      else {
        n = 2; while (S.w[v + n]) n++;
        S.w[v + n] = mk(v, { view: addView(S, v) }); show(v + n);
      }
    }
    else if (act === 'del') {
      o = S.w[v]; if (!o || v === o.type || (o.on && onCount(S) < 2)) return null;
      delete S.w[v]; S.order = S.order.filter(function (i) { return i !== v; }); if (P.sec === v) P.sec = o.type; r.move = true;
    }
    else if (act.slice(0, 2) === 'w.' || act === 'tagdel' || act === 'tagadd') {
      if (!o || !o.on) return null;
      if (act === 'w.size' || act === 'w.hs') {
        r.grow = P.sec; r.move = true;
        /* 넓혔다 도로 좁히면 제자리로(2026-12-08 사용자 '맨 오른쪽 붙어있다가 더 넓게했다가 좁히면 왼쪽으로 이동해버린다') —
           크기를 처음 바꾸기 전의 자리(P.base)에서 다시 셈한다: 비켜났던 옆 위젯도 돌아온다. 다른 것을 바꾸거나 위젯을 옮기면 잊는다.
           오른쪽(화면 끝 · 옆 위젯)이나 화면 아래 끝에 붙여 둔 위젯은 그쪽에 붙은 채 늘고 준다(왼쪽 끝 · 위 끝에도 붙어 있으면 그쪽이 먼저) */
        n = x.rects.filter(function (q) { return q.id === P.sec; })[0];
        if (!P.base || P.base.id !== P.sec || P.base.S !== S) P.base = n && {
          S: S, id: P.sec, w: n.w, h: n.h, at: S.order.map(function (i) { return [i, S.w[i].x, S.w[i].y]; }),
          r: n.x > x.box.l + M && (n.x + n.w >= x.box.r - M - 1 || x.rects.some(function (q) { return Math.abs(q.x - n.x - n.w - G) < 1 && q.y < n.y + n.h && q.y + q.h > n.y; })),
          b: n.y > x.box.t + M && n.y + n.h >= x.box.b - M - 1
        };
        n = P.base;
        if (n) {
          n.at.forEach(function (a) { if (S.w[a[0]]) { S.w[a[0]].x = a[1]; S.w[a[0]].y = a[2]; } });
          var Cb = x.box && latIn(S, x.box);
          if (Cb && n.r && o.x != null) o.x = backX(Cb, o.x + n.w, act === 'w.size' ? v : o.size);
          if (Cb && n.b && o.y != null) o.y = backY(Cb, o.y + n.h, act === 'w.hs' ? v : o.hs);
        }
      }
      if (act === 'w.hs') setHs(S, P.sec, v, x.rects);
      else if (act === 'w.size' || act === 'w.view' || act === 'w.scope' || act === 'w.pl') o[act.slice(2)] = v;
      else if (act === 'w.common' || act === 'w.team' || act === 'w.mask') o[act.slice(2)] = !o[act.slice(2)];
      else if (act === 'tagdel') S.rtags.splice(+v, 1);
      else if (act !== 'tagadd' || !addTag(S, v)) return null;
    }
    /* 모니터를 바꾸면 자리는 그 모니터의 빈자리부터 */
    else if (act === 'mon') {
      o = S.w[id]; if (!o || !o.on || (x.mon && monOf(o, x.mon.list) === v) || (v !== 'all' && !MON.test(v))) return null;
      o.m = v; o.x = o.y = null; r.move = true;
    }
    else if (act === 'arr') { S.arr = v; r.move = true; }
    else if (act === 'ac' || act === 'bg' || act === 'bgc') S[act] = v;
    /* 불투명도는 그 디자인의 처음 값 그대로일 때만 새 디자인의 처음 값을 따른다 — 손수 맞춘 값은 디자인을 바꿨다 돌아와도 남는다 (2026-12-04 고도화).
       테두리만 · 글자만(처음 값 없음)에서 돌아올 땐 세 처음 값 가운데 하나일 때만 */
    else if (act === 'theme') { var a0 = ALPHA0[S.theme]; S.theme = v; if (ALPHA0[v] && (a0 == null ? [52, 90, 94].indexOf(S.alpha) >= 0 : S.alpha === a0)) S.alpha = ALPHA0[v]; }
    else if (act === 'fs' || act === 'k') { if (S[act] === +v) return null; S[act] = +v; r.move = true; }
    else if (act === 'r') S.r = +v;
    else if (act === 'head' || act === 'link') S[act] = !S[act];
    else if (act === 'lvl') S[d.k] = +v;
    else return null;
    return r;
  }

  window.DeskW = {
    mealFeed: mealFeed,
    W: W, TYPES: TYPES, NEW: NEW, WIDTH: WIDTH, HEIGHT: HEIGHT, SIZES: SIZES, HSIZES: HSIZES, THEMES: THEMES, ACS: ACS, ARRS: ARRS, ALPHA0: ALPHA0, KS: KS, FSS: FSS, TASKBAR: TASKBAR, GRID: GRID, GX: GX, GY: GY, G: G, M: M, HDL: HDL, hpx: hpx, wpx: wpx,
    panel: panel, panelGrid: panelGrid, slideSw: slideSw, sldStart: sldStart, sldAt: sldAt, sldMark: sldMark, tune: tune, setHs: setHs, addTag: addTag, clone: clone, mk: mk, defState: defState, fix: fix, acEff: acEff, viewOf: viewOf, esc: esc, ymd: ymd,
    setHolidays: setHolidays, applyVars: applyVars, arrange: arrange, icon: icon, listOrder: listOrder, settle: settle, monLearn: monLearn, monSolve: monSolve, layout: layout, render: render, message: message, dayPop: dayPop, ipPop: ipPop, ipTurn: ipTurn, rulePop: rulePop, ruleMatch: ruleMatch, hanKey: hanKey, hanJoin: hanJoin, hanSplit: hanSplit, hanOpen: hanOpen, ruleRest: ruleRest, ruleRe: ruleRe, cleanTag: cleanTag, MON: MON, monHome: monHome, monOf: monOf, onMon: onMon, regAt: regAt, zk: zk, edge: edge, snapSize: snapSize, rzBox: rzBox, sizeName: sizeName,
    CW: CW, CH: CH, lat: lat, latIn: latIn, unit: unit, cellU: cellU, backX: backX, backY: backY
  };
})();
