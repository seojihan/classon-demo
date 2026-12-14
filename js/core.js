/* =========================================================
 * 학원 관리 데모 공통 모듈: 저장소, 유틸, UI 컴포넌트, 차트, 라우터
 * ========================================================= */
(function () {
  'use strict';

  var KEY = 'eie-yeongjong-demo-v2';
  var D = window.ClassOnData;

  /* ---------------- 저장소 (localStorage) ---------------- */
  var Store = {
    state: null,
    load: function () {
      try {
        localStorage.removeItem('eie-yeongjong-demo-v1');
        var raw = localStorage.getItem(KEY);
        if (raw) { this.state = JSON.parse(raw); if (this.state && this.state.version === 2) { (this.state.classes || []).forEach(function (c) { if (c.color === '#5b5ce6' || c.color === '#7a2ff2') c.color = '#a31f34'; }); return; } }
      } catch (e) { /* 무시하고 새로 생성 */ }
      this.state = D.generate();
      this.save();
    },
    save: function () {
      try { localStorage.setItem(KEY, JSON.stringify(this.state)); } catch (e) { /* 저장 공간 부족 등은 데모에서 무시 */ }
    },
    reset: function () { localStorage.removeItem(KEY); this.state = D.generate(); this.save(); }
  };

  /* ---------------- 유틸 ---------------- */
  var U = {
    esc: function (s) {
      return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
      });
    },
    won: function (n) { return (n || 0).toLocaleString('ko-KR') + '원'; },
    num: function (n) { return (n || 0).toLocaleString('ko-KR'); },
    pct: function (a, b) { return b ? Math.round((a / b) * 1000) / 10 : 0; },
    avg: function (arr) { if (!arr.length) return 0; return arr.reduce(function (a, b) { return a + b; }, 0) / arr.length; },
    round1: function (n) { return Math.round(n * 10) / 10; },
    today: function () { return Store.state.today; },
    nowTime: function () { var d = new Date(); return D.pad(d.getHours()) + ':' + D.pad(d.getMinutes()); },
    nowStamp: function () { return Store.state.today + ' ' + U.nowTime(); },
    addDays: D.addDays,
    parse: D.parse,
    dow: function (s) { return '일월화수목금토'.charAt(D.parse(s).getDay()); },
    fmtDate: function (s) { if (!s) return ''; var p = s.slice(0, 10).split('-'); return p[0] + '년 ' + (+p[1]) + '월 ' + (+p[2]) + '일 (' + U.dow(s.slice(0, 10)) + ')'; },
    md: function (s) { if (!s) return ''; var p = s.slice(0, 10).split('-'); return (+p[1]) + '.' + p[2]; },
    uid: function (p) { return p + Date.now().toString(36) + Math.floor(Math.random() * 1000); },
    byId: function (list, id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return null; },
    cls: function (id) { return U.byId(Store.state.classes, id); },
    stu: function (id) { return U.byId(Store.state.students, id); },
    staff: function (id) { return U.byId(Store.state.staff, id); },
    active: function () { return Store.state.students.filter(function (s) { return s.status === '재원'; }); },
    inClass: function (cid) { return U.active().filter(function (s) { return s.classIds.indexOf(cid) >= 0; }); },
    displayName: function (s) { return s.adminName || s.name; },
    initial: function (name) { return (name || '?').slice(-2); },
    color: function (seed) {
      var colors = ['#a31f34', '#22b07d', '#f59f3a', '#e5484d', '#0ea5e9', '#6b5a8e', '#ec4899', '#14b8a6'];
      var h = 0; for (var i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
      return colors[h % colors.length];
    },
    avatar: function (name, size) {
      size = size || 34;
      return '<span class="avatar" style="width:' + size + 'px;height:' + size + 'px;background:' + U.color(name) + '">' + U.esc(U.initial(name)) + '</span>';
    },
    download: function (filename, text, mime) {
      var blob = new Blob(['﻿' + text], { type: (mime || 'text/csv') + ';charset=utf-8' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = filename;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
    },
    csv: function (rows) {
      return rows.map(function (r) {
        return r.map(function (c) { c = String(c == null ? '' : c); return /[",\n]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c; }).join(',');
      }).join('\r\n');
    },
    parseCsv: function (text) {
      var rows = [], row = [], cur = '', q = false;
      text = text.replace(/^﻿/, '');
      for (var i = 0; i < text.length; i++) {
        var c = text[i];
        if (q) { if (c === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
        else if (c === '"') q = true;
        else if (c === ',') { row.push(cur); cur = ''; }
        else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cur); rows.push(row); row = []; cur = ''; }
        else cur += c;
      }
      if (cur || row.length) { row.push(cur); rows.push(row); }
      return rows.filter(function (r) { return r.some(function (x) { return x.trim(); }); });
    },
    fill: function (tpl, vars) {
      return tpl.replace(/#\{(.+?)\}/g, function (m, k) { return vars[k] != null ? vars[k] : m; });
    },
    classOptions: function (selected, withAll) {
      var html = withAll ? '<option value="all"' + (selected === 'all' ? ' selected' : '') + '>전체 반</option>' : '';
      Store.state.classes.forEach(function (c) { html += '<option value="' + c.id + '"' + (selected === c.id ? ' selected' : '') + '>' + U.esc(c.name) + '</option>'; });
      return html;
    },
    canSee: function () { return true; }
  };

  /* ---------------- 상태 배지 ---------------- */
  var BADGE = {
    '출석': 'green', '지각': 'orange', '결석': 'red', '보강': 'blue', '조퇴': 'purple', '미체크': 'gray',
    '진행중': 'blue', '마감': 'gray', '제출 완료': 'green', '예정': 'purple',
    '제출': 'blue', '피드백 완료': 'green', '미제출': 'red',
    '납부 완료': 'green', '미납': 'red', '발송 완료': 'blue', '발송 전': 'gray', '미발행': 'gray', '예약': 'purple',
    '재원': 'green', '휴원': 'orange', '퇴원': 'gray', '가입': 'green', '미가입': 'red', '연결 대기': 'orange',
    '정상': 'green', '재직': 'green', '승인': 'green', '검수 중': 'orange', '사용 중': 'blue', '종료': 'gray', '처리 완료': 'green', '대기': 'orange'
  };
  U.badge = function (text, color) {
    return '<span class="badge badge-' + (color || BADGE[text] || 'gray') + '">' + U.esc(text) + '</span>';
  };

  /* ---------------- 토스트 / 모달 / 드로어 ---------------- */
  var UI = {
    toast: function (msg, type) {
      var box = document.getElementById('toasts');
      var el = document.createElement('div');
      el.className = 'toast ' + (type || '');
      el.innerHTML = msg;
      box.appendChild(el);
      setTimeout(function () { el.classList.add('out'); }, 2600);
      setTimeout(function () { el.remove(); }, 3000);
    },
    modal: function (opts) {
      UI.close();
      var wrap = document.createElement('div');
      wrap.className = 'overlay';
      wrap.id = 'overlay';
      wrap.innerHTML = '<div class="modal ' + (opts.size || '') + '" role="dialog" aria-modal="true">' +
        '<div class="modal-head"><h3>' + opts.title + '</h3><button class="icon-btn" data-act="closeModal" aria-label="닫기">✕</button></div>' +
        '<div class="modal-body">' + opts.body + '</div>' +
        (opts.foot !== false ? '<div class="modal-foot">' + (opts.foot || '<button class="btn" data-act="closeModal">닫기</button>') + '</div>' : '') +
        '</div>';
      wrap.addEventListener('mousedown', function (e) { if (e.target === wrap) UI.close(); });
      document.body.appendChild(wrap);
      var first = wrap.querySelector('input,textarea,select');
      if (first && opts.focus !== false) setTimeout(function () { first.focus(); }, 30);
      if (opts.onMount) opts.onMount(wrap);
      return wrap;
    },
    drawer: function (opts) {
      UI.close();
      var wrap = document.createElement('div');
      wrap.className = 'overlay drawer-overlay';
      wrap.id = 'overlay';
      wrap.innerHTML = '<aside class="drawer"><div class="modal-head"><h3>' + opts.title + '</h3><button class="icon-btn" data-act="closeModal" aria-label="닫기">✕</button></div><div class="drawer-body">' + opts.body + '</div></aside>';
      wrap.addEventListener('mousedown', function (e) { if (e.target === wrap) UI.close(); });
      document.body.appendChild(wrap);
      if (opts.onMount) opts.onMount(wrap);
      return wrap;
    },
    close: function () { var o = document.getElementById('overlay'); if (o) o.remove(); },
    confirm: function (msg, onOk, okText) {
      UI.modal({ title: '확인', body: '<p>' + msg + '</p>', foot: '<button class="btn" data-act="closeModal">취소</button><button class="btn primary" id="confirmOk">' + (okText || '확인') + '</button>', focus: false,
        onMount: function (w) { w.querySelector('#confirmOk').onclick = function () { UI.close(); onOk(); }; } });
    },
    form: function (root) {
      var data = {};
      root.querySelectorAll('[name]').forEach(function (el) {
        if (el.type === 'checkbox') {
          if (el.dataset.multi) { data[el.name] = data[el.name] || []; if (el.checked) data[el.name].push(el.value); }
          else data[el.name] = el.checked;
        } else if (el.type === 'radio') { if (el.checked) data[el.name] = el.value; }
        else data[el.name] = el.value;
      });
      return data;
    },
    tabs: function (items, active, act) {
      return '<div class="tabs">' + items.map(function (t) {
        var key = t[0], label = t[1];
        return '<button class="tab' + (key === active ? ' active' : '') + '" data-act="' + act + '" data-tab="' + key + '">' + label + '</button>';
      }).join('') + '</div>';
    },
    empty: function (text) { return '<div class="empty">' + (text || '내용이 없습니다.') + '</div>'; },
    stat: function (icon, label, value, sub, tone) {
      return '<div class="stat card"><div class="stat-icon tone-' + (tone || 'indigo') + '">' + icon + '</div><div><div class="stat-label">' + label + '</div><div class="stat-value">' + value + '</div><div class="stat-sub">' + (sub || '') + '</div></div></div>';
    },
    plusTag: function () { return Store.state.academy.plan === 'plus' ? '' : '<span class="plus-tag">PLUS</span>'; },
    kakaoPreview: function (title, body, button) {
      return '<div class="kakao"><div class="kakao-head"><span class="kakao-logo">talk</span> 알림톡 · ' + U.esc(Store.state.academy.name) + '</div>' +
        '<div class="kakao-bubble"><div class="kakao-title">' + U.esc(title) + '</div><div class="kakao-text">' + U.esc(body).replace(/\n/g, '<br>') + '</div>' +
        (button ? '<div class="kakao-btn">' + U.esc(button) + '</div>' : '') + '</div></div>';
    }
  };

  /* ---------------- 아이콘 (인라인 SVG) ---------------- */
  var I = {};
  var paths = {
    home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.6-3.6 3.3-5.5 6.5-5.5s5.9 1.9 6.5 5.5"/><circle cx="17" cy="9" r="2.6"/><path d="M16 14.6c2.7.1 4.8 1.8 5.4 4.9"/>',
    layers: '<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/>',
    check: '<rect x="3.5" y="4.5" width="17" height="16" rx="2.5"/><path d="M8 2.5v4M16 2.5v4M3.5 9.5h17"/><path d="m8.5 15 2.3 2.3 4.7-4.6"/>',
    book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    megaphone: '<path d="M3 10v4a1 1 0 0 0 1 1h2l5 4V5L6 9H4a1 1 0 0 0-1 1z"/><path d="M15 8.5a4.5 4.5 0 0 1 0 7M18 6a8 8 0 0 1 0 12"/>',
    folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    chat: '<path d="M4 5h16v11H9l-5 4z"/>',
    card: '<rect x="2.5" y="5" width="19" height="14" rx="2.5"/><path d="M2.5 10h19M6 15h4"/>',
    badge: '<rect x="4" y="3" width="16" height="18" rx="2.5"/><circle cx="12" cy="10" r="3"/><path d="M8 17c.8-1.8 2.2-2.6 4-2.6s3.2.8 4 2.6"/>',
    send: '<path d="M21 3 3 10.5l7 2.5 2.5 7z"/><path d="m10 13 4-4"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    phone: '<rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M11 18.5h2"/>',
    video: '<rect x="2.5" y="6" width="13" height="12" rx="2.5"/><path d="m15.5 10.5 6-3.5v10l-6-3.5z"/>',
    keypad: '<rect x="4" y="2.5" width="16" height="19" rx="2.5"/><path d="M8 7h.01M12 7h.01M16 7h.01M8 11h.01M12 11h.01M16 11h.01M8 15h.01M12 15h.01M16 15h.01"/>',
    bell: '<path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    doc: '<path d="M6 2.5h8l5 5V21a.5.5 0 0 1-.5.5h-12A.5.5 0 0 1 6 21z"/><path d="M14 2.5V8h5M9 13h6M9 17h6"/>',
    sparkle: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
    download: '<path d="M12 3v12M7 10l5 5 5-5M4 20h16"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    headset: '<path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="3" y="14" width="4" height="6" rx="1.5"/><rect x="17" y="14" width="4" height="6" rx="1.5"/>'
  };
  Object.keys(paths).forEach(function (k) {
    I[k] = '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + paths[k] + '</svg>';
  });

  /* ---------------- 차트 (SVG) ---------------- */
  var Chart = {
    line: function (points, opts) {
      // points: [{label, value}] value 0~100 (또는 opts.max)
      opts = opts || {};
      var W = opts.w || 520, H = opts.h || 200, P = { l: 40, r: 30, t: 20, b: 28 };
      var max = opts.max || 100, min = opts.min || 0;
      var iw = W - P.l - P.r, ih = H - P.t - P.b;
      var step = points.length > 1 ? iw / (points.length - 1) : 0;
      function x(i) { return P.l + i * step; }
      function y(v) { return P.t + ih - ((v - min) / (max - min)) * ih; }
      var grid = '';
      var ticks = opts.ticks || [0, 25, 50, 75, 100];
      ticks.forEach(function (t) {
        grid += '<line x1="' + P.l + '" x2="' + (W - P.r) + '" y1="' + y(t) + '" y2="' + y(t) + '" class="grid"/>' +
          '<text x="' + (P.l - 8) + '" y="' + (y(t) + 4) + '" class="axis" text-anchor="end">' + t + (opts.unit || '') + '</text>';
      });
      var series = opts.series || [{ values: points.map(function (p) { return p.value; }), color: 'var(--primary)' }];
      var lines = series.map(function (s) {
        var d = s.values.map(function (v, i) { return (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(v).toFixed(1); }).join(' ');
        var area = (opts.area && series.length === 1) || s.area ? '<path d="' + d + ' L' + x(s.values.length - 1) + ' ' + y(min) + ' L' + x(0) + ' ' + y(min) + 'Z" fill="' + s.color + '" opacity="' + (s.areaOpacity || '.08') + '"/>' : '';
        var dots = s.values.map(function (v, i) { return '<circle cx="' + x(i) + '" cy="' + y(v) + '" r="4" fill="#fff" stroke="' + s.color + '" stroke-width="2.4"><title>' + (s.name ? s.name + ' · ' : '') + points[i].label + ': ' + v + (opts.unit || '') + '</title></circle>'; }).join('');
        return area + '<path d="' + d + '" fill="none" stroke="' + s.color + '" stroke-width="2.4" stroke-linejoin="round"/>' + dots;
      }).join('');
      var labels = points.map(function (p, i) { return '<text x="' + x(i) + '" y="' + (H - 8) + '" class="axis" text-anchor="middle">' + U.esc(p.label) + '</text>'; }).join('');
      var lastTag = '';
      if (opts.tagLast && (series.length === 1 || opts.tagSeries0)) {
        var lv = series[0].values[series[0].values.length - 1], li = series[0].values.length - 1;
        lastTag = '<g transform="translate(' + x(li) + ',' + (y(lv) - 16) + ')"><rect x="-24" y="-12" width="48" height="20" rx="6" fill="' + (opts.tagColor || '#772b35') + '"/><text y="2" text-anchor="middle" fill="#fff" font-size="11" font-weight="700">' + lv + (opts.unit || '') + '</text></g>';
      }
      return '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + U.esc(opts.label || '추이 차트') + '">' + grid + lines + labels + lastTag + '</svg>';
    },
    donut: function (pct, opts) {
      opts = opts || {};
      var r = 54, c = 2 * Math.PI * r, size = opts.size || 150;
      return '<svg class="donut" viewBox="0 0 140 140" width="' + size + '" height="' + size + '" role="img" aria-label="' + pct + '%">' +
        '<circle cx="70" cy="70" r="' + r + '" fill="none" stroke="#f5eaeb" stroke-width="13"/>' +
        '<circle cx="70" cy="70" r="' + r + '" fill="none" stroke="' + (opts.color || 'var(--primary)') + '" stroke-width="13" stroke-linecap="round" stroke-dasharray="' + (c * pct / 100).toFixed(1) + ' ' + c.toFixed(1) + '" transform="rotate(-90 70 70)"/>' +
        '<text x="70" y="72" text-anchor="middle" class="donut-num">' + pct + '%</text>' +
        '<text x="70" y="94" text-anchor="middle" class="donut-label">' + (opts.label || '') + '</text></svg>';
    },
    bars: function (items, opts) {
      // items: [{label, value, color?}]
      opts = opts || {};
      var W = opts.w || 520, H = opts.h || 200, P = { l: 40, r: 10, t: 22, b: 28 };
      var max = opts.max || Math.max.apply(null, items.map(function (i) { return i.value; }).concat([1]));
      var iw = W - P.l - P.r, ih = H - P.t - P.b;
      var bw = Math.min(46, iw / items.length * 0.56);
      var gap = iw / items.length;
      var grid = '';
      (opts.ticks || [0, max / 2, max]).forEach(function (t) {
        var yy = P.t + ih - (t / max) * ih;
        grid += '<line x1="' + P.l + '" x2="' + (W - P.r) + '" y1="' + yy + '" y2="' + yy + '" class="grid"/><text x="' + (P.l - 8) + '" y="' + (yy + 4) + '" class="axis" text-anchor="end">' + Math.round(t) + '</text>';
      });
      var bars = items.map(function (it, i) {
        var h = (it.value / max) * ih, xx = P.l + gap * i + (gap - bw) / 2, yy = P.t + ih - h;
        return '<rect x="' + xx + '" y="' + yy + '" width="' + bw + '" height="' + Math.max(h, 1) + '" rx="6" fill="' + (it.color || 'var(--primary)') + '"><title>' + U.esc(it.label) + ': ' + it.value + '</title></rect>' +
          '<text x="' + (xx + bw / 2) + '" y="' + (yy - 6) + '" text-anchor="middle" class="bar-val">' + (opts.fmt ? opts.fmt(it.value) : it.value) + '</text>' +
          '<text x="' + (xx + bw / 2) + '" y="' + (H - 8) + '" text-anchor="middle" class="axis">' + U.esc(it.label) + '</text>';
      }).join('');
      return '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + U.esc(opts.label || '막대 차트') + '">' + grid + bars + '</svg>';
    },
    hbar: function (value, max, color) {
      var p = max ? Math.min(100, (value / max) * 100) : 0;
      return '<div class="hbar"><span style="width:' + p + '%;background:' + (color || 'var(--primary)') + '"></span></div>';
    }
  };

  /* ---------------- 라우터 / 액션 ---------------- */
  var Pages = {};
  var Actions = {};
  var Router = {
    current: { page: 'dashboard', params: {} },
    parse: function () {
      var h = location.hash.replace(/^#\/?/, '');
      var parts = h.split('?');
      var params = {};
      (parts[1] || '').split('&').forEach(function (kv) { if (!kv) return; var p = kv.split('='); params[decodeURIComponent(p[0])] = decodeURIComponent(p[1] || ''); });
      return { page: parts[0] || 'dashboard', params: params };
    },
    go: function (page, params) {
      var q = params ? Object.keys(params).filter(function (k) { return params[k] != null && params[k] !== ''; }).map(function (k) { return encodeURIComponent(k) + '=' + encodeURIComponent(params[k]); }).join('&') : '';
      var target = '#/' + page + (q ? '?' + q : '');
      if (location.hash === target) Router.render(); else location.hash = target;
    },
    set: function (patch) {
      var p = Object.assign({}, Router.current.params, patch);
      Router.go(Router.current.page, p);
    },
    render: function () {
      var r = Router.parse();
      if (!Pages[r.page]) r = { page: 'dashboard', params: {} };
      var changed = Router.current.page !== r.page;
      Router.current = r;
      document.body.setAttribute('data-page', r.page);
      if (changed) { UI.close(); window.scrollTo(0, 0); } // 다른 화면으로 가면 열린 창을 닫음
      var page = Pages[r.page];
      var view = document.getElementById('view');
      view.innerHTML = page.render(r.params);
      view.scrollTop = 0;
      if (page.mount) page.mount(view, r.params);
      if (window.ClassOn && window.ClassOn.buildNav) window.ClassOn.buildNav();
      document.title = page.title + ' · EiE 영종국제캠퍼스';
      document.body.classList.remove('nav-open');
    }
  };
  function refresh() { Store.save(); Router.render(); }

  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-act]');
    if (!el) return;
    var fn = Actions[el.dataset.act];
    if (fn) { e.preventDefault(); fn(el, e); }
  });
  document.addEventListener('change', function (e) {
    var el = e.target.closest('[data-change]');
    if (!el) return;
    var fn = Actions[el.dataset.change];
    if (fn) fn(el, e);
  });

  Actions.closeModal = function () { UI.close(); };
  Actions.go = function (el) {
    var params = {};
    Object.keys(el.dataset).forEach(function (k) { if (k.indexOf('p_') === 0) params[k.slice(2)] = el.dataset[k]; });
    UI.close();
    Router.go(el.dataset.page, params);
  };
  Actions.setParam = function (el) {
    var patch = {}; patch[el.dataset.key] = el.dataset.value != null ? el.dataset.value : el.value;
    Router.set(patch);
  };
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') UI.close(); });

  /* ---------------- 메시지 발송 기록 헬퍼 ---------------- */
  function logMessage(m) {
    var rec = Object.assign({ id: U.uid('msg'), at: U.nowStamp(), status: '발송 완료', fail: 0 }, m);
    Store.state.messages.unshift(rec);
    return rec;
  }

  window.ClassOn = { Store: Store, U: U, UI: UI, I: I, Chart: Chart, Pages: Pages, Actions: Actions, Router: Router, refresh: refresh, logMessage: logMessage };
})();
