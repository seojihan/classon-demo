/* =========================================================
 * EiE 영종국제캠퍼스 학원 관리 데모: 예시 데이터 생성기
 * - 서버 없이 브라우저에서만 동작하는 데모용 데이터입니다.
 * - 같은 시드로 항상 같은 데이터가 만들어집니다.
 * - 기준일(오늘)은 2026-12-14(월)로 고정되어 있습니다.
 * ========================================================= */
(function () {
  'use strict';

  var DEMO_TODAY = '2026-12-14';

  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function ymd(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function parse(s) { var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function addDays(s, n) { var d = parse(s); d.setDate(d.getDate() + n); return ymd(d); }

  function generate() {
    var rnd = mulberry32(20261214);
    function pick(arr) { return arr[Math.floor(rnd() * arr.length)]; }
    function between(a, b) { return a + Math.floor(rnd() * (b - a + 1)); }
    function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

    var id = 0;
    function uid(prefix) { id += 1; return prefix + id; }

    /* ---------- 학원 ---------- */
    var academy = {
      name: 'EiE 고려대어학원 영종국제캠퍼스',
      owner: '한지수',
      phone: '032-000-0000',
      address: '인천광역시 중구 영종 (예시 주소)',
      intro: '(예시 문구) EiE 고려대학교 영어교육 프로그램 영종국제캠퍼스입니다. 반별 수업과 매주 학습 리포트로 아이의 성장을 함께 관리합니다.',
      subjects: ['국어', '영어', '수학', '과학'],
      hours: '평일 14:00 ~ 22:00 · 토요일 10:00 ~ 18:00',
      deskAccessKey: 'CLS-7Q4K-2026',
      inviteCode: 'CLASSON',
      showInSearch: true,
      etiquette: { enabled: true, start: '22:00', end: '08:00' },
      plan: 'plus',
      hideBilling: false,
      notify: {
        attendance: { app: true, kakao: true, sms: false },
        assignment: { app: true, kakao: true, sms: false },
        grade: { app: true, kakao: true, sms: false },
        notice: { app: true, kakao: false, sms: false },
        invoice: { app: true, kakao: true, sms: false }
      },
      autoInvite: { enabled: true, intervalDays: 3, maxCount: 3 },
      autoSend: {
        invoice: { enabled: true, day: 1, time: '10:00', target: '전체 재원생' },
        unpaid: { enabled: true, day: 10, time: '18:00', target: '미납자 전체' }
      }
    };

    /* ---------- 직원·강사 ---------- */
    var staff = [
      { id: 'st1', name: '한지수', role: '원장', subject: '전체', phone: '010-2201-1001', joined: '2021-03-02', status: '재직', pay: { type: '월급', base: 0, hourly: 0 } },
      { id: 'st2', name: '박준호', role: '강사', subject: '수학', phone: '010-3381-2245', joined: '2022-02-14', status: '재직', pay: { type: '월급', base: 3200000, hourly: 0 } },
      { id: 'st3', name: '이수진', role: '강사', subject: '영어', phone: '010-5521-7730', joined: '2022-09-01', status: '재직', pay: { type: '월급', base: 3000000, hourly: 0 } },
      { id: 'st4', name: '최민아', role: '강사', subject: '국어', phone: '010-8812-0419', joined: '2023-03-06', status: '재직', pay: { type: '시급', base: 0, hourly: 28000 } },
      { id: 'st5', name: '정태윤', role: '강사', subject: '과학', phone: '010-4470-9921', joined: '2024-01-08', status: '재직', pay: { type: '시급', base: 0, hourly: 26000 } },
      { id: 'st6', name: '오하늘', role: '직원', subject: '행정', phone: '010-6634-1187', joined: '2023-07-17', status: '재직', pay: { type: '월급', base: 2600000, hourly: 0 } }
    ];

    /* ---------- 클래스 ---------- */
    var classes = [
      { id: 'c1', name: '1학년 A반', subject: '수학', kind: '맞춤', type: '기간반', teacherId: 'st2', days: ['월', '화', '수', '목', '금'], time: '16:00 ~ 18:00', fee: 320000, color: '#a31f34', room: '301호', desc: '중1 내신 + 선행 수학', size: 30 },
      { id: 'c2', name: '1학년 B반', subject: '영어', kind: '맞춤', type: '기간반', teacherId: 'st3', days: ['월', '화', '수', '목', '금'], time: '18:00 ~ 20:00', fee: 300000, color: '#22b07d', room: '302호', desc: '중1 영어 문법·독해', size: 32 },
      { id: 'c3', name: '2학년 A반', subject: '국어', kind: '맞춤', type: '기간반', teacherId: 'st4', days: ['월', '화', '수', '목', '금'], time: '17:00 ~ 19:00', fee: 300000, color: '#f59f3a', room: '303호', desc: '중2 국어 내신 대비', size: 20 },
      { id: 'c4', name: '3학년 심화반', subject: '수학', kind: '맞춤', type: '기간반', teacherId: 'st2', days: ['월', '화', '수', '목', '금'], time: '19:00 ~ 22:00', fee: 380000, color: '#e5484d', room: '301호', desc: '중3 고등 선행 심화', size: 18 },
      { id: 'c5', name: '영어 단어 특강', subject: '영어', kind: '맞춤', type: '회차반', teacherId: 'st3', days: ['토'], time: '10:00 ~ 12:00', fee: 120000, sessions: 8, color: '#0ea5e9', room: '302호', desc: '토요 단어 집중 특강 (8회)', size: 0 },
      { id: 'c6', name: '과학 실험반', subject: '과학', kind: '맞춤', type: '회차반', teacherId: 'st5', days: ['토'], time: '13:00 ~ 15:00', fee: 150000, sessions: 6, color: '#6b5a8e', room: '실험실', desc: '탐구 보고서 작성 실습 (6회)', size: 0 }
    ];

    /* ---------- 원생 100명 ---------- */
    var surnames = ['김', '이', '박', '최', '정', '강', '조', '윤', '장', '임', '한', '오', '서', '신', '권', '황', '안', '송', '류', '홍'];
    var givens = ['지우', '서연', '민준', '지은', '하준', '서윤', '도윤', '하은', '시우', '수아', '예준', '지유', '주원', '채원', '지호', '윤서', '건우', '다은', '우진', '소율', '현우', '예린', '선우', '가윤', '연우', '하린', '유준', '서아', '정우', '나연', '승현', '은서', '준서', '민서', '태윤', '수빈', '지환', '예나', '시윤', '아린'];
    var schools = { 1: ['대치중', '역삼중', '단국대부중'], 2: ['대치중', '역삼중', '휘문중'], 3: ['대치중', '숙명여중', '휘문중'] };
    var fixed = ['김지우', '이서연', '박민준', '최지은'];
    var used = {};
    var students = [];
    var order = [];
    classes.slice(0, 4).forEach(function (c) { for (var i = 0; i < c.size; i++) order.push(c.id); });

    order.forEach(function (cid, idx) {
      var name;
      if (idx < fixed.length) name = fixed[idx];
      else {
        do { name = pick(surnames) + pick(givens); } while (used[name] && rnd() > 0.04);
      }
      var dup = !!used[name];
      used[name] = (used[name] || 0) + 1;
      var grade = cid === 'c1' || cid === 'c2' ? 1 : cid === 'c3' ? 2 : 3;
      var p4 = pad(between(10, 99)) + pad(between(0, 99));
      var phone = '010-' + between(2000, 9899) + '-' + p4;
      var parentPhone = '010-' + between(2000, 9899) + '-' + pad(between(10, 99)) + pad(between(0, 99));
      var hasPhone = rnd() > 0.08;
      var joined = rnd() > 0.12;
      var parentJoined = rnd() > 0.1;
      var gender = rnd() > 0.5 ? '남' : '여';
      var ability = clamp(78 + (rnd() - 0.5) * 30, 55, 99);
      var s = {
        id: uid('s'),
        name: name,
        adminName: dup ? name + '(' + (schools[grade][0]) + ')' : '',
        gender: gender,
        school: pick(schools[grade]),
        grade: grade,
        phone: hasPhone ? phone : '',
        parentName: name.charAt(0) + (gender === '남' ? '○○ 어머님' : '○○ 어머님'),
        parentRel: rnd() > 0.25 ? '어머니' : '아버지',
        parentPhone: parentPhone,
        classIds: [cid],
        status: '재원',
        joined: hasPhone ? joined : false,
        parentJoined: parentJoined,
        inviteCount: joined && parentJoined ? 1 : between(1, 3),
        registeredAt: addDays(DEMO_TODAY, -between(20, 600)),
        payDay: pick([1, 5, 10, 15, 25]),
        tuitionOverride: null,
        discount: rnd() > 0.88 ? { amount: 30000, reason: '형제 할인' } : null,
        ability: Math.round(ability),
        consults: [],
        memo: ''
      };
      s.parentName = s.parentRel === '어머니' ? name + ' 어머님' : name + ' 아버님';
      students.push(s);
    });

    // 회차반(토요 특강) 겸수강생
    students.forEach(function (s, i) {
      if (s.grade === 1 && i % 5 === 0) s.classIds.push('c5');
      if (s.grade >= 2 && i % 6 === 1) s.classIds.push('c6');
    });

    // 퇴원/휴원 예시 (재원 100명 유지 위해 추가 생성)
    students.push({ id: uid('s'), name: '문하람', adminName: '', gender: '여', school: '역삼중', grade: 2, phone: '010-3920-1182', parentName: '문하람 어머님', parentRel: '어머니', parentPhone: '010-2281-0094', classIds: ['c3'], status: '퇴원', joined: true, parentJoined: true, inviteCount: 1, registeredAt: '2025-03-04', leftAt: '2026-11-28', payDay: 5, tuitionOverride: null, discount: null, ability: 80, consults: [{ date: '2026-11-20', by: '최민아', text: '이사로 인한 퇴원 상담. 11월까지 수강 후 정리.' }], memo: '' });
    students.push({ id: uid('s'), name: '배도현', adminName: '', gender: '남', school: '대치중', grade: 3, phone: '010-7712-4431', parentName: '배도현 아버님', parentRel: '아버지', parentPhone: '010-9934-2218', classIds: ['c4'], status: '휴원', joined: true, parentJoined: false, inviteCount: 2, registeredAt: '2025-09-01', payDay: 10, tuitionOverride: null, discount: null, ability: 84, consults: [{ date: '2026-12-02', by: '박준호', text: '기말고사 이후 2주 휴원 요청. 12/28 복귀 예정.' }], memo: '12/28 복귀 예정' });

    // 상담 기록 예시
    var consultTexts = [
      '수학 서술형 풀이 습관 개선 필요. 주 2회 오답노트 점검 약속.',
      '영어 단어 시험 점수 상승. 독해 속도 연습 권장.',
      '기말고사 대비 보강 일정 안내. 보호자 동의 받음.',
      '학습 태도 우수. 심화반 이동 희망 상담.',
      '최근 지각이 잦아 보호자와 귀가·등원 시간 조율.'
    ];
    students.slice(0, 40).forEach(function (s, i) {
      if (i % 3 === 0) {
        s.consults.push({ date: addDays(DEMO_TODAY, -between(3, 40)), by: pick(['한지수', '박준호', '이수진', '최민아']), text: pick(consultTexts) });
      }
    });

    var active = students.filter(function (s) { return s.status === '재원'; });

    /* ---------- 출결 ---------- */
    // attendance[date][studentId] = { status, time, memo, by, via }
    var attendance = {};
    var start = addDays(DEMO_TODAY, -41);
    for (var dcur = start; dcur <= DEMO_TODAY; dcur = addDays(dcur, 1)) {
      var dow = parse(dcur).getDay();
      if (dow === 0 || dow === 6) continue;
      var day = {};
      var isToday = dcur === DEMO_TODAY;
      active.forEach(function (s, i) {
        var st, r = rnd();
        if (isToday) {
          st = [7, 38, 66, 90].indexOf(i) >= 0 ? '지각' : [19, 52, 75, 97].indexOf(i) >= 0 ? '결석' : '출석';
        } else {
          st = r < 0.9 ? '출석' : r < 0.95 ? '지각' : r < 0.975 ? '결석' : r < 0.99 ? '보강' : '조퇴';
        }
        var hh = st === '지각' ? between(16, 18) : between(15, 16);
        var rec = { status: st, time: st === '결석' ? '' : pad(hh) + ':' + pad(between(0, 59)), memo: '', by: rnd() > 0.35 ? '데스크' : '선생님', via: rnd() > 0.35 ? 'desk' : 'teacher' };
        if (st === '지각') rec.memo = pick(['버스 지연', '학교 행사로 늦음', '보호자 사전 연락', '']);
        if (st === '결석') rec.memo = pick(['감기로 결석 (보호자 연락)', '가족 행사', '무단 결석 — 보호자 확인 필요']);
        if (st === '보강') rec.memo = '지난주 결석분 보강';
        if (st === '조퇴') rec.memo = '병원 진료로 조퇴';
        day[s.id] = rec;
      });
      attendance[dcur] = day;
    }

    /* ---------- 학습 과제 ---------- */
    var assignmentSeeds = [
      { title: '12월 2주차 수학 과제', cls: 'c1', due: 0, body: '교재 112~118쪽 문제 풀이 후 풀이 과정 사진 제출', subject: '수학' },
      { title: '영어 단어장 인증샷', cls: 'c2', due: -1, body: 'Unit 7 단어 50개 암기 후 셀프 테스트 결과 사진 제출', subject: '영어' },
      { title: '과학 실험 보고서', cls: 'c6', due: -2, body: '산과 염기 지시약 실험 결과 보고서 (A4 2쪽)', subject: '과학' },
      { title: '비문학 독해 3지문', cls: 'c3', due: 2, body: '독해 워크북 3지문 풀고 요약문 작성', subject: '국어' },
      { title: '이차방정식 심화 20문항', cls: 'c4', due: 3, body: '심화 프린트 20문항, 서술형 3문항은 풀이 필수', subject: '수학' },
      { title: '영어 문법 Chapter 8 복습', cls: 'c2', due: 4, body: '관계대명사 워크시트 2장', subject: '영어' },
      { title: '12월 1주차 수학 과제', cls: 'c1', due: -7, body: '교재 104~111쪽', subject: '수학' },
      { title: '시 감상문 쓰기', cls: 'c3', due: -6, body: '교과서 수록 시 1편 감상문 (400자)', subject: '국어' },
      { title: '중3 모의고사 오답노트', cls: 'c4', due: -5, body: '11월 모의고사 오답 정리', subject: '수학' },
      { title: '영어 듣기 평가 대비', cls: 'c2', due: -9, body: '듣기 모의고사 2회분 풀이', subject: '영어' },
      { title: '단어 특강 Day 6 테스트 준비', cls: 'c5', due: 5, body: 'Day 6 단어 80개', subject: '영어' },
      { title: '11월 4주차 수학 과제', cls: 'c1', due: -14, body: '교재 96~103쪽', subject: '수학' }
    ];
    var feedbacks = ['풀이 과정이 깔끔해요. 서술형 마지막 줄 단위 표기만 주의하세요.', '잘 했어요! 3번 문항 다시 확인해 보세요.', '꼼꼼하게 정리했네요. 다음 과제도 이렇게!', '오답 원인 분석이 좋아요.', '조금 더 자세하게 써 보세요.'];
    var assignments = assignmentSeeds.map(function (a) {
      var due = addDays(DEMO_TODAY, a.due);
      var created = addDays(due, -between(4, 7));
      var members = students.filter(function (s) { return s.status === '재원' && s.classIds.indexOf(a.cls) >= 0; });
      var subs = {};
      members.forEach(function (s) {
        var past = a.due < 0;
        var r = rnd();
        var submitted = past ? r < 0.88 : a.due === 0 ? r < 0.72 : r < 0.25;
        if (!submitted) { subs[s.id] = { status: '미제출' }; return; }
        var sub = { status: '제출', at: addDays(due, -between(0, 3)) + ' ' + pad(between(15, 23)) + ':' + pad(between(0, 59)), by: rnd() > 0.2 ? '학생' : '보호자', file: a.subject === '과학' ? '보고서.pdf' : '과제_사진.jpg', note: '' };
        if (past && rnd() < 0.8) { sub.status = '피드백 완료'; sub.score = between(70, 100); sub.feedback = pick(feedbacks); }
        subs[s.id] = sub;
      });
      return {
        id: uid('a'), title: a.title, classId: a.cls, subject: a.subject, body: a.body, created: created, due: due,
        files: [a.subject + '_과제안내.pdf'], target: '반 전체', notify: { app: true, kakao: true },
        kakaoSentAt: created + ' 16:00', submissions: subs
      };
    });

    /* ---------- 시험 / 성적 ---------- */
    var examSeeds = [
      { name: '9월 월말평가', date: '2026-09-26', subjects: ['국어', '수학', '영어'], shift: -3 },
      { name: '10월 월말평가', date: '2026-10-31', subjects: ['국어', '수학', '영어'], shift: -1 },
      { name: '11월 월말평가', date: '2026-11-28', subjects: ['국어', '수학', '영어'], shift: 0 },
      { name: '12월 기말 대비 모의평가', date: '2026-12-12', subjects: ['국어', '수학', '영어'], shift: 2 }
    ];
    var exams = examSeeds.map(function (e, ei) {
      var scores = {};
      var comments = {};
      active.forEach(function (s) {
        var row = {};
        e.subjects.forEach(function (sub, si) {
          var subBias = (s.id.charCodeAt(s.id.length - 1) + si * 7) % 9 - 4;
          row[sub] = clamp(Math.round(s.ability + e.shift + subBias + (rnd() - 0.5) * 12 + ei * 0.6), 40, 100);
        });
        scores[s.id] = row;
        if (rnd() < 0.15) comments[s.id] = pick(['서술형 감점 주의', '지난 시험 대비 향상', '계산 실수 줄이기', '우수']);
      });
      return {
        id: uid('e'), name: e.name, date: e.date, term: '2026년 2학기', classIds: ['c1', 'c2', 'c3', 'c4'],
        subjects: e.subjects, maxScore: 100, adminOnly: false, notified: ei < 3, notifiedAt: ei < 3 ? addDays(e.date, 2) + ' 18:00' : '',
        scores: scores, comments: comments, attachment: e.name + '_시험지.pdf'
      };
    });
    // 이미지 시안과 같은 대표 학생 점수
    var last = exams[exams.length - 1];
    var demoScores = [[95, 98, 92], [88, 92, 90], [90, 85, 94], [97, 96, 93]];
    students.slice(0, 4).forEach(function (s, i) {
      last.scores[s.id] = { '국어': demoScores[i][0], '수학': demoScores[i][1], '영어': demoScores[i][2] };
    });
    // 단과 시험 예시(학원 관리용)
    var unitScores = {};
    active.filter(function (s) { return s.classIds.indexOf('c1') >= 0; }).forEach(function (s) {
      unitScores[s.id] = { '수학': clamp(Math.round(s.ability + (rnd() - 0.5) * 16), 40, 100) };
    });
    exams.push({ id: uid('e'), name: '일차함수 단원평가', date: '2026-12-09', term: '2026년 2학기', classIds: ['c1'], subjects: ['수학'], maxScore: 100, adminOnly: true, notified: false, notifiedAt: '', scores: unitScores, comments: {}, attachment: '' });

    /* ---------- 학습 리포트 ---------- */
    var reports = [
      { id: uid('r'), title: '11월 학습 리포트', classId: 'c1', month: '2026-11', sentAt: '2026-12-01 18:00', status: '발송 완료', include: { attendance: true, grade: true, assignment: true }, overall: '11월은 일차함수 단원을 마무리했습니다. 대부분 학생이 서술형 풀이에 익숙해졌습니다.', personal: {}, readCount: 24 },
      { id: uid('r'), title: '11월 학습 리포트', classId: 'c2', month: '2026-11', sentAt: '2026-12-01 18:30', status: '발송 완료', include: { attendance: true, grade: true, assignment: true }, overall: '관계대명사와 분사 단원을 학습했습니다. 단어 테스트 평균이 지난달보다 6점 올랐습니다.', personal: {}, readCount: 27 },
      { id: uid('r'), title: '12월 학습 리포트', classId: 'c1', month: '2026-12', sentAt: '', reservedAt: '2026-12-31 18:00', status: '예약', include: { attendance: true, grade: true, assignment: true }, overall: '', personal: {}, readCount: 0 }
    ];

    /* ---------- 공지 / 피드 ---------- */
    var notices = [
      { id: uid('n'), title: '겨울방학 특강 안내', target: ['all'], body: '겨울방학 특강(12/29 ~ 2/20) 신청을 받습니다.\n- 중1 수학 선행: 월수금 10:00\n- 중2 국어 문법: 화목 10:00\n신청은 12월 24일까지 앱 또는 데스크로 해 주세요.', date: '2026-12-14', pinned: true, endAt: '2026-12-24', reservedAt: '', reads: 71, comments: [{ who: '김지우 어머님', text: '중1 수학 선행 신청합니다.', at: '2026-12-14 11:20', reply: '신청 접수되었습니다. 감사합니다!' }], author: '한지수' },
      { id: uid('n'), title: '12월 모의고사 범위 안내', target: ['c1'], body: '12월 모의평가 범위: 교재 1~4단원 전체.\n시험일: 12월 19일(토) 10:00', date: '2026-12-13', pinned: false, endAt: '', reservedAt: '', reads: 26, comments: [], author: '박준호' },
      { id: uid('n'), title: '12월 수업 일정 안내', target: ['all'], body: '12월 25일(성탄절)은 휴강입니다. 보강은 12월 26일(토)에 진행합니다.', date: '2026-12-13', pinned: false, endAt: '', reservedAt: '', reads: 84, comments: [], author: '한지수' },
      { id: uid('n'), title: '성적표가 발송되었습니다.', target: ['all'], body: '11월 월말평가 성적표가 발송되었습니다. 앱 [성적] 메뉴에서 확인해 주세요.', date: '2026-12-12', pinned: false, endAt: '', reservedAt: '', reads: 90, comments: [], author: '오하늘' },
      { id: uid('n'), title: '학원 운영 시간 변경 안내', target: ['all'], body: '1월부터 평일 운영 시간이 14:00 ~ 22:00로 변경됩니다.', date: '2026-12-10', pinned: false, endAt: '', reservedAt: '', reads: 88, comments: [{ who: '박민준 아버님', text: '토요일도 변경되나요?', at: '2026-12-10 20:11', reply: '토요일은 기존과 같습니다.' }], author: '한지수' },
      { id: uid('n'), title: '1월 수강료 납부 안내', target: ['all'], body: '1월 수강료 청구서는 1월 1일 오전 10시에 발송됩니다.', date: '2026-12-31', pinned: false, endAt: '', reservedAt: '2026-12-31 10:00', reads: 0, comments: [], author: '오하늘' }
    ];
    var feeds = [
      { id: uid('f'), classId: 'c1', mode: '단체', targets: [], title: '오늘 수업 진도', body: '일차함수 그래프 그리기 마무리했습니다. 숙제는 교재 112~118쪽입니다.', photos: 2, date: '2026-12-14 18:10', author: '박준호', likes: 12, comments: [{ who: '이서연 어머님', text: '감사합니다 선생님!', at: '2026-12-14 19:02' }] },
      { id: uid('f'), classId: 'c2', mode: '단체', targets: [], title: '단어 시험 결과', body: 'Unit 7 단어 시험 반 평균 87점! 만점자 6명입니다 👏', photos: 1, date: '2026-12-12 20:05', author: '이수진', likes: 18, comments: [] },
      { id: uid('f'), classId: 'c1', mode: '개별', targets: ['s1'], title: '김지우 학생 학습 피드백', body: '이번 주 서술형 풀이가 많이 좋아졌어요. 계산 실수만 줄이면 만점도 가능합니다.', photos: 0, date: '2026-12-11 21:00', author: '박준호', likes: 1, comments: [{ who: '김지우 어머님', text: '집에서도 같이 확인할게요!', at: '2026-12-11 21:40' }] },
      { id: uid('f'), classId: 'c6', mode: '단체', targets: [], title: '과학 실험 사진', body: '지시약 색 변화 실험 사진 공유합니다.', photos: 4, date: '2026-12-12 15:20', author: '정태윤', likes: 9, comments: [] }
    ];

    /* ---------- 자료실 ---------- */
    var materials = [
      { id: uid('m'), name: '중1 수학 일차함수 개념정리.pdf', classId: 'c1', size: '2.4MB', date: '2026-12-10', by: '박준호', from: '학습자료' },
      { id: uid('m'), name: 'Unit7_단어리스트.xlsx', classId: 'c2', size: '120KB', date: '2026-12-08', by: '이수진', from: '학습자료' },
      { id: uid('m'), name: '비문학 독해 워크북 3강.hwp', classId: 'c3', size: '860KB', date: '2026-12-07', by: '최민아', from: '학습자료' },
      { id: uid('m'), name: '이차방정식 심화 프린트.pdf', classId: 'c4', size: '1.1MB', date: '2026-12-05', by: '박준호', from: '피드 첨부' },
      { id: uid('m'), name: '듣기 모의고사 2회.mp3', classId: 'c2', size: '18.2MB', date: '2026-12-03', by: '이수진', from: '학습자료' },
      { id: uid('m'), name: '지시약 실험 안내.pptx', classId: 'c6', size: '5.6MB', date: '2026-12-01', by: '정태윤', from: '피드 첨부' }
    ];

    /* ---------- 채팅 ---------- */
    var chats = [
      { id: uid('ch'), name: '1학년 A반', kind: '반 채팅', classId: 'c1', members: 31, unread: 1, messages: [
        { from: '박준호', mine: true, text: '이번 주도 화이팅이에요!', at: '오후 4:32' },
        { from: '김지우', mine: false, text: '네! 감사합니다 :)', at: '오후 4:35' }
      ] },
      { id: uid('ch'), name: '학원 전체 공지방', kind: '공지방', classId: '', members: 112, unread: 0, messages: [
        { from: '한지수', mine: true, text: '겨울방학 특강 신청이 곧 시작됩니다 :)', at: '오후 3:20' }
      ] },
      { id: uid('ch'), name: '김지우 어머님', kind: '1:1', classId: 'c1', members: 2, unread: 0, messages: [
        { from: '김지우 어머님', mine: false, text: '선생님, 오늘 병원 때문에 30분 늦을 것 같아요.', at: '오전 10:05' },
        { from: '박준호', mine: true, text: '네 알겠습니다. 감사합니다!', at: '오전 10:15' }
      ] },
      { id: uid('ch'), name: '강사 업무방', kind: '직원', classId: '', members: 6, unread: 3, messages: [
        { from: '오하늘', mine: false, text: '12월 보강 일정 표 공유드립니다.', at: '오후 1:10' },
        { from: '이수진', mine: false, text: '확인했습니다.', at: '오후 1:12' },
        { from: '최민아', mine: false, text: '목요일 302호 사용 가능할까요?', at: '오후 2:40' }
      ] }
    ];

    /* ---------- 수납 (청구서) ---------- */
    var invoices = [];
    ['2026-11', '2026-12'].forEach(function (month) {
      active.forEach(function (s) {
        var items = [];
        s.classIds.forEach(function (cid) {
          var c = classes.filter(function (x) { return x.id === cid; })[0];
          items.push({ name: c.name + ' 수강료', amount: c.fee });
        });
        if (rnd() < 0.3) items.push({ name: '교재비', amount: 18000 });
        if (rnd() < 0.15) items.push({ name: '셔틀비', amount: 40000 });
        var disc = s.discount ? s.discount.amount : 0;
        var total = items.reduce(function (a, b) { return a + b.amount; }, 0) - disc;
        var status, paidAt = '', method = '';
        var r = rnd();
        if (month === '2026-11') {
          status = r < 0.97 ? '납부 완료' : '미납';
        } else {
          status = r < 0.78 ? '납부 완료' : r < 0.9 ? '미납' : r < 0.96 ? '발송 완료' : '발송 전';
        }
        if (status === '납부 완료') {
          paidAt = month + '-' + pad(clamp(s.payDay + between(-2, 3), 1, 28)) + ' ' + pad(between(9, 22)) + ':' + pad(between(0, 59));
          method = pick(['카드', '카드', '간편결제(카카오페이)', '간편결제(네이버페이)', '토스 퀵계좌이체', '현장 결제']);
        }
        invoices.push({ id: uid('i'), studentId: s.id, month: month, items: items, discount: disc, discountReason: s.discount ? s.discount.reason : '', total: total, status: status, dueDate: month + '-' + pad(s.payDay), sentVia: status === '발송 전' ? '' : pick(['랠리즈 앱', '카카오톡']), paidAt: paidAt, method: method });
      });
    });

    /* ---------- 직원 근태 / 급여 ---------- */
    var staffAttendance = [];
    for (var dd = addDays(DEMO_TODAY, -13); dd <= DEMO_TODAY; dd = addDays(dd, 1)) {
      var w = parse(dd).getDay();
      if (w === 0) continue;
      staff.forEach(function (m) {
        if (m.role === '원장') return;
        if (w === 6 && ['st3', 'st5'].indexOf(m.id) < 0) return;
        var inH = w === 6 ? 9 : m.role === '직원' ? 13 : 15;
        var late = rnd() < 0.06;
        var rec = { date: dd, staffId: m.id, in: pad(inH + (late ? 1 : 0)) + ':' + pad(between(late ? 5 : 30, late ? 20 : 58)), out: dd === DEMO_TODAY ? '' : pad(w === 6 ? 15 : 22) + ':' + pad(between(0, 20)), status: late ? '지각' : '정상' };
        if (w !== 6) rec.in = (inH - 1) + ':' + pad(between(30, 59));
        if (late) rec.in = pad(inH) + ':' + pad(between(5, 20));
        staffAttendance.push(rec);
      });
    }

    /* ---------- 메시지 발송 기록 ---------- */
    var templates = [
      { id: 'tp1', channel: '알림톡', name: '과제 등록 안내', status: '승인', body: '[#{학원명}] 과제 안내\n#{학생명} 학생의 새 과제가 등록되었습니다.\n\n■ 과제: #{과제명}\n■ 마감: #{마감일}\n\n앱 또는 아래 링크에서 확인하고 제출해 주세요.' },
      { id: 'tp2', channel: '알림톡', name: '출결 알림', status: '승인', body: '[#{학원명}] 출결 알림\n#{학생명} 학생이 #{시간}에 #{출결상태} 처리되었습니다.' },
      { id: 'tp3', channel: '알림톡', name: '성적 안내', status: '승인', body: '[#{학원명}] 성적 안내\n#{학생명} 학생의 #{시험명} 결과가 등록되었습니다.\n아래 링크에서 성적표를 확인해 주세요.' },
      { id: 'tp4', channel: '알림톡', name: '청구서 발송', status: '승인', body: '[#{학원명}] #{청구월} 수강료 안내\n#{학생명} 학생의 수강료 #{금액}원이 청구되었습니다.\n납부기한: #{납부일}' },
      { id: 'tp5', channel: '문자', name: '미납 안내', status: '사용 중', body: '[#{학원명}] #{학생명} 학생의 #{청구월} 수강료가 미납 상태입니다. 확인 부탁드립니다.' },
      { id: 'tp6', channel: '알림톡', name: '가입 초대장', status: '승인', body: '[#{학원명}] 초대장\n#{학생명} 학생의 학원 생활을 앱에서 확인하세요.\n초대 암호: #{초대암호}' },
      { id: 'tp7', channel: '알림톡', name: '학습 리포트 발송', status: '검수 중', body: '[#{학원명}] #{월} 학습 리포트\n#{학생명} 학생의 한 달 학습 리포트가 도착했습니다.' }
    ];
    var messages = [
      { id: uid('msg'), at: '2026-12-14 16:00', channel: '알림톡', type: '과제', title: '12월 2주차 수학 과제', to: '1학년 A반 (30명)', count: 30, status: '발송 완료', fail: 1 },
      { id: uid('msg'), at: '2026-12-14 15:58', channel: '알림톡', type: '출결', title: '출결 알림 (자동)', to: '보호자 96명', count: 96, status: '발송 완료', fail: 0 },
      { id: uid('msg'), at: '2026-12-12 18:00', channel: '앱 푸시', type: '성적', title: '11월 월말평가 성적 등록', to: '재원생 100명', count: 100, status: '발송 완료', fail: 0 },
      { id: uid('msg'), at: '2026-12-10 18:00', channel: '문자', type: '미납', title: '12월 수강료 미납 안내 (자동)', to: '미납자 12명', count: 12, status: '발송 완료', fail: 0 },
      { id: uid('msg'), at: '2026-12-01 10:00', channel: '알림톡', type: '청구서', title: '12월 수강료 청구서 (자동)', to: '재원생 100명', count: 100, status: '발송 완료', fail: 2 },
      { id: uid('msg'), at: '2026-12-31 10:00', channel: '알림톡', type: '공지', title: '1월 수강료 납부 안내', to: '전체 보호자', count: 100, status: '예약', fail: 0 }
    ];

    /* ---------- 학원 홍보 페이지 문의 ---------- */
    var inquiries = [
      { id: uid('q'), name: '중1 학부모', phone: '010-****-1123', text: '중1 수학 반 자리 있을까요? 상담 원합니다.', at: '2026-12-13 21:02', done: false },
      { id: uid('q'), name: '초6 학부모', phone: '010-****-8812', text: '겨울방학 예비중 과정 있나요?', at: '2026-12-11 10:40', done: true }
    ];

    /* ---------- LIVE 화상강의 ---------- */
    var lives = [
      { id: uid('lv'), title: '중1 수학 겨울방학 사전 설명회', classId: 'c1', at: '2026-12-16 20:00', duration: 40, status: '예정', host: '박준호' },
      { id: uid('lv'), title: '영어 단어 특강 보충 수업', classId: 'c5', at: '2026-12-12 20:00', duration: 50, status: '종료', host: '이수진', attendees: 18 }
    ];

    /* ---------- 지난 과제 기록 (11월, 대시보드 주간 추이용) ----------
     * 위의 데이터가 바뀌지 않도록 별도 시드로 만듭니다. */
    var rnd2 = mulberry32(20261102);
    function between2(a, b) { return a + Math.floor(rnd2() * (b - a + 1)); }
    var histSeeds = [
      { title: '11월 1주차 수학 과제', cls: 'c1', due: -40, body: '교재 72~79쪽', subject: '수학', p: 0.84 },
      { title: '영어 문법 Chapter 5 복습', cls: 'c2', due: -38, body: '수동태 워크시트 2장', subject: '영어', p: 0.86 },
      { title: '소설 읽기 활동지', cls: 'c3', due: -33, body: '단편소설 1편 읽고 활동지 작성', subject: '국어', p: 0.87 },
      { title: '중3 함수 심화 15문항', cls: 'c4', due: -31, body: '심화 프린트 15문항', subject: '수학', p: 0.9 },
      { title: '11월 3주차 수학 과제', cls: 'c1', due: -26, body: '교재 80~87쪽', subject: '수학', p: 0.86 },
      { title: '영어 독해 지문 요약', cls: 'c2', due: -24, body: '독해 지문 3개 요약 (각 3문장)', subject: '영어', p: 0.89 },
      { title: '문법 개념 정리 노트', cls: 'c3', due: -19, body: '품사·문장 성분 개념 정리', subject: '국어', p: 0.9 },
      { title: '11월 4주차 심화 오답노트', cls: 'c4', due: -17, body: '주간 테스트 오답 정리', subject: '수학', p: 0.92 },
      { title: '영어 단어 Unit 6 테스트 준비', cls: 'c2', due: -12, body: 'Unit 6 단어 50개', subject: '영어', p: 0.9 }
    ];
    histSeeds.forEach(function (a) {
      var due = addDays(DEMO_TODAY, a.due);
      var created = addDays(due, -between2(4, 7));
      var subs = {};
      students.filter(function (s) { return s.status === '재원' && s.classIds.indexOf(a.cls) >= 0; }).forEach(function (s) {
        if (rnd2() >= a.p) { subs[s.id] = { status: '미제출' }; return; }
        var sub = { status: '제출', at: addDays(due, -between2(0, 3)) + ' ' + pad(between2(15, 23)) + ':' + pad(between2(0, 59)), by: rnd2() > 0.2 ? '학생' : '보호자', file: '과제_사진.jpg', note: '' };
        if (rnd2() < 0.9) { sub.status = '피드백 완료'; sub.score = between2(70, 100); sub.feedback = feedbacks[Math.floor(rnd2() * feedbacks.length)]; }
        subs[s.id] = sub;
      });
      assignments.push({
        id: uid('a'), title: a.title, classId: a.cls, subject: a.subject, body: a.body, created: created, due: due,
        files: [a.subject + '_과제안내.pdf'], target: '반 전체', notify: { app: true, kakao: true },
        kakaoSentAt: created + ' 16:00', submissions: subs
      });
    });

    return {
      version: 2, today: DEMO_TODAY, academy: academy, staff: staff, classes: classes, students: students,
      attendance: attendance, assignments: assignments, exams: exams, reports: reports, notices: notices,
      feeds: feeds, materials: materials, chats: chats, invoices: invoices, staffAttendance: staffAttendance,
      templates: templates, messages: messages, inquiries: inquiries, lives: lives,
      me: { staffId: 'st1' }
    };
  }

  window.ClassOnData = { generate: generate, DEMO_TODAY: DEMO_TODAY, ymd: ymd, parse: parse, addDays: addDays, pad: pad };
})();
