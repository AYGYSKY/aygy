/* 回到顶端 —— 全站通用 */
(function () {
  function mount() {
    var b = document.createElement('button');
    b.className = 'to-top';
    b.type = 'button';
    b.setAttribute('aria-label', '回到顶端');
    b.innerHTML = '↑';
    document.body.appendChild(b);

    b.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    function update() {
      if (window.scrollY > 620) { b.classList.add('on'); }
      else { b.classList.remove('on'); }
    }
    window.addEventListener('scroll', update, { passive: true });
    update();
  }

  /* 顶部满幅图视差 —— 序章 / 防风共用 */
  function parallax() {
    var img = document.querySelector('.prologue img');
    if (!img) return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    document.addEventListener('mousemove', function (e) {
      var x = (e.clientX / window.innerWidth - 0.5) * -16;
      var y = (e.clientY / window.innerHeight - 0.5) * -12;
      img.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0) scale(1.05)';
    }, { passive: true });
  }


  /* 第三层之后：全站页脚多一行 */
  function l3foot() {
    try {
      if (localStorage.getItem('aygy.layer3.done') !== '1') return;
    } catch (e) { return; }
    var f = document.querySelector('footer');
    if (!f || f.querySelector('.l3foot')) return;
    var p = document.createElement('p');
    p.className = 'l3foot';
    p.textContent = '城里的人走了。';
    p.style.cssText = 'margin:16px 0 0;font-size:11px;letter-spacing:.2em;color:rgba(255,180,94,.55)';
    f.appendChild(p);
  }

  /* 指针暖光 —— 一团极淡的暖色光跟随指针 */
  function halo() {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (window.matchMedia && window.matchMedia('(hover: none)').matches) return;
    var d = document.createElement('div');
    d.id = 'halo';
    d.setAttribute('aria-hidden', 'true');
    document.body.appendChild(d);
    var tx = 0, ty = 0, cx = 0, cy = 0, on = false, raf = 0;
    function loop() {
      cx += (tx - cx) * 0.09;
      cy += (ty - cy) * 0.09;
      d.style.transform = 'translate3d(' + cx.toFixed(1) + 'px,' + cy.toFixed(1) + 'px,0)';
      raf = requestAnimationFrame(loop);
    }
    window.addEventListener('pointermove', function (e) {
      tx = e.clientX; ty = e.clientY;
      if (!on) {
        on = true; cx = tx; cy = ty;
        d.classList.add('on');
        raf = requestAnimationFrame(loop);
      }
    }, { passive: true });
    document.addEventListener('mouseleave', function () {
      on = false;
      d.classList.remove('on');
      cancelAnimationFrame(raf);
    });
  }

  /* 阅读进度 —— 顶部一条 2px 细线 */
  function progress() {
    var d = document.createElement('div');
    d.id = 'prog';
    d.setAttribute('aria-hidden', 'true');
    document.body.appendChild(d);
    var raf = 0;
    function upd() {
      raf = 0;
      var h = document.documentElement.scrollHeight - window.innerHeight;
      var p = h > 0 ? Math.min(1, Math.max(0, window.scrollY / h)) : 0;
      d.style.width = (p * 100).toFixed(2) + '%';
    }
    window.addEventListener('scroll', function () {
      if (!raf) raf = requestAnimationFrame(upd);
    }, { passive: true });
    window.addEventListener('resize', upd);
    upd();
  }

  /* 章节索引联动 —— 滚到哪一节，页边索引就点亮哪一条 */
  function railspy() {
    var rail = document.querySelector('.rail');
    if (!rail) return;
    var links = Array.prototype.slice.call(rail.querySelectorAll('a'));
    var items = links.map(function (a) {
      var id = a.getAttribute('href');
      var t = id && id.charAt(0) === '#' ? document.getElementById(id.slice(1)) : null;
      if (!t) return null;
      return { a: a, el: t };
    }).filter(Boolean);
    if (!items.length) return;
    items.sort(function (p, q) {
      return p.el.getBoundingClientRect().top - q.el.getBoundingClientRect().top;
    });
    var raf = 0;
    function upd() {
      raf = 0;
      var line = window.scrollY + window.innerHeight * 0.34;
      var at = -1;
      for (var i = 0; i < items.length; i++) {
        var top = items[i].el.getBoundingClientRect().top + window.scrollY;
        if (top <= line) at = i;
      }
      for (var j = 0; j < items.length; j++) {
        items[j].a.classList.toggle('on', j === at);
      }
    }
    window.addEventListener('scroll', function () {
      if (!raf) raf = requestAnimationFrame(upd);
    }, { passive: true });
    window.addEventListener('resize', upd);
    upd();
  }

  /* 卡片内图随指针微移 —— 悬停时画面有一点纵深 */
  function cardTilt() {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (window.matchMedia && window.matchMedia('(hover: none)').matches) return;
    var cards = document.querySelectorAll('.card');
    Array.prototype.forEach.call(cards, function (card) {
      var img = card.querySelector('img');
      if (!img) return;
      card.addEventListener('pointermove', function (e) {
        var r = card.getBoundingClientRect();
        var dx = (e.clientX - r.left) / r.width - 0.5;
        var dy = (e.clientY - r.top) / r.height - 0.5;
        img.style.translate = (dx * -12).toFixed(1) + 'px ' + (dy * -9).toFixed(1) + 'px';
      }, { passive: true });
      card.addEventListener('pointerleave', function () {
        img.style.translate = '0px 0px';
      });
    });
  }

  /* 彩蛋 —— 任意页面连打 aygy，一次星尘爆发 */
  function easter() {
    var buf = '', KEY = 'aygy';
    function burst() {
      if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      var c = document.createElement('canvas');
      c.id = 'starburst';
      document.body.appendChild(c);
      var dpr = Math.min(2, window.devicePixelRatio || 1);
      c.width = window.innerWidth * dpr;
      c.height = window.innerHeight * dpr;
      var g = c.getContext('2d');
      g.scale(dpr, dpr);
      var cx = window.innerWidth / 2, cy = window.innerHeight / 2;
      var cols = ['229,142,176', '143,134,201', '111,227,214', '234,231,225'];
      var ps = [];
      for (var i = 0; i < 96; i++) {
        var a = Math.random() * Math.PI * 2, sp = 1.5 + Math.random() * 6.8;
        ps.push({
          x: cx, y: cy,
          vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 0.7,
          r: 0.7 + Math.random() * 2.3,
          c: cols[i % cols.length]
        });
      }
      var t0 = 0;
      function frame(now) {
        if (!t0) t0 = now;
        var el = now - t0;
        var k = Math.max(0, 1 - el / 2300);
        g.clearRect(0, 0, window.innerWidth, window.innerHeight);
        for (var j = 0; j < ps.length; j++) {
          var p = ps[j];
          p.x += p.vx; p.y += p.vy;
          p.vy += 0.032; p.vx *= 0.996;
          g.beginPath();
          g.fillStyle = 'rgba(' + p.c + ',' + (k * 0.92).toFixed(3) + ')';
          g.arc(p.x, p.y, Math.max(0.2, p.r * k), 0, 6.284);
          g.fill();
        }
        if (el < 2350) requestAnimationFrame(frame);
        else c.parentNode && c.parentNode.removeChild(c);
      }
      requestAnimationFrame(frame);
      try { localStorage.setItem('aygy.egg', '1'); } catch (e) {}
    }
    document.addEventListener('keydown', function (e) {
      var t = e.target;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
      if (!e.key || e.key.length !== 1 || e.ctrlKey || e.metaKey || e.altKey) return;
      buf = (buf + e.key.toLowerCase()).slice(-8);
      if (buf.indexOf(KEY) >= 0) { buf = ''; burst(); }
    });
  }

  /* 滚动潮汐 —— 页脚那几行随滚动轻轻起伏 */
  function tide() {
    var f = document.querySelector('footer');
    if (!f) return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var kids = Array.prototype.slice.call(f.children);
    if (!kids.length) return;
    var raf = 0;
    function upd() {
      raf = 0;
      var r = f.getBoundingClientRect();
      var p = (window.innerHeight - r.top) / (window.innerHeight + r.height);
      for (var i = 0; i < kids.length; i++) {
        var off = Math.sin(p * 7 + i * 1.1) * 6;
        kids[i].style.translate = '0px ' + off.toFixed(2) + 'px';
      }
    }
    window.addEventListener('scroll', function () {
      if (!raf) raf = requestAnimationFrame(upd);
    }, { passive: true });
    window.addEventListener('resize', upd);
    upd();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function(){ mount(); parallax(); l3foot(); halo(); progress(); railspy(); cardTilt(); easter(); tide(); });
  } else {
    mount();
    parallax();
    l3foot();
    halo();
    progress();
    railspy();
    cardTilt();
    easter();
    tide();
  }
})();
