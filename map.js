// 作品集地图：首页和作品集页各一份（每个 [data-map-root] 一个实例）
// 手绘地图（默认）和真实地图（Leaflet + OpenStreetMap）可切换，共用 data/albums.json 里的 spot 数据；访客的选择存在 localStorage
(function () {
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var spots = [], ready = false, roots = [];

  // 手绘地图的投影范围（奥克兰中区）
  var B = { west: 174.70, east: 174.87, north: -36.77, south: -36.92, w: 800, h: 560 };
  var project = function (lat, lng) {
    return { x: (lng - B.west) / (B.east - B.west) * B.w, y: (B.north - lat) / (B.north - B.south) * B.h };
  };
  var getKind = function () { try { return localStorage.getItem('mapKind') || 'drawn'; } catch (e) { return 'drawn'; } };
  var setKind = function (k) { try { localStorage.setItem('mapKind', k); } catch (e) {} };

  function groupSpots(albums) {
    var map = {};
    albums.filter(function (a) { return a.published !== false && a.spot; }).forEach(function (a) {
      var k = a.spot.name;
      if (!map[k]) map[k] = { name: a.spot.name, tag: a.spot.tag, address: a.spot.address || '', lat: a.spot.lat, lng: a.spot.lng, albums: [] };
      map[k].albums.push(a);
    });
    return Object.keys(map).map(function (k) { return map[k]; });
  }

  // ---------- 地址 → 选择地图 App ----------
  // 交给地图 App 的是「地点名 + 地址」，没有地址就用坐标
  function appLinks(s) {
    var q = s.address ? (s.address.indexOf(s.name) === 0 ? s.address : s.name + ', ' + s.address) : s.lat + ',' + s.lng;
    return {
      apple: 'https://maps.apple.com/?q=' + encodeURIComponent(s.name) + '&address=' + encodeURIComponent(s.address || '') + '&ll=' + s.lat + ',' + s.lng,
      google: 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(q),
      waze: 'https://waze.com/ul?ll=' + s.lat + ',' + s.lng + '&navigate=yes',
      text: s.address || q
    };
  }
  function navLinks(s, i) {
    return (s.address ? '<button type="button" class="addr-link" data-nav="' + i + '">📍 ' + esc(s.address) + '</button>' : '') +
      '<button type="button" class="btn outline nav-btn" data-nav="' + i + '">导航</button>';
  }

  var sheet = null, lastFocus = null;
  function buildSheet() {
    sheet = document.createElement('div');
    sheet.className = 'sheet-backdrop';
    sheet.hidden = true;
    sheet.innerHTML = '<div class="sheet" role="dialog" aria-modal="true" aria-labelledby="sheetTitle">' +
      '<p class="sheet-title" id="sheetTitle">用哪个地图打开</p><p class="sheet-addr"></p>' +
      '<div class="sheet-opts">' +
        '<a class="sheet-opt" data-app="apple" target="_blank" rel="noopener"><i class="dot" style="background:#3A8DFF"></i>Apple 地图</a>' +
        '<a class="sheet-opt" data-app="google" target="_blank" rel="noopener"><i class="dot" style="background:#34A853"></i>Google 地图</a>' +
        '<a class="sheet-opt" data-app="waze" target="_blank" rel="noopener"><i class="dot" style="background:#33CCFF"></i>Waze</a>' +
        '<button type="button" class="sheet-opt" data-copy><i class="dot" style="background:#FF6F9C"></i><span>复制地址</span></button>' +
      '</div><button type="button" class="sheet-cancel">取消</button></div>';
    document.body.appendChild(sheet);
    sheet.addEventListener('click', function (e) {
      if (e.target === sheet || e.target.closest('.sheet-cancel')) return closeSheet();
      var copy = e.target.closest('[data-copy]');
      if (copy) {
        var text = sheet.dataset.text, label = copy.querySelector('span');
        var done = function () { label.textContent = '已复制'; setTimeout(function () { label.textContent = '复制地址'; closeSheet(); }, 900); };
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, function () { fallbackCopy(text); done(); });
        else { fallbackCopy(text); done(); }
        return;
      }
      if (e.target.closest('[data-app]')) setTimeout(closeSheet, 150);
    });
    document.addEventListener('keydown', function (e) {
      if (!sheet || sheet.hidden) return;
      if (e.key === 'Escape') closeSheet();
      if (e.key === 'Tab') {   // 焦点留在面板里
        var f = sheet.querySelectorAll('a,button'), first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
  }
  function fallbackCopy(text) {
    var t = document.createElement('textarea'); t.value = text; t.style.position = 'fixed'; t.style.opacity = '0';
    document.body.appendChild(t); t.select(); try { document.execCommand('copy'); } catch (e) {} t.remove();
  }
  function openSheet(s) {
    if (!sheet) buildSheet();
    var l = appLinks(s);
    sheet.querySelector('.sheet-addr').textContent = !s.address ? s.name : (s.address.indexOf(s.name) === 0 ? s.address : s.name + ', ' + s.address);
    sheet.querySelector('[data-app="apple"]').href = l.apple;
    sheet.querySelector('[data-app="google"]').href = l.google;
    sheet.querySelector('[data-app="waze"]').href = l.waze;
    sheet.dataset.text = l.text;
    lastFocus = document.activeElement;
    sheet.hidden = false;
    void sheet.offsetWidth;            // 先显示再加 class，才有滑入动画
    sheet.classList.add('open');
    sheet.querySelector('.sheet-opt').focus({ preventScroll: true });
  }
  function closeSheet() {
    if (!sheet || sheet.hidden) return;
    sheet.classList.remove('open');
    var hide = function () { sheet.hidden = true; sheet.removeEventListener('transitionend', hide); };
    sheet.addEventListener('transitionend', hide);
    setTimeout(hide, 350);             // 没有过渡动画时（减少动态效果）也能关掉
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }

  function pinHTML(s, i) {
    return '<button type="button" class="pin" data-spot="' + i + '" aria-label="' + esc(s.name + ' ' + s.tag) + '"><span>' + esc(s.tag) + '</span></button>';
  }

  // ---------- 一个地图实例 ----------
  function Root(el) {
    this.el = el;
    this.page = el.closest('.page').id;
    this.linkOut = el.hasAttribute('data-link-portfolio');   // 首页：点相册跳到作品集
    this.real = el.querySelector('.map-real');
    this.drawn = el.querySelector('.map-drawn');
    this.panel = el.querySelector('.spot-panel');
    this.map = null; this.pts = []; this.userMoved = false; this.current = -1;
  }

  Root.prototype.select = function (i) {
    var self = this;
    this.current = i;
    this.el.querySelectorAll('.pin').forEach(function (p) { p.classList.toggle('on', +p.dataset.spot === i); });
    var s = spots[i];
    if (!s) { this.panel.classList.add('hidden'); return; }
    this.panel.innerHTML = '<div class="spot-head"><h3>' + esc(s.name) + '</h3><span class="spot-tag">' + esc(s.tag) + '</span></div>' +
      '<div class="spot-where">' + navLinks(s, i) + '</div>' +
      '<div class="three">' + s.albums.map(function (a) {
        var cover = a.cover ? '<div class="photo"><img loading="lazy" src="' + esc(a.cover) + '" alt="' + esc(a.title) + '"></div>' : '<div class="placeholder tone"></div>';
        return '<article class="tile" data-open="' + esc(a.id) + '" tabindex="0">' + cover + '<h3>' + esc(a.title) + '</h3><p>' + (a.images ? a.images.length : 0) + ' 张</p></article>';
      }).join('') + '</div>';
    this.panel.classList.remove('hidden');
    this.panel.querySelectorAll('[data-open]').forEach(function (t) {
      var open = function () {
        if (self.linkOut) {
          location.hash = '#portfolio';
          setTimeout(function () { if (window.showAlbum) window.showAlbum(t.dataset.open); }, 60);
        } else if (window.showAlbum) window.showAlbum(t.dataset.open);
      };
      t.onclick = open;
      t.onkeydown = function (e) { if (e.key === 'Enter') open(); };
    });
    if (window.gsap && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      gsap.fromTo(this.panel.querySelectorAll('.tile'), { y: 20, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.4, ease: 'power3.out', stagger: 0.08 });
    }
  };

  Root.prototype.buildDrawn = function () {
    this.drawn.innerHTML = drawnSVG() + spots.map(function (s, i) {
      var p = project(s.lat, s.lng);
      return '<div class="pin-at" style="left:' + (p.x / B.w * 100).toFixed(2) + '%;top:' + (p.y / B.h * 100).toFixed(2) + '%">' + pinHTML(s, i) + '</div>';
    }).join('');
  };

  Root.prototype.fit = function () {
    if (!this.map || this.userMoved) return;
    if (this.pts.length) this.map.fitBounds(this.pts, { paddingTopLeft: [50, 80], paddingBottomRight: [50, 50], maxZoom: 13 });
    else this.map.setView([-36.8485, 174.7633], 12);
  };

  Root.prototype.buildReal = function () {
    if (this.map || !window.L) return;
    var self = this;
    this.map = L.map(this.real, { scrollWheelZoom: false });
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
    }).addTo(this.map);
    this.real.addEventListener('pointerdown', function () { self.userMoved = true; });
    this.real.addEventListener('wheel', function () { self.userMoved = true; });
    spots.forEach(function (s, i) {
      var icon = L.divIcon({ className: 'pin-icon', html: pinHTML(s, i), iconSize: [0, 0] });
      L.marker([s.lat, s.lng], { icon: icon, keyboard: false })
        .bindPopup('<div class="pop"><b>' + esc(s.name) + '</b><div class="pop-nav">' + navLinks(s, i) + '</div></div>',
          { offset: [0, -44], maxWidth: 260 })
        .addTo(self.map);
      self.pts.push([s.lat, s.lng]);
    });
    this.fit();
    if (this.current >= 0) this.select(this.current);
  };

  Root.prototype.show = function (kind) {
    var self = this;
    this.el.querySelectorAll('[data-map]').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.map === kind); });
    this.real.classList.toggle('hidden', kind !== 'real');
    this.drawn.classList.toggle('hidden', kind !== 'drawn');
    if (kind === 'real') {
      this.buildReal();
      [0, 150, 500].forEach(function (t) { setTimeout(function () { if (self.map) { self.map.invalidateSize(); self.fit(); } }, t); });
    }
  };

  // ---------- 手绘地图（800×560，坐标按 project() 换算） ----------
  function drawnSVG() {
    var INK = '#24213A';
    var tree = function (x, y, r, fill) {
      return '<g><line x1="' + x + '" y1="' + (y + r) + '" x2="' + x + '" y2="' + (y + r + 6) + '" stroke="' + INK + '" stroke-width="2"/>' +
        '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + (fill || '#BFE6C8') + '" stroke="' + INK + '" stroke-width="2"/></g>';
    };
    var sakura = function (x, y) { return tree(x, y, 9, '#FFB8CF') + '<circle cx="' + (x - 3) + '" cy="' + (y - 2) + '" r="1.6" fill="#fff"/><circle cx="' + (x + 3) + '" cy="' + (y + 2) + '" r="1.6" fill="#fff"/>'; };
    var house = function (x, y, c) {
      return '<g stroke="' + INK + '" stroke-width="1.8" stroke-linejoin="round"><rect x="' + (x - 6) + '" y="' + y + '" width="12" height="9" fill="#fff"/>' +
        '<path d="M' + (x - 8) + ' ' + (y + 1) + ' L' + x + ' ' + (y - 7) + ' L' + (x + 8) + ' ' + (y + 1) + ' Z" fill="' + (c || '#FF9DBB') + '"/></g>';
    };
    var houses = function (list) { return list.map(function (h) { return house(h[0], h[1], h[2]); }).join(''); };
    var boat = function (x, y) {
      return '<g stroke="' + INK + '" stroke-width="1.8" stroke-linejoin="round"><path d="M' + (x - 12) + ' ' + y + ' L' + (x + 12) + ' ' + y + ' L' + (x + 8) + ' ' + (y + 6) + ' L' + (x - 8) + ' ' + (y + 6) + ' Z" fill="#fff"/>' +
        '<path d="M' + x + ' ' + (y - 20) + ' L' + x + ' ' + y + ' M' + x + ' ' + (y - 18) + ' L' + (x + 10) + ' ' + (y - 3) + ' L' + x + ' ' + (y - 3) + '" fill="#FF6F9C"/></g>';
    };
    var ferry = function (x, y) {
      return '<g stroke="' + INK + '" stroke-width="1.8" stroke-linejoin="round"><path d="M' + (x - 14) + ' ' + y + ' H' + (x + 14) + ' L' + (x + 10) + ' ' + (y + 7) + ' H' + (x - 10) + ' Z" fill="#fff"/>' +
        '<rect x="' + (x - 8) + '" y="' + (y - 7) + '" width="14" height="7" fill="#FFE27A"/></g>';
    };
    var gull = function (x, y) { return '<path d="M' + (x - 7) + ' ' + y + ' q3.5 -5 7 0 q3.5 -5 7 0" fill="none" stroke="' + INK + '" stroke-width="1.6" stroke-linecap="round"/>'; };
    var label = function (x, y, t, size, op) { return '<text x="' + x + '" y="' + y + '" font-size="' + (size || 13) + '"' + (op ? ' opacity="' + op + '"' : '') + '>' + t + '</text>'; };

    return '<svg viewBox="0 0 800 560" role="img" aria-label="奥克兰手绘地图">' +
      '<defs>' +
        '<pattern id="wave" width="36" height="22" patternUnits="userSpaceOnUse"><path d="M2 14 q4.5 -5 9 0 t9 0" fill="none" stroke="' + INK + '" stroke-width="1.2" opacity=".18"/></pattern>' +
        '<pattern id="ptone" width="6" height="6" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r=".9" fill="#2E8B57" opacity=".25"/></pattern>' +
      '</defs>' +
      // 海
      '<rect width="800" height="560" fill="#D6E4FF"/><rect width="800" height="560" fill="url(#wave)"/>' +
      // 渡轮航线
      '<g fill="none" stroke="' + INK + '" stroke-width="1.6" stroke-dasharray="5 6" opacity=".5">' +
        '<path d="M298 262 Q380 230 462 240"/><path d="M300 258 Q520 170 706 98"/><path d="M302 260 Q560 230 800 196"/></g>' +
      // 北岸
      '<path d="M0 0 H330 L335 40 L345 70 L390 110 L440 150 L490 180 L530 200 L520 222 L470 238 L430 228 L395 216 L350 206 L300 200 L250 206 L207 205 L170 195 L120 190 L60 195 L0 200 Z" fill="#FFFDF8" stroke="' + INK + '" stroke-width="2.5" stroke-linejoin="round"/>' +
      // 南岸（市区）
      '<path d="M0 560 H800 V306 L753 300 L690 290 L626 284 L600 290 L575 292 L540 280 L480 292 L452 300 L448 330 L432 336 L420 302 L390 290 L340 272 L298 262 L273 270 L240 258 L212 254 L180 250 L140 252 L100 262 L40 275 L0 280 Z" fill="#FFFDF8" stroke="' + INK + '" stroke-width="2.5" stroke-linejoin="round"/>' +
      // 朗伊托托岛
      '<path d="M690 96 L703 62 L733 36 L770 24 L800 28 V122 L760 118 L720 112 Z" fill="#E8F5EA" stroke="' + INK + '" stroke-width="2.5" stroke-linejoin="round"/>' +
      '<path d="M712 100 Q740 60 753 50 Q768 60 795 100" fill="#CFEBD5" stroke="' + INK + '" stroke-width="2"/>' +
      '<ellipse cx="753" cy="52" rx="7" ry="3" fill="#fff" stroke="' + INK + '" stroke-width="1.6"/>' +
      // 沙滩
      '<g fill="#FFEFB8" stroke="none"><path d="M600 290 L626 284 L690 290 L688 297 L626 291 L602 297 Z"/><path d="M336 40 L345 70 L360 84 L352 88 L338 72 L330 42 Z"/><path d="M700 292 L753 300 L752 307 L700 299 Z"/></g>' +
      // 普普克湖
      '<ellipse cx="300" cy="38" rx="20" ry="13" fill="#D6E4FF" stroke="' + INK + '" stroke-width="2"/>' +
      // 公园
      '<g stroke="' + INK + '" stroke-width="1.8"><ellipse cx="366" cy="340" rx="40" ry="26" fill="#E3F5E6"/><ellipse cx="322" cy="302" rx="16" ry="11" fill="#E3F5E6"/>' +
        '<ellipse cx="402" cy="472" rx="58" ry="36" fill="#E3F5E6"/><ellipse cx="301" cy="402" rx="34" ry="24" fill="#E3F5E6"/></g>' +
      '<g fill="url(#ptone)"><ellipse cx="366" cy="340" rx="40" ry="26"/><ellipse cx="402" cy="472" rx="58" ry="36"/><ellipse cx="301" cy="402" rx="34" ry="24"/></g>' +
      // 高速公路
      '<g fill="none" stroke-linecap="round" stroke-linejoin="round">' +
        '<path d="M196 0 L203 150 L207 205 M216 248 L252 292 L272 322 L345 372 L420 410 L500 470 L545 560 M272 322 L180 360 L0 425" stroke="' + INK + '" stroke-width="8"/>' +
        '<path d="M196 0 L203 150 L207 205 M216 248 L252 292 L272 322 L345 372 L420 410 L500 470 L545 560 M272 322 L180 360 L0 425" stroke="#FFE27A" stroke-width="4"/></g>' +
      // 海港大桥
      '<g stroke="' + INK + '" stroke-linejoin="round"><path d="M205 205 L218 250" stroke-width="7"/><path d="M205 205 L218 250" stroke="#FFE27A" stroke-width="3"/>' +
        '<path d="M206 212 Q196 228 214 244" fill="none" stroke-width="2.2"/><path d="M203 218 L210 216 M201 226 L209 225 M203 234 L211 234" stroke-width="1.4"/></g>' +
      // 天空塔
      '<g stroke="' + INK + '" stroke-width="2.2" stroke-linejoin="round"><path d="M289 300 L292 236 L295 300 Z" fill="#fff"/>' +
        '<ellipse cx="292" cy="250" rx="10" ry="5" fill="#FF9DBB"/><ellipse cx="292" cy="243" rx="6" ry="3" fill="#fff"/><line x1="292" y1="236" x2="292" y2="218" stroke-width="1.6"/></g>' +
      // 博物馆（Domain）
      '<g stroke="' + INK + '" stroke-width="1.8" fill="#fff"><path d="M354 330 L366 322 L378 330 Z"/><rect x="355" y="330" width="22" height="12"/>' +
        '<path d="M359 331 V341 M364 331 V341 M369 331 V341 M374 331 V341" stroke-width="1.2"/></g>' +
      // 伊甸山
      '<path d="M268 412 L290 386 L312 386 L334 412" fill="#CFEBD5" stroke="' + INK + '" stroke-width="2.2" stroke-linejoin="round"/>' +
      '<ellipse cx="301" cy="388" rx="10" ry="3.5" fill="#fff" stroke="' + INK + '" stroke-width="1.6"/>' +
      // 一树山
      '<path d="M362 492 Q391 452 420 492" fill="#CFEBD5" stroke="' + INK + '" stroke-width="2.2"/>' +
      '<path d="M389 472 L391 452 L393 472 Z" fill="#fff" stroke="' + INK + '" stroke-width="1.6"/>' +
      // Devonport 的两座小山
      '<path d="M446 232 Q456 206 468 232" fill="#CFEBD5" stroke="' + INK + '" stroke-width="2"/><path d="M512 214 Q524 192 534 212" fill="#CFEBD5" stroke="' + INK + '" stroke-width="2"/>' +
      // 树
      tree(350, 352, 6) + tree(382, 330, 6) + tree(316, 306, 5) + tree(80, 300, 6) + tree(140, 120, 7) + tree(250, 140, 6) + tree(600, 330, 6) + tree(680, 380, 7) +
      sakura(418, 470) + sakura(436, 482) + sakura(404, 486) +
      // 房子
      houses([[176, 302], [202, 296, '#FFE27A'], [228, 306], [470, 382, '#FFE27A'], [496, 390], [560, 470], [260, 150], [300, 160, '#FFE27A'], [120, 150], [560, 360], [640, 420, '#FFE27A'], [150, 508], [220, 520]]) +
      // 船和海鸥
      boat(250, 228) + boat(600, 210) + boat(110, 230) + ferry(380, 240) + ferry(560, 160) +
      gull(560, 70) + gull(578, 82) + gull(150, 236) + gull(640, 250) +
      // 指南针
      '<g transform="translate(740 500)" stroke="' + INK + '" stroke-width="1.8" stroke-linejoin="round"><circle r="26" fill="#fff"/>' +
        '<path d="M0 -22 L6 0 L0 22 L-6 0 Z" fill="#fff"/><path d="M0 -22 L6 0 L-6 0 Z" fill="#FF6F9C"/>' +
        '<text y="-30" text-anchor="middle" font-size="13" stroke="none" fill="' + INK + '">N</text></g>' +
      // 地名
      '<g font-family="ZCOOL KuaiLe, sans-serif" fill="' + INK + '">' +
        label(28, 70, 'North Shore', 18) + label(250, 104, 'Takapuna') + label(420, 260, 'Devonport') +
        label(178, 284, 'CBD', 16) + label(150, 328, 'Ponsonby') + label(100, 425, 'Grey Lynn') + label(462, 326, 'Parnell') +
        label(384, 370, 'Newmarket') + label(478, 415, 'Remuera') + label(636, 312, 'Mission Bay') + label(724, 330, 'St Heliers') +
        label(258, 440, 'Mt Eden') + label(364, 520, 'One Tree Hill') + label(36, 486, 'Mt Albert') +
        label(560, 236, 'Waitematā', 20, '.55') + label(708, 140, 'Rangitoto', 14, '.75') + label(282, 22, 'Pupuke', 11, '.7') +
      '</g></svg>';
  }

  // ---------- 事件 ----------
  var rootOf = function (el) { var r = el.closest('[data-map-root]'); return r && roots.filter(function (x) { return x.el === r; })[0]; };
  document.addEventListener('click', function (e) {
    var n = e.target.closest('[data-nav]');
    if (n) { e.preventDefault(); openSheet(spots[+n.dataset.nav]); return; }
    var p = e.target.closest('.pin');
    if (p) { var r = rootOf(p); if (r) r.select(+p.dataset.spot); return; }
    var b = e.target.closest('[data-map]');   // 手绘 / 真实 切换，两处地图同步
    if (b) { setKind(b.dataset.map); roots.forEach(function (r) { r.show(b.dataset.map); }); }
  });

  function onRoute() {
    if (!ready) return;
    var page = location.hash.slice(1) || 'home';
    roots.forEach(function (r) { if (r.page === page) r.show(getKind()); });
  }
  window.addEventListener('hashchange', function () { setTimeout(onRoute, 0); });

  fetch('data/albums.json', { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (albums) {
    spots = groupSpots(albums);
    roots = Array.prototype.map.call(document.querySelectorAll('[data-map-root]'), function (el) { return new Root(el); });
    roots.forEach(function (r) { r.buildDrawn(); });
    ready = true;
    onRoute();
  }).catch(function (e) { console.warn('map data', e); });
})();
