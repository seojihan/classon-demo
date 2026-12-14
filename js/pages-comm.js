/* =========================================================
 * 공지·피드(AI 비서) · 채팅 · 메시지 발송(알림톡/문자)
 * ========================================================= */
(function () {
  'use strict';
  var C = window.ClassOn, S = C.Store, U = C.U, UI = C.UI, I = C.I, P = C.Pages, A = C.Actions;
  function st() { return S.state; }

  function targetLabel(t) {
    if (!t || t.indexOf('all') >= 0) return '전체';
    return t.map(function (id) { var c = U.cls(id); return c ? c.name : id; }).join(', ');
  }

  /* ---------- AI 비서 (데모: 규칙 기반 문장 생성) ---------- */
  var AI = {
    notice: function (keywords, tone) {
      var k = keywords.split(/[,\n]+/).map(function (w) { return w.trim(); }).filter(Boolean);
      var topic = k[0] || '학원 소식';
      var greet = tone === '간결' ? '' : '안녕하세요, ' + st().academy.name + '입니다.\n';
      var lines = k.slice(1).map(function (w) { return '- ' + w; }).join('\n');
      var body = greet + topic + ' 관련하여 안내드립니다.\n\n' + (lines ? lines + '\n\n' : '') +
        (tone === '친근' ? '궁금하신 점은 언제든 편하게 문의해 주세요 :)\n늘 함께해 주셔서 감사합니다!' : '자세한 사항은 학원으로 문의해 주시기 바랍니다.\n감사합니다.');
      return { title: topic + ' 안내', body: body };
    },
    reply: function (comment) {
      if (/신청|등록/.test(comment)) return '신청 접수되었습니다. 확정 안내는 앱 알림으로 다시 드리겠습니다. 감사합니다!';
      if (/언제|시간|요일/.test(comment)) return '문의 감사합니다. 일정은 공지 본문을 참고해 주시고, 변동 시 바로 안내드리겠습니다.';
      if (/감사|고맙/.test(comment)) return '저희가 더 감사합니다! 앞으로도 꼼꼼히 챙기겠습니다 :)';
      return '확인했습니다. 담당 선생님이 확인 후 자세히 안내드리겠습니다.';
    }
  };

  /* =========================================================
   * 공지 및 피드
   * ========================================================= */
  P.notices = {
    title: '공지 및 피드',
    render: function (p) {
      var tab = p.tab || 'notice';
      var html = '<div class="page-head"><div><h1>공지 및 피드</h1><p>학원 공지는 전체·반 대상, 피드는 반 전체(단체) 또는 학생 한 명(개별)에게 올립니다.</p></div><div class="actions">' +
        (tab === 'notice' ? '<button class="btn primary" data-act="noticeNew">' + I.plus + ' 공지 작성</button>' : '<button class="btn primary" data-act="feedNew">' + I.plus + ' 피드 작성</button>') + '</div></div>' +
        UI.tabs([['notice', '학원 공지'], ['feed', '반별 피드']], tab, 'noticeTab');
      return html + (tab === 'notice' ? noticeList() : feedList(p.cls || 'all'));
    },
    mount: function (el, p) {
      if (p.open) setTimeout(function () { openNotice(p.open); }, 0);
      if (p.write) setTimeout(function () { feedForm(p.sid); }, 0);
    }
  };
  A.noticeTab = function (el) { C.Router.go('notices', { tab: el.dataset.tab }); };

  function noticeList() {
    var list = st().notices.slice().sort(function (a, b) { return (b.pinned - a.pinned) || (a.date < b.date ? 1 : -1); });
    var active = U.active().length;
    return '<div class="card"><div class="card-body"><ul class="list">' + list.map(function (n) {
      return '<li style="cursor:pointer" data-act="noticeOpen" data-id="' + n.id + '">' + U.badge(targetLabel(n.target), n.target.indexOf('all') >= 0 ? 'indigo' : 'red') +
        '<div class="grow"><div class="title">' + (n.pinned ? '📌 ' : '') + U.esc(n.title) + '</div><div class="muted small">' + U.esc(n.author) + ' · ' + (n.reservedAt ? '예약 ' + n.reservedAt : U.fmtDate(n.date)) + (n.endAt ? ' · ' + n.endAt + ' 종료' : '') + ' · 댓글 ' + n.comments.length + '</div></div>' +
        (n.reservedAt ? U.badge('예약') : '<span class="small muted">읽음 ' + n.reads + '/' + active + '</span>') + '<span class="muted">›</span></li>';
    }).join('') + '</ul></div></div>';
  }
  A.noticeOpen = function (el) { openNotice(el.dataset.id); };
  function openNotice(id) {
    var n = U.byId(st().notices, id); if (!n) return;
    var active = U.active().length;
    UI.modal({ title: U.esc(n.title), size: 'lg', focus: false,
      body: '<div class="row" style="margin-bottom:10px">' + U.badge(targetLabel(n.target), 'indigo') + '<span class="muted small">' + U.esc(n.author) + ' · ' + (n.reservedAt ? '예약 ' + n.reservedAt : n.date) + '</span><span class="spacer"></span>' + (n.reservedAt ? '' : '<span class="small">읽음 <b>' + n.reads + '</b> / ' + active + '명 ' + C.Chart.hbar(n.reads, active).replace('class="hbar"', 'class="hbar" style="width:120px;display:inline-block;vertical-align:middle"') + '</span>') + '</div>' +
        '<div style="white-space:pre-wrap;line-height:1.7;background:#fefbfb;border-radius:12px;padding:16px">' + U.esc(n.body) + '</div>' +
        '<h4 class="mt">댓글 ' + n.comments.length + '</h4>' + n.comments.map(function (c, i) {
          return '<div class="comment"><b>' + U.esc(c.who) + '</b> <span class="muted small">' + c.at + '</span><div>' + U.esc(c.text) + '</div>' +
            (c.reply ? '<div class="reply">↳ 학원: ' + U.esc(c.reply) + '</div>' : '<div class="row mt-s"><input class="input" style="padding:6px 10px" id="rp_' + i + '" placeholder="답글"><button class="btn sm" data-act="aiReply" data-id="' + n.id + '" data-i="' + i + '">' + I.sparkle + ' AI 답글 제안</button><button class="btn sm primary" data-act="noticeReply" data-id="' + n.id + '" data-i="' + i + '">등록</button></div>') + '</div>';
        }).join(''),
      foot: '<button class="btn danger" data-act="noticeDel" data-id="' + n.id + '" style="margin-right:auto">삭제</button><button class="btn" data-act="noticePin" data-id="' + n.id + '">' + (n.pinned ? '고정 해제' : '상단 고정') + '</button><button class="btn" data-act="closeModal">닫기</button>' });
  }
  A.aiReply = function (el) {
    var n = U.byId(st().notices, el.dataset.id), c = n.comments[+el.dataset.i];
    document.getElementById('rp_' + el.dataset.i).value = AI.reply(c.text);
  };
  A.noticeReply = function (el) {
    var n = U.byId(st().notices, el.dataset.id), v = document.getElementById('rp_' + el.dataset.i).value.trim();
    if (!v) return; n.comments[+el.dataset.i].reply = v; S.save(); openNotice(n.id); UI.toast('답글을 등록했습니다.', 'ok');
  };
  A.noticePin = function (el) { var n = U.byId(st().notices, el.dataset.id); n.pinned = !n.pinned; C.refresh(); openNotice(n.id); };
  A.noticeDel = function (el) { UI.confirm('공지를 삭제할까요?', function () { st().notices = st().notices.filter(function (n) { return n.id !== el.dataset.id; }); C.refresh(); }, '삭제'); };

  A.noticeNew = function () {
    var s = st();
    UI.modal({ title: '학원 공지 작성', size: 'lg',
      body: '<div class="card card-pad" style="background:#fdf8f9;border-color:#f9e9eb;margin-bottom:16px"><div class="row"><b>' + I.sparkle + ' AI 비서로 초안 쓰기</b> ' + UI.plusTag() + '</div><div class="row mt-s" style="flex-wrap:nowrap"><input class="input" id="aiKw" placeholder="키워드: 겨울방학 특강, 12/29 시작, 중1 수학, 신청 12/24까지"><select class="select-sm" id="aiTone"><option>정중</option><option>친근</option><option>간결</option></select><button class="btn primary" id="aiGo">초안 만들기</button></div><p class="muted small" style="margin:6px 0 0">데모에서는 미리 정한 문장 틀로 만듭니다. 실제로는 AI API를 연결합니다.</p></div>' +
        '<div class="field"><label>템플릿</label><select class="input" id="tpl"><option value="">직접 작성</option><option value="휴강">휴강 안내</option><option value="시험">시험 범위 안내</option><option value="특강">특강 모집</option><option value="수강료">수강료 납부 안내</option></select></div>' +
        '<div class="field"><label>대상</label><div><label class="check"><input type="checkbox" name="target" data-multi="1" value="all" checked>학원 전체</label>' + s.classes.map(function (c) { return '<label class="check"><input type="checkbox" name="target" data-multi="1" value="' + c.id + '">' + U.esc(c.name) + '</label>'; }).join('') + '</div></div>' +
        '<div class="field"><label>제목</label><input class="input" name="title" id="ntTitle"></div><div class="field"><label>내용</label><textarea class="input" name="body" id="ntBody" style="min-height:160px"></textarea></div>' +
        '<div class="form-grid"><div class="field"><label>게시 예약 (비우면 즉시)</label><input class="input" type="datetime-local" name="reservedAt"></div><div class="field"><label>게시 종료일 (이벤트성 공지)</label><input class="input" type="date" name="endAt"></div></div>' +
        '<div class="field"><label>알림</label><div><label class="check"><input type="checkbox" name="push" checked>앱 푸시</label><label class="check"><input type="checkbox" name="kakao">카카오 알림톡</label><label class="check"><input type="checkbox" name="pinned">상단 고정</label></div></div>',
      foot: '<button class="btn" data-act="closeModal">취소</button><button class="btn primary" id="ok">게시</button>',
      onMount: function (w) {
        var tpls = { '휴강': ['휴강 안내', '○월 ○일(○)은 휴강입니다.\n보강은 ○월 ○일(○) ○시에 진행합니다.'], '시험': ['시험 범위 안내', '시험일: \n범위: \n준비물: '], '특강': ['특강 모집 안내', '기간: \n대상: \n시간: \n신청 마감: '], '수강료': ['수강료 납부 안내', '○월 수강료 청구서가 발송되었습니다.\n납부 기한: ○월 ○일'] };
        w.querySelector('#tpl').onchange = function (e) { var t = tpls[e.target.value]; if (t) { w.querySelector('#ntTitle').value = t[0]; w.querySelector('#ntBody').value = t[1]; } };
        w.querySelector('#aiGo').onclick = function () {
          var kw = w.querySelector('#aiKw').value.trim(); if (!kw) { UI.toast('키워드를 입력하세요.'); return; }
          var r = AI.notice(kw, w.querySelector('#aiTone').value); w.querySelector('#ntTitle').value = r.title; w.querySelector('#ntBody').value = r.body;
        };
        w.querySelector('#ok').onclick = function () {
          var d = UI.form(w);
          if (!d.title || !d.body) { UI.toast('제목과 내용을 입력하세요.'); return; }
          var target = d.target.indexOf('all') >= 0 || !d.target.length ? ['all'] : d.target;
          var n = { id: U.uid('n'), title: d.title, body: d.body, target: target, date: d.reservedAt ? d.reservedAt.slice(0, 10) : s.today, reservedAt: d.reservedAt ? d.reservedAt.replace('T', ' ') : '', endAt: d.endAt, pinned: d.pinned, reads: 0, comments: [], author: U.staff(s.me.staffId).name };
          s.notices.unshift(n);
          var count = target[0] === 'all' ? U.active().length : U.active().filter(function (x) { return x.classIds.some(function (c) { return target.indexOf(c) >= 0; }); }).length;
          if (d.push) C.logMessage({ channel: '앱 푸시', type: '공지', title: d.title, to: targetLabel(target) + ' ' + count + '명', count: count, status: n.reservedAt ? '예약' : '발송 완료', at: n.reservedAt || U.nowStamp() });
          if (d.kakao) C.logMessage({ channel: '알림톡', type: '공지', title: d.title, to: '보호자 ' + count + '명', count: count, status: n.reservedAt ? '예약' : '발송 완료', at: n.reservedAt || U.nowStamp() });
          UI.close(); C.refresh(); UI.toast(n.reservedAt ? '공지를 예약했습니다.' : '공지를 게시했습니다.', 'ok');
        };
      } });
  };

  function feedList(cid) {
    var list = st().feeds.filter(function (f) { return cid === 'all' || f.classId === cid; }).sort(function (a, b) { return a.date < b.date ? 1 : -1; });
    return '<div class="row" style="margin-bottom:12px"><select class="select-sm" data-change="setParam" data-key="cls">' + U.classOptions(cid, true) + '</select><span class="muted small">개별 피드는 해당 학생과 보호자만 봅니다.</span></div>' +
      '<div class="card">' + (list.map(function (f) {
        var c = U.cls(f.classId);
        return '<div class="feed"><div class="row">' + U.avatar(f.author, 36) + '<div><b>' + U.esc(f.author) + '</b> <span class="muted small">' + U.esc(c.name) + ' · ' + f.date + '</span></div><span class="spacer"></span>' + U.badge(f.mode === '단체' ? '단체' : '개별: ' + f.targets.map(function (t) { var x = U.stu(t); return x ? x.name : ''; }).join(', '), f.mode === '단체' ? 'indigo' : 'orange') + '</div>' +
          '<h4 style="margin-top:10px">' + U.esc(f.title) + '</h4><p style="margin:6px 0">' + U.esc(f.body) + '</p>' +
          (f.photos ? '<div class="photos">' + Array.apply(null, Array(f.photos)).map(function (_, i) { return '<div class="photo">사진 ' + (i + 1) + '</div>'; }).join('') + '</div>' : '') +
          '<div class="row small muted">❤️ ' + f.likes + ' · 댓글 ' + f.comments.length + '</div>' +
          f.comments.map(function (cm, i) { return '<div class="comment"><b>' + U.esc(cm.who) + '</b> ' + U.esc(cm.text) + ' <span class="muted small">' + cm.at + '</span>' + (cm.reply ? '<div class="reply">↳ ' + U.esc(cm.reply) + '</div>' : '<button class="link small" style="margin-left:8px" data-act="feedAiReply" data-id="' + f.id + '" data-i="' + i + '">' + 'AI 답글 달기</button>') + '</div>'; }).join('') + '</div>';
      }).join('') || UI.empty('피드가 없습니다.')) + '</div>';
  }
  A.feedAiReply = function (el) {
    var f = U.byId(st().feeds, el.dataset.id), c = f.comments[+el.dataset.i];
    c.reply = AI.reply(c.text); C.refresh(); UI.toast('AI가 제안한 답글을 등록했습니다.', 'ok');
  };
  A.feedNew = function () { feedForm(); };
  function feedForm(sid) {
    var s = st(), x = sid ? U.stu(sid) : null;
    UI.modal({ title: '피드 작성', size: 'lg',
      body: '<div class="field"><label>발송 대상</label><div><label class="check"><input type="radio" name="mode" value="단체"' + (x ? '' : ' checked') + '>단체 (반 전체가 같은 글)</label><label class="check"><input type="radio" name="mode" value="개별"' + (x ? ' checked' : '') + '>개별 (학생별로 다른 글)</label></div></div>' +
        '<div class="form-grid"><div class="field"><label>클래스</label><select class="input" name="classId" id="fdCls">' + U.classOptions(x ? x.classIds[0] : s.classes[0].id) + '</select></div><div class="field" id="fdStuWrap"><label>학생</label><select class="input" name="sid" id="fdStu"></select></div></div>' +
        '<div class="field"><label>제목</label><input class="input" name="title" placeholder="예: 오늘 수업 진도"></div><div class="field"><label>내용</label><textarea class="input" name="body"></textarea></div>' +
        '<div class="field"><label>사진·영상·파일</label><input class="input" type="file" name="files" multiple accept="image/*,video/*,.pdf,.hwp,.doc,.docx,.ppt,.pptx,.xls,.xlsx"></div>' +
        '<div class="field"><label>게시</label><select class="input" name="when"><option value="now">바로 발송</option><option value="draft">임시 저장</option><option value="reserve">예약 게시</option></select></div>',
      foot: '<button class="btn" data-act="closeModal">취소</button><button class="btn primary" id="ok">발송</button>',
      onMount: function (w) {
        function sync() {
          var mode = UI.form(w).mode, cid = w.querySelector('#fdCls').value;
          w.querySelector('#fdStuWrap').style.visibility = mode === '개별' ? 'visible' : 'hidden';
          w.querySelector('#fdStu').innerHTML = U.inClass(cid).map(function (y) { return '<option value="' + y.id + '"' + (sid === y.id ? ' selected' : '') + '>' + U.esc(U.displayName(y)) + '</option>'; }).join('');
        }
        w.addEventListener('change', function (e) { if (e.target.name === 'mode' || e.target.id === 'fdCls') sync(); }); sync();
        w.querySelector('#ok').onclick = function () {
          var d = UI.form(w);
          if (!d.title && !d.body) { UI.toast('내용을 입력하세요.'); return; }
          var files = w.querySelector('input[type=file]').files;
          var photos = Array.prototype.filter.call(files, function (f) { return /^image|^video/.test(f.type); }).length;
          Array.prototype.forEach.call(files, function (f) { if (!/^image|^video/.test(f.type)) s.materials.unshift({ id: U.uid('m'), name: f.name, classId: d.classId, size: Math.max(1, Math.round(f.size / 1024)) + 'KB', date: s.today, by: U.staff(s.me.staffId).name, from: '피드 첨부' }); });
          s.feeds.unshift({ id: U.uid('f'), classId: d.classId, mode: d.mode, targets: d.mode === '개별' ? [d.sid] : [], title: d.title, body: d.body, photos: photos, date: U.nowStamp(), author: U.staff(s.me.staffId).name, likes: 0, comments: [] });
          if (d.when === 'now') C.logMessage({ channel: '앱 푸시', type: '피드', title: d.title || '새 피드', to: d.mode === '개별' ? U.stu(d.sid).name + ' 학생·보호자' : U.cls(d.classId).name, count: d.mode === '개별' ? 2 : U.inClass(d.classId).length });
          UI.close(); C.Router.go('notices', { tab: 'feed' }); S.save(); UI.toast(d.when === 'now' ? '피드를 발송했습니다.' : d.when === 'draft' ? '임시 저장했습니다.' : '예약했습니다.', 'ok');
        };
      } });
  }

  /* =========================================================
   * 채팅
   * ========================================================= */
  P.chat = {
    title: '채팅',
    render: function (p) {
      var s = st(), room = U.byId(s.chats, p.room) || s.chats[0];
      room.unread = 0; S.save();
      var et = s.academy.etiquette;
      return '<div class="page-head"><div><h1>채팅</h1><p>개인 번호 노출 없이 학생·보호자·강사와 대화합니다. 사진은 1장씩, 파일은 25MB까지 보낼 수 있습니다.</p></div><div class="actions"><span class="small muted">에티켓 시간 ' + (et.enabled ? et.start + ' ~ ' + et.end + ' (알림 꺼짐)' : '사용 안 함') + '</span><button class="btn" data-act="go" data-page="settings" data-p_tab="notify">설정</button><button class="btn primary" data-act="chatNew">' + I.plus + ' 채팅방 만들기</button></div></div>' +
        '<div class="card chat"><div class="chat-list">' + s.chats.map(function (r) {
          var last = r.messages[r.messages.length - 1] || {};
          return '<div class="chat-item' + (r.id === room.id ? ' active' : '') + '" data-act="setParam" data-key="room" data-value="' + r.id + '">' + U.avatar(r.name, 40) + '<div class="grow"><div class="row" style="gap:6px"><b>' + U.esc(r.name) + '</b><span class="muted small">' + r.members + '</span></div><div class="last">' + U.esc(last.text || '') + '</div></div><div class="right"><div class="muted small">' + (last.at || '') + '</div>' + (r.unread ? '<span class="unread">' + r.unread + '</span>' : '') + '</div></div>';
        }).join('') + '</div>' +
        '<div class="chat-room"><div class="chat-room-head"><b>' + U.esc(room.name) + '</b>' + U.badge(room.kind, 'gray') + '<span class="muted small">' + room.members + '명</span></div>' +
        '<div class="msgs" id="msgs">' + room.messages.map(function (m) {
          return '<div class="msg' + (m.mine ? ' mine' : '') + '">' + (m.mine ? '' : U.avatar(m.from, 30)) + '<div>' + (m.mine ? '' : '<div class="who">' + U.esc(m.from) + '</div>') + '<div class="bubble">' + (m.file ? '📎 ' : '') + U.esc(m.text) + '</div></div><span class="t">' + m.at + '</span></div>';
        }).join('') + '</div>' +
        '<form class="chat-input" data-room="' + room.id + '" id="chatForm"><label class="icon-btn" title="파일 (25MB까지)">📎<input type="file" class="hide" id="chatFile"></label><input class="input" id="chatText" placeholder="메시지를 입력하세요" autocomplete="off"><button class="btn primary" type="submit">' + I.send + '</button></form></div></div>';
    },
    mount: function (el) {
      var box = el.querySelector('#msgs'); if (box) box.scrollTop = box.scrollHeight;
      var form = el.querySelector('#chatForm'), room = U.byId(st().chats, form.dataset.room);
      function now() { var d = new Date(), h = d.getHours(); return (h < 12 ? '오전 ' : '오후 ') + ((h % 12) || 12) + ':' + (d.getMinutes() < 10 ? '0' : '') + d.getMinutes(); }
      form.onsubmit = function (e) {
        e.preventDefault();
        var t = el.querySelector('#chatText').value.trim(); if (!t) return;
        room.messages.push({ from: U.staff(st().me.staffId).name, mine: true, text: t, at: now() });
        C.refresh();
        setTimeout(function () {
          if (C.Router.current.page !== 'chat') return;
          room.messages.push({ from: room.kind === '1:1' ? room.name : '김지우', mine: false, text: '네, 확인했습니다!', at: now() }); C.refresh();
        }, 1500);
      };
      el.querySelector('#chatFile').onchange = function (e) {
        var f = e.target.files[0]; if (!f) return;
        if (f.size > 25 * 1048576) { UI.toast('25MB 이하 파일만 보낼 수 있습니다.'); return; }
        room.messages.push({ from: U.staff(st().me.staffId).name, mine: true, text: f.name, file: true, at: now() }); C.refresh();
      };
    }
  };
  A.chatNew = function () {
    var s = st();
    UI.modal({ title: '채팅방 만들기', body: '<div class="field"><label>종류</label><select class="input" name="kind" id="ck"><option>반 채팅</option><option>1:1</option><option>직원</option></select></div><div class="field"><label>클래스</label><select class="input" name="classId" id="cc">' + U.classOptions(s.classes[0].id) + '</select></div><div class="field" id="cpw"><label>대화 상대 (보호자)</label><select class="input" name="sid" id="cp"></select></div><p class="hint">한 번에 최대 100명까지 초대할 수 있습니다. 보호자는 담당 강사와 자기 자녀만, 학생은 같은 반 학생만 초대할 수 있습니다.</p>',
      foot: '<button class="btn" data-act="closeModal">취소</button><button class="btn primary" id="ok">만들기</button>',
      onMount: function (w) {
        function sync() { w.querySelector('#cpw').style.display = w.querySelector('#ck').value === '1:1' ? '' : 'none'; w.querySelector('#cp').innerHTML = U.inClass(w.querySelector('#cc').value).map(function (x) { return '<option value="' + x.id + '">' + U.esc(x.parentName) + '</option>'; }).join(''); }
        w.addEventListener('change', sync); sync();
        w.querySelector('#ok').onclick = function () {
          var d = UI.form(w), c = U.cls(d.classId), room;
          if (d.kind === '1:1') room = { id: U.uid('ch'), name: U.stu(d.sid).parentName, kind: '1:1', classId: d.classId, members: 2, unread: 0, messages: [] };
          else if (d.kind === '직원') room = { id: U.uid('ch'), name: '직원 대화방', kind: '직원', classId: '', members: s.staff.length, unread: 0, messages: [] };
          else room = { id: U.uid('ch'), name: c.name + ' 대화방', kind: '반 채팅', classId: d.classId, members: Math.min(100, U.inClass(d.classId).length + 1), unread: 0, messages: [] };
          s.chats.unshift(room); UI.close(); C.Router.go('chat', { room: room.id }); S.save();
        };
      } });
  };

  /* =========================================================
   * 메시지 발송 (알림톡 · 문자 · 템플릿 · 발송 내역)
   * ========================================================= */
  P.messages = {
    title: '메시지 발송',
    render: function (p) {
      var tab = p.tab || 'compose';
      return '<div class="page-head"><div><h1>메시지 발송 ' + UI.plusTag() + '</h1><p>학생·보호자 정보로 카카오 알림톡과 문자를 한 번에 보냅니다. 자동 발송(과제·출결·성적·청구서) 기록도 여기에 모입니다.</p></div></div>' +
        UI.tabs([['compose', '보내기'], ['log', '발송 내역'], ['templates', '알림톡 템플릿']], tab, 'msgTab') +
        (tab === 'compose' ? compose() : tab === 'log' ? log() : templates());
    },
    mount: function (el, p) { if ((p.tab || 'compose') === 'compose') mountCompose(el); }
  };
  A.msgTab = function (el) { C.Router.go('messages', { tab: el.dataset.tab }); };

  function compose() {
    var s = st();
    return '<div class="grid g-wide"><div class="card card-pad">' +
      '<div class="field"><label>채널</label><div><label class="check"><input type="radio" name="channel" value="알림톡" checked>카카오 알림톡</label><label class="check"><input type="radio" name="channel" value="문자">문자 (SMS/LMS)</label></div></div>' +
      '<div class="field"><label>받는 사람</label><select class="input" name="to" id="mTo"><option value="all">재원생 전체 보호자</option>' + s.classes.map(function (c) { return '<option value="' + c.id + '">' + U.esc(c.name) + ' 보호자</option>'; }).join('') + '<option value="unpaid">이번 달 미납 보호자</option><option value="nojoin">앱 미가입 보호자</option><option value="hw">미제출 과제가 있는 학생 보호자</option></select></div>' +
      '<div class="field" id="mTplWrap"><label>알림톡 템플릿 (승인된 템플릿만 발송 가능)</label><select class="input" name="tpl" id="mTpl">' + s.templates.filter(function (t) { return t.channel === '알림톡'; }).map(function (t) { return '<option value="' + t.id + '"' + (t.status !== '승인' ? ' disabled' : '') + '>' + U.esc(t.name) + (t.status !== '승인' ? ' (' + t.status + ')' : '') + '</option>'; }).join('') + '</select></div>' +
      '<div class="field"><label>내용</label><textarea class="input" name="body" id="mBody" style="min-height:150px"></textarea></div><p class="hint">#{학생명}, #{학원명} 같은 변수는 받는 사람마다 바뀝니다.</p>' +
      '<div class="field"><label>발송 시점</label><select class="input" name="when"><option value="now">즉시</option><option value="reserve">예약</option></select></div>' +
      '<div class="row"><span class="muted small" id="mCount"></span><span class="spacer"></span><button class="btn primary" id="mSend">' + I.send + ' 발송</button></div></div>' +
      '<div class="card card-pad"><div class="label" style="margin-bottom:10px">미리보기 (첫 번째 받는 사람 기준)</div><div id="mPrev"></div>' +
      '<p class="muted small mt">비용은 예시 단가로 계산합니다: 알림톡 약 8원, 문자 SMS 약 20원 / LMS 약 50원 (발송 대행사·계약에 따라 다름). 데모에서는 실제로 발송하지 않습니다.</p></div></div>';
  }
  function recipients(to) {
    var s = st(), month = s.today.slice(0, 7);
    if (to === 'all') return U.active();
    if (to === 'unpaid') return s.invoices.filter(function (i) { return i.month === month && i.status === '미납'; }).map(function (i) { return U.stu(i.studentId); });
    if (to === 'nojoin') return U.active().filter(function (x) { return !x.parentJoined; });
    if (to === 'hw') { var set = {}; s.assignments.filter(function (a) { return a.due >= U.addDays(s.today, -7); }).forEach(function (a) { Object.keys(a.submissions).forEach(function (k) { if (a.submissions[k].status === '미제출') set[k] = 1; }); }); return Object.keys(set).map(U.stu).filter(Boolean); }
    return U.inClass(to);
  }
  function mountCompose(el) {
    var s = st();
    function paint() {
      var d = UI.form(el.querySelector('.grid'));
      var list = recipients(d.to), x = list[0];
      el.querySelector('#mTplWrap').style.display = d.channel === '알림톡' ? '' : 'none';
      var vars = x ? { 학원명: s.academy.name, 학생명: x.name, 과제명: '12월 2주차 수학 과제', 마감일: U.fmtDate(s.today), 시간: '16:02', 출결상태: '출석', 시험명: '12월 기말 대비 모의평가', 청구월: (+s.today.slice(5, 7)) + '월', 금액: '320,000', 납부일: s.today.slice(0, 8) + '10', 초대암호: s.academy.inviteCode, 월: (+s.today.slice(5, 7)) + '월' } : {};
      var text = U.fill(d.body || '', vars);
      var unit = d.channel === '알림톡' ? 8 : (text.length > 45 ? 50 : 20);
      el.querySelector('#mCount').innerHTML = '받는 사람 <b>' + list.length + '명</b> · 예상 비용 약 <b>' + U.won(list.length * unit) + '</b>';
      el.querySelector('#mPrev').innerHTML = !x ? UI.empty('받는 사람이 없습니다.') : d.channel === '알림톡' ? UI.kakaoPreview((U.byId(s.templates, d.tpl) || {}).name || '안내', text, '자세히 보기') :
        '<div style="background:#f1f3f8;border-radius:18px;padding:16px;max-width:320px"><div class="muted small">문자 · ' + s.academy.phone + '</div><div style="background:#fff;border-radius:14px;padding:12px;margin-top:8px;white-space:pre-wrap">' + U.esc(text) + '</div></div>';
    }
    el.querySelector('#mTpl').onchange = function () { el.querySelector('#mBody').value = U.byId(s.templates, el.querySelector('#mTpl').value).body; paint(); };
    el.querySelector('#mBody').value = U.byId(s.templates, el.querySelector('#mTpl').value).body;
    el.querySelector('.grid').addEventListener('input', paint);
    el.querySelector('.grid').addEventListener('change', paint);
    paint();
    el.querySelector('#mSend').onclick = function () {
      var d = UI.form(el.querySelector('.grid')), list = recipients(d.to);
      if (!list.length || !d.body.trim()) { UI.toast('받는 사람과 내용을 확인하세요.'); return; }
      var label = el.querySelector('#mTo').selectedOptions[0].textContent;
      UI.confirm(label + ' <b>' + list.length + '명</b>에게 ' + d.channel + '을(를) ' + (d.when === 'now' ? '보냅니다' : '예약합니다') + '. (데모: 실제 발송 없음)', function () {
        C.logMessage({ channel: d.channel, type: '일반', title: (U.byId(s.templates, d.tpl) || {}).name || d.body.slice(0, 20), to: label + ' ' + list.length + '명', count: list.length, status: d.when === 'now' ? '발송 완료' : '예약', at: d.when === 'now' ? U.nowStamp() : U.addDays(s.today, 1) + ' 10:00' });
        S.save(); UI.toast(d.channel === '알림톡' ? '💬 알림톡 ' + list.length + '건을 ' + (d.when === 'now' ? '보냈습니다.' : '예약했습니다.') : '문자 ' + list.length + '건을 처리했습니다.', d.channel === '알림톡' ? 'kakao' : 'ok');
        C.Router.go('messages', { tab: 'log' });
      }, '발송');
    };
  }
  function log() {
    var list = st().messages.slice().sort(function (a, b) { return a.at < b.at ? 1 : -1; });
    var total = { 알림톡: 0, 문자: 0, '앱 푸시': 0 };
    list.forEach(function (m) { if (m.status === '발송 완료') total[m.channel] = (total[m.channel] || 0) + m.count; });
    return '<div class="grid g3" style="margin-bottom:18px">' + UI.stat('💬', '알림톡 발송', U.num(total.알림톡) + '건', '예상 비용 약 ' + U.won(total.알림톡 * 8), 'orange') + UI.stat('✉️', '문자 발송', U.num(total.문자) + '건', '예상 비용 약 ' + U.won(total.문자 * 20), 'blue') + UI.stat(I.bell, '앱 푸시', U.num(total['앱 푸시']) + '건', '무료', 'indigo') + '</div>' +
      '<div class="card"><div class="card-body"><div class="table-wrap"><table class="tbl"><thead><tr><th>일시</th><th>채널</th><th>종류</th><th>내용</th><th>받는 사람</th><th class="num">건수</th><th class="num">실패</th><th>상태</th></tr></thead><tbody>' +
      list.map(function (m) { return '<tr><td class="small nowrap">' + m.at + '</td><td>' + U.badge(m.channel, m.channel === '알림톡' ? 'orange' : m.channel === '문자' ? 'blue' : 'indigo') + '</td><td>' + U.esc(m.type) + '</td><td>' + U.esc(m.title) + '</td><td class="small">' + U.esc(m.to) + '</td><td class="num">' + m.count + '</td><td class="num">' + (m.fail ? '<span class="score-lo">' + m.fail + '</span>' : 0) + '</td><td>' + U.badge(m.status) + '</td></tr>'; }).join('') +
      '</tbody></table></div><p class="muted small">알림톡 발송에 실패한 건(카카오톡 미사용 등)은 실제 서비스에서 문자로 대체 발송하도록 설정할 수 있습니다.</p></div></div>';
  }
  function templates() {
    return '<div class="row" style="margin-bottom:12px"><span class="muted small">알림톡은 카카오 비즈니스 채널 개설 후 템플릿을 등록하고 카카오 검수(승인)를 받아야 보낼 수 있습니다.</span><span class="spacer"></span><button class="btn primary" data-act="tplNew">' + I.plus + ' 템플릿 추가</button></div><div class="grid g3">' +
      st().templates.map(function (t) { return '<div class="card card-pad"><div class="row"><b>' + U.esc(t.name) + '</b><span class="spacer"></span>' + U.badge(t.channel, t.channel === '알림톡' ? 'orange' : 'blue') + U.badge(t.status) + '</div><pre style="white-space:pre-wrap;font-family:inherit;background:#fefbfb;border-radius:10px;padding:12px;font-size:13px">' + U.esc(t.body) + '</pre></div>'; }).join('') + '</div>';
  }
  A.tplNew = function () {
    UI.modal({ title: '템플릿 추가', body: '<div class="field"><label>이름</label><input class="input" name="name"></div><div class="field"><label>채널</label><select class="input" name="channel"><option>알림톡</option><option>문자</option></select></div><div class="field"><label>내용</label><textarea class="input" name="body" placeholder="#{학원명} #{학생명} 변수 사용"></textarea></div>',
      foot: '<button class="btn" data-act="closeModal">취소</button><button class="btn primary" id="ok">저장 (검수 요청)</button>',
      onMount: function (w) { w.querySelector('#ok').onclick = function () { var d = UI.form(w); if (!d.name || !d.body) return; st().templates.push({ id: U.uid('tp'), name: d.name, channel: d.channel, body: d.body, status: d.channel === '알림톡' ? '검수 중' : '사용 중' }); UI.close(); C.refresh(); UI.toast(d.channel === '알림톡' ? '템플릿을 저장했습니다. 카카오 검수 후 사용할 수 있습니다.' : '저장했습니다.', 'ok'); }; } });
  };
})();
