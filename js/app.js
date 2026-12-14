/* =========================================================
 * 앱 시작: 메뉴(펼침형 사이드바), 상단 검색, 사용자 전환
 * ========================================================= */
(function () {
  'use strict';
  var C = window.ClassOn, S = C.Store, U = C.U, UI = C.UI, I = C.I, A = C.Actions;

  var ic = function (d) { return '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>'; };
  var NI = {
    home: ic('<path d="M3.5 10.5 12 3.5l8.5 7V20a1 1 0 0 1-1 1H15v-6.5H9V21H4.5a1 1 0 0 1-1-1z"/>'),
    grade: ic('<path d="M5 20V11M10 20V5M15 20v-6M20 20V9"/>'),
    stu: I.users,
    cls: ic('<rect x="3.5" y="4.5" width="17" height="16" rx="2.5"/><path d="M8 2.5v4M16 2.5v4M3.5 9.5h17M8 13.5h3M8 17h6"/>'),
    comm: I.megaphone,
    stats: ic('<path d="M4 20h16"/><path d="M6.5 16.5v-4M11 16.5V8M15.5 16.5v-6M20 16.5V5"/>'),
    admin: ic('<path d="M12 3 4.5 6v5.5c0 4.6 3.2 8.3 7.5 9.5 4.3-1.2 7.5-4.9 7.5-9.5V6z"/><path d="m9 12 2 2 4-4"/>'),
    gear: I.gear,
    chev: ic('<path d="m9 6 6 6-6 6"/>')
  };

  // 메뉴 구성. 항목: [라벨, 페이지, 파라미터, PLUS 여부]
  // 시안의 순서(홈 · 성적 관리 · 학생 관리 · 수업 관리 · 통계 분석 · 설정)를 따르고,
  // 기존 기능(소통, 학원 운영)은 메뉴 묶음을 더해 모두 그대로 둡니다.
  var NAV = [
    { label: '홈', page: 'dashboard', icon: 'home' },
    { key: 'grade', label: '성적 관리', icon: 'grade', items: [['성적 조회·입력', 'grades', { tab: 'table' }], ['학생별 누적 성적', 'grades', { tab: 'history' }], ['성적표 관리', 'grades', { tab: 'card' }], ['과제 관리', 'learning', { tab: 'hw' }], ['학습 리포트', 'learning', { tab: 'report' }]] },
    { key: 'student', label: '학생 관리', icon: 'stu', items: [['원생 목록', 'students'], ['출석 현황', 'attendance', { tab: 'status' }], ['출석부 체크', 'attendance', { tab: 'check' }], ['출석 알림 설정', 'attendance', { tab: 'notify' }], ['데스크 출석 화면', 'desk'], ['학부모 앱 미리보기', 'parent']] },
    { key: 'class', label: '수업 관리', icon: 'cls', items: [['반·수업 일정', 'classes'], ['자료실', 'materials'], ['LIVE 화상강의', 'live']] },
    { key: 'comm', label: '소통', icon: 'comm', items: [['공지·피드', 'notices'], ['채팅', 'chat'], ['메시지 발송', 'messages', null, true]] },
    { key: 'stats', label: '통계 분석', icon: 'stats', items: [['운영 현황', 'stats', null, true], ['출석 통계', 'attendance', { tab: 'stats' }], ['성적 통계', 'grades', { tab: 'stats' }]] },
    { key: 'admin', label: '학원 운영', icon: 'admin', items: [['학원 정보', 'settings', { tab: 'info' }], ['홍보 페이지·상담 문의', 'settings', { tab: 'promo' }], ['수강료 관리', 'billing', null, true], ['직원 관리', 'staff', null, true]] },
    { label: '설정', page: 'settings', params: { tab: 'notify' }, icon: 'gear', tabs: ['notify', 'plan', 'data'] }
  ];
  var DEFAULT_TAB = { settings: 'info', learning: 'hw', attendance: 'status', grades: 'table' };
  var open = {};

  function href(page, params) {
    var q = params ? Object.keys(params).map(function (k) { return k + '=' + encodeURIComponent(params[k]); }).join('&') : '';
    return '#/' + page + (q ? '?' + q : '');
  }
  function hasOwnItem(page) {
    return NAV.some(function (g) { return g.page === page || (g.items || []).some(function (it) { return it[1] === page; }); });
  }
  function isActive(page, params) {
    var cur = C.Router.current, pg = cur.page;
    if (!hasOwnItem(pg) && C.Pages[pg] && C.Pages[pg].nav) pg = C.Pages[pg].nav;
    if (pg !== page) return false;
    if (!params || !params.tab) return true;
    return (cur.params.tab || DEFAULT_TAB[page]) === params.tab;
  }
  function singleActive(g) {
    var cur = C.Router.current;
    if (!g.tabs) return isActive(g.page);
    return cur.page === g.page && g.tabs.indexOf(cur.params.tab || DEFAULT_TAB[g.page]) >= 0;
  }

  var lastPage = null;
  function buildNav() {
    var s = S.state;
    var html = '';
    var curKey = C.Router.current.page + '?' + (C.Router.current.params.tab || '');
    if (curKey !== lastPage) { open = {}; lastPage = curKey; } // 화면이 바뀌면 지금 화면이 속한 묶음만 펼침
    var unreadAll = s.chats.reduce(function (a, r) { return a + r.unread; }, 0);
    NAV.forEach(function (g) {
      if (!g.items) {
        html += '<a class="nav-item' + (singleActive(g) ? ' active' : '') + '" href="' + href(g.page, g.params) + '">' + NI[g.icon] + '<span>' + g.label + '</span></a>';
        return;
      }
      var items = g.items.filter(function (it) { return !(it[1] === 'billing' && s.academy.hideBilling); });
      if (!items.length) return;
      var has = items.some(function (it) { return isActive(it[1], it[2]); });
      if (has && open[g.key] === undefined) open[g.key] = true;
      var isOpen = !!open[g.key];
      var badge = g.key === 'comm' && unreadAll ? '<span class="unread">' + unreadAll + '</span>' : '';
      html += '<div class="nav-group' + (isOpen ? ' open' : '') + (has ? ' has-active' : '') + '">' +
        '<button class="nav-item nav-toggle" data-act="navToggle" data-key="' + g.key + '" aria-expanded="' + isOpen + '">' + NI[g.icon] + '<span>' + g.label + '</span>' + badge + '<i class="chev">' + NI.chev + '</i></button>' +
        '<div class="nav-sub">' + items.map(function (it) {
          var plus = it[3] && s.academy.plan !== 'plus' ? '<span class="plus-tag">PLUS</span>' : '';
          var unread = it[1] === 'chat' && unreadAll ? '<span class="unread">' + unreadAll + '</span>' : '';
          return '<a class="' + (isActive(it[1], it[2]) ? 'active' : '') + '" href="' + href(it[1], it[2]) + '">' + it[0] + plus + unread + '</a>';
        }).join('') + '</div></div>';
    });
    document.getElementById('nav').innerHTML = html;
    document.getElementById('acadName').textContent = s.academy.name;
    document.getElementById('chatDot').classList.toggle('hide', !unreadAll);
    var me = U.staff(s.me.staffId) || s.staff[0];
    var sel = document.getElementById('meSel');
    sel.innerHTML = s.staff.filter(function (m) { return m.status === '재직'; }).map(function (m) { return '<option value="' + m.id + '"' + (m.id === s.me.staffId ? ' selected' : '') + '>' + U.esc(m.name) + ' ' + m.role + '</option>'; }).join('');
    document.getElementById('meAvatar').outerHTML = '<span id="meAvatar">' + U.avatar(me.name, 38) + '</span>';
    document.getElementById('meName').textContent = me.name + '님';
    document.getElementById('meRole').textContent = me.role + (me.role === '원장' ? ' · 관리자' : '');
    var dc = document.querySelector('#dateChip span');
    if (dc) dc.textContent = U.fmtDate(s.today);
    var art = document.getElementById('campusArt');
    if (art && !art.firstChild && C.Art) art.innerHTML = C.Art.building(true);
    document.getElementById('campusCard').classList.toggle('active', C.Router.current.page === 'settings' && C.Router.current.params.tab === 'promo');
  }
  C.buildNav = buildNav;

  A.navToggle = function (el) { var k = el.dataset.key; open[k] = !open[k]; buildNav(); };

  function initSearch() {
    var input = document.getElementById('q'), box = document.getElementById('qres');
    input.addEventListener('input', function () {
      var q = input.value.trim();
      if (!q) { box.classList.remove('show'); return; }
      var list = S.state.students.filter(function (x) { return (x.name + x.adminName + x.phone + x.parentPhone + x.school).indexOf(q) >= 0; }).slice(0, 8);
      box.innerHTML = list.length ? list.map(function (x) { return '<button data-act="searchPick" data-id="' + x.id + '">' + U.avatar(x.name, 28) + '<span><b>' + U.esc(U.displayName(x)) + '</b> <span class="muted small">' + U.esc(x.school) + ' · ' + x.classIds.map(function (c) { return U.cls(c).name; }).join(', ') + ' · ' + x.status + '</span></span></button>'; }).join('') : '<div class="empty" style="padding:16px">검색 결과가 없습니다.</div>';
      box.classList.add('show');
    });
    input.addEventListener('blur', function () { setTimeout(function () { box.classList.remove('show'); }, 200); });
  }
  A.searchPick = function (el) { document.getElementById('q').value = ''; document.getElementById('qres').classList.remove('show'); C.openStudent(el.dataset.id, 'info'); };
  A.toggleNav = function () {
    if (window.matchMedia('(max-width: 900px)').matches) document.body.classList.toggle('nav-open');
    else document.body.classList.toggle('nav-collapsed');
  };
  A.logout = function () {
    UI.modal({ title: '로그아웃', body: '<p>데모에는 로그인 기능이 없어 로그아웃 대신 <b>사용자 전환</b>만 됩니다. 실제 서비스에서는 여기서 로그아웃하고, 다시 들어올 때 휴대폰 번호 인증(문자 인증번호)으로 로그인합니다.</p><p class="muted small">왼쪽 아래 프로필을 누르면 원장·강사·직원 계정으로 바꿔 볼 수 있습니다.</p>', foot: '<button class="btn primary" data-act="closeModal">확인</button>' });
  };
  A.bell = function () {
    var list = S.state.messages.slice(0, 6);
    UI.modal({ title: '최근 발송·알림', body: '<ul class="list">' + list.map(function (m) { return '<li>' + U.badge(m.channel, m.channel === '알림톡' ? 'orange' : 'indigo') + '<span class="grow">' + U.esc(m.title) + '<div class="muted small">' + U.esc(m.to) + '</div></span><span class="muted small">' + m.at + '</span></li>'; }).join('') + '</ul>', foot: '<button class="btn" data-act="go" data-page="messages" data-p_tab="log">전체 발송 내역</button>' });
  };

  document.addEventListener('DOMContentLoaded', function () {
    S.load();
    document.getElementById('meSel').addEventListener('change', function (e) { S.state.me.staffId = e.target.value; S.save(); buildNav(); C.Router.render(); UI.toast(U.esc(U.staff(e.target.value).name) + ' 계정으로 전환했습니다. (데모: 작성자 이름에 반영)'); });
    initSearch();
    window.addEventListener('hashchange', function () { C.Router.render(); buildNav(); });
    C.Router.render();
    buildNav();
  });
})();
