/* =========================================================
 * 화면용 그림 (SVG): 캠퍼스 건물, 강의실
 * - 실제 캠퍼스 사진이 생기면 img/ 폴더에 넣고 이 그림 대신 쓰면 됩니다.
 * ========================================================= */
(function () {
  'use strict';
  var C = window.ClassOn;
  var n = 0;

  // 캠퍼스 건물 (dark: 사이드바 카드용 저녁 톤)
  function building(dark) {
    n++;
    var id = 'b' + n;
    var glassA = dark ? '#3a2129' : '#8e8a96', glassB = dark ? '#1e1216' : '#5f5c69';
    var wing = dark ? '#4b2f37' : '#ece7ea', wingBand = dark ? '#2a1a1f' : '#cfc7cd';
    var far = dark ? '#3b252c' : '#ddd5da', tree = dark ? '#2a1a1f' : '#c9bfc4', ground = dark ? '#2b1a20' : '#ebe4e7';
    var lit = dark ? '#f3d9a4' : 'rgba(255,255,255,.35)';
    var s = '<svg class="art-building" viewBox="0 0 600 300" preserveAspectRatio="xMaxYMax slice" aria-hidden="true">' +
      '<defs><linearGradient id="' + id + 'g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + glassA + '"/><stop offset="1" stop-color="' + glassB + '"/></linearGradient>' +
      '<linearGradient id="' + id + 'r" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="' + (dark ? '.06' : '.45') + '"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>';
    s += '<g transform="translate(0,34)">';
    // 뒤쪽 낮은 건물
    s += '<rect x="40" y="176" width="170" height="124" fill="' + far + '"/>';
    for (var i = 0; i < 4; i++) s += '<rect x="52" y="' + (190 + i * 24) + '" width="146" height="9" fill="' + wingBand + '" opacity=".7"/>';
    // 오른쪽 날개
    s += '<polygon points="400,92 598,124 598,300 400,300" fill="' + wing + '"/>';
    for (var f = 0; f < 6; f++) {
      var y0 = 112 + f * 30;
      s += '<polygon points="408,' + (y0 + 1.3) + ' 590,' + (y0 + 30) + ' 590,' + (y0 + 44) + ' 408,' + (y0 + 15.3) + '" fill="' + wingBand + '"/>';
      if (dark) for (var w = 0; w < 6; w++) if ((f * 7 + w * 3) % 5 < 2) { var wx = 418 + w * 28; s += '<rect x="' + wx + '" y="' + (y0 + 6 + (wx - 408) * 0.157) + '" width="14" height="6" fill="' + lit + '" opacity=".75"/>'; }
    }
    // 본관 유리 타워
    s += '<polygon points="200,58 400,92 400,300 200,300" fill="url(#' + id + 'g)"/>';
    for (var x = 216; x < 400; x += 18) s += '<line x1="' + x + '" y1="' + (58 + (x - 200) * 0.17) + '" x2="' + x + '" y2="300" stroke="#fff" stroke-opacity="' + (dark ? '.06' : '.18') + '" stroke-width="1.2"/>';
    for (var fl = 0; fl < 8; fl++) { var yy = 96 + fl * 26; s += '<line x1="200" y1="' + yy + '" x2="400" y2="' + (yy + 34) + '" stroke="#fff" stroke-opacity="' + (dark ? '.08' : '.22') + '" stroke-width="1.4"/>'; }
    if (dark) for (var k = 0; k < 14; k++) { var lx = 218 + (k * 37) % 170, ly = 150 + ((k * 53) % 120); s += '<rect x="' + lx + '" y="' + (ly + (lx - 200) * 0.17) + '" width="12" height="10" fill="' + lit + '" opacity=".55"/>'; }
    s += '<polygon points="200,58 400,92 400,170 200,150" fill="url(#' + id + 'r)"/>';
    // 간판 (공식 로고의 EiE 글자)
    s += '<g transform="translate(230,96) skewY(9.6)"><image href="img/eie-wordmark-white.png" width="72" height="34" opacity=".95"/></g>';
    // 입구 캐노피
    s += '<polygon points="200,262 330,282 330,288 200,268" fill="' + (dark ? '#120a0d' : '#4b4852') + '"/>';
    // 나무
    [[30, 262, 34], [70, 250, 40], [118, 268, 30], [470, 266, 34], [520, 254, 40], [575, 270, 30]].forEach(function (t) {
      s += '<circle cx="' + t[0] + '" cy="' + t[1] + '" r="' + t[2] + '" fill="' + tree + '"/>';
    });
    s += '<rect x="0" y="288" width="600" height="40" fill="' + ground + '"/></g></svg>';
    return s;
  }

  // 강의실
  function classroom() {
    var s = '<svg class="art-room" viewBox="0 0 200 140" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' +
      '<rect width="200" height="140" fill="#efe8e4"/>' +
      '<polygon points="0,96 200,96 200,140 0,140" fill="#d8ccc3"/>' +
      '<rect x="8" y="14" width="34" height="62" rx="2" fill="#f8f4ea"/><path d="M25 14v62M8 45h34" stroke="#d9cfc6" stroke-width="2"/>' +
      '<rect x="62" y="16" width="104" height="48" rx="3" fill="#fbfaf8" stroke="#bdb3ad" stroke-width="2"/>' +
      '<path d="M74 30h40M74 40h58M74 50h30" stroke="#d8cfd2" stroke-width="3" stroke-linecap="round"/>' +
      '<rect x="60" y="64" width="108" height="3" fill="#a99c95"/>' +
      '<path d="M70 4h20M120 4h20" stroke="#fff" stroke-width="3" stroke-linecap="round"/>';
    // 책상 3줄
    [[100, 0.7, 5], [114, 0.85, 4], [128, 1, 4]].forEach(function (r) {
      var y = r[0], sc = r[1], cnt = r[2], w = 30 * sc, gap = 200 / cnt;
      for (var i = 0; i < cnt; i++) {
        var x = gap * i + (gap - w) / 2;
        s += '<rect x="' + x.toFixed(1) + '" y="' + (y - 7 * sc).toFixed(1) + '" width="' + w.toFixed(1) + '" height="' + (5 * sc).toFixed(1) + '" rx="1" fill="#b99f88"/>' +
          '<rect x="' + (x + w * 0.3).toFixed(1) + '" y="' + (y - 2 * sc).toFixed(1) + '" width="' + (w * 0.4).toFixed(1) + '" height="' + (8 * sc).toFixed(1) + '" rx="1.5" fill="#6f5f59"/>';
      }
    });
    return s + '</svg>';
  }

  C.Art = { building: building, classroom: classroom };
})();
