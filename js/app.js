/* =========================================================
 * 앱 시작: 메뉴, 상단 검색, 사용자 전환
 * ========================================================= */
(function () {
  'use strict';
  var C = window.ClassOn, S = C.Store, U = C.U, UI = C.UI, I = C.I, A = C.Actions;

  var NAV = [
    { group: '' , items: [['dashboard', '대시보드', 'home']] },
    { group: '원생', items: [['students', '수강생 관리', 'users'], ['classes', '클래스', 'layers'], ['attendance', '출결 관리', 'check']] },
    { group: '학습', items: [['learning', '학습 관리', 'book'], ['grades', '성적 관리', 'chart'], ['materials', '자료실', 'folder'], ['live', 'LIVE 화상강의', 'video']] },
    { group: '소통', items: [['notices', '공지/피드', 'megaphone'], ['chat', '채팅', 'chat'], ['messages', '메시지 발송', 'send', true]] },
    { group: '운영', items: [['billing', '수강료 관리', 'card', true], ['staff', '직원 관리', 'badge', true]] },
    { group: '기타', items: [['parent', '학부모 앱 미리보기', 'phone'], ['settings', '설정', 'gear']] }
  ];

  function buildNav() {
    var s = S.state;
    var html = '';
    NAV.forEach(function (g) {
      var items = g.items.filter(function (it) { return !(it[0] === 'billing' && s.academy.hideBilling); });
      if (!items.length) return;
      if (g.group) html += '<div class="nav-group">' + g.group + '</div>';
      items.forEach(function (it) {
        var badge = '';
        if (it[0] === 'chat') { var n = s.chats.reduce(function (a, r) { return a + r.unread; }, 0); if (n) badge = '<span class="unread" style="margin-left:auto">' + n + '</span>'; }
        html += '<a href="#/' + it[0] + '" data-page="' + it[0] + '">' + I[it[2]] + '<span>' + it[1] + '</span>' + (it[3] && s.academy.plan !== 'plus' ? '<span class="plus-tag">PLUS</span>' : '') + badge + '</a>';
      });
    });
    document.getElementById('nav').innerHTML = html;
    document.getElementById('acadName').textContent = s.academy.name;
    var me = document.getElementById('meSel');
    me.innerHTML = s.staff.filter(function (m) { return m.status === '재직'; }).map(function (m) { return '<option value="' + m.id + '"' + (m.id === s.me.staffId ? ' selected' : '') + '>' + U.esc(m.name) + ' ' + m.role + '</option>'; }).join('');
    document.getElementById('meAvatar').outerHTML = '<span id="meAvatar">' + U.avatar(U.staff(s.me.staffId).name, 30) + '</span>';
    var cur = C.Router.current.page;
    document.querySelectorAll('.nav a').forEach(function (a) { a.classList.toggle('active', a.dataset.page === ((C.Pages[cur] && C.Pages[cur].nav) || cur)); });
  }
  C.buildNav = buildNav;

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
  A.toggleNav = function () { document.body.classList.toggle('nav-open'); };
  A.bell = function () {
    var list = S.state.messages.slice(0, 6);
    UI.modal({ title: '최근 발송·알림', body: '<ul class="list">' + list.map(function (m) { return '<li>' + U.badge(m.channel, m.channel === '알림톡' ? 'orange' : 'indigo') + '<span class="grow">' + U.esc(m.title) + '<div class="muted small">' + U.esc(m.to) + '</div></span><span class="muted small">' + m.at + '</span></li>'; }).join('') + '</ul>', foot: '<button class="btn" data-act="go" data-page="messages" data-p_tab="log">전체 발송 내역</button>' });
  };

  document.addEventListener('DOMContentLoaded', function () {
    S.load();
    document.getElementById('meSel').addEventListener('change', function (e) { S.state.me.staffId = e.target.value; S.save(); buildNav(); UI.toast(U.esc(U.staff(e.target.value).name) + ' 계정으로 전환했습니다. (데모: 작성자 이름에 반영)'); });
    initSearch();
    window.addEventListener('hashchange', function () { C.Router.render(); buildNav(); });
    C.Router.render();
    buildNav();
  });
})();
