/* =========================================================
 * 대시보드 · 수강생 관리 · 클래스 · 출결 관리 · 데스크 출석
 * ========================================================= */
(function () {
  'use strict';
  var C = window.ClassOn, S = C.Store, U = C.U, UI = C.UI, I = C.I, Chart = C.Chart, P = C.Pages, A = C.Actions;
  function st() { return S.state; }

  /* ---------- 공통 계산 ---------- */
  var Calc = {
    attDates: function () { return Object.keys(st().attendance).sort(); },
    dayCounts: function (date, cid) {
      var day = st().attendance[date] || {};
      var list = cid && cid !== 'all' ? U.inClass(cid) : U.active();
      var r = { 출석: 0, 지각: 0, 결석: 0, 보강: 0, 조퇴: 0, 미체크: 0, total: list.length };
      list.forEach(function (s) { var a = day[s.id]; r[a ? a.status : '미체크'] += 1; });
      r.present = r.출석 + r.지각 + r.보강 + r.조퇴;
      r.rate = r.total ? Math.round((r.present / r.total) * 100) : 0;
      return r;
    },
    studentRate: function (sid, days) {
      var dates = Calc.attDates().slice(-(days || 20)), p = 0, n = 0, cnt = { 출석: 0, 지각: 0, 결석: 0, 보강: 0, 조퇴: 0 };
      dates.forEach(function (d) { var a = st().attendance[d][sid]; if (!a) return; n++; cnt[a.status]++; if (a.status !== '결석') p++; });
      return { rate: n ? Math.round((p / n) * 100) : 0, n: n, cnt: cnt };
    },
    latestExam: function (includeAdmin) {
      var ex = st().exams.filter(function (e) { return includeAdmin || !e.adminOnly; }).slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; });
      return ex[0];
    },
    examAvg: function (exam, sid) {
      var row = exam && exam.scores[sid]; if (!row) return null;
      var vals = exam.subjects.map(function (k) { return row[k]; }).filter(function (v) { return v != null && v !== ''; });
      return vals.length ? U.round1(U.avg(vals.map(Number))) : null;
    },
    examOverall: function (exam, cid) {
      var vals = [];
      Object.keys(exam.scores).forEach(function (sid) {
        var s = U.stu(sid); if (!s || s.status !== '재원') return;
        if (cid && cid !== 'all' && s.classIds.indexOf(cid) < 0) return;
        var a = Calc.examAvg(exam, sid); if (a != null) vals.push(a);
      });
      return vals.length ? U.round1(U.avg(vals)) : 0;
    },
    invoiceOf: function (sid, month) { return st().invoices.filter(function (i) { return i.studentId === sid && i.month === month; })[0]; },
    month: function () { return st().today.slice(0, 7); }
  };
  C.Calc = Calc;

  function notifyChannels(kind) {
    var n = st().academy.notify[kind] || {};
    var ch = [];
    if (n.app) ch.push('앱 푸시');
    if (n.kakao) ch.push('알림톡');
    if (n.sms) ch.push('문자');
    return ch;
  }
  C.notifyChannels = notifyChannels;

  /* =========================================================
   * 대시보드
   * ========================================================= */
  /* ---------- 대시보드 전용 그림 ---------- */
  var gid = 0;
  function gDonut(pct, size, sub) {
    gid++;
    var r = 58, c = 2 * Math.PI * r, v = Math.max(0, Math.min(100, pct));
    return '<svg class="gdonut" viewBox="0 0 160 160" width="' + size + '" height="' + size + '" role="img" aria-label="' + v + '%">' +
      '<defs><linearGradient id="gd' + gid + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ef9ba6"/><stop offset="1" stop-color="#880028"/></linearGradient></defs>' +
      '<circle cx="80" cy="80" r="' + r + '" fill="none" stroke="#f1eeec" stroke-width="24"/>' +
      '<circle cx="80" cy="80" r="' + r + '" fill="none" stroke="url(#gd' + gid + ')" stroke-width="24" stroke-dasharray="' + (c * v / 100).toFixed(1) + ' ' + c.toFixed(1) + '" transform="rotate(-90 80 80)"/>' +
      '<text x="80" y="' + (sub ? 84 : 89) + '" text-anchor="middle" class="gd-num">' + v + '%</text>' +
      (sub ? '<text x="80" y="104" text-anchor="middle" class="gd-sub">' + sub + '</text>' : '') + '</svg>';
  }
  function ring(pct) {
    var r = 9, c = 2 * Math.PI * r;
    return '<svg class="ring" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><circle cx="12" cy="12" r="' + r + '" fill="none" stroke="#f1e3e5" stroke-width="3.2"/><circle cx="12" cy="12" r="' + r + '" fill="none" stroke="#a31f34" stroke-width="3.2" stroke-linecap="round" stroke-dasharray="' + (c * pct / 100).toFixed(1) + ' ' + c.toFixed(1) + '" transform="rotate(-90 12 12)"/></svg>';
  }
  function hwStatus(a) {
    var keys = Object.keys(a.submissions), done = keys.filter(function (k) { return a.submissions[k].status !== '미제출'; }).length;
    var st0 = done === keys.length ? '완료' : a.due < st().today ? '미완료' : '진행 중';
    return { n: keys.length, done: done, label: st0, cls: st0 === '완료' ? 'st-done' : st0 === '미완료' ? 'st-miss' : 'st-prog' };
  }
  function attMonth(month, cid) {
    var list = cid && cid !== 'all' ? U.inClass(cid) : U.active();
    var cnt = { 출석: 0, 지각: 0, 결석: 0, 보강: 0, 조퇴: 0 }, n = 0;
    Calc.attDates().filter(function (d) { return d.slice(0, 7) === month; }).forEach(function (d) {
      var day = st().attendance[d];
      list.forEach(function (x) { var a = day[x.id]; if (a) { cnt[a.status]++; n++; } });
    });
    var absent = cnt.결석, present = n - absent;
    return { cnt: cnt, n: n, present: n ? Math.round(present / n * 100) : 0, absent: n ? 100 - Math.round(present / n * 100) : 0, list: list };
  }

  P.dashboard = {
    title: '대시보드',
    render: function (p) {
      var s = st(), today = s.today, month = Calc.month();
      var active = U.active(), me = U.staff(s.me.staffId) || s.staff[0];
      var todayDow = U.dow(today);
      var todayClasses = s.classes.filter(function (c) { return c.days.indexOf(todayDow) >= 0; });

      // 학생 성취도: 가장 최근 공개 시험
      var ex = Calc.latestExam();
      var overall = Math.round(Calc.examOverall(ex));
      var subjAvg = ex.subjects.map(function (sub) {
        var vals = active.map(function (x) { var r = ex.scores[x.id]; return r && r[sub] != null && r[sub] !== '' ? +r[sub] : null; }).filter(function (v) { return v != null; });
        return { sub: sub, avg: vals.length ? Math.round(U.avg(vals)) : 0 };
      });
      var weekAs = s.assignments.filter(function (a) { return a.due >= U.addDays(today, -6) && a.due <= U.addDays(today, 7); });
      var subTotal = 0, subDone = 0, pendingSubs = 0;
      weekAs.forEach(function (a) { Object.keys(a.submissions).forEach(function (k) { subTotal++; if (a.submissions[k].status !== '미제출') subDone++; }); });
      s.assignments.filter(function (a) { return a.due <= today && a.due >= U.addDays(today, -7); }).forEach(function (a) { Object.keys(a.submissions).forEach(function (k) { if (a.submissions[k].status === '제출') pendingSubs++; }); });
      var hwRate = subTotal ? Math.round(subDone / subTotal * 100) : 0;

      // 출석률 (반·월 선택)
      var months = []; Calc.attDates().forEach(function (d) { var m = d.slice(0, 7); if (months.indexOf(m) < 0) months.push(m); });
      var aCls = p.acls || 'all', aMonth = months.indexOf(p.amonth) >= 0 ? p.amonth : month;
      var am = attMonth(aMonth, aCls);

      // 성적 상위 학생
      var rank = active.map(function (x) { return { x: x, v: Calc.examAvg(ex, x.id) }; }).filter(function (r) { return r.v != null; }).sort(function (a, b) { return b.v - a.v; }).slice(0, 5);

      // 과제 표
      var hCls = p.hcls || 'all';
      var hws = s.assignments.filter(function (a) { return hCls === 'all' || a.classId === hCls; }).slice().sort(function (a, b) { return a.due < b.due ? 1 : -1; }).slice(0, 6);

      // 공지
      var notices = s.notices.filter(function (n) { return !n.reservedAt; }).slice(0, 4);

      // 날짜 줄
      var sel = p.day || today;
      var days = []; for (var i = -3; i <= 7; i++) days.push(U.addDays(today, i));
      function eventsOf(d) {
        return {
          exams: s.exams.filter(function (e) { return e.date === d; }),
          hw: s.assignments.filter(function (a) { return a.due === d; }),
          classes: s.classes.filter(function (c) { return c.days.indexOf(U.dow(d)) >= 0; })
        };
      }

      // 오늘 할 일
      var unpaidList = s.invoices.filter(function (i) { return i.month === month && i.status === '미납'; });
      var notJoined = active.filter(function (x) { return !x.parentJoined; }).length;
      var inquiries = s.inquiries.filter(function (q) { return !q.done; }).length;

      var html = '';
      // 환영 머리말
      html += '<div class="welcome"><div><h1>환영합니다, ' + U.esc(me.name) + ' ' + U.esc(me.role) + '님! <span aria-hidden="true">🎉</span></h1>' +
        '<p>' + U.fmtDate(today) + ' · 오늘 수업 ' + todayClasses.length + '개 반<br>출석, 과제 알림, 성적을 한 화면에서 관리하세요.</p></div>' +
        '<div class="welcome-right">' +
        '<button class="pill-stat" data-act="go" data-page="classes">' + I.layers + '전체 반 <b class="cnt">' + s.classes.length + '</b></button>' +
        '<button class="pill-stat" data-act="go" data-page="students">전체 원생 <span class="stack">' + active.slice(0, 4).map(function (x) { return U.avatar(x.name, 28); }).join('') + '<span class="avatar more-av">+' + (active.length - 4) + '</span></span></button>' +
        '</div></div>';

      html += '<div class="dash">';
      // 학생 성취도
      html += '<section class="card d-perf"><div class="card-head"><h3>학생 성취도</h3><button class="see-more" data-act="go" data-page="grades">자세히 보기</button></div>' +
        '<div class="perf-top">' + gDonut(overall, 128) + '<div class="perf-text"><div class="perf-title">' + U.esc(ex.name) + '</div><div class="perf-sub">재원생 전체 평균 점수 (100점 만점)</div>' +
        '<div class="perf-subj">' + subjAvg.map(function (r) { return '<span>' + r.sub + ' <b>' + r.avg + '</b></span>'; }).join('') + '</div></div></div>' +
        '<div class="perf-band" data-act="go" data-page="learning" data-p_tab="hw"><b>' + hwRate + '%</b><span>이번 주 과제 제출률입니다. ' + subTotal + '건 중 ' + subDone + '건이 제출됐고, 피드백을 기다리는 과제가 ' + pendingSubs + '건 있습니다.</span></div></section>';

      // 출석률
      html += '<section class="card d-att"><div class="card-head"><h3>출석률</h3><div class="filters">' +
        '<select class="mini-sel" name="acls" data-change="dashSet" aria-label="반 선택"><option value="all">전체 반</option>' + s.classes.map(function (c) { return '<option value="' + c.id + '"' + (c.id === aCls ? ' selected' : '') + '>' + U.esc(c.name) + '</option>'; }).join('') + '</select>' +
        '<select class="mini-sel" aria-label="연도"><option>' + aMonth.slice(0, 4) + '년</option></select>' +
        '<select class="mini-sel" name="amonth" data-change="dashSet" aria-label="월 선택">' + months.map(function (m) { return '<option value="' + m + '"' + (m === aMonth ? ' selected' : '') + '>' + (+m.slice(5)) + '월</option>'; }).join('') + '</select>' +
        '</div></div><div class="att-body">' + gDonut(am.present, 136) +
        '<div class="att-legend"><div><b>' + am.present + '%</b><span><i class="sq sq-p"></i>출석</span></div><div><b>' + am.absent + '%</b><span><i class="sq sq-a"></i>결석</span></div>' +
        '</div></div><p class="att-note muted small">' + (+aMonth.slice(5)) + '월 출결 ' + am.n + '건 기준 · 지각 ' + am.cnt.지각 + ', 보강 ' + am.cnt.보강 + ', 조퇴 ' + am.cnt.조퇴 + '건은 출석에 포함</p>' +
        '<button class="export" data-act="dashAttExport" data-cls="' + aCls + '" data-month="' + aMonth + '">내보내기 ' + I.download + '</button></section>';

      // 성적 상위 학생
      html += '<section class="card d-rank"><div class="card-head"><h3>성적 상위 학생</h3></div><ul class="rank">' +
        rank.map(function (r) { return '<li data-act="dashStu" data-id="' + r.x.id + '">' + U.avatar(r.x.name, 36) + '<div class="grow"><b>' + U.esc(U.displayName(r.x)) + '</b><small>중' + r.x.grade + ' · ' + U.esc(r.x.classIds.map(function (c) { return U.cls(c).name; })[0] || '') + '</small></div><span class="rank-v">' + Math.round(r.v) + '%</span>' + ring(r.v) + '</li>'; }).join('') +
        '</ul><p class="rank-foot muted small">' + U.esc(ex.name) + ' 평균 점수 기준</p></section>';

      // 과제 표
      html += '<section class="card d-hw"><div class="card-head"><h3>과제</h3><div class="links">' +
        '<label class="link-sel">필터 <select name="hcls" data-change="dashSet" aria-label="과제 반 필터"><option value="all">전체</option>' + s.classes.map(function (c) { return '<option value="' + c.id + '"' + (c.id === hCls ? ' selected' : '') + '>' + U.esc(c.name) + '</option>'; }).join('') + '</select></label>' +
        '<a data-act="hwNew">등록</a><a data-act="go" data-page="learning" data-p_tab="hw">전체 보기</a></div></div>' +
        '<div class="table-wrap"><table class="tbl dash-tbl"><thead><tr><th>반</th><th>과제</th><th>마감일</th><th class="num">제출</th><th>상태</th></tr></thead><tbody>' +
        (hws.length ? hws.map(function (a) { var h = hwStatus(a); return '<tr class="clickable" data-act="hwOpen" data-id="' + a.id + '"><td><b>' + U.esc(U.cls(a.classId).name) + '</b></td><td class="ell">' + U.esc(a.title) + '</td><td class="nowrap">' + U.fmtDate(a.due) + '</td><td class="num">' + h.done + '/' + h.n + '</td><td><span class="st ' + h.cls + '">' + h.label + '</span></td></tr>'; }).join('') : '<tr><td colspan="5">' + UI.empty('과제가 없습니다.') + '</td></tr>') +
        '</tbody></table></div></section>';

      // 공지 게시판
      html += '<section class="card d-notice"><div class="card-head"><h3>공지 게시판</h3><span class="more" data-act="go" data-page="notices">더보기 ›</span></div><div class="nb">' +
        notices.map(function (n) { return '<button class="nb-item" data-act="go" data-page="notices" data-p_open="' + n.id + '"><span class="grow"><span class="nb-t"><b>' + (n.pinned ? '필독' : '공지') + ':</b> ' + U.esc(n.title) + '</span><small>' + U.fmtDate(n.date) + '</small></span>' + '<span class="chev-r">›</span></button>'; }).join('') +
        '</div></section>';

      // 날짜 줄
      var ev = eventsOf(sel);
      var dayRec = s.attendance[sel] ? Calc.dayCounts(sel) : null;
      html += '<section class="card d-date"><div class="date-strip"><div class="date-today"><b>오늘 날짜</b><span>' + U.fmtDate(today).replace(/ \(.\)$/, '') + '</span></div><div class="days">' +
        days.map(function (d) {
          var e = eventsOf(d), dw = U.dow(d), we = dw === '토' || dw === '일';
          var mark = e.exams.length || e.hw.length;
          return '<button class="day' + (d === sel ? ' sel' : '') + '" data-act="dashDay" data-d="' + d + '" aria-label="' + U.fmtDate(d) + '"><span class="dw">' + dw + '</span><span class="dn' + (d === today ? ' today' : we ? ' weekend' : '') + '">' + (+d.slice(8)) + (mark ? '<i class="ev"></i>' : '') + '</span></button>';
        }).join('') + '</div></div>' +
        '<div class="day-detail"><b>' + U.fmtDate(sel) + (sel === today ? ' · 오늘' : '') + '</b><ul>' +
        (ev.classes.length ? '<li><span class="tag">수업</span>' + ev.classes.map(function (c) { return U.esc(c.name) + ' ' + c.time.split(' ~ ')[0]; }).join(', ') + '</li>' : '<li><span class="tag">수업</span>수업 없음</li>') +
        ev.hw.map(function (a) { return '<li class="clickable" data-act="hwOpen" data-id="' + a.id + '"><span class="tag tag-hw">과제 마감</span>' + U.esc(U.cls(a.classId).name) + ' · ' + U.esc(a.title) + '</li>'; }).join('') +
        ev.exams.map(function (e) { return '<li class="clickable" data-act="go" data-page="grades" data-p_exam="' + e.id + '"><span class="tag tag-ex">시험</span>' + U.esc(e.name) + '</li>'; }).join('') +
        (dayRec ? '<li class="clickable" data-act="go" data-page="attendance" data-p_tab="status" data-p_date="' + sel + '"><span class="tag tag-att">출석</span>' + dayRec.present + '명 출석 · 결석 ' + dayRec.결석 + '명 · 출석률 ' + dayRec.rate + '%</li>' : '') +
        '</ul></div></section>';

      // 오늘 할 일
      html += '<section class="card d-todo"><div class="card-head"><h3>오늘 할 일</h3></div><div class="card-body"><ul class="list">' +
        todo('피드백 대기 과제', pendingSubs + '건', 'learning', 'blue') +
        (s.academy.hideBilling ? '' : todo('이번 달 미납', unpaidList.length + '명', 'billing', 'red', { tab: 'unpaid' })) +
        todo('앱 미가입 보호자', notJoined + '명', 'students', 'orange', { join: 'no' }) +
        todo('학원 페이지 상담 문의', inquiries + '건', 'settings', 'purple', { tab: 'promo' }) +
        '</ul><div class="row mt-s"><button class="btn primary sm" data-act="go" data-page="attendance" data-p_tab="check">' + I.check + ' 출석 체크</button><button class="btn sm" data-act="go" data-page="desk">' + I.keypad + ' 데스크 출석</button></div></div></section>';
      html += '</div>';

      // 운영 현황 (경영 대시보드)
      var dates = Calc.attDates().slice(-7);
      var trend = dates.map(function (d) { return { label: U.dow(d) + ' ' + U.md(d), value: Calc.dayCounts(d).rate }; });
      var inv = s.invoices.filter(function (i) { return i.month === month; });
      var billed = inv.reduce(function (a, i) { return a + i.total; }, 0);
      var paid = inv.filter(function (i) { return i.status === '납부 완료'; }).reduce(function (a, i) { return a + i.total; }, 0);
      var newThisMonth = active.filter(function (x) { return x.registeredAt.slice(0, 7) === month; }).length;
      var left = s.students.filter(function (x) { return x.status === '퇴원' && (x.leftAt || '').slice(0, 7) >= U.addDays(today, -30).slice(0, 7); }).length;
      var paused = s.students.filter(function (x) { return x.status === '휴원'; }).length;
      var classBars = s.classes.map(function (c) { return { label: c.name.replace('학년 ', '-').replace(' 특강', '').replace('반', ''), value: U.inClass(c.id).length, color: c.color }; });

      html += '<div class="sec-head"><h2>운영 현황 ' + UI.plusTag() + '</h2><p>데이터를 따로 가공하지 않고 학원 현황을 한눈에 확인합니다.</p></div>';
      html += '<div class="grid g-wide">' +
        '<div class="card"><div class="card-head"><h3>주간 출석률 추이</h3><span class="more" data-act="go" data-page="attendance" data-p_tab="stats">출석 통계 ›</span></div><div class="card-body">' + Chart.line(trend, { unit: '%', area: true, tagLast: true, min: 60, ticks: [60, 70, 80, 90, 100], label: '최근 7일 출석률' }) + '</div></div>' +
        '<div class="card"><div class="card-head"><h3>재원생 현황</h3><span class="more" data-act="go" data-page="students">원생 목록 ›</span></div><div class="card-body"><div class="kv">' +
        '<div class="k">재원생</div><div class="v">' + active.length + '명</div>' +
        '<div class="k">이번 달 신규</div><div class="v" style="color:var(--green)">+' + newThisMonth + '</div>' +
        '<div class="k">휴원</div><div class="v" style="color:var(--orange)">' + paused + '</div>' +
        '<div class="k">최근 30일 퇴원</div><div class="v" style="color:var(--red)">' + left + '</div></div></div></div></div>';
      html += '<div class="grid g2 mt">' +
        '<div class="card"><div class="card-head"><h3>반별 인원</h3></div><div class="card-body">' + Chart.bars(classBars, { w: 420, h: 210, label: '반별 재원생 수' }) + '</div></div>' +
        (s.academy.hideBilling ? '<div class="card"><div class="card-head"><h3>수강료 현황</h3></div><div class="card-body">' + UI.empty('설정에서 수납 메뉴를 숨겼습니다.') + '</div></div>' :
          '<div class="card"><div class="card-head"><h3>' + (+month.slice(5)) + '월 수강료 현황</h3><span class="more" data-act="go" data-page="billing">수강료 관리 ›</span></div><div class="card-body"><div class="row" style="gap:22px;flex-wrap:nowrap">' + Chart.donut(Math.round(U.pct(paid, billed)), { label: '수납률', size: 130, color: 'var(--green)' }) +
          '<div class="kv" style="flex:1"><div class="k">청구</div><div class="v" style="font-size:15px">' + U.won(billed) + '</div><div class="k">수납</div><div class="v" style="font-size:15px;color:var(--green)">' + U.won(paid) + '</div><div class="k">미납</div><div class="v" style="font-size:15px;color:var(--red)">' + unpaidList.length + '건</div></div></div></div></div>') +
        '</div>';

      html += '<div class="card banner mt"><div style="flex:1"><div class="row" style="gap:8px;margin-bottom:6px"><span class="brand-mark" style="width:26px;height:26px;font-size:14px">E</span><b>EiE 영종국제캠퍼스 학부모 앱</b></div><h3>학부모도 더 편리하게,<br>우리 아이의 학습을 함께해요!</h3><p class="muted">출결, 과제, 성적까지 모바일로 간편하게 확인합니다.</p>' +
        '<div class="row mt-s"><span class="store-btn"> App Store</span><span class="store-btn">▶ Google Play</span><button class="btn soft" data-act="go" data-page="parent">' + I.phone + ' 학부모 앱 화면 보기</button></div></div></div>';
      return html;

      function todo(label, value, page, tone, params) {
        var attrs = '';
        if (params) Object.keys(params).forEach(function (k) { attrs += ' data-p_' + k + '="' + params[k] + '"'; });
        return '<li style="cursor:pointer" data-act="go" data-page="' + page + '"' + attrs + '><span class="bullet" style="background:var(--' + tone + ')"></span><span class="grow">' + label + '</span><b>' + value + '</b><span class="muted">›</span></li>';
      }
    }
  };
  A.dashSet = function (el) { var o = {}; o[el.name] = el.value; C.Router.set(o); };
  A.dashDay = function (el) { C.Router.set({ day: el.dataset.d }); };
  A.dashStu = function (el) { C.openStudent(el.dataset.id, 'grade'); };
  A.dashAttExport = function (el) {
    var cid = el.dataset.cls, month = el.dataset.month, am = attMonth(month, cid);
    var rows = [['학생', '반', '출석', '지각', '결석', '보강', '조퇴', '출석률(%)']];
    am.list.forEach(function (x) {
      var cnt = { 출석: 0, 지각: 0, 결석: 0, 보강: 0, 조퇴: 0 }, n = 0;
      Calc.attDates().filter(function (d) { return d.slice(0, 7) === month; }).forEach(function (d) { var a = st().attendance[d][x.id]; if (a) { cnt[a.status]++; n++; } });
      rows.push([U.displayName(x), x.classIds.map(function (c) { return U.cls(c).name; }).join(' / '), cnt.출석, cnt.지각, cnt.결석, cnt.보강, cnt.조퇴, n ? Math.round((n - cnt.결석) / n * 100) : 0]);
    });
    U.download('출석률_' + (cid === 'all' ? '전체' : U.cls(cid).name) + '_' + month + '.csv', U.csv(rows));
    UI.toast('출석률 표를 CSV로 내려받았습니다.', 'ok');
  };

  /* =========================================================
   * 수강생 관리
   * ========================================================= */
  P.students = {
    title: '수강생 관리',
    render: function (p) {
      var s = st(), month = Calc.month();
      var cls = p.cls || 'all', status = p.status || '재원', join = p.join || 'all', q = (p.q || '').trim();
      var ex = Calc.latestExam();
      var list = s.students.filter(function (x) {
        if (status !== 'all' && x.status !== status) return false;
        if (cls !== 'all' && x.classIds.indexOf(cls) < 0) return false;
        if (join === 'no' && x.parentJoined && x.joined) return false;
        if (join === 'yes' && !(x.parentJoined && x.joined)) return false;
        if (q && (x.name + x.adminName + x.phone + x.parentPhone + x.school).indexOf(q) < 0) return false;
        return true;
      });
      var counts = { 재원: 0, 휴원: 0, 퇴원: 0 };
      s.students.forEach(function (x) { counts[x.status]++; });

      var rows = list.map(function (x) {
        var rate = Calc.studentRate(x.id, 20).rate;
        var av = Calc.examAvg(ex, x.id);
        var inv = Calc.invoiceOf(x.id, month);
        return '<tr class="clickable" data-act="studentOpen" data-id="' + x.id + '">' +
          '<td><div class="person">' + U.avatar(x.name) + '<div><b>' + U.esc(U.displayName(x)) + '</b><span class="sub">' + U.esc(x.school) + ' ' + x.grade + '학년 · ' + x.gender + '</span></div></div></td>' +
          '<td>' + x.classIds.map(function (cid) { var c = U.cls(cid); return '<span class="badge" style="background:' + c.color + '1a;color:' + c.color + ';margin:1px">' + U.esc(c.name) + '</span>'; }).join(' ') + '</td>' +
          '<td class="small">' + (x.phone || '<span class="muted">없음</span>') + '<br><span class="muted">보호자 ' + x.parentPhone + '</span></td>' +
          '<td>' + U.badge(x.joined ? '가입' : '미가입') + ' ' + U.badge(x.parentJoined ? '가입' : '미가입') + '<div class="muted small">학생 / 보호자</div></td>' +
          '<td style="min-width:110px">' + Chart.hbar(rate, 100, rate >= 90 ? 'var(--green)' : rate >= 80 ? 'var(--orange)' : 'var(--red)') + '<div class="small muted">' + rate + '% (최근 20일)</div></td>' +
          '<td class="num">' + (av == null ? '-' : av) + '</td>' +
          (s.academy.hideBilling ? '' : '<td>' + (inv ? U.badge(inv.status) : '<span class="muted">-</span>') + '</td>') +
          '<td>' + U.badge(x.status) + '</td></tr>';
      }).join('');

      return '<div class="page-head"><div><h1>수강생 관리</h1><p>원생 데이터를 한눈에 보고, 등록·반 이동·초대·상담까지 바로 처리합니다.</p></div>' +
        '<div class="actions"><button class="btn" data-act="studentExport">' + I.download + ' 엑셀 다운로드</button><button class="btn" data-act="inviteAll">미가입자 일괄 초대</button><button class="btn" data-act="studentBulk">일괄 등록</button><button class="btn primary" data-act="studentNew">' + I.plus + ' 학생 등록</button></div></div>' +
        UI.tabs([['재원', '재원 ' + counts.재원], ['휴원', '휴원 ' + counts.휴원], ['퇴원', '퇴원 ' + counts.퇴원], ['all', '전체']], status, 'stuStatus') +
        '<div class="card"><div class="card-body" style="padding-top:18px"><div class="row" style="margin-bottom:14px">' +
        '<select class="select-sm" data-change="setParam" data-key="cls">' + U.classOptions(cls, true) + '</select>' +
        '<select class="select-sm" data-change="setParam" data-key="join"><option value="all"' + (join === 'all' ? ' selected' : '') + '>가입 상태 전체</option><option value="no"' + (join === 'no' ? ' selected' : '') + '>미가입 있음</option><option value="yes"' + (join === 'yes' ? ' selected' : '') + '>모두 가입</option></select>' +
        '<input class="input" style="max-width:240px" placeholder="이름·학교·연락처 검색" value="' + U.esc(q) + '" data-change="setParam" data-key="q">' +
        '<span class="spacer"></span><span class="muted">' + list.length + '명</span></div>' +
        '<div class="table-wrap"><table class="tbl"><thead><tr><th>학생</th><th>클래스</th><th>연락처</th><th>앱 가입</th><th>출석률</th><th class="num">최근 성적</th>' + (s.academy.hideBilling ? '' : '<th>' + (+month.slice(5)) + '월 수강료</th>') + '<th>상태</th></tr></thead><tbody>' +
        (rows || '<tr><td colspan="8">' + UI.empty('조건에 맞는 학생이 없습니다.') + '</td></tr>') + '</tbody></table></div></div></div>';
    }
  };
  A.stuStatus = function (el) { C.Router.set({ status: el.dataset.tab }); };

  A.studentOpen = function (el) { openStudent(el.dataset.id, 'info'); };
  C.openStudent = openStudent;
  function openStudent(id, tab) {
    var x = U.stu(id), s = st();
    tab = tab || 'info';
    var body = '<div class="row" style="gap:14px;margin-bottom:16px">' + U.avatar(x.name, 54) + '<div style="flex:1"><h2 style="font-size:20px">' + U.esc(x.name) + (x.adminName ? ' <span class="muted small">관리용: ' + U.esc(x.adminName) + '</span>' : '') + '</h2><div class="muted">' + U.esc(x.school) + ' ' + x.grade + '학년 · ' + x.gender + ' · 등록일 ' + x.registeredAt + '</div></div>' + U.badge(x.status) + '</div>' +
      '<div class="row" style="margin-bottom:16px">' +
      '<button class="btn sm" data-act="stuAddClass" data-id="' + id + '">클래스 추가·이동</button>' +
      '<button class="btn sm" data-act="stuFeed" data-id="' + id + '">개별 피드 작성</button>' +
      '<button class="btn sm" data-act="stuInvite" data-id="' + id + '">초대장 발송</button>' +
      '<button class="btn sm" data-act="stuEdit" data-id="' + id + '">정보 수정</button>' +
      (x.status === '재원' ? '<button class="btn sm" data-act="stuPause" data-id="' + id + '">휴원</button><button class="btn sm danger" data-act="stuLeave" data-id="' + id + '">퇴원</button>' : '<button class="btn sm soft" data-act="stuBack" data-id="' + id + '">재원으로 복귀</button>') +
      '</div>' +
      UI.tabs([['info', '기본 정보'], ['att', '출결'], ['grade', '성적'], ['hw', '과제'], ['pay', '수납'], ['consult', '상담 ' + x.consults.length]], tab, 'stuTab').replace(/data-act="stuTab"/g, 'data-act="stuTab" data-id="' + id + '"');

    if (tab === 'info') {
      body += '<div class="kv" style="grid-template-columns:120px 1fr">' +
        kv('클래스', x.classIds.map(function (c) { return U.esc(U.cls(c).name); }).join(', ')) +
        kv('학생 연락처', x.phone || '없음 (보호자 번호로 출석)') +
        kv('학생 앱', U.badge(x.joined ? '가입' : '미가입')) +
        kv('보호자', U.esc(x.parentName) + ' (' + x.parentRel + ') · ' + x.parentPhone) +
        kv('보호자 앱', U.badge(x.parentJoined ? '가입' : '미가입') + ' <span class="muted small">초대장 ' + x.inviteCount + '회 발송</span>') +
        kv('데스크 출석 번호', '<b>' + (x.phone || x.parentPhone).slice(-4) + '</b> <span class="muted small">(휴대폰 뒤 4자리)</span>') +
        (s.academy.hideBilling ? '' : kv('납부일', '매월 ' + x.payDay + '일 <button class="link" data-act="stuPayDay" data-id="' + id + '">변경</button>') +
          kv('수강료 조정', x.discount ? U.won(x.discount.amount) + ' 할인 (' + U.esc(x.discount.reason) + ')' : '없음')) +
        kv('메모', U.esc(x.memo || '-')) + '</div>';
    } else if (tab === 'att') {
      var r = Calc.studentRate(id, 30);
      var dates = Calc.attDates().filter(function (d) { return d.slice(0, 7) === Calc.month(); });
      body += '<div class="row" style="margin-bottom:12px">' + ['출석', '지각', '결석', '보강', '조퇴'].map(function (k) { return U.badge(k + ' ' + r.cnt[k]); }).join(' ') + '<span class="spacer"></span><b>출석률 ' + r.rate + '%</b></div>';
      body += calendar(id, Calc.month());
      body += '<h4 class="mt">최근 출결 메모</h4><ul class="list">' + dates.slice().reverse().map(function (d) { var a = st().attendance[d][id]; return a && a.memo ? '<li>' + U.badge(a.status) + '<span class="grow">' + U.esc(a.memo) + '</span><span class="muted small">' + U.md(d) + '</span></li>' : ''; }).join('') + '</ul>';
    } else if (tab === 'grade') {
      var exams = s.exams.filter(function (e) { return e.scores[id]; }).sort(function (a, b) { return a.date > b.date ? 1 : -1; });
      if (!exams.length) body += UI.empty('성적 기록이 없습니다.');
      else {
        var subs = ['국어', '수학', '영어'];
        body += '<div class="table-wrap"><table class="tbl"><thead><tr><th>시험</th>' + subs.map(function (k) { return '<th class="num">' + k + '</th>'; }).join('') + '<th class="num">평균</th></tr></thead><tbody>' +
          exams.map(function (e) { var row = e.scores[id]; return '<tr><td>' + U.esc(e.name) + (e.adminOnly ? ' ' + U.badge('관리용', 'gray') : '') + '<div class="muted small">' + e.date + '</div></td>' + subs.map(function (k) { return '<td class="num">' + (row[k] != null ? row[k] : '-') + '</td>'; }).join('') + '<td class="num avg">' + Calc.examAvg(e, id) + '</td></tr>'; }).join('') + '</tbody></table></div>';
        var pts = exams.filter(function (e) { return !e.adminOnly; }).map(function (e) { return { label: e.name.replace(' 월말평가', '').replace('12월 기말 대비 모의평가', '12월'), value: Calc.examAvg(e, id) }; });
        body += '<div class="mt">' + Chart.line(pts, { min: 50, ticks: [50, 60, 70, 80, 90, 100], h: 180, unit: '', label: '평균 점수 추이' }) + '</div>';
      }
    } else if (tab === 'hw') {
      var hw = s.assignments.filter(function (a) { return a.submissions[id]; }).sort(function (a, b) { return a.due < b.due ? 1 : -1; });
      body += hw.length ? '<ul class="list">' + hw.map(function (a) { var sub = a.submissions[id]; return '<li><div class="grow"><div class="title">' + U.esc(a.title) + '</div><div class="muted small">마감 ' + U.md(a.due) + (sub.score != null ? ' · ' + sub.score + '점' : '') + (sub.feedback ? ' · ' + U.esc(sub.feedback) : '') + '</div></div>' + U.badge(sub.status) + '</li>'; }).join('') + '</ul>' : UI.empty('과제가 없습니다.');
    } else if (tab === 'pay') {
      var invs = s.invoices.filter(function (i) { return i.studentId === id; }).sort(function (a, b) { return a.month < b.month ? 1 : -1; });
      body += invs.length ? '<table class="tbl"><thead><tr><th>청구월</th><th>항목</th><th class="right">금액</th><th>상태</th><th>결제</th></tr></thead><tbody>' + invs.map(function (i) { return '<tr><td>' + i.month + '</td><td class="small">' + i.items.map(function (it) { return U.esc(it.name); }).join(', ') + (i.discount ? '<br><span class="muted">할인 -' + U.won(i.discount) + '</span>' : '') + '</td><td class="right strong">' + U.won(i.total) + '</td><td>' + U.badge(i.status) + '</td><td class="small muted">' + (i.method || '-') + '<br>' + (i.paidAt || '') + '</td></tr>'; }).join('') + '</tbody></table>' : UI.empty('청구 내역이 없습니다.');
    } else if (tab === 'consult') {
      body += '<div class="field"><label>새 상담 기록 (학부모에게 공유되지 않는 내부 메모)</label><textarea class="input" id="consultText" placeholder="상담 내용을 입력하세요"></textarea></div><div class="row"><span class="spacer"></span><button class="btn primary" data-act="stuConsultAdd" data-id="' + id + '">상담 기록 저장</button></div>';
      body += '<ul class="list mt">' + x.consults.slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; }).map(function (c) { return '<li style="align-items:flex-start"><span class="bullet" style="margin-top:7px"></span><div class="grow"><div>' + U.esc(c.text) + '</div><div class="muted small">' + c.date + ' · ' + U.esc(c.by) + '</div></div></li>'; }).join('') + '</ul>';
    }
    UI.drawer({ title: '학생 상세', body: body });
    function kv(k, v) { return '<div class="k" style="font-size:13px">' + k + '</div><div>' + v + '</div>'; }
  }
  A.stuTab = function (el) { openStudent(el.dataset.id, el.dataset.tab); };

  function calendar(sid, month) {
    var first = U.parse(month + '-01'), startDow = first.getDay();
    var days = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
    var html = '<div class="cal">' + '일월화수목금토'.split('').map(function (d) { return '<div class="h">' + d + '</div>'; }).join('');
    for (var i = 0; i < startDow; i++) html += '<div></div>';
    for (var d = 1; d <= days; d++) {
      var key = month + '-' + (d < 10 ? '0' : '') + d;
      var a = st().attendance[key] && st().attendance[key][sid];
      html += '<div class="d ' + (a ? a.status : '') + '"><b>' + d + '</b><span>' + (a ? a.status : '') + '</span></div>';
    }
    return html + '</div>';
  }
  C.calendar = calendar;

  A.stuConsultAdd = function (el) {
    var t = document.getElementById('consultText').value.trim();
    if (!t) { UI.toast('상담 내용을 입력해 주세요.'); return; }
    var me = U.staff(st().me.staffId);
    U.stu(el.dataset.id).consults.push({ date: st().today, by: me.name, text: t });
    S.save(); openStudent(el.dataset.id, 'consult'); UI.toast('상담 기록을 저장했습니다.', 'ok');
  };
  A.stuInvite = function (el) {
    var x = U.stu(el.dataset.id);
    x.inviteCount++;
    C.logMessage({ channel: '알림톡', type: '초대장', title: '가입 초대장', to: x.name + ' 학생·보호자', count: 2 });
    S.save();
    UI.toast('💬 ' + U.esc(x.name) + ' 학생·보호자에게 초대장(알림톡)을 보냈습니다. 초대 암호: ' + st().academy.inviteCode, 'kakao');
  };
  A.inviteAll = function () {
    var list = U.active().filter(function (x) { return !x.parentJoined || (x.phone && !x.joined); });
    UI.confirm('앱 미가입 학생·보호자 <b>' + list.length + '명</b>에게 초대장을 알림톡으로 보냅니다. (데모: 실제 발송 없음)', function () {
      list.forEach(function (x) { x.inviteCount++; });
      C.logMessage({ channel: '알림톡', type: '초대장', title: '미가입자 일괄 초대', to: '미가입 ' + list.length + '명', count: list.length });
      C.refresh(); UI.toast('💬 ' + list.length + '명에게 초대장을 보냈습니다.', 'kakao');
    }, '초대장 발송');
  };
  A.stuPause = function (el) { var x = U.stu(el.dataset.id); x.status = '휴원'; C.refresh(); openStudent(x.id); UI.toast(U.esc(x.name) + ' 학생을 휴원 처리했습니다.'); };
  A.stuBack = function (el) { var x = U.stu(el.dataset.id); x.status = '재원'; delete x.leftAt; C.refresh(); openStudent(x.id); UI.toast(U.esc(x.name) + ' 학생이 재원으로 복귀했습니다.', 'ok'); };
  A.stuLeave = function (el) {
    var x = U.stu(el.dataset.id);
    UI.confirm(U.esc(x.name) + ' 학생을 퇴원 처리할까요? 퇴원 후에는 퇴원 전 소식만 볼 수 있습니다.', function () { x.status = '퇴원'; x.leftAt = st().today; C.refresh(); UI.toast('퇴원 처리했습니다.'); }, '퇴원 처리');
  };
  A.stuPayDay = function (el) {
    var x = U.stu(el.dataset.id);
    UI.modal({ title: '납부일 변경', body: '<div class="field"><label>매월 납부일</label><select class="input" id="pd">' + [1, 5, 10, 15, 20, 25].map(function (d) { return '<option' + (d === x.payDay ? ' selected' : '') + '>' + d + '</option>'; }).join('') + '</select></div>', foot: '<button class="btn" data-act="closeModal">취소</button><button class="btn primary" id="pdOk">저장</button>',
      onMount: function (w) { w.querySelector('#pdOk').onclick = function () { x.payDay = +w.querySelector('#pd').value; S.save(); openStudent(x.id); UI.toast('납부일을 변경했습니다.', 'ok'); }; } });
  };
  A.stuAddClass = function (el) {
    var x = U.stu(el.dataset.id);
    UI.modal({ title: '클래스 추가·이동', body: '<p class="muted">한 학생을 여러 반에 등록할 수 있습니다. 체크를 해제하면 그 반에서 빠집니다.</p>' + st().classes.map(function (c) {
      return '<label class="setting-row" style="padding:10px 0"><input type="checkbox" name="cls" data-multi="1" value="' + c.id + '"' + (x.classIds.indexOf(c.id) >= 0 ? ' checked' : '') + '><span class="desc"><b>' + U.esc(c.name) + '</b><span>' + c.type + ' · ' + c.days.join('') + ' ' + c.time + ' · 담당 ' + U.esc(U.staff(c.teacherId).name) + '</span></span></label>';
    }).join(''), foot: '<button class="btn" data-act="closeModal">취소</button><button class="btn primary" id="ok">저장</button>',
      onMount: function (w) { w.querySelector('#ok').onclick = function () { var v = UI.form(w).cls; if (!v.length) { UI.toast('최소 1개 반이 필요합니다.'); return; } x.classIds = v; C.refresh(); openStudent(x.id); UI.toast('클래스를 변경했습니다.', 'ok'); }; } });
  };
  A.stuFeed = function (el) { UI.close(); C.Router.go('notices', { tab: 'feed', write: 'single', sid: el.dataset.id }); };

  function studentForm(x) {
    x = x || { name: '', adminName: '', gender: '남', school: '', grade: 1, phone: '', parentName: '', parentRel: '어머니', parentPhone: '', classIds: [], memo: '' };
    return '<div class="form-grid">' +
      f('학생 이름 (실명)', '<input class="input" name="name" value="' + U.esc(x.name) + '" required>') +
      f('관리용 이름 (동명이인 구분)', '<input class="input" name="adminName" value="' + U.esc(x.adminName) + '" placeholder="예: 김지우(대치중)">') +
      f('학교', '<input class="input" name="school" value="' + U.esc(x.school) + '">') +
      f('학년 / 성별', '<div class="row" style="flex-wrap:nowrap"><select class="input" name="grade">' + [1, 2, 3].map(function (g) { return '<option value="' + g + '"' + (g == x.grade ? ' selected' : '') + '>중' + g + '</option>'; }).join('') + '</select><select class="input" name="gender"><option' + (x.gender === '남' ? ' selected' : '') + '>남</option><option' + (x.gender === '여' ? ' selected' : '') + '>여</option></select></div>') +
      f('학생 휴대폰', '<input class="input" name="phone" value="' + U.esc(x.phone) + '" placeholder="없으면 비워두세요">') +
      f('보호자 휴대폰', '<input class="input" name="parentPhone" value="' + U.esc(x.parentPhone) + '" placeholder="010-0000-0000">') +
      f('보호자 이름', '<input class="input" name="parentName" value="' + U.esc(x.parentName) + '">') +
      f('관계', '<select class="input" name="parentRel"><option' + (x.parentRel === '어머니' ? ' selected' : '') + '>어머니</option><option' + (x.parentRel === '아버지' ? ' selected' : '') + '>아버지</option><option>기타</option></select>') +
      '</div>' + f('클래스', st().classes.map(function (c) { return '<label class="check"><input type="checkbox" name="classIds" data-multi="1" value="' + c.id + '"' + (x.classIds.indexOf(c.id) >= 0 ? ' checked' : '') + '>' + U.esc(c.name) + '</label>'; }).join('')) +
      f('메모', '<input class="input" name="memo" value="' + U.esc(x.memo) + '">');
    function f(l, c) { return '<div class="field"><label>' + l + '</label>' + c + '</div>'; }
  }
  A.studentNew = function () {
    UI.modal({ title: '학생 개별 등록', size: 'lg', body: studentForm() + '<label class="check"><input type="checkbox" id="sendInvite" checked> 등록 후 바로 초대장(알림톡) 발송</label>',
      foot: '<button class="btn" data-act="closeModal">취소</button><button class="btn primary" id="ok">등록</button>',
      onMount: function (w) {
        w.querySelector('#ok').onclick = function () {
          var d = UI.form(w);
          if (!d.name || !d.parentPhone || !d.classIds.length) { UI.toast('이름, 보호자 휴대폰, 클래스는 필수입니다.'); return; }
          var x = { id: U.uid('s'), name: d.name, adminName: d.adminName, gender: d.gender, school: d.school, grade: +d.grade, phone: d.phone, parentName: d.parentName || d.name + ' 보호자', parentRel: d.parentRel, parentPhone: d.parentPhone, classIds: d.classIds, status: '재원', joined: false, parentJoined: false, inviteCount: 0, registeredAt: st().today, payDay: 10, tuitionOverride: null, discount: null, ability: 80, consults: [], memo: d.memo };
          st().students.unshift(x);
          if (w.querySelector('#sendInvite').checked) { x.inviteCount = 1; C.logMessage({ channel: '알림톡', type: '초대장', title: '가입 초대장', to: x.name + ' 학생·보호자', count: 2 }); }
          UI.close(); C.refresh(); UI.toast(U.esc(x.name) + ' 학생을 등록했습니다.' + (x.inviteCount ? ' 초대장을 보냈습니다.' : ''), 'ok');
        };
      } });
  };
  A.stuEdit = function (el) {
    var x = U.stu(el.dataset.id);
    UI.modal({ title: '학생 정보 수정', size: 'lg', body: studentForm(x), foot: '<button class="btn" data-act="closeModal">취소</button><button class="btn primary" id="ok">저장</button>',
      onMount: function (w) {
        w.querySelector('#ok').onclick = function () {
          var d = UI.form(w);
          if (!d.classIds.length) { UI.toast('클래스를 1개 이상 선택하세요.'); return; }
          ['name', 'adminName', 'gender', 'school', 'phone', 'parentName', 'parentRel', 'parentPhone', 'classIds', 'memo'].forEach(function (k) { x[k] = d[k]; });
          x.grade = +d.grade; C.refresh(); openStudent(x.id); UI.toast('저장했습니다.', 'ok');
        };
      } });
  };
  A.studentBulk = function () {
    UI.modal({ title: '학생 일괄 등록', size: 'lg',
      body: '<ol style="padding-left:18px;line-height:2">' +
        '<li>양식을 내려받아 <b>클래스, 학생 이름, 학생 번호, 성별, 보호자 번호</b>를 채웁니다.</li>' +
        '<li>CSV(쉼표 구분)로 저장한 파일을 아래에서 올립니다.</li>' +
        '<li>미리보기에서 확인한 뒤 등록하고, 초대장 발송 일정을 고릅니다.</li></ol>' +
        '<div class="row"><button class="btn" id="tpl">' + I.download + ' 일괄 등록 양식 (CSV)</button><input type="file" accept=".csv,text/csv" id="file" class="input" style="max-width:320px"></div>' +
        '<div id="preview" class="mt"></div>' +
        '<div class="field mt"><label>초대장 발송</label><select class="input" id="inviteWhen"><option value="now">등록 즉시 발송</option><option value="reserve">지정한 날짜에 발송 (' + U.addDays(st().today, 1) + ' 10:00)</option><option value="none">발송하지 않음</option></select></div>',
      foot: '<button class="btn" data-act="closeModal">취소</button><button class="btn primary" id="ok" disabled>등록</button>',
      onMount: function (w) {
        var parsed = [];
        w.querySelector('#tpl').onclick = function () {
          U.download('학생_일괄등록_양식.csv', U.csv([['클래스', '학생 이름', '학생 번호', '성별', '보호자 번호', '학교', '학년'], ['1학년 A반', '홍길동', '010-1234-5678', '남', '010-9876-5432', '대치중', '1'], ['2학년 A반', '김예시', '', '여', '010-2222-3333', '역삼중', '2']]));
        };
        w.querySelector('#file').onchange = function (e) {
          var file = e.target.files[0]; if (!file) return;
          var rd = new FileReader();
          rd.onload = function () {
            var rows = U.parseCsv(rd.result).slice(1);
            parsed = rows.map(function (r) {
              var c = st().classes.filter(function (x) { return x.name === (r[0] || '').trim(); })[0];
              return { cls: c, name: (r[1] || '').trim(), phone: (r[2] || '').trim(), gender: (r[3] || '남').trim(), parentPhone: (r[4] || '').trim(), school: (r[5] || '').trim(), grade: +(r[6] || 1) };
            });
            var ok = parsed.filter(function (p) { return p.cls && p.name && p.parentPhone; });
            w.querySelector('#preview').innerHTML = '<table class="tbl"><thead><tr><th>클래스</th><th>이름</th><th>학생 번호</th><th>보호자 번호</th><th>검사</th></tr></thead><tbody>' + parsed.map(function (p) { var good = p.cls && p.name && p.parentPhone; return '<tr><td>' + (p.cls ? U.esc(p.cls.name) : '<span class="score-lo">반 이름 확인</span>') + '</td><td>' + U.esc(p.name) + '</td><td>' + U.esc(p.phone) + '</td><td>' + U.esc(p.parentPhone) + '</td><td>' + U.badge(good ? '정상' : '오류', good ? 'green' : 'red') + '</td></tr>'; }).join('') + '</tbody></table><p class="muted small">' + ok.length + '명 등록 가능 / 전체 ' + parsed.length + '행</p>';
            w.querySelector('#ok').disabled = !ok.length;
          };
          rd.readAsText(file, 'utf-8');
        };
        w.querySelector('#ok').onclick = function () {
          var when = w.querySelector('#inviteWhen').value, n = 0;
          parsed.filter(function (p) { return p.cls && p.name && p.parentPhone; }).forEach(function (p) {
            n++;
            st().students.unshift({ id: U.uid('s'), name: p.name, adminName: '', gender: p.gender, school: p.school, grade: p.grade, phone: p.phone, parentName: p.name + ' 보호자', parentRel: '어머니', parentPhone: p.parentPhone, classIds: [p.cls.id], status: '재원', joined: false, parentJoined: false, inviteCount: when === 'now' ? 1 : 0, registeredAt: st().today, payDay: 10, tuitionOverride: null, discount: null, ability: 80, consults: [], memo: '' });
          });
          if (when !== 'none') C.logMessage({ channel: '알림톡', type: '초대장', title: '일괄 등록 초대장', to: n + '명', count: n * 2, status: when === 'now' ? '발송 완료' : '예약', at: when === 'now' ? U.nowStamp() : U.addDays(st().today, 1) + ' 10:00' });
          UI.close(); C.refresh(); UI.toast(n + '명을 등록했습니다.', 'ok');
        };
      } });
  };
  A.studentExport = function () {
    var rows = [['이름', '관리용 이름', '학교', '학년', '성별', '클래스', '학생 번호', '보호자', '보호자 번호', '학생 가입', '보호자 가입', '상태', '등록일']];
    st().students.forEach(function (x) { rows.push([x.name, x.adminName, x.school, x.grade, x.gender, x.classIds.map(function (c) { return U.cls(c).name; }).join(' / '), x.phone, x.parentName, x.parentPhone, x.joined ? 'Y' : 'N', x.parentJoined ? 'Y' : 'N', x.status, x.registeredAt]); });
    U.download('수강생_목록_' + st().today + '.csv', U.csv(rows));
  };

  /* =========================================================
   * 클래스
   * ========================================================= */
  P.classes = {
    title: '클래스 관리',
    render: function () {
      var s = st();
      var cards = s.classes.map(function (c) {
        var n = U.inClass(c.id).length, t = U.staff(c.teacherId);
        var today = Calc.dayCounts(s.today, c.id);
        var isToday = c.days.indexOf(U.dow(s.today)) >= 0;
        return '<div class="card" style="overflow:hidden"><div style="height:6px;background:' + c.color + '"></div><div class="card-pad">' +
          '<div class="row"><h3 style="font-size:17px">' + U.esc(c.name) + '</h3>' + U.badge(c.type, c.type === '기간반' ? 'indigo' : 'purple') + U.badge(c.subject, 'gray') + '<span class="spacer"></span><button class="icon-btn" style="width:32px;height:32px" data-act="classEdit" data-id="' + c.id + '" title="수정">✎</button></div>' +
          '<p class="muted small" style="margin:6px 0 12px">' + U.esc(c.desc) + '</p>' +
          '<div class="kv" style="grid-template-columns:90px 1fr;gap:8px 10px;font-size:13px">' +
          '<span class="muted">담당 강사</span><span>' + U.esc(t.name) + '</span>' +
          '<span class="muted">수업 일정</span><span>' + c.days.join('·') + ' ' + c.time + ' · ' + U.esc(c.room) + '</span>' +
          '<span class="muted">수강료</span><span>' + U.won(c.fee) + (c.type === '회차반' ? ' / ' + c.sessions + '회' : ' / 월') + '</span>' +
          '<span class="muted">재원생</span><span><b>' + n + '명</b></span>' +
          '<span class="muted">오늘 출석</span><span>' + (isToday ? today.present + ' / ' + today.total + '명' : '<span class="muted">수업 없음</span>') + '</span></div>' +
          '<div class="row mt"><button class="btn sm" data-act="go" data-page="students" data-p_cls="' + c.id + '">학생 보기</button><button class="btn sm" data-act="go" data-page="attendance" data-p_tab="check" data-p_cls="' + c.id + '">출석부</button><button class="btn sm" data-act="classCopy" data-id="' + c.id + '">복사</button></div>' +
          '</div></div>';
      }).join('');
      return '<div class="page-head"><div><h1>클래스 관리</h1><p>통합 클래스(학원 전체 1개 반) 또는 학년·수강료·수업 기준의 맞춤 클래스로 구성합니다.</p></div><div class="actions"><button class="btn primary" data-act="classEdit">' + I.plus + ' 클래스 만들기</button></div></div>' +
        '<div class="grid g3">' + cards + '</div>';
    }
  };
  A.classCopy = function (el) {
    var c = U.cls(el.dataset.id), copy = JSON.parse(JSON.stringify(c));
    copy.id = U.uid('c'); copy.name = c.name + ' (복사본)';
    st().classes.push(copy); C.refresh(); UI.toast('클래스를 복사했습니다. 이름과 일정을 수정해 주세요.', 'ok');
  };
  A.classEdit = function (el) {
    var c = el.dataset.id ? U.cls(el.dataset.id) : { name: '', subject: '수학', kind: '맞춤', type: '기간반', teacherId: 'st2', days: ['월', '수', '금'], time: '16:00 ~ 18:00', fee: 300000, sessions: 8, color: '#a31f34', room: '', desc: '' };
    var teachers = st().staff.filter(function (x) { return x.role !== '직원'; });
    UI.modal({ title: el.dataset.id ? '클래스 수정' : '클래스 만들기', size: 'lg',
      body: '<div class="field"><label>구성 방식</label><div><label class="check"><input type="radio" name="kind" value="통합"' + (c.kind === '통합' ? ' checked' : '') + '>통합 클래스 (공부방·교습소, 전체 1개 반)</label><label class="check"><input type="radio" name="kind" value="맞춤"' + (c.kind !== '통합' ? ' checked' : '') + '>맞춤 클래스 (학년·수강료·수업 기준)</label></div></div>' +
        '<div class="form-grid">' +
        '<div class="field"><label>클래스명</label><input class="input" name="name" value="' + U.esc(c.name) + '"></div>' +
        '<div class="field"><label>과목</label><select class="input" name="subject">' + ['국어', '영어', '수학', '과학', '사회', '전과목'].map(function (x) { return '<option' + (x === c.subject ? ' selected' : '') + '>' + x + '</option>'; }).join('') + '</select></div>' +
        '<div class="field"><label>담당 강사</label><select class="input" name="teacherId">' + teachers.map(function (t) { return '<option value="' + t.id + '"' + (t.id === c.teacherId ? ' selected' : '') + '>' + U.esc(t.name) + ' (' + t.role + ')</option>'; }).join('') + '</select></div>' +
        '<div class="field"><label>강의실</label><input class="input" name="room" value="' + U.esc(c.room) + '"></div>' +
        '<div class="field"><label>클래스 유형</label><select class="input" name="type"><option' + (c.type === '기간반' ? ' selected' : '') + '>기간반</option><option' + (c.type === '회차반' ? ' selected' : '') + '>회차반</option></select></div>' +
        '<div class="field"><label>수강료 (기간반: 월 / 회차반: 전체)</label><input class="input" type="number" name="fee" value="' + c.fee + '"></div>' +
        '<div class="field"><label>회차 (회차반)</label><input class="input" type="number" name="sessions" value="' + (c.sessions || 8) + '"></div>' +
        '<div class="field"><label>수업 시간</label><input class="input" name="time" value="' + U.esc(c.time) + '"></div></div>' +
        '<div class="field"><label>수업 요일 (지정한 요일에 출석 체크)</label><div>' + '월화수목금토일'.split('').map(function (d) { return '<label class="check"><input type="checkbox" name="days" data-multi="1" value="' + d + '"' + (c.days.indexOf(d) >= 0 ? ' checked' : '') + '>' + d + '</label>'; }).join('') + '</div></div>' +
        '<div class="field"><label>클래스 소개</label><input class="input" name="desc" value="' + U.esc(c.desc) + '"></div>' +
        '<div class="field"><label>색상</label><input type="color" name="color" value="' + c.color + '"></div>' +
        '<p class="hint">기간반과 회차반은 서로 바꿀 수 없습니다(랠리즈와 같은 규칙). 바꾸려면 새 반을 만들어 학생을 옮기세요.</p>',
      foot: (el.dataset.id ? '<button class="btn danger" id="del" style="margin-right:auto">삭제</button>' : '') + '<button class="btn" data-act="closeModal">취소</button><button class="btn primary" id="ok">저장</button>',
      onMount: function (w) {
        if (el.dataset.id) w.querySelector('select[name=type]').disabled = true;
        w.querySelector('#ok').onclick = function () {
          var d = UI.form(w);
          if (!d.name) { UI.toast('클래스명을 입력하세요.'); return; }
          var target = el.dataset.id ? c : { id: U.uid('c') };
          Object.assign(target, { name: d.name, subject: d.subject, kind: d.kind, teacherId: d.teacherId, room: d.room, fee: +d.fee, sessions: +d.sessions, time: d.time, days: d.days, desc: d.desc, color: d.color });
          if (!el.dataset.id) { target.type = d.type; st().classes.push(target); }
          UI.close(); C.refresh(); UI.toast('저장했습니다.', 'ok');
        };
        var del = w.querySelector('#del');
        if (del) del.onclick = function () {
          if (U.inClass(c.id).length) { UI.toast('학생이 있는 반은 삭제할 수 없습니다. 먼저 학생을 옮기세요.'); return; }
          st().classes = st().classes.filter(function (x) { return x.id !== c.id; }); UI.close(); C.refresh();
        };
      } });
  };

  /* =========================================================
   * 출결 관리
   * ========================================================= */
  P.attendance = {
    title: '출결 관리',
    render: function (p) {
      var s = st(), tab = p.tab || 'status';
      var dates = Calc.attDates();
      var date = p.date && s.attendance[p.date] ? p.date : s.today;
      var html = '<div class="page-head"><div><h1>출결 관리</h1><p>데스크 출석(휴대폰 뒤 4자리)과 선생님 출석부 체크, 체크 즉시 보호자 알림.</p></div><div class="actions">' +
        '<select class="select-sm" data-change="setParam" data-key="date">' + dates.slice().reverse().map(function (d) { return '<option value="' + d + '"' + (d === date ? ' selected' : '') + '>' + U.fmtDate(d) + '</option>'; }).join('') + '</select></div></div>' +
        UI.tabs([['status', '출석 현황'], ['check', '출석부 체크'], ['stats', '출석 통계'], ['notify', '출석 알림 설정']], tab, 'attTab');
      if (tab === 'status') html += statusView(date);
      else if (tab === 'check') html += checkView(date, p.cls || s.classes[0].id);
      else if (tab === 'stats') html += statsView(p.cls || 'all', p.sid);
      else html += notifyView();
      return html;
    }
  };
  A.attTab = function (el) { C.Router.set({ tab: el.dataset.tab }); };

  function statusView(date) {
    var s = st(), c = Calc.dayCounts(date);
    var day = s.attendance[date] || {};
    var recent = Object.keys(day).filter(function (k) { return day[k].time; }).sort(function (a, b) { return day[a].time < day[b].time ? 1 : -1; }).slice(0, 8);
    return '<div class="grid g-wide"><div class="card card-pad"><div class="row" style="gap:30px;flex-wrap:wrap">' + Chart.donut(c.rate, { label: '출석률', size: 170 }) +
      '<div class="kv" style="min-width:200px"><div class="k"><i style="width:10px;height:10px;border-radius:50%;background:var(--green);display:inline-block"></i>출석</div><div class="v">' + c.출석 + '명</div>' +
      '<div class="k"><i style="width:10px;height:10px;border-radius:50%;background:var(--orange);display:inline-block"></i>지각</div><div class="v">' + c.지각 + '명</div>' +
      '<div class="k"><i style="width:10px;height:10px;border-radius:50%;background:var(--red);display:inline-block"></i>결석</div><div class="v">' + c.결석 + '명</div>' +
      '<div class="k"><i style="width:10px;height:10px;border-radius:50%;background:var(--blue);display:inline-block"></i>보강·조퇴</div><div class="v">' + (c.보강 + c.조퇴) + '명</div>' +
      (c.미체크 ? '<div class="k">미체크</div><div class="v muted">' + c.미체크 + '명</div>' : '') + '</div>' +
      '<div style="margin-left:auto;display:flex;flex-direction:column;gap:10px"><button class="btn primary lg" data-act="attTab" data-tab="check">' + I.check + ' 출석 체크하기</button><button class="btn" data-act="go" data-page="desk">' + I.keypad + ' 데스크 출석 화면 열기</button></div></div></div>' +
      '<div class="card"><div class="card-head"><h3>최근 체크 내역</h3></div><div class="card-body"><ul class="list">' + recent.map(function (sid) { var a = day[sid], x = U.stu(sid); return x ? '<li>' + U.avatar(x.name, 28) + '<span class="grow">' + U.esc(U.displayName(x)) + ' <span class="muted small">' + (a.via === 'desk' ? '데스크' : '선생님') + '</span></span>' + U.badge(a.status) + '<span class="muted small">' + a.time + '</span></li>' : ''; }).join('') + '</ul></div></div></div>' +
      '<div class="card mt"><div class="card-head"><h3>반별 출석 현황</h3></div><div class="card-body"><div class="table-wrap"><table class="tbl"><thead><tr><th>반 이름</th><th class="num">인원</th><th class="num">출석</th><th class="num">지각</th><th class="num">결석</th><th class="num">보강·조퇴</th><th class="num">미체크</th><th>출석률</th><th></th></tr></thead><tbody>' +
      s.classes.map(function (cl) {
        var isDay = cl.days.indexOf(U.dow(date)) >= 0;
        var r = Calc.dayCounts(date, cl.id);
        if (!isDay) return '<tr><td><b>' + U.esc(cl.name) + '</b></td><td class="num">' + r.total + '</td><td colspan="6" class="muted">' + cl.days.join('·') + ' 수업 · 오늘 수업 없음</td><td></td></tr>';
        return '<tr><td><b>' + U.esc(cl.name) + '</b></td><td class="num">' + r.total + '</td><td class="num">' + r.출석 + '</td><td class="num">' + r.지각 + '</td><td class="num">' + r.결석 + '</td><td class="num">' + (r.보강 + r.조퇴) + '</td><td class="num">' + r.미체크 + '</td><td style="min-width:120px">' + Chart.hbar(r.rate, 100) + '<span class="small muted">' + r.rate + '%</span></td><td><button class="btn sm soft" data-act="go" data-page="attendance" data-p_tab="check" data-p_cls="' + cl.id + '" data-p_date="' + date + '">출석부</button></td></tr>';
      }).join('') + '</tbody></table></div></div></div>';
  }

  function checkView(date, cid) {
    var s = st(), list = U.inClass(cid), day = s.attendance[date] || (s.attendance[date] = {});
    var c = U.cls(cid);
    var ch = notifyChannels('attendance');
    return '<div class="card"><div class="card-body" style="padding-top:18px"><div class="row" style="margin-bottom:14px">' +
      '<select class="select-sm" data-change="setParam" data-key="cls">' + U.classOptions(cid) + '</select>' +
      '<span class="muted small">' + c.days.join('·') + ' ' + c.time + ' · 담당 ' + U.esc(U.staff(c.teacherId).name) + '</span><span class="spacer"></span>' +
      '<span class="small muted">체크 시 보호자에게 <b>' + (ch.join(' + ') || '알림 없음') + '</b></span>' +
      '<button class="btn" data-act="attExport" data-cls="' + cid + '" data-date="' + date + '">' + I.download + ' 명단 다운</button><button class="btn primary" data-act="attAll" data-cls="' + cid + '" data-date="' + date + '">전원 출석</button></div>' +
      '<div class="table-wrap"><table class="tbl"><thead><tr><th>학생</th><th>출결</th><th>체크 시각</th><th>메모</th></tr></thead><tbody>' +
      list.map(function (x) {
        var a = day[x.id] || {};
        return '<tr><td><div class="person">' + U.avatar(x.name, 30) + '<div><b>' + U.esc(U.displayName(x)) + '</b><span class="sub">출석번호 ' + (x.phone || x.parentPhone).slice(-4) + '</span></div></div></td>' +
          '<td><div class="att-btns">' + ['출석', '지각', '결석', '보강', '조퇴'].map(function (k) { return '<button class="att-btn ' + k + (a.status === k ? ' on' : '') + '" data-act="attSet" data-sid="' + x.id + '" data-date="' + date + '" data-status="' + k + '">' + k + '</button>'; }).join('') + '</div></td>' +
          '<td class="small muted nowrap">' + (a.time || '-') + (a.via ? ' · ' + (a.via === 'desk' ? '데스크' : '선생님') : '') + '</td>' +
          '<td><input class="input" style="min-width:180px;padding:7px 10px" placeholder="지각·보강 사유 등" value="' + U.esc(a.memo || '') + '" data-change="attMemo" data-sid="' + x.id + '" data-date="' + date + '"></td></tr>';
      }).join('') + '</tbody></table></div></div></div>';
  }
  A.attSet = function (el) {
    var day = st().attendance[el.dataset.date] || (st().attendance[el.dataset.date] = {});
    var x = U.stu(el.dataset.sid), prev = day[x.id] || {};
    day[x.id] = { status: el.dataset.status, time: el.dataset.status === '결석' ? '' : (prev.time || U.nowTime()), memo: prev.memo || '', by: U.staff(st().me.staffId).name, via: 'teacher' };
    C.refresh();
    var ch = notifyChannels('attendance');
    if (ch.length) UI.toast('🔔 ' + U.esc(x.name) + ' ' + el.dataset.status + ' · 보호자에게 ' + ch.join('·') + ' 발송', ch.indexOf('알림톡') >= 0 ? 'kakao' : '');
  };
  A.attMemo = function (el) {
    var day = st().attendance[el.dataset.date];
    var a = day[el.dataset.sid] || (day[el.dataset.sid] = { status: '출석', time: U.nowTime(), memo: '', via: 'teacher' });
    a.memo = el.value; S.save(); UI.toast('메모를 저장했습니다.');
  };
  A.attAll = function (el) {
    var day = st().attendance[el.dataset.date] || (st().attendance[el.dataset.date] = {});
    var list = U.inClass(el.dataset.cls), n = 0;
    list.forEach(function (x) { if (!day[x.id]) { day[x.id] = { status: '출석', time: U.nowTime(), memo: '', by: U.staff(st().me.staffId).name, via: 'teacher' }; n++; } });
    if (n) C.logMessage({ channel: notifyChannels('attendance').indexOf('알림톡') >= 0 ? '알림톡' : '앱 푸시', type: '출결', title: '출결 알림 (전원 출석)', to: U.cls(el.dataset.cls).name + ' 보호자 ' + n + '명', count: n });
    C.refresh(); UI.toast(n ? '미체크 학생 ' + n + '명을 출석 처리했습니다.' : '이미 모두 체크되어 있습니다.', 'ok');
  };
  A.attExport = function (el) {
    var cid = el.dataset.cls, month = el.dataset.date.slice(0, 7);
    var dates = Calc.attDates().filter(function (d) { return d.slice(0, 7) === month; });
    var rows = [['학생'].concat(dates.map(function (d) { return U.md(d); })).concat(['출석', '지각', '결석', '보강', '조퇴'])];
    U.inClass(cid).forEach(function (x) {
      var cnt = { 출석: 0, 지각: 0, 결석: 0, 보강: 0, 조퇴: 0 };
      var r = [U.displayName(x)];
      dates.forEach(function (d) { var a = st().attendance[d][x.id]; r.push(a ? a.status + (a.memo ? '(' + a.memo + ')' : '') : ''); if (a) cnt[a.status]++; });
      rows.push(r.concat([cnt.출석, cnt.지각, cnt.결석, cnt.보강, cnt.조퇴]));
    });
    U.download('출석부_' + U.cls(cid).name + '_' + month + '.csv', U.csv(rows));
  };

  function statsView(cid, sid) {
    var s = st(), dates = Calc.attDates();
    var weeks = [];
    for (var i = dates.length - 1; i >= 0; i -= 5) weeks.unshift(dates.slice(Math.max(0, i - 4), i + 1));
    var series = (cid === 'all' ? s.classes.filter(function (c) { return c.days.indexOf('월') >= 0; }) : [U.cls(cid)]).map(function (c) {
      return { color: c.color, name: c.name, values: weeks.map(function (w) { return Math.round(U.avg(w.map(function (d) { return Calc.dayCounts(d, c.id).rate; }))); }) };
    });
    var labels = weeks.map(function (w) { return U.md(w[0]) + '~'; });
    var list = cid === 'all' ? U.active() : U.inClass(cid);
    var ranked = list.map(function (x) { return { x: x, r: Calc.studentRate(x.id, dates.length) }; }).sort(function (a, b) { return a.r.rate - b.r.rate; });
    var pickSid = sid || ranked[0].x.id;
    var px = U.stu(pickSid);
    return '<div class="row" style="margin-bottom:14px"><select class="select-sm" data-change="setParam" data-key="cls">' + U.classOptions(cid, true) + '</select><span class="muted small">최근 ' + dates.length + '수업일 기준</span></div>' +
      '<div class="grid g-wide"><div class="card"><div class="card-head"><h3>주별 출석률 (반별)</h3></div><div class="card-body">' +
      Chart.line(labels.map(function (l) { return { label: l }; }), { series: series, min: 70, ticks: [70, 80, 90, 100], unit: '%', label: '주별 반별 출석률' }) +
      '<div class="legend">' + series.map(function (sr) { return '<span><i style="background:' + sr.color + '"></i>' + U.esc(sr.name) + '</span>'; }).join('') + '</div></div></div>' +
      '<div class="card"><div class="card-head"><h3>' + U.esc(px.name) + ' 학생 ' + (+s.today.slice(5, 7)) + '월 출결</h3></div><div class="card-body">' + calendar(pickSid, Calc.month()) + '</div></div></div>' +
      '<div class="card mt"><div class="card-head"><h3>학생별 출석률 (낮은 순)</h3><span class="muted small" style="margin-left:auto">이름을 누르면 달력이 바뀝니다</span></div><div class="card-body"><div class="table-wrap"><table class="tbl"><thead><tr><th>학생</th><th class="num">출석</th><th class="num">지각</th><th class="num">결석</th><th class="num">보강</th><th class="num">조퇴</th><th>출석률</th></tr></thead><tbody>' +
      ranked.slice(0, 15).map(function (o) { return '<tr class="clickable" data-act="setParam" data-key="sid" data-value="' + o.x.id + '"><td>' + U.esc(U.displayName(o.x)) + '</td><td class="num">' + o.r.cnt.출석 + '</td><td class="num">' + o.r.cnt.지각 + '</td><td class="num">' + o.r.cnt.결석 + '</td><td class="num">' + o.r.cnt.보강 + '</td><td class="num">' + o.r.cnt.조퇴 + '</td><td style="min-width:140px">' + Chart.hbar(o.r.rate, 100, o.r.rate >= 90 ? 'var(--green)' : o.r.rate >= 85 ? 'var(--orange)' : 'var(--red)') + '<span class="small muted">' + o.r.rate + '%</span></td></tr>'; }).join('') +
      '</tbody></table></div></div></div>';
  }

  function notifyView() {
    var a = st().academy, n = a.notify.attendance;
    var x = U.active()[0];
    var tpl = U.byId(st().templates, 'tp2');
    return '<div class="grid g2"><div class="card card-pad"><h3 style="margin-bottom:8px">출결 알림 채널</h3>' +
      sw('attendance', 'app', '앱 푸시 알림 (무료)', '앱에 가입·연결된 학생과 보호자에게 즉시 발송', n.app) +
      sw('attendance', 'kakao', '카카오 알림톡 ' + UI.plusTag(), '앱이 없어도 보호자 카카오톡으로 발송 (건당 비용 발생)', n.kakao) +
      sw('attendance', 'sms', '문자(SMS) ' + UI.plusTag(), '카카오톡 미사용 보호자 대비', n.sms) +
      '<h3 style="margin:18px 0 8px">데스크 출석</h3>' +
      '<div class="setting-row"><div class="desc"><b>Access Key</b><span>태블릿·휴대폰에 데스크 출석 화면을 열고 이 키를 입력하면 연동됩니다.</span></div><code style="background:#faf3f4;padding:6px 10px;border-radius:8px;font-weight:700">' + a.deskAccessKey + '</code></div>' +
      '<div class="setting-row"><div class="desc"><b>출석 번호</b><span>학생 휴대폰 번호 뒤 4자리 (없으면 보호자 번호). 번호가 같은 형제는 이름을 골라 출석합니다.</span></div><button class="btn" data-act="go" data-page="desk">화면 열기</button></div></div>' +
      '<div class="card card-pad"><h3 style="margin-bottom:12px">알림톡 미리보기</h3>' + UI.kakaoPreview('출결 알림', U.fill(tpl.body, { 학원명: a.name, 학생명: x.name, 시간: '16:02', 출결상태: '출석' }), '월별 출결 보기') +
      '<p class="muted small mt">알림톡은 카카오 비즈니스 채널과 사전 승인된 템플릿이 있어야 보낼 수 있습니다. 이 데모에서는 실제로 발송되지 않고 [메시지 발송] 기록에만 남습니다.</p></div></div>';
  }
  function sw(kind, ch, title, desc, on) {
    return '<div class="setting-row"><div class="desc"><b>' + title + '</b><span>' + desc + '</span></div><label class="switch"><input type="checkbox" data-change="notifyToggle" data-kind="' + kind + '" data-ch="' + ch + '"' + (on ? ' checked' : '') + '><span></span></label></div>';
  }
  C.notifySwitch = sw;
  A.notifyToggle = function (el) {
    st().academy.notify[el.dataset.kind][el.dataset.ch] = el.checked; S.save();
    UI.toast('알림 설정을 저장했습니다.', 'ok');
  };

  /* =========================================================
   * 데스크 출석 (키오스크)
   * ========================================================= */
  var pin = '';
  P.desk = {
    title: '데스크 출석', nav: 'attendance',
    render: function () {
      return '<div class="row no-print" style="margin:6px 0"><button class="btn sm" data-act="go" data-page="attendance">← 출결 관리로</button><span class="muted small">학원 입구 태블릿에 띄워 두는 화면입니다. 예시 번호: <b>' + U.active().slice(0, 3).map(function (x) { return (x.phone || x.parentPhone).slice(-4); }).join(', ') + '</b></span></div>' +
        '<div class="kiosk"><div class="kiosk-box"><div class="row" style="justify-content:center;gap:8px"><span class="brand-mark">E</span><h2>' + U.esc(st().academy.name) + '</h2></div>' +
        '<div class="kiosk-time" id="kclock">' + U.nowTime() + '</div><div style="opacity:.7">휴대폰 번호 뒤 4자리를 눌러 주세요</div>' +
        '<div class="pin" id="pin">' + [0, 1, 2, 3].map(function (i) { return '<span>' + (pin[i] ? '•' : '') + '</span>'; }).join('') + '</div>' +
        '<div class="keys">' + [1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (n) { return '<button data-act="deskKey" data-k="' + n + '">' + n + '</button>'; }).join('') +
        '<button data-act="deskKey" data-k="C">지움</button><button data-act="deskKey" data-k="0">0</button><button class="ok" data-act="deskKey" data-k="OK">확인</button></div>' +
        '<div id="deskMsg" style="min-height:44px;margin-top:16px;opacity:.9"></div></div></div>';
    },
    mount: function () {
      pin = '';
      var t = setInterval(function () { var el = document.getElementById('kclock'); if (!el) { clearInterval(t); return; } el.textContent = U.nowTime(); }, 10000);
    }
  };
  A.deskKey = function (el) {
    var k = el.dataset.k;
    if (k === 'C') pin = pin.slice(0, -1);
    else if (k === 'OK') { deskSubmit(); return; }
    else if (pin.length < 4) pin += k;
    paintPin();
    if (pin.length === 4) setTimeout(deskSubmit, 150);
  };
  function paintPin() { var box = document.getElementById('pin'); if (box) box.innerHTML = [0, 1, 2, 3].map(function (i) { return '<span>' + (pin[i] ? '•' : '') + '</span>'; }).join(''); }
  function deskSubmit() {
    var msg = document.getElementById('deskMsg');
    if (pin.length !== 4) return;
    var found = U.active().filter(function (x) { return (x.phone || x.parentPhone).slice(-4) === pin; });
    var code = pin; pin = ''; paintPin();
    if (!found.length) { msg.innerHTML = '번호 ' + code + '와 일치하는 학생이 없습니다.'; return; }
    if (found.length > 1) {
      msg.innerHTML = '같은 번호의 학생이 ' + found.length + '명 있습니다. 이름을 눌러 주세요.<div class="row mt-s" style="justify-content:center">' + found.map(function (x) { return '<button class="btn sm" data-act="deskPick" data-id="' + x.id + '">' + U.esc(x.name) + '</button>'; }).join('') + '</div>';
      return;
    }
    deskCheck(found[0]);
  }
  A.deskPick = function (el) { deskCheck(U.stu(el.dataset.id)); };
  function deskCheck(x) {
    var day = st().attendance[st().today] || (st().attendance[st().today] = {});
    var msg = document.getElementById('deskMsg');
    var already = day[x.id] && day[x.id].via === 'desk';
    if (already) { msg.innerHTML = '<b>' + U.esc(x.name) + '</b> 학생은 이미 ' + day[x.id].time + '에 출석했습니다.'; return; }
    var c = U.cls(x.classIds[0]);
    var startH = +(c.time.slice(0, 2)), nowH = new Date().getHours();
    var status = nowH > startH ? '지각' : '출석';
    day[x.id] = { status: status, time: U.nowTime(), memo: '', by: '데스크', via: 'desk' };
    S.save();
    var ch = notifyChannels('attendance');
    msg.innerHTML = '<div style="font-size:20px;font-weight:800">' + U.esc(x.name) + ' 학생 ' + status + '!</div><div style="opacity:.75">' + U.nowTime() + ' · 보호자에게 ' + (ch.join('·') || '알림 없음') + ' 발송</div>';
  }
})();
