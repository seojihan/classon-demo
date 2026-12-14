/* =========================================================
 * 수강료(수납) · 직원 관리 · 학원 설정 · 학부모 앱 미리보기
 * ========================================================= */
(function () {
  'use strict';
  var C = window.ClassOn, S = C.Store, U = C.U, UI = C.UI, I = C.I, Chart = C.Chart, P = C.Pages, A = C.Actions;
  function st() { return S.state; }

  /* =========================================================
   * 수강료 관리
   * ========================================================= */
  P.billing = {
    title: '수강료 관리',
    render: function (p) {
      var s = st(), tab = p.tab || 'invoice';
      var months = []; s.invoices.forEach(function (i) { if (months.indexOf(i.month) < 0) months.push(i.month); }); months.sort().reverse();
      var month = p.month || months[0];
      var html = '<div class="page-head"><div><h1>수강료 관리 ' + UI.plusTag() + '</h1><p>청구서 생성·예약 발송, 간편결제 납부, 미납 안내까지 한 화면에서 처리합니다.</p></div><div class="actions"><select class="select-sm" data-change="setParam" data-key="month">' + months.map(function (m) { return '<option' + (m === month ? ' selected' : '') + '>' + m + '</option>'; }).join('') + '</select><button class="btn primary" data-act="invCreate" data-month="' + month + '">' + I.plus + ' 청구서 생성</button></div></div>';
      var inv = s.invoices.filter(function (i) { return i.month === month; });
      var sum = function (f) { return inv.filter(f).reduce(function (a, i) { return a + i.total; }, 0); };
      var billed = sum(function () { return true; }), paid = sum(function (i) { return i.status === '납부 완료'; }), unpaid = sum(function (i) { return i.status === '미납'; });
      html += '<div class="grid g4" style="margin-bottom:18px">' +
        UI.stat(I.card, '청구 금액', U.won(billed), inv.length + '건', 'indigo') +
        UI.stat(I.check, '수납 금액', U.won(paid), '수납률 ' + U.pct(paid, billed) + '%', 'green') +
        UI.stat('!', '미납 금액', U.won(unpaid), inv.filter(function (i) { return i.status === '미납'; }).length + '명', 'red') +
        UI.stat(I.send, '발송 전·미발행', inv.filter(function (i) { return i.status === '발송 전' || i.status === '미발행'; }).length + '건', '예약 발송 대기 포함', 'orange') + '</div>';
      html += UI.tabs([['invoice', '청구서·납부 현황'], ['unpaid', '미납 관리'], ['receipt', '수납 현황'], ['auto', '자동 발송 설정']], tab, 'billTab');
      if (tab === 'invoice') html += invoiceTable(inv, p.f || 'all');
      else if (tab === 'unpaid') html += unpaidView(inv);
      else if (tab === 'receipt') html += receiptView(inv, month);
      else html += autoView();
      return html;
    }
  };
  A.billTab = function (el) { C.Router.set({ tab: el.dataset.tab }); };

  function invoiceTable(inv, f) {
    var filters = ['all', '미발행', '발송 전', '발송 완료', '납부 완료', '미납'];
    var list = inv.filter(function (i) { return f === 'all' || i.status === f; });
    return '<div class="card"><div class="card-body" style="padding-top:16px"><div class="row" style="margin-bottom:12px">' + filters.map(function (k) { return '<button class="btn sm' + (k === f ? ' primary' : '') + '" data-act="setParam" data-key="f" data-value="' + k + '">' + (k === 'all' ? '전체' : k) + ' ' + (k === 'all' ? inv.length : inv.filter(function (i) { return i.status === k; }).length) + '</button>'; }).join('') +
      '<span class="spacer"></span><button class="btn sm kakao" data-act="invSendPending">발송 전 청구서 카카오톡 발송</button></div>' +
      '<div class="table-wrap"><table class="tbl"><thead><tr><th>학생</th><th>청구 항목</th><th class="right">금액</th><th>납부일</th><th>발송</th><th>상태</th><th>결제</th><th></th></tr></thead><tbody>' +
      list.map(function (i) {
        var x = U.stu(i.studentId);
        return '<tr><td><b>' + U.esc(U.displayName(x)) + '</b><div class="muted small">' + U.esc(U.cls(x.classIds[0]).name) + '</div></td><td class="small">' + i.items.map(function (it) { return U.esc(it.name); }).join(', ') + (i.discount ? '<br><span class="muted">할인 -' + U.won(i.discount) + ' (' + U.esc(i.discountReason) + ')</span>' : '') + '</td>' +
          '<td class="right strong">' + U.won(i.total) + '</td><td class="small">' + i.dueDate + '</td><td class="small">' + (i.sentVia || '-') + '</td><td>' + U.badge(i.status) + '</td><td class="small muted">' + (i.method ? i.method + '<br>' + i.paidAt : '-') + '</td>' +
          '<td class="nowrap">' + (i.status === '납부 완료' ? '<button class="btn sm" data-act="invReceipt" data-id="' + i.id + '">영수증</button>' : '<button class="btn sm" data-act="invEdit" data-id="' + i.id + '">조정</button> <button class="btn sm soft" data-act="invPay" data-id="' + i.id + '">결제 처리</button>') + '</td></tr>';
      }).join('') + '</tbody></table></div></div></div>';
  }
  A.invEdit = function (el) {
    var i = U.byId(st().invoices, el.dataset.id);
    UI.modal({ title: '청구서 금액 조정 — ' + U.esc(U.stu(i.studentId).name), body: i.items.map(function (it, k) { return '<div class="field"><label>' + U.esc(it.name) + '</label><input class="input" type="number" data-k="' + k + '" value="' + it.amount + '"></div>'; }).join('') +
      '<div class="form-grid"><div class="field"><label>할인 금액</label><input class="input" type="number" id="disc" value="' + i.discount + '"></div><div class="field"><label>할인 사유</label><input class="input" id="reason" value="' + U.esc(i.discountReason) + '" placeholder="예: 형제 할인"></div></div>',
      foot: '<button class="btn" data-act="closeModal">취소</button><button class="btn primary" id="ok">저장</button>',
      onMount: function (w) { w.querySelector('#ok').onclick = function () { w.querySelectorAll('[data-k]').forEach(function (inp) { i.items[+inp.dataset.k].amount = +inp.value; }); i.discount = +w.querySelector('#disc').value || 0; i.discountReason = w.querySelector('#reason').value; i.total = i.items.reduce(function (a, b) { return a + b.amount; }, 0) - i.discount; UI.close(); C.refresh(); UI.toast('청구서를 수정했습니다.', 'ok'); }; } });
  };
  A.invPay = function (el) {
    var i = U.byId(st().invoices, el.dataset.id);
    UI.modal({ title: '결제 처리', body: '<p><b>' + U.esc(U.stu(i.studentId).name) + '</b> · ' + U.won(i.total) + '</p><div class="field"><label>결제 수단</label><select class="input" id="m"><option>현장 결제(카드)</option><option>계좌이체</option><option>현금</option><option>간편결제(카카오페이)</option><option>토스 퀵계좌이체</option></select></div><p class="muted small">실제 서비스에서는 학부모가 앱 또는 카카오톡 청구서에서 직접 결제하면 자동으로 납부 완료됩니다(PG 연동 필요).</p>',
      foot: '<button class="btn" data-act="closeModal">취소</button><button class="btn primary" id="ok">납부 완료 처리</button>',
      onMount: function (w) { w.querySelector('#ok').onclick = function () { i.status = '납부 완료'; i.method = w.querySelector('#m').value; i.paidAt = U.nowStamp(); UI.close(); C.refresh(); UI.toast('납부 완료로 처리했습니다.', 'ok'); }; } });
  };
  A.invReceipt = function (el) {
    var i = U.byId(st().invoices, el.dataset.id), x = U.stu(i.studentId);
    UI.modal({ title: '영수증', body: '<div class="report"><h2 style="font-size:18px">영수증</h2><p class="muted">' + U.esc(st().academy.name) + ' · ' + U.esc(st().academy.address) + '</p><table class="tbl">' + i.items.map(function (it) { return '<tr><td>' + U.esc(it.name) + '</td><td class="right">' + U.won(it.amount) + '</td></tr>'; }).join('') + (i.discount ? '<tr><td>할인 (' + U.esc(i.discountReason) + ')</td><td class="right">-' + U.won(i.discount) + '</td></tr>' : '') + '<tfoot><tr><td>합계</td><td class="right">' + U.won(i.total) + '</td></tr></tfoot></table><p class="small">학생 ' + U.esc(x.name) + ' · 결제 ' + i.method + ' · ' + i.paidAt + '</p></div>' });
  };
  A.invSendPending = function () {
    var month = C.Router.current.params.month || st().invoices.map(function (i) { return i.month; }).sort().reverse()[0];
    var list = st().invoices.filter(function (i) { return i.month === month && (i.status === '발송 전' || i.status === '미발행'); });
    if (!list.length) { UI.toast('발송 전 청구서가 없습니다.'); return; }
    var tpl = U.byId(st().templates, 'tp4'), x = U.stu(list[0].studentId);
    UI.modal({ title: '청구서 카카오톡 발송', body: '<p>' + list.length + '건의 청구서를 보호자 카카오톡으로 보냅니다. 보호자는 앱 설치 없이 링크에서 결제할 수 있습니다.</p>' + UI.kakaoPreview(month.slice(5) + '월 수강료 안내', U.fill(tpl.body, { 학원명: st().academy.name, 학생명: x.name, 청구월: (+month.slice(5)) + '월', 금액: U.num(list[0].total), 납부일: list[0].dueDate }), '결제하기'),
      foot: '<button class="btn" data-act="closeModal">취소</button><button class="btn kakao" id="ok">발송</button>',
      onMount: function (w) { w.querySelector('#ok').onclick = function () { list.forEach(function (i) { i.status = '발송 완료'; i.sentVia = '카카오톡'; }); C.logMessage({ channel: '알림톡', type: '청구서', title: month + ' 청구서', to: '보호자 ' + list.length + '명', count: list.length }); UI.close(); C.refresh(); UI.toast('💬 청구서 ' + list.length + '건을 보냈습니다.', 'kakao'); }; } });
  };
  A.invCreate = function (el) {
    var s = st(), month = el.dataset.month;
    var next = U.addDays(month + '-28', 5).slice(0, 7);
    UI.modal({ title: '청구서 생성', body: '<div class="field"><label>청구월</label><select class="input" id="mm"><option>' + month + '</option><option selected>' + next + '</option></select></div><div class="field"><label>대상</label><select class="input" id="tg"><option value="all">재원생 전체</option>' + s.classes.map(function (c) { return '<option value="' + c.id + '">' + U.esc(c.name) + '</option>'; }).join('') + '</select></div><div class="field"><label>추가 항목 (선택)</label><div class="row" style="flex-wrap:nowrap"><input class="input" id="ex" placeholder="예: 교재비"><input class="input" id="exa" type="number" placeholder="금액" style="max-width:140px"></div></div><div class="field"><label>발송</label><select class="input" id="wh"><option value="none">생성만 (발송 전)</option><option value="app">랠리즈식 앱 청구서 즉시 발송</option><option value="kakao">카카오톡 청구서 즉시 발송</option></select></div><p class="hint">수강료는 학생이 속한 반의 수강료로 자동 합산되고, 학생별 할인이 적용됩니다. 이미 있는 청구서는 다시 만들지 않습니다.</p>',
      foot: '<button class="btn" data-act="closeModal">취소</button><button class="btn primary" id="ok">생성</button>',
      onMount: function (w) {
        w.querySelector('#ok').onclick = function () {
          var mm = w.querySelector('#mm').value, tg = w.querySelector('#tg').value, ex = w.querySelector('#ex').value.trim(), exa = +w.querySelector('#exa').value || 0, wh = w.querySelector('#wh').value, n = 0;
          (tg === 'all' ? U.active() : U.inClass(tg)).forEach(function (x) {
            if (s.invoices.some(function (i) { return i.studentId === x.id && i.month === mm; })) return;
            var items = x.classIds.map(function (cid) { var c = U.cls(cid); return { name: c.name + ' 수강료', amount: c.fee }; });
            if (ex && exa) items.push({ name: ex, amount: exa });
            var disc = x.discount ? x.discount.amount : 0;
            s.invoices.push({ id: U.uid('i'), studentId: x.id, month: mm, items: items, discount: disc, discountReason: x.discount ? x.discount.reason : '', total: items.reduce(function (a, b) { return a + b.amount; }, 0) - disc, status: wh === 'none' ? '발송 전' : '발송 완료', dueDate: mm + '-' + (x.payDay < 10 ? '0' : '') + x.payDay, sentVia: wh === 'kakao' ? '카카오톡' : wh === 'app' ? '랠리즈 앱' : '', paidAt: '', method: '' });
            n++;
          });
          if (n && wh !== 'none') C.logMessage({ channel: wh === 'kakao' ? '알림톡' : '앱 푸시', type: '청구서', title: mm + ' 청구서', to: n + '명', count: n });
          UI.close(); C.Router.go('billing', { month: mm }); S.save(); UI.toast(n + '건의 청구서를 생성했습니다.', 'ok');
        };
      } });
  };

  function unpaidView(inv) {
    var list = inv.filter(function (i) { return i.status === '미납'; });
    var tpl = U.byId(st().templates, 'tp5');
    return '<div class="grid g-wide"><div class="card"><div class="card-body" style="padding-top:16px"><div class="row" style="margin-bottom:12px"><b>미납 ' + list.length + '명</b><span class="spacer"></span><button class="btn sm" data-act="unpaidSend" data-mode="now">미납 안내 문자 바로 발송</button><button class="btn sm primary" data-act="unpaidSend" data-mode="reserve">예약 발송</button></div>' +
      '<table class="tbl"><thead><tr><th><input type="checkbox" checked disabled></th><th>학생</th><th>보호자</th><th class="right">미납액</th><th>납부일</th><th>경과</th></tr></thead><tbody>' +
      list.map(function (i) { var x = U.stu(i.studentId), days = Math.max(0, Math.round((U.parse(st().today) - U.parse(i.dueDate)) / 86400000)); return '<tr><td><input type="checkbox" checked></td><td><b>' + U.esc(U.displayName(x)) + '</b></td><td class="small">' + U.esc(x.parentName) + '<br>' + x.parentPhone + '</td><td class="right strong score-lo">' + U.won(i.total) + '</td><td>' + i.dueDate + '</td><td>' + (days ? days + '일' : '오늘') + '</td></tr>'; }).join('') + '</tbody></table></div></div>' +
      '<div class="card card-pad"><div class="row"><b>문자 템플릿</b><span class="spacer"></span><button class="btn sm" data-act="go" data-page="messages" data-p_tab="templates">관리</button></div><div style="background:#f1f3f8;border-radius:14px;padding:14px;margin-top:10px;white-space:pre-wrap">' + U.esc(tpl.body) + '</div><p class="muted small mt">자동 발송을 켜 두면 매월 ' + st().academy.autoSend.unpaid.day + '일 ' + st().academy.autoSend.unpaid.time + '에 미납자에게 자동 발송됩니다.</p></div></div>';
  }
  A.unpaidSend = function (el) {
    var month = C.Router.current.params.month || st().invoices.map(function (i) { return i.month; }).sort().reverse()[0];
    var n = st().invoices.filter(function (i) { return i.month === month && i.status === '미납'; }).length;
    C.logMessage({ channel: '문자', type: '미납', title: month + ' 미납 안내', to: '미납자 ' + n + '명', count: n, status: el.dataset.mode === 'now' ? '발송 완료' : '예약', at: el.dataset.mode === 'now' ? U.nowStamp() : U.addDays(st().today, 1) + ' 18:00' });
    S.save(); UI.toast('미납 안내 문자 ' + n + '건을 ' + (el.dataset.mode === 'now' ? '보냈습니다.' : '내일 18:00으로 예약했습니다.'), 'ok');
  };

  function receiptView(inv, month) {
    var paid = inv.filter(function (i) { return i.status === '납부 완료'; });
    var methods = {};
    paid.forEach(function (i) { methods[i.method] = (methods[i.method] || 0) + i.total; });
    var byDay = {};
    paid.forEach(function (i) { var d = i.paidAt.slice(0, 10); byDay[d] = (byDay[d] || 0) + i.total; });
    var days = Object.keys(byDay).sort();
    var today = paid.filter(function (i) { return i.paidAt.slice(0, 10) === st().today; });
    return '<div class="grid g2"><div class="card"><div class="card-head"><h3>결제 수단별 수납액</h3></div><div class="card-body">' + Chart.bars(Object.keys(methods).map(function (k, n) { return { label: k.replace('간편결제', '간편').replace('(', '\n(').split('\n')[0], value: Math.round(methods[k] / 10000), color: ['#a31f34', '#22b07d', '#f59f3a', '#0ea5e9', '#6b5a8e', '#e5484d'][n % 6] }; }), { fmt: function (v) { return v + '만'; } }) + '</div></div>' +
      '<div class="card"><div class="card-head"><h3>일별 수납액 (만원)</h3></div><div class="card-body">' + Chart.bars(days.slice(-10).map(function (d) { return { label: U.md(d), value: Math.round(byDay[d] / 10000) }; }), { fmt: function (v) { return v; } }) + '</div></div></div>' +
      '<div class="card mt"><div class="card-head"><h3>오늘 수납 ' + today.length + '건</h3><span class="spacer"></span><button class="btn sm" data-act="receiptExport" data-month="' + month + '">' + I.download + ' 영수증 원부 엑셀</button></div><div class="card-body">' + (today.length ? '<ul class="list">' + today.map(function (i) { return '<li><span class="grow">' + U.esc(U.stu(i.studentId).name) + '</span><span>' + i.method + '</span><b>' + U.won(i.total) + '</b></li>'; }).join('') + '</ul>' : UI.empty('오늘 수납 내역이 없습니다.')) + '</div></div>';
  }
  A.receiptExport = function (el) {
    var rows = [['청구월', '학생', '항목', '할인', '금액', '결제 수단', '결제 일시']];
    st().invoices.filter(function (i) { return i.month === el.dataset.month && i.status === '납부 완료'; }).forEach(function (i) { rows.push([i.month, U.stu(i.studentId).name, i.items.map(function (x) { return x.name; }).join(' / '), i.discount, i.total, i.method, i.paidAt]); });
    U.download('영수증원부_' + el.dataset.month + '.csv', U.csv(rows));
  };

  function autoView() {
    var a = st().academy.autoSend;
    function row(key, title, desc) {
      var c = a[key];
      return '<div class="setting-row"><div class="desc"><b>' + title + '</b><span>' + desc + '</span><div class="row mt-s"><span class="small">매월</span><select class="select-sm" data-change="autoSet" data-key="' + key + '" data-f="day">' + [1, 5, 10, 15, 20, 25].map(function (d) { return '<option' + (d === c.day ? ' selected' : '') + '>' + d + '</option>'; }).join('') + '</select><span class="small">일</span><input type="time" class="select-sm" value="' + c.time + '" data-change="autoSet" data-key="' + key + '" data-f="time"><span class="small muted">대상: ' + c.target + '</span></div></div><label class="switch"><input type="checkbox" data-change="autoSet" data-key="' + key + '" data-f="enabled"' + (c.enabled ? ' checked' : '') + '><span></span></label></div>';
    }
    var hist = st().messages.filter(function (m) { return m.title.indexOf('(자동)') >= 0; });
    return '<div class="grid g2"><div class="card card-pad"><h3 style="margin-bottom:6px">자동 발송 설정</h3>' + row('invoice', '청구서 자동 발행·발송', '반 수강료와 학생별 할인으로 청구서를 만들고 보호자에게 보냅니다.') + row('unpaid', '미납 안내 문자 자동 발송', '납부일이 지난 미납자에게 문자 템플릿으로 안내합니다.') + '</div>' +
      '<div class="card"><div class="card-head"><h3>자동 발송 실행 기록</h3></div><div class="card-body"><ul class="list">' + hist.map(function (m) { return '<li>' + U.badge(m.channel, 'gray') + '<span class="grow">' + U.esc(m.title) + '</span><span class="small muted">' + m.at + ' · ' + m.count + '건</span></li>'; }).join('') + '</ul></div></div></div>';
  }
  A.autoSet = function (el) {
    var c = st().academy.autoSend[el.dataset.key];
    c[el.dataset.f] = el.dataset.f === 'enabled' ? el.checked : el.dataset.f === 'day' ? +el.value : el.value;
    S.save(); UI.toast('자동 발송 설정을 저장했습니다.', 'ok');
  };

  /* =========================================================
   * 직원 관리 (권한 · 근태 · 급여)
   * ========================================================= */
  P.staff = {
    title: '직원 관리',
    render: function (p) {
      var tab = p.tab || 'list';
      return '<div class="page-head"><div><h1>직원 관리 ' + UI.plusTag() + '</h1><p>강사·직원 등록과 권한, 휴대폰 뒤 4자리 출퇴근 기록, 급여 계산까지.</p></div><div class="actions"><button class="btn primary" data-act="staffNew">' + I.plus + ' 직원 등록</button></div></div>' +
        UI.tabs([['list', '직원 목록'], ['attend', '근태 관리'], ['pay', '급여 관리']], tab, 'staffTab') +
        (tab === 'list' ? staffList() : tab === 'attend' ? staffAttend() : staffPay(p.month || st().today.slice(0, 7)));
    }
  };
  A.staffTab = function (el) { C.Router.set({ tab: el.dataset.tab }); };
  function staffList() {
    return '<div class="card"><div class="card-body"><table class="tbl"><thead><tr><th>이름</th><th>권한</th><th>담당</th><th>연락처</th><th>담당 클래스</th><th>입사일</th><th>상태</th><th></th></tr></thead><tbody>' +
      st().staff.map(function (m) {
        var cls = st().classes.filter(function (c) { return c.teacherId === m.id; });
        return '<tr><td><div class="person">' + U.avatar(m.name, 32) + '<b>' + U.esc(m.name) + '</b></div></td><td>' + U.badge(m.role, m.role === '원장' ? 'indigo' : m.role === '강사' ? 'blue' : 'gray') + '</td><td>' + U.esc(m.subject) + '</td><td class="small">' + m.phone + '</td><td class="small">' + (cls.map(function (c) { return U.esc(c.name); }).join(', ') || '-') + '</td><td class="small">' + m.joined + '</td><td>' + U.badge(m.status, m.status === '재직' ? 'green' : 'gray') + '</td><td>' + (m.role !== '원장' ? '<button class="btn sm" data-act="staffEdit" data-id="' + m.id + '">수정</button>' : '') + '</td></tr>';
      }).join('') + '</tbody></table><p class="muted small mt">권한: 원장은 모든 메뉴, 강사는 담당 클래스의 출결·과제·성적·피드, 직원은 수납·원생 관리를 봅니다. 퇴사 처리하면 학원 소식을 더 이상 볼 수 없습니다.</p></div></div>';
  }
  function staffForm(m) {
    m = m || { name: '', role: '강사', subject: '', phone: '', pay: { type: '월급', base: 0, hourly: 0 }, status: '재직' };
    return '<div class="form-grid"><div class="field"><label>이름</label><input class="input" name="name" value="' + U.esc(m.name) + '"></div><div class="field"><label>권한</label><select class="input" name="role"><option' + (m.role === '강사' ? ' selected' : '') + '>강사</option><option' + (m.role === '직원' ? ' selected' : '') + '>직원</option></select></div>' +
      '<div class="field"><label>담당 과목/업무</label><input class="input" name="subject" value="' + U.esc(m.subject) + '"></div><div class="field"><label>휴대폰 (뒤 4자리로 출퇴근)</label><input class="input" name="phone" value="' + U.esc(m.phone) + '"></div>' +
      '<div class="field"><label>급여 형태</label><select class="input" name="payType"><option' + (m.pay.type === '월급' ? ' selected' : '') + '>월급</option><option' + (m.pay.type === '시급' ? ' selected' : '') + '>시급</option></select></div><div class="field"><label>월급 / 시급 (원)</label><input class="input" type="number" name="payAmt" value="' + (m.pay.type === '시급' ? m.pay.hourly : m.pay.base) + '"></div>' +
      '<div class="field"><label>상태</label><select class="input" name="status"><option' + (m.status === '재직' ? ' selected' : '') + '>재직</option><option' + (m.status === '퇴사' ? ' selected' : '') + '>퇴사</option></select></div></div>';
  }
  function saveStaff(m, d) { m.name = d.name; m.role = d.role; m.subject = d.subject; m.phone = d.phone; m.status = d.status; m.pay = { type: d.payType, base: d.payType === '월급' ? +d.payAmt : 0, hourly: d.payType === '시급' ? +d.payAmt : 0 }; }
  A.staffNew = function () {
    UI.modal({ title: '직원 등록', size: 'lg', body: staffForm() + '<p class="hint">등록하면 직원에게 가입 초대장(알림톡)이 갑니다.</p>', foot: '<button class="btn" data-act="closeModal">취소</button><button class="btn primary" id="ok">등록</button>',
      onMount: function (w) { w.querySelector('#ok').onclick = function () { var d = UI.form(w); if (!d.name) return; var m = { id: U.uid('st'), joined: st().today }; saveStaff(m, d); st().staff.push(m); UI.close(); C.refresh(); UI.toast('직원을 등록했습니다.', 'ok'); }; } });
  };
  A.staffEdit = function (el) {
    var m = U.staff(el.dataset.id);
    UI.modal({ title: '직원 정보 수정', size: 'lg', body: staffForm(m), foot: '<button class="btn" data-act="closeModal">취소</button><button class="btn primary" id="ok">저장</button>',
      onMount: function (w) { w.querySelector('#ok').onclick = function () { saveStaff(m, UI.form(w)); UI.close(); C.refresh(); UI.toast('저장했습니다.', 'ok'); }; } });
  };
  function staffAttend() {
    var recs = st().staffAttendance.slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; });
    var dates = []; recs.forEach(function (r) { if (dates.indexOf(r.date) < 0) dates.push(r.date); });
    return '<div class="row" style="margin-bottom:12px"><span class="muted small">원생 데스크 출석과 같은 화면에서 직원도 휴대폰 뒤 4자리로 출퇴근을 찍습니다.</span><span class="spacer"></span><button class="btn" data-act="staffAttExport">' + I.download + ' 출근부 엑셀</button><button class="btn primary" data-act="staffClock">출퇴근 기록 (데모)</button></div>' +
      '<div class="card"><div class="card-body"><div class="table-wrap"><table class="tbl"><thead><tr><th>날짜</th>' + st().staff.filter(function (m) { return m.role !== '원장'; }).map(function (m) { return '<th>' + U.esc(m.name) + '</th>'; }).join('') + '</tr></thead><tbody>' +
      dates.map(function (d) {
        return '<tr><td class="nowrap"><b>' + U.md(d) + '</b> <span class="muted small">(' + U.dow(d) + ')</span></td>' + st().staff.filter(function (m) { return m.role !== '원장'; }).map(function (m) {
          var r = recs.filter(function (x) { return x.date === d && x.staffId === m.id; })[0];
          return '<td class="small">' + (r ? (r.status === '지각' ? '<span class="score-lo">' : '') + r.in + (r.status === '지각' ? '</span>' : '') + ' ~ ' + (r.out || '<span class="muted">근무 중</span>') : '<span class="muted">-</span>') + '</td>';
        }).join('') + '</tr>';
      }).join('') + '</tbody></table></div></div></div>';
  }
  A.staffClock = function () {
    var opts = st().staff.filter(function (m) { return m.role !== '원장' && m.status === '재직'; });
    UI.modal({ title: '직원 출퇴근', body: '<div class="field"><label>휴대폰 뒤 4자리</label><select class="input" id="sf">' + opts.map(function (m) { return '<option value="' + m.id + '">' + m.phone.slice(-4) + ' (' + U.esc(m.name) + ')</option>'; }).join('') + '</select></div>', foot: '<button class="btn" data-act="closeModal">취소</button><button class="btn primary" id="ok">기록</button>',
      onMount: function (w) { w.querySelector('#ok').onclick = function () {
        var id = w.querySelector('#sf').value, r = st().staffAttendance.filter(function (x) { return x.date === st().today && x.staffId === id; })[0];
        if (!r) { st().staffAttendance.push({ date: st().today, staffId: id, in: U.nowTime(), out: '', status: '정상' }); UI.toast('출근 기록했습니다.', 'ok'); }
        else if (!r.out) { r.out = U.nowTime(); UI.toast('퇴근 기록했습니다.', 'ok'); }
        else UI.toast('오늘은 이미 출퇴근이 모두 기록되었습니다.');
        UI.close(); C.refresh();
      }; } });
  };
  A.staffAttExport = function () {
    var rows = [['날짜', '이름', '출근', '퇴근', '상태']];
    st().staffAttendance.forEach(function (r) { rows.push([r.date, U.staff(r.staffId).name, r.in, r.out, r.status]); });
    U.download('출근부.csv', U.csv(rows));
  };
  function hoursOf(r) { if (!r.out) return 0; var a = r.in.split(':'), b = r.out.split(':'); return Math.max(0, (+b[0] * 60 + +b[1] - (+a[0] * 60 + +a[1])) / 60); }
  function staffPay(month) {
    var rows = st().staff.filter(function (m) { return m.role !== '원장'; }).map(function (m) {
      var recs = st().staffAttendance.filter(function (r) { return r.staffId === m.id && r.date.slice(0, 7) === month; });
      var hours = recs.reduce(function (a, r) { return a + hoursOf(r); }, 0);
      var gross = m.pay.type === '월급' ? m.pay.base : Math.round(hours * m.pay.hourly);
      var tax = Math.round(gross * 0.033);
      return { m: m, days: recs.length, hours: Math.round(hours * 10) / 10, gross: gross, tax: tax, net: gross - tax };
    });
    var total = rows.reduce(function (a, r) { return a + r.net; }, 0);
    return '<div class="card"><div class="card-body" style="padding-top:16px"><div class="row" style="margin-bottom:12px"><b>' + month + ' 급여 (근태 기록 기준 자동 계산)</b><span class="spacer"></span><span>실지급 합계 <b>' + U.won(total) + '</b></span><button class="btn" data-act="payExport" data-month="' + month + '">' + I.download + ' 급여대장</button></div><table class="tbl"><thead><tr><th>이름</th><th>형태</th><th class="num">근무일</th><th class="num">근무시간</th><th class="right">지급액</th><th class="right">원천징수 3.3%</th><th class="right">실지급</th></tr></thead><tbody>' +
      rows.map(function (r) { return '<tr><td><b>' + U.esc(r.m.name) + '</b></td><td>' + r.m.pay.type + (r.m.pay.type === '시급' ? ' ' + U.won(r.m.pay.hourly) : '') + '</td><td class="num">' + r.days + '</td><td class="num">' + r.hours + '</td><td class="right">' + U.won(r.gross) + '</td><td class="right muted">-' + U.won(r.tax) + '</td><td class="right strong">' + U.won(r.net) + '</td></tr>'; }).join('') +
      '</tbody></table><p class="muted small mt">원천징수율·4대보험 공제는 고용 형태에 따라 다릅니다. 이 계산은 데모용 단순 계산(사업소득 3.3%)입니다.</p></div></div>';
  }
  A.payExport = function (el) {
    var rows = [['이름', '형태', '월급/시급', '실지급(데모)']];
    st().staff.filter(function (m) { return m.role !== '원장'; }).forEach(function (m) { rows.push([m.name, m.pay.type, m.pay.type === '월급' ? m.pay.base : m.pay.hourly, '']); });
    U.download('급여대장_' + el.dataset.month + '.csv', U.csv(rows));
  };

  /* =========================================================
   * 학원 설정
   * ========================================================= */
  P.settings = {
    title: '설정',
    render: function (p) {
      var tab = p.tab || 'info', a = st().academy;
      var html = '<div class="page-head"><div><h1>설정</h1><p>학원 정보, 알림 채널, 에티켓 시간, 학원 홍보 페이지, 요금제와 메뉴를 관리합니다.</p></div></div>' +
        UI.tabs([['info', '학원 정보'], ['notify', '알림·에티켓'], ['promo', '학원 홍보 페이지'], ['plan', '요금제·메뉴'], ['data', '데모 데이터']], tab, 'setTab');
      if (tab === 'info') {
        html += '<div class="card card-pad" style="max-width:760px"><div class="form-grid">' +
          fld('학원명', 'name', a.name) + fld('원장', 'owner', a.owner) + fld('대표 전화', 'phone', a.phone) + fld('운영 시간', 'hours', a.hours) + '</div>' + fld('주소', 'address', a.address) +
          '<div class="field"><label>학원 소개</label><textarea class="input" data-change="acadSet" data-key="intro">' + U.esc(a.intro) + '</textarea></div>' +
          '<div class="form-grid">' + fld('초대 암호 (학생·보호자 연결)', 'inviteCode', a.inviteCode) + fld('데스크 출석 Access Key', 'deskAccessKey', a.deskAccessKey) + '</div>' +
          '<h3 class="mt" style="margin-bottom:6px">초대장 자동 발송</h3>' +
          '<div class="setting-row"><div class="desc"><b>미가입자에게 초대장 자동 재발송</b><span>' + a.autoInvite.intervalDays + '일 간격, 최대 ' + a.autoInvite.maxCount + '회 · 야간(21시 이후)에는 다음날 오전 10시에 발송</span></div><label class="switch"><input type="checkbox" data-change="autoInvite"' + (a.autoInvite.enabled ? ' checked' : '') + '><span></span></label></div></div>';
      } else if (tab === 'notify') {
        var sw = C.notifySwitch, n = a.notify;
        html += '<div class="grid g2"><div class="card card-pad"><h3 style="margin-bottom:6px">알림 채널</h3>' +
          [['attendance', '출결'], ['assignment', '과제'], ['grade', '성적'], ['notice', '공지'], ['invoice', '청구서']].map(function (k) {
            return '<div style="margin:10px 0 4px;font-weight:700">' + k[1] + '</div>' + sw(k[0], 'app', '앱 푸시', '무료', n[k[0]].app) + sw(k[0], 'kakao', '카카오 알림톡', '앱 미설치 보호자도 수신 · 건당 비용', n[k[0]].kakao);
          }).join('') + '</div>' +
          '<div class="card card-pad"><h3 style="margin-bottom:6px">채팅 에티켓 시간</h3><div class="setting-row"><div class="desc"><b>에티켓 시간 사용</b><span>이 시간에는 채팅 알림이 울리지 않습니다.</span></div><label class="switch"><input type="checkbox" data-change="etiSet" data-f="enabled"' + (a.etiquette.enabled ? ' checked' : '') + '><span></span></label></div>' +
          '<div class="row"><input type="time" class="select-sm" value="' + a.etiquette.start + '" data-change="etiSet" data-f="start"> ~ <input type="time" class="select-sm" value="' + a.etiquette.end + '" data-change="etiSet" data-f="end"></div></div></div>';
      } else if (tab === 'promo') {
        html += '<div class="grid g-wide"><div class="card promo"><div class="promo-cover"><div class="small" style="opacity:.85">학원 홍보 페이지 미리보기</div><h2>' + U.esc(a.name) + '</h2><div>' + U.esc(a.subjects.join(' · ')) + '</div></div><div class="card-pad"><p>' + U.esc(a.intro) + '</p><div class="kv" style="grid-template-columns:90px 1fr;gap:8px"><span class="muted">주소</span><span>' + U.esc(a.address) + '</span><span class="muted">운영 시간</span><span>' + U.esc(a.hours) + '</span><span class="muted">전화</span><span>' + a.phone + '</span></div>' +
          '<div class="photos mt"><div class="photo">강의실</div><div class="photo">자습실</div><div class="photo">상담실</div></div>' +
          '<div class="row mt"><span class="spacer"></span><label class="check">학원 검색에 노출 <label class="switch" style="margin-left:6px"><input type="checkbox" data-change="promoShow"' + (a.showInSearch ? ' checked' : '') + '><span></span></label></label></div></div></div>' +
          '<div class="card"><div class="card-head"><h3>학부모 상담 문의</h3></div><div class="card-body"><ul class="list">' + st().inquiries.map(function (q) { return '<li style="align-items:flex-start"><div class="grow"><b>' + U.esc(q.name) + '</b> <span class="muted small">' + q.at + ' · ' + q.phone + '</span><div>' + U.esc(q.text) + '</div></div>' + (q.done ? U.badge('처리 완료') : '<button class="btn sm soft" data-act="inqDone" data-id="' + q.id + '">처리</button>') + '</li>'; }).join('') + '</ul></div></div></div>';
      } else if (tab === 'plan') {
        html += '<div class="grid g2"><div class="card card-pad"><h3>요금제 (데모 전환)</h3><p class="muted small">PLUS 표시가 붙은 기능은 랠리즈에서 유료 plus 요금제 기능입니다. basic으로 바꾸면 메뉴에 PLUS 표시가 나타납니다(기능은 데모로 계속 열람 가능).</p>' +
          ['basic', 'plus'].map(function (k) { return '<label class="setting-row" style="cursor:pointer"><input type="radio" name="plan" value="' + k + '" data-change="planSet"' + (a.plan === k ? ' checked' : '') + '><span class="desc"><b>' + (k === 'basic' ? 'basic (무료형)' : 'plus (유료형)') + '</b><span>' + (k === 'basic' ? '출결, 과제·성적, 공지·피드, 채팅, 앱 푸시' : 'basic + 경영 대시보드, 근태·급여, 청구서 자동화, 미납 문자, 알림톡, AI 비서') + '</span></span></label>'; }).join('') + '</div>' +
          '<div class="card card-pad"><h3>메뉴 표시</h3><div class="setting-row"><div class="desc"><b>수납(수강료) 메뉴 숨기기</b><span>수납 기능을 쓰지 않는 학원이면 켜 두세요. 대시보드와 수강생 목록의 수납 정보도 숨겨집니다.</span></div><label class="switch"><input type="checkbox" data-change="hideBilling"' + (a.hideBilling ? ' checked' : '') + '><span></span></label></div></div></div>';
      } else {
        html += '<div class="card card-pad" style="max-width:760px"><h3>데모 데이터</h3><p>모든 데이터는 이 브라우저의 저장소(localStorage)에만 저장됩니다. 서버로 전송되지 않습니다.</p><p class="muted small">기준일은 ' + U.fmtDate(st().today) + '로 고정되어 있습니다. 원생 ' + st().students.length + '명, 반 ' + st().classes.length + '개, 출결 ' + Object.keys(st().attendance).length + '일, 과제 ' + st().assignments.length + '건, 시험 ' + st().exams.length + '회, 청구서 ' + st().invoices.length + '건.</p><div class="row"><button class="btn danger" data-act="resetData">처음 상태로 초기화</button><button class="btn" data-act="exportJson">' + I.download + ' 전체 데이터 JSON 내보내기</button></div></div>';
      }
      return html;
      function fld(label, key, val) { return '<div class="field"><label>' + label + '</label><input class="input" value="' + U.esc(val) + '" data-change="acadSet" data-key="' + key + '"></div>'; }
    }
  };
  A.setTab = function (el) { C.Router.go('settings', { tab: el.dataset.tab }); };
  A.acadSet = function (el) { st().academy[el.dataset.key] = el.value; S.save(); C.buildNav(); UI.toast('저장했습니다.', 'ok'); };
  A.autoInvite = function (el) { st().academy.autoInvite.enabled = el.checked; S.save(); UI.toast('저장했습니다.', 'ok'); };
  A.etiSet = function (el) { var e = st().academy.etiquette; e[el.dataset.f] = el.dataset.f === 'enabled' ? el.checked : el.value; S.save(); UI.toast('에티켓 시간을 저장했습니다.', 'ok'); };
  A.promoShow = function (el) { st().academy.showInSearch = el.checked; S.save(); UI.toast('저장했습니다.', 'ok'); };
  A.inqDone = function (el) { U.byId(st().inquiries, el.dataset.id).done = true; C.refresh(); };
  A.planSet = function (el) { st().academy.plan = el.value; S.save(); C.buildNav(); C.Router.render(); UI.toast(el.value + ' 요금제로 전환했습니다.', 'ok'); };
  A.hideBilling = function (el) { st().academy.hideBilling = el.checked; S.save(); C.buildNav(); C.Router.render(); };
  A.resetData = function () { UI.confirm('변경한 내용을 모두 지우고 처음 예시 데이터로 되돌립니다.', function () { S.reset(); C.buildNav(); C.Router.go('dashboard'); UI.toast('초기화했습니다.', 'ok'); }, '초기화'); };
  A.exportJson = function () { U.download('eie-yeongjong-demo-data.json', JSON.stringify(st(), null, 2), 'application/json'); };

  /* =========================================================
   * 학부모 앱 미리보기
   * ========================================================= */
  P.parent = {
    title: '학부모 앱 미리보기',
    render: function (p) {
      var s = st(), x = U.stu(p.sid) || U.active()[0], tab = p.ptab || 'home';
      var Cc = C.Calc;
      var body = '';
      if (tab === 'home') {
        var r = Cc.studentRate(x.id, 20), ex = Cc.latestExam();
        var todayAtt = s.attendance[s.today] && s.attendance[s.today][x.id];
        var hw = s.assignments.filter(function (a) { return a.submissions[x.id] && a.due >= s.today; });
        body = '<div class="p-card" style="background:linear-gradient(135deg,#a31f34,#c0483f);color:#fff"><div class="small" style="opacity:.85">오늘 출결</div><div style="font-size:22px;font-weight:800">' + (todayAtt ? todayAtt.status + ' · ' + (todayAtt.time || '') : '아직 등원 전') + '</div><div class="small" style="opacity:.85;margin-top:6px">최근 20수업일 출석률 ' + r.rate + '%</div></div>' +
          '<div class="p-card"><h4>해야 할 과제 ' + hw.length + '</h4>' + hw.map(function (a) { var sub = a.submissions[x.id]; return '<div class="row" style="padding:6px 0;border-bottom:1px solid var(--line-2)"><span class="grow small" style="flex:1">' + U.esc(a.title) + '<br><span class="muted">' + U.md(a.due) + ' 마감</span></span>' + U.badge(sub.status) + '</div>'; }).join('') + '</div>' +
          (ex.scores[x.id] ? '<div class="p-card"><h4>최근 성적 · ' + U.esc(ex.name) + '</h4><div class="row">' + ex.subjects.map(function (k) { return '<div style="flex:1;text-align:center"><div class="muted small">' + k + '</div><b style="font-size:18px">' + ex.scores[x.id][k] + '</b></div>'; }).join('') + '</div><div class="muted small center mt-s">내 평균 ' + Cc.examAvg(ex, x.id) + ' · 반 평균 ' + Cc.examOverall(ex, x.classIds[0]) + '</div></div>' : '') +
          '<div class="p-card"><h4>최근 공지</h4>' + s.notices.filter(function (n) { return !n.reservedAt && (n.target.indexOf('all') >= 0 || n.target.some(function (t) { return x.classIds.indexOf(t) >= 0; })); }).slice(0, 3).map(function (n) { return '<div class="small" style="padding:5px 0">• ' + U.esc(n.title) + '</div>'; }).join('') + '</div>';
      } else if (tab === 'att') {
        body = '<div class="p-card"><h4>' + (+s.today.slice(5, 7)) + '월 출결</h4>' + C.calendar(x.id, s.today.slice(0, 7)) + '</div>';
      } else if (tab === 'grade') {
        var exams = s.exams.filter(function (e) { return !e.adminOnly && e.scores[x.id]; }).sort(function (a, b) { return a.date < b.date ? 1 : -1; });
        body = exams.map(function (e) { return '<div class="p-card"><h4>' + U.esc(e.name) + '</h4><table class="tbl" style="font-size:12.5px"><tr><th>과목</th><th class="num">내 점수</th><th class="num">반 평균</th></tr>' + e.subjects.map(function (k) { var list = Object.keys(e.scores).filter(function (id) { var y = U.stu(id); return y && y.classIds.indexOf(x.classIds[0]) >= 0; }); return '<tr><td>' + k + '</td><td class="num"><b>' + e.scores[x.id][k] + '</b></td><td class="num muted">' + U.round1(U.avg(list.map(function (id) { return +e.scores[id][k] || 0; }))) + '</td></tr>'; }).join('') + '</table></div>'; }).join('') + '<p class="muted small center">보호자는 자녀 점수와 반 평균만 볼 수 있습니다.</p>';
      } else if (tab === 'hw') {
        body = s.assignments.filter(function (a) { return a.submissions[x.id]; }).sort(function (a, b) { return a.due < b.due ? 1 : -1; }).slice(0, 8).map(function (a) {
          var sub = a.submissions[x.id];
          return '<div class="p-card"><div class="row"><b style="flex:1;font-size:13.5px">' + U.esc(a.title) + '</b>' + U.badge(sub.status) + '</div><div class="muted small">' + U.md(a.due) + ' 마감 · ' + U.esc(a.body) + '</div>' + (sub.feedback ? '<div class="comment">💬 ' + U.esc(sub.feedback) + (sub.score != null ? ' (' + sub.score + '점)' : '') + '</div>' : '') +
            (sub.status === '미제출' ? '<button class="btn sm primary mt-s" data-act="parentSubmit" data-id="' + a.id + '" data-sid="' + x.id + '">사진 올려 제출하기</button>' : '') + '</div>';
        }).join('');
      } else {
        var feeds = s.feeds.filter(function (f) { return x.classIds.indexOf(f.classId) >= 0 && (f.mode === '단체' || f.targets.indexOf(x.id) >= 0); });
        body = feeds.map(function (f) { return '<div class="p-card"><div class="small muted">' + U.esc(f.author) + ' · ' + f.date + '</div><b>' + U.esc(f.title) + '</b><p class="small" style="margin:6px 0">' + U.esc(f.body) + '</p>' + (f.photos ? '<div class="photos">' + Array.apply(null, Array(Math.min(3, f.photos))).map(function () { return '<div class="photo" style="width:70px;height:54px">사진</div>'; }).join('') + '</div>' : '') + '</div>'; }).join('') || '<div class="p-card muted">피드가 없습니다.</div>';
      }
      var tabs = [['home', '홈', I.home], ['att', '출결', I.check], ['hw', '과제', I.doc], ['grade', '성적', I.chart], ['feed', '소식', I.megaphone]];
      return '<div class="page-head"><div><h1>학부모 앱 미리보기</h1><p>보호자가 앱(또는 알림톡 링크)에서 보는 화면입니다. 여기서 제출한 과제는 관리자 화면에 바로 반영됩니다.</p></div><div class="actions"><span class="muted">자녀</span><select class="select-sm" data-change="setParam" data-key="sid">' + U.active().slice(0, 30).map(function (y) { return '<option value="' + y.id + '"' + (y.id === x.id ? ' selected' : '') + '>' + U.esc(y.name) + '</option>'; }).join('') + '</select></div></div>' +
        '<div class="phone-wrap"><div class="phone"><div class="phone-screen"><div class="phone-status"><span>9:41</span><span>●●● 5G</span></div>' +
        '<div class="phone-top"><div class="row" style="gap:8px"><span class="brand-mark" style="color:#fff;width:24px;height:24px;font-size:13px">E</span><b>EiE 영종국제캠퍼스</b><span class="spacer"></span>' + I.bell + '</div><div class="row mt-s">' + U.avatar(x.name, 38) + '<div><b>' + U.esc(x.name) + ' 학생</b><div class="muted small">' + U.esc(U.cls(x.classIds[0]).name) + ' · ' + U.esc(s.academy.name) + '</div></div></div></div>' +
        '<div class="phone-body">' + body + '</div><div class="phone-tabs">' + tabs.map(function (t) { return '<button class="' + (t[0] === tab ? 'active' : '') + '" data-act="setParam" data-key="ptab" data-value="' + t[0] + '">' + t[2] + t[1] + '</button>'; }).join('') + '</div></div></div>' +
        '<div class="card card-pad" style="flex:1;min-width:280px"><h3>알림톡으로 받는 메시지 예시</h3><p class="muted small">앱을 설치하지 않은 보호자는 카카오톡으로 받고, 버튼을 누르면 이 화면의 웹 버전이 열립니다.</p>' +
        UI.kakaoPreview('과제 안내', U.fill(U.byId(s.templates, 'tp1').body, { 학원명: s.academy.name, 학생명: x.name, 과제명: '12월 2주차 수학 과제', 마감일: U.fmtDate(s.today) }), '과제 확인하고 제출하기') +
        '<div style="height:12px"></div>' + UI.kakaoPreview('성적 안내', U.fill(U.byId(s.templates, 'tp3').body, { 학원명: s.academy.name, 학생명: x.name, 시험명: '12월 기말 대비 모의평가' }), '성적표 보기') + '</div></div>';
    }
  };
  A.parentSubmit = function (el) {
    var a = U.byId(st().assignments, el.dataset.id);
    a.submissions[el.dataset.sid] = { status: '제출', at: U.nowStamp(), by: '보호자', file: '과제_사진.jpg', note: '' };
    C.refresh(); UI.toast('과제를 제출했습니다. 관리자 [학습 관리]에 바로 보입니다.', 'ok');
  };
})();
