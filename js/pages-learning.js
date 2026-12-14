/* =========================================================
 * 학습 관리(과제·학습 리포트) · 성적 관리 · 자료실 · LIVE 화상강의
 * ========================================================= */
(function () {
  'use strict';
  var C = window.ClassOn, S = C.Store, U = C.U, UI = C.UI, I = C.I, Chart = C.Chart, P = C.Pages, A = C.Actions;
  function st() { return S.state; }
  function Calc() { return C.Calc; }

  function hwStatus(a) {
    var subs = Object.keys(a.submissions).map(function (k) { return a.submissions[k]; });
    var done = subs.filter(function (x) { return x.status !== '미제출'; }).length;
    if (a.due < st().today) return '마감';
    if (subs.length && done === subs.length) return '제출 완료';
    return '진행중';
  }

  /* =========================================================
   * 학습 관리
   * ========================================================= */
  P.learning = {
    title: '학습 관리',
    render: function (p) {
      var tab = p.tab || 'hw';
      var html = '<div class="page-head"><div><h1>학습 관리</h1><p>과제 등록 → 카카오톡·앱 알림 → 학생·보호자 제출 → 점수와 피드백, 월간 학습 리포트까지.</p></div><div class="actions">' +
        (tab === 'hw' ? '<select class="select-sm" data-change="setParam" data-key="cls">' + U.classOptions(p.cls || 'all', true) + '</select><button class="btn primary" data-act="hwNew">' + I.plus + ' 과제 등록</button>' : '<button class="btn primary" data-act="reportNew">' + I.plus + ' 새 학습 리포트</button>') +
        '</div></div>' + UI.tabs([['hw', '과제 관리'], ['report', '학습 리포트']], tab, 'learnTab');
      return html + (tab === 'hw' ? hwList(p.cls || 'all') : reportList());
    }
  };
  A.learnTab = function (el) { C.Router.set({ tab: el.dataset.tab }); };

  function hwList(cid) {
    var list = st().assignments.filter(function (a) { return cid === 'all' || a.classId === cid; }).sort(function (a, b) { return a.due < b.due ? 1 : -1; });
    var total = 0, done = 0, fb = 0;
    list.forEach(function (a) { Object.keys(a.submissions).forEach(function (k) { total++; var x = a.submissions[k]; if (x.status !== '미제출') done++; if (x.status === '제출') fb++; }); });
    return '<div class="grid g3" style="margin-bottom:18px">' + UI.stat(I.doc, '등록 과제', list.length + '건', '진행중 ' + list.filter(function (a) { return hwStatus(a) === '진행중'; }).length + '건', 'indigo') +
      UI.stat(I.check, '제출률', U.pct(done, total) + '%', done + ' / ' + total + '건', 'green') +
      UI.stat(I.chat, '피드백 대기', fb + '건', '제출했지만 아직 피드백 전', 'orange') + '</div>' +
      '<div class="card"><div class="card-body"><ul class="list">' + list.map(function (a) {
        var subs = Object.keys(a.submissions).map(function (k) { return a.submissions[k]; });
        var d = subs.filter(function (x) { return x.status !== '미제출'; }).length;
        var c = U.cls(a.classId), stt = hwStatus(a);
        return '<li style="cursor:pointer" data-act="hwOpen" data-id="' + a.id + '"><div class="thumb">' + I.doc + '</div><div class="grow"><div class="title">' + U.esc(a.title) + '</div><div class="muted small">' + U.esc(c.name) + ' · ' + U.fmtDate(a.due) + ' 까지 · ' + (a.notify.kakao ? '<span style="color:#8a6d00">카카오 알림톡 발송됨</span>' : '앱 알림') + '</div></div>' +
          '<div style="width:160px">' + Chart.hbar(d, subs.length, 'var(--green)') + '<div class="small muted">제출 ' + d + ' / ' + subs.length + '</div></div><span style="width:84px;text-align:right">' + U.badge(stt) + '</span></li>';
      }).join('') + '</ul></div></div>';
  }

  function hwPreviewText(title, due, cname) {
    var tpl = U.byId(st().templates, 'tp1');
    return U.fill(tpl.body, { 학원명: st().academy.name, 학생명: '김지우', 과제명: title || '(과제명)', 마감일: due ? U.fmtDate(due) : '(마감일)' });
  }

  A.hwNew = function () {
    var s = st();
    UI.modal({ title: '과제 등록', size: 'lg',
      body: '<div class="grid g2" style="gap:24px"><div>' +
        '<div class="field"><label>클래스</label><select class="input" name="classId" id="hwCls">' + U.classOptions(s.classes[0].id) + '</select></div>' +
        '<div class="field"><label>과제 대상</label><select class="input" name="target" id="hwTarget"><option>반 전체</option><option>학생 선택</option></select></div>' +
        '<div id="hwPick" class="hide" style="max-height:140px;overflow:auto;border:1px solid var(--line);border-radius:10px;padding:8px;margin-bottom:14px"></div>' +
        '<div class="field"><label>과제명</label><input class="input" name="title" id="hwTitle" placeholder="예: 12월 3주차 수학 과제"></div>' +
        '<div class="field"><label>내용</label><textarea class="input" name="body" placeholder="범위, 제출 방법 등"></textarea></div>' +
        '<div class="form-grid"><div class="field"><label>마감일</label><input class="input" type="date" name="due" id="hwDue" value="' + U.addDays(s.today, 3) + '"></div>' +
        '<div class="field"><label>첨부 파일 (개당 50MB, 최대 30개)</label><input class="input" type="file" name="file" multiple></div></div>' +
        '<div class="field"><label>알림</label><div><label class="check"><input type="checkbox" name="app" checked>앱 푸시</label><label class="check"><input type="checkbox" name="kakao" id="hwKakao" checked>카카오 알림톡 자동 발송</label></div></div>' +
        '<div class="field"><label>발송 시점</label><select class="input" name="when"><option value="now">등록 즉시</option><option value="reserve">예약 (오늘 16:00)</option></select></div>' +
        '</div><div><div class="label" style="margin-bottom:8px">보호자 카카오톡 미리보기</div><div id="hwPrev"></div><p class="muted small mt">앱을 설치하지 않은 보호자도 카카오톡으로 받습니다. 링크를 누르면 과제와 제출 화면이 열립니다.</p></div></div>',
      foot: '<button class="btn" data-act="closeModal">취소</button><button class="btn primary" id="ok">과제 등록</button>',
      onMount: function (w) {
        function paint() {
          w.querySelector('#hwPrev').innerHTML = w.querySelector('#hwKakao').checked ? UI.kakaoPreview('과제 안내', hwPreviewText(w.querySelector('#hwTitle').value, w.querySelector('#hwDue').value), '과제 확인하고 제출하기') : '<div class="empty">알림톡을 끄면 앱 푸시만 발송됩니다.</div>';
          var pick = w.querySelector('#hwPick');
          var cid = w.querySelector('#hwCls').value;
          if (w.querySelector('#hwTarget').value === '학생 선택') {
            pick.classList.remove('hide');
            if (pick.dataset.cls !== cid) { pick.dataset.cls = cid; pick.innerHTML = U.inClass(cid).map(function (x) { return '<label class="check" style="width:46%"><input type="checkbox" name="sids" data-multi="1" value="' + x.id + '">' + U.esc(U.displayName(x)) + '</label>'; }).join(''); }
          } else pick.classList.add('hide');
        }
        w.addEventListener('input', paint); w.addEventListener('change', paint); paint();
        w.querySelector('#ok').onclick = function () {
          var d = UI.form(w);
          if (!d.title) { UI.toast('과제명을 입력하세요.'); return; }
          var members = d.target === '학생 선택' ? (d.sids || []).map(U.stu) : U.inClass(d.classId);
          if (!members.length) { UI.toast('대상 학생을 선택하세요.'); return; }
          var subs = {}; members.forEach(function (x) { subs[x.id] = { status: '미제출' }; });
          var files = w.querySelector('input[type=file]').files;
          var a = { id: U.uid('a'), title: d.title, classId: d.classId, subject: U.cls(d.classId).subject, body: d.body, created: s.today, due: d.due, files: Array.prototype.map.call(files, function (f) { return f.name; }), target: d.target, notify: { app: d.app, kakao: d.kakao }, kakaoSentAt: d.kakao ? (d.when === 'now' ? U.nowStamp() : s.today + ' 16:00') : '', submissions: subs };
          s.assignments.unshift(a);
          if (d.kakao) C.logMessage({ channel: '알림톡', type: '과제', title: d.title, to: (d.target === '반 전체' ? U.cls(d.classId).name : '선택 학생') + ' 보호자 ' + members.length + '명', count: members.length, status: d.when === 'now' ? '발송 완료' : '예약', at: d.when === 'now' ? U.nowStamp() : s.today + ' 16:00' });
          if (d.app) C.logMessage({ channel: '앱 푸시', type: '과제', title: d.title, to: '학생·보호자 ' + members.length * 2 + '명', count: members.length * 2 });
          UI.close(); C.refresh();
          UI.toast(d.kakao ? '💬 과제를 등록하고 보호자 ' + members.length + '명에게 알림톡을 ' + (d.when === 'now' ? '보냈습니다.' : '예약했습니다.') : '과제를 등록했습니다.', d.kakao ? 'kakao' : 'ok');
        };
      } });
  };

  A.hwOpen = function (el) { openHw(el.dataset.id); };
  function openHw(id) {
    var a = U.byId(st().assignments, id), c = U.cls(a.classId);
    var keys = Object.keys(a.submissions);
    var body = '<div class="row" style="margin-bottom:6px">' + U.badge(hwStatus(a)) + '<b>' + U.esc(c.name) + '</b><span class="muted">· 등록 ' + a.created + ' · 마감 ' + U.fmtDate(a.due) + '</span></div>' +
      '<p>' + U.esc(a.body) + '</p>' +
      (a.files.length ? '<div class="row small">' + a.files.map(function (f) { return '<span class="badge badge-gray">📎 ' + U.esc(f) + '</span>'; }).join('') + '</div>' : '') +
      '<div class="row mt-s small muted">' + (a.notify.kakao ? '💬 카카오 알림톡 ' + (a.kakaoSentAt || '') + ' 발송' : '') + (a.notify.app ? ' · 🔔 앱 푸시 발송' : '') + '</div>' +
      '<div class="row mt"><b>제출 현황</b><span class="spacer"></span><button class="btn sm kakao" data-act="hwRemind" data-id="' + a.id + '">미제출자에게 알림톡 재발송</button></div>' +
      '<div class="table-wrap mt-s"><table class="tbl"><thead><tr><th>학생</th><th>상태</th><th>제출</th><th class="num">점수</th><th>피드백</th><th></th></tr></thead><tbody>' +
      keys.map(function (sid) {
        var x = U.stu(sid), sub = a.submissions[sid];
        if (!x) return '';
        return '<tr><td>' + U.esc(U.displayName(x)) + '</td><td>' + U.badge(sub.status) + '</td><td class="small muted">' + (sub.at ? sub.at + '<br>' + sub.by + ' · 📎 ' + U.esc(sub.file) : '-') + '</td>' +
          '<td><input class="input" style="width:70px;padding:6px 8px" type="number" min="0" max="100" value="' + (sub.score != null ? sub.score : '') + '" id="sc_' + sid + '"' + (sub.status === '미제출' ? ' disabled' : '') + '></td>' +
          '<td><input class="input" style="min-width:200px;padding:6px 8px" value="' + U.esc(sub.feedback || '') + '" id="fb_' + sid + '"' + (sub.status === '미제출' ? ' disabled placeholder="제출 후 작성"' : ' placeholder="피드백"') + '></td>' +
          '<td>' + (sub.status === '미제출' ? '<button class="btn sm" data-act="hwMark" data-id="' + a.id + '" data-sid="' + sid + '" title="학원에 직접 낸 과제를 제출 처리">제출 처리</button>' : '<button class="btn sm soft" data-act="hwFeedback" data-id="' + a.id + '" data-sid="' + sid + '">저장</button>') + '</td></tr>';
      }).join('') + '</tbody></table></div>';
    UI.modal({ title: U.esc(a.title), size: 'xl', body: body, foot: '<button class="btn danger" data-act="hwDelete" data-id="' + a.id + '" style="margin-right:auto">과제 삭제</button><button class="btn" data-act="closeModal">닫기</button>', focus: false });
  }
  A.hwMark = function (el) {
    var a = U.byId(st().assignments, el.dataset.id);
    a.submissions[el.dataset.sid] = { status: '제출', at: U.nowStamp(), by: '학원 대리 제출', file: '현장 제출', note: '' };
    S.save(); openHw(a.id); UI.toast('제출 처리했습니다.');
  };
  A.hwFeedback = function (el) {
    var a = U.byId(st().assignments, el.dataset.id), sid = el.dataset.sid, sub = a.submissions[sid];
    var sc = document.getElementById('sc_' + sid).value, fb = document.getElementById('fb_' + sid).value.trim();
    sub.score = sc === '' ? null : +sc; sub.feedback = fb;
    if (fb || sc !== '') sub.status = '피드백 완료';
    S.save(); openHw(a.id); C.Router.render(); openHw(a.id);
    UI.toast('🔔 ' + U.esc(U.stu(sid).name) + ' 학생에게 피드백 알림을 보냈습니다.', 'ok');
  };
  A.hwRemind = function (el) {
    var a = U.byId(st().assignments, el.dataset.id);
    var n = Object.keys(a.submissions).filter(function (k) { return a.submissions[k].status === '미제출'; }).length;
    if (!n) { UI.toast('미제출 학생이 없습니다.'); return; }
    C.logMessage({ channel: '알림톡', type: '과제', title: a.title + ' (미제출 재알림)', to: '미제출 보호자 ' + n + '명', count: n });
    S.save(); UI.toast('💬 미제출 ' + n + '명의 보호자에게 알림톡을 다시 보냈습니다.', 'kakao');
  };
  A.hwDelete = function (el) {
    UI.confirm('과제를 삭제할까요? 제출물과 피드백도 함께 삭제됩니다.', function () {
      st().assignments = st().assignments.filter(function (a) { return a.id !== el.dataset.id; }); C.refresh();
    }, '삭제');
  };

  /* ---------- 학습 리포트 ---------- */
  function reportList() {
    return '<div class="card"><div class="card-body"><div class="table-wrap"><table class="tbl"><thead><tr><th>리포트</th><th>클래스</th><th>포함 정보</th><th>발송</th><th class="num">열람</th><th>상태</th><th></th></tr></thead><tbody>' +
      st().reports.slice().sort(function (a, b) { return (a.sentAt || a.reservedAt) < (b.sentAt || b.reservedAt) ? 1 : -1; }).map(function (r) {
        return '<tr><td><b>' + U.esc(r.title) + '</b></td><td>' + U.esc(U.cls(r.classId).name) + '</td><td class="small">' + ['attendance', 'grade', 'assignment'].filter(function (k) { return r.include[k]; }).map(function (k) { return { attendance: '출석', grade: '성적', assignment: '과제' }[k]; }).join(' · ') + '</td>' +
          '<td class="small muted">' + (r.sentAt || (r.reservedAt ? r.reservedAt + ' 예약' : '임시 저장')) + '</td><td class="num">' + r.readCount + '</td><td>' + U.badge(r.status) + '</td><td><button class="btn sm" data-act="reportView" data-id="' + r.id + '">미리보기</button></td></tr>';
      }).join('') + '</tbody></table></div></div></div>' +
      '<p class="muted small mt">리포트는 클래스 단위로 만들고, 전체 의견과 학생별 의견을 나눠 씁니다. 출결·성적·과제 그래프는 기록된 데이터로 자동으로 채워집니다. 보낸 리포트는 회수할 수 없습니다.</p>';
  }
  function reportCard(r, sid) {
    var x = U.stu(sid), Cc = Calc();
    var month = r.month;
    var dates = Cc.attDates().filter(function (d) { return d.slice(0, 7) === month; });
    var cnt = { 출석: 0, 지각: 0, 결석: 0, 보강: 0, 조퇴: 0 }, n = 0;
    dates.forEach(function (d) { var a = st().attendance[d][sid]; if (a) { cnt[a.status]++; n++; } });
    var rate = n ? Math.round(((n - cnt.결석) / n) * 100) : 0;
    var exams = st().exams.filter(function (e) { return !e.adminOnly && e.scores[sid]; }).sort(function (a, b) { return a.date > b.date ? 1 : -1; });
    var hws = st().assignments.filter(function (a) { return a.submissions[sid] && a.due.slice(0, 7) === month; });
    var hwDone = hws.filter(function (a) { return a.submissions[sid].status !== '미제출'; }).length;
    var html = '<div class="report"><div class="report-head"><div><div class="muted small">' + U.esc(st().academy.name) + '</div><h2>' + U.esc(x.name) + ' · ' + (+month.slice(5)) + '월 학습 리포트</h2></div><span class="spacer"></span>' + U.badge(U.cls(r.classId).name, 'indigo') + '</div>';
    if (r.include.attendance) html += '<h4>출석</h4><div class="row" style="margin:8px 0 16px">' + Chart.donut(rate, { label: '출석률', size: 100 }) + '<div class="row">' + Object.keys(cnt).map(function (k) { return U.badge(k + ' ' + cnt[k]); }).join(' ') + '</div></div>';
    if (r.include.grade && exams.length) html += '<h4>성적 추이 (평균)</h4>' + Chart.line(exams.map(function (e) { return { label: e.name.replace(' 월말평가', '').replace('12월 기말 대비 모의평가', '12월 모의'), value: Cc.examAvg(e, sid) }; }), { min: 50, ticks: [50, 75, 100], h: 160 });
    if (r.include.assignment) html += '<h4 class="mt">과제</h4><p>' + (+month.slice(5)) + '월 과제 ' + hws.length + '건 중 <b>' + hwDone + '건 제출</b> (' + U.pct(hwDone, hws.length) + '%)</p>';
    html += '<h4 class="mt">선생님 의견</h4><p>' + U.esc(r.overall || '전체 의견을 입력하세요.') + '</p>' + (r.personal[sid] ? '<p style="background:#fdf8f9;padding:10px 12px;border-radius:10px"><b>' + U.esc(x.name) + ' 학생에게</b><br>' + U.esc(r.personal[sid]) + '</p>' : '') + '</div>';
    return html;
  }
  C.reportCard = reportCard;
  A.reportView = function (el) {
    var r = U.byId(st().reports, el.dataset.id), first = U.inClass(r.classId)[0];
    UI.modal({ title: '학부모 화면 미리보기 — ' + U.esc(r.title), size: 'lg', body: '<div class="row" style="margin-bottom:12px"><span class="muted">학생</span><select class="select-sm" id="rvS">' + U.inClass(r.classId).map(function (x) { return '<option value="' + x.id + '">' + U.esc(U.displayName(x)) + '</option>'; }).join('') + '</select></div><div id="rvBody">' + reportCard(r, first.id) + '</div>',
      onMount: function (w) { w.querySelector('#rvS').onchange = function (e) { w.querySelector('#rvBody').innerHTML = reportCard(r, e.target.value); }; } });
  };
  A.reportNew = function () {
    var s = st();
    UI.modal({ title: '새 학습 리포트', size: 'lg',
      body: '<div class="form-grid"><div class="field"><label>클래스</label><select class="input" name="classId" id="rpCls">' + U.classOptions(s.classes[0].id) + '</select></div><div class="field"><label>리포트 월</label><input class="input" type="month" name="month" value="' + s.today.slice(0, 7) + '"></div></div>' +
        '<div class="field"><label>제목</label><input class="input" name="title" value="' + (+s.today.slice(5, 7)) + '월 학습 리포트"></div>' +
        '<div class="field"><label>포함할 정보 (자동 그래프)</label><div><label class="check"><input type="checkbox" name="attendance" checked>출석</label><label class="check"><input type="checkbox" name="grade" checked>성적</label><label class="check"><input type="checkbox" name="assignment" checked>과제</label></div></div>' +
        '<div class="field"><label>전체 의견 (반 전체에게 공통)</label><textarea class="input" name="overall" placeholder="이번 달 진도와 반 분위기"></textarea></div>' +
        '<div class="field"><label>학생별 의견 (선택)</label><div class="row" style="flex-wrap:nowrap"><select class="input" id="rpStu" style="max-width:200px"></select><input class="input" id="rpTxt" placeholder="개별 의견"><button class="btn" id="rpAdd">추가</button></div><ul class="list small" id="rpList"></ul></div>' +
        '<div class="field"><label>발송</label><select class="input" name="when"><option value="now">즉시 발송</option><option value="reserve">예약 발송 (월말 18:00)</option><option value="draft">임시 저장</option></select></div>',
      foot: '<button class="btn" data-act="closeModal">취소</button><button class="btn primary" id="ok">저장</button>',
      onMount: function (w) {
        var personal = {};
        function fill() { w.querySelector('#rpStu').innerHTML = U.inClass(w.querySelector('#rpCls').value).map(function (x) { return '<option value="' + x.id + '">' + U.esc(U.displayName(x)) + '</option>'; }).join(''); personal = {}; w.querySelector('#rpList').innerHTML = ''; }
        w.querySelector('#rpCls').onchange = fill; fill();
        w.querySelector('#rpAdd').onclick = function () {
          var sid = w.querySelector('#rpStu').value, t = w.querySelector('#rpTxt').value.trim(); if (!t) return;
          personal[sid] = t; w.querySelector('#rpTxt').value = '';
          w.querySelector('#rpList').innerHTML = Object.keys(personal).map(function (k) { return '<li><b>' + U.esc(U.stu(k).name) + '</b><span class="grow">' + U.esc(personal[k]) + '</span></li>'; }).join('');
        };
        w.querySelector('#ok').onclick = function () {
          var d = UI.form(w), n = U.inClass(d.classId).length;
          var monthEnd = U.addDays(U.addDays(d.month + '-01', 32).slice(0, 7) + '-01', -1);
          var r = { id: U.uid('r'), title: d.title, classId: d.classId, month: d.month, include: { attendance: d.attendance, grade: d.grade, assignment: d.assignment }, overall: d.overall, personal: personal, readCount: 0,
            sentAt: d.when === 'now' ? U.nowStamp() : '', reservedAt: d.when === 'reserve' ? monthEnd + ' 18:00' : '', status: d.when === 'now' ? '발송 완료' : d.when === 'reserve' ? '예약' : '임시 저장' };
          st().reports.unshift(r);
          if (d.when !== 'draft') C.logMessage({ channel: '앱 푸시', type: '리포트', title: d.title, to: U.cls(d.classId).name + ' ' + n + '명', count: n, status: d.when === 'now' ? '발송 완료' : '예약', at: d.when === 'now' ? U.nowStamp() : r.reservedAt });
          UI.close(); C.refresh(); UI.toast('학습 리포트를 ' + r.status + ' 처리했습니다.', 'ok');
        };
      } });
  };

  /* =========================================================
   * 성적 관리
   * ========================================================= */
  P.grades = {
    title: '성적 관리',
    render: function (p) {
      var s = st(), tab = p.tab || 'table';
      var exams = s.exams.slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; });
      var exam = U.byId(s.exams, p.exam) || exams.filter(function (e) { return !e.adminOnly; })[0];
      var cid = p.cls || exam.classIds[0];
      var html = '<div class="page-head"><div><h1>성적 관리</h1><p>성적을 입력하면 학생별·반별 표와 그래프로 정리되고, 성적표로 보호자에게 보냅니다.</p></div><div class="actions">' +
        '<select class="select-sm" data-change="setParam" data-key="exam">' + exams.map(function (e) { return '<option value="' + e.id + '"' + (e.id === exam.id ? ' selected' : '') + '>' + U.esc(e.name) + (e.adminOnly ? ' (관리용)' : '') + '</option>'; }).join('') + '</select>' +
        '<select class="select-sm" data-change="setParam" data-key="cls">' + '<option value="all">전체 반</option>' + s.classes.filter(function (c) { return exam.classIds.indexOf(c.id) >= 0; }).map(function (c) { return '<option value="' + c.id + '"' + (c.id === cid ? ' selected' : '') + '>' + U.esc(c.name) + '</option>'; }).join('') + '</select>' +
        '<button class="btn primary" data-act="examNew">' + I.plus + ' 새 성적 등록</button></div></div>' +
        UI.tabs([['table', '성적 조회'], ['history', '학생별 누적'], ['stats', '성적 통계'], ['card', '성적표 관리']], tab, 'gradeTab');
      if (tab === 'table') html += gradeTable(exam, cid, p.edit === '1', p.sort || 'name');
      else if (tab === 'history') html += historyTable(cid);
      else if (tab === 'stats') html += gradeStats(exam, cid);
      else html += cardView(exam, cid, p.sid);
      return html;
    }
  };
  A.gradeTab = function (el) { C.Router.set({ tab: el.dataset.tab, edit: '' }); };

  function examRows(exam, cid) {
    return Object.keys(exam.scores).map(U.stu).filter(function (x) { return x && x.status === '재원' && (cid === 'all' || x.classIds.indexOf(cid) >= 0); });
  }
  function ranks(exam, list) {
    var arr = list.map(function (x) { return { id: x.id, v: Calc().examAvg(exam, x.id) || 0 }; }).sort(function (a, b) { return b.v - a.v; });
    var r = {}; arr.forEach(function (o, i) { r[o.id] = i > 0 && o.v === arr[i - 1].v ? r[arr[i - 1].id] : i + 1; });
    return r;
  }
  function tone(v) { return v >= 95 ? 'score-hi' : v < 70 ? 'score-lo' : ''; }

  function gradeTable(exam, cid, edit, sort) {
    var list = examRows(exam, cid), rk = ranks(exam, list), Cc = Calc();
    if (sort === 'rank') list.sort(function (a, b) { return rk[a.id] - rk[b.id]; });
    else list.sort(function (a, b) { return U.displayName(a) < U.displayName(b) ? -1 : 1; });
    var subAvg = {};
    exam.subjects.forEach(function (k) { subAvg[k] = U.round1(U.avg(list.map(function (x) { return +exam.scores[x.id][k]; }).filter(function (v) { return !isNaN(v); }))); });
    var overall = Cc.examOverall(exam, cid);
    return '<div class="card"><div class="card-body" style="padding-top:18px"><div class="row" style="margin-bottom:12px"><b>' + U.esc(exam.name) + '</b><span class="muted small">' + exam.date + ' · ' + exam.term + ' · ' + list.length + '명 응시</span>' +
      (exam.adminOnly ? U.badge('학원 관리용 (보호자 비공개)', 'gray') : exam.notified ? U.badge('보호자 알림 발송 ' + exam.notifiedAt, 'green') : U.badge('알림 미발송 (앱에서 조회 가능)', 'orange')) +
      '<span class="spacer"></span>' +
      '<button class="btn sm" data-act="setParam" data-key="sort" data-value="' + (sort === 'rank' ? 'name' : 'rank') + '">' + (sort === 'rank' ? '이름순' : '석차순') + '</button>' +
      '<button class="btn sm" data-act="gradeExport" data-id="' + exam.id + '" data-cls="' + cid + '">' + I.download + ' 엑셀</button>' +
      (edit ? '<button class="btn sm primary" data-act="gradeSave" data-id="' + exam.id + '">저장</button>' : '<button class="btn sm" data-act="setParam" data-key="edit" data-value="1">점수 수정</button>') +
      (!exam.adminOnly ? '<button class="btn sm kakao" data-act="gradeNotify" data-id="' + exam.id + '">보호자 알림</button>' : '') + '</div>' +
      '<div class="table-wrap"><table class="tbl"><thead><tr><th>학생 이름</th><th>반</th>' + exam.subjects.map(function (k) { return '<th class="num">' + k + '</th>'; }).join('') + '<th class="num avg">평균</th><th class="num">석차</th><th>코멘트</th></tr></thead><tbody>' +
      list.map(function (x) {
        var row = exam.scores[x.id], av = Cc.examAvg(exam, x.id);
        return '<tr><td><b>' + U.esc(U.displayName(x)) + '</b></td><td class="small muted">' + U.esc(U.cls(x.classIds[0]).name) + '</td>' +
          exam.subjects.map(function (k) { return '<td class="num ' + (edit ? '' : tone(row[k])) + '">' + (edit ? '<input class="input" style="width:64px;padding:5px;text-align:center" type="number" min="0" max="' + exam.maxScore + '" data-sid="' + x.id + '" data-sub="' + k + '" value="' + (row[k] != null ? row[k] : '') + '">' : (row[k] != null ? row[k] : '-')) + '</td>'; }).join('') +
          '<td class="num avg">' + (av == null ? '-' : av.toFixed(1)) + '</td><td class="num">' + rk[x.id] + '</td>' +
          '<td class="small">' + (edit ? '<input class="input" style="padding:5px 8px" data-sid="' + x.id + '" data-sub="_comment" value="' + U.esc(exam.comments[x.id] || '') + '">' : U.esc(exam.comments[x.id] || '')) + '</td></tr>';
      }).join('') + '</tbody><tfoot><tr><td>반 평균</td><td></td>' + exam.subjects.map(function (k) { return '<td class="num">' + subAvg[k] + '</td>'; }).join('') + '<td class="num avg">' + overall + '</td><td></td><td></td></tr></tfoot></table></div>' +
      '<p class="muted small mt">보호자는 앱·알림톡 링크에서 <b>자기 자녀의 점수와 반 평균만</b> 봅니다. 95점 이상은 초록, 70점 미만은 빨강으로 표시합니다.</p></div></div>';
  }
  A.gradeSave = function (el) {
    var exam = U.byId(st().exams, el.dataset.id);
    document.querySelectorAll('#view input[data-sid]').forEach(function (inp) {
      if (inp.dataset.sub === '_comment') { if (inp.value.trim()) exam.comments[inp.dataset.sid] = inp.value.trim(); else delete exam.comments[inp.dataset.sid]; return; }
      var v = inp.value === '' ? null : Math.max(0, Math.min(exam.maxScore, +inp.value));
      exam.scores[inp.dataset.sid][inp.dataset.sub] = v;
    });
    S.save(); C.Router.set({ edit: '' }); UI.toast('성적을 저장했습니다.', 'ok');
  };
  A.gradeNotify = function (el) {
    var exam = U.byId(st().exams, el.dataset.id), n = Object.keys(exam.scores).length;
    var tpl = U.byId(st().templates, 'tp3'), x = U.stu(Object.keys(exam.scores)[0]);
    UI.modal({ title: '성적 알림 발송', body: '<p><b>' + U.esc(exam.name) + '</b> 결과를 보호자 ' + n + '명에게 보냅니다. 링크를 누르면 자녀 성적표(자녀 점수 + 반 평균)가 열립니다.</p>' + UI.kakaoPreview('성적 안내', U.fill(tpl.body, { 학원명: st().academy.name, 학생명: x.name, 시험명: exam.name }), '성적표 보기'),
      foot: '<button class="btn" data-act="closeModal">취소</button><button class="btn" id="app">앱 푸시만</button><button class="btn kakao" id="kk">알림톡 + 앱 푸시</button>',
      onMount: function (w) {
        function send(kakao) {
          exam.notified = true; exam.notifiedAt = U.nowStamp();
          C.logMessage({ channel: '앱 푸시', type: '성적', title: exam.name + ' 성적 등록', to: '학생·보호자 ' + n + '명', count: n });
          if (kakao) C.logMessage({ channel: '알림톡', type: '성적', title: exam.name + ' 성적 안내', to: '보호자 ' + n + '명', count: n });
          UI.close(); C.refresh(); UI.toast(kakao ? '💬 알림톡과 앱 푸시를 보냈습니다.' : '🔔 앱 푸시를 보냈습니다.', kakao ? 'kakao' : 'ok');
        }
        w.querySelector('#app').onclick = function () { send(false); };
        w.querySelector('#kk').onclick = function () { send(true); };
      } });
  };
  A.gradeExport = function (el) {
    var exam = U.byId(st().exams, el.dataset.id), list = examRows(exam, el.dataset.cls), rk = ranks(exam, list);
    var rows = [['학생', '반'].concat(exam.subjects).concat(['평균', '석차', '코멘트'])];
    list.forEach(function (x) { var r = exam.scores[x.id]; rows.push([U.displayName(x), U.cls(x.classIds[0]).name].concat(exam.subjects.map(function (k) { return r[k]; })).concat([Calc().examAvg(exam, x.id), rk[x.id], exam.comments[x.id] || ''])); });
    U.download('성적_' + exam.name + '.csv', U.csv(rows));
  };

  function historyTable(cid) {
    var exams = st().exams.filter(function (e) { return !e.adminOnly; }).sort(function (a, b) { return a.date > b.date ? 1 : -1; });
    var list = (cid === 'all' ? U.active() : U.inClass(cid)).filter(function (x) { return exams.some(function (e) { return e.scores[x.id]; }); });
    var Cc = Calc();
    return '<div class="card"><div class="card-body" style="padding-top:18px"><p class="muted small" style="margin-top:0">학생별로 시험을 쌓아 본 표입니다. 각 칸은 그 시험의 과목 평균이고, 변화는 첫 시험 대비입니다.</p><div class="table-wrap"><table class="tbl"><thead><tr><th>학생</th>' + exams.map(function (e) { return '<th class="num">' + U.esc(e.name.replace(' 월말평가', '').replace('12월 기말 대비 모의평가', '12월 모의')) + '</th>'; }).join('') + '<th class="num">변화</th><th>추이</th></tr></thead><tbody>' +
      list.map(function (x) {
        var vals = exams.map(function (e) { return Cc.examAvg(e, x.id); });
        var f = vals.filter(function (v) { return v != null; });
        var ch = f.length > 1 ? U.round1(f[f.length - 1] - f[0]) : 0;
        var spark = sparkline(f);
        return '<tr class="clickable" data-act="studentOpenGrade" data-id="' + x.id + '"><td><b>' + U.esc(U.displayName(x)) + '</b></td>' + vals.map(function (v) { return '<td class="num ' + tone(v) + '">' + (v == null ? '-' : v.toFixed(1)) + '</td>'; }).join('') + '<td class="num ' + (ch > 0 ? 'score-hi' : ch < 0 ? 'score-lo' : '') + '">' + (ch > 0 ? '▲' : ch < 0 ? '▼' : '') + Math.abs(ch) + '</td><td>' + spark + '</td></tr>';
      }).join('') + '</tbody></table></div></div></div>';
  }
  function sparkline(vals) {
    if (vals.length < 2) return '';
    var min = Math.min.apply(null, vals) - 2, max = Math.max.apply(null, vals) + 2, w = 90, h = 26;
    var d = vals.map(function (v, i) { return (i ? 'L' : 'M') + (i * w / (vals.length - 1)).toFixed(1) + ' ' + (h - ((v - min) / (max - min)) * h).toFixed(1); }).join(' ');
    return '<svg width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '"><path d="' + d + '" fill="none" stroke="var(--primary)" stroke-width="2"/></svg>';
  }
  A.studentOpenGrade = function (el) { C.openStudent(el.dataset.id, 'grade'); };

  function gradeStats(exam, cid) {
    var list = examRows(exam, cid), Cc = Calc();
    var subBars = exam.subjects.map(function (k, i) { return { label: k, value: U.round1(U.avg(list.map(function (x) { return +exam.scores[x.id][k] || 0; }))), color: ['#a31f34', '#22b07d', '#f59f3a', '#0ea5e9'][i % 4] }; });
    var bins = [['60 미만', 0, 60], ['60~69', 60, 70], ['70~79', 70, 80], ['80~89', 80, 90], ['90~100', 90, 101]];
    var dist = bins.map(function (b) { return { label: b[0], value: list.filter(function (x) { var v = Cc.examAvg(exam, x.id); return v >= b[1] && v < b[2]; }).length, color: '#ed8e9b' }; });
    var exams = st().exams.filter(function (e) { return !e.adminOnly; }).sort(function (a, b) { return a.date > b.date ? 1 : -1; });
    var classes = st().classes.filter(function (c) { return exam.classIds.indexOf(c.id) >= 0; });
    var series = classes.map(function (c) { return { color: c.color, name: c.name, values: exams.map(function (e) { return Cc.examOverall(e, c.id); }) }; });
    var sorted = list.map(function (x) { return { x: x, v: Cc.examAvg(exam, x.id) }; }).sort(function (a, b) { return b.v - a.v; });
    return '<div class="grid g2"><div class="card"><div class="card-head"><h3>과목별 평균</h3><span class="muted small" style="margin-left:auto">' + U.esc(exam.name) + '</span></div><div class="card-body">' + Chart.bars(subBars, { max: 100, ticks: [0, 50, 100], fmt: function (v) { return v; } }) + '</div></div>' +
      '<div class="card"><div class="card-head"><h3>평균 점수 분포</h3><span class="muted small" style="margin-left:auto">' + list.length + '명</span></div><div class="card-body">' + Chart.bars(dist, { fmt: function (v) { return v + '명'; } }) + '</div></div></div>' +
      '<div class="grid g-wide mt"><div class="card"><div class="card-head"><h3>반별 평균 추이</h3></div><div class="card-body">' + Chart.line(exams.map(function (e) { return { label: e.name.replace(' 월말평가', '').replace('12월 기말 대비 모의평가', '12월 모의') }; }), { series: series, min: 60, ticks: [60, 70, 80, 90, 100] }) + '<div class="legend">' + series.map(function (sr) { return '<span><i style="background:' + sr.color + '"></i>' + U.esc(sr.name) + '</span>'; }).join('') + '</div></div></div>' +
      '<div class="card"><div class="card-head"><h3>상위 5명 · 관심 필요 5명</h3></div><div class="card-body"><ul class="list">' + sorted.slice(0, 5).map(function (o, i) { return '<li><b style="width:18px">' + (i + 1) + '</b><span class="grow">' + U.esc(U.displayName(o.x)) + '</span><span class="score-hi">' + o.v + '</span></li>'; }).join('') + '</ul><hr style="border:0;border-top:1px dashed var(--line)"><ul class="list">' + sorted.slice(-5).reverse().map(function (o) { return '<li><span class="bullet" style="background:var(--red)"></span><span class="grow">' + U.esc(U.displayName(o.x)) + '</span><span class="score-lo">' + o.v + '</span></li>'; }).join('') + '</ul></div></div></div>';
  }

  function scoreCard(exam, sid) {
    var x = U.stu(sid), Cc = Calc(), row = exam.scores[sid];
    var list = examRows(exam, 'all'), rk = ranks(exam, list);
    var exams = st().exams.filter(function (e) { return !e.adminOnly && e.scores[sid]; }).sort(function (a, b) { return a.date > b.date ? 1 : -1; });
    return '<div class="report"><div class="report-head"><div><div class="muted small">' + U.esc(st().academy.name) + ' · ' + exam.term + '</div><h2>' + U.esc(exam.name) + ' 성적표</h2></div><span class="spacer"></span><div class="right"><b style="font-size:18px">' + U.esc(x.name) + '</b><div class="muted small">' + U.esc(x.school) + ' ' + x.grade + '학년 · ' + U.esc(U.cls(x.classIds[0]).name) + '</div></div></div>' +
      '<table class="tbl"><thead><tr><th>과목</th><th class="num">내 점수</th><th class="num">반 평균</th><th class="num">차이</th><th style="width:40%">비교</th></tr></thead><tbody>' +
      exam.subjects.map(function (k) {
        var my = row[k], av = U.round1(U.avg(list.map(function (y) { return +exam.scores[y.id][k] || 0; }))), df = U.round1(my - av);
        return '<tr><td><b>' + k + '</b></td><td class="num"><span class="score-pill" style="background:#fbf1f2;color:var(--primary)">' + my + '</span></td><td class="num">' + av + '</td><td class="num ' + (df >= 0 ? 'score-hi' : 'score-lo') + '">' + (df >= 0 ? '+' : '') + df + '</td><td>' + Chart.hbar(my, 100) + '<div style="height:4px"></div>' + Chart.hbar(av, 100, '#f5c7cd') + '</td></tr>';
      }).join('') + '</tbody><tfoot><tr><td>평균</td><td class="num">' + Cc.examAvg(exam, sid) + '</td><td class="num">' + Cc.examOverall(exam, 'all') + '</td><td></td><td>석차 ' + rk[sid] + ' / ' + list.length + '</td></tr></tfoot></table>' +
      (exams.length > 1 ? '<h4 class="mt">평균 점수 추이</h4>' + Chart.line(exams.map(function (e) { return { label: e.name.replace(' 월말평가', '').replace('12월 기말 대비 모의평가', '12월 모의') }; }), { series: [{ color: 'var(--primary)', values: exams.map(function (e) { return Cc.examAvg(e, sid); }) }, { color: '#f5c7cd', values: exams.map(function (e) { return Cc.examOverall(e, 'all'); }) }], min: 50, ticks: [50, 75, 100], h: 170 }) + '<div class="legend"><span><i style="background:var(--primary)"></i>' + U.esc(x.name) + '</span><span><i style="background:#f5c7cd"></i>전체 평균</span></div>' : '') +
      '<h4 class="mt">선생님 코멘트</h4><p>' + U.esc(exam.comments[sid] || '꾸준히 잘 하고 있습니다. 다음 시험도 함께 준비해요.') + '</p></div>';
  }
  function cardView(exam, cid, sid) {
    var list = examRows(exam, cid).sort(function (a, b) { return U.displayName(a) < U.displayName(b) ? -1 : 1; });
    sid = sid && exam.scores[sid] ? sid : list[0].id;
    return '<div class="grid" style="grid-template-columns:260px 1fr"><div class="card"><div class="card-body" style="padding-top:16px;max-height:720px;overflow:auto"><div class="row" style="margin-bottom:10px"><b>학생 선택</b><span class="spacer"></span><button class="btn sm kakao" data-act="cardSendAll" data-id="' + exam.id + '" data-cls="' + cid + '">전체 발송</button></div><ul class="list">' +
      list.map(function (x) { return '<li style="cursor:pointer;padding:8px 6px;border-radius:8px;' + (x.id === sid ? 'background:var(--primary-50)' : '') + '" data-act="setParam" data-key="sid" data-value="' + x.id + '">' + U.avatar(x.name, 26) + '<span class="grow">' + U.esc(U.displayName(x)) + '</span><span class="small muted">' + Calc().examAvg(exam, x.id) + '</span></li>'; }).join('') + '</ul></div></div>' +
      '<div><div class="row" style="margin-bottom:10px"><span class="spacer"></span><button class="btn" data-act="cardPrint" data-id="' + exam.id + '" data-sid="' + sid + '">인쇄 / PDF</button><button class="btn kakao" data-act="cardSend" data-id="' + exam.id + '" data-sid="' + sid + '">이 학생 성적표 알림톡 발송</button></div>' + scoreCard(exam, sid) + '</div></div>';
  }
  A.cardPrint = function (el) {
    var exam = U.byId(st().exams, el.dataset.id);
    UI.modal({ title: '성적표 인쇄', size: 'lg', body: scoreCard(exam, el.dataset.sid), foot: '<button class="btn" data-act="closeModal">닫기</button><button class="btn primary" id="pr">인쇄</button>', focus: false,
      onMount: function (w) { w.querySelector('#pr').onclick = function () { document.body.classList.add('print-modal'); window.print(); document.body.classList.remove('print-modal'); }; } });
  };
  A.cardSend = function (el) {
    var x = U.stu(el.dataset.sid), exam = U.byId(st().exams, el.dataset.id);
    C.logMessage({ channel: '알림톡', type: '성적', title: exam.name + ' 성적표', to: x.name + ' 보호자', count: 1 }); S.save();
    UI.toast('💬 ' + U.esc(x.name) + ' 보호자에게 성적표 링크를 보냈습니다.', 'kakao');
  };
  A.cardSendAll = function (el) {
    var exam = U.byId(st().exams, el.dataset.id), n = examRows(exam, el.dataset.cls).length;
    UI.confirm('성적표를 보호자 ' + n + '명에게 알림톡으로 보냅니다.', function () {
      C.logMessage({ channel: '알림톡', type: '성적', title: exam.name + ' 성적표 일괄 발송', to: '보호자 ' + n + '명', count: n }); S.save();
      UI.toast('💬 성적표 ' + n + '건을 보냈습니다.', 'kakao');
    }, '발송');
  };

  A.examNew = function () {
    var s = st();
    UI.modal({ title: '새 성적 등록 (1/2) 시험 정보', size: 'lg',
      body: '<div class="form-grid"><div class="field"><label>시험명</label><input class="input" name="name" placeholder="예: 12월 단원평가"></div><div class="field"><label>시험일</label><input class="input" type="date" name="date" value="' + s.today + '"></div></div>' +
        '<div class="field"><label>응시 클래스</label><div>' + s.classes.map(function (c) { return '<label class="check"><input type="checkbox" name="classIds" data-multi="1" value="' + c.id + '">' + U.esc(c.name) + '</label>'; }).join('') + '</div></div>' +
        '<div class="field"><label>과목</label><div>' + ['국어', '수학', '영어', '과학', '사회'].map(function (k) { return '<label class="check"><input type="checkbox" name="subjects" data-multi="1" value="' + k + '"' + (k === '수학' ? ' checked' : '') + '>' + k + '</label>'; }).join('') + '</div></div>' +
        '<div class="form-grid"><div class="field"><label>만점</label><input class="input" type="number" name="maxScore" value="100"></div><div class="field"><label>시험지 첨부</label><input class="input" type="file" name="att"></div></div>' +
        '<label class="check"><input type="checkbox" name="adminOnly"> 학원 관리용 (학생·보호자에게 공개하지 않음)</label>',
      foot: '<button class="btn" data-act="closeModal">취소</button><button class="btn primary" id="next">다음: 점수 입력</button>',
      onMount: function (w) {
        w.querySelector('#next').onclick = function () {
          var d = UI.form(w);
          if (!d.name || !d.classIds.length || !d.subjects.length) { UI.toast('시험명, 클래스, 과목을 선택하세요.'); return; }
          var f = w.querySelector('input[type=file]').files[0];
          scoreEntry({ id: U.uid('e'), name: d.name, date: d.date, term: '2026년 2학기', classIds: d.classIds, subjects: d.subjects, maxScore: +d.maxScore || 100, adminOnly: d.adminOnly, notified: false, notifiedAt: '', scores: {}, comments: {}, attachment: f ? f.name : '' });
        };
      } });
  };
  function scoreEntry(exam) {
    var list = U.active().filter(function (x) { return x.classIds.some(function (c) { return exam.classIds.indexOf(c) >= 0; }); });
    UI.modal({ title: '새 성적 등록 (2/2) 점수 입력 — ' + U.esc(exam.name), size: 'xl',
      body: '<p class="muted small" style="margin-top:0">빈칸은 미응시로 처리합니다. Tab 키로 다음 칸으로 이동합니다.</p><div class="table-wrap"><table class="tbl"><thead><tr><th>학생</th>' + exam.subjects.map(function (k) { return '<th class="num">' + k + '</th>'; }).join('') + '<th>코멘트</th></tr></thead><tbody>' +
        list.map(function (x) { return '<tr><td>' + U.esc(U.displayName(x)) + '</td>' + exam.subjects.map(function (k) { return '<td class="num"><input class="input" style="width:70px;padding:5px;text-align:center" type="number" min="0" max="' + exam.maxScore + '" data-sid="' + x.id + '" data-sub="' + k + '"></td>'; }).join('') + '<td><input class="input" style="padding:5px 8px" data-sid="' + x.id + '" data-sub="_c"></td></tr>'; }).join('') +
        '</tbody></table></div>' + (exam.adminOnly ? '' : '<label class="check mt"><input type="checkbox" id="notify" checked> 등록 후 학생·보호자에게 알림 발송 (해제해도 앱에서 성적은 볼 수 있음)</label>'),
      foot: '<button class="btn" id="fill">예시 점수 채우기</button><span class="spacer"></span><button class="btn" data-act="closeModal">취소</button><button class="btn primary" id="ok">성적 등록</button>',
      onMount: function (w) {
        w.querySelector('#fill').onclick = function () { w.querySelectorAll('input[type=number]').forEach(function (i) { i.value = 60 + Math.floor(Math.random() * 41); }); };
        w.querySelector('#ok').onclick = function () {
          w.querySelectorAll('input[data-sid]').forEach(function (i) {
            var sid = i.dataset.sid;
            if (i.dataset.sub === '_c') { if (i.value.trim()) exam.comments[sid] = i.value.trim(); return; }
            if (i.value === '') return;
            exam.scores[sid] = exam.scores[sid] || {};
            exam.scores[sid][i.dataset.sub] = Math.max(0, Math.min(exam.maxScore, +i.value));
          });
          if (!Object.keys(exam.scores).length) { UI.toast('점수를 1개 이상 입력하세요.'); return; }
          var nt = w.querySelector('#notify');
          if (nt && nt.checked) { exam.notified = true; exam.notifiedAt = U.nowStamp(); C.logMessage({ channel: '앱 푸시', type: '성적', title: exam.name + ' 성적 등록', to: Object.keys(exam.scores).length + '명', count: Object.keys(exam.scores).length }); }
          st().exams.push(exam); UI.close(); C.Router.go('grades', { exam: exam.id }); S.save();
          UI.toast('성적을 등록했습니다.', 'ok');
        };
      } });
  }

  /* =========================================================
   * 자료실
   * ========================================================= */
  P.materials = {
    title: '자료실',
    render: function (p) {
      var cid = p.cls || 'all';
      var list = st().materials.filter(function (m) { return cid === 'all' || m.classId === cid; });
      return '<div class="page-head"><div><h1>자료실</h1><p>학습자료는 파일만 따로 올리고, 피드에 첨부한 파일도 이곳에 모입니다. (개당 50MB, 한 번에 30개)</p></div><div class="actions"><select class="select-sm" data-change="setParam" data-key="cls">' + U.classOptions(cid, true) + '</select><label class="btn primary" style="cursor:pointer">' + I.plus + ' 자료 올리기<input type="file" multiple class="hide" data-change="matUpload" data-cls="' + (cid === 'all' ? st().classes[0].id : cid) + '"></label></div></div>' +
        '<div class="card"><div class="card-body"><div class="table-wrap"><table class="tbl"><thead><tr><th>파일</th><th>클래스</th><th>출처</th><th>크기</th><th>올린 사람</th><th>날짜</th><th></th></tr></thead><tbody>' +
        (list.map(function (m) { return '<tr><td><b>📄 ' + U.esc(m.name) + '</b></td><td>' + U.esc(U.cls(m.classId).name) + '</td><td>' + U.badge(m.from, m.from === '피드 첨부' ? 'purple' : 'indigo') + '</td><td>' + m.size + '</td><td>' + U.esc(m.by) + '</td><td>' + m.date + '</td><td><button class="btn sm" data-act="matDel" data-id="' + m.id + '">삭제</button></td></tr>'; }).join('') || '<tr><td colspan="7">' + UI.empty('자료가 없습니다.') + '</td></tr>') +
        '</tbody></table></div></div></div>';
    }
  };
  A.matUpload = function (el) {
    var me = U.staff(st().me.staffId);
    Array.prototype.forEach.call(el.files, function (f) {
      st().materials.unshift({ id: U.uid('m'), name: f.name, classId: el.dataset.cls, size: f.size > 1048576 ? (f.size / 1048576).toFixed(1) + 'MB' : Math.max(1, Math.round(f.size / 1024)) + 'KB', date: st().today, by: me.name, from: '학습자료' });
    });
    C.refresh(); UI.toast('자료를 올렸습니다. (데모: 파일 이름만 저장)', 'ok');
  };
  A.matDel = function (el) { st().materials = st().materials.filter(function (m) { return m.id !== el.dataset.id; }); C.refresh(); };

  /* =========================================================
   * LIVE 화상강의
   * ========================================================= */
  P.live = {
    title: 'LIVE 화상강의',
    render: function () {
      return '<div class="page-head"><div><h1>LIVE 화상강의</h1><p>클래스 전용 화상 수업 일정을 만들고 학생에게 입장 링크를 보냅니다. (데모: 실제 화상 연결 없음)</p></div><div class="actions"><button class="btn primary" data-act="liveNew">' + I.plus + ' 수업 만들기</button></div></div>' +
        '<div class="grid g2">' + st().lives.map(function (l) {
          return '<div class="card card-pad"><div class="row">' + U.badge(l.status) + '<b>' + U.esc(l.title) + '</b></div><p class="muted">' + U.esc(U.cls(l.classId).name) + ' · ' + l.at + ' · ' + l.duration + '분 · 진행 ' + U.esc(l.host) + (l.attendees ? ' · 참여 ' + l.attendees + '명' : '') + '</p>' +
            '<div class="row">' + (l.status === '예정' ? '<button class="btn primary" data-act="liveEnter" data-id="' + l.id + '">' + I.video + ' 입장</button><button class="btn" data-act="liveShare" data-id="' + l.id + '">입장 링크 보내기</button>' : '<button class="btn" disabled>종료된 수업</button>') + '</div></div>';
        }).join('') + '</div>';
    }
  };
  A.liveNew = function () {
    UI.modal({ title: 'LIVE 수업 만들기', body: '<div class="field"><label>제목</label><input class="input" name="title"></div><div class="field"><label>클래스</label><select class="input" name="classId">' + U.classOptions(st().classes[0].id) + '</select></div><div class="form-grid"><div class="field"><label>시작</label><input class="input" type="datetime-local" name="at" value="' + U.addDays(st().today, 2) + 'T20:00"></div><div class="field"><label>시간(분)</label><input class="input" type="number" name="duration" value="50"></div></div>',
      foot: '<button class="btn" data-act="closeModal">취소</button><button class="btn primary" id="ok">만들기</button>',
      onMount: function (w) { w.querySelector('#ok').onclick = function () { var d = UI.form(w); if (!d.title) return; st().lives.unshift({ id: U.uid('lv'), title: d.title, classId: d.classId, at: d.at.replace('T', ' '), duration: +d.duration, status: '예정', host: U.staff(st().me.staffId).name }); UI.close(); C.refresh(); }; } });
  };
  A.liveEnter = function (el) {
    var l = U.byId(st().lives, el.dataset.id);
    UI.modal({ title: U.esc(l.title), size: 'lg', body: '<div style="background:#221a19;border-radius:14px;height:320px;display:grid;place-items:center;color:#e0aab1"><div class="center">' + I.video + '<p>화상 수업 화면 자리 (데모)</p><p class="small">실제 서비스에서는 화상 솔루션(예: 별도 화상회의 API)을 연결해야 합니다.</p></div></div>' });
  };
  A.liveShare = function (el) {
    var l = U.byId(st().lives, el.dataset.id), n = U.inClass(l.classId).length;
    C.logMessage({ channel: '앱 푸시', type: '일반', title: l.title + ' 입장 링크', to: U.cls(l.classId).name + ' ' + n + '명', count: n }); S.save();
    UI.toast('🔔 ' + n + '명에게 입장 링크를 보냈습니다.', 'ok');
  };
})();
