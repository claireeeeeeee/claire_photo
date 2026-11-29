// 滚动动画 + 小互动（首页开场在 intro-c.js）
(function () {
  if (!window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);

  var done = {};          // 每个页面只设置一次
  var mm = gsap.matchMedia();

  // 等异步生成的内容出现（套餐卡、角色卡由 app.js 渲染）
  function whenReady(sel, cb) {
    if (document.querySelector(sel)) return cb();
    var ob = new MutationObserver(function () {
      if (document.querySelector(sel)) { ob.disconnect(); cb(); }
    });
    ob.observe(document.body, { childList: true, subtree: true });
  }

  var setups = {
    home: function () {
      // 漫画格子：一格一格「啪」地出现，旁白框随后弹进来
      var cells = gsap.utils.toArray('#home .panels .cell');
      if (cells.length) {
        gsap.timeline({
          defaults: { ease: 'back.out(1.8)' },
          scrollTrigger: { trigger: '#home .panels', start: 'top 78%', once: true }
        })
          .from(cells, {
            scale: 0.82, autoAlpha: 0, duration: 0.5, stagger: 0.18,
            rotation: function (i) { return [-3, 2.5, -2][i % 3]; }
          })
          .from('#home .panels .cap', {
            scale: 0, autoAlpha: 0, duration: 0.35, ease: 'back.out(3)', stagger: 0.1
          }, '-=0.25');
      }

    }
  };


  // ---------- 所有页面统一：往下滑时内容依次慢慢浮上来 ----------
  var REVEAL = '.pagehead, .sec, p.lead, .home-map, .home-pkgs .hp-row, .home-items .hi, .chars > *, .series > h2, .pkg, .filters, .three > *, .detail, .panel, .banner, .svc-item, .rules > *, .dirs > *, .more';
  function reveal(page) {
    var els = gsap.utils.toArray(page.querySelectorAll(REVEAL)).filter(function (el) {
      return !el.closest('.panels, .hero, #albumDetail.hidden') && !el.dataset.revealed;
    });
    els = els.filter(function (el) { return !els.some(function (o) { return o !== el && o.contains(el); }); });
    if (!els.length) return;
    els.forEach(function (el) { el.dataset.revealed = '1'; });
    gsap.set(els, { autoAlpha: 0, y: 44 });
    ScrollTrigger.batch(els, {
      start: 'top 92%',
      once: true,
      onEnter: function (batch) {
        gsap.to(batch, { autoAlpha: 1, y: 0, duration: 0.8, ease: 'power3.out', stagger: 0.12, overwrite: true,
          clearProps: 'transform,opacity,visibility' });
      }
    });
  }

  function setupActive() {
    var page = document.querySelector('.page.active');
    if (!page) return;
    var id = page.id;
    if (!done[id]) {
      done[id] = true;
      mm.add('(prefers-reduced-motion: no-preference)', function () {
        if (setups[id]) setups[id]();
        // app.js 渲染完「关于我们」时，套餐、相册、服装也都已经渲染好了
        whenReady('#aboutGrid .char', function () { reveal(page); ScrollTrigger.refresh(); });
      });
    }
    ScrollTrigger.refresh();
  }

  // app.js 的路由在 hashchange 里切换页面；等它切完再设置
  window.addEventListener('hashchange', function () { requestAnimationFrame(setupActive); });
  requestAnimationFrame(setupActive);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { ScrollTrigger.refresh(); });

  // ---------- 小互动 ----------
  mm.add('(prefers-reduced-motion: no-preference) and (hover: hover)', function () {
    // 鼠标移到漫画格子上：对焦框出现
    var corners = '<div class="af-set hover-af" aria-hidden="true"><i class="af tl"></i><i class="af tr"></i><i class="af bl"></i><i class="af br"></i></div>';
    gsap.utils.toArray('#home .panels .cell').forEach(function (cell) {
      if (!cell.querySelector('.hover-af')) cell.insertAdjacentHTML('beforeend', corners);
      var af = cell.querySelector('.hover-af');
      gsap.set(af, { autoAlpha: 0 });
      var enter = function () {
        gsap.fromTo(af, { scale: 1.2, autoAlpha: 0 },
          { scale: 1, autoAlpha: 1, duration: 0.3, ease: 'back.out(2.5)', overwrite: true });
      };
      var leave = function () { gsap.to(af, { autoAlpha: 0, duration: 0.2, overwrite: true }); };
      cell.addEventListener('mouseenter', enter);
      cell.addEventListener('mouseleave', leave);
    });
    // 首页套餐行、服装道具：和「拍什么」一样，鼠标移上去对焦框弹出（它们是数据加载后才生成的，所以在外层监听）
    [['homePackages', '.hp-row', null], ['homeItems', '.hi', '.photo,.placeholder']].forEach(function (cfg) {
      var box = document.getElementById(cfg[0]);
      if (!box) return;
      box.addEventListener('mouseover', function (e) {
        var row = e.target.closest(cfg[1]);
        if (!row || row.contains(e.relatedTarget)) return;
        var host = cfg[2] ? row.querySelector(cfg[2]) : row;
        if (!host) return;
        if (!host.querySelector('.hover-af')) host.insertAdjacentHTML('beforeend', corners);
        gsap.fromTo(host.querySelector('.hover-af'), { scale: 1.12, autoAlpha: 0 },
          { scale: 1, autoAlpha: 1, duration: 0.3, ease: 'back.out(2.5)', overwrite: true });
      });
      box.addEventListener('mouseout', function (e) {
        var row = e.target.closest(cfg[1]);
        if (!row || row.contains(e.relatedTarget)) return;
        var af = row.querySelector('.hover-af');
        if (af) gsap.to(af, { autoAlpha: 0, duration: 0.2, overwrite: true });
      });
    });
  });


  // ---------- 点套餐卡：对焦选中 ----------
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var tapCorners = '<div class="af-set tap-af" aria-hidden="true"><i class="af tl"></i><i class="af tr"></i><i class="af bl"></i><i class="af br"></i></div><i class="pkg-flash" aria-hidden="true"></i>';
  document.addEventListener('click', function (e) {
    var card = e.target.closest('#packageList .pkg');
    if (!card) return;
    if (e.target.closest('.pick-btn')) return;
    // 对焦框只留在当前这张卡上（选中状态由 app.js 管）
    gsap.utils.toArray('#packageList .tap-af').forEach(function (old) {
      if (!card.contains(old)) { gsap.killTweensOf(old); gsap.to(old, { autoAlpha: 0, duration: 0.2 }); }
    });
    if (!card.querySelector('.tap-af')) card.insertAdjacentHTML('beforeend', tapCorners);
    var af = card.querySelector('.tap-af');
    var flash = card.querySelector('.pkg-flash');
    var btn = card.querySelector('.pick-btn');

    if (reduce.matches) { gsap.set(af, { autoAlpha: 1, scale: 1 }); return; }
    gsap.killTweensOf([af, flash, card]);
    gsap.timeline()
      .fromTo(af, { scale: 1.3, autoAlpha: 0 }, { scale: 0.94, autoAlpha: 1, duration: 0.3, ease: 'power3.out' })
      .to(af, { scale: 1, duration: 0.18, ease: 'power2.inOut' })
      .fromTo(flash, { autoAlpha: 0 }, { autoAlpha: 0.85, duration: 0.05, ease: 'none' }, '-=0.05')
      .to(flash, { autoAlpha: 0, duration: 0.35, ease: 'power1.out' })
      .fromTo(card, { scale: 0.98 }, { scale: 1, duration: 0.4, ease: 'back.out(3)' }, '<')
      .fromTo(btn, { scale: 0.6, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.35, ease: 'back.out(2.6)' }, '<0.1');
  });

  mm.add('(prefers-reduced-motion: no-preference)', function () {
    // 点按钮：像按快门一样缩一下
    document.addEventListener('pointerdown', function (e) {
      var btn = e.target.closest('.btn');
      if (!btn) return;
      gsap.fromTo(btn, { scale: 0.9 }, { scale: 1, duration: 0.4, ease: 'back.out(4)', overwrite: true });
    });
  });
})();
