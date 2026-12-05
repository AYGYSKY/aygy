/* 星空 —— 用真实星表算某一刻、某一地点的可见星空，渲染成 ASCII。
   依赖：sky-data.js（window.SKY.stars / .lines）
   不联网、不依赖任何库。 */
(function () {
  var SY = window.SKY || { stars: [], lines: [] };

  function jdOf(d) {
    return d.getTime() / 86400000 + 2440587.5;
  }
  function gmst(jd) {
    var T = (jd - 2451545.0) / 36525.0;
    var g = 280.46061837 + 360.98564736629 * (jd - 2451545.0)
          + 0.000387933 * T * T - T * T * T / 38710000.0;
    return wrap360(g);
  }
  function wrap360(x) { return ((x % 360) + 360) % 360; }

  function altAz(ra, dec, lst, lat) {
    var H = (lst - ra) * Math.PI / 180;
    var d = dec * Math.PI / 180;
    var p = lat * Math.PI / 180;
    var alt = Math.asin(Math.sin(d) * Math.sin(p) + Math.cos(d) * Math.cos(p) * Math.cos(H));
    var az = Math.atan2(-Math.sin(H) * Math.cos(d),
      Math.sin(d) * Math.cos(p) - Math.cos(d) * Math.sin(p) * Math.cos(H));
    return [alt * 180 / Math.PI, wrap360(az * 180 / Math.PI)];
  }

  // 星等 → 字符
  function glyph(mag) {
    if (mag < 0.5) return '✦';
    if (mag < 1.5) return '✧';
    if (mag < 2.5) return '✱';
    if (mag < 3.5) return '*';
    if (mag < 4.5) return '+';
    return '.';
  }

  function render(date, lat, lon, cols, rows, magLimit) {
    magLimit = magLimit || 5.0;
    var J = jdOf(date);
    var lst = wrap360(gmst(J) + lon);

    function blank() {
      var g = [];
      for (var y2 = 0; y2 < rows; y2++) {
        var ln = new Array(cols);
        for (var x2 = 0; x2 < cols; x2++) ln[x2] = ' ';
        g.push(ln);
      }
      return g;
    }
    var grid = blank();      // 星
    var wire = blank();      // 星座线与地平圈

    var cx = (cols - 1) / 2, cy = (rows - 1) / 2;
    var R = Math.min(cy - 1, (cols - 1) / 4);   // 字符宽约两倍

    function project(ra, dec, clamp) {
      var p = altAz(ra, dec, lst, lat);
      var alt = p[0], az = p[1];
      if (alt < 0) {
        if (!clamp) return null;
        alt = 0;
      }
      var r = (90 - alt) / 90 * R;
      var a = az * Math.PI / 180;
      var px = Math.round(cx + r * 2 * Math.sin(a));
      var py = Math.round(cy - r * Math.cos(a));
      if (px < 0 || px >= cols || py < 0 || py >= rows) return null;
      return [px, py];
    }

    // 地平圈
    for (var i = 0; i < 360; i += 0.5) {
      var a2 = i * Math.PI / 180;
      var hx = Math.round(cx + R * 2 * Math.sin(a2));
      var hy = Math.round(cy - R * Math.cos(a2));
      if (hx >= 0 && hx < cols && hy >= 0 && hy < rows) {
        if (wire[hy][hx] === ' ') wire[hy][hx] = '·';
      }
    }

    // 星座线
    var segs = SY.lines || [];
    for (var s = 0; s < segs.length; s++) {
      var poly = segs[s];
      for (var k = 0; k + 1 < poly.length; k++) {
        var p1 = project(wrap360(poly[k][0]), poly[k][1], true);
        var p2 = project(wrap360(poly[k + 1][0]), poly[k + 1][1], true);
        if (!p1 || !p2) continue;
        var dx = p2[0] - p1[0], dy = p2[1] - p1[1];
        var steps = Math.max(Math.abs(dx), Math.abs(dy));
        if (steps > 200) continue;
        var ch = Math.abs(dy) <= Math.abs(dx) / 2 ? '─'
               : (Math.abs(dx) <= Math.abs(dy) / 2 ? '│' : (dx * dy > 0 ? '╲' : '╱'));
        for (var t = 0; t <= steps; t++) {
          var xx = Math.round(p1[0] + dx * t / (steps || 1));
          var yy = Math.round(p1[1] + dy * t / (steps || 1));
          if (xx >= 0 && xx < cols && yy >= 0 && yy < rows && wire[yy][xx] === ' ') {
            wire[yy][xx] = ch;
          }
        }
      }
    }

    // 星
    var stars = SY.stars || [];
    var visible = 0;
    for (var n = 0; n < stars.length; n++) {
      var st = stars[n];
      if (st[2] > magLimit) continue;
      var pt = project(wrap360(st[0]), st[1]);
      if (!pt) continue;
      visible++;
      grid[pt[1]][pt[0]] = glyph(st[2]);
    }

    // 方位
    var marks = [['N', 0], ['E', 90], ['S', 180], ['W', 270]];
    for (var m = 0; m < marks.length; m++) {
      var ang = marks[m][1] * Math.PI / 180;
      var mx = Math.round(cx + (R + 1.2) * 2 * Math.sin(ang));
      var my = Math.round(cy - (R + 1.2) * Math.cos(ang));
      if (mx >= 0 && mx < cols && my >= 0 && my < rows) grid[my][mx] = marks[m][0];
    }

    function dump(g) {
      var out = g.map(function (r) { return r.join('').replace(/\s+$/, ''); });
      return out.map(function (r) {
        while (r.length < cols) r += ' ';
        return r;
      }).join('\n');
    }
    return { text: dump(grid), wire: dump(wire), visible: visible, lst: lst };
  }

  window.SkyMap = { render: render, altAz: altAz, gmst: gmst, jdOf: jdOf };
})();
