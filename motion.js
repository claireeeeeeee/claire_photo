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

      // 地图：从下方浮上来
      gsap.from('#home .home-map .mapbox', {
        y: 40, autoAlpha: 0, duration: 0.6, ease: 'power3.out',
        scrollTrigger: { trigger: '#home .home-map', start: 'top 82%', once: true }
      });
      // 套餐三行、服装道具一排：依次出现（内容由 app.js 异步生成）
      whenReady('#homePackages .hp-row', function () {
        gsap.from('#homePackages .hp-row', {
          x: -30, autoAlpha: 0, duration: 0.5, ease: 'power3.out', stagger: 0.12,
          scrollTrigger: { trigger: '#homePackages', start: 'top 85%', once: true }
        });
        gsap.from('#homeItems .hi', {
          y: 30, rotation: function (i) { return i % 2 ? 4 : -4; }, autoAlpha: 0,
          duration: 0.5, ease: 'back.out(1.8)', stagger: 0.07,
          scrollTrigger: { trigger: '#homeItems', start: 'top 88%', once: true }
        });
        ScrollTrigger.refresh();
      });

      // 关于我们：卡片依次上浮淡入（只动 transform / opacity，手机上不卡）
      whenReady('#aboutGrid .char', function () {
        gsap.from('#aboutGrid .char, #aboutGrid .gear-share', {
          y: 28, autoAlpha: 0, duration: 0.45, ease: 'power3.out', stagger: 0.1, force3D: true,
          clearProps: 'transform,opacity,visibility',
          scrollTrigger: { trigger: '#aboutGrid', start: 'top 85%', once: true }
        });
        ScrollTrigger.refresh();
      });
    },

    pricing: function () {
      // 套餐卡：依次出现
      whenReady('#packageList .pkg', function () {
        // 先藏起来，进入视口再出场（只在允许动画时会执行到这里）
        gsap.set('#packageList .pkg', { autoAlpha: 0 });
        ScrollTrigger.batch('#packageList .pkg', {
          start: 'top 88%',
          once: true,
          onEnter: function (cards) {
            gsap.fromTo(cards, { y: 36, autoAlpha: 0 },
              { y: 0, autoAlpha: 1, duration: 0.5, ease: 'power3.out', stagger: 0.12 });
          }
        });
        ScrollTrigger.refresh();
      });
    }
  };

  function setupActive() {
    var page = document.querySelector('.page.active');
    if (!page) return;
    var id = page.id;
    if (setups[id] && !done[id]) {
      done[id] = true;
      mm.add('(prefers-reduced-motion: no-preference)', setups[id]);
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
