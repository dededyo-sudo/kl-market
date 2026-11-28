/* KL Market — núcleo + loja */
const KEY = 'klmarket_v1';
function loadDB(){ try{ const d = JSON.parse(localStorage.getItem(KEY)); if(d && d.version===1) return d; }catch(e){} return null; }
function save(){ try{ localStorage.setItem(KEY, JSON.stringify(DB)); }catch(e){} }
let DB = loadDB() || buildSeed();
if(!DB.settings.flashEnds || DB.settings.flashEnds < Date.now()) DB.settings.flashEnds = Date.now() + 9*3600e3;
save();

/* ---------- utilitários ---------- */
const $ = (s, el=document) => el.querySelector(s);
const $$ = (s, el=document) => [...el.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nf = new Intl.NumberFormat('pt-PT',{minimumFractionDigits:2, maximumFractionDigits:2});
const nf0 = new Intl.NumberFormat('pt-PT',{maximumFractionDigits:0});
const fmt = n => nf.format(n||0) + ' MT';
const fmt0 = n => nf0.format(n||0) + ' MT';
const num = n => nf0.format(n||0);
const fdate = t => new Date(t).toLocaleDateString('pt-PT',{day:'2-digit',month:'short',year:'numeric'});
const fdt = t => new Date(t).toLocaleString('pt-PT',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'});
const prod = id => DB.products.find(p=>p.id===id);
const seller = id => DB.sellers.find(s=>s.id===id);
const cat = id => CATEGORIES.find(c=>c.id===id) || (DB.extraCats||[]).find(c=>c.id===id) || {name:id, em:'📦', color:'#e2e8f0'};
const allCats = () => CATEGORIES.concat(DB.extraCats||[]);
const prov = id => PROVINCES.find(p=>p.id===id) || {name:id};
const zone = id => DB.zones.find(z=>z.id===id) || {fee:0, eta:'-'};
const payM = id => PAYMENTS.find(p=>p.id===id) || {name:id, color:'#64748b', abbr:'?'};
const stInfo = id => ORDER_STATUS.find(s=>s.id===id) || {label:id, cls:'gray'};
const statusTag = id => { const s = stInfo(id); return `<span class="tag ${s.cls}">${s.label}</span>`; };
const stars = r => '★★★★★'.slice(0, Math.round(r)) + '☆☆☆☆☆'.slice(0, 5-Math.round(r));
const pct = p => p.oldPrice > p.price ? Math.round((1 - p.price/p.oldPrice)*100) : 0;
const thumb = (p, cls='pimg') => `<div class="${cls}" style="background:${cat(p.cat).color}">${p.img ? `<img src="${esc(p.img)}" alt="" loading="lazy" onerror="this.remove()">` : ''}${p.img ? '' : p.em}</div>`;
const brandName = () => { const n = esc(DB.settings.storeName).trim(); const i = n.lastIndexOf(' '); return i>0 ? n.slice(0,i)+' <em>'+n.slice(i+1)+'</em>' : n; };
const colorFor = s => { let h=0; for(const c of String(s)) h = (h*31 + c.charCodeAt(0)) % 360; return `hsl(${h} 55% 45%)`; };
const initials = n => String(n).split(' ').map(x=>x[0]).slice(0,2).join('').toUpperCase();
const walletOf = phone => { const p = String(phone).replace(/\D/g,'').replace(/^258/,'').slice(0,2); return PAYMENTS.find(m=>m.prefixes && m.prefixes.includes(p)); };
const validPhone = phone => /^8[2-7]\d{7}$/.test(String(phone).replace(/\D/g,'').replace(/^258/,''));

function toast(msg, type='ok'){
  const t = document.createElement('div'); t.className = 'toast '+type; t.innerHTML = msg;
  $('#toasts').appendChild(t); setTimeout(()=>t.remove(), 3200);
}
function openModal(title, body, footer='', size=''){
  closeModal();
  const bg = document.createElement('div'); bg.className = 'modal-bg'; bg.id = 'modal';
  bg.innerHTML = `<div class="modal ${size}"><div class="mh"><h3>${title}</h3><button class="icon-btn" data-act="closeModal">✕</button></div><div class="mb">${body}</div>${footer?`<div class="mf">${footer}</div>`:''}</div>`;
  bg.addEventListener('click', e => { if(e.target===bg) closeModal(); });
  document.body.appendChild(bg);
}
function closeModal(){ const m = $('#modal'); if(m) m.remove(); }
function confirmBox(msg, onYes, yesLabel='Confirmar', danger=true){
  openModal('Confirmar', `<p>${msg}</p>`, `<button class="btn" data-act="closeModal">Cancelar</button><button class="btn ${danger?'red':'pri'}" id="cfYes">${yesLabel}</button>`);
  $('#cfYes').onclick = () => { closeModal(); onYes(); };
}
function download(name, content, type='text/csv;charset=utf-8'){
  const blob = new Blob(['﻿'+content], {type}); const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(()=>URL.revokeObjectURL(a.href), 1000);
}
function toCSV(rows){ return rows.map(r => r.map(v => { v = String(v ?? ''); return /[;"\n]/.test(v) ? '"'+v.replace(/"/g,'""')+'"' : v; }).join(';')).join('\n'); }
function setTheme(t){ document.documentElement.dataset.theme = t; DB.theme = t; save(); }
if(DB.theme) document.documentElement.dataset.theme = DB.theme;

/* ---------- acções globais (delegação) ---------- */
const ACT = {};
document.addEventListener('click', e => {
  const a = e.target.closest('[data-act]');
  if(!a) return;
  const fn = ACT[a.dataset.act];
  if(fn){ e.preventDefault(); e.stopPropagation(); fn(a, e); }
});
document.addEventListener('submit', e => {
  const f = e.target.closest('form[data-form]');
  if(!f) return;
  e.preventDefault();
  const fn = ACT[f.dataset.form];
  if(fn) fn(f, Object.fromEntries(new FormData(f)));
});
ACT.closeModal = closeModal;
ACT.go = a => location.hash = a.dataset.href;
ACT.theme = () => setTheme(document.documentElement.dataset.theme==='dark' ? 'light' : 'dark');

/* ---------- carrinho e favoritos ---------- */
function cartCount(){ return DB.cart.reduce((a,b)=>a+b.qty,0); }
function cartItems(){ return DB.cart.map(c => ({...c, p:prod(c.pid)})).filter(c=>c.p); }
function addToCart(pid, qty=1){
  const p = prod(pid); if(!p) return;
  const line = DB.cart.find(c=>c.pid===pid);
  const cur = line ? line.qty : 0;
  if(cur + qty > p.stock){ toast('Stock insuficiente: só há '+p.stock+' unidades.','err'); return false; }
  if(line) line.qty += qty; else DB.cart.push({pid, qty});
  save(); updateBadges(); toast('🛒 Adicionado ao carrinho: <b>'+esc(p.name)+'</b>');
  return true;
}
ACT.add = a => addToCart(a.dataset.id, +($('#pdpQty')?.value || 1));
ACT.addOne = a => addToCart(a.dataset.id, 1);
ACT.buyNow = a => { if(addToCart(a.dataset.id, +($('#pdpQty')?.value || 1))) location.hash = '/checkout'; };
ACT.fav = a => {
  const id = a.dataset.id, i = DB.favs.indexOf(id);
  if(i>=0) DB.favs.splice(i,1); else DB.favs.push(id);
  save(); updateBadges();
  a.textContent = DB.favs.includes(id) ? '❤️' : '🤍';
  toast(DB.favs.includes(id) ? 'Guardado nos favoritos' : 'Removido dos favoritos');
};
ACT.qty = a => {
  const line = DB.cart.find(c=>c.pid===a.dataset.id); if(!line) return;
  const p = prod(line.pid);
  line.qty = Math.max(1, Math.min(p.stock, line.qty + (+a.dataset.d)));
  save(); render();
};
ACT.rmCart = a => { DB.cart = DB.cart.filter(c=>c.pid!==a.dataset.id); save(); render(); };
ACT.pdpQty = a => { const i = $('#pdpQty'); i.value = Math.max(1, Math.min(+i.max, +i.value + (+a.dataset.d))); };
ACT.pickProv = () => {
  openModal('📍 Onde quer receber?', `<p class="muted">Escolha a província para ver o custo e o prazo de entrega.</p>
    <div class="grid g2">${DB.zones.filter(z=>z.active).map(z=>`<button class="btn ${DB.province===z.id?'pri':''}" style="justify-content:space-between" data-act="setProv" data-id="${z.id}"><span>${z.name}</span><span class="small">${fmt0(z.fee)}</span></button>`).join('')}</div>`);
};
ACT.setProv = a => { DB.province = a.dataset.id; save(); closeModal(); render(); toast('Entrega para <b>'+prov(a.dataset.id).name+'</b>'); };

function updateBadges(){
  const c = $('#cartBadge'); if(c){ const n = cartCount(); c.textContent = n; c.style.display = n ? '' : 'none'; }
  const f = $('#favBadge'); if(f){ f.textContent = DB.favs.length; f.style.display = DB.favs.length ? '' : 'none'; }
}

/* ---------- componentes da loja ---------- */
function productCard(p){
  const d = pct(p), s = seller(p.seller);
  return `<div class="card pcard" data-act="go" data-href="/produto/${p.id}">
    ${d ? `<span class="disc">-${d}%</span>` : ''}
    <button class="fav" data-act="fav" data-id="${p.id}" title="Favorito">${DB.favs.includes(p.id)?'❤️':'🤍'}</button>
    ${thumb(p)}
    <div class="body">
      <div class="name">${esc(p.name)}</div>
      ${p.oldPrice > p.price ? `<div><span class="price-old">${fmt0(p.oldPrice)}</span> <span class="off">${d}% OFF</span></div>` : '<div style="height:17px"></div>'}
      <div class="price">${fmt0(p.price)}</div>
      <div class="row small" style="gap:6px"><span class="stars">${stars(p.rating)}</span><span class="muted">(${p.reviews}) · ${num(p.sold)} vendidos</span></div>
      <div class="row small wrap" style="gap:5px">${p.freeShip ? '<span class="tag">🚚 Entrega grátis</span>' : ''}${s && s.verified ? '<span class="tag blue">✔ Oficial</span>' : ''}</div>
    </div>
  </div>`;
}
function storeShell(inner, activeCat=''){
  const z = zone(DB.province);
  return `
  <div class="topbar no-print"><div class="container"><span>🇲🇿 Entregamos nas 11 províncias · Pague com M-Pesa, e-Mola, mKesh ou na entrega</span><span><a href="#/vender">Venda no KL Market</a> · <a href="#/afiliados">Afiliados</a> · <a href="#/comparar">Análise de marketplaces</a> · <a href="#/admin">Painel</a></span></div></div>
  <header class="site no-print"><div class="container">
    <a href="#/" class="logo" aria-label="KL Market — início"><img class="mark-img" src="img/logo-mark.svg" alt="" width="38" height="38"><span class="brand">${brandName()}</span></a>
    <div class="hdr-loc" data-act="pickProv">Entregar em<b>📍 ${prov(DB.province).name}</b></div>
    <form class="search" data-form="search">
      <input name="q" placeholder="Procurar produtos, marcas e lojas…" value="${esc(STATE.q||'')}" autocomplete="off">
      <select name="cat"><option value="">Todas</option>${allCats().map(c=>`<option value="${c.id}" ${STATE.cat===c.id?'selected':''}>${c.name}</option>`).join('')}</select>
      <button type="submit" aria-label="Procurar">🔍</button>
    </form>
    <div class="hdr-actions">
      ${accountIcon()}
      <a class="icon-btn" href="#/pedidos" title="Os meus pedidos">📦</a>
      <a class="icon-btn" href="#/favoritos" title="Favoritos">❤️<span class="badge-dot" id="favBadge"></span></a>
      <a class="icon-btn" href="#/carrinho" title="Carrinho">🛒<span class="badge-dot" id="cartBadge"></span></a>
      <button class="icon-btn" data-act="theme" title="Tema claro/escuro">🌓</button>
    </div>
  </div></header>
  <nav class="cats no-print"><div class="container">
    <a href="#/produtos" class="${!activeCat?'on':''}">🏷️ Todos</a>
    <a href="#/produtos?promo=1">🔥 Ofertas</a>
    ${allCats().map(c=>`<a href="#/produtos?cat=${c.id}" class="${activeCat===c.id?'on':''}">${c.em} ${c.name}</a>`).join('')}
  </div></nav>
  <main class="container">${inner}</main>
  <footer class="site no-print"><div class="container">
    <div class="grid g4">
      <div><img src="img/logo-white.svg" alt="${esc(DB.settings.storeName)}" style="height:52px;margin-bottom:10px"><p class="small">${esc(DB.settings.slogan)}. Compre e venda com segurança, pague com carteira móvel e receba em casa ou num ponto de recolha.</p></div>
      <div><h4>Comprar</h4><a href="#/conta">A minha conta</a><a href="#/produtos?promo=1">Ofertas do dia</a><a href="#/pedidos">Rastrear pedido</a><a href="#/favoritos">Favoritos</a><a href="#/carrinho">Carrinho</a></div>
      <div><h4>Vender e ganhar</h4><a href="#/vender">Criar a minha loja</a><a href="#/vendedor">Painel do vendedor</a><a href="#/afiliados">Programa de afiliados</a><a href="#/entrar">Entrar / criar conta</a><a href="#/admin">Painel de gestão</a><a href="#/comparar">Análise de marketplaces</a></div>
      <div><h4>Apoio</h4><a href="#" data-act="xavaToggle">🤖 Falar com a Xava (24h)</a><a href="https://wa.me/${DB.settings.whatsapp}" target="_blank" rel="noopener">WhatsApp</a><a href="mailto:${esc(DB.settings.email)}">${esc(DB.settings.email)}</a><a href="privacidade.html">Política de privacidade</a><span class="small">Devolução em ${DB.settings.returnsDays} dias · IVA ${DB.settings.vat}% incluído</span></div>
    </div>
    <p class="small" style="border-top:1px solid #1e293b;margin-top:22px;padding-top:14px;color:#64748b">© ${new Date().getFullYear()} ${esc(DB.settings.storeName)} · Versão de demonstração — os dados ficam guardados apenas neste navegador.</p>
  </div></footer>
  <a class="wa-float no-print" href="https://wa.me/${DB.settings.whatsapp}?text=${encodeURIComponent('Olá KL Market, preciso de ajuda.')}" target="_blank" rel="noopener" title="WhatsApp">💬</a>`;
}

/* ---------- vistas da loja ---------- */
const STATE = {q:'', cat:'', coupon:null, pay:'mpesa', delivery:'domicilio', trackRes:null};
ACT.search = (f, d) => { location.hash = '/produtos?q='+encodeURIComponent(d.q||'')+(d.cat?'&cat='+d.cat:''); };

function viewHome(){
  const active = DB.products.filter(p=>p.status==='activo');
  const flash = active.filter(p=>p.flash && p.stock>0).slice(0,6);
  const best = [...active].sort((a,b)=>b.sold-a.sold).slice(0,12);
  const deals = active.filter(p=>pct(p)>=12).sort((a,b)=>pct(b)-pct(a)).slice(0,6);
  const official = DB.sellers.filter(s=>s.verified && s.status==='activo').slice(0,6);
  return storeShell(`
  <section class="hero">
    <div class="hero-main">
      <span class="tag" style="background:rgba(255,255,255,.18);color:#fff">🇲🇿 Feito para Moçambique</span>
      <h1>Compre online e pague com M-Pesa ou na entrega.</h1>
      <p>Milhares de produtos de lojas verificadas, entregues de Maputo a Niassa. Entrega grátis acima de ${fmt0(DB.settings.freeShipFrom)}.</p>
      <div class="row wrap" style="margin-top:18px"><a href="#/produtos?promo=1" class="btn acc lg">Ver ofertas</a><a href="#/vender" class="btn lg" style="background:rgba(255,255,255,.15);color:#fff;border-color:rgba(255,255,255,.3)">Vender aqui</a></div>
      <div class="big-emoji">🛍️</div>
    </div>
    <div class="hero-side">
      <a href="#/produtos?cat=tel" class="promo-tile" style="background:linear-gradient(135deg,#1e3a8a,#3b82f6)"><div><span class="small">Semana Tech</span><h4>Telemóveis até -15%</h4></div><span class="bold">Comprar →</span></a>
      <a href="#/produtos?cat=cap" class="promo-tile" style="background:linear-gradient(135deg,#9a3412,#f59e0b)"><div><span class="small">Orgulho nacional</span><h4>Capulanas & artesanato</h4></div><span class="bold">Descobrir →</span></a>
    </div>
  </section>
  <section class="benefits">
    <div class="card benefit"><div class="ic">📲</div><div><b>Carteira móvel</b><div class="small muted">M-Pesa · e-Mola · mKesh</div></div></div>
    <div class="card benefit"><div class="ic">💵</div><div><b>Pague na entrega</b><div class="small muted">Numerário ou POS</div></div></div>
    <div class="card benefit"><div class="ic">🚚</div><div><b>11 províncias</b><div class="small muted">Domicílio ou ponto de recolha</div></div></div>
    <div class="card benefit"><div class="ic">🛡️</div><div><b>Compra protegida</b><div class="small muted">Devolução em ${DB.settings.returnsDays} dias</div></div></div>
  </section>
  ${flash.length ? `<section class="flash">
    <div class="head"><h2>⚡ Ofertas relâmpago</h2><div class="countdown" id="countdown"></div><a href="#/produtos?promo=1" class="btn sm" style="margin-left:auto;color:#b91c1c">Ver todas</a></div>
    <div class="products">${flash.map(p=>productCard(p).replace('<div class="body">', `<div class="body"><div class="stock-bar"><i style="width:${Math.min(95, Math.round(p.sold/(p.sold+p.stock)*100))}%"></i></div><div class="small muted">Restam ${p.stock}</div>`)).join('')}</div>
  </section>` : ''}
  <div class="section-title"><h2>Categorias</h2></div>
  <div class="cat-grid">${allCats().map(c=>`<div class="card cat-tile" data-act="go" data-href="/produtos?cat=${c.id}"><div class="em">${c.em}</div><div>${c.name}</div></div>`).join('')}</div>
  <div class="section-title"><h2>Mais vendidos</h2><a href="#/produtos?sort=sold" class="btn sm">Ver mais</a></div>
  <div class="products">${best.map(productCard).join('')}</div>
  <div class="section-title"><h2>Lojas oficiais</h2></div>
  <div class="grid g3">${official.map(s=>`<div class="card p row" style="cursor:pointer" data-act="go" data-href="/produtos?seller=${s.id}"><div class="avatar" style="background:${colorFor(s.name)};width:52px;height:52px;font-size:17px">${initials(s.name)}</div><div class="grow"><b>${esc(s.name)}</b> <span class="tag blue">✔</span><div class="small muted">${esc(s.about)} · ${prov(s.province).name}</div><div class="small"><span class="stars">★</span> ${s.rating} · ${DB.products.filter(p=>p.seller===s.id).length} produtos</div></div></div>`).join('')}</div>
  ${deals.length ? `<div class="section-title"><h2>Maiores descontos</h2></div><div class="products">${deals.map(productCard).join('')}</div>` : ''}
  `);
}

function viewList(q){
  STATE.q = q.get('q') || ''; STATE.cat = q.get('cat') || '';
  const f = {
    q: STATE.q.toLowerCase(), cat: STATE.cat, seller: q.get('seller')||'', promo: q.get('promo')==='1',
    free: q.get('free')==='1', min: +q.get('min')||0, max: +q.get('max')||0, rating: +q.get('rating')||0, sort: q.get('sort')||'rel'
  };
  let list = DB.products.filter(p=>p.status==='activo');
  if(f.q) list = list.filter(p => (p.name+' '+cat(p.cat).name+' '+(seller(p.seller)||{}).name).toLowerCase().includes(f.q));
  if(f.cat) list = list.filter(p=>p.cat===f.cat);
  if(f.seller) list = list.filter(p=>p.seller===f.seller);
  if(f.promo) list = list.filter(p=>p.oldPrice>p.price);
  if(f.free) list = list.filter(p=>p.freeShip);
  if(f.min) list = list.filter(p=>p.price>=f.min);
  if(f.max) list = list.filter(p=>p.price<=f.max);
  if(f.rating) list = list.filter(p=>p.rating>=f.rating);
  const sorts = {rel:(a,b)=>b.sold*b.rating-a.sold*a.rating, sold:(a,b)=>b.sold-a.sold, asc:(a,b)=>a.price-b.price, desc:(a,b)=>b.price-a.price, disc:(a,b)=>pct(b)-pct(a), rating:(a,b)=>b.rating-a.rating};
  list.sort(sorts[f.sort]||sorts.rel);
  const link = (k,v) => { const n = new URLSearchParams(q); if(v===null||v==='') n.delete(k); else n.set(k,v); return '#/produtos?'+n.toString(); };
  const title = f.q ? `Resultados para “${esc(STATE.q)}”` : f.cat ? cat(f.cat).em+' '+cat(f.cat).name : f.seller ? esc((seller(f.seller)||{}).name) : f.promo ? '🔥 Ofertas' : 'Todos os produtos';
  return storeShell(`
  <div class="layout-list">
    <aside class="card p filters">
      <div class="group"><h4>Categoria</h4>
        <label><input type="radio" name="fc" ${!f.cat?'checked':''} onclick="location.hash='${link('cat','')}'"> Todas</label>
        ${allCats().map(c=>`<label><input type="radio" name="fc" ${f.cat===c.id?'checked':''} onclick="location.hash='${link('cat',c.id)}'"> ${c.em} ${c.name}</label>`).join('')}
      </div>
      <div class="group"><h4>Preço (MT)</h4>
        <form class="row" style="gap:6px" onsubmit="event.preventDefault();const n=new URLSearchParams('${q.toString()}');const a=this.mn.value,b=this.mx.value;a?n.set('min',a):n.delete('min');b?n.set('max',b):n.delete('max');location.hash='/produtos?'+n">
          <input class="input" name="mn" type="number" placeholder="Mín" value="${f.min||''}"><input class="input" name="mx" type="number" placeholder="Máx" value="${f.max||''}"><button class="btn sm pri">OK</button>
        </form>
        ${[[0,1000],[1000,5000],[5000,20000],[20000,0]].map(([a,b])=>`<label><input type="radio" name="fp" ${f.min===a&&f.max===b?'checked':''} onclick="location.hash='${link('min',a||'').replace(/&?max=\d*/,'')}'+'${b?'&max='+b:''}'"> ${b? (a?fmt0(a)+' – ':'Até ')+fmt0(b) : 'Acima de '+fmt0(a)}</label>`).join('')}
      </div>
      <div class="group"><h4>Avaliação</h4>${[4.5,4,3.5].map(r=>`<label><input type="radio" name="fr" ${f.rating===r?'checked':''} onclick="location.hash='${link('rating',r)}'"> <span class="stars">★</span> ${r} ou mais</label>`).join('')}</div>
      <div class="group"><h4>Opções</h4>
        <label><input type="checkbox" ${f.free?'checked':''} onclick="location.hash='${link('free', f.free?'':'1')}'"> 🚚 Entrega grátis</label>
        <label><input type="checkbox" ${f.promo?'checked':''} onclick="location.hash='${link('promo', f.promo?'':'1')}'"> 🔥 Em promoção</label>
      </div>
      <a href="#/produtos" class="btn sm block">Limpar filtros</a>
    </aside>
    <section>
      <div class="row between wrap" style="margin-bottom:14px">
        <div><h2 style="margin:0">${title}</h2><span class="muted small">${list.length} produto(s)</span></div>
        <select class="input" style="width:auto" onchange="location.hash='${link('sort','__')}'.replace('__',this.value)">
          ${[['rel','Mais relevantes'],['sold','Mais vendidos'],['asc','Menor preço'],['desc','Maior preço'],['disc','Maior desconto'],['rating','Melhor avaliados']].map(([v,l])=>`<option value="${v}" ${f.sort===v?'selected':''}>${l}</option>`).join('')}
        </select>
      </div>
      ${list.length ? `<div class="products">${list.map(productCard).join('')}</div>` : `<div class="card empty"><div class="em">🔎</div><h3>Nenhum produto encontrado</h3><p>Tente outra pesquisa ou limpe os filtros.</p></div>`}
    </section>
  </div>`, f.cat);
}

function viewProduct(id){
  const p = prod(id);
  if(!p) return storeShell(`<div class="card empty" style="margin-top:20px"><div class="em">😕</div><h3>Produto não encontrado</h3><a href="#/" class="btn pri">Voltar ao início</a></div>`);
  const s = seller(p.seller) || {}, z = zone(DB.province), d = pct(p);
  const ship = p.freeShip || p.price >= DB.settings.freeShipFrom ? 0 : z.fee;
  const revs = DB.reviews.filter(r=>r.pid===p.id && r.status==='aprovado').sort((a,b)=>b.date-a.date);
  const related = DB.products.filter(x=>x.cat===p.cat && x.id!==p.id && x.status==='activo').slice(0,6);
  const wa = `https://wa.me/${DB.settings.whatsapp}?text=${encodeURIComponent('Olá! Quero encomendar: '+p.name+' ('+fmt0(p.price)+') — ref. '+p.id)}`;
  return storeShell(`
  <div class="small muted" style="margin-top:16px"><a href="#/">Início</a> › <a href="#/produtos?cat=${p.cat}">${cat(p.cat).name}</a> › ${esc(p.name)}</div>
  <div class="pdp">
    <div>${thumb(p,'pdp-img')}</div>
    <div class="card p">
      <div class="row wrap" style="gap:6px">${p.sold>300?'<span class="tag amber">🏆 Mais vendido</span>':''}${s.verified?'<span class="tag blue">✔ Loja oficial</span>':''}${p.flash?'<span class="tag red">⚡ Oferta relâmpago</span>':''}</div>
      <h1>${esc(p.name)}</h1>
      <div class="row small"><span class="stars">${stars(p.rating)}</span> <b>${p.rating}</b> <span class="muted">(${p.reviews} avaliações) · ${num(p.sold)} vendidos</span></div>
      <div style="margin:16px 0">
        ${p.oldPrice>p.price?`<div><span class="price-old" style="font-size:14px">${fmt(p.oldPrice)}</span> <span class="tag red">-${d}%</span></div>`:''}
        <div class="price" style="font-size:32px">${fmt(p.price)}</div>
        <div class="small muted">IVA (${DB.settings.vat}%) incluído · ou pague em M-Pesa no acto</div>
      </div>
      ${affProductBox(p)}
      <p>${esc(p.desc)}</p>
      <div class="small muted">SKU: ${esc(p.sku)} · Categoria: ${cat(p.cat).name}</div>
      <h3 style="margin-top:20px">Avaliações (${revs.length})</h3>
      ${revs.slice(0,5).map(r=>`<div class="list-item" style="align-items:flex-start"><div class="avatar" style="background:${colorFor(r.cname)}">${initials(r.cname)}</div><div><b>${esc(r.cname)}</b> <span class="stars">${stars(r.stars)}</span><div class="small muted">${fdate(r.date)}</div><div>${esc(r.text)}</div></div></div>`).join('') || '<p class="muted">Ainda sem avaliações.</p>'}
      <form data-form="review" data-id="${p.id}" style="margin-top:12px">
        <div class="row wrap"><input class="input grow" name="cname" placeholder="O seu nome" required style="flex:1;min-width:140px"><select class="input" name="stars" style="width:auto">${[5,4,3,2,1].map(n=>`<option value="${n}">${'★'.repeat(n)}</option>`).join('')}</select></div>
        <textarea class="input" name="text" placeholder="Partilhe a sua opinião sobre o produto" required style="margin-top:8px"></textarea>
        <button class="btn sm" style="margin-top:8px">Enviar avaliação</button>
      </form>
    </div>
    <div>
      <div class="card p" style="position:sticky;top:90px">
        <div class="row between"><b>${ship ? 'Entrega: '+fmt0(ship) : '<span style="color:var(--pri)">🚚 Entrega grátis</span>'}</b></div>
        <div class="small muted" style="margin:4px 0 12px">📍 ${prov(DB.province).name} · prazo ${z.eta} <a href="#" data-act="pickProv" style="color:var(--pri)">alterar</a></div>
        <div class="small ${p.stock>10?'':'bold'}" style="color:${p.stock>10?'var(--pri)':'var(--red)'}">${p.stock>0 ? (p.stock>10?'✔ Em stock':'Últimas '+p.stock+' unidades!') : 'Esgotado'}</div>
        <div class="row" style="margin:12px 0"><span class="small">Qtd.</span><div class="qty"><button data-act="pdpQty" data-d="-1">−</button><input id="pdpQty" type="number" value="1" min="1" max="${p.stock}"><button data-act="pdpQty" data-d="1">+</button></div></div>
        <button class="btn pri block lg" data-act="buyNow" data-id="${p.id}" ${p.stock?'':'disabled'}>Comprar agora</button>
        <button class="btn block" style="margin-top:8px" data-act="add" data-id="${p.id}" ${p.stock?'':'disabled'}>🛒 Adicionar ao carrinho</button>
        <a class="btn block" style="margin-top:8px;background:#25d366;color:#fff;border-color:#25d366" href="${wa}" target="_blank" rel="noopener">💬 Encomendar por WhatsApp</a>
        <button class="btn block" style="margin-top:8px" data-act="askXava" data-q="entrega ${esc(prov(DB.province).name)}"><img src="img/xava-avatar.svg" alt="" style="width:22px;height:22px">Dúvidas? Pergunte à Xava</button>
        <div style="border-top:1px solid var(--line);margin-top:14px;padding-top:14px">
          <div class="row"><div class="avatar" style="background:${colorFor(s.name)}">${initials(s.name||'?')}</div><div><b>${esc(s.name)}</b> ${s.verified?'<span class="tag blue">✔</span>':''}<div class="small muted">${prov(s.province).name} · ★ ${s.rating}</div></div></div>
          <a href="#/produtos?seller=${s.id}" class="btn sm block" style="margin-top:10px">Ver loja</a>
        </div>
        <div class="small muted" style="margin-top:12px">🛡️ Compra protegida: devolução em ${DB.settings.returnsDays} dias.<br>📲 M-Pesa · e-Mola · mKesh · Cartão · Na entrega</div>
      </div>
    </div>
  </div>
  ${related.length?`<div class="section-title"><h2>Produtos relacionados</h2></div><div class="products">${related.map(productCard).join('')}</div>`:''}`, p.cat);
}
ACT.review = (f, d) => {
  DB.reviews.push({id:'R'+Date.now(), pid:f.dataset.id, cname:d.cname.trim(), stars:+d.stars, text:d.text.trim(), date:Date.now(), status:'pendente'});
  save(); f.reset(); toast('Obrigado! A sua avaliação será publicada após moderação.');
};

function totals(){
  const items = cartItems();
  const sub = items.reduce((a,b)=>a+b.p.price*b.qty,0);
  const z = zone(DB.province);
  let ship = sub >= DB.settings.freeShipFrom || items.every(i=>i.p.freeShip) ? 0 : z.fee;
  if(STATE.delivery==='recolha') ship = Math.round(ship*0.5);
  let disc = 0, c = STATE.coupon;
  if(c && sub >= c.min){
    if(c.type==='pct') disc = Math.round(sub*c.value/100);
    if(c.type==='fix') disc = c.value;
    if(c.type==='ship') { disc = ship; }
  }
  const total = Math.max(0, sub + ship - disc);
  return {items, sub, ship, disc, total, vat: total - total/(1+DB.settings.vat/100)};
}
function summaryBox(t, cta){
  return `<div class="card p" style="position:sticky;top:90px"><h3>Resumo</h3>
    <div class="sum-row"><span>Subtotal (${t.items.reduce((a,b)=>a+b.qty,0)} itens)</span><span>${fmt(t.sub)}</span></div>
    <div class="sum-row"><span>Entrega · ${prov(DB.province).name}</span><span>${t.ship?fmt(t.ship):'<b style="color:var(--pri)">Grátis</b>'}</span></div>
    ${t.disc?`<div class="sum-row" style="color:var(--pri)"><span>Desconto (${esc(STATE.coupon.code)})</span><span>−${fmt(t.disc)}</span></div>`:''}
    <div class="sum-row total"><span>Total</span><span>${fmt(t.total)}</span></div>
    <div class="small muted">Inclui IVA (${DB.settings.vat}%): ${fmt(t.vat)}</div>
    ${t.sub < DB.settings.freeShipFrom && t.ship ? `<div class="small" style="margin-top:10px;padding:8px;border-radius:8px;background:var(--pri-l)">Faltam <b>${fmt0(DB.settings.freeShipFrom - t.sub)}</b> para entrega grátis!</div>`:''}
    <form data-form="coupon" class="row" style="gap:6px;margin-top:12px"><input class="input" name="code" placeholder="Código de cupão" value="${esc(STATE.coupon?.code||'')}"><button class="btn sm">Aplicar</button></form>
    <div style="margin-top:14px">${cta}</div></div>`;
}
ACT.coupon = (f, d) => {
  const code = (d.code||'').trim().toUpperCase();
  const c = DB.coupons.find(x=>x.code===code && x.active);
  if(!code){ STATE.coupon = null; render(); return; }
  if(!c){ toast('Cupão inválido ou expirado','err'); return; }
  const t = totals();
  if(t.sub < c.min){ toast('Este cupão exige compras a partir de '+fmt0(c.min),'err'); return; }
  STATE.coupon = c; render(); toast('Cupão <b>'+c.code+'</b> aplicado: '+esc(c.desc));
};

function viewCart(){
  const t = totals();
  if(!t.items.length) return storeShell(`<div class="card empty" style="margin-top:20px"><div class="em">🛒</div><h3>O seu carrinho está vazio</h3><p>Explore as ofertas e encontre algo de que goste.</p><a href="#/produtos" class="btn pri">Começar a comprar</a></div>`);
  return storeShell(`<h2 style="margin:22px 0 12px">Carrinho</h2>
  <div class="grid" style="grid-template-columns:1fr 360px;align-items:start" id="cartGrid">
    <div class="card p">${t.items.map(i=>`<div class="cart-line">
      ${thumb(i.p,'thumb')}
      <div><a href="#/produto/${i.p.id}" class="bold">${esc(i.p.name)}</a><div class="small muted">${esc((seller(i.p.seller)||{}).name)} · ${fmt(i.p.price)}</div>
      <div class="row" style="margin-top:6px"><div class="qty"><button data-act="qty" data-id="${i.pid}" data-d="-1">−</button><input value="${i.qty}" readonly><button data-act="qty" data-id="${i.pid}" data-d="1">+</button></div><button class="btn sm ghost" data-act="rmCart" data-id="${i.pid}">🗑 Remover</button></div></div>
      <div></div><div class="bold">${fmt(i.p.price*i.qty)}</div></div>`).join('')}
    </div>
    ${summaryBox(t, `<a href="#/checkout" class="btn pri block lg">Finalizar compra</a><a href="#/produtos" class="btn block" style="margin-top:8px">Continuar a comprar</a>`)}
  </div>`);
}

function viewCheckout(){
  const t = totals();
  if(!t.items.length){ location.hash = '/carrinho'; return ''; }
  const z = zone(DB.province), P = prov(DB.province);
  const u0 = me(), ad = u0 && u0.addresses && u0.addresses[0];
  const last = DB.lastBuyer || (u0 ? {name:u0.name, phone:u0.phone, city:ad?.city, address:ad?.address||''} : {});
  return storeShell(`<h2 style="margin:22px 0 12px">Finalizar compra</h2>
  <div class="grid" style="grid-template-columns:1fr 360px;align-items:start" id="cartGrid">
    <form class="card p" data-form="placeOrder" id="coForm">
      ${u0 ? `<div class="small" style="padding:8px 10px;border-radius:8px;background:var(--pri-l);margin-bottom:10px">👤 A comprar como <b>${esc(u0.name)}</b> — o pedido fica na sua conta.</div>` : `<div class="small muted" style="margin-bottom:10px">Está a comprar sem conta. <a href="#/entrar?next=%2Fcheckout" style="color:var(--pri)">Entrar</a> para guardar o pedido e os endereços.</div>`}
      <h3>1. Os seus dados</h3>
      <div class="grid g2" style="gap:0 12px">
        <div class="field"><label>Nome completo</label><input class="input" name="name" required value="${esc(last.name||'')}"></div>
        <div class="field"><label>Telemóvel (ex. 84 123 4567)</label><input class="input" name="phone" required inputmode="tel" value="${esc(last.phone||'')}" placeholder="84xxxxxxx"></div>
      </div>
      <h3 style="margin-top:8px">2. Entrega</h3>
      <div class="grid g2" style="gap:0 12px">
        <div class="field"><label>Província</label><select class="input" name="province" onchange="keepForm();DB.province=this.value;save();render()">${DB.zones.filter(z=>z.active).map(z=>`<option value="${z.id}" ${z.id===DB.province?'selected':''}>${z.name}</option>`).join('')}</select></div>
        <div class="field"><label>Cidade / Distrito</label><select class="input" name="city">${P.cities.map(c=>`<option ${last.city===c?'selected':''}>${c}</option>`).join('')}</select></div>
      </div>
      <div class="pay-opts" style="margin-bottom:12px">
        <div class="pay-opt ${STATE.delivery==='domicilio'?'on':''}" data-act="setDel" data-v="domicilio">🏠 <div>Ao domicílio<div class="small muted">${z.eta} · ${fmt0(z.fee)}</div></div></div>
        <div class="pay-opt ${STATE.delivery==='recolha'?'on':''}" data-act="setDel" data-v="recolha">📍 <div>Ponto de recolha<div class="small muted">${z.pickup||1} pontos · 50% do custo</div></div></div>
      </div>
      <div class="field"><label>${STATE.delivery==='recolha'?'Ponto de recolha preferido / referência':'Endereço (bairro, rua, nº da casa, referência)'}</label><input class="input" name="address" required value="${esc(last.address||'')}" placeholder="${STATE.delivery==='recolha'?'Ex.: Shopping, bomba de combustível…':'Ex.: Bairro Polana, Av. Julius Nyerere, casa 120, perto da escola'}"></div>
      <h3 style="margin-top:8px">3. Pagamento</h3>
      <div class="pay-opts">${PAYMENTS.filter(m=>m.id!=='cod'||DB.settings.codEnabled).map(m=>`<div class="pay-opt ${STATE.pay===m.id?'on':''}" data-act="setPay" data-v="${m.id}"><span class="pay-logo" style="background:${m.color}">${m.abbr}</span><div>${m.name}<div class="small muted">${m.sub}</div></div></div>`).join('')}</div>
      ${['mpesa','emola','mkesh'].includes(STATE.pay) ? `<div class="field" style="margin-top:12px"><label>Número da carteira ${payM(STATE.pay).name} (pode ser diferente do contacto)</label><input class="input" name="wallet" inputmode="tel" placeholder="${payM(STATE.pay).prefixes[0]}xxxxxxx" value="${esc(last.phone||'')}"></div>` : ''}
      ${STATE.pay==='card' ? `<p class="small muted" style="margin-top:12px">Será encaminhado para a página segura do banco para concluir o pagamento (simulação nesta demo).</p>` : ''}
      ${STATE.pay==='cod' ? `<p class="small muted" style="margin-top:12px">Pague em numerário ou POS ao receber. O estafeta liga antes de chegar.</p>` : ''}
      <div class="field" style="margin-top:12px"><label>Notas para o vendedor (opcional)</label><textarea class="input" name="notes" placeholder="Ex.: ligar antes de entregar"></textarea></div>
    </form>
    ${summaryBox(t, `<button class="btn pri block lg" form="coForm">Confirmar pedido · ${fmt0(t.total)}</button><p class="small muted" style="margin-top:8px">Ao confirmar aceita os termos e a política de devolução.</p>`)}
  </div>`);
}
ACT.setPay = a => { STATE.pay = a.dataset.v; keepForm(); render(); };
ACT.setDel = a => { STATE.delivery = a.dataset.v; keepForm(); render(); };
function keepForm(){ const f = $('#coForm'); if(f){ const d = Object.fromEntries(new FormData(f)); DB.lastBuyer = {...DB.lastBuyer, ...d}; } }

ACT.placeOrder = (f, d) => {
  const phone = d.phone.replace(/\D/g,'').replace(/^258/,'');
  if(!validPhone(phone)){ toast('Número de telemóvel inválido. Use 9 dígitos, ex. 841234567','err'); return; }
  let wallet = (d.wallet||phone).replace(/\D/g,'').replace(/^258/,'');
  if(['mpesa','emola','mkesh'].includes(STATE.pay)){
    const m = payM(STATE.pay);
    if(!validPhone(wallet) || !m.prefixes.includes(wallet.slice(0,2))){ toast(`O número ${wallet||''} não é ${m.name}. ${m.name} usa os prefixos ${m.prefixes.join('/')}.`,'err'); return; }
  }
  DB.lastBuyer = {name:d.name, phone, city:d.city, address:d.address};
  const t = totals();
  const finish = paid => {
    const o = createOrder(d, phone, t, paid);
    closeModal(); location.hash = '/pedido/'+o.id;
    toast('✅ Pedido <b>'+o.id+'</b> criado com sucesso!');
  };
  if(['mpesa','emola','mkesh'].includes(STATE.pay)){
    const m = payM(STATE.pay);
    openModal(m.name+' · confirmação', `<div class="phone-sim"><div class="small" style="opacity:.6">${m.name}</div><div class="scr" id="simScr">
      <div class="small">Pedido de pagamento</div><div style="font-size:22px;font-weight:800;margin:8px 0">${fmt(t.total)}</div>
      <div class="small">para <b>KL Market</b><br>Ref: KL-${Date.now().toString().slice(-6)}</div>
      <div class="small" style="margin-top:10px;opacity:.75">Enviado para ${wallet.replace(/(\d{2})(\d{3})(\d{4})/,'$1 $2 $3')}</div>
    </div></div>
    <p class="small muted" style="text-align:center;margin-top:14px">Na versão real, o cliente recebe este pedido no telemóvel e confirma com o PIN da carteira. Aqui é uma simulação.</p>`,
    `<button class="btn" data-act="closeModal">Cancelar</button><button class="btn pri" id="simOk">Simular confirmação com PIN</button>`);
    $('#simOk').onclick = () => {
      $('#simScr').innerHTML = '<div class="spinner"></div><div class="small">A processar pagamento…</div>';
      $('#simOk').disabled = true;
      setTimeout(()=>{ $('#simScr').innerHTML = '<div style="font-size:40px">✅</div><b>Pagamento confirmado</b>'; setTimeout(()=>finish(true), 900); }, 1600);
    };
  } else if(STATE.pay==='card'){
    openModal('Pagamento com cartão', `<p>Na versão em produção, o cliente é encaminhado para o gateway 3-D Secure do banco parceiro. Nenhum dado de cartão é guardado no KL Market.</p><p class="bold">Total: ${fmt(t.total)}</p>`,
      `<button class="btn" data-act="closeModal">Cancelar</button><button class="btn pri" id="cardOk">Simular pagamento aprovado</button>`);
    $('#cardOk').onclick = () => finish(true);
  } else finish(false);
};
function createOrder(d, phone, t, paid){
  let c = DB.customers.find(x=>x.phone===phone);
  if(!c){ c = {id:'C'+(5001+DB.customers.length), name:d.name, phone, email:'', province:DB.province, city:d.city, joined:Date.now(), status:'activo'}; DB.customers.push(c); }
  const id = 'KL' + (Math.max(...DB.orders.map(o=>+o.id.slice(2)), 240000) + 1);
  const status = paid ? 'pago' : 'pendente';
  const o = {id, date:Date.now(), customer:c.id, cname:d.name, phone, province:DB.province, city:d.city, address:d.address, notes:d.notes||'',
    items:t.items.map(i=>({pid:i.pid, name:i.p.name, em:i.p.em, price:i.p.price, qty:i.qty, seller:i.p.seller})),
    subtotal:t.sub, shipping:t.ship, discount:t.disc, coupon:STATE.coupon?.code||'', total:t.total, payment:STATE.pay, delivery:STATE.delivery,
    paid, status, history:[{s:'pendente', t:Date.now()}].concat(paid?[{s:'pago',t:Date.now()+1000}]:[])};
  t.items.forEach(i=>{ i.p.stock -= i.qty; i.p.sold += i.qty; });
  if(STATE.coupon){ const cp = DB.coupons.find(x=>x.code===STATE.coupon.code); if(cp) cp.uses++; }
  accountsOnOrder(o);
  DB.orders.unshift(o); DB.myOrders.unshift(id); DB.cart = []; STATE.coupon = null;
  save(); return o;
}

function trackBar(o){
  if(['cancelado','devolvido'].includes(o.status)) return `<div class="track-bar"><i style="background:var(--red)"></i></div>`;
  const i = FLOW.indexOf(o.status);
  return `<div class="track-bar">${FLOW.map((s,k)=>`<i class="${k<=i?'on':''}"></i>`).join('')}</div><div class="row between small muted">${FLOW.map(s=>`<span>${stInfo(s).label}</span>`).join('')}</div>`;
}
function viewOrders(){
  const mine = DB.myOrders.map(id=>DB.orders.find(o=>o.id===id)).filter(Boolean);
  const r = STATE.trackRes;
  const uu = me();
  return storeShell(`<h2 style="margin:22px 0 12px">Os meus pedidos</h2>${uu ? `<div class="card p" style="margin-bottom:12px">👤 Tem sessão iniciada: veja todos os pedidos da sua conta em <a href="#/conta?tab=pedidos" style="color:var(--pri)">A minha conta</a>.</div>` : `<div class="card p small" style="margin-bottom:12px">Crie uma conta para ver os seus pedidos em qualquer dispositivo. <a href="#/entrar?modo=registo" style="color:var(--pri)">Criar conta</a></div>`}
  <div class="card p" style="margin-bottom:16px"><h3>🔎 Rastrear um pedido</h3>
    <form data-form="track" class="row wrap"><input class="input" name="id" placeholder="Nº do pedido (ex. KL240010)" required style="flex:1;min-width:180px"><input class="input" name="phone" placeholder="Telemóvel usado na compra" required style="flex:1;min-width:180px"><button class="btn pri">Rastrear</button></form>
    ${r===false?'<p class="small" style="color:var(--red)">Pedido não encontrado. Verifique o número e o telemóvel.</p>':''}
    ${r?`<div style="margin-top:12px"><a href="#/pedido/${r.id}" class="bold">${r.id}</a> ${statusTag(r.status)}${trackBar(r)}</div>`:''}
  </div>
  ${mine.length ? mine.map(o=>`<div class="card p" style="margin-bottom:12px"><div class="row between wrap"><div><a href="#/pedido/${o.id}" class="bold">Pedido ${o.id}</a> ${statusTag(o.status)}<div class="small muted">${fdt(o.date)} · ${o.items.length} artigo(s) · ${payM(o.payment).name}</div></div><div class="price">${fmt(o.total)}</div></div>${trackBar(o)}<div class="row wrap" style="margin-top:10px">${o.items.map(i=>`<span class="tag gray">${i.em} ${esc(i.name)} ×${i.qty}</span>`).join('')}</div></div>`).join('')
  : `<div class="card empty"><div class="em">📦</div><h3>Ainda não fez pedidos neste dispositivo</h3><a href="#/produtos" class="btn pri">Ir às compras</a></div>`}`);
}
ACT.track = (f, d) => {
  const ph = d.phone.replace(/\D/g,'').replace(/^258/,'');
  STATE.trackRes = DB.orders.find(o=>o.id.toUpperCase()===d.id.trim().toUpperCase() && o.phone===ph) || false;
  render();
};
function viewOrder(id){
  const o = DB.orders.find(x=>x.id===id);
  if(!o) return storeShell(`<div class="card empty" style="margin-top:20px"><div class="em">📦</div><h3>Pedido não encontrado</h3></div>`);
  const steps = FLOW.map(s=>({s, h:o.history.find(h=>h.s===s)}));
  return storeShell(`<div style="margin-top:22px" class="row between wrap"><h2 style="margin:0">Pedido ${o.id} ${statusTag(o.status)}</h2><a href="#/pedidos" class="btn sm">← Os meus pedidos</a></div>
  <div class="grid" style="grid-template-columns:1fr 360px;align-items:start;margin-top:14px" id="cartGrid">
    <div class="card p">
      ${o.status==='pendente' && o.payment==='cod' ? `<div style="padding:12px;border-radius:10px;background:var(--pri-l);margin-bottom:12px">💵 Pagamento na entrega: tenha <b>${fmt(o.total)}</b> disponível (numerário ou POS).</div>`:''}
      <h3>Estado da entrega</h3>${trackBar(o)}
      <div class="timeline" style="margin-top:16px">${steps.map(x=>`<div class="step ${x.h || (isOk(o) && FLOW.indexOf(x.s) <= FLOW.indexOf(o.status)) ?'done':''}"><b>${stInfo(x.s).label}</b><div class="small muted">${x.h?fdt(x.h.t):'—'}</div></div>`).join('')}
      ${['cancelado','devolvido'].includes(o.status)?`<div class="step done"><b style="color:var(--red)">${stInfo(o.status).label}</b></div>`:''}</div>
      <h3>Artigos</h3>
      ${o.items.map(i=>`<div class="list-item"><span style="font-size:28px">${i.em}</span><div class="grow">${esc(i.name)}<div class="small muted">${i.qty} × ${fmt(i.price)} · ${esc((seller(i.seller)||{}).name)}</div></div><b>${fmt(i.price*i.qty)}</b></div>`).join('')}
    </div>
    <div class="card p"><h3>Resumo</h3>
      <div class="sum-row"><span>Subtotal</span><span>${fmt(o.subtotal)}</span></div>
      <div class="sum-row"><span>Entrega</span><span>${o.shipping?fmt(o.shipping):'Grátis'}</span></div>
      ${o.discount?`<div class="sum-row"><span>Desconto ${esc(o.coupon)}</span><span>−${fmt(o.discount)}</span></div>`:''}
      <div class="sum-row total"><span>Total</span><span>${fmt(o.total)}</span></div>
      <div style="margin-top:14px" class="small"><b>Pagamento:</b> ${payM(o.payment).name} ${o.paid?'<span class="tag">Pago</span>':'<span class="tag amber">Por pagar</span>'}<br><b>Entrega:</b> ${o.delivery==='recolha'?'Ponto de recolha':'Domicílio'} — ${esc(o.address)}, ${esc(o.city)}, ${prov(o.province).name}<br><b>Prazo estimado:</b> ${zone(o.province).eta}<br><b>Contacto:</b> ${esc(o.cname)} · ${esc(o.phone)}</div>
      <a class="btn block" style="margin-top:14px;background:#25d366;color:#fff;border-color:#25d366" target="_blank" rel="noopener" href="https://wa.me/${DB.settings.whatsapp}?text=${encodeURIComponent('Olá, tenho uma questão sobre o pedido '+o.id)}">💬 Falar com o apoio</a>
    </div>
  </div>`);
}

function viewFavs(){
  const list = DB.favs.map(prod).filter(Boolean);
  return storeShell(`<h2 style="margin:22px 0 12px">Favoritos</h2>${list.length?`<div class="products">${list.map(productCard).join('')}</div>`:`<div class="card empty"><div class="em">🤍</div><h3>Ainda não tem favoritos</h3><p>Toque no coração de um produto para o guardar aqui.</p></div>`}`);
}

function viewSell(){
  return storeShell(`
  <section class="hero-main" style="margin-top:18px;min-height:auto"><span class="tag" style="background:rgba(255,255,255,.18);color:#fff">Para vendedores</span><h1>Abra a sua loja no KL Market</h1><p>Venda para todo o país, receba em M-Pesa ou conta bancária, e deixe a entrega connosco. Sem mensalidade: paga apenas uma comissão por venda.</p><div class="big-emoji">🏪</div></section>
  <div class="grid g3" style="margin-top:16px">
    <div class="card p"><h3>📈 Comissões transparentes</h3><p class="muted">De 7% a 12% conforme a categoria — abaixo da faixa de 10–19% praticada pelos grandes marketplaces.</p></div>
    <div class="card p"><h3>💸 Recebimentos rápidos</h3><p class="muted">Liquidação semanal para M-Pesa, e-Mola ou conta BIM/BCI, com extracto detalhado.</p></div>
    <div class="card p"><h3>🚚 Logística incluída</h3><p class="muted">Recolha na sua loja e entrega nas 11 províncias, ao domicílio ou em pontos de recolha.</p></div>
  </div>
  <div class="grid" style="grid-template-columns:1fr 1fr;margin-top:16px" id="cartGrid">
    <div class="card p"><h3>Comece a vender hoje</h3>
      <p class="muted">Crie a sua conta de vendedor: publica os produtos, controla o stock, prepara as encomendas e acompanha o saldo no seu painel.</p>
      ${me() && hasRole(me(),'vendedor') ? `<a href="#/vendedor" class="btn pri block lg">Abrir o painel do vendedor</a>` : me() ? `<button class="btn pri block lg" data-act="becomeRole" data-r="vendedor">🏪 Criar a minha loja</button>` : `<a href="#/entrar?modo=registo&tipo=vendedor" class="btn pri block lg">Criar conta de vendedor</a><a href="#/entrar?next=%2Fvendedor" class="btn block" style="margin-top:8px">Já tenho conta</a>`}
      <p class="small muted">A equipa KL Market verifica os dados e activa a loja em até 48h. Quer ganhar sem stock? Conheça o <a href="#/afiliados" style="color:var(--pri)">programa de afiliados</a>.</p>
    </div>
    <div class="card p"><h3>Como funciona</h3>
      <div class="timeline"><div class="step done"><b>1. Registe-se</b><div class="small muted">Preencha o formulário com os dados da loja.</div></div><div class="step done"><b>2. Verificação</b><div class="small muted">Confirmamos a identidade e o NUIT.</div></div><div class="step done"><b>3. Publique produtos</b><div class="small muted">Fotos, preço em MT e stock.</div></div><div class="step done"><b>4. Venda e receba</b><div class="small muted">Nós tratamos do pagamento e da entrega.</div></div></div>
    </div>
  </div>`);
}
ACT.newSeller = (f, d) => {
  if(!validPhone(d.phone)){ toast('Telemóvel inválido','err'); return; }
  DB.sellers.push({id:'S'+(DB.sellers.length+1)+'_'+Date.now().toString(36), name:d.name.trim(), about:d.about.trim(), province:d.province, phone:d.phone, nuit:d.nuit, verified:false, commission:10, status:'pendente', rating:0, joined:Date.now()});
  save(); f.reset(); toast('✅ Pedido enviado! Acompanhe a aprovação no painel (Vendedores).');
};

function viewCompare(){
  const M = [
    ['Mercado Livre','América Latina (Brasil, Argentina, México…)','Não opera em Moçambique','Comissão por categoria: ~10–14% (Clássico) e ~15–19% (Premium); custo logístico por peso desde mar/2026','Mercado Pago, logística Full, reputação do vendedor por cores, perguntas no anúncio','Reputação do vendedor, lojas oficiais, contas de vendedor e programa de afiliados'],
    ['Shopee','Sudeste Asiático e Brasil','Não opera em Moçambique','No Brasil ~20% + taxa fixa para itens baratos; varia por país','Ofertas relâmpago, cupões, moedas, chat, Live e vídeo','Ofertas relâmpago com contagem, cupões, links de afiliado com comissão'],
    ['Amazon','Global; Amazon.co.za na África do Sul desde 2024','Sem loja local; compras via reencaminhadores, com custos altos','Comissão por categoria (8–15% típico) + FBA','Buy Box, Prime, FBA, avaliações verificadas','Avaliações, produtos relacionados, painel do vendedor (Seller Central) e afiliados (Associates)'],
    ['Shein','Global, cross-border a partir da China','Envio internacional; taxas aduaneiras pagas à chegada','Modelo próprio (vende o seu stock)','3–5 mil novos artigos por semana, algoritmos de tendência','Catálogo de moda dinâmico, filtros visuais'],
    ['AliExpress','Global, cross-border','Envia, mas com prazos de semanas e alfândega pela AT','~5–8% por categoria','Preços muito baixos, protecção do comprador','Protecção do comprador, devolução garantida'],
    ['Jumia','8 países africanos','Não opera em Moçambique','Comissão por categoria + logística','JumiaPay, pontos de recolha, pagamento na entrega','Pontos de recolha e pagamento na entrega'],
    ['Temu','Global, cross-border','Disponibilidade limitada','Modelo próprio','Gamificação, preços agressivos','—'],
    ['OLX / Facebook / WhatsApp','Local','Principal canal informal em MZ','Grátis (classificados)','Contacto directo, negociação','Botão “Encomendar por WhatsApp”'],
    ['Lojas locais (Compra.co.mz, Izyshop, Xava…)','Moçambique','Activas, em nichos (tecnologia, mercearia)','Vendem stock próprio','Conhecimento local, entrega em Maputo','Foco em Maputo + expansão às províncias']
  ];
  return storeShell(`
  <div style="margin-top:22px"><h2 style="margin:0">Análise de marketplaces e o que isso significa para Moçambique</h2><p class="muted">Comparação dos principais marketplaces globais com a realidade moçambicana, e as funcionalidades que o KL Market adoptou.</p></div>
  <div class="kpis" style="margin:14px 0">
    <div class="card kpi"><div class="lbl">Mercado e-commerce MZ (2025)</div><div class="val">≈ 117 M USD</div><div class="small muted">crescimento previsto ~23% ao ano até 2029</div></div>
    <div class="card kpi"><div class="lbl">Maior categoria online</div><div class="val">Electrónicos</div><div class="small muted">~24% das receitas; depois lazer e moda</div></div>
    <div class="card kpi"><div class="lbl">Contas de carteira móvel</div><div class="val">12 M+</div><div class="small muted">M-Pesa, e-Mola e mKesh</div></div>
    <div class="card kpi"><div class="lbl">População &lt; 25 anos</div><div class="val">≈ 65%</div><div class="small muted">público jovem e mobile-first</div></div>
  </div>
  <div class="card scroll-x"><table class="cmp-table"><thead><tr><th>Marketplace</th><th>Onde opera</th><th>Moçambique</th><th>Taxas ao vendedor</th><th>Pontos fortes</th><th>Adoptado no KL Market</th></tr></thead>
  <tbody>${M.map(r=>`<tr><td><b>${r[0]}</b></td><td>${r[1]}</td><td>${/Não opera|limitada|Sem loja/.test(r[2])?`<span class="tag red">${r[2]}</span>`:`<span class="tag amber">${r[2]}</span>`}</td><td>${r[3]}</td><td>${r[4]}</td><td>${r[5]}</td></tr>`).join('')}</tbody></table></div>
  <div class="section-title"><h2>Conclusões</h2></div>
  <div class="grid g3">
    <div class="card p"><h3>1. Há um espaço livre</h3><p class="muted">Mercado Livre, Shopee e Jumia não operam no país; Amazon, Shein e AliExpress chegam só por envio internacional, lento e com alfândega. Um marketplace local com stock em Moçambique compete em prazo e confiança.</p></div>
    <div class="card p"><h3>2. O pagamento é móvel</h3><p class="muted">Poucos moçambicanos têm cartão. O checkout tem de começar pela carteira móvel (com validação do prefixo do número) e manter o pagamento na entrega.</p></div>
    <div class="card p"><h3>3. A logística decide</h3><p class="muted">Custos e prazos por província, pontos de recolha (modelo Jumia) e entrega grátis a partir de um valor mínimo aumentam a conversão fora de Maputo.</p></div>
    <div class="card p"><h3>4. Confiança primeiro</h3><p class="muted">Lojas oficiais verificadas, reputação e avaliações moderadas (Mercado Livre/Amazon) reduzem o receio de comprar online.</p></div>
    <div class="card p"><h3>5. Promoção que engaja</h3><p class="muted">Ofertas relâmpago com contagem e cupões (Shopee) funcionam bem com um público jovem e muito activo nas redes sociais.</p></div>
    <div class="card p"><h3>6. WhatsApp é canal de venda</h3><p class="muted">Grande parte do comércio já acontece no WhatsApp e no Facebook: o KL Market integra encomenda e apoio por WhatsApp em vez de competir com eles.</p></div>
  </div>
  <p class="small muted" style="margin-top:16px">Fontes: ECDB (mercado e-commerce MZ), trade.gov (Country Commercial Guide), Banco de Moçambique/PawaPay (carteiras móveis), comparativos de comissões 2026 de marketplaces brasileiros, Reuters/Club of Mozambique. Valores aproximados — confirme as taxas actuais em cada plataforma.</p>`);
}

/* ---------- router ---------- */
let CHARTS = [];
function render(){
  if(location.hash !== render._h) closeModal(); render._h = location.hash;
  migrateAccounts();
  CHARTS.forEach(c=>{ try{c.destroy()}catch(e){} }); CHARTS = [];
  const h = location.hash.slice(1) || '/';
  const [path, qs] = h.split('?');
  const parts = path.split('/').filter(Boolean);
  const q = new URLSearchParams(qs||'');
  const app = $('#app');
  if(parts[0]==='admin'){ app.innerHTML = renderAdmin(parts[1]||'dashboard', parts, q); afterAdmin(parts[1]||'dashboard', q); return; }
  if(parts[0]!=='produtos'){ STATE.q=''; STATE.cat=''; }
  let html;
  switch(parts[0]){
    case undefined: html = viewHome(); break;
    case 'produtos': html = viewList(q); break;
    case 'produto': html = viewProduct(parts[1]); break;
    case 'carrinho': html = viewCart(); break;
    case 'checkout': html = viewCheckout(); break;
    case 'pedidos': html = viewOrders(); break;
    case 'pedido': html = viewOrder(parts[1]); break;
    case 'favoritos': html = viewFavs(); break;
    case 'vender': html = viewSell(); break;
    case 'comparar': html = viewCompare(); break;
    case 'entrar': html = viewLogin(q); break;
    case 'conta': html = viewAccount(q); break;
    case 'vendedor': html = viewSellerPanel(q); break;
    case 'afiliado': html = viewAffPanel(q); break;
    case 'afiliados': html = viewAffLanding(); break;
    default: html = storeShell(`<div class="card empty" style="margin-top:20px"><div class="em">🧭</div><h3>Página não encontrada</h3><a href="#/" class="btn pri">Início</a></div>`);
  }
  if(html) app.innerHTML = html;
  updateBadges();
  const cg = $('#cartGrid'); if(cg && innerWidth < 900) cg.style.gridTemplateColumns = '1fr';
}
let lastPath = '';
window.addEventListener('hashchange', () => {
  const p = location.hash.split('?')[0];
  render();
  if(p !== lastPath) window.scrollTo(0,0);
  lastPath = p;
});
setInterval(() => {
  const el = $('#countdown'); if(!el) return;
  let s = Math.max(0, Math.floor((DB.settings.flashEnds - Date.now())/1000));
  if(s===0){ DB.settings.flashEnds = Date.now()+9*3600e3; save(); }
  const hh = String(Math.floor(s/3600)).padStart(2,'0'), mm = String(Math.floor(s%3600/60)).padStart(2,'0'), ss = String(s%60).padStart(2,'0');
  el.innerHTML = `<span>${hh}</span>:<span>${mm}</span>:<span>${ss}</span>`;
}, 1000);
document.addEventListener('DOMContentLoaded', () => { lastPath = location.hash.split('?')[0]; render(); });
