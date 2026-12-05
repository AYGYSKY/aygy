/* 魔法阵 —— Canvas 2D，可换阵型，纯本地，无依赖。
   对外：
     window.MagicCircle.boot(opts)   opts: { canvas, start, transparent, shape }
                                     （传数字仍当 start，兼容 anse 的 magic 命令）
     window.MagicCircle.setShape(shape)
     window.MagicCircle.stop()
   shape: { rings:[1,0.7], star:{points,skip,radius}|null, glyphs:{count}|null,
            cross:bool, hepta:bool }
   时间轴 8 秒循环：0–1.5 展开 · 1.5–4 旋行 · 4–6 蓄力 · 6–7 爆发 · 7–8 回落 */
(function () {
  var cv = null, cx = null, W = 0, H = 0, DPR = 1;
  var on = false, raf = 0, t0 = 0, seekT = 0;
  var parts = [], R = 0, TRANSPARENT = false, OVERLAY = false;
  var perf = { n: 0, t0: 0, fps: 60, checked: false, light: false };

  var CYCLE = 8;
  var RUNES = ['✦', '◇', '✧', '❖', '✦', '◇', '✧'];

  var SHP = {
    rings: [1, 0.72],
    star: { points: 7, skip: 3, radius: 0.72 },
    glyphs: { count: 84 },
    cross: false,
    runes: true,
    flower: false,
    petals: 0
  };

  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function ease(x) { x = clamp(x, 0, 1); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
  function band(t, a, b) { return clamp((t - a) / (b - a), 0, 1); }

  function setShape(s) {
    if (!s) return;
    if (s.rings) SHP.rings = s.rings.slice();
    SHP.star = (s.star && s.star.points >= 3) ? {
      points: s.star.points,
      skip: s.star.skip || 2,
      radius: s.star.radius || 0.72
    } : null;
    SHP.glyphs = (s.glyphs && s.glyphs.count > 0) ? { count: Math.min(s.glyphs.count, 120) } : null;
    SHP.cross = !!s.cross;
    SHP.runes = !!s.runes;
    SHP.flower = !!s.flower;
    SHP.petals = s.petals || 0;
  }

  function resize() {
    if (!cv) return;
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = cv.clientWidth || cv.width;
    H = cv.clientHeight || cv.height;
    cv.width = Math.round(W * DPR);
    cv.height = Math.round(H * DPR);
    cx.setTransform(DPR, 0, 0, DPR, 0, 0);
    R = Math.min(W, H) * 0.415;
  }

  function initParts() {
    parts = [];
    var n = perf.light ? 90 : 160;
    for (var i = 0; i < n; i++) {
      parts.push({
        a: Math.random() * Math.PI * 2,
        r: 0.30 + Math.random() * 0.95,
        sp: (0.12 + Math.random() * 0.35) * (Math.random() < 0.5 ? 1 : -1),
        sz: 0.6 + Math.random() * 1.6,
        ph: Math.random() * 6.28,
        lift: Math.random()
      });
    }
  }

  /* ---------- 笔触 ---------- */
  function glowStroke(path, w, color, a) {
    cx.save();
    cx.strokeStyle = color;
    cx.lineWidth = w;
    cx.globalAlpha = a;
    cx.globalCompositeOperation = 'lighter';
    path();
    cx.stroke();
    cx.restore();
  }

  function circlePath(r, rot, part) {
    var p = part === undefined ? 1 : part;
    return function () {
      cx.beginPath();
      cx.arc(0, 0, r, rot, rot + Math.PI * 2 * p);
    };
  }

  function ringTicks(r, n, len, rot, a) {
    if (!n) return;
    cx.save();
    cx.strokeStyle = 'rgba(214,236,232,' + a + ')';
    cx.lineWidth = 1;
    cx.beginPath();
    for (var i = 0; i < n; i++) {
      var ang = rot + i / n * Math.PI * 2;
      var big = (i % 4 === 0);
      var L = len * (big ? 1.8 : 1);
      cx.moveTo(Math.cos(ang) * r, Math.sin(ang) * r);
      cx.lineTo(Math.cos(ang) * (r - L), Math.sin(ang) * (r - L));
    }
    cx.stroke();
    cx.restore();
  }

  function runeRing(r, rot, a) {
    cx.save();
    cx.fillStyle = 'rgba(224,212,182,' + a + ')';
    cx.textAlign = 'center';
    cx.textBaseline = 'middle';
    cx.font = Math.round(r * 0.10) + 'px ui-monospace, Consolas, monospace';
    for (var i = 0; i < RUNES.length; i++) {
      var ang = rot + i / RUNES.length * Math.PI * 2;
      cx.save();
      cx.translate(Math.cos(ang) * r, Math.sin(ang) * r);
      cx.rotate(ang + Math.PI / 2);
      cx.fillText(RUNES[i], 0, 0);
      cx.restore();
    }
    cx.restore();
  }

  /* 通用星形：n 个顶点，每次跳 k 步 */
  function starPath(r, n, k, rot, a, w) {
    var pts = [];
    for (var i = 0; i < n; i++) {
      var ang = rot + i / n * Math.PI * 2 - Math.PI / 2;
      pts.push([Math.cos(ang) * r, Math.sin(ang) * r]);
    }
    cx.save();
    cx.lineJoin = 'round';
    if (n > 3) {
      cx.strokeStyle = 'rgba(214,236,232,' + (a * 0.28) + ')';
      cx.lineWidth = w * 0.55;
      cx.beginPath();
      for (var m = 0; m < n; m++) {
        var q = pts[m];
        if (m === 0) cx.moveTo(q[0], q[1]); else cx.lineTo(q[0], q[1]);
      }
      cx.closePath();
      cx.stroke();
    }
    cx.strokeStyle = 'rgba(0,201,194,' + a + ')';
    cx.lineWidth = w;
    cx.beginPath();
    for (var j = 0; j < n; j++) {
      var p = pts[(j * k) % n];
      if (j === 0) cx.moveTo(p[0], p[1]); else cx.lineTo(p[0], p[1]);
    }
    cx.closePath();
    cx.stroke();
    cx.restore();
  }

  /* 生命之花：19 个相切圆（六角格 2 层） */
  function flowerShape(R, rot, a, w) {
    var r = R / 5;
    var k3 = Math.sqrt(3) / 2;
    cx.save();
    cx.rotate(rot);
    cx.strokeStyle = 'rgba(214,236,232,' + (a * 0.52) + ')';
    cx.lineWidth = w;
    for (var q = -2; q <= 2; q++) {
      for (var m = -2; m <= 2; m++) {
        var x = 2 * r * (q + m / 2);
        var y = 2 * r * (m * k3);
        if (Math.sqrt(x * x + y * y) > 2.05 * 2 * r) continue;
        cx.beginPath();
        cx.arc(x, y, r, 0, Math.PI * 2);
        cx.stroke();
      }
    }
    cx.restore();
  }

  /* 曼陀罗：n 瓣 */
  function petalRing(R, n, rot, a) {
    if (n < 3) return;
    cx.save();
    cx.rotate(rot);
    cx.strokeStyle = 'rgba(214,236,232,' + (a * 0.5) + ')';
    cx.lineWidth = 1;
    var pr = R * 0.5;
    for (var i = 0; i < n; i++) {
      var ang = i / n * Math.PI * 2;
      cx.beginPath();
      cx.arc(Math.cos(ang) * pr * 0.72, Math.sin(ang) * pr * 0.72, pr * 0.62,
        ang + Math.PI / 2 - 0.62, ang + Math.PI / 2 + 0.62);
      cx.stroke();
    }
    cx.restore();
  }

  /* 沿外环扫过的光弧，任何阵都有，保证「看得出在动」 */
  function sweepArc(r, rot, a) {
    cx.save();
    cx.globalCompositeOperation = 'lighter';
    cx.strokeStyle = 'rgba(200,255,248,' + (a * 0.75) + ')';
    cx.lineWidth = 3;
    cx.lineCap = 'round';
    cx.beginPath();
    cx.arc(0, 0, r, rot, rot + Math.PI / 3);
    cx.stroke();
    cx.strokeStyle = 'rgba(200,255,248,' + (a * 0.26) + ')';
    cx.lineWidth = 9;
    cx.beginPath();
    cx.arc(0, 0, r, rot, rot + Math.PI / 3);
    cx.stroke();
    cx.restore();
  }

  function crossMarks(r, rot, a) {
    cx.save();
    cx.strokeStyle = 'rgba(214,236,232,' + (a * 0.8) + ')';
    cx.lineWidth = 1.1;
    cx.beginPath();
    for (var i = 0; i < 4; i++) {
      var a0 = rot + i * Math.PI / 2 + 0.14;
      var a1 = rot + (i + 1) * Math.PI / 2 - 0.14;
      cx.moveTo(Math.cos(a0) * r, Math.sin(a0) * r);
      cx.arc(0, 0, r, a0, a1);
    }
    cx.moveTo(-r * 0.14, 0); cx.lineTo(r * 0.14, 0);
    cx.moveTo(0, -r * 0.14); cx.lineTo(0, r * 0.14);
    cx.stroke();
    cx.restore();
  }

  /* ---------- 主绘制 ---------- */
  function draw(t) {
    if (!cx) return;
    var prog = ease(band(t, 0, 0.9));
    var spin = band(t, 1.5, 4);
    var chg  = ease(band(t, 4, 6));
    var boom = (t >= 6 && t < 7) ? (t - 6) : -1;
    var cd   = band(t, 7, 8);

    var speed = 0.10 + 0.55 * spin + 0.9 * chg;
    var time = t;
    var rotA = time * speed;
    var rotB = -time * speed * 0.66;
    var rotC = time * speed * 0.42;

    var power = 0.55 + 0.45 * chg - 0.35 * cd;
    var alpha = prog * (0.72 + 0.28 * power);

    cx.setTransform(DPR, 0, 0, DPR, 0, 0);
    cx.clearRect(0, 0, W, H);

    if (!TRANSPARENT) {
      var g = cx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, Math.max(W, H) * 0.62);
      g.addColorStop(0, 'rgba(6,10,12,1)');
      g.addColorStop(1, 'rgba(2,3,4,1)');
      cx.fillStyle = g;
      cx.fillRect(0, 0, W, H);
    }

    cx.save();
    cx.translate(W / 2, H / 2);

    var rr = OVERLAY
      ? R * (1 + 0.008 * Math.sin(time * 1.2))
      : R * (0.55 + 0.45 * prog) * (1 + 0.02 * Math.sin(time * 1.7)) * (1 - 0.06 * cd);
    var rings = SHP.rings && SHP.rings.length ? SHP.rings : [1];

    if (!OVERLAY) {
    // 外环：双线 + 刻度
    var r0 = rr * (rings[0] || 1);
    glowStroke(circlePath(r0, rotA), 6, 'rgba(0,201,194,.16)', alpha);
    glowStroke(circlePath(r0, rotA), 1.4, 'rgba(214,236,232,.85)', alpha);
    glowStroke(circlePath(r0 * 0.965, rotA), 0.9, 'rgba(214,236,232,.45)', alpha * 0.9);
    if (SHP.glyphs) {
      var gc = SHP.glyphs.count;
      if (gc >= 8) ringTicks(r0 * 0.972, Math.min(gc, 96), 5, rotA, alpha * 0.75);
      else runeRing(r0 * 0.90, rotB, alpha * 0.9);
    }
    if (SHP.runes) {
      glowStroke(circlePath(r0 * 0.90, rotB), 0.8, 'rgba(214,236,232,.3)', alpha * 0.7);
      runeRing(r0 * 0.877, rotB, alpha * 0.9);
    }

    // 星形
    if (SHP.star) {
      var sr = rr * (SHP.star.radius || 0.72);
      starPath(sr, SHP.star.points, SHP.star.skip, rotC, alpha * 0.95, 1.3);
      glowStroke(circlePath(sr, rotC), 5, 'rgba(0,201,194,.10)', alpha);
    }

    // 纹样：生命之花 / 曼陀罗
    if (SHP.flower) flowerShape(rr * 0.98, rotC, alpha * 0.95, 1.1);
    if (SHP.petals) petalRing(rr * 0.86, SHP.petals, rotC, alpha * 0.9);

    }

    // 扫掠光弧
    sweepArc(r0 * 0.985, rotA, alpha);

    // 内环
    for (var k = 1; k < rings.length; k++) {
      var rin = rr * rings[k];
      glowStroke(circlePath(rin, -rotB * (1.4 + k * 0.2)), 1, 'rgba(214,236,232,.55)', alpha * 0.85);
      glowStroke(circlePath(rin * 0.94, -rotB * (1.4 + k * 0.2)), 0.8, 'rgba(229,142,176,.55)', alpha * 0.6);
    }

    // 中心十字
    if (SHP.cross) crossMarks(rr * 0.34, rotB * 0.6, alpha * 0.55);

    // 中心核
    var corePulse = 0.5 + 0.5 * Math.sin(time * (2.2 + 3 * chg));
    var coreR = rr * (0.055 + 0.03 * corePulse) * (1 + 0.55 * chg);
    var cg = cx.createRadialGradient(0, 0, 0, 0, 0, Math.max(1, coreR * 4));
    cg.addColorStop(0, 'rgba(255,255,255,' + (0.95 * alpha) + ')');
    cg.addColorStop(0.28, 'rgba(150,240,230,' + (0.55 * alpha) + ')');
    cg.addColorStop(1, 'rgba(0,201,194,0)');
    cx.save();
    cx.globalCompositeOperation = 'lighter';
    cx.fillStyle = cg;
    cx.beginPath();
    cx.arc(0, 0, coreR * 4, 0, Math.PI * 2);
    cx.fill();
    cx.restore();

    // 粒子
    cx.save();
    cx.globalCompositeOperation = 'lighter';
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i];
      var pa = p.a + time * p.sp * (0.6 + 1.2 * spin);
      var pr = rr * p.r * (1 - 0.45 * chg * (0.5 + p.lift)) * (1 + 0.03 * Math.sin(time * 2 + p.ph));
      var pv = 0.35 + 0.45 * Math.sin(time * 3 + p.ph) * 0.5 + 0.2;
      cx.fillStyle = 'rgba(200,246,240,' + (clamp(pv, 0, 1) * 0.75 * alpha) + ')';
      cx.beginPath();
      cx.arc(Math.cos(pa) * pr, Math.sin(pa) * pr, p.sz * (perf.light ? 0.9 : 1), 0, Math.PI * 2);
      cx.fill();
    }
    cx.restore();

    // 爆发
    if (boom >= 0) {
      var kk = boom;
      var ringR = rr * (1 + 1.5 * ease(kk));
      cx.save();
      cx.globalCompositeOperation = 'lighter';
      cx.strokeStyle = 'rgba(255,240,246,' + (0.85 * (1 - kk)) + ')';
      cx.lineWidth = 3 * (1 - kk) + 0.6;
      cx.beginPath();
      cx.arc(0, 0, ringR, 0, Math.PI * 2);
      cx.stroke();
      cx.strokeStyle = 'rgba(0,201,194,' + (0.5 * (1 - kk)) + ')';
      cx.lineWidth = 8 * (1 - kk) + 1;
      cx.beginPath();
      cx.arc(0, 0, ringR * 0.92, 0, Math.PI * 2);
      cx.stroke();
      cx.restore();

      if (!TRANSPARENT) {
        cx.save();
        cx.fillStyle = 'rgba(255,255,255,' + (0.16 * Math.pow(1 - kk, 2)) + ')';
        cx.fillRect(-W / 2, -H / 2, W, H);
        cx.restore();
      }
    }

    cx.restore();
  }

  function loop(now) {
    if (!on) return;
    if (!t0) t0 = now;
    var el = (now - t0) / 1000 + seekT;
    var t = el % CYCLE;

    if (!perf.checked && el > 2) {
      var dt = (now - perf.t0) / 1000;
      perf.fps = perf.n / Math.max(dt, 0.001);
      perf.checked = true;
      if (perf.fps < 32) { perf.light = true; initParts(); }
    }
    perf.n++;

    draw(t);
    raf = requestAnimationFrame(loop);
  }

  function boot(a) {
    if (on) return;
    var opts = (a && typeof a === 'object') ? a : { start: a };
    cv = document.getElementById(opts.canvas || 'mgc');
    if (!cv) return;
    cx = cv.getContext('2d');
    if (!cx) return;
    TRANSPARENT = !!opts.transparent;
    OVERLAY = !!opts.overlay;
    if (opts.shape) setShape(opts.shape);
    seekT = (typeof opts.start === 'number') ? opts.start : 0;
    on = true;
    resize();
    initParts();
    perf.n = 0; perf.t0 = performance.now(); perf.checked = false;
    t0 = 0;
    raf = requestAnimationFrame(loop);
    window.addEventListener('resize', resize);
  }

  function stop() {
    if (!on) return;
    on = false;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    window.removeEventListener('resize', resize);
    if (cx) cx.clearRect(0, 0, W, H);
  }

  window.MagicCircle = { boot: boot, stop: stop, setShape: setShape };
})();
