import {createClient} from 'https://esm.sh/@supabase/supabase-js@2';
const cfg=window.CLAIRE_CONFIG||{};const connected=!!(cfg.supabaseUrl&&cfg.supabasePublishableKey);const sb=connected?createClient(cfg.supabaseUrl,cfg.supabasePublishableKey):null;
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];const safe=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));let albums=[],items=[],site={},selected=new Set(),activeEvent=null,admin=false,language='zh';const toast=s=>{const e=$('#toast');e.textContent=s;e.classList.add('show');setTimeout(()=>e.classList.remove('show'),2700)};
const fetchText=async p=>{try{const r=await fetch(p,{cache:'no-store'});return r.ok?await r.text():''}catch{return ''}};const fetchJSON=async p=>{try{let r=await fetch(p,{cache:'no-store'});if(!r.ok)throw Error(p);return await r.json()}catch(e){console.warn(e);return []}};
const STUDIO=new URLSearchParams(location.search).has('studio');document.body.classList.toggle('studio',STUDIO);
function setMenu(open,instant){const nav=$('#navlinks'),btn=$('#menuBtn');if(!nav||!btn)return;const was=nav.classList.contains('open');if(was===open&&!instant)return;btn.setAttribute('aria-expanded',String(open));btn.classList.toggle('on',open);const lb=btn.querySelector('.menu-label');if(lb)lb.textContent=open?'收起':'目录';const g=window.gsap,calm=!g||matchMedia('(prefers-reduced-motion: reduce)').matches||getComputedStyle(btn).display==='none';if(g)g.killTweensOf([nav,...nav.children]);if(open){nav.classList.add('open');if(!calm){g.fromTo(nav,{autoAlpha:0,y:-14,scale:.97},{autoAlpha:1,y:0,scale:1,duration:.32,ease:'back.out(1.8)',transformOrigin:'top right',clearProps:'transform,opacity,visibility'});g.from(nav.children,{autoAlpha:0,x:-12,duration:.26,stagger:.035,delay:.06,ease:'power2.out',clearProps:'transform,opacity,visibility'})}}else if(was){if(calm||instant){nav.classList.remove('open');if(g)g.set([nav,...nav.children],{clearProps:'all'})}else g.to(nav,{autoAlpha:0,y:-10,scale:.97,duration:.18,ease:'power2.in',transformOrigin:'top right',onComplete:()=>{nav.classList.remove('open');g.set(nav,{clearProps:'all'})}})}}
function route(){let name=location.hash.slice(1)||'home';if(!$('#'+name)?.classList.contains('page')||(name==='studio'&&!STUDIO))name='home';$$('.page').forEach(p=>p.classList.toggle('active',p.id===name));$$('#navlinks a[href^="#"]').forEach(a=>a.toggleAttribute('aria-current',a.getAttribute('href')==='#'+name));setMenu(false,true);window.scrollTo({top:0,left:0,behavior:'instant'})}window.addEventListener('hashchange',route);$('#menuBtn').onclick=()=>setMenu(!$('#navlinks').classList.contains('open'));document.addEventListener('click',e=>{if($('#navlinks').classList.contains('open')&&!e.target.closest('#navlinks,#menuBtn'))setMenu(false)});document.addEventListener('keydown',e=>{if(e.key==='Escape')setMenu(false)});$('#year').textContent=new Date().getFullYear();
const makePhoto=(path,label)=>path?`<div class="photo"><img loading="lazy" src="${safe(path)}" alt="${safe(label)}"></div>`:`<div class="placeholder">${safe(label)}</div>`;
function filters(root,values,cb){$(root).innerHTML=['全部',...new Set(values)].map((v,i)=>`<button class="filter ${i===0?'active':''}" data-value="${safe(v)}">${safe(v)}</button>`).join('');$$(root+' button').forEach(b=>b.onclick=()=>{$$(root+' button').forEach(x=>x.classList.remove('active'));b.classList.add('active');cb(b.dataset.value)})}
const albumTags=new Set();let curBy='全部';let favs=[];
// 首页收藏（只有工作台登录后能改）：Supabase hero_favorites，所有人可读
async function loadFavs(){if(!sb)return[];try{const {data,error}=await sb.from('hero_favorites').select('path').order('sort').order('created_at');return error?[]:(data||[]).map(r=>r.path)}catch{return[]}}
const canFav=()=>STUDIO&&!!sb;
async function toggleFav(path,btn){if(!admin){toast('先在工作台登录，才能收藏');location.hash='#studio';return}const on=favs.includes(path);btn.disabled=true;const {error}=on?await sb.from('hero_favorites').delete().eq('path',path):await sb.from('hero_favorites').insert({path,sort:Date.now()%2147483647});btn.disabled=false;if(error)return toast('没保存上：'+error.message);favs=on?favs.filter(p=>p!==path):[...favs,path];btn.classList.toggle('on',!on);btn.setAttribute('aria-pressed',String(!on));btn.textContent=on?'☆':'★';toast(on?'已取消收藏':'已收藏到首页轮播')}
// 摄影师：site.json photographers(id/mark/color)；相册 by，单张 photo_by 覆盖
const people=()=>(site.photographers||[]).filter(p=>p.id);const personOf=id=>people().find(p=>p.id===id);
const isMua=id=>{const q=personOf(id);return !!q&&/化妆/.test(q.role||'')&&!/摄影/.test(q.role||'')};const byVerb=id=>isMua(id)?'妆':'摄';
const byOf=(a,p)=>(a.photo_by||{})[p]||a.by;const albumBys=a=>[...new Set((a.images||[]).map(p=>byOf(a,p)).filter(Boolean))];
const byChip=(id,cls='by-chip')=>{const q=personOf(id);return q?`<span class="${cls}" style="--c:${safe(q.color||'var(--accent)')}"><i></i>${safe(q.mark||q.name)} ${byVerb(id)}</span>`:''};
function renderByFilter(){const box=$('#byFilter');if(!box)return;const ps=people().filter(q=>albums.some(a=>a.published!==false&&!a.spot&&albumBys(a).includes(q.id)));
if(ps.length<2&&curBy==='全部'){box.innerHTML='';return}
box.innerHTML=[{id:'全部',mark:'全部'},...ps].map(q=>`<button type="button" class="by-btn${curBy===q.id?' on':''}" data-by="${safe(q.id)}" aria-pressed="${curBy===q.id}"${q.color?` style="--c:${safe(q.color)}"`:''}>${q.color?'<i></i>':''}${safe(q.id==='全部'?'全部':q.mark)}</button>`).join('');
box.querySelectorAll('[data-by]').forEach(b=>b.onclick=()=>{curBy=b.dataset.by;renderByFilter();renderAlbums()})}
// 作品集标签：固定三组，筛选按这三组显示；每张图可用 photo_tags 单独标（没写就用相册 tags）
const TAG_GROUPS=[['类型',['Cos','写真','汉服','毕业照','情侣','妆面']],['场景',['室内','室外','漫展']],['风格',['日常感','氛围感','古风','抓拍','站姐视角']]];
const ATAG_ORDER=TAG_GROUPS.flatMap(g=>g[1]),tagRank=t=>{const i=ATAG_ORDER.indexOf(t);return i<0?99:i};
const aPics=a=>[a.cover,...(a.images||[])].filter((p,i,arr)=>p&&arr.indexOf(p)===i);
const pTags=(a,p)=>(a.photo_tags||{})[p]||a.tags||[];
const plainTags=(a,p)=>(p?[...pTags(a,p)]:[...new Set(aPics(a).length?aPics(a).flatMap(x=>pTags(a,x)):(a.tags||[]))]).sort((x,y)=>tagRank(x)-tagRank(y));
const aChar=(a,p)=>String((p&&(a.photo_character||{})[p])||a.character||'').split(/\s*·\s*/).filter(Boolean);
const aTags=(a,p)=>[...aChar(a,p),...plainTags(a,p)];const tagLis=(a,p)=>{const c=aChar(a,p);return aTags(a,p).map(t=>`<li${c.includes(t)?' class="hero-char"':''}>${safe(t)}</li>`).join('')};
const picMatch=(a,p)=>(!albumTags.size||pTags(a,p).some(t=>albumTags.has(t)))&&(curBy==='全部'||byOf(a,p)===curBy);
function renderAlbumTags(){const box=$('#albumTags');if(!box)return;const used=new Set(albums.filter(a=>a.published!==false&&!a.spot).flatMap(a=>plainTags(a)));
if(!used.size){box.innerHTML='';return}
const chip=t=>`<button type="button" class="tag-chip${albumTags.has(t)?' on':''}" data-atag="${safe(t)}" aria-pressed="${albumTags.has(t)}">${safe(t)}</button>`;
const rows=[...TAG_GROUPS,['其他',[...used].filter(t=>!ATAG_ORDER.includes(t))]].map(([g,ts])=>{const l=ts.filter(t=>used.has(t));return l.length?`<div class="tag-row"><span class="tag-filter-label">${g}</span>${l.map(chip).join('')}</div>`:''}).join('');
box.innerHTML=`${rows}${albumTags.size?'<button type="button" class="textbtn tag-clear" data-atag-clear>清除</button>':''}`;
box.querySelectorAll('[data-atag]').forEach(b=>b.onclick=()=>{const t=b.dataset.atag;albumTags.has(t)?albumTags.delete(t):albumTags.add(t);renderAlbumTags();renderAlbums()});
const c=box.querySelector('[data-atag-clear]');if(c)c.onclick=()=>{albumTags.clear();renderAlbumTags();renderAlbums()};syncToggle('albumTags',albumTags.size)}
// 相册里收藏的图排前面（按收藏顺序），其余保持原顺序；有收藏时封面也就是第一张收藏
const favFirst=l=>{const f=favs.filter(p=>l.includes(p));return [...f,...l.filter(p=>!f.includes(p))]};
const albumPagerHTML=a=>{const l=favFirst(aPics(a).filter(p=>picMatch(a,p)));if(!l.length)return makePhoto('',a.category||'PORTFOLIO');
const many=l.length>1,bys=l.map(p=>byOf(a,p)||'');return `<div class="album-pager" data-bys="${safe(bys.join('|'))}" data-paths="${safe(l.join('|'))}">${byChip(bys[0],'by-chip ap-by')}${canFav()?`<button type="button" class="ap-fav${favs.includes(l[0])?' on':''}" aria-label="收藏到首页轮播" aria-pressed="${favs.includes(l[0])}">${favs.includes(l[0])?'★':'☆'}</button>`:''}<div class="ap-track">${l.map((p,i)=>`<img src="${safe(p)}" alt="${safe(a.title)}"${i?' loading="lazy"':''}>`).join('')}</div>${many?`<button type="button" class="ap-btn prev" data-ap="-1" aria-label="上一张" hidden>‹</button><button type="button" class="ap-btn next" data-ap="1" aria-label="下一张">›</button><span class="ap-count">1/${l.length}</span>`:''}</div>`};
// 相册卡片翻页：箭头翻、手机左右滑；点箭头不打开相册
function albumPagers(){$$('#portfolioGrid .album-pager img').forEach(panWide);$$('#portfolioGrid .album-pager').forEach(pg=>{const tr=pg.querySelector('.ap-track'),n=tr.children.length;const paths=(pg.dataset.paths||'').split('|'),fb=pg.querySelector('.ap-fav');const favCur=()=>tr.clientWidth?Math.round(tr.scrollLeft/tr.clientWidth):0;
if(fb){fb.onclick=e=>{e.stopPropagation();toggleFav(paths[favCur()],fb)};const fsync=()=>{const on=favs.includes(paths[favCur()]);fb.classList.toggle('on',on);fb.setAttribute('aria-pressed',String(on));fb.textContent=on?'★':'☆'};tr.addEventListener('scroll',()=>requestAnimationFrame(fsync),{passive:true})}
if(n<2)return;
const prev=pg.querySelector('.prev'),next=pg.querySelector('.next'),cnt=pg.querySelector('.ap-count');
const cur=()=>tr.clientWidth?Math.round(tr.scrollLeft/tr.clientWidth):0;const bys=(pg.dataset.bys||'').split('|');const sync=()=>{const i=cur();const ch=pg.querySelector('.ap-by');if(ch&&bys[i]&&ch.dataset.id!==bys[i]){const q=personOf(bys[i]);if(q){ch.dataset.id=bys[i];ch.style.setProperty('--c',q.color||'');ch.innerHTML=`<i></i>${safe(q.mark||q.name)} ${byVerb(bys[i])}`}}cnt.textContent=`${i+1}/${n}`;prev.hidden=i<=0;next.hidden=i>=n-1};
tr.addEventListener('scroll',()=>requestAnimationFrame(sync),{passive:true});
pg.querySelectorAll('[data-ap]').forEach(b=>b.onclick=e=>{e.stopPropagation();const i=Math.max(0,Math.min(n-1,cur()+Number(b.dataset.ap)));tr.scrollTo({left:i*tr.clientWidth,behavior:calmMotion()?'auto':'smooth'})});sync()})}
// 横图放在竖卡片里：左右慢慢平移，整张都能看到（减少动态效果时不动）
function panWide(img){const go=()=>{if(img.naturalWidth>img.naturalHeight*1.05)img.classList.add('pan-wide')};img.complete&&img.naturalWidth?go():img.addEventListener('load',go,{once:true})}
const calmMotion=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
function renderAlbums(category='全部'){let list=albums.filter(a=>a.published!==false&&!a.spot&&(category==='全部'||a.category===category)&&(!aPics(a).length?(!albumTags.size&&curBy==='全部'):aPics(a).some(p=>picMatch(a,p))));$('#portfolioGrid').innerHTML=list.map(a=>`<article class="tile" data-album="${safe(a.id)}">${albumPagerHTML(a)}<h3>${safe(a.title)}${albumBys(a).map(id=>byChip(id,'by-chip by-title')).join('')}</h3><p>${safe(a.category)} · ${a.images?.length||0} 张</p>${aTags(a).length?`<ul class="tags album-tags">${tagLis(a)}</ul>`:''}</article>`).join('')||'<p>暂时还没有公开相册。</p>';albumPagers()}
function showAlbum(id){let a=albums.find(x=>x.id===id);if(!a)return;$('#albumDetail').classList.remove('hidden');$('#albumDetail').innerHTML=`<button class="btn outline" id="closeAlbum">收起</button><h2>${safe(a.title)}</h2>${aTags(a).length?`<ul class="tags album-tags">${tagLis(a)}</ul>`:''}${a.description?`<p>${safe(a.description)}</p>`:''}<div class="three">${(a.images?.length?a.images:['','','']).map((p,i)=>makePhoto(p,'PHOTO '+(i+1))).join('')}</div><button class="btn outline" id="referenceAlbum">把这个相册加入拍摄咨询</button>`;$('#closeAlbum').onclick=()=>$('#albumDetail').classList.add('hidden');$('#referenceAlbum').onclick=()=>{sessionStorage.setItem('claireAlbum',a.title);location.hash='#booking';toast('已加入参考相册')}}
function openItem(id){const a=items.find(x=>x.id===id);if(!a)return;closeItem(true);
const pics=(a.images&&a.images.length?a.images:[a.image]).filter(Boolean),shots=(a.shots||[]).filter(Boolean);
const facts=[['类型',a.type||a.subcategory],['颜色',a.color],['尺寸',a.size]].filter(f=>f[1]);
const el=document.createElement('div');el.className='item-modal';el.innerHTML=`<div class="im-card" role="dialog" aria-modal="true" aria-label="${safe(a.name)}">
<button type="button" class="im-close" aria-label="关闭">✕</button>
<div class="im-gallery"><div class="im-main">${pics.length?`<img src="${safe(pics[0])}" alt="${safe(a.name)}">`:'<div class="placeholder">实物</div>'}</div>
${pics.length>1?`<div class="im-thumbs">${pics.map((p,i)=>`<button type="button" class="im-thumb${i?'':' on'}" data-src="${safe(p)}" aria-label="第 ${i+1} 张"><img src="${safe(p)}" alt=""></button>`).join('')}</div>`:''}</div>
<div class="im-body"><span class="im-cat">${safe(a.category)}</span><h2>${safe(a.name)}</h2>${a.description?`<p class="im-desc">${safe(a.description)}</p>`:''}
${facts.length?`<dl class="im-facts">${facts.map(f=>`<div><dt>${f[0]}</dt><dd>${safe(f[1])}</dd></div>`).join('')}</dl>`:''}
${(a.suitable_for||[]).length?`<div class="im-fit"><h3>适合拍</h3><ul class="tags">${a.suitable_for.map(t=>`<li>${safe(t)}</li>`).join('')}</ul></div>`:''}
${shots.length?`<div class="im-shots"><h3>样片</h3><div class="im-shot-grid">${shots.map(p=>`<img src="${safe(p)}" alt="" loading="lazy">`).join('')}</div></div>`:a.shots_demo?`<div class="im-shots"><h3>样片</h3><div class="im-shot-grid">${Array.from({length:a.shots_demo},()=>'<div class="placeholder shot-demo"><span>示例</span></div>').join('')}</div></div>`:''}

<button type="button" class="btn dark im-pick" data-item="${safe(a.id)}">${selected.has(a.id)?'✓ 已加入':'＋ 加入购物车'}</button></div></div>`;
document.body.appendChild(el);document.body.classList.add('modal-open');
const main=el.querySelector('.im-main img');el.querySelectorAll('.im-thumb').forEach(t=>t.onclick=()=>{if(main)main.src=t.dataset.src;el.querySelectorAll('.im-thumb').forEach(x=>x.classList.toggle('on',x===t))});
el.querySelector('.im-close').onclick=()=>closeItem();el.onclick=e=>{if(e.target===el)closeItem()};
el.querySelector('.im-pick').onclick=e=>{const b=e.currentTarget;selected.has(a.id)?selected.delete(a.id):selected.add(a.id);localStorage.setItem('claire_selected',JSON.stringify([...selected]));b.textContent=selected.has(a.id)?'✓ 已加入':'＋ 加入购物车';renderItems(currentCategory);updateSelected()};
const g=window.gsap;if(g&&!matchMedia('(prefers-reduced-motion: reduce)').matches){g.fromTo(el,{autoAlpha:0},{autoAlpha:1,duration:.2});g.fromTo(el.querySelector('.im-card'),{y:40,scale:.96,autoAlpha:0},{y:0,scale:1,autoAlpha:1,duration:.4,ease:'back.out(1.6)',clearProps:'transform,opacity,visibility'})}
el.querySelector('.im-close').focus()}
function closeItem(now){const el=document.querySelector('.item-modal');if(!el)return;document.body.classList.remove('modal-open');const g=window.gsap;
if(now||!g||matchMedia('(prefers-reduced-motion: reduce)').matches){el.remove();return}g.to(el,{autoAlpha:0,duration:.18,onComplete:()=>el.remove()})}
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeItem()});
let currentCategory='全部';
const CAT_ORDER=['服装','饰品','道具'];const SUB_ORDER={'服装':['汉服','日常服装','裙装','上衣','套装','鞋袜'],'饰品':['头饰','头纱','假发','其他配饰'],'道具':['花束','灯光道具','氛围道具','生日道具','手持道具','布景']};let curSub='全部';const SUB_PLACEHOLDER={'服装':['汉服','日常服装']};
function renderSubFilters(cat){const box=$('#wardrobeSubFilters');if(!box)return;if(cat==='全部'){box.innerHTML='';box.classList.add('hidden');return}
const inCat=items.filter(i=>i.category===cat),order=SUB_ORDER[cat]||[],rank=s=>{const k=order.indexOf(s);return k<0?99:k};
const subs=[...new Set([...inCat.map(i=>i.subcategory).filter(Boolean),...(SUB_PLACEHOLDER[cat]||[])])].sort((a,b)=>rank(a)-rank(b));const was=box.classList.contains('hidden');
box.classList.remove('hidden');box.innerHTML=['全部',...subs].map(s=>`<button type="button" class="filter sub ${s===curSub?'active':''}" data-sub="${safe(s)}">${safe(s==='全部'?'全部'+cat:s)}<small>${s==='全部'?inCat.length:inCat.filter(i=>i.subcategory===s).length}</small></button>`).join('');
box.querySelectorAll('[data-sub]').forEach(b=>b.onclick=()=>{curSub=b.dataset.sub;renderSubFilters(cat);renderItems(cat)});
if(was&&window.gsap&&!matchMedia('(prefers-reduced-motion: reduce)').matches)gsap.from(box.children,{y:-10,autoAlpha:0,duration:.3,stagger:.04,ease:'power2.out',clearProps:'transform,opacity,visibility'})}
function syncToggle(id,n){const b=$(`[data-toggle="${id}"]`);if(!b)return;const c=b.querySelector('.ft-count');c.hidden=!n;c.textContent=n||''}
function setupToggles(){$$('[data-toggle]').forEach(b=>b.onclick=()=>{const box=document.getElementById(b.dataset.toggle);if(!box)return;const open=box.classList.contains('collapsed');
box.classList.toggle('collapsed',!open);b.setAttribute('aria-expanded',String(open));b.classList.toggle('on',open);
if(!open){if(b.dataset.toggle==='wardrobeTags'&&curTags.size){curTags.clear();renderTags();renderItems(currentCategory)}if(b.dataset.toggle==='albumTags'&&albumTags.size){albumTags.clear();renderAlbumTags();renderAlbums()}}
else if(window.gsap&&!matchMedia('(prefers-reduced-motion: reduce)').matches)gsap.from(box.children,{y:-8,autoAlpha:0,duration:.28,stagger:.03,ease:'power2.out',clearProps:'transform,opacity,visibility'})})}
// 首页取景框：作品集样片叠成一摞，最前面那张甩走、后面的一张张往前补上
function heroCarousel(){const f=$('#home .vf-frame');if(!f||f.dataset.slides)return;
const pools=albums.filter(a=>a.published!==false&&!a.spot&&(a.images||[]).length).map(a=>a.images.map(p=>[p,a.title,(a.photo_character||{})[p]?{...a,character:a.photo_character[p]}:a,byOf(a,p)]));const list=[];
const flat=new Map(pools.flat().map(e=>[e[0],e]));const fav=favs.map(p=>flat.get(p)).filter(Boolean);
// 首页轮播：只放我在工作台收藏的图（按收藏顺序）；还没有收藏时每个相册出第一张
if(fav.length)list.push(...fav);else pools.forEach(p=>{if(p[0])list.push(p[0])});if(!list.length)return;
f.dataset.slides='1';const ph=f.querySelector('.placeholder');const box=document.createElement('div');box.className='vf-slides';
box.innerHTML=list.map(([p,t],i)=>`<img src="${safe(p)}" alt="${safe(t)}"${i>2?' loading="lazy"':''}${i?'':' class="on"'}>`).join('');
ph?ph.replaceWith(box):f.prepend(box);const cnt=document.createElement('span');cnt.className='vf-count';cnt.setAttribute('aria-hidden','true');f.appendChild(cnt);
const imgs=[...box.children],N=imgs.length,pad=n=>String(n).padStart(2,'0'),calm=matchMedia('(prefers-reduced-motion: reduce)').matches,deck=!!window.gsap&&!calm;let k=0,timer,busy=false;
// 第 d 张（0 = 最前面）的位置：后面两张往上露一点边，再后面的藏起来
const POS=[{y:0,scale:1,rotation:0,autoAlpha:1},{y:-11,scale:.94,rotation:2.5,autoAlpha:1},{y:-21,scale:.88,rotation:-2.5,autoAlpha:1},{y:-21,scale:.88,rotation:-2.5,autoAlpha:0}];
const at=d=>POS[Math.min(d,3)],place=(anim)=>imgs.forEach((im,i)=>{const d=(i-k+N)%N;im.style.zIndex=N-d;anim?gsap.to(im,{...at(d),duration:.45,ease:'power3.out',delay:d*.04,overwrite:'auto'}):gsap.set(im,at(d))});
const label=()=>cnt.textContent=`${pad(k+1)}/${pad(N)}`;const tagBox=$('#home .hero-text .tags'),tagHTML=()=>(list[k][3]&&personOf(list[k][3])?`<li class="by-li">${byChip(list[k][3])}</li>`:'')+tagLis(list[k][2],list[k][0]);const setTags=anim=>{if(!tagBox)return;const html=tagHTML();if(!anim||!window.gsap||calm){tagBox.innerHTML=html;return}gsap.to(tagBox.children,{y:-8,autoAlpha:0,duration:.16,stagger:.02,ease:'power1.in',overwrite:true,onComplete:()=>{tagBox.innerHTML=html;gsap.from(tagBox.children,{y:-22,autoAlpha:0,duration:.5,ease:'bounce.out',stagger:.05})}})};
if(deck){box.classList.add('deck');place(false)}
const show=()=>{if(N<2||busy)return;const out=imgs[k];k=(k+1)%N;label();setTags(true);
if(!deck){out.classList.remove('on');imgs[k].classList.add('on');return}
busy=true;out.style.zIndex=N+1;gsap.to(f.querySelector('.af-set'),{keyframes:[{scale:1.05,duration:.12},{scale:1,duration:.3,ease:'back.out(3)'}]});
gsap.to(out,{xPercent:-34,y:26,rotation:-12,scale:1.03,autoAlpha:0,duration:.42,ease:'power2.in',onComplete:()=>{gsap.set(out,{xPercent:0,...at(N-1)});busy=false}});
imgs.forEach((im,i)=>{if(im!==out){const d=(i-k+N)%N;im.style.zIndex=N-d;gsap.to(im,{...at(d),duration:.5,ease:'power3.out',delay:.08+d*.06,overwrite:'auto'})}})};
label();
const tick=()=>{clearInterval(timer);if(calm||N<2)return;timer=setInterval(()=>{if(!document.hidden&&(location.hash.slice(1)||'home')==='home')show()},1700)};
setTags(false);f.addEventListener('click',()=>{show();tick()});f.style.cursor=N>1?'pointer':'';tick()}
// 首页「拍什么」：按标签把作品集照片分到格子里，各自轮播（错开时间）
function panelSlides(){const pub=albums.filter(a=>a.published!==false&&!a.spot&&a.category!=='妆面'&&(a.images||[]).length);
const isCos=(a,p)=>!!aChar(a,p).length||pTags(a,p).some(t=>/cos/i.test(t)),isLife=(a,p)=>!isCos(a,p)&&pTags(a,p).some(t=>/写真/.test(t));
const mix=lists=>{const pools=lists.map(l=>l.slice()),out=[];while(pools.some(p=>p.length))pools.forEach(p=>p.length&&out.push(p.shift()));return out};
const groups={p1:mix(pub.map(a=>a.images.filter(p=>isCos(a,p)))),p2:mix(pub.map(a=>a.images.filter(p=>isLife(a,p))))};const calm=calmMotion();
Object.entries(groups).forEach(([cls,list],n)=>{const ph=$(`#home .panels .${cls} .ph`);if(!ph||!list.length)return;
ph.classList.remove('tone');ph.classList.add('ph-slides');ph.innerHTML=list.map((p,i)=>`<img src="${safe(p)}" alt=""${i?' loading="lazy"':''}${i?'':' class="on"'}>`).join('');
const imgs=[...ph.children];if(imgs.length<2||calm)return;let k=0;
setTimeout(()=>setInterval(()=>{if(document.hidden||(location.hash.slice(1)||'home')!=='home')return;imgs[k].classList.remove('on');k=(k+1)%imgs.length;imgs[k].classList.add('on')},2800),n*1400)})}
const TAG_ORDER=['Cos','CP','团片','JK / Lolita / 汉服','日常写真','生日','毕业','情侣闺蜜','漫展'];const curTags=new Set();
function renderTags(){const box=$('#wardrobeTags');if(!box)return;const all=[...new Set(items.flatMap(i=>i.suitable_for||[]))].sort((a,b)=>{const x=TAG_ORDER.indexOf(a),y=TAG_ORDER.indexOf(b);return(x<0?99:x)-(y<0?99:y)});
box.innerHTML=`<span class="tag-filter-label">适合拍</span>${all.map(t=>`<button type="button" class="tag-chip${curTags.has(t)?' on':''}" data-tag="${safe(t)}" aria-pressed="${curTags.has(t)}">${safe(t)}</button>`).join('')}${curTags.size?'<button type="button" class="textbtn tag-clear" data-tag-clear>清除</button>':''}`;
box.querySelectorAll('[data-tag]').forEach(b=>b.onclick=()=>{const t=b.dataset.tag;curTags.has(t)?curTags.delete(t):curTags.add(t);renderTags();renderItems(currentCategory)});
const c=box.querySelector('[data-tag-clear]');if(c)c.onclick=()=>{curTags.clear();renderTags();renderItems(currentCategory)};syncToggle('wardrobeTags',curTags.size)}
function renderItems(category='全部'){currentCategory=category;let list=items.filter(a=>(category==='全部'||a.category===category)&&(category==='全部'||curSub==='全部'||a.subcategory===curSub)&&(!curTags.size||(a.suitable_for||[]).some(t=>curTags.has(t))));$('#wardrobeGrid').innerHTML=list.map(a=>`<article class="tile item">${itemPics(a)}<h3><button type="button" class="item-name" data-detail="${safe(a.id)}">${safe(a.name)}</button></h3>${a.size?`<p class="small muted">${safe(a.size)}</p>`:''}<div class="item-actions"><button type="button" class="btn outline" data-detail="${safe(a.id)}">查看详情</button><button class="btn outline" data-item="${safe(a.id)}">${selected.has(a.id)?'✓ 已加入':'＋ 加入购物车'}</button></div></article>`).join('')||`<p class="empty-note">${(SUB_PLACEHOLDER[category]||[]).includes(curSub)&&!items.some(i=>i.subcategory===curSub)?'整理中':'没有符合的道具'}</p>`;$$('#wardrobeGrid [data-detail]').forEach(b=>b.onclick=()=>openItem(b.dataset.detail));$$('#wardrobeGrid [data-shots]').forEach(b=>b.onclick=e=>{e.stopPropagation();openItem(b.dataset.shots);const s=document.querySelector('.item-modal .im-shots');if(s)s.scrollIntoView({block:'start'})});$$('.pic-cycle').forEach(f=>{const next=()=>{const l=JSON.parse(f.dataset.pics);const n=(+f.dataset.n+1)%l.length;f.dataset.n=n;const im=f.querySelector('img');if(im)im.src=l[n];f.querySelector('.pic-count').textContent=`${n+1}/${l.length}`};f.onclick=next;f.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();next()}}});$$('#wardrobeGrid [data-item]').forEach(b=>b.onclick=()=>{selected.has(b.dataset.item)?selected.delete(b.dataset.item):selected.add(b.dataset.item);localStorage.setItem('claire_selected',JSON.stringify([...selected]));renderItems(category);updateSelected()})}
function updateSelected(){$('#selectedItems').textContent=items.filter(i=>selected.has(i.id)).map(i=>i.name).join('、')||'暂未选择';renderCart()}
function renderCart(){const list=items.filter(i=>selected.has(i.id)),n=list.length,c=$('#cartCount'),fab=$('#cartBtn');if(!fab)return;
const was=+(c.textContent||0);c.textContent=n;fab.classList.toggle('empty',!n);
if(n!==was&&window.gsap&&!matchMedia('(prefers-reduced-motion: reduce)').matches)gsap.fromTo(fab,{scale:1.18},{scale:1,duration:.4,ease:'back.out(3)',clearProps:'transform'});
const box=$('#cartList');if(box)box.innerHTML=n?list.map(i=>{const p=(i.images&&i.images[0])||i.image;return `<li class="cart-row"><button type="button" class="cart-pic" data-detail="${safe(i.id)}">${p?`<img src="${safe(p)}" alt="">`:'<span class="placeholder"></span>'}</button><div class="cart-info"><button type="button" class="cart-name" data-detail="${safe(i.id)}">${safe(i.name)}</button>${i.size?`<span class="small muted">${safe(i.size)}</span>`:''}</div><button type="button" class="cart-del" data-del="${safe(i.id)}" aria-label="移除">✕</button></li>`}).join(''):'<li class="cart-empty">购物车是空的</li>';
const t=$('#cartTitle');if(t)t.textContent='已选道具';const sub=$('#cartSub');if(sub)sub.textContent=n?`${n} 件`:'';
$$('#cartList [data-del]').forEach(b=>b.onclick=()=>{selected.delete(b.dataset.del);localStorage.setItem('claire_selected',JSON.stringify([...selected]));renderItems(currentCategory);updateSelected()});
$$('#cartList [data-detail]').forEach(b=>b.onclick=()=>openItem(b.dataset.detail));
const go=$('#cartGo');if(go)go.disabled=!n}
function setCart(open){const d=$('#cartDrawer');if(!d)return;const g=window.gsap,calm=!g||matchMedia('(prefers-reduced-motion: reduce)').matches;
if(open){d.classList.remove('hidden');$('#cartBtn').setAttribute('aria-expanded','true');if(!calm){g.fromTo(d,{autoAlpha:0},{autoAlpha:1,duration:.2});g.fromTo('#cartDrawer .cart-panel',{xPercent:100},{xPercent:0,duration:.38,ease:'power3.out',clearProps:'transform'});g.from('#cartList .cart-row',{x:24,autoAlpha:0,duration:.3,stagger:.05,delay:.12,clearProps:'transform,opacity,visibility'})}}
else{$('#cartBtn').setAttribute('aria-expanded','false');if(calm||d.classList.contains('hidden')){d.classList.add('hidden');return}g.to('#cartDrawer .cart-panel',{xPercent:100,duration:.25,ease:'power2.in'});g.to(d,{autoAlpha:0,duration:.25,onComplete:()=>{d.classList.add('hidden');g.set([d,'#cartDrawer .cart-panel'],{clearProps:'all'})}})}}
{const fb=$('#cartBtn');if(fb)fb.onclick=()=>setCart(true);const d=$('#cartDrawer');if(d)d.onclick=e=>{if(e.target===d||e.target.closest('[data-cart-close]'))setCart(false)};const go=$('#cartGo');if(go)go.onclick=()=>{setCart(false);location.hash='#booking'};const cl=$('#cartClear');if(cl)cl.onclick=()=>{selected.clear();localStorage.setItem('claire_selected','[]');renderItems(currentCategory);updateSelected()};document.addEventListener('keydown',e=>{if(e.key==='Escape')setCart(false)})}
const styles=['清新自然','氛围感','电影感','明亮活泼','暗调情绪','梦幻唯美','故事感','还没想好'];$('#styleChips').innerHTML=styles.map(s=>`<button type="button" class="chip" data-style="${s}">${s}</button>`).join('').replace('<button type="button" class="chip" data-style="还没想好">','<button type="button" class="chip" data-style-other>其他风格</button><button type="button" class="chip" data-style="还没想好">');$$('[data-style]').forEach(b=>b.onclick=()=>b.classList.toggle('active'));{const ob=$('[data-style-other]'),oi=$('#styleOther');if(ob&&oi)ob.onclick=()=>{const on=ob.classList.toggle('active');oi.classList.toggle('hidden',!on);if(on)oi.focus()}}
{const ts=$('#enquiryForm [name=type]'),to=$('#typeOther');if(ts&&to)ts.onchange=()=>{const o=ts.value==='其他';to.classList.toggle('hidden',!o);if(o)to.focus()}}const CODES_KEY='xixi_codes';
const myCodes=()=>{try{return JSON.parse(localStorage.getItem(CODES_KEY)||'[]')}catch{return[]}};
const rememberCode=c=>{try{localStorage.setItem(CODES_KEY,JSON.stringify([c,...myCodes().filter(x=>x!==c)].slice(0,8)))}catch{}renderRecentCodes()};
function renderRecentCodes(){const box=$('#recentCodes');if(!box)return;const l=myCodes();box.innerHTML=l.length?`<span class="small muted">这台设备提交过</span>${l.map(c=>`<button type="button" class="chip" data-code="${safe(c)}">${safe(c)}</button>`).join('')}`:'';box.querySelectorAll('[data-code]').forEach(b=>b.onclick=()=>{$('#guestCode').value=b.dataset.code;$('#lookupBtn').click()})}
$('#enquiryForm').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);
 const styles=[...$$('[data-style].active').map(x=>x.dataset.style),$('[data-style-other]')?.classList.contains('active')?String(f.get('style_other')||'').trim():''].filter(Boolean);
 const enquiry={package:f.get('package'),type:f.get('type')==='其他'?(String(f.get('type_other')||'').trim()||'其他'):f.get('type'),styles,people:f.get('people'),date:f.get('date')||null,time:f.get('time'),location:f.get('location'),camera:f.get('camera')||'都可以',makeup:f.get('makeup')||'不需要',ride:f.get('ride')||'不需要',pickup:f.get('ride')&&f.get('ride')!=='不需要'?String(f.get('pickup')||'').trim():'',items:items.filter(i=>selected.has(i.id)).map(i=>i.name),album:sessionStorage.getItem('claireAlbum')||''};
 const contact=String(f.get('contact')||'').trim();if(!contact){toast('请留下联系方式');e.target.elements.contact.focus();return}const email=String(f.get('email')||'').trim();
 const btn=e.target.querySelector('[type=submit]');btn.disabled=true;
 if(editingCode){try{await guestCall('revise',{code:editingCode,enquiry,contact,email});const c=editingCode;stopEditing();toast('已保存修改');$('#guestCode').value=c;location.hash='#myshoot';await loadGuest(c)}catch(err){toast(err.message)}finally{btn.disabled=false}return}
 try{const r=await guestCall('enquire',{enquiry,contact,email});rememberCode(r.code);$('#enquiryCode').textContent=r.code;$('#enquiryNote').textContent=r.mailed?`回执已发到 ${email}，没收到看看垃圾箱`:'记好密钥，用它在「我的拍摄订单」看回复';$('#enquiryResult').classList.remove('hidden');confetti();$('#enquiryResult').scrollIntoView({behavior:'smooth',block:'center'})}
 catch(err){toast(err.message)}finally{btn.disabled=false}};
let editingCode=null;
function dropBar(){const x=$('#editingBar');if(x)x.parentNode.removeChild(x)}
function stopEditing(){editingCode=null;dropBar();const b=$('#enquiryForm [type=submit]');if(b)b.textContent='提交约拍单'}
function startEditing(e){const q=e.enquiry||{},f=$('#enquiryForm'),el=f.elements;editingCode=e.code;$('#enquiryResult').classList.add('hidden');
 setFlow(q.package,q.people);
 const types=[...el.type.options].map(o=>o.value);if(types.includes(q.type)){el.type.value=q.type;$('#typeOther').classList.add('hidden')}else{el.type.value='其他';el.type_other.value=q.type||'';$('#typeOther').classList.remove('hidden')}
 const known=$$('[data-style]').map(b=>b.dataset.style),styles=q.styles||[];$$('[data-style]').forEach(b=>b.classList.toggle('active',styles.includes(b.dataset.style)));
 const other=styles.filter(x=>!known.includes(x)).join('、');$('[data-style-other]')?.classList.toggle('active',!!other);$('#styleOther').classList.toggle('hidden',!other);el.style_other.value=other;
 el.date.value=q.date||'';el.time.value=q.time||el.time.value;el.location.value=q.location||el.location.value;window.__setCamera&&__setCamera(q.camera||'都可以');if(el.makeup){window.__setMakeup?__setMakeup(q.makeup||'不需要'):(el.makeup.value=q.makeup||'不需要');el.ride.value=q.ride||'不需要';el.pickup.value=q.pickup||'';window.__rideNote&&__rideNote()}el.contact.value=e.contact||'';el.email.value=e.email||'';
 selected=new Set(items.filter(i=>(q.items||[]).includes(i.name)).map(i=>i.id));try{localStorage.setItem('claire_selected',JSON.stringify([...selected]))}catch{}updateSelected();
 dropBar();f.insertAdjacentHTML('afterbegin',`<div id="editingBar" class="editing-bar">正在修改 <b>${safe(e.code)}</b><button type="button" class="textbtn" id="stopEdit">不改了</button></div>`);$('#stopEdit').onclick=()=>{stopEditing();location.hash='#myshoot'};
 f.querySelector('[type=submit]').textContent='保存修改';location.hash='#booking';if(el.date.value)$('#enquiryDate').onchange()}
$('#copyEnquiry').onclick=()=>navigator.clipboard.writeText($('#enquiryCode').textContent).then(()=>toast('密钥已复制'));
$('#openEnquiry').onclick=()=>{$('#guestCode').value=$('#enquiryCode').textContent;location.hash='#myshoot';$('#lookupBtn').click()};
function weatherSummary(d,i){const code=d.weather_code?.[i]??-1,rain=d.precipitation_probability_max?.[i]??0,wind=d.wind_speed_10m_max?.[i]??0,hi=d.temperature_2m_max?.[i],lo=d.temperature_2m_min?.[i];
const thunder=code>=95,wetCode=(code>=51&&code<=67)||(code>=80&&code<=82),snow=(code>=71&&code<=77)||code===85||code===86;
let sky='';if(thunder)sky='雷阵雨';else if(snow)sky='下雪';else if(rain>=70||(wetCode&&rain>=50))sky='下雨';else if(rain>=40||wetCode)sky='可能有雨';else if(code===45||code===48)sky='有雾';else if(code===0||code===1)sky='晴空万里';else if(code===2)sky='晴间多云';else if(code===3)sky='多云';else sky=rain<20?'天气不错':'多云';
const windy=wind>=40?'大风':wind>=28?'有风':'';const temp=hi!=null&&hi>=28?'很热':hi!=null&&hi<=12?'偏冷':'';
const parts=[sky];if(windy)parts.push(windy);if(temp&&!['下雨','雷阵雨','下雪'].includes(sky))parts.push(temp);
const bad=thunder||snow||sky==='下雨'||wind>=40,maybe=!bad&&(sky==='可能有雨'||windy||temp);
const tip=bad?'外景可能要改期，或换成室内':maybe?(sky==='可能有雨'?'外景可以拍，记得带伞':windy?'外景可以拍，头发和裙摆容易被吹乱':temp==='很热'?'外景可以拍，避开正午':'外景可以拍，记得多穿一点'):'很适合外景';
return{title:parts.join(' · '),tip,tone:bad?'bad':maybe?'maybe':'good'}}
// 手机上天气放在日期下面，电脑上放右边
function placeWeather(){const w=$('#weatherPanel'),d=$('#enquiryDate');if(!w||!d)return;const field=d.closest('.field'),side=$('.booking-layout');if(matchMedia('(max-width:950px)').matches){if(field.nextElementSibling!==w)field.after(w)}else if(w.parentNode!==side)side.appendChild(w)}
addEventListener('resize',placeWeather);
const isoLocal=d=>{let p=d.split('-').map(Number);return new Date(p[0],p[1]-1,p[2])};$('#enquiryDate').min=new Date().toLocaleDateString('en-CA');
function syncPicks(){const d=$('#enquiryDate');d&&d.closest('.date-pick')?.classList.toggle('empty',!d.value);const ts=$('#enquiryForm select[name=time]');$$('[data-time]').forEach(b=>b.classList.toggle('active',!!ts&&b.dataset.time===ts.value))}
{const tc=$('#timeChips'),ts=$('#enquiryForm select[name=time]');if(tc&&ts){tc.innerHTML=[...ts.options].map(o=>`<button type="button" class="chip" data-time="${safe(o.value)}">${safe(o.value)}</button>`).join('');$$('[data-time]').forEach(b=>b.onclick=()=>{ts.value=b.dataset.time;syncPicks()});syncPicks()}}
$('#enquiryDate').addEventListener('input',syncPicks);$('#enquiryDate').onchange=async()=>{syncPicks();const date=$('#enquiryDate').value;placeWeather();$('#weatherPanel')?.classList.toggle('hidden',!date);if(!date)return;let weekday=isoLocal(date).getDay();const w=$('#weather');w.textContent='正在查询天气…';try{let url=`https://api.open-meteo.com/v1/forecast?latitude=${cfg.weatherLatitude||-36.8485}&longitude=${cfg.weatherLongitude||174.7633}&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max&timezone=Pacific%2FAuckland&forecast_days=16`;let r=await fetch(url);if(!r.ok)throw Error();let j=await r.json(),idx=j.daily.time.indexOf(date);const sum=idx<0?null:weatherSummary(j.daily,idx);w.innerHTML=idx<0?'所选日期超出天气预报范围，暂时无法查询。':`<div class="wx-head wx-${sum.tone}">${safe(sum.title)}</div><p class="wx-tip">${safe(sum.tip)}</p><b>${safe(date)} · Auckland</b><br>🌡 ${j.daily.temperature_2m_min[idx]}–${j.daily.temperature_2m_max[idx]}°C<br>☂ 降雨概率 ${j.daily.precipitation_probability_max[idx]}%<br>🍃 最大风速 ${j.daily.wind_speed_10m_max[idx]} km/h`}catch{w.textContent='天气服务暂时不可用，请稍后重试。'}};
const demo={id:'demo',title:'月光主题 Cosplay（演示）',category:'Cosplay',start_at:'2026-11-07T14:00:00+13:00',end_at:'2026-11-07T16:00:00+13:00',location:'Auckland Domain',address:'Auckland, New Zealand',people:2,payment_note:'仅供演示',notes:'服装自备 · 请提前15分钟集合',status:'pending',version:1,feedback:[]};
function formatDate(s){return new Date(s).toLocaleString('zh-NZ',{dateStyle:'medium',timeStyle:'short',timeZone:'Pacific/Auckland'})}
async function guestCall(action,body){if(!connected)throw Error('尚未配置 Supabase');let r=await fetch(`${cfg.supabaseUrl}/functions/v1/${cfg.functionName||'shoot-access'}`,{method:'POST',headers:{'Content-Type':'application/json','apikey':cfg.supabasePublishableKey},body:JSON.stringify({action,...body})});let j=await r.json().catch(()=>({}));if(!r.ok)throw Error(j.error||'请求失败');return j}
const STATUS={new:'待回复',discussing:'沟通中',pending:'待你确认',confirmed:'已确认',completed:'已完成',cancelled:'已取消'};
const STUDIO_NAME='曦曦说神图有了';
async function loadGuest(code){let result=code.toUpperCase()==='DEMO-MOON-07'?{event:demo,feedback:[]}:await guestCall('lookup',{code});activeEvent={...result.event,feedback:result.feedback||[],code,demo:code.toUpperCase()==='DEMO-MOON-07'};if(!activeEvent.demo)rememberCode(code.toUpperCase());renderGuest()}
$('#lookupBtn').onclick=async()=>{let code=$('#guestCode').value.trim();if(!code)return toast('请输入密钥');try{await loadGuest(code);$('#guestMessage').textContent=''}catch(e){$('#guestPlan').classList.add('hidden');$('#guestMessage').textContent=e.message}};
$('#guestCode').onkeydown=e=>{if(e.key==='Enter')$('#lookupBtn').click()};
{const u=new URL(location.href),c=u.searchParams.get('code');if(c){u.searchParams.delete('code');history.replaceState(null,'',u.pathname+u.search+'#myshoot');setTimeout(()=>{$('#guestCode').value=c;location.hash='#myshoot';$('#lookupBtn').click()},0)}}
const planGrid=rows=>`<div class="plan-grid">${rows.map(([k,v])=>`<div><span>${k}</span><b>${safe(v||'待商量')}</b></div>`).join('')}</div>`;
const thread=(list,me)=>(list||[]).map(x=>{const st=x.author==='studio';return`<div class="msg ${st?'studio':'guest'}"><small>${st?(me==='studio'?'我们':STUDIO_NAME):(me==='studio'?'客人':'我')} · ${safe(x.created_at?formatDate(x.created_at):'')}</small><div>${safe(x.message)}</div></div>`}).join('')||'<p class="muted small">还没有留言</p>';
function renderGuest(){const e=activeEvent,q=e.enquiry||{};$('#guestPlan').classList.remove('hidden');
 const plan=e.start_at?[['日期与时间',`${formatDate(e.start_at)} — ${formatDate(e.end_at)}`],['地点',e.location],['集合地址',e.address],['价格 / 定金',e.payment_note],['拍摄备注',e.notes]]:[];
 const asked=e.source==='enquiry'?[['套餐',q.package],['拍摄类型',q.type],['喜欢的风格',(q.styles||[]).join('、')],['人数',q.people],['希望日期',q.date],['希望时间',q.time],['拍摄地点',q.location],...camRow(q),['妆造',q.makeup&&q.makeup!=='不需要'?q.makeup:''],['接送',rideText(q)],['服装道具',(q.items||[]).join('、')],['联系方式',e.contact]]:[['拍摄类型',e.category],['人数',e.people]];
 const canCancel=['new','discussing','pending'].includes(e.status);
 $('#guestPlan').innerHTML=`<h2>${safe(e.title)}</h2><span class="status s-${safe(e.status)}">${STATUS[e.status]||safe(e.status)}</span>
  ${e.status==='pending'?'<p class="small hint-pending">方案已经发给你了，看看没问题就确认</p>':''}
  ${plan.length?`<h3>拍摄方案</h3>${planGrid(plan)}`:''}
  <h3>${e.source==='enquiry'?'约拍单':'拍摄信息'}</h3>${planGrid(asked)}
  <div class="actions">
  ${e.source==='enquiry'&&['new','discussing'].includes(e.status)&&!e.demo?'<button class="btn outline" id="editEnquiry">修改约拍单</button>':''}${e.status==='pending'?'<button class="btn dark" id="confirmGuest">确认方案</button>':''}
  ${e.status==='confirmed'&&e.start_at?'<button class="btn outline" id="downloadICS">加到日历</button>':''}</div>
  ${canCancel?'<button class="textbtn cancel-link" id="cancelGuest">取消这张订单</button>':''}`;
 const refresh=async(msg)=>{await loadGuest(e.code);if(msg)toast(msg)};
 const ok=$('#confirmGuest');if(ok)ok.onclick=async()=>{if(!confirm('确认这个拍摄方案吗？'))return;if(e.demo){e.status='confirmed';renderGuest();return toast('演示确认不会保存')}try{await guestCall('confirm',{code:e.code,version:e.version});await refresh('已确认')}catch(err){toast(err.message)}};
 const cc=$('#cancelGuest');if(cc)cc.onclick=async()=>{const reason=prompt('确定取消吗？可以写一下原因（可不填）');if(reason===null)return;if(e.demo){e.status='cancelled';renderGuest();return}try{await guestCall('cancel',{code:e.code,reason});await refresh('订单已取消')}catch(err){toast(err.message)}};
 const ed=$('#editEnquiry');if(ed)ed.onclick=()=>startEditing(e);
 const ics=$('#downloadICS');if(ics)ics.onclick=()=>downloadICS(e)}
function escapeICS(s){return String(s||'').replace(/\\/g,'\\\\').replace(/\r?\n/g,'\\n').replace(/,/g,'\\,').replace(/;/g,'\\;')};const icsUTC=d=>new Date(d).toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'');function downloadICS(e){if(e.status!=='confirmed')return;let desc=`类型：${e.category||''}\n人数：${e.people||''}\n地址：${e.address||''}\n费用备注：${e.payment_note||''}\n拍摄说明：${e.notes||''}`;let text=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//XIXI//Shooting Plan//ZH','CALSCALE:GREGORIAN','BEGIN:VEVENT',`UID:${e.id}@claire-photography`,`DTSTAMP:${icsUTC(new Date())}`,`DTSTART:${icsUTC(e.start_at)}`,`DTEND:${icsUTC(e.end_at)}`,`SUMMARY:${escapeICS(e.title)}`,`LOCATION:${escapeICS([e.location,e.address].filter(Boolean).join(' · '))}`,`DESCRIPTION:${escapeICS(desc)}`,`SEQUENCE:${Math.max(0,(e.version||1)-1)}`,'END:VEVENT','END:VCALENDAR'].join('\r\n')+'\r\n';let blob=new Blob([text],{type:'text/calendar;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='xixi-photoshoot.ics';a.click();setTimeout(()=>URL.revokeObjectURL(url),500)}
$('#connectionStatus').textContent=connected?'':'未配置 Supabase';
async function authState(){if(!sb)return;const {data:{session}}=await sb.auth.getSession();admin=!!session;$('#adminArea').classList.toggle('hidden',!admin);$('#loginBtn').classList.toggle('hidden',admin);$('#logoutBtn').classList.toggle('hidden',!admin);if(STUDIO&&$('#portfolioGrid'))renderAlbums();if(admin){await listEvents();startPolling()}};$('#loginBtn').onclick=async()=>{if(!sb)return toast('请先配置 Supabase');if('Notification' in window&&Notification.permission==='default')Notification.requestPermission();const {error}=await sb.auth.signInWithPassword({email:$('#adminEmail').value,password:$('#adminPassword').value});$('#adminMessage').textContent=error?error.message:'登录成功';if(!error)authState()};$('#logoutBtn').onclick=async()=>{await sb.auth.signOut();authState()};
const codeWords=['MOON','STORY','BLOSSOM','SAKURA','LIGHT','DREAM','OCEAN','MEMORY','STAR','LUNA'];$('#suggestCodes').onclick=()=>{let seed=$('#eventForm [name=title]').value.toUpperCase().replace(/[^A-Z0-9]+/g,'').slice(0,12);let random=()=>crypto.getRandomValues(new Uint8Array(3)).reduce((s,n)=>s+'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[n%32],'');let options=Array.from({length:4},(_,i)=>`${seed||codeWords[Math.floor(Math.random()*codeWords.length)]}-${random()}`);$('#codeSuggestions').innerHTML=options.map(c=>`<button type="button" class="chip">${c}</button>`).join('');$$('#codeSuggestions button').forEach(b=>b.onclick=()=>{$('#eventCode').value=b.textContent;toast('已选择暗号')});$('#eventCode').value=options[0]};
const eventForm=$('#eventForm');$('#clearEvent').onclick=()=>{eventForm.reset();eventForm.elements.id.value='';$('#codeSuggestions').innerHTML=''};eventForm.onsubmit=async ev=>{ev.preventDefault();if(!sb)return toast('请配置 Supabase');let f=new FormData(eventForm),start=f.get('start'),end=f.get('end');if(new Date(end)<=new Date(start))return toast('结束时间必须晚于开始时间');let id=f.get('id'),code=String(f.get('code')||'').trim().toUpperCase();if(!id&&!code)return toast('新建拍摄要设置密钥');if(code&&!/^[A-Z0-9-]{6,48}$/.test(code))return toast('密钥请用6–48位英文字母、数字或连字符');let record={title:f.get('title'),category:f.get('category'),start_at:new Date(start).toISOString(),end_at:new Date(end).toISOString(),location:f.get('location'),address:f.get('address'),people:pkgPeople(f.get('package'),f.get('people')),payment_note:f.get('payment_note'),notes:f.get('notes'),status:'pending'};try{let {data:{session}}=await sb.auth.getSession();let r=await fetch(`${cfg.supabaseUrl}/functions/v1/${cfg.functionName||'shoot-access'}`,{method:'POST',headers:{'Content-Type':'application/json',apikey:cfg.supabasePublishableKey,Authorization:`Bearer ${session.access_token}`},body:JSON.stringify({action:'save',id:id||null,code,record})});let out=await r.json();if(!r.ok)throw Error(out.error||'保存失败');toast(id?'方案已发给客人确认':'已保存，把密钥发给客人');$('#clearEvent').click();await listEvents()}catch(e){toast(e.message)}};
const RANK={new:0,discussing:1,pending:2,confirmed:3,completed:4,cancelled:5};
async function listEvents(){if(!sb)return;let {data,error}=await sb.from('shoots').select('id,title,category,start_at,end_at,location,address,people,payment_note,notes,status,version,created_at,source,contact,enquiry,studio_unread,email').order('created_at',{ascending:false});if(error){$('#eventList').textContent=error.message;return}
 data=(data||[]).sort((a,b)=>(b.studio_unread-a.studio_unread)||((RANK[a.status]??9)-(RANK[b.status]??9))||(new Date(b.created_at)-new Date(a.created_at)));
 setBadge(data.filter(e=>e.studio_unread).length);
 $('#eventList').innerHTML=data.map(e=>{const q=e.enquiry||{},when=e.start_at?formatDate(e.start_at):(q.date?`希望 ${q.date} ${q.time||''}`:'时间待定');
  const sum=e.source==='enquiry'?[q.package,(q.styles||[]).join('、'),q.location,camText(q),q.makeup&&q.makeup!=='不需要'?q.makeup:'',q.ride&&q.ride!=='不需要'?'接送':'',(q.items||[]).length?`道具 ${q.items.length} 件`:''].filter(Boolean).join(' · '):(e.location||'地点待定');
  return`<div class="event-card ${e.studio_unread?'unread':''}" data-card="${e.id}"><b>${safe(e.title)}</b> <span class="status s-${safe(e.status)}">${STATUS[e.status]||safe(e.status)}</span>${e.studio_unread?' <span class="new-dot">新</span>':''}
  <p class="small muted">${safe(when)}${e.contact?` · 联系 <b class="contact">${safe(e.contact)}</b>`:''}${e.email?` · ${safe(e.email)}`:''} · ${e.source==='enquiry'?'约拍单':'工作台创建'} ${safe(formatDate(e.created_at))}</p>${sum?`<p class="small">${safe(sum)}</p>`:''}
  <div class="actions"><button class="btn outline" data-open="${e.id}">详情和留言</button><button class="btn outline" data-edit="${e.id}">${e.start_at?'改方案':'发方案'}</button>
  ${e.status==='new'?`<button class="btn outline" data-st="discussing" data-id="${e.id}">标为沟通中</button>`:''}
  ${e.status==='confirmed'?`<button class="btn outline" data-st="completed" data-id="${e.id}">已完成</button>`:''}
  ${!['cancelled','completed'].includes(e.status)?`<button class="btn outline" data-st="cancelled" data-id="${e.id}">取消</button>`:''}
  ${e.status==='confirmed'&&e.start_at?`<button class="btn outline" data-ics="${e.id}">ICS</button>`:''}</div><div class="studio-thread hidden" id="thread-${e.id}"></div></div>`}).join('')||'<p class="muted">还没有订单。</p>';
 $$('[data-open]').forEach(b=>b.onclick=()=>openThread(data.find(x=>x.id===b.dataset.open)));
 $$('[data-edit]').forEach(b=>b.onclick=()=>{let e=data.find(x=>x.id===b.dataset.edit),q=e.enquiry||{};eventForm.elements.id.value=e.id;for(let k of ['title','category','location','address','people','payment_note','notes'])eventForm.elements[k].value=e[k]||'';
  if(!e.notes&&e.source==='enquiry')eventForm.elements.notes.value=[q.styles?.length?'风格：'+q.styles.join('、'):'',q.items?.length?'服装道具：'+q.items.join('、'):''].filter(Boolean).join('\n');
  const loc=d=>new Date(d).toLocaleString('sv-SE',{timeZone:'Pacific/Auckland'}).slice(0,16).replace(' ','T');eventForm.elements.start.value=e.start_at?loc(e.start_at):(q.date?q.date+'T10:00':'');eventForm.elements.end.value=e.end_at?loc(e.end_at):(q.date?q.date+'T12:00':'');
  eventForm.elements.code.value='';toast('密钥不填就保持原来的');eventForm.scrollIntoView({behavior:'smooth'})});
 $$('[data-st]').forEach(b=>b.onclick=async()=>{const st=b.dataset.st;if(st==='cancelled'&&!confirm('确定取消这张订单？'))return;let {error}=await sb.from('shoots').update({status:st}).eq('id',b.dataset.id);toast(error?.message||STATUS[st]);listEvents()});
 $$('[data-ics]').forEach(b=>b.onclick=()=>downloadICS(data.find(x=>x.id===b.dataset.ics)))}
async function studioCall(action,body){const {data:{session}}=await sb.auth.getSession();let r=await fetch(`${cfg.supabaseUrl}/functions/v1/${cfg.functionName||'shoot-access'}`,{method:'POST',headers:{'Content-Type':'application/json',apikey:cfg.supabasePublishableKey,Authorization:`Bearer ${session?.access_token||''}`},body:JSON.stringify({action,...body})});let j=await r.json().catch(()=>({}));if(!r.ok)throw Error(j.error||'请求失败');return j}
async function openThread(e){const box=$(`#thread-${e.id}`);if(!box)return;if(!box.classList.contains('hidden')){box.classList.add('hidden');return}box.classList.remove('hidden');box.innerHTML='<p class="small muted">加载中…</p>';
 if(e.studio_unread){await sb.from('shoots').update({studio_unread:false}).eq('id',e.id);e.studio_unread=false;box.closest('.event-card')?.classList.remove('unread');box.closest('.event-card')?.querySelector('.new-dot')?.remove();pollStudio()}
 const q=e.enquiry||{};let {data:rows,error}=await sb.from('shoot_feedback').select('message,created_at,author').eq('shoot_id',e.id).order('created_at',{ascending:true});
 box.innerHTML=`${e.source==='enquiry'?planGrid([['套餐',q.package],['拍摄类型',q.type],['喜欢的风格',(q.styles||[]).join('、')],['人数',q.people],['希望日期',q.date],['希望时间',q.time],['拍摄地点',q.location],...camRow(q),['妆造',q.makeup&&q.makeup!=='不需要'?q.makeup:''],['接送',rideText(q)],['服装道具',(q.items||[]).join('、')],['参考相册',q.album],['联系方式',e.contact],['邮箱',e.email]]):''}
  <div class="thread">${error?safe(error.message):thread(rows,'studio')}</div><textarea rows="3" id="reply-${e.id}" placeholder="回复客人"></textarea><div class="actions"><button class="btn dark" data-reply="${e.id}">回复</button></div>`;
 box.querySelector('[data-reply]').onclick=async()=>{const t=$(`#reply-${e.id}`),message=t.value.trim();if(!message)return toast('请填写回复');try{await studioCall('reply',{id:e.id,message})}catch(err){return toast(err.message)}toast(e.email?'已回复，邮件已发给客人':'已回复');await listEvents();openThread({...e,status:e.status==='new'?'discussing':e.status,studio_unread:false})}}
// 新单提醒：登录后每分钟查一次未读（新约拍单、客人留言、确认、取消）
let unreadSeen=-1,pollTimer=null;const baseTitle=document.title;
function setBadge(n){const a=$('#navlinks a[href="#studio"]');if(a){let b=a.querySelector('.nav-badge');if(!b){b=document.createElement('b');b.className='nav-badge';a.appendChild(b)}b.textContent=n;b.hidden=!n}document.title=(n?`(${n}) `:'')+baseTitle}
async function pollStudio(){if(!admin||!sb)return;let {data,error}=await sb.from('shoots').select('id').eq('studio_unread',true);if(error)return;const n=(data||[]).length;setBadge(n);
 if(unreadSeen<0){if(n)toast(`有 ${n} 张订单有新消息`)}else if(n>unreadSeen){toast(`来了 ${n-unreadSeen} 条新消息`);if(document.hidden&&'Notification' in window&&Notification.permission==='granted')new Notification(STUDIO_NAME,{body:`有 ${n} 张订单有新消息`,tag:'xixi-studio'});if(location.hash==='#studio')listEvents()}
 unreadSeen=n}
function startPolling(){if(pollTimer)return;pollStudio();pollTimer=setInterval(pollStudio,60000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)pollStudio()})}
$('#langBtn').onclick=()=>{if(window.ClaireI18n)ClaireI18n.toggle()};
async function init(){[albums,items,site,favs]=await Promise.all([...['data/albums.json','data/items.json','data/site.json'].map(fetchJSON),loadFavs()]);try{selected=new Set(JSON.parse(localStorage.getItem('claire_selected')||'[]'))}catch{}if(window.ClaireI18n)ClaireI18n.add(Object.fromEntries(items.flatMap(i=>['name','description','subcategory','type','color','size'].map(k=>[i[k],i[k+'_en']])).filter(p=>p[0]&&p[1])));filters('#wardrobeFilters',items.map(a=>a.category).sort((a,b)=>(CAT_ORDER.indexOf(a)+1||99)-(CAT_ORDER.indexOf(b)+1||99)),c=>{curSub='全部';renderSubFilters(c);renderItems(c)});renderTags();renderByFilter();renderAlbums();renderAlbumTags();renderItems();setupToggles();heroCarousel();panelSlides();renderSite();renderHome();updateSelected();renderRecentCodes();route();await authState()}init();
const camIcon='<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M4 7.5h3l1.8-2.5h6.4L17 7.5h3a1 1 0 0 1 1 1V18a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8.5a1 1 0 0 1 1-1z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="12" cy="13" r="3.4" fill="none" stroke="currentColor" stroke-width="2"/></svg>';
const PKG_V=k=>`${k.name} · $${k.price}/${k.hours}h`,NO_SHOOT='不拍照，只约化妆 / 造型',UNSURE='还没想好';
const flow={ppl:null,sh:null,pv:''};
const flowSeries=n=>(site.series||[]).find(g=>g.id===(n===1?'solo':n===2?'duo':'group'));
const TYPE_ALL=['Cos','CP向 Cos / 双人','Cos团片','委托跟拍','JK / Lolita / 汉服','日常写真','生日 / 毕业','情侣 / 闺蜜','其他'];
const TYPE_FOR={1:['Cos','JK / Lolita / 汉服','日常写真','生日 / 毕业','其他'],
 2:['CP向 Cos / 双人','委托跟拍','JK / Lolita / 汉服','日常写真','生日 / 毕业','情侣 / 闺蜜','其他'],
 3:['Cos团片','JK / Lolita / 汉服','日常写真','生日 / 毕业','其他']};TYPE_FOR[4]=TYPE_FOR[3];
const NO_SHOOT_TYPE='只约化妆 / 造型';
function filterTypes(){const s=$('#enquiryForm select[name=type]');if(!s)return;const fld=s.closest('.field');
 const list=flow.ppl==='none'?[NO_SHOOT_TYPE]:(TYPE_FOR[flow.ppl]||TYPE_ALL),key=list.join('|');if(s.dataset.k===key)return;s.dataset.k=key;
 const cur=s.value;s.innerHTML=list.map(t=>`<option>${safe(t)}</option>`).join('');s.value=list[0];
 fld&&fld.classList.toggle('hidden',flow.ppl==='none');if(s.value!=='其他')$('#typeOther')?.classList.add('hidden');s.dispatchEvent(new Event('change'))}
function renderFlow(){const ps=$('#packageSelect');if(!ps)return;
 $$('[data-ppl]').forEach(b=>b.classList.toggle('active',String(flow.ppl)===b.dataset.ppl));$$('[data-sh]').forEach(b=>b.classList.toggle('active',String(flow.sh)===b.dataset.sh));
 $('#shooterField').classList.toggle('hidden',flow.ppl==='none');$('#peopleInput').value=typeof flow.ppl==='number'?flow.ppl:1;
 let ks=[];if(typeof flow.ppl==='number'&&(flow.sh===1||flow.sh===2)){const g=flowSeries(flow.ppl);ks=g?g.packages.filter(k=>Number(k.shooters)===flow.sh):[]}
 if(ks.length===1)flow.pv=PKG_V(ks[0]);else if(!ks.some(k=>PKG_V(k)===flow.pv))flow.pv=ks.length?PKG_V(ks[0]):''
 $('#pkgField').classList.toggle('hidden',!ks.length);
 $('#pkgPick').innerHTML=ks.map(k=>`<button type="button" class="pick-pkg${PKG_V(k)===flow.pv?' on':''}" data-pv="${safe(PKG_V(k))}"><span class="pp-top"><b>${safe(k.name)}</b>${k.sub?`<span class="pp-sub">${safe(k.sub)}</span>`:''}<span class="pp-price">$${safe(k.price)} / ${safe(k.hours)}h</span></span>${k.fit?`<small>${safe(k.fit)}</small>`:''}</button>`).join('');
 $$('[data-pv]').forEach(b=>b.onclick=()=>{flow.pv=b.dataset.pv;renderFlow()});
 const v=flow.ppl==='none'?NO_SHOOT:(flow.pv||UNSURE);if(ps.value!==v){ps.value=v;ps.dispatchEvent(new Event('change'))}filterTypes()}
function setFlow(pv,people){pv=String(pv||'');if(pv===NO_SHOOT||pv.startsWith('不拍照')){flow.ppl='none';flow.sh=null;flow.pv='';return renderFlow()}
 const g=(site.series||[]).find(s=>s.packages.some(k=>PKG_V(k)===pv));
 if(g){const k=g.packages.find(x=>PKG_V(x)===pv);flow.ppl=g.id==='solo'?1:g.id==='duo'?2:(Number(people)>=4?4:3);flow.sh=Number(k.shooters)||1;flow.pv=pv}
 else{const n=Number(people);flow.ppl=n>=1&&n<=4?n:null;flow.sh=flow.ppl?'unsure':null;flow.pv=''}renderFlow()}
function initFlow(){const pc=$('#pplChips'),sc=$('#shooterChips');if(!pc||!sc)return;
 pc.innerHTML=[['1','1 人'],['2','2 人'],['3','3 人'],['4','4 人'],['none',NO_SHOOT]].map(([v,t])=>`<button type="button" class="chip" data-ppl="${v}">${safe(t)}</button>`).join('');
 sc.innerHTML=[['1','1 位（单机位）'],['2','2 位（双机位）']].map(([v,t])=>`<button type="button" class="chip" data-sh="${v}">${safe(t)}</button>`).join('');
 $$('[data-ppl]').forEach(b=>b.onclick=()=>{const v=b.dataset.ppl;flow.ppl=v==='none'?'none':Number(v);renderFlow()});
 $$('[data-sh]').forEach(b=>b.onclick=()=>{const v=b.dataset.sh;flow.sh=v==='unsure'?'unsure':Number(v);renderFlow()});
 renderFlow()}
window.__setFlow=setFlow;
function renderSite(){const series=site.series||[],af='<i class="af tl"></i><i class="af tr"></i><i class="af bl"></i><i class="af br"></i>';
$('#packageList').innerHTML=series.map(g=>`<section class="series"><h2>${safe(g.title)}<span class="ppl">${safe(g.people)}</span></h2><div class="pkgs">${g.packages.map(k=>{const parts=String(k.name).split(' · '),title=parts.length>1?parts[1]:parts[0],duo=k.shooters>1,val=`${k.name} · $${k.price}/${k.hours}h`;return `<article class="pkg${duo?' duo':''}" data-value="${safe(val)}" tabindex="0" aria-label="${safe(k.name)} NZ$${k.price}"><div class="pkg-head"><h3>${safe(title)}</h3><span class="cams" role="img" aria-label="${k.shooters}位摄影师">${camIcon.repeat(k.shooters)}</span></div><p class="sub">${safe(k.sub)}</p><p class="price"><small>NZ$</small>${k.price}<span>/ ${k.hours}小时</span></p><p class="fit">${safe(k.fit)}</p><p class="per">人均 ${safe(k.perHour)}/小时</p><a class="btn dark pick-btn" href="#booking">约这个</a></article>`}).join('')}</div></section>`).join('');
initFlow();
if($('#teamNote'))$('#teamNote').textContent=site.team||'';renderAddons();renderCameras();
$('#aboutGrid').innerHTML=(site.photographers||[]).map(p=>`<article class="char${p.avatar?'':' no-ava'}">${p.avatar?`<div class="char-ava"><img src="${safe(p.avatar)}" alt="${safe(p.name)}"></div>`:''}<div class="char-body"><h3>${p.color?`<i class="by-dot" style="--c:${safe(p.color)}"></i>`:''}${safe(p.name)}</h3>${p.role?`<p class="role" style="--c:${safe(p.color||'var(--accent)')}">${safe(p.role)}</p>`:''}${p.tags?`<ul class="tags">${String(p.tags).split(' · ').filter(Boolean).map(t=>`<li>${safe(t)}</li>`).join('')}</ul>`:''}${p.gear?`<ul class="gear">${String(p.gear).split(' · ').filter(Boolean).map(t=>`<li>${safe(t)}</li>`).join('')}</ul>`:''}${p.id&&albums.some(a=>a.published!==false&&!a.spot&&albumBys(a).includes(p.id))?`<button type="button" class="by-see" data-see-by="${safe(p.id)}" style="--c:${safe(p.color||'var(--accent)')}">看${safe(p.mark||p.name)}${isMua(p.id)?'的妆面':'拍的'} ›</button>`:''}</div></article>`).join('')+(site.gearNote?`<p class="gear-note gear-share">${safe(site.gearNote)}</p>`:'')}
// 妆造 / 接送：site.json addons；price 为 null 时显示「整理中」
const addonPrice=(a,none='价格整理中')=>a&&a.price!=null&&a.price!==''?`$${a.price}${a.from?' 起':''}`:none;
const ridePrice=(r,v)=>{const h=r&&r.help;return addonPrice(r)+(h&&(v===undefined||v.includes(h.name))?` · ${h.name} $${h.price} / h`:'')};
const camText=q=>q.camera&&q.camera!=='都可以'?q.camera:'';const camRow=q=>camText(q)?[['相机',camText(q)]]:[];
const rideText=q=>q.ride&&q.ride!=='不需要'?[q.ride==='需要接送'?'需要':q.ride,q.pickup].filter(Boolean).join(' · '):'';
const whoOf=by=>String(by||'').split(',').map(id=>personOf(id.trim())).filter(Boolean);
const whoHTML=by=>whoOf(by).map(p=>`<span class="who-chip" style="--c:${safe(p.color||'var(--accent)')}"><i></i>${safe(p.mark||p.name)}</span>`).join('');
function renderCameras(){const cams=site.cameras||[];
 const list=$('#cameraList');if(list)list.innerHTML=cams.map(c=>`<div class="svc-item"><h3>${safe(c.name)}</h3><div class="who-row">${whoHTML(c.by)}</div><ul class="tags cam-tags">${(c.tags||[]).map(t=>`<li>${safe(t)}</li>`).join('')}</ul></div>`).join('');
 const box=$('#cameraChips'),hid=$('#cameraInput');if(!box)return;
 box.innerHTML=['都可以',...cams.map(c=>c.name)].map(n=>`<button type="button" class="chip" data-camera="${safe(n)}">${safe(n)}</button>`).join('');
 const sync=()=>{const on=$$('[data-camera].active').map(b=>b.dataset.camera).filter(n=>n!=='都可以');$$('[data-camera]').forEach(b=>{if(b.dataset.camera==='都可以')b.classList.toggle('active',!on.length)});hid.value=on.join('、')||'都可以'};
 const setCamera=v=>{const on=String(v||'').split('、');$$('[data-camera]').forEach(b=>b.classList.toggle('active',b.dataset.camera!=='都可以'&&on.includes(b.dataset.camera)));sync()};
 $$('[data-camera]').forEach(b=>b.onclick=()=>{if(b.dataset.camera==='都可以')$$('[data-camera]').forEach(x=>x.classList.remove('active'));else b.classList.toggle('active');sync()});setCamera(hid.value);window.__setCamera=setCamera}
// 预估费用：套餐 + 化妆 / 造型（按人数）+ 接送起步价 + 现场后勤（按套餐时长）
function confetti(){if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;const box=document.createElement('div');box.className='confetti';const cs=['#FF6F9C','#FFC2D6','#4C9BE8','#FFD66B','#24213A'];
 for(let i=0;i<36;i++){const s=document.createElement('i');s.style.left=(Math.random()*100)+'vw';s.style.background=cs[i%cs.length];s.style.animationDelay=(Math.random()*.5)+'s';s.style.animationDuration=(1.4+Math.random()*1.2)+'s';s.style.setProperty('--dx',(Math.random()*120-60)+'px');s.style.setProperty('--r',(Math.random()*720-360)+'deg');if(i%3===0)s.style.borderRadius='50%';box.appendChild(s)}
 document.body.appendChild(box);setTimeout(()=>box.remove(),3200)}
function renderEstimate(){typeof syncPicks==='function'&&syncPicks();const box=$('#estimate'),f=$('#enquiryForm');if(!box||!f)return;
 const ad=site.addons||{},mk=ad.makeup||[],ride=ad.ride||{},help=ride.help;
 const pv=f.elements.package?.value||'',k=(site.series||[]).flatMap(s=>s.packages).find(x=>PKG_V(x)===pv);
 const ppl=Math.max(1,Number(f.elements.people?.value)||1),rows=[];let from=false;
 if(k)rows.push([k.name,k.price]);
 window.__mkCounts&&__mkCounts();const mkOn={};String(f.elements.makeup?.value||'').split(' + ').forEach(p=>{const m=p.match(/^(.+?)(?: × (\d+))?$/);if(m)mkOn[m[1]]=Number(m[2])||1});
 mk.forEach(m=>{const n=mkOn[m.name];if(n&&m.price!=null)rows.push([n>1?`${m.name} × ${n}`:m.name,m.price*n])});
 const rv=f.elements.ride?.value||'不需要';
 if(rv!=='不需要'&&ride.price!=null){rows.push([`${ride.name||'接送'}（起）`,ride.price]);if(ride.from)from=true}
 if(help&&rv.includes(help.name)&&k)rows.push([`${help.name} × ${k.hours}h`,help.price*k.hours]);
 if(!rows.length){box.classList.add('hidden');return}
 const total=rows.reduce((s,r)=>s+r[1],0),dep=Math.round(total*(Number(site.deposit)||0.3));
 box.classList.remove('hidden');
 box.innerHTML=`<h3>预估费用</h3><dl>${rows.map(r=>`<div><dt>${safe(r[0])}</dt><dd>$${r[1]}</dd></div>`).join('')}</dl><p class="est-total">$${total}${from?' 起':''}</p><dl class="est-pay"><div><dt>定金（30%）</dt><dd>$${dep}</dd></div><div><dt>尾款</dt><dd>$${total-dep}${from?' 起':''}</dd></div></dl>${k?'':'<p class="small muted">套餐还没选</p>'}`}
function renderAddons(){const ef=$('#enquiryForm');if(ef&&!ef.dataset.est){ef.dataset.est=1;['click','change','input'].forEach(t=>ef.addEventListener(t,()=>setTimeout(renderEstimate,0)))}setTimeout(renderEstimate,0);const ad=site.addons||{},mk=ad.makeup||[],ride=ad.ride;
 // 化妆、造型分开勾选；存成一个字符串（「化妆 + 造型」/「不需要」），数据库和函数不用改
 const box=$('#makeupChips'),hid=$('#makeupInput');
 if(box)box.innerHTML='<button type="button" class="chip active" data-mk-none>不需要</button>'+mk.map(m=>`<button type="button" class="chip" data-makeup="${safe(m.name)}">${safe(m.name)} · ${addonPrice(m)}</button>`).join('');
 const cnt=$('#makeupCounts');let mkKey='',mkWant={};
 const mkMax=()=>{const f=$('#enquiryForm');if(String(f?.elements.package?.value||'').startsWith('不拍照'))return 4;return Math.max(1,Number(f?.elements.people?.value)||1)};
 const syncMk=()=>{$('[data-mk-none]')?.classList.toggle('active',!$$('[data-makeup].active').length);if(!hid)return;hid.value=$$('[data-makeup].active').map(b=>{const n=Number(cnt?.querySelector(`[data-mkn="${b.dataset.makeup}"]`)?.value)||1;return n>1?`${b.dataset.makeup} × ${n}`:b.dataset.makeup}).join(' + ')||'不需要'};
 const drawCounts=()=>{if(!cnt)return;const max=mkMax(),on=$$('[data-makeup].active').map(b=>b.dataset.makeup),key=max+'|'+on.join(',');if(key===mkKey)return;mkKey=key;
  const keep={};cnt.querySelectorAll('[data-mkn]').forEach(s=>keep[s.dataset.mkn]=Number(s.value));
  cnt.innerHTML=max<2?'':on.map(n=>{const cur=Math.min(max,mkWant[n]||keep[n]||max);return `<label class="mk-count">${safe(n)}几位<select data-mkn="${safe(n)}">${Array.from({length:max},(_,i)=>`<option${i+1===cur?' selected':''}>${i+1}</option>`).join('')}</select></label>`}).join('');
  mkWant={};cnt.querySelectorAll('[data-mkn]').forEach(s=>s.onchange=syncMk);syncMk()};
 const setMakeup=v=>{const on={};String(v||'').split(' + ').forEach(p=>{const m=p.match(/^(.+?)(?: × (\d+))?$/);if(m)on[m[1]]=Number(m[2])||1});$$('[data-makeup]').forEach(b=>b.classList.toggle('active',b.dataset.makeup in on));mkWant=on;mkKey='';drawCounts();syncMk();setTimeout(renderEstimate,0)};
 $$('[data-makeup]').forEach(b=>b.onclick=()=>{b.classList.toggle('active');drawCounts();syncMk()});window.__mkCounts=drawCounts;const none=$('[data-mk-none]');if(none)none.onclick=()=>{$$('[data-makeup]').forEach(b=>b.classList.remove('active'));drawCounts();syncMk()};
 const rs=$('#rideSelect'),pk=$('#pickupInput'),rc=$('#rideChips');
 if(rc&&rs){rc.innerHTML=[...rs.options].map(o=>`<button type="button" class="chip" data-ride="${safe(o.value)}">${safe(o.value)}</button>`).join('');
  $$('[data-ride]').forEach(b=>b.onclick=()=>{rs.value=b.dataset.ride;rs.dispatchEvent(new Event('change',{bubbles:true}))})}
 const rideNote=()=>{const on=rs.value!=='不需要';pk.classList.add('hidden');$$('[data-ride]').forEach(b=>b.classList.toggle('active',b.dataset.ride===rs.value));$('#rideNote').textContent=on&&ride?ridePrice(ride,rs.value):''};
 if(rs){rs.onchange=()=>rideNote();rideNote()}
 const ps=$('#packageSelect');if(ps&&box)ps.addEventListener('change',()=>{if(ps.value.startsWith('不拍照')&&hid.value==='不需要'&&mk.length)setMakeup(mk[0].name)});
 const list=$('#addonList');if(list)list.innerHTML=mk.map(m=>`<div class="svc-item"><h3>${safe(m.name)}</h3><div class="who-row">${whoHTML(m.by)}</div><p class="addon-price">${addonPrice(m)}</p></div>`).join('')+(ride?`<div class="svc-item"><h3>${safe(ride.name||'接送')}</h3><div class="who-row">${whoHTML(ride.by)}</div><p class="addon-price">${ridePrice(ride)}</p></div>`:'');
 window.__setMakeup=setMakeup;window.__rideNote=rideNote}
// 选套餐：点卡片选中，「约这个」跳到约拍并带上套餐
function pickPackage(card){$$('#packageList .pkg.picked').forEach(c=>{if(c!==card)c.classList.remove('picked')});card.classList.add('picked')}
document.addEventListener('click',e=>{const card=e.target.closest('#packageList .pkg');if(!card)return;if(e.target.closest('.pick-btn')){setFlow(card.dataset.value,null);return}pickPackage(card)});
document.addEventListener('keydown',e=>{const card=e.target.closest&&e.target.closest('#packageList .pkg');if(!card||e.target!==card||(e.key!=='Enter'&&e.key!==' '))return;e.preventDefault();card.click()});
const itemPics=a=>{const l=(a.images&&a.images.length?a.images:[a.image]).filter(Boolean),many=l.length>1,shots=(a.shots||[]).filter(Boolean).length||(a.shots_demo||0);return `<figure class="pic item-square${many?' pic-cycle':''}"${many?` data-pics="${safe(JSON.stringify(l))}" data-n="0" role="button" tabindex="0" aria-label="下一张"`:''}>${l[0]?`<img src="${safe(l[0])}" alt="${safe(a.name)}" loading="lazy">`:'<div class="placeholder"></div>'}${many?`<span class="pic-count">1/${l.length}</span>`:''}${shots?`<button type="button" class="shots-btn" data-shots="${safe(a.id)}" aria-label="样片 ${shots}"><span class="shots-stack" aria-hidden="true">${Array.from({length:Math.min(3,shots)},(_,i)=>{const p=(a.shots||[]).filter(Boolean)[i];return `<i${p?` style="background-image:url('${safe(p)}')"`:' class="demo"'}></i>`}).join('')}</span></button>`:''}</figure>`};
const itemPic=(path,label,sample)=>`<figure class="pic">${makePhoto(path,label)}<figcaption>${label}${sample&&path?'<span class="sample">示例</span>':''}</figcaption></figure>`;
window.showAlbum=id=>{showAlbum(id);$('#albumDetail').scrollIntoView({behavior:'smooth',block:'start'})};
// 首页精简版：套餐三行 + 服装道具一排
function renderHome(){const series=site.series||[];$('#homePackages').innerHTML=series.map(g=>{const min=Math.min(...g.packages.map(k=>k.price));return `<a class="hp-row" href="#pricing"><h3>${safe(g.title)}</h3><span class="hp-ppl">${safe(g.people)}</span><span class="hp-prices">${g.packages.map(k=>{const p=String(k.name).split(' · ');return `<span class="hp-chip${k.shooters>1?' hp-two':''}">${safe(p.length>1?p[1]:p[0])} <b>$${k.price}</b></span>`}).join('')}</span><span class="hp-from"><small>NZ$</small>${min}<small> 起</small></span></a>`}).join('');
$('#homeItems').innerHTML=items.slice(0,6).map(a=>`<a class="hi" href="#wardrobe">${makePhoto(a.image||a.look,a.name)}<span>${safe(a.name)}</span></a>`).join('')}
// 关于我们「看 TA 拍的」→ 作品集按摄影师筛选
document.addEventListener('click',e=>{const b=e.target.closest('[data-see-by]');if(!b)return;curBy=b.dataset.seeBy;renderByFilter();renderAlbums();location.hash='#portfolio';setTimeout(()=>$('#byFilter')?.scrollIntoView({behavior:calmMotion()?'auto':'smooth',block:'center'}),80)});
