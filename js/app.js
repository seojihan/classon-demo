/* =========================================================
 * 앱 시작: 메뉴(펼침형 사이드바), 상단 검색, 사용자 전환
 * ========================================================= */
(function () {
  'use strict';
  var C = window.ClassOn, S = C.Store, U = C.U, UI = C.UI, I = C.I, A = C.Actions;

  var ic = function (d) { return '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>'; };
  var NI = {
    grid: ic('<rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/>'),
    profile: ic('<rect x="3.5" y="4" width="17" height="16" rx="2.5"/><circle cx="9.5" cy="11" r="2.5"/><path d="M5.8 17c.7-1.7 2-2.5 3.7-2.5s3 .8 3.7 2.5M15 10h3M15 13.5h3"/>'),
    cls: ic('<path d="M3 8.5 12 4l9 4.5-9 4.5z"/><path d="M7 10.6V15c1.3 1.3 3 2 5 2s3.7-.7 5-2v-4.4"/><path d="M21 8.5v5"/>'),
    stu: I.users,
    hw: ic('<path d="M7 3.5h7l4 4V20a.5.5 0 0 1-.5.5h-11A.5.5 0 0 1 6 20V4a.5.5 0 0 1 .5-.5z"/><path d="M14 3.5V8h4"/><path d="m9 14 2 2 4-4"/>'),
    att: ic('<path d="M6 3.5h12v17H6z"/><path d="M9 8h6M9 12h6M9 16h3"/>'),
    comm: I.megaphone,
    admin: ic('<path d="M12 3 4.5 6v5.5c0 4.6 3.2 8.3 7.5 9.5 4.3-1.2 7.5-4.9 7.5-9.5V6z"/><path d="m9 12 2 2 4-4"/>'),
    chev: ic('<path d="m9 6 6 6-6 6"/>')
  };

  // [라벨, 페이지, 파라미터, PLUS 여부]
  var NAV = [
    { label: '대시보드', page: 'dashboard', icon: 'grid' },
    { key: 'profile', label: '학원 프로필', icon: 'profile', items: [['학원 정보', 'settings', { tab: 'info' }], ['홍보 페이지·상담 문의', 'settings', { tab: 'promo' }]] },
    { key: 'class', label: '반 관리', icon: 'cls', items: [['반 목록', 'classes'], ['자료실', 'materials'], ['LIVE 화상강의', 'live']] },
    { key: 'student', label: '원생 관리', icon: 'stu', items: [['원생 목록', 'students'], ['성적 관리', 'grades'], ['학부모 앱 미리보기', 'parent']] },
    { key: 'hw', label: '과제·학습', icon: 'hw', items: [['과제 관리', 'learning', { tab: 'hw' }], ['학습 리포트', 'learning', { tab: 'report' }]] },
    { key: 'att', label: '출결 관리', icon: 'att', items: [['출석 현황', 'attendance', { tab: 'status' }], ['출석부 체크', 'attendance', { tab: 'check' }], ['출석 통계', 'attendance', { tab: 'stats' }], ['출석 알림 설정', 'attendance', { tab: 'notify' }], ['데스크 출석 화면', 'desk']] },
    { key: 'comm', label: '소통', icon: 'comm', items: [['공지·피드', 'notices'], ['채팅', 'chat'], ['메시지 발송', 'messages', null, true]] },
    { key: 'admin', label: '관리자 도구', icon: 'admin', items: [['수강료 관리', 'billing', null, true], ['직원 관리', 'staff', null, true]] }
  ];
  var DEFAULT_TAB = { settings: 'info', learning: 'hw', attendance: 'status' };
  var open = {};

  function href(page, params) {
    var q = params ? Object.keys(params).map(function (k) { return k + '=' + encodeURIComponent(params[k]); }).join('&') : '';
    return '#/' + page + (q ? '?' + q : '');
  }
  function isActive(page, params) {
    var cur = C.Router.current, pg = (C.Pages[cur.page] && C.Pages[cur.page].nav) || cur.page;
    if (pg !== page) return false;
    if (!params || !params.tab) return true;
    return (cur.params.tab || DEFAULT_TAB[page]) === params.tab;
  }

  function buildNav() {
    var s = S.state;
    var html = '';
    NAV.forEach(function (g) {
      if (!g.items) {
        html += '<a class="nav-item' + (isActive(g.page) ? ' active' : '') + '" href="' + href(g.page) + '">' + NI[g.icon] + '<span>' + g.label + '</span></a>';
        return;
      }
      var items = g.items.filter(function (it) { return !(it[1] === 'billing' && s.academy.hideBilling); });
      if (!items.length) return;
      var has = items.some(function (it) { return isActive(it[1], it[2]); });
      if (has && open[g.key] === undefined) open[g.key] = true;
      var isOpen = !!open[g.key];
      var badge = '';
      if (g.key === 'comm') { var n = s.chats.reduce(function (a, r) { return a + r.unread; }, 0); if (n) badge = '<span class="unread">' + n + '</span>'; }
      html += '<div class="nav-group' + (isOpen ? ' open' : '') + (has ? ' has-active' : '') + '">' +
        '<button class="nav-item nav-toggle" data-act="navToggle" data-key="' + g.key + '" aria-expanded="' + isOpen + '">' + NI[g.icon] + '<span>' + g.label + '</span>' + badge + '<i class="chev">' + NI.chev + '</i></button>' +
        '<div class="nav-sub">' + items.map(function (it) {
          var plus = it[3] && s.academy.plan !== 'plus' ? '<span class="plus-tag">PLUS</span>' : '';
          var unread = '';
          if (it[1] === 'chat') { var n2 = s.chats.reduce(function (a, r) { return a + r.unread; }, 0); if (n2) unread = '<span class="unread">' + n2 + '</span>'; }
          return '<a class="' + (isActive(it[1], it[2]) ? 'active' : '') + '" href="' + href(it[1], it[2]) + '">' + it[0] + plus + unread + '</a>';
        }).join('') + '</div></div>';
    });
    document.getElementById('nav').innerHTML = html;
    document.getElementById('acadName').textContent = s.academy.name;
    var setBtn = document.querySelector('.set-btn');
    if (setBtn) setBtn.classList.toggle('active', C.Router.current.page === 'settings' && ['notify', 'plan', 'data'].indexOf(C.Router.current.params.tab) >= 0);
    var unreadAll = s.chats.reduce(function (a, r) { return a + r.unread; }, 0);
    document.getElementById('chatDot').classList.toggle('hide', !unreadAll);
    var me = document.getElementById('meSel');
    me.innerHTML = s.staff.filter(function (m) { return m.status === '재직'; }).map(function (m) { return '<option value="' + m.id + '"' + (m.id === s.me.staffId ? ' selected' : '') + '>' + U.esc(m.name) + ' ' + m.role + '</option>'; }).join('');
    document.getElementById('meAvatar').outerHTML = '<span id="meAvatar">' + U.avatar(U.staff(s.me.staffId).name, 34) + '</span>';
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
