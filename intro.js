// 首页开场：对焦 → 快门 → 气泡 → 标题逐字蹦出 → 标签落下 → 按钮弹出
(function () {
  var root = document.documentElement;
  var reveal = function () { root.classList.remove('intro'); };
  if (!root.classList.contains('intro')) return;
  if (!window.gsap) { reveal(); return; }

  var page = location.hash.slice(1) || 'home';
  if (page !== 'home') { reveal(); return; }

  // 把标题拆成单个字，保留换行
  var h1 = document.querySelector('#home .hero h1');
  if (h1 && !h1.dataset.split && window.ClaireI18n) {
    ClaireI18n.splitHero(h1, true);
  } else if (h1 && !h1.dataset.split) {
    h1.setAttribute('aria-label', h1.textContent);
    var html = '';
    h1.childNodes.forEach(function (n) {
      if (n.nodeType === 3) {
        html += Array.from(n.textContent).map(function (c) {
          return '<span class="ch" aria-hidden="true">' + c + '</span>';
        }).join('');
      } else if (n.nodeName === 'BR') {
        html += '<br>';
      }
    });
    h1.innerHTML = html;
    h1.dataset.split = '1';
  }

  var q = function (s) { return gsap.utils.toArray('#home ' + s); };
  var mm = gsap.matchMedia();

  mm.add('(prefers-reduced-motion: no-preference)', function () {
    var tl = gsap.timeline({
      defaults: { ease: 'power3.out' },
      onStart: reveal
    });

    tl.addLabel('focus', 0.1)
      .fromTo(q('.af-set'), { scale: 1.3, autoAlpha: 0 },
        { scale: 0.94, autoAlpha: 1, duration: 0.45 }, 'focus')
      .to(q('.af-set'), { scale: 1, duration: 0.25, ease: 'power2.inOut' })

      .addLabel('shutter', '+=0.08')
      .fromTo(q('.flash'), { autoAlpha: 0 }, { autoAlpha: 0.9, duration: 0.06, ease: 'none' }, 'shutter')
      .to(q('.flash'), { autoAlpha: 0, duration: 0.4, ease: 'power1.out' })
      .fromTo(q('.vf-frame'), { scale: 0.975 }, { scale: 1, duration: 0.45, ease: 'back.out(3)' }, 'shutter')

      .addLabel('bubble', 'shutter+=0.18')
      .fromTo(q('.bubble.pop'), { scale: 0, rotation: -16, autoAlpha: 0 },
        { scale: 1, rotation: -4, autoAlpha: 1, duration: 0.55, ease: 'back.out(2.4)' }, 'bubble')

      .addLabel('title', 'bubble+=0.15')
      .from(q('.hero h1 .ch'), {
        y: 46, autoAlpha: 0, scale: 0.6,
        rotation: function () { return gsap.utils.random(-14, 14); },
        duration: 0.5, ease: 'back.out(2)', stagger: 0.05
      }, 'title')

      .from(q('.hero-text .tags li'), {
        y: -28, autoAlpha: 0, duration: 0.6, ease: 'bounce.out', stagger: 0.06
      }, '-=0.2')

      .from(q('.hero-text .actions .btn'), {
        scale: 0.5, autoAlpha: 0, duration: 0.45, ease: 'back.out(2.6)', stagger: 0.1
      }, '-=0.35');

    // 保险：3 秒后若动画还没播完（比如页面在后台），直接跳到结尾
    setTimeout(function () { reveal(); if (tl.progress() < 1) tl.progress(1); }, 3000);
    return function () { reveal(); };
  });

  setTimeout(reveal, 3000);
})();
