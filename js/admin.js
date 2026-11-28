/* KL Market — painel de gestão (admin / vendedores) */
const DAY = 864e5;
const isOk = o => !['cancelado','devolvido'].includes(o.status);
const sum = (a, f) => a.reduce((s,x)=>s+f(x),0);
const commissionOf = o => sum(o.items, i => i.price*i.qty*((seller(i.seller)||{}).commission||10)/100);
const NAV = [
  ['Geral'],
  ['dashboard','📊','Visão geral'],
  ['pedidos','🧾','Pedidos', () => DB.orders.filter(o=>['pendente','pago','preparacao'].includes(o.status)).length],
  ['produtos','📦','Produtos', () => DB.products.filter(p=>p.stock<=5).length || ''],
  ['categorias','🗂️','Categorias'],
  ['Pessoas'],
  ['vendedores','🏪','Vendedores', () => DB.sellers.filter(s=>s.status==='pendente').length || ''],
  ['clientes','👥','Clientes'],
  ['afiliados','🤝','Afiliados', () => (DB.affiliates||[]).filter(a=>a.status==='pendente').length + (DB.affPayouts||[]).filter(p=>p.status==='pedido').length || ''],
  ['utilizadores','🔐','Contas'],
  ['Finanças & operações'],
  ['pagamentos','💳','Pagamentos'],
  ['logistica','🚚','Logística'],
  ['marketing','📣','Marketing'],
  ['xava','🤖','Chatbot Xava', () => (DB.xava?.logs||[]).filter(l=>!l.ok).length || ''],
  ['avaliacoes','⭐','Avaliações', () => DB.reviews.filter(r=>r.status==='pendente').length || ''],
  ['relatorios','📈','Relatórios'],
  ['definicoes','⚙️','Definições']
];

function adminShell(page, title, inner, actions=''){
  return `<div class="admin">
  <aside class="sidebar" id="sidebar">
    <a href="#/admin" class="logo" style="padding-left:8px"><img class="mark-img" src="img/logo-mark.svg" alt="" width="38" height="38"><span class="brand">${brandName()}</span></a>
    ${NAV.map(n => n.length===1 ? `<div class="grp">${n[0]}</div>` : (()=>{ const c = n[3] ? n[3]() : ''; return `<a href="#/admin/${n[0]}" class="${page===n[0]?'on':''}"><span>${n[1]}</span>${n[2]}${c?`<span class="cnt">${c}</span>`:''}</a>`; })()).join('')}
    <div class="grp">Atalhos</div>
    <a href="#/" target="_blank">🛍️ Ver loja</a>
    <a href="#/comparar">🌍 Análise de mercado</a>
    <a href="#" data-act="aLogout">🚪 Sair</a>
  </aside>
  <div class="amain">
    <div class="atop no-print">
      <button class="btn sm menu-toggle" onclick="document.getElementById('sidebar').classList.toggle('open')">☰</button>
      <h1>${title}</h1><div class="grow"></div>${actions}
      <button class="icon-btn" data-act="theme" title="Tema">🌓</button>
      <div class="row" style="gap:8px"><div class="avatar" style="background:var(--pri)">AD</div><div class="small" style="line-height:1.2"><b>Administrador</b><br><span class="muted">admin@klmarket.co.mz</span></div></div>
    </div>
    <div class="acontent" onclick="if(innerWidth<960)document.getElementById('sidebar').classList.remove('open')">${inner}</div>
  </div></div>`;
}

function renderAdmin(page, parts, q){
  if(!DB.session.admin) return adminLogin();
  const V = {dashboard:aDashboard, pedidos:aOrders, produtos:aProducts, categorias:aCategories, vendedores:aSellers, clientes:aCustomers,
    pagamentos:aPayments, logistica:aLogistics, marketing:aMarketing, avaliacoes:aReviews, relatorios:aReports, definicoes:aSettings, xava:aXava, afiliados:aAffiliates, utilizadores:aUsers};
  return (V[page] || aDashboard)(q);
}
function adminLogin(){
  return `<div class="login-wrap"><form class="card login-card" data-form="aLogin">
    <img src="img/logo.svg" alt="${esc(DB.settings.storeName)}" style="height:58px;margin-bottom:4px" class="login-logo">
    <h2 style="margin:10px 0 4px">Painel de gestão</h2><p class="muted small" style="margin-top:0">Entre para gerir pedidos, produtos, vendedores e pagamentos.</p>
    <div class="field"><label>Email</label><input class="input" name="email" value="admin@klmarket.co.mz" required></div>
    <div class="field"><label>Palavra-passe</label><input class="input" name="pass" type="password" value="admin123" required></div>
    <button class="btn pri block lg">Entrar</button>
    <p class="small muted" style="margin-top:12px">Acesso de demonstração já preenchido (admin@klmarket.co.mz / admin123).</p>
    <a href="#/" class="small" style="color:var(--pri)">← Voltar à loja</a>
  </form></div>`;
}
ACT.aLogin = (f, d) => {
  if(d.email.trim().toLowerCase()==='admin@klmarket.co.mz' && d.pass==='admin123'){ DB.session.admin = true; save(); render(); toast('Bem-vindo ao painel 👋'); }
  else toast('Credenciais inválidas','err');
};
ACT.aLogout = () => { DB.session.admin = false; save(); location.hash = '/'; };
ACT.aFilter = (f, d) => { const n = new URLSearchParams(); Object.entries(d).forEach(([k,v])=>{ if(v) n.set(k,v); }); location.hash = '/admin/'+f.dataset.page+(n.toString()?'?'+n:''); };

/* ---------- visão geral ---------- */
function periodStats(P){
  const now = Date.now();
  const cur = DB.orders.filter(o=>o.date >= now-P*DAY), prev = DB.orders.filter(o=>o.date < now-P*DAY && o.date >= now-2*P*DAY);
  const st = arr => { const ok = arr.filter(isOk); const rev = sum(ok, o=>o.total);
    return {rev, n:arr.length, avg: ok.length ? rev/ok.length : 0, com: sum(ok, commissionOf), cust: new Set(arr.map(o=>o.customer)).size, canc: arr.length ? arr.filter(o=>!isOk(o)).length/arr.length*100 : 0}; };
  return {cur, a:st(cur), b:st(prev)};
}
function delta(a, b, inverse=false){
  if(!b) return '<span class="small muted">—</span>';
  const d = (a-b)/b*100, up = d >= 0, good = inverse ? !up : up;
  return `<span class="delta ${good?'up':'down'} small">${up?'▲':'▼'} ${Math.abs(d).toFixed(1)}%</span> <span class="small muted">vs período anterior</span>`;
}
function kpi(lbl, val, d, ic, bg){ return `<div class="card kpi"><div class="ic" style="background:${bg}">${ic}</div><div class="lbl">${lbl}</div><div class="val">${val}</div>${d}</div>`; }
function aDashboard(q){
  const P = +q.get('p') || 30;
  const {cur, a, b} = periodStats(P);
  const ok = cur.filter(isOk);
  const prodAgg = {};
  ok.forEach(o=>o.items.forEach(i=>{ const x = prodAgg[i.pid] ||= {qty:0, rev:0}; x.qty += i.qty; x.rev += i.qty*i.price; }));
  const top = Object.entries(prodAgg).sort((x,y)=>y[1].rev-x[1].rev).slice(0,6);
  const sellAgg = {};
  ok.forEach(o=>o.items.forEach(i=>{ sellAgg[i.seller] = (sellAgg[i.seller]||0) + i.qty*i.price; }));
  const topS = Object.entries(sellAgg).sort((x,y)=>y[1]-x[1]).slice(0,5);
  const maxS = topS[0] ? topS[0][1] : 1;
  const low = DB.products.filter(p=>p.stock<=10).sort((x,y)=>x.stock-y.stock).slice(0,6);
  const pend = DB.orders.filter(o=>['pendente','pago','preparacao'].includes(o.status));
  const actions = `<div class="row" style="gap:4px">${[7,30,90].map(d=>`<a href="#/admin/dashboard?p=${d}" class="btn sm ${P===d?'pri':''}">${d} dias</a>`).join('')}</div>`;
  return adminShell('dashboard','Visão geral', `
  ${pend.length ? `<div class="card p row wrap" style="margin-bottom:16px;border-left:4px solid var(--acc)"><span style="font-size:22px">⏳</span><div class="grow"><b>${pend.length} pedidos aguardam acção</b><div class="small muted">${pend.filter(o=>o.status==='pendente').length} pendentes · ${pend.filter(o=>o.status==='pago').length} pagos por preparar · ${pend.filter(o=>o.status==='preparacao').length} em preparação</div></div><a href="#/admin/pedidos" class="btn sm pri">Gerir pedidos</a></div>`:''}
  <div class="kpis">
    ${kpi('Receita (GMV)', fmt0(a.rev), delta(a.rev,b.rev), '💰', '#d1fae5')}
    ${kpi('Pedidos', num(a.n), delta(a.n,b.n), '🧾', '#dbeafe')}
    ${kpi('Ticket médio', fmt0(a.avg), delta(a.avg,b.avg), '🛒', '#fef3c7')}
    ${kpi('Comissões KL', fmt0(a.com), delta(a.com,b.com), '🏦', '#ede9fe')}
    ${kpi('Clientes compradores', num(a.cust), delta(a.cust,b.cust), '👥', '#fce7f3')}
    ${kpi('Taxa de cancelamento', a.canc.toFixed(1)+'%', delta(a.canc,b.canc,true), '↩️', '#fee2e2')}
  </div>
  <div class="grid" style="grid-template-columns:2fr 1fr;margin-top:16px" id="dg1">
    <div class="card p"><div class="row between"><h3>Receita e pedidos por dia</h3><span class="small muted">últimos ${P} dias</span></div><div class="chart-box"><canvas id="chRev"></canvas></div></div>
    <div class="card p"><h3>Métodos de pagamento</h3><div class="chart-box"><canvas id="chPay"></canvas></div></div>
  </div>
  <div class="grid g3" style="margin-top:16px">
    <div class="card p"><h3>Vendas por província</h3><div class="chart-box sm"><canvas id="chProv"></canvas></div></div>
    <div class="card p"><h3>Vendas por categoria</h3><div class="chart-box sm"><canvas id="chCat"></canvas></div></div>
    <div class="card p"><h3>Estado dos pedidos</h3><div class="chart-box sm"><canvas id="chSt"></canvas></div></div>
  </div>
  <div class="grid g3" style="margin-top:16px">
    <div class="card p"><h3>Produtos mais vendidos</h3>${top.map(([id,x])=>{ const p = prod(id)||{name:id,em:'📦',cat:''}; return `<div class="list-item"><span style="font-size:24px;width:38px;height:38px;border-radius:9px;display:grid;place-items:center;background:${cat(p.cat).color}">${p.em}</span><div class="grow small"><b>${esc(p.name)}</b><div class="muted">${x.qty} unid.</div></div><b class="small">${fmt0(x.rev)}</b></div>`; }).join('')}</div>
    <div class="card p"><h3>Top vendedores</h3>${topS.map(([id,v])=>{ const s = seller(id)||{name:id}; return `<div style="margin-bottom:12px"><div class="row between small"><b>${esc(s.name)}</b><span>${fmt0(v)}</span></div><div class="progress"><i style="width:${v/maxS*100}%"></i></div></div>`; }).join('')}</div>
    <div class="card p"><h3>⚠️ Stock baixo</h3>${low.length ? low.map(p=>`<div class="list-item"><span style="font-size:24px">${p.em}</span><div class="grow small"><b>${esc(p.name)}</b><div class="muted">${esc((seller(p.seller)||{}).name)}</div></div><span class="tag ${p.stock<=3?'red':'amber'}">${p.stock} un.</span></div>`).join('') : '<p class="muted">Tudo em ordem.</p>'}<a href="#/admin/produtos?stock=low" class="btn sm block" style="margin-top:8px">Repor stock</a></div>
  </div>
  <div class="card" style="margin-top:16px"><div class="row between" style="padding:16px 18px 0"><h3>Pedidos recentes</h3><a href="#/admin/pedidos" class="btn sm">Ver todos</a></div>
    <div class="tbl-wrap">${ordersTable(DB.orders.slice(0,8))}</div></div>
  `, actions);
}
function afterAdmin(page, q){
  if(!DB.session.admin || typeof Chart === 'undefined') return;
  const dark = document.documentElement.dataset.theme==='dark';
  Chart.defaults.color = dark ? '#94a3b8' : '#64748b';
  Chart.defaults.borderColor = dark ? '#1f2a40' : '#e2e8f0';
  Chart.defaults.font.family = 'Inter, system-ui, sans-serif';
  const PALETTE = ['#059669','#f59e0b','#2563eb','#dc2626','#7c3aed','#0ea5e9','#db2777','#65a30d','#ea580c','#475569','#14b8a6','#a16207'];
  const mk = (id, cfg) => { const el = document.getElementById(id); if(el) CHARTS.push(new Chart(el, cfg)); };
  const grid = $('#dg1'); if(grid && innerWidth<900) grid.style.gridTemplateColumns='1fr';
  if(page==='dashboard'){
    const P = +q.get('p') || 30, now = Date.now();
    const days = [...Array(P)].map((_,i)=>{ const d = new Date(now-(P-1-i)*DAY); d.setHours(0,0,0,0); return d.getTime(); });
    const rev = days.map(()=>0), cnt = days.map(()=>0);
    DB.orders.forEach(o=>{ const d = new Date(o.date); d.setHours(0,0,0,0); const i = days.indexOf(d.getTime()); if(i>=0){ cnt[i]++; if(isOk(o)) rev[i]+=o.total; } });
    mk('chRev', {type:'bar', data:{labels:days.map(d=>new Date(d).toLocaleDateString('pt-PT',{day:'2-digit',month:'2-digit'})), datasets:[
      {type:'line', label:'Receita (MT)', data:rev, borderColor:'#059669', backgroundColor:'rgba(5,150,105,.12)', fill:true, tension:.35, yAxisID:'y', pointRadius:0, borderWidth:2.5},
      {type:'bar', label:'Pedidos', data:cnt, backgroundColor:'rgba(245,179,1,.55)', borderRadius:4, yAxisID:'y1'}]},
      options:{maintainAspectRatio:false, interaction:{mode:'index',intersect:false}, plugins:{legend:{position:'bottom'}, tooltip:{callbacks:{label:c=>c.dataset.label+': '+(c.datasetIndex===0?fmt0(c.raw):c.raw)}}},
        scales:{y:{ticks:{callback:v=>nf0.format(v/1000)+'k'}}, y1:{position:'right', grid:{display:false}, ticks:{precision:0}}, x:{grid:{display:false}, ticks:{maxTicksLimit:10}}}}});
    const cur = DB.orders.filter(o=>o.date>=now-P*DAY && isOk(o));
    const byPay = PAYMENTS.map(m=>sum(cur.filter(o=>o.payment===m.id), o=>o.total));
    mk('chPay', {type:'doughnut', data:{labels:PAYMENTS.map(m=>m.name), datasets:[{data:byPay, backgroundColor:PAYMENTS.map(m=>m.color), borderWidth:2, borderColor: dark?'#111a2c':'#fff'}]}, options:{maintainAspectRatio:false, cutout:'62%', plugins:{legend:{position:'bottom', labels:{boxWidth:12}}, tooltip:{callbacks:{label:c=>c.label+': '+fmt0(c.raw)}}}}});
    const byProv = PROVINCES.map(p=>sum(cur.filter(o=>o.province===p.id), o=>o.total));
    mk('chProv', {type:'bar', data:{labels:PROVINCES.map(p=>p.name.replace(' Cidade',' C.').replace(' Província',' P.')), datasets:[{data:byProv, backgroundColor:'#059669', borderRadius:5}]}, options:{indexAxis:'y', maintainAspectRatio:false, plugins:{legend:{display:false}, tooltip:{callbacks:{label:c=>fmt0(c.raw)}}}, scales:{x:{ticks:{callback:v=>nf0.format(v/1000)+'k'}}, y:{grid:{display:false}, ticks:{font:{size:11}}}}}});
    const cats = allCats(), byCat = cats.map(c=>sum(cur, o=>sum(o.items.filter(i=>(prod(i.pid)||{}).cat===c.id), i=>i.price*i.qty)));
    const ordC = cats.map((c,i)=>[c,byCat[i]]).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]);
    mk('chCat', {type:'bar', data:{labels:ordC.map(x=>x[0].em+' '+x[0].name), datasets:[{data:ordC.map(x=>x[1]), backgroundColor:PALETTE, borderRadius:5}]}, options:{indexAxis:'y', maintainAspectRatio:false, plugins:{legend:{display:false}, tooltip:{callbacks:{label:c=>fmt0(c.raw)}}}, scales:{x:{ticks:{callback:v=>nf0.format(v/1000)+'k'}}, y:{grid:{display:false}, ticks:{font:{size:11}}}}}});
    const all = DB.orders.filter(o=>o.date>=now-P*DAY);
    mk('chSt', {type:'doughnut', data:{labels:ORDER_STATUS.map(s=>s.label), datasets:[{data:ORDER_STATUS.map(s=>all.filter(o=>o.status===s.id).length), backgroundColor:['#f59e0b','#2563eb','#7c3aed','#0ea5e9','#059669','#dc2626','#94a3b8'], borderWidth:2, borderColor: dark?'#111a2c':'#fff'}]}, options:{maintainAspectRatio:false, cutout:'60%', plugins:{legend:{position:'right', labels:{boxWidth:10, font:{size:11}}}}}});
  }
  if(page==='pagamentos'){
    const ok = DB.orders.filter(isOk);
    const months = [...Array(6)].map((_,i)=>{ const d = new Date(); d.setDate(1); d.setMonth(d.getMonth()-5+i); return d; });
    mk('chPayM', {type:'bar', data:{labels:months.map(d=>d.toLocaleDateString('pt-PT',{month:'short'})), datasets:PAYMENTS.map(m=>({label:m.name, backgroundColor:m.color, borderRadius:3, data:months.map(d=>sum(ok.filter(o=>o.payment===m.id && new Date(o.date).getMonth()===d.getMonth() && new Date(o.date).getFullYear()===d.getFullYear()), o=>o.total))}))},
      options:{maintainAspectRatio:false, plugins:{legend:{position:'bottom'}, tooltip:{callbacks:{label:c=>c.dataset.label+': '+fmt0(c.raw)}}}, scales:{x:{stacked:true, grid:{display:false}}, y:{stacked:true, ticks:{callback:v=>nf0.format(v/1000)+'k'}}}}});
  }
  if(page==='relatorios'){
    const months = [...Array(6)].map((_,i)=>{ const d = new Date(); d.setDate(1); d.setMonth(d.getMonth()-5+i); return d; });
    const inM = (o,d) => new Date(o.date).getMonth()===d.getMonth() && new Date(o.date).getFullYear()===d.getFullYear();
    mk('chRep', {type:'line', data:{labels:months.map(d=>d.toLocaleDateString('pt-PT',{month:'short',year:'2-digit'})), datasets:[
      {label:'Receita', data:months.map(d=>sum(DB.orders.filter(o=>isOk(o)&&inM(o,d)), o=>o.total)), borderColor:'#059669', backgroundColor:'rgba(5,150,105,.15)', fill:true, tension:.3},
      {label:'Comissões', data:months.map(d=>sum(DB.orders.filter(o=>isOk(o)&&inM(o,d)), commissionOf)), borderColor:'#7c3aed', tension:.3}]},
      options:{maintainAspectRatio:false, plugins:{legend:{position:'bottom'}, tooltip:{callbacks:{label:c=>c.dataset.label+': '+fmt0(c.raw)}}}, scales:{y:{ticks:{callback:v=>nf0.format(v/1000)+'k'}}}}});
  }
}

/* ---------- pedidos ---------- */
function ordersTable(list){
  return `<table class="tbl"><thead><tr><th>Pedido</th><th>Data</th><th>Cliente</th><th>Província</th><th>Artigos</th><th>Total</th><th>Pagamento</th><th>Estado</th><th></th></tr></thead><tbody>
  ${list.map(o=>`<tr style="cursor:pointer" data-act="aOrder" data-id="${o.id}"><td><b>${o.id}</b></td><td>${fdt(o.date)}</td><td>${esc(o.cname)}<div class="small muted">${esc(o.phone)}</div></td><td>${prov(o.province).name}</td><td>${o.items.reduce((a,b)=>a+b.qty,0)}</td><td><b>${fmt0(o.total)}</b></td>
  <td><span class="pay-logo" style="background:${payM(o.payment).color};width:auto;height:auto;padding:2px 7px;display:inline-block;border-radius:6px;font-size:11px">${o.payment==='cod'?'Na entrega':payM(o.payment).name.split(' ')[0]}</span> ${o.paid?'':'<span class="tag amber">por pagar</span>'}</td><td>${statusTag(o.status)}</td><td><button class="btn sm">Ver</button></td></tr>`).join('') || '<tr><td colspan="9" class="muted" style="text-align:center;padding:30px">Sem pedidos</td></tr>'}
  </tbody></table>`;
}
function aOrders(q){
  const st = q.get('st')||'', s = (q.get('s')||'').toLowerCase(), pv = q.get('pv')||'', pm = q.get('pm')||'', pg = +q.get('pg')||1;
  let list = DB.orders;
  if(st) list = list.filter(o=>o.status===st);
  if(pv) list = list.filter(o=>o.province===pv);
  if(pm) list = list.filter(o=>o.payment===pm);
  if(s) list = list.filter(o=>(o.id+' '+o.cname+' '+o.phone).toLowerCase().includes(s));
  const per = 25, pages = Math.max(1, Math.ceil(list.length/per));
  const base = new URLSearchParams(q); base.delete('pg');
  const tabs = [['','Todos',DB.orders.length]].concat(ORDER_STATUS.map(x=>[x.id,x.label,DB.orders.filter(o=>o.status===x.id).length]));
  return adminShell('pedidos','Pedidos', `
  <div class="tabs">${tabs.map(([id,l,n])=>{ const u = new URLSearchParams(base); id?u.set('st',id):u.delete('st'); return `<button class="${st===id?'on':''}" onclick="location.hash='/admin/pedidos?${u}'">${l} <span class="muted small">${n}</span></button>`; }).join('')}</div>
  <form class="toolbar" data-form="aFilter" data-page="pedidos">
    <input type="hidden" name="st" value="${st}">
    <input class="input" name="s" placeholder="🔍 Nº, cliente ou telemóvel" value="${esc(q.get('s')||'')}">
    <select class="input" name="pv"><option value="">Todas as províncias</option>${PROVINCES.map(p=>`<option value="${p.id}" ${pv===p.id?'selected':''}>${p.name}</option>`).join('')}</select>
    <select class="input" name="pm"><option value="">Todos os pagamentos</option>${PAYMENTS.map(p=>`<option value="${p.id}" ${pm===p.id?'selected':''}>${p.name}</option>`).join('')}</select>
    <button class="btn pri">Filtrar</button><a class="btn" href="#/admin/pedidos">Limpar</a>
    <div class="grow"></div><span class="muted small">${list.length} pedidos · ${fmt0(sum(list.filter(isOk),o=>o.total))}</span>
  </form>
  <div class="card"><div class="tbl-wrap">${ordersTable(list.slice((pg-1)*per, pg*per))}</div>
  <div class="row between" style="padding:12px 16px"><span class="small muted">Página ${pg} de ${pages}</span><div class="row" style="gap:6px">
    ${pg>1?`<a class="btn sm" href="#/admin/pedidos?${base}&pg=${pg-1}">← Anterior</a>`:''}${pg<pages?`<a class="btn sm" href="#/admin/pedidos?${base}&pg=${pg+1}">Seguinte →</a>`:''}</div></div></div>`,
  `<button class="btn sm" data-act="exportOrders">⬇ Exportar CSV</button>`);
}
ACT.aOrder = a => {
  const o = DB.orders.find(x=>x.id===a.dataset.id); if(!o) return;
  const i = FLOW.indexOf(o.status), next = i>=0 && i<FLOW.length-1 ? FLOW[i+1] : null;
  openModal(`Pedido ${o.id} ${statusTag(o.status)}`, `
    <div class="grid g2">
      <div><div class="small muted">Cliente</div><b>${esc(o.cname)}</b><div class="small">${esc(o.phone)} ${walletOf(o.phone)?'· '+walletOf(o.phone).name:''}</div></div>
      <div><div class="small muted">Entrega (${o.delivery==='recolha'?'ponto de recolha':'domicílio'})</div><div class="small">${esc(o.address)}<br>${esc(o.city)}, ${prov(o.province).name} · ${zone(o.province).eta}</div></div>
    </div>
    ${o.notes?`<p class="small" style="background:var(--bg);padding:8px;border-radius:8px">📝 ${esc(o.notes)}</p>`:''}
    <table class="tbl" style="margin-top:14px"><thead><tr><th>Artigo</th><th>Vendedor</th><th>Qtd</th><th>Total</th></tr></thead><tbody>
    ${o.items.map(i=>`<tr><td>${i.em} ${esc(i.name)}</td><td class="small">${esc((seller(i.seller)||{}).name)}</td><td>${i.qty}</td><td>${fmt(i.price*i.qty)}</td></tr>`).join('')}</tbody></table>
    <div style="max-width:300px;margin-left:auto;margin-top:10px">
      <div class="sum-row"><span>Subtotal</span><span>${fmt(o.subtotal)}</span></div><div class="sum-row"><span>Entrega</span><span>${fmt(o.shipping)}</span></div>
      ${o.discount?`<div class="sum-row"><span>Desconto ${esc(o.coupon||'')}</span><span>−${fmt(o.discount)}</span></div>`:''}
      <div class="sum-row total"><span>Total</span><span>${fmt(o.total)}</span></div>
      <div class="small muted">Comissão KL: ${fmt(commissionOf(o))}</div>
    </div>
    <div class="small" style="margin-top:12px"><b>Pagamento:</b> ${payM(o.payment).name} — ${o.paid?'<span class="tag">Pago</span>':'<span class="tag amber">Por pagar</span>'}${o.userId?` · <b>Conta:</b> ${esc((DB.users.find(x=>x.id===o.userId)||{}).name||o.userId)}`:''}${o.aff?` · <b>Afiliado:</b> <code>${esc(o.aff)}</code> (${fmt(o.affCom||0)}, ${affStatus(o)})`:''}</div>
    <h3 style="margin-top:16px">Histórico</h3><div class="timeline">${o.history.map(h=>`<div class="step done"><b>${stInfo(h.s).label}</b> <span class="small muted">${fdt(h.t)}</span></div>`).join('')}</div>
    <div class="field" style="margin-top:10px"><label>Alterar estado manualmente</label><select class="input" id="stSel">${ORDER_STATUS.map(s=>`<option value="${s.id}" ${s.id===o.status?'selected':''}>${s.label}</option>`).join('')}</select></div>`,
    `<button class="btn" data-act="invoice" data-id="${o.id}">🖨 Factura</button>
     ${!o.paid && isOk(o) ? `<button class="btn" data-act="aPaid" data-id="${o.id}">💰 Marcar pago</button>`:''}
     <button class="btn" data-act="aSetSt" data-id="${o.id}">Guardar estado</button>
     ${next?`<button class="btn pri" data-act="aNext" data-id="${o.id}" data-s="${next}">→ ${stInfo(next).label}</button>`:''}`, 'lg');
};
function setStatus(o, s){
  if(o.status===s) return;
  const wasOk = isOk(o);
  o.status = s; o.history.push({s, t:Date.now()});
  if(s==='pago' || (s==='entregue' && o.payment==='cod')) o.paid = true;
  if(wasOk && !isOk(o)) o.items.forEach(i=>{ const p = prod(i.pid); if(p){ p.stock += i.qty; p.sold = Math.max(0, p.sold-i.qty); } });
  if(!wasOk && isOk(o)) o.items.forEach(i=>{ const p = prod(i.pid); if(p){ p.stock = Math.max(0, p.stock-i.qty); p.sold += i.qty; } });
  save();
}
ACT.aNext = a => { const o = DB.orders.find(x=>x.id===a.dataset.id); setStatus(o, a.dataset.s); closeModal(); render(); toast(`Pedido ${o.id}: ${stInfo(a.dataset.s).label}`); };
ACT.aSetSt = a => { const o = DB.orders.find(x=>x.id===a.dataset.id), s = $('#stSel').value;
  const go = () => { setStatus(o, s); closeModal(); render(); toast(`Pedido ${o.id}: ${stInfo(s).label}`); };
  if(['cancelado','devolvido'].includes(s)) confirmBox(`Marcar o pedido ${o.id} como <b>${stInfo(s).label}</b>? O stock dos artigos será reposto.`, go, 'Sim, alterar'); else go(); };
ACT.aPaid = a => { const o = DB.orders.find(x=>x.id===a.dataset.id); o.paid = true; if(o.status==='pendente') setStatus(o,'pago'); save(); closeModal(); render(); toast('Pagamento registado'); };
ACT.invoice = a => {
  const o = DB.orders.find(x=>x.id===a.dataset.id), S = DB.settings, vat = o.total - o.total/(1+S.vat/100);
  const w = window.open('', '_blank'); if(!w){ toast('Permita pop-ups para imprimir','err'); return; }
  w.document.write(`<html><head><title>Factura ${o.id}</title><style>body{font-family:system-ui;padding:30px;color:#0f172a}table{width:100%;border-collapse:collapse;margin-top:20px}td,th{border-bottom:1px solid #ddd;padding:8px;text-align:left}.r{text-align:right}h1{color:#059669;margin:0}</style></head><body>
  <div style="display:flex;justify-content:space-between"><div><img src="${location.origin+location.pathname.replace(/[^/]*$/,'')}img/logo.svg" alt="${esc(S.storeName)}" style="height:64px"><div>${esc(S.slogan)}<br>${esc(S.email)} · +${S.whatsapp}</div></div><div class="r"><h2 style="margin:0">FACTURA-RECIBO</h2>Nº ${o.id}<br>${fdate(o.date)}</div></div>
  <p><b>Cliente:</b> ${esc(o.cname)} · ${esc(o.phone)}<br><b>Endereço:</b> ${esc(o.address)}, ${esc(o.city)}, ${prov(o.province).name}</p>
  <table><tr><th>Descrição</th><th>Qtd</th><th class="r">Preço unit.</th><th class="r">Total</th></tr>
  ${o.items.map(i=>`<tr><td>${esc(i.name)}</td><td>${i.qty}</td><td class="r">${fmt(i.price)}</td><td class="r">${fmt(i.price*i.qty)}</td></tr>`).join('')}
  <tr><td colspan="3" class="r">Entrega</td><td class="r">${fmt(o.shipping)}</td></tr>
  ${o.discount?`<tr><td colspan="3" class="r">Desconto</td><td class="r">−${fmt(o.discount)}</td></tr>`:''}
  <tr><td colspan="3" class="r">Base tributável</td><td class="r">${fmt(o.total-vat)}</td></tr>
  <tr><td colspan="3" class="r">IVA ${S.vat}%</td><td class="r">${fmt(vat)}</td></tr>
  <tr><th colspan="3" class="r">TOTAL</th><th class="r">${fmt(o.total)}</th></tr></table>
  <p>Pagamento: ${payM(o.payment).name} — ${o.paid?'PAGO':'POR PAGAR'}</p><p style="color:#64748b;font-size:12px">Documento de demonstração gerado pelo KL Market.</p>
  <script>window.onload=()=>window.print()<\/script></body></html>`);
  w.document.close();
};
ACT.exportOrders = () => {
  download('pedidos-klmarket.csv', toCSV([['Pedido','Data','Cliente','Telemóvel','Província','Cidade','Subtotal','Entrega','Desconto','Total','Pagamento','Pago','Estado','Comissão']]
    .concat(DB.orders.map(o=>[o.id, new Date(o.date).toISOString().slice(0,16).replace('T',' '), o.cname, o.phone, prov(o.province).name, o.city, o.subtotal, o.shipping, o.discount, o.total, payM(o.payment).name, o.paid?'Sim':'Não', stInfo(o.status).label, commissionOf(o).toFixed(2)]))));
};

/* ---------- produtos ---------- */
function aProducts(q){
  const s = (q.get('s')||'').toLowerCase(), c = q.get('c')||'', sl = q.get('sl')||'', low = q.get('stock')==='low';
  let list = DB.products;
  if(s) list = list.filter(p=>(p.name+' '+p.sku).toLowerCase().includes(s));
  if(c) list = list.filter(p=>p.cat===c);
  if(sl) list = list.filter(p=>p.seller===sl);
  if(low) list = list.filter(p=>p.stock<=10);
  const stockVal = sum(DB.products, p=>p.stock*p.price);
  return adminShell('produtos','Produtos', `
  <div class="kpis" style="margin-bottom:16px">
    ${kpi('Produtos activos', num(DB.products.filter(p=>p.status==='activo').length), '<span class="small muted">de '+DB.products.length+' no catálogo</span>', '📦', '#dbeafe')}
    ${kpi('Valor em stock', fmt0(stockVal), '<span class="small muted">a preço de venda</span>', '🏷️', '#d1fae5')}
    ${kpi('Stock baixo (≤10)', num(DB.products.filter(p=>p.stock<=10).length), '<a href="#/admin/produtos?stock=low" class="small" style="color:var(--pri)">ver lista →</a>', '⚠️', '#fef3c7')}
    ${kpi('Esgotados', num(DB.products.filter(p=>p.stock===0).length), '<span class="small muted">sem unidades</span>', '⛔', '#fee2e2')}
  </div>
  <form class="toolbar" data-form="aFilter" data-page="produtos">
    <input class="input" name="s" placeholder="🔍 Nome ou SKU" value="${esc(q.get('s')||'')}">
    <select class="input" name="c"><option value="">Todas as categorias</option>${allCats().map(x=>`<option value="${x.id}" ${c===x.id?'selected':''}>${x.name}</option>`).join('')}</select>
    <select class="input" name="sl"><option value="">Todos os vendedores</option>${DB.sellers.map(x=>`<option value="${x.id}" ${sl===x.id?'selected':''}>${esc(x.name)}</option>`).join('')}</select>
    ${low?'<input type="hidden" name="stock" value="low"><span class="tag amber">Stock baixo</span>':''}
    <button class="btn pri">Filtrar</button><a class="btn" href="#/admin/produtos">Limpar</a>
  </form>
  <div class="card"><div class="tbl-wrap"><table class="tbl"><thead><tr><th></th><th>Produto</th><th>Categoria</th><th>Vendedor</th><th>Preço</th><th>Stock</th><th>Vendidos</th><th>Estado</th><th>Acções</th></tr></thead><tbody>
  ${list.map(p=>`<tr><td>${thumb(p,'thumb')}</td><td><b>${esc(p.name)}</b><div class="small muted">${esc(p.sku)} ${p.flash?'· ⚡ relâmpago':''}</div></td><td>${cat(p.cat).em} ${cat(p.cat).name}</td><td class="small">${esc((seller(p.seller)||{}).name)}</td>
  <td><b>${fmt0(p.price)}</b>${p.oldPrice>p.price?`<div class="small price-old">${fmt0(p.oldPrice)}</div>`:''}</td>
  <td><span class="tag ${p.stock===0?'red':p.stock<=10?'amber':''}">${p.stock}</span></td><td>${num(p.sold)}</td>
  <td>${p.status==='activo'?'<span class="tag">Activo</span>':'<span class="tag gray">Inactivo</span>'}</td>
  <td><button class="btn sm" data-act="aEditProd" data-id="${p.id}">✏️ Editar</button> <button class="btn sm" data-act="aStock" data-id="${p.id}">+ Stock</button> <button class="btn sm ghost" data-act="aDelProd" data-id="${p.id}" title="Eliminar">🗑</button></td></tr>`).join('') || '<tr><td colspan="9" class="muted" style="text-align:center;padding:30px">Nenhum produto</td></tr>'}
  </tbody></table></div></div>`,
  `<button class="btn sm" data-act="exportProds">⬇ CSV</button><button class="btn sm pri" data-act="aEditProd" data-id="">+ Novo produto</button>`);
}
ACT.aEditProd = a => {
  const p = prod(a.dataset.id) || {name:'', cat:'tel', price:'', oldPrice:'', stock:10, em:'📦', seller:DB.sellers[0].id, desc:'', img:'', flash:false, status:'activo', freeShip:false};
  openModal(p.id ? 'Editar produto' : 'Novo produto', `<form data-form="aSaveProd" data-id="${p.id||''}" id="pf">
    <div class="field"><label>Nome</label><input class="input" name="name" required value="${esc(p.name)}"></div>
    <div class="grid g2" style="gap:0 12px">
      <div class="field"><label>Categoria</label><select class="input" name="cat">${allCats().map(c=>`<option value="${c.id}" ${p.cat===c.id?'selected':''}>${c.name}</option>`).join('')}</select></div>
      <div class="field"><label>Vendedor</label><select class="input" name="seller">${DB.sellers.map(s=>`<option value="${s.id}" ${p.seller===s.id?'selected':''}>${esc(s.name)}</option>`).join('')}</select></div>
      <div class="field"><label>Preço de venda (MT)</label><input class="input" name="price" type="number" min="1" step="0.01" required value="${p.price}"></div>
      <div class="field"><label>Preço anterior (MT, opcional)</label><input class="input" name="oldPrice" type="number" min="0" step="0.01" value="${p.oldPrice||''}"></div>
      <div class="field"><label>Stock</label><input class="input" name="stock" type="number" min="0" required value="${p.stock}"></div>
      <div class="field"><label>Ícone (emoji)</label><input class="input" name="em" maxlength="4" value="${esc(p.em)}"></div>
    </div>
    <div class="field"><label>URL da imagem (opcional)</label><input class="input" name="img" type="url" placeholder="https://…" value="${esc(p.img||'')}"></div>
    <div class="field"><label>Descrição</label><textarea class="input" name="desc">${esc(p.desc)}</textarea></div>
    <div class="row wrap"><label class="row small"><input type="checkbox" name="flash" ${p.flash?'checked':''}> ⚡ Oferta relâmpago</label><label class="row small"><input type="checkbox" name="freeShip" ${p.freeShip?'checked':''}> 🚚 Entrega grátis</label><label class="row small"><input type="checkbox" name="active" ${p.status==='activo'?'checked':''}> Activo na loja</label></div>
  </form>`, `<button class="btn" data-act="closeModal">Cancelar</button><button class="btn pri" form="pf">Guardar</button>`);
};
ACT.aSaveProd = (f, d) => {
  const id = f.dataset.id;
  const data = {name:d.name.trim(), cat:d.cat, seller:d.seller, price:+d.price, oldPrice:+d.oldPrice||0, stock:+d.stock, em:d.em||'📦', img:d.img.trim(), desc:d.desc.trim(), flash:!!d.flash, freeShip:!!d.freeShip, status:d.active?'activo':'inactivo'};
  if(id) Object.assign(prod(id), data);
  else { const nid = 'P'+(Math.max(...DB.products.map(p=>+p.id.slice(1)))+1); DB.products.unshift({id:nid, sku:'KL-'+d.cat.toUpperCase()+'-'+nid.slice(1), sold:0, rating:0, reviews:0, ...data}); }
  save(); closeModal(); render(); toast(id ? 'Produto actualizado' : 'Produto criado');
};
ACT.aStock = a => {
  const p = prod(a.dataset.id);
  openModal('Repor stock', `<p><b>${esc(p.name)}</b><br><span class="muted">Stock actual: ${p.stock}</span></p><form data-form="aAddStock" data-id="${p.id}" id="sf"><div class="field"><label>Unidades a adicionar</label><input class="input" name="n" type="number" min="1" value="20" required></div></form>`,
    `<button class="btn" data-act="closeModal">Cancelar</button><button class="btn pri" form="sf">Adicionar</button>`);
};
ACT.aAddStock = (f, d) => { const p = prod(f.dataset.id); p.stock += +d.n; save(); closeModal(); render(); toast(`Stock de ${esc(p.name)}: ${p.stock}`); };
ACT.aDelProd = a => { const p = prod(a.dataset.id); confirmBox(`Eliminar <b>${esc(p.name)}</b> do catálogo? Esta acção não pode ser desfeita.`, () => { DB.products = DB.products.filter(x=>x.id!==p.id); DB.cart = DB.cart.filter(c=>c.pid!==p.id); save(); render(); toast('Produto eliminado'); }, 'Eliminar'); };
ACT.exportProds = () => download('produtos-klmarket.csv', toCSV([['ID','SKU','Nome','Categoria','Vendedor','Preço','Preço anterior','Stock','Vendidos','Estado']].concat(DB.products.map(p=>[p.id,p.sku,p.name,cat(p.cat).name,(seller(p.seller)||{}).name,p.price,p.oldPrice,p.stock,p.sold,p.status]))));

/* ---------- categorias ---------- */
function aCategories(){
  const ok = DB.orders.filter(isOk);
  return adminShell('categorias','Categorias', `<div class="grid g4">${allCats().map(c=>{
    const ps = DB.products.filter(p=>p.cat===c.id), rev = sum(ok, o=>sum(o.items.filter(i=>(prod(i.pid)||{}).cat===c.id), i=>i.price*i.qty));
    return `<div class="card p"><div class="row"><div style="font-size:30px;width:54px;height:54px;border-radius:14px;display:grid;place-items:center;background:${c.color}">${c.em}</div><div><b>${c.name}</b><div class="small muted">${ps.length} produtos · ${sum(ps,p=>p.stock)} un. em stock</div></div></div>
      <div class="row between" style="margin-top:12px"><span class="small muted">Receita total</span><b>${fmt0(rev)}</b></div><a href="#/admin/produtos?c=${c.id}" class="btn sm block" style="margin-top:10px">Ver produtos</a></div>`; }).join('')}</div>`,
  `<button class="btn sm pri" data-act="aNewCat">+ Nova categoria</button>`);
}
ACT.aNewCat = () => openModal('Nova categoria', `<form data-form="aSaveCat" id="cf"><div class="field"><label>Nome</label><input class="input" name="name" required></div><div class="grid g2" style="gap:0 12px"><div class="field"><label>Ícone (emoji)</label><input class="input" name="em" value="🏷️" maxlength="4"></div><div class="field"><label>Cor de fundo</label><input class="input" name="color" type="color" value="#e0f2fe"></div></div></form>`, `<button class="btn" data-act="closeModal">Cancelar</button><button class="btn pri" form="cf">Criar</button>`);
ACT.aSaveCat = (f, d) => { DB.extraCats = DB.extraCats || []; DB.extraCats.push({id:'x'+Date.now().toString(36), name:d.name.trim(), em:d.em||'🏷️', color:d.color}); save(); closeModal(); render(); toast('Categoria criada'); };

/* ---------- vendedores ---------- */
function sellerFinance(id){
  const del = DB.orders.filter(o=>o.status==='entregue');
  const gross = sum(del, o=>sum(o.items.filter(i=>i.seller===id), i=>i.price*i.qty));
  const s = seller(id) || {commission:10}, com = gross*s.commission/100;
  const paidOut = sum((DB.payouts||[]).filter(p=>p.seller===id), p=>p.amount);
  return {gross, com, net:gross-com, paidOut, balance:Math.max(0, gross-com-paidOut)};
}
function aSellers(q){
  const st = q.get('st')||'';
  const list = DB.sellers.filter(s=>!st || s.status===st);
  return adminShell('vendedores','Vendedores', `
  <div class="tabs">${[['','Todos'],['activo','Activos'],['pendente','Por aprovar'],['suspenso','Suspensos']].map(([id,l])=>`<button class="${st===id?'on':''}" onclick="location.hash='/admin/vendedores${id?'?st='+id:''}'">${l} <span class="small muted">${DB.sellers.filter(s=>!id||s.status===id).length}</span></button>`).join('')}</div>
  <div class="card"><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Loja</th><th>Província</th><th>Produtos</th><th>Vendas entregues</th><th>Comissão</th><th>Saldo a pagar</th><th>Avaliação</th><th>Estado</th><th>Acções</th></tr></thead><tbody>
  ${list.map(s=>{ const f = sellerFinance(s.id); return `<tr><td><div class="row" style="gap:10px"><div class="avatar" style="background:${colorFor(s.name)}">${initials(s.name)}</div><div><b>${esc(s.name)}</b> ${s.verified?'<span class="tag blue">✔ Oficial</span>':''}<div class="small muted">${esc(s.phone||'')}${s.userId?' · conta '+esc((DB.users||[]).find(u=>u.id===s.userId)?.email || s.userId):''}</div></div></div></td>
  <td>${prov(s.province).name}</td><td>${DB.products.filter(p=>p.seller===s.id).length}</td><td>${fmt0(f.gross)}</td><td>${s.commission}% <span class="small muted">(${fmt0(f.com)})</span></td><td><b>${fmt0(f.balance)}</b></td><td>${s.rating?'★ '+s.rating:'—'}</td>
  <td>${s.status==='activo'?'<span class="tag">Activo</span>':s.status==='pendente'?'<span class="tag amber">Por aprovar</span>':'<span class="tag red">Suspenso</span>'}</td>
  <td>${s.status==='pendente'?`<button class="btn sm pri" data-act="aSeller" data-id="${s.id}" data-op="approve">Aprovar</button> `:''}
  ${s.status==='activo'?`<button class="btn sm" data-act="aSeller" data-id="${s.id}" data-op="suspend">Suspender</button> `:''}${s.status==='suspenso'?`<button class="btn sm" data-act="aSeller" data-id="${s.id}" data-op="approve">Reactivar</button> `:''}
  <button class="btn sm" data-act="aSellerEdit" data-id="${s.id}">✏️</button> ${f.balance>0?`<button class="btn sm" data-act="aPayout" data-id="${s.id}">💸 Liquidar</button>`:''}</td></tr>`; }).join('')}
  </tbody></table></div></div>
  <p class="small muted" style="margin-top:10px">O saldo a pagar considera apenas pedidos entregues, descontada a comissão do KL Market e as liquidações já feitas.</p>`);
}
ACT.aSeller = a => {
  const s = seller(a.dataset.id), op = a.dataset.op;
  const go = () => { s.status = op==='approve' ? 'activo' : 'suspenso'; DB.products.forEach(p=>{ if(p.seller!==s.id) return; if(op==='suspend'){ p.wantActive = p.status==='activo' || p.wantActive; p.status='inactivo'; } else if(p.wantActive){ p.status='activo'; } }); save(); render(); toast(`${esc(s.name)}: ${s.status}`); };
  if(op==='suspend') confirmBox(`Suspender <b>${esc(s.name)}</b>? Os produtos desta loja ficam inactivos na loja.`, go, 'Suspender'); else go();
};
ACT.aSellerEdit = a => { const s = seller(a.dataset.id);
  openModal('Editar vendedor', `<form data-form="aSaveSeller" data-id="${s.id}" id="vf"><div class="field"><label>Nome da loja</label><input class="input" name="name" value="${esc(s.name)}" required></div><div class="field"><label>Descrição</label><input class="input" name="about" value="${esc(s.about||'')}"></div>
  <div class="grid g2" style="gap:0 12px"><div class="field"><label>Comissão (%)</label><input class="input" name="commission" type="number" min="0" max="50" step="0.5" value="${s.commission}"></div><div class="field"><label>Província</label><select class="input" name="province">${PROVINCES.map(p=>`<option value="${p.id}" ${p.id===s.province?'selected':''}>${p.name}</option>`).join('')}</select></div></div>
  <label class="row small"><input type="checkbox" name="verified" ${s.verified?'checked':''}> ✔ Loja oficial verificada</label></form>`, `<button class="btn" data-act="closeModal">Cancelar</button><button class="btn pri" form="vf">Guardar</button>`); };
ACT.aSaveSeller = (f, d) => { Object.assign(seller(f.dataset.id), {name:d.name.trim(), about:d.about, commission:+d.commission, province:d.province, verified:!!d.verified}); save(); closeModal(); render(); toast('Vendedor actualizado'); };
ACT.aPayout = a => { const s = seller(a.dataset.id), f = sellerFinance(s.id);
  confirmBox(`Registar liquidação de <b>${fmt(f.balance)}</b> para <b>${esc(s.name)}</b> (via M-Pesa/transferência)?`, () => { DB.payouts = DB.payouts||[]; DB.payouts.unshift({id:'LQ'+Date.now().toString(36).toUpperCase(), seller:s.id, amount:f.balance, date:Date.now(), method:'M-Pesa B2C'}); save(); render(); toast('Liquidação registada'); }, 'Registar', false); };

/* ---------- clientes ---------- */
function aCustomers(q){
  const s = (q.get('s')||'').toLowerCase(), pv = q.get('pv')||'';
  const agg = {}; DB.orders.forEach(o=>{ const x = agg[o.customer] ||= {n:0, spent:0, last:0}; x.n++; if(isOk(o)) x.spent += o.total; x.last = Math.max(x.last, o.date); });
  let list = DB.customers.map(c=>({...c, ...(agg[c.id]||{n:0,spent:0,last:0})}));
  if(s) list = list.filter(c=>(c.name+' '+c.phone+' '+c.email).toLowerCase().includes(s));
  if(pv) list = list.filter(c=>c.province===pv);
  list.sort((a,b)=>b.spent-a.spent);
  const buyers = list.filter(c=>c.n>0), rep = buyers.filter(c=>c.n>1).length;
  return adminShell('clientes','Clientes', `
  <div class="kpis" style="margin-bottom:16px">
    ${kpi('Clientes registados', num(DB.customers.length), '', '👥', '#dbeafe')}
    ${kpi('Compraram pelo menos 1 vez', num(buyers.length), '', '🛍️', '#d1fae5')}
    ${kpi('Taxa de recompra', (buyers.length?rep/buyers.length*100:0).toFixed(1)+'%', '<span class="small muted">clientes com 2+ pedidos</span>', '🔁', '#fef3c7')}
    ${kpi('Valor médio por cliente', fmt0(buyers.length?sum(buyers,c=>c.spent)/buyers.length:0), '', '💎', '#ede9fe')}
  </div>
  <form class="toolbar" data-form="aFilter" data-page="clientes"><input class="input" name="s" placeholder="🔍 Nome, telemóvel ou email" value="${esc(q.get('s')||'')}">
  <select class="input" name="pv"><option value="">Todas as províncias</option>${PROVINCES.map(p=>`<option value="${p.id}" ${pv===p.id?'selected':''}>${p.name}</option>`).join('')}</select><button class="btn pri">Filtrar</button><a class="btn" href="#/admin/clientes">Limpar</a></form>
  <div class="card"><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Cliente</th><th>Telemóvel</th><th>Carteira</th><th>Localização</th><th>Pedidos</th><th>Total gasto</th><th>Último pedido</th><th>Desde</th></tr></thead><tbody>
  ${list.slice(0,150).map(c=>{ const w = walletOf(c.phone); return `<tr><td><div class="row" style="gap:10px"><div class="avatar" style="background:${colorFor(c.name)}">${initials(c.name)}</div><div><b>${esc(c.name)}</b><div class="small muted">${esc(c.email)}</div></div></div></td><td>${esc(c.phone)}</td><td>${w?`<span class="tag" style="background:${w.color};color:#fff">${w.name}</span>`:'—'}</td><td>${esc(c.city)}, ${prov(c.province).name}</td><td>${c.n}</td><td><b>${fmt0(c.spent)}</b></td><td>${c.last?fdate(c.last):'—'}</td><td>${fdate(c.joined)}</td></tr>`; }).join('')}
  </tbody></table></div></div>`, `<button class="btn sm" data-act="exportCust">⬇ CSV</button>`);
}
ACT.exportCust = () => download('clientes-klmarket.csv', toCSV([['ID','Nome','Telemóvel','Email','Província','Cidade','Desde']].concat(DB.customers.map(c=>[c.id,c.name,c.phone,c.email,prov(c.province).name,c.city,fdate(c.joined)]))));

/* ---------- pagamentos ---------- */
function aPayments(){
  const ok = DB.orders.filter(isOk), total = sum(ok, o=>o.total);
  const pendCod = DB.orders.filter(o=>o.payment==='cod' && !o.paid && isOk(o));
  const tx = DB.orders.filter(o=>o.paid).slice(0,40);
  return adminShell('pagamentos','Pagamentos', `
  <div class="kpis">${PAYMENTS.map(m=>{ const arr = ok.filter(o=>o.payment===m.id), v = sum(arr,o=>o.total); return `<div class="card kpi"><div class="ic" style="background:${m.color};color:#fff;font-size:12px;font-weight:900">${m.abbr}</div><div class="lbl">${m.name}</div><div class="val">${fmt0(v)}</div><span class="small muted">${arr.length} pedidos · ${(total?v/total*100:0).toFixed(1)}%</span></div>`; }).join('')}</div>
  <div class="grid" style="grid-template-columns:2fr 1fr;margin-top:16px" id="dg1">
    <div class="card p"><h3>Volume mensal por método</h3><div class="chart-box"><canvas id="chPayM"></canvas></div></div>
    <div class="card p"><h3>💵 Cobranças na entrega pendentes</h3><div class="val bold" style="font-size:24px">${fmt0(sum(pendCod,o=>o.total))}</div><div class="small muted" style="margin-bottom:10px">${pendCod.length} pedidos ainda por cobrar pelos estafetas</div>
      ${pendCod.slice(0,6).map(o=>`<div class="list-item small" style="cursor:pointer" data-act="aOrder" data-id="${o.id}"><b>${o.id}</b><span class="grow muted">${esc(o.cname)} · ${prov(o.province).name}</span><b>${fmt0(o.total)}</b></div>`).join('')}</div>
  </div>
  <div class="grid g2" style="margin-top:16px">
    <div class="card"><div style="padding:16px 18px 0"><h3>Transacções recentes</h3></div><div class="tbl-wrap" style="max-height:420px"><table class="tbl"><thead><tr><th>Ref.</th><th>Data</th><th>Método</th><th>Valor</th><th>Comissão</th></tr></thead><tbody>
    ${tx.map(o=>`<tr data-act="aOrder" data-id="${o.id}" style="cursor:pointer"><td><b>${o.id}</b></td><td>${fdt(o.date)}</td><td>${payM(o.payment).name}</td><td>${fmt0(o.total)}</td><td>${fmt0(commissionOf(o))}</td></tr>`).join('')}</tbody></table></div></div>
    <div class="card"><div style="padding:16px 18px 0"><h3>Liquidações a vendedores</h3></div><div class="tbl-wrap" style="max-height:420px"><table class="tbl"><thead><tr><th>Ref.</th><th>Data</th><th>Vendedor</th><th>Valor</th><th>Método</th></tr></thead><tbody>
    ${(DB.payouts||[]).map(p=>`<tr><td>${p.id}</td><td>${fdt(p.date)}</td><td>${esc((seller(p.seller)||{}).name)}</td><td><b>${fmt0(p.amount)}</b></td><td>${p.method}</td></tr>`).join('') || '<tr><td colspan="5" class="muted" style="text-align:center;padding:24px">Ainda sem liquidações. Registe-as na página Vendedores.</td></tr>'}</tbody></table></div></div>
  </div>
  <div class="card p" style="margin-top:16px"><h3>🔌 Integrações de pagamento</h3><div class="grid g3">
    ${[['M-Pesa Open API (Vodacom)','C2B (cliente paga) e B2C (liquidação ao vendedor)','Modo demo'],['e-Mola (Movitel)','Pagamentos C2B por número 86/87','Modo demo'],['mKesh (Tmcel)','Pagamentos C2B por número 82/83','Modo demo'],['Agregador licenciado','Um único contrato para M-Pesa, e-Mola e mKesh','Recomendado'],['Gateway de cartões','Visa/Mastercard com 3-D Secure via banco parceiro','Modo demo'],['Pagamento na entrega','Numerário/POS com conciliação por estafeta','Activo']].map(([n,d,s])=>`<div class="list-item" style="align-items:flex-start"><div class="grow"><b>${n}</b><div class="small muted">${d}</div></div><span class="tag ${s==='Activo'?'':s==='Recomendado'?'blue':'amber'}">${s}</span></div>`).join('')}
  </div></div>`);
}

/* ---------- logística ---------- */
function aLogistics(){
  const transit = DB.orders.filter(o=>o.status==='enviado');
  const prep = DB.orders.filter(o=>o.status==='preparacao' || o.status==='pago');
  return adminShell('logistica','Logística', `
  <div class="kpis" style="margin-bottom:16px">
    ${kpi('Por expedir', num(prep.length), '<span class="small muted">pagos ou em preparação</span>', '📦', '#fef3c7')}
    ${kpi('Em trânsito', num(transit.length), '<span class="small muted">com o estafeta</span>', '🚚', '#dbeafe')}
    ${kpi('Entregues (30 dias)', num(DB.orders.filter(o=>o.status==='entregue' && o.date>Date.now()-30*DAY).length), '', '✅', '#d1fae5')}
    ${kpi('Zonas activas', DB.zones.filter(z=>z.active).length+' / 11', '<span class="small muted">províncias</span>', '🗺️', '#ede9fe')}
  </div>
  <div class="grid" style="grid-template-columns:1.4fr 1fr" id="dg1">
    <form class="card" data-form="aZones"><div class="row between" style="padding:16px 18px 0"><h3>Zonas de entrega e tarifas</h3><button class="btn sm pri">Guardar tarifas</button></div>
    <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Província</th><th>Tarifa (MT)</th><th>Prazo</th><th>Pontos recolha</th><th>Activa</th></tr></thead><tbody>
    ${DB.zones.map(z=>`<tr><td><b>${z.name}</b></td><td><input class="input" style="width:100px;padding:6px 8px" type="number" min="0" name="fee_${z.id}" value="${z.fee}"></td><td><input class="input" style="width:100px;padding:6px 8px" name="eta_${z.id}" value="${esc(z.eta)}"></td><td><input class="input" style="width:70px;padding:6px 8px" type="number" min="0" name="pk_${z.id}" value="${z.pickup}"></td><td><input type="checkbox" name="on_${z.id}" ${z.active?'checked':''}></td></tr>`).join('')}
    </tbody></table></div><p class="small muted" style="padding:0 18px 14px">Entrega grátis a partir de ${fmt0(DB.settings.freeShipFrom)} (altere em Definições). Ponto de recolha = 50% da tarifa.</p></form>
    <div class="card p"><h3>Transportadoras</h3>${DB.couriers.map(c=>`<div class="list-item"><span style="font-size:22px">🚚</span><div class="grow"><b>${esc(c.name)}</b><div class="small muted">${esc(c.area)}</div></div><button class="btn sm ${c.active?'pri':''}" data-act="aCourier" data-id="${c.id}">${c.active?'Activa':'Inactiva'}</button></div>`).join('')}</div>
  </div>
  <div class="card" style="margin-top:16px"><div style="padding:16px 18px 0"><h3>Envios em trânsito</h3></div><div class="tbl-wrap" style="max-height:380px"><table class="tbl"><thead><tr><th>Pedido</th><th>Destino</th><th>Cliente</th><th>Pagamento</th><th>Prazo</th><th></th></tr></thead><tbody>
  ${transit.map(o=>`<tr><td><b>${o.id}</b></td><td>${esc(o.city)}, ${prov(o.province).name}</td><td>${esc(o.cname)} · ${esc(o.phone)}</td><td>${payM(o.payment).name} ${o.paid?'':'<span class="tag amber">cobrar '+fmt0(o.total)+'</span>'}</td><td>${zone(o.province).eta}</td><td><button class="btn sm pri" data-act="aDeliver" data-id="${o.id}">✅ Entregue</button></td></tr>`).join('') || '<tr><td colspan="6" class="muted" style="text-align:center;padding:24px">Sem envios em trânsito</td></tr>'}
  </tbody></table></div></div>`);
}
ACT.aZones = (f, d) => { DB.zones.forEach(z=>{ z.fee = +d['fee_'+z.id]||0; z.eta = d['eta_'+z.id]||z.eta; z.pickup = +d['pk_'+z.id]||0; z.active = !!d['on_'+z.id]; }); if(!DB.zones.find(z=>z.id===DB.province&&z.active)) DB.province = (DB.zones.find(z=>z.active)||DB.zones[0]).id; save(); render(); toast('Tarifas de entrega guardadas'); };
ACT.aCourier = a => { const c = DB.couriers.find(x=>x.id===a.dataset.id); c.active = !c.active; save(); render(); };
ACT.aDeliver = a => { const o = DB.orders.find(x=>x.id===a.dataset.id); setStatus(o, 'entregue'); render(); toast(`Pedido ${o.id} entregue`); };

/* ---------- marketing ---------- */
function aMarketing(){
  const flashP = DB.products.filter(p=>p.flash);
  const endLocal = new Date(DB.settings.flashEnds - new Date().getTimezoneOffset()*6e4).toISOString().slice(0,16);
  const typeL = c => c.type==='pct' ? c.value+'%' : c.type==='fix' ? fmt0(c.value) : 'Entrega grátis';
  return adminShell('marketing','Marketing', `
  <div class="grid" style="grid-template-columns:1.3fr 1fr" id="dg1">
    <div class="card"><div class="row between" style="padding:16px 18px 0"><h3>🎟️ Cupões de desconto</h3><button class="btn sm pri" data-act="aNewCoupon">+ Novo cupão</button></div>
    <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Código</th><th>Desconto</th><th>Mínimo</th><th>Utilizações</th><th>Estado</th><th></th></tr></thead><tbody>
    ${DB.coupons.map(c=>`<tr><td><b>${esc(c.code)}</b><div class="small muted">${esc(c.desc)}</div></td><td>${typeL(c)}</td><td>${fmt0(c.min)}</td><td>${c.uses}</td><td><button class="btn sm ${c.active?'pri':''}" data-act="aCoupon" data-code="${esc(c.code)}">${c.active?'Activo':'Inactivo'}</button></td><td><button class="btn sm ghost" data-act="aDelCoupon" data-code="${esc(c.code)}">🗑</button></td></tr>`).join('')}
    </tbody></table></div></div>
    <div class="card p"><h3>⚡ Ofertas relâmpago</h3>
      <form data-form="aFlash" class="row wrap" style="align-items:flex-end"><div class="field grow" style="margin:0"><label>Termina em</label><input class="input" type="datetime-local" name="end" value="${endLocal}"></div><button class="btn pri">Guardar</button></form>
      <p class="small muted">${flashP.length} produtos em oferta relâmpago. Active ou desactive na edição de cada produto.</p>
      ${flashP.slice(0,8).map(p=>`<div class="list-item"><span style="font-size:22px">${p.em}</span><div class="grow small"><b>${esc(p.name)}</b><div class="muted">${fmt0(p.price)} ${p.oldPrice?'<s>'+fmt0(p.oldPrice)+'</s>':''} · stock ${p.stock}</div></div><button class="btn sm" data-act="aUnflash" data-id="${p.id}">Remover</button></div>`).join('')}
    </div>
  </div>
  <div class="card p" style="margin-top:16px"><h3>📲 Campanhas sugeridas</h3><div class="grid g3">
    <div class="list-item" style="align-items:flex-start"><span style="font-size:26px">💬</span><div><b>WhatsApp Business</b><div class="small muted">Envie o catálogo semanal aos clientes que compraram nos últimos 60 dias.</div></div></div>
    <div class="list-item" style="align-items:flex-start"><span style="font-size:26px">📘</span><div><b>Facebook & Instagram</b><div class="small muted">Anúncios com os mais vendidos de cada província; ligue o botão “Comprar” à página do produto.</div></div></div>
    <div class="list-item" style="align-items:flex-start"><span style="font-size:26px">📅</span><div><b>Datas fortes</b><div class="small muted">Black Friday, Natal, Dia da Independência (25 Jun) e regresso às aulas (Jan–Fev).</div></div></div>
  </div></div>`);
}
ACT.aNewCoupon = () => openModal('Novo cupão', `<form data-form="aSaveCoupon" id="cpf"><div class="grid g2" style="gap:0 12px"><div class="field"><label>Código</label><input class="input" name="code" required style="text-transform:uppercase"></div>
  <div class="field"><label>Tipo</label><select class="input" name="type"><option value="pct">Percentagem (%)</option><option value="fix">Valor fixo (MT)</option><option value="ship">Entrega grátis</option></select></div>
  <div class="field"><label>Valor</label><input class="input" name="value" type="number" min="0" value="10"></div><div class="field"><label>Compra mínima (MT)</label><input class="input" name="min" type="number" min="0" value="1000"></div></div>
  <div class="field"><label>Descrição</label><input class="input" name="desc" placeholder="Ex.: 10% em moda"></div></form>`, `<button class="btn" data-act="closeModal">Cancelar</button><button class="btn pri" form="cpf">Criar</button>`);
ACT.aSaveCoupon = (f, d) => { const code = d.code.trim().toUpperCase().replace(/\s+/g,''); if(DB.coupons.find(c=>c.code===code)){ toast('Esse código já existe','err'); return; }
  DB.coupons.unshift({code, type:d.type, value:+d.value, min:+d.min, uses:0, active:true, desc:d.desc||code}); save(); closeModal(); render(); toast('Cupão criado'); };
ACT.aCoupon = a => { const c = DB.coupons.find(x=>x.code===a.dataset.code); c.active = !c.active; save(); render(); };
ACT.aDelCoupon = a => confirmBox(`Eliminar o cupão <b>${esc(a.dataset.code)}</b>?`, () => { DB.coupons = DB.coupons.filter(c=>c.code!==a.dataset.code); save(); render(); toast('Cupão eliminado'); }, 'Eliminar');
ACT.aFlash = (f, d) => { const t = new Date(d.end).getTime(); if(!(t > Date.now())){ toast('Escolha uma data futura','err'); return; } DB.settings.flashEnds = t; save(); render(); toast('Prazo das ofertas actualizado'); };
ACT.aUnflash = a => { prod(a.dataset.id).flash = false; save(); render(); };

/* ---------- avaliações ---------- */
function aReviews(q){
  const st = q.get('st') || 'pendente';
  const list = DB.reviews.filter(r=>r.status===st).sort((a,b)=>b.date-a.date);
  return adminShell('avaliacoes','Avaliações', `
  <div class="tabs">${[['pendente','Por moderar'],['aprovado','Publicadas'],['rejeitado','Rejeitadas']].map(([id,l])=>`<button class="${st===id?'on':''}" onclick="location.hash='/admin/avaliacoes?st=${id}'">${l} <span class="small muted">${DB.reviews.filter(r=>r.status===id).length}</span></button>`).join('')}</div>
  <div class="card p">${list.map(r=>{ const p = prod(r.pid)||{name:'(produto removido)',em:'📦'}; return `<div class="list-item" style="align-items:flex-start"><div class="avatar" style="background:${colorFor(r.cname)}">${initials(r.cname)}</div><div class="grow"><b>${esc(r.cname)}</b> <span class="stars">${stars(r.stars)}</span> <span class="small muted">${fdate(r.date)}</span><div class="small muted">${p.em} ${esc(p.name)}</div><div>${esc(r.text)}</div></div>
    <div class="row" style="gap:6px">${r.status!=='aprovado'?`<button class="btn sm pri" data-act="aRev" data-id="${r.id}" data-s="aprovado">Publicar</button>`:''}${r.status!=='rejeitado'?`<button class="btn sm" data-act="aRev" data-id="${r.id}" data-s="rejeitado">Rejeitar</button>`:''}</div></div>`; }).join('') || '<div class="empty"><div class="em">⭐</div>Nada aqui.</div>'}</div>`);
}
ACT.aRev = a => { const r = DB.reviews.find(x=>x.id===a.dataset.id); r.status = a.dataset.s; save(); render(); toast(r.status==='aprovado'?'Avaliação publicada':'Avaliação rejeitada'); };

/* ---------- relatórios ---------- */
function aReports(){
  const months = [...Array(6)].map((_,i)=>{ const d = new Date(); d.setDate(1); d.setMonth(d.getMonth()-5+i); return d; }).reverse();
  const inM = (o,d) => new Date(o.date).getMonth()===d.getMonth() && new Date(o.date).getFullYear()===d.getFullYear();
  return adminShell('relatorios','Relatórios', `
  <div class="card p"><h3>Evolução mensal</h3><div class="chart-box"><canvas id="chRep"></canvas></div></div>
  <div class="card" style="margin-top:16px"><div style="padding:16px 18px 0"><h3>Resumo por mês</h3></div><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Mês</th><th>Pedidos</th><th>Válidos</th><th>Receita (GMV)</th><th>Ticket médio</th><th>Comissões</th><th>IVA incluído</th><th>Cancel./Devol.</th></tr></thead><tbody>
  ${months.map(d=>{ const all = DB.orders.filter(o=>inM(o,d)), ok = all.filter(isOk), rev = sum(ok,o=>o.total); return `<tr><td><b>${d.toLocaleDateString('pt-PT',{month:'long',year:'numeric'})}</b></td><td>${all.length}</td><td>${ok.length}</td><td><b>${fmt0(rev)}</b></td><td>${fmt0(ok.length?rev/ok.length:0)}</td><td>${fmt0(sum(ok,commissionOf))}</td><td>${fmt0(rev-rev/(1+DB.settings.vat/100))}</td><td>${all.length-ok.length}</td></tr>`; }).join('')}
  </tbody></table></div></div>
  <div class="card p" style="margin-top:16px"><h3>Exportar dados</h3><div class="row wrap">
    <button class="btn" data-act="exportOrders">🧾 Pedidos (CSV)</button><button class="btn" data-act="exportProds">📦 Produtos (CSV)</button><button class="btn" data-act="exportCust">👥 Clientes (CSV)</button><button class="btn" data-act="exportSellers">🏪 Vendedores e saldos (CSV)</button><button class="btn" data-act="exportJSON">💾 Cópia de segurança (JSON)</button>
  </div><p class="small muted">Os ficheiros CSV usam “;” como separador e abrem directamente no Excel.</p></div>`);
}
ACT.exportSellers = () => download('vendedores-klmarket.csv', toCSV([['ID','Loja','Província','Estado','Comissão %','Vendas entregues','Comissão','Líquido','Liquidado','Saldo']].concat(DB.sellers.map(s=>{ const f = sellerFinance(s.id); return [s.id,s.name,prov(s.province).name,s.status,s.commission,f.gross.toFixed(2),f.com.toFixed(2),f.net.toFixed(2),f.paidOut.toFixed(2),f.balance.toFixed(2)]; }))));
ACT.exportJSON = () => download('klmarket-backup.json', JSON.stringify(DB, null, 1), 'application/json');

/* ---------- definições ---------- */
function aSettings(){
  const S = DB.settings;
  return adminShell('definicoes','Definições', `<div class="grid g2">
  <form class="card p" data-form="aSaveSettings"><h3>Loja</h3>
    <div class="field"><label>Nome</label><input class="input" name="storeName" value="${esc(S.storeName)}" required></div>
    <div class="field"><label>Slogan</label><input class="input" name="slogan" value="${esc(S.slogan)}"></div>
    <div class="grid g2" style="gap:0 12px">
      <div class="field"><label>WhatsApp (com 258)</label><input class="input" name="whatsapp" value="${esc(S.whatsapp)}"></div>
      <div class="field"><label>Email de apoio</label><input class="input" name="email" type="email" value="${esc(S.email)}"></div>
      <div class="field"><label>IVA (%)</label><input class="input" name="vat" type="number" min="0" max="50" value="${S.vat}"></div>
      <div class="field"><label>Entrega grátis a partir de (MT)</label><input class="input" name="freeShipFrom" type="number" min="0" value="${S.freeShipFrom}"></div>
      <div class="field"><label>Prazo de devolução (dias)</label><input class="input" name="returnsDays" type="number" min="0" value="${S.returnsDays}"></div>
    </div>
    <label class="row small" style="margin-bottom:12px"><input type="checkbox" name="codEnabled" ${S.codEnabled?'checked':''}> Permitir pagamento na entrega</label>
    <button class="btn pri">Guardar definições</button>
  </form>
  <div>
    <div class="card p"><h3>Aparência</h3><button class="btn" data-act="theme">🌓 Alternar tema claro/escuro</button></div>
    <div class="card p" style="margin-top:16px"><h3>Dados de demonstração</h3><p class="small muted">Esta versão guarda tudo no armazenamento local do navegador. Para produção, ligue a uma base de dados (ex. Supabase/PostgreSQL) e às APIs de pagamento.</p>
      <button class="btn red" data-act="aReset">↺ Repor dados de demonstração</button></div>
    <div class="card p" style="margin-top:16px"><h3>Sessão</h3><button class="btn" data-act="aLogout">🚪 Terminar sessão</button></div>
  </div></div>`);
}
ACT.aSaveSettings = (f, d) => { Object.assign(DB.settings, {storeName:d.storeName.trim(), slogan:d.slogan, whatsapp:d.whatsapp.replace(/\D/g,''), email:d.email, vat:+d.vat, freeShipFrom:+d.freeShipFrom, returnsDays:+d.returnsDays, codEnabled:!!d.codEnabled}); save(); render(); toast('Definições guardadas'); };
ACT.aReset = () => confirmBox('Repor todos os dados de demonstração? Produtos, pedidos e alterações feitas neste navegador serão substituídos pelos dados iniciais.', () => { const theme = DB.theme; DB = buildSeed(); DB.theme = theme; DB.session.admin = true; save(); render(); toast('Dados repostos'); }, 'Repor');
