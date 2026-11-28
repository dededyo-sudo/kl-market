/* KL Market — contas de utilizador: compradores, vendedores e afiliados
   - Registo e entrada (telemóvel ou email + palavra-passe, guardada como hash SHA-256)
   - "A minha conta" do comprador, painel do vendedor e painel de afiliado
   - Programa de afiliados: links com ?ref=CÓDIGO, cliques, comissões por categoria, pagamentos
   - Páginas do painel de gestão: Contas e Afiliados */

const AFF_RATES_DEFAULT = {tel:3, ele:4, inf:3, mod:8, cap:8, cas:6, bel:8, sup:2, beb:6, des:6, aut:4, agr:4};
const DEMO_HASH = '8a0f69a2050df2458ddd7a16c1008d769aea3c360cc03ffe44eaf09f2a8f32d6'; // "demo123"
const ROLE = {comprador:{label:'Comprador', em:'🛍️'}, vendedor:{label:'Vendedor', em:'🏪'}, afiliado:{label:'Afiliado', em:'🤝'}};
const CHANNELS = ['WhatsApp','Facebook','Instagram','TikTok','YouTube','Site ou blog','Outro'];

async function hashPw(p){
  try{
    const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('klm::'+p));
    return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
  }catch(e){ let h = 0; for(const c of 'klm::'+p) h = (h*31 + c.charCodeAt(0))|0; return 'x'+h; }
}
const normPhone = p => String(p||'').replace(/\D/g,'').replace(/^258/,'');

/* ---------- migração / dados de demonstração ---------- */
function migrateAccounts(){
  if(DB.accV === 1) return;
  DB.users = DB.users || [];
  DB.affiliates = DB.affiliates || [];
  DB.affPayouts = DB.affPayouts || [];
  DB.affSettings = DB.affSettings || {rates:{...AFF_RATES_DEFAULT}, cookieDays:30, minPayout:500, autoApprove:true};
  const now = Date.now(), DAYMS = 864e5;
  if(!DB.affiliates.length){
    [['A1','Neide Cossa','KLNEIDE','WhatsApp','847112233'],['A2','Tech Review MZ','TECHMZ','YouTube','866554433'],['A3','Moda da Beira','MODABEIRA','Instagram','825556677'],['A4','Hélio Langa','HELIO10','TikTok','851239876']]
      .forEach(([id,name,code,channel,phone],i) => DB.affiliates.push({id, name, code, channel, phone, payTo:phone, rate:null, status: i===3 ? 'pendente' : 'activo', clicks:0, created: now - (200 - i*40)*DAYMS}));
    // pedidos antigos atribuídos a afiliados
    const act = DB.affiliates.filter(a=>a.status==='activo');
    let k = 0; DB.orders.forEach((o,i) => { if(i % 6 === 2){ const a = act.at(k++ % act.length); o.aff = a.code; o.affCom = affCalc(o.items, a); } });
    act.forEach(a => { const n = DB.orders.filter(o=>o.aff===a.code).length; a.clicks = n*23 + 40; });
    // um pagamento já feito ao primeiro afiliado
    const paid = DB.orders.filter(o=>o.aff==='KLNEIDE' && o.status==='entregue' && o.date < now-30*DAYMS);
    if(paid.length){ const pid = 'PA'+(now-20*DAYMS).toString(36).toUpperCase(); paid.forEach(o=>o.affPaid = pid); DB.affPayouts.push({id:pid, aff:'A1', amount:paid.reduce((s,o)=>s+o.affCom,0), date:now-20*DAYMS, method:'M-Pesa', status:'pago'}); }
  }
  if(!DB.users.length){
    const c1 = DB.customers[0];
    const mk = (id, name, phone, email, roles, extra={}) => ({id, name, phone, email, pass:DEMO_HASH, roles, created: now - 90*DAYMS, status:'activo', addresses:[], ...extra});
    DB.users.push(mk('U1', c1.name, c1.phone, 'cliente@klmarket.co.mz', ['comprador'], {customerId:c1.id, addresses:[{label:'Casa', province:c1.province, city:c1.city, address:'Bairro Central, casa 12'}]}));
    const s2 = DB.sellers.find(s=>s.id==='S2');
    DB.users.push(mk('U2', 'Carlos Muianga', normPhone(s2?.phone||'848000002'), 'vendedor@klmarket.co.mz', ['comprador','vendedor'], {sellerId:'S2'}));
    DB.users.push(mk('U3', 'Neide Cossa', '847112233', 'afiliado@klmarket.co.mz', ['comprador','afiliado'], {affId:'A1'}));
    DB.affiliates.forEach(a => { if(a.id!=='A1') DB.users.push(mk('U'+(DB.users.length+1), a.name, a.phone, '', ['comprador','afiliado'], {affId:a.id})); });
    DB.users.forEach(u => { if(u.affId){ const a = DB.affiliates.find(x=>x.id===u.affId); if(a) a.userId = u.id; } if(u.sellerId){ const s = seller(u.sellerId); if(s) s.userId = u.id; } });
  }
  DB.accV = 1; save();
}

/* ---------- sessão ---------- */
const me = () => DB.session && DB.session.user ? DB.users.find(u=>u.id===DB.session.user) : null;
const hasRole = (u, r) => !!u && u.roles.includes(r);
const myAff = u => u && u.affId ? DB.affiliates.find(a=>a.id===u.affId) : null;
const mySeller = u => u && u.sellerId ? seller(u.sellerId) : null;
function requireLogin(next){ location.hash = '/entrar?next=' + encodeURIComponent(next || location.hash.slice(1)); return ''; }
function accountIcon(){
  const u = me();
  return u ? `<a class="icon-btn acc-btn" href="#/conta" title="A minha conta"><span class="avatar" style="background:${colorFor(u.name)};width:30px;height:30px;font-size:12px">${initials(u.name)}</span></a>`
           : `<a class="icon-btn" href="#/entrar" title="Entrar ou criar conta">👤</a>`;
}

/* ---------- afiliados: links e comissões ---------- */
function affRate(catId, a){ return a && a.rate != null ? +a.rate : (DB.affSettings.rates[catId] ?? 4); }
function affCalc(items, a){ return Math.round(items.reduce((s,i)=>{ const p = prod(i.pid); return s + i.price*i.qty*affRate(p ? p.cat : '', a)/100; },0)*100)/100; }
function affStatus(o){
  if(!o.aff) return null;
  if(o.affPaid) return 'paga';
  if(['cancelado','devolvido'].includes(o.status)) return 'cancelada';
  if(o.status==='entregue') return 'aprovada';
  return 'pendente';
}
const AFF_ST = {pendente:['Pendente','amber'], aprovada:['Aprovada',''], paga:['Paga','blue'], cancelada:['Cancelada','red']};
const affTag = s => `<span class="tag ${AFF_ST[s][1]}">${AFF_ST[s][0]}</span>`;
function affLink(code, pid){ const base = location.origin + location.pathname; return `${base}?ref=${code}${pid ? '#/produto/'+pid : '#/'}`; }
function affStats(a){
  const os = DB.orders.filter(o=>o.aff===a.code);
  const by = s => os.filter(o=>affStatus(o)===s);
  const sumC = arr => arr.reduce((s,o)=>s+(o.affCom||0),0);
  const req = DB.affPayouts.filter(p=>p.aff===a.id && p.status==='pedido').reduce((s,p)=>s+p.amount,0);
  return {orders:os, n:os.length, valid:os.filter(o=>!['cancelado','devolvido'].includes(o.status)).length, sales:os.filter(o=>!['cancelado','devolvido'].includes(o.status)).reduce((s,o)=>s+o.subtotal,0),
    pend:sumC(by('pendente')), appr:sumC(by('aprovada')), paid:sumC(by('paga')), canc:sumC(by('cancelada')), requested:req, conv: a.clicks ? os.length/a.clicks*100 : 0};
}
function captureRef(){
  let code = null;
  try{ code = new URLSearchParams(location.search).get('ref'); }catch(e){}
  const hq = location.hash.split('?')[1]; if(!code && hq) code = new URLSearchParams(hq).get('ref');
  if(!code) return;
  code = code.toUpperCase();
  const a = DB.affiliates.find(x=>x.code===code && x.status==='activo'); if(!a) return;
  let seen = false; try{ seen = sessionStorage.getItem('klm_ref_'+code); sessionStorage.setItem('klm_ref_'+code,'1'); }catch(e){}
  if(!seen) a.clicks = (a.clicks||0) + 1;
  DB.ref = {code, at:Date.now()}; save();
}
function activeRef(){
  const r = DB.ref; if(!r) return null;
  if(Date.now() - r.at > DB.affSettings.cookieDays*864e5) return null;
  const a = DB.affiliates.find(x=>x.code===r.code && x.status==='activo'); if(!a) return null;
  const u = me(); if(u && u.affId === a.id) return null; // auto-indicação não conta
  return a;
}
/* chamado por createOrder() na loja */
function accountsOnOrder(o){
  const u = me();
  if(u){ o.userId = u.id; }
  const a = activeRef();
  if(a){ o.aff = a.code; o.affCom = affCalc(o.items, a); }
}
function affProductBox(p){
  const u = me(), a = myAff(u);
  if(!a || a.status!=='activo') return '';
  const c = Math.round(p.price*affRate(p.cat, a))/100;
  return `<div class="aff-box"><div><b>🤝 Ganhe ${fmt(c)}</b> por cada venda deste produto (${affRate(p.cat,a)}%)</div>
    <div class="row wrap" style="margin-top:8px;gap:6px"><button class="btn sm pri" data-act="affCopy" data-url="${esc(affLink(a.code,p.id))}">Copiar o meu link</button>
    <a class="btn sm" style="background:#25d366;color:#fff;border-color:#25d366" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(p.name+' por '+fmt0(p.price)+' no KL Market 👉 '+affLink(a.code,p.id))}">Partilhar no WhatsApp</a></div></div>`;
}
ACT.affCopy = async a => {
  const url = a.dataset.url;
  try{ await navigator.clipboard.writeText(url); toast('🔗 Link copiado'); }
  catch(e){ openModal('O seu link', `<p class="small muted">Copie o link abaixo:</p><input class="input" value="${esc(url)}" readonly onclick="this.select()">`); }
};

/* ---------- entrar / criar conta ---------- */
function viewLogin(q){
  const mode = q.get('modo') === 'registo' ? 'registo' : 'entrar', tipo = q.get('tipo') || 'comprador', next = q.get('next') || '';
  if(me() && mode==='entrar'){ location.hash = next || '/conta'; return ''; }
  const nx = next ? '&next='+encodeURIComponent(next) : '';
  const tab = (m, l) => `<a href="#/entrar?modo=${m}&tipo=${tipo}${nx}" class="${mode===m?'on':''}">${l}</a>`;
  const extraSeller = `<div class="grid g2" style="gap:0 12px"><div class="field"><label>Nome da loja</label><input class="input" name="store" required></div><div class="field"><label>Província da loja</label><select class="input" name="province">${PROVINCES.map(p=>`<option value="${p.id}">${p.name}</option>`).join('')}</select></div></div>
    <div class="field"><label>Descrição curta da loja</label><input class="input" name="about" required placeholder="Ex.: Roupa e calçado em Maputo"></div>
    <div class="field"><label>NUIT (opcional)</label><input class="input" name="nuit" inputmode="numeric" placeholder="9 dígitos"></div>`;
  const extraAff = `<div class="grid g2" style="gap:0 12px"><div class="field"><label>Onde vai divulgar</label><select class="input" name="channel">${CHANNELS.map(c=>`<option>${c}</option>`).join('')}</select></div>
    <div class="field"><label>Número para receber (M-Pesa/e-Mola)</label><input class="input" name="payTo" inputmode="tel" placeholder="84xxxxxxx"></div></div>`;
  return storeShell(`<div class="auth-wrap">
    <div class="card p auth-card">
      <div class="auth-tabs">${tab('entrar','Entrar')}${tab('registo','Criar conta')}</div>
      ${mode==='entrar' ? `
      <form data-form="login" data-next="${esc(next)}">
        <div class="field"><label>Telemóvel ou email</label><input class="input" name="id" required autocomplete="username"></div>
        <div class="field"><label>Palavra-passe</label><input class="input" name="pass" type="password" required autocomplete="current-password"></div>
        <button class="btn pri block lg">Entrar</button>
      </form>
      <p class="small muted" style="margin-top:12px">Contas de demonstração (palavra-passe <b>demo123</b>): cliente@klmarket.co.mz · vendedor@klmarket.co.mz · afiliado@klmarket.co.mz</p>
      <p class="small">Ainda não tem conta? <a href="#/entrar?modo=registo&tipo=${tipo}${nx}" style="color:var(--pri)">Criar conta</a> · Também pode comprar sem conta.</p>`
      : `
      <p class="small muted" style="margin-top:0">Escolha o tipo de conta. Todas as contas podem comprar.</p>
      <div class="role-pick">${Object.entries(ROLE).map(([k,r])=>`<a href="#/entrar?modo=registo&tipo=${k}${nx}" class="${tipo===k?'on':''}"><span>${r.em}</span><b>${r.label}</b><small>${k==='comprador'?'Comprar e acompanhar pedidos':k==='vendedor'?'Publicar e vender produtos':'Ganhar comissões a divulgar'}</small></a>`).join('')}</div>
      <form data-form="register" data-tipo="${tipo}" data-next="${esc(next)}" style="margin-top:14px">
        <div class="field"><label>Nome completo</label><input class="input" name="name" required autocomplete="name"></div>
        <div class="grid g2" style="gap:0 12px"><div class="field"><label>Telemóvel</label><input class="input" name="phone" required inputmode="tel" placeholder="84xxxxxxx" autocomplete="tel"></div>
        <div class="field"><label>Email (opcional)</label><input class="input" name="email" type="email" autocomplete="email"></div></div>
        ${tipo==='vendedor' ? extraSeller : ''}${tipo==='afiliado' ? extraAff : ''}
        <div class="grid g2" style="gap:0 12px"><div class="field"><label>Palavra-passe (mín. 6)</label><input class="input" name="pass" type="password" minlength="6" required autocomplete="new-password"></div>
        <div class="field"><label>Repetir palavra-passe</label><input class="input" name="pass2" type="password" minlength="6" required autocomplete="new-password"></div></div>
        <label class="row small" style="margin-bottom:12px;align-items:flex-start"><input type="checkbox" name="terms" required> <span>Aceito os termos e a <a href="privacidade.html" style="color:var(--pri)">política de privacidade</a>${tipo==='afiliado'?' e as regras do programa de afiliados':''}${tipo==='vendedor'?' e as condições para vendedores':''}.</span></label>
        <button class="btn pri block lg">Criar conta de ${ROLE[tipo].label.toLowerCase()}</button>
      </form>`}
    </div>
    <div class="card p auth-side">
      <h3>Porquê criar conta?</h3>
      <div class="list-item"><span style="font-size:24px">📦</span><div><b>Compradores</b><div class="small muted">Todos os pedidos num só lugar, em qualquer dispositivo, com endereços guardados.</div></div></div>
      <div class="list-item"><span style="font-size:24px">🏪</span><div><b>Vendedores</b><div class="small muted">Publique produtos, controle o stock, prepare encomendas e veja o seu saldo.</div></div></div>
      <div class="list-item"><span style="font-size:24px">🤝</span><div><b>Afiliados</b><div class="small muted">Partilhe links e ganhe de 2% a 8% em cada venda. <a href="#/afiliados" style="color:var(--pri)">Saber mais</a></div></div></div>
    </div></div>`);
}
ACT.login = async (f, d) => {
  const id = d.id.trim().toLowerCase(), ph = normPhone(id);
  const u = DB.users.find(x => (x.email && x.email.toLowerCase()===id) || (ph.length===9 && x.phone===ph));
  if(!u || u.pass !== await hashPw(d.pass)){ toast('Telemóvel/email ou palavra-passe incorrectos','err'); return; }
  if(u.status==='suspenso'){ toast('Esta conta está suspensa. Contacte o apoio.','err'); return; }
  DB.session.user = u.id; u.lastLogin = Date.now(); save();
  toast(`Olá, ${esc(u.name.split(' ')[0])}! 👋`);
  location.hash = f.dataset.next || (hasRole(u,'vendedor') ? '/vendedor' : hasRole(u,'afiliado') ? '/afiliado' : '/conta');
};
ACT.register = async (f, d) => {
  const tipo = f.dataset.tipo, phone = normPhone(d.phone), email = (d.email||'').trim().toLowerCase();
  if(!validPhone(phone)){ toast('Telemóvel inválido: use 9 dígitos, ex. 841234567','err'); return; }
  if(d.pass !== d.pass2){ toast('As palavras-passe não coincidem','err'); return; }
  if(DB.users.some(u=>u.phone===phone)){ toast('Já existe uma conta com este telemóvel. Entre com a sua palavra-passe.','err'); return; }
  if(email && DB.users.some(u=>u.email===email)){ toast('Já existe uma conta com este email','err'); return; }
  if(tipo==='afiliado' && d.payTo && !validPhone(d.payTo)){ toast('Número para receber inválido','err'); return; }
  const u = {id:'U'+Date.now().toString(36).toUpperCase(), name:d.name.trim(), phone, email, pass:await hashPw(d.pass), roles:['comprador'], created:Date.now(), status:'activo', addresses:[]};
  DB.users.push(u);
  addRole(u, tipo, d);
  DB.session.user = u.id; save();
  toast(tipo==='vendedor' ? '✅ Conta criada! A sua loja aguarda aprovação (até 48h).' : tipo==='afiliado' ? '✅ Bem-vindo ao programa de afiliados!' : '✅ Conta criada com sucesso!');
  location.hash = f.dataset.next || (tipo==='vendedor' ? '/vendedor' : tipo==='afiliado' ? '/afiliado' : '/conta');
};
function addRole(u, tipo, d={}){
  if(tipo==='vendedor' && !u.sellerId){
    const s = {id:'S'+Date.now().toString(36).toUpperCase(), name:(d.store||u.name).trim(), about:(d.about||'').trim(), province:d.province||DB.province, phone:u.phone, nuit:d.nuit||'', verified:false, commission:10, status:'pendente', rating:0, joined:Date.now(), userId:u.id, payTo:u.phone};
    DB.sellers.push(s); u.sellerId = s.id; if(!u.roles.includes('vendedor')) u.roles.push('vendedor');
  }
  if(tipo==='afiliado' && !u.affId){
    const base = u.name.normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^A-Za-z]/g,'').toUpperCase().slice(0,6) || 'KL';
    let code = base, n = 1; while(DB.affiliates.some(a=>a.code===code)) code = base + (++n);
    const a = {id:'A'+Date.now().toString(36).toUpperCase(), name:u.name, code, channel:d.channel||'WhatsApp', phone:u.phone, payTo:normPhone(d.payTo)||u.phone, rate:null, status: DB.affSettings.autoApprove ? 'activo' : 'pendente', clicks:0, created:Date.now(), userId:u.id};
    DB.affiliates.push(a); u.affId = a.id; if(!u.roles.includes('afiliado')) u.roles.push('afiliado');
  }
}
ACT.logout = () => { DB.session.user = null; save(); toast('Sessão terminada'); location.hash = '/'; };
ACT.becomeRole = a => {
  const u = me(); if(!u) return;
  if(a.dataset.r==='vendedor'){ openModal('Tornar-me vendedor', `<form data-form="becomeSeller" id="bsf"><div class="field"><label>Nome da loja</label><input class="input" name="store" required></div><div class="field"><label>Descrição curta</label><input class="input" name="about" required></div><div class="grid g2" style="gap:0 12px"><div class="field"><label>Província</label><select class="input" name="province">${PROVINCES.map(p=>`<option value="${p.id}">${p.name}</option>`).join('')}</select></div><div class="field"><label>NUIT (opcional)</label><input class="input" name="nuit"></div></div></form>`, `<button class="btn" data-act="closeModal">Cancelar</button><button class="btn pri" form="bsf">Criar loja</button>`); return; }
  addRole(u, 'afiliado', {}); save(); toast('✅ Já é afiliado!'); location.hash = '/afiliado';
};
ACT.becomeSeller = (f, d) => { const u = me(); addRole(u, 'vendedor', d); save(); closeModal(); toast('✅ Loja criada. Aguarda aprovação (até 48h).'); location.hash = '/vendedor'; };

/* ---------- moldura dos painéis do utilizador ---------- */
function userShell(area, tab, title, inner){
  const u = me();
  const tabs = {
    conta: [['resumo','📋 Resumo'],['pedidos','📦 Pedidos'],['enderecos','📍 Endereços'],['favoritos','❤️ Favoritos'],['dados','⚙️ Dados e segurança']],
    vendedor: [['resumo','📊 Resumo'],['produtos','📦 Produtos'],['pedidos','🧾 Pedidos'],['financeiro','💰 Financeiro'],['loja','🏪 A minha loja']],
    afiliado: [['resumo','📊 Resumo'],['links','🔗 Criar links'],['comissoes','💵 Comissões'],['pagamentos','💸 Pagamentos'],['regras','📘 Regras e materiais']]
  }[area];
  const areas = [['conta','🛍️ A minha conta', true], ['vendedor','🏪 Painel do vendedor', hasRole(u,'vendedor')], ['afiliado','🤝 Painel de afiliado', hasRole(u,'afiliado')]];
  return storeShell(`<div class="u-layout">
    <aside class="card u-side">
      <div class="row" style="padding:14px"><div class="avatar" style="background:${colorFor(u.name)};width:44px;height:44px">${initials(u.name)}</div><div class="grow"><b>${esc(u.name)}</b><div class="small muted">${u.roles.map(r=>ROLE[r].label).join(' · ')}</div></div></div>
      <div class="u-areas">${areas.filter(a=>a[2]).map(([k,l])=>`<a href="#/${k}" class="${area===k?'on':''}">${l}</a>`).join('')}</div>
      <nav class="u-tabs">${tabs.map(([k,l])=>`<a href="#/${area}?tab=${k}" class="${tab===k?'on':''}">${l}</a>`).join('')}</nav>
      <div style="padding:10px 14px 14px" class="u-extra">
        ${!hasRole(u,'vendedor')?`<button class="btn sm block" data-act="becomeRole" data-r="vendedor">🏪 Tornar-me vendedor</button>`:''}
        ${!hasRole(u,'afiliado')?`<button class="btn sm block" style="margin-top:6px" data-act="becomeRole" data-r="afiliado">🤝 Tornar-me afiliado</button>`:''}
        <button class="btn sm block ghost" style="margin-top:6px" data-act="logout">🚪 Terminar sessão</button>
      </div>
    </aside>
    <section class="u-main"><h2 style="margin:0 0 14px">${title}</h2>${inner}</section>
  </div>`);
}
const ukpi = (lbl, val, sub='') => `<div class="card kpi"><div class="lbl">${lbl}</div><div class="val">${val}</div>${sub?`<div class="small muted">${sub}</div>`:''}</div>`;

/* ---------- A minha conta (comprador) ---------- */
function myOrdersOf(u){ return DB.orders.filter(o => o.userId===u.id || o.phone===u.phone || DB.myOrders.includes(o.id) && !o.userId).sort((a,b)=>b.date-a.date); }
function orderRow(o){
  return `<div class="card p" style="margin-bottom:10px"><div class="row between wrap"><div><a href="#/pedido/${o.id}" class="bold">Pedido ${o.id}</a> ${statusTag(o.status)}<div class="small muted">${fdt(o.date)} · ${o.items.length} artigo(s) · ${payM(o.payment).name}</div></div><div class="price">${fmt(o.total)}</div></div>${trackBar(o)}</div>`;
}
function viewAccount(q){
  const u = me(); if(!u) return requireLogin('/conta');
  const tab = q.get('tab') || 'resumo', os = myOrdersOf(u);
  let inner = '', title = 'A minha conta';
  if(tab==='resumo'){
    const ok = os.filter(o=>!['cancelado','devolvido'].includes(o.status));
    const open = os.filter(o=>['pendente','pago','preparacao','enviado'].includes(o.status));
    inner = `<div class="kpis">${ukpi('Pedidos', num(os.length))}${ukpi('Em curso', num(open.length), 'por entregar')}${ukpi('Total gasto', fmt0(ok.reduce((s,o)=>s+o.total,0)))}${ukpi('Favoritos', num(DB.favs.length))}</div>
      <h3 style="margin:20px 0 10px">Pedidos em curso</h3>${open.length ? open.slice(0,4).map(orderRow).join('') : '<div class="card p muted">Não tem pedidos em curso. <a href="#/produtos" style="color:var(--pri)">Ir às compras</a></div>'}`;
  }
  if(tab==='pedidos'){ title = 'Os meus pedidos'; inner = os.length ? os.map(orderRow).join('') : `<div class="card empty"><div class="em">📦</div><h3>Ainda não fez pedidos</h3><a href="#/produtos" class="btn pri">Ir às compras</a></div>`; }
  if(tab==='enderecos'){
    title = 'Endereços de entrega';
    inner = `<div class="grid g2">${(u.addresses||[]).map((a,i)=>`<div class="card p"><div class="row between"><b>📍 ${esc(a.label)}</b>${i===0?'<span class="tag">Principal</span>':''}</div><div class="small" style="margin:6px 0">${esc(a.address)}<br>${esc(a.city)}, ${prov(a.province).name}</div><div class="row" style="gap:6px">${i>0?`<button class="btn sm" data-act="addrMain" data-i="${i}">Tornar principal</button>`:''}<button class="btn sm ghost" data-act="addrDel" data-i="${i}">🗑 Remover</button></div></div>`).join('')}
      <form class="card p" data-form="addrAdd"><h3>Novo endereço</h3><div class="grid g2" style="gap:0 12px"><div class="field"><label>Nome</label><input class="input" name="label" placeholder="Casa, Trabalho…" required></div><div class="field"><label>Província</label><select class="input" name="province" onchange="this.form.city.innerHTML=PROVINCES.find(p=>p.id===this.value).cities.map(c=>'<option>'+c+'</option>').join('')">${PROVINCES.map(p=>`<option value="${p.id}" ${p.id===DB.province?'selected':''}>${p.name}</option>`).join('')}</select></div></div>
      <div class="field"><label>Cidade / Distrito</label><select class="input" name="city">${prov(DB.province).cities.map(c=>`<option>${c}</option>`).join('')}</select></div><div class="field"><label>Endereço e referência</label><input class="input" name="address" required></div><button class="btn pri">Guardar endereço</button></form></div>`;
  }
  if(tab==='favoritos'){ title = 'Favoritos'; const list = DB.favs.map(prod).filter(Boolean); inner = list.length ? `<div class="products">${list.map(productCard).join('')}</div>` : '<div class="card p muted">Ainda não tem favoritos.</div>'; }
  if(tab==='dados'){
    title = 'Dados e segurança';
    inner = `<div class="grid g2"><form class="card p" data-form="profileSave"><h3>Os meus dados</h3><div class="field"><label>Nome</label><input class="input" name="name" value="${esc(u.name)}" required></div><div class="field"><label>Telemóvel</label><input class="input" name="phone" value="${esc(u.phone)}" required></div><div class="field"><label>Email</label><input class="input" name="email" type="email" value="${esc(u.email||'')}"></div><button class="btn pri">Guardar</button></form>
      <form class="card p" data-form="passChange"><h3>Mudar palavra-passe</h3><div class="field"><label>Palavra-passe actual</label><input class="input" name="old" type="password" required></div><div class="field"><label>Nova palavra-passe (mín. 6)</label><input class="input" name="pass" type="password" minlength="6" required></div><div class="field"><label>Repetir</label><input class="input" name="pass2" type="password" minlength="6" required></div><button class="btn pri">Mudar</button><p class="small muted">Conta criada em ${fdate(u.created)}.</p></form></div>
      <div class="card p" style="margin-top:16px;border-color:#fecaca"><h3>Eliminar a conta</h3><p class="small muted">Apaga os seus dados de conta (nome, contactos, endereços e palavra-passe). Os pedidos já feitos mantêm-se para efeitos fiscais. Se for vendedor ou afiliado, a loja e o código são desactivados.</p><button class="btn red" data-act="accDelete">Eliminar a minha conta</button></div>`;
  }
  return userShell('conta', tab, title, inner);
}
ACT.accDelete = () => {
  openModal('Eliminar a conta', `<p>Esta acção é <b>definitiva</b> e não pode ser desfeita. Para confirmar, escreva a sua palavra-passe.</p><form data-form="accDeleteGo" id="adf"><div class="field"><label>Palavra-passe</label><input class="input" name="pass" type="password" required></div></form>`, `<button class="btn" data-act="closeModal">Cancelar</button><button class="btn red" form="adf">Eliminar definitivamente</button>`);
};
ACT.accDeleteGo = async (f, d) => {
  const u = me(); if(!u) return;
  if(u.pass !== await hashPw(d.pass)){ toast('Palavra-passe incorrecta','err'); return; }
  const s = mySeller(u); if(s){ s.status = 'suspenso'; s.userId = null; DB.products.forEach(p=>{ if(p.seller===s.id) p.status='inactivo'; }); }
  const a = myAff(u); if(a){ a.status = 'suspenso'; a.userId = null; }
  DB.orders.forEach(o=>{ if(o.userId===u.id) o.userId = null; });
  DB.users = DB.users.filter(x=>x.id!==u.id); DB.session.user = null; save(); closeModal();
  toast('A sua conta foi eliminada'); location.hash = '/';
};
ACT.addrAdd = (f, d) => { const u = me(); u.addresses = u.addresses || []; u.addresses.push({label:d.label.trim(), province:d.province, city:d.city, address:d.address.trim()}); save(); render(); toast('Endereço guardado'); };
ACT.addrMain = a => { const u = me(), i = +a.dataset.i; const [x] = u.addresses.splice(i,1); u.addresses.unshift(x); save(); render(); };
ACT.addrDel = a => confirmBox('Remover este endereço?', () => { me().addresses.splice(+a.dataset.i,1); save(); render(); toast('Endereço removido'); }, 'Remover');
ACT.profileSave = (f, d) => { const u = me(), ph = normPhone(d.phone), em = (d.email||'').trim().toLowerCase();
  if(!validPhone(ph)){ toast('Telemóvel inválido','err'); return; }
  if(DB.users.some(x=>x.id!==u.id && x.phone===ph)){ toast('Este telemóvel já está noutra conta','err'); return; }
  if(em && DB.users.some(x=>x.id!==u.id && x.email===em)){ toast('Este email já está noutra conta','err'); return; }
  Object.assign(u, {name:d.name.trim(), phone:ph, email:em}); save(); render(); toast('Dados guardados'); };
ACT.passChange = async (f, d) => { const u = me();
  if(u.pass !== await hashPw(d.old)){ toast('A palavra-passe actual está errada','err'); return; }
  if(d.pass !== d.pass2){ toast('As palavras-passe não coincidem','err'); return; }
  u.pass = await hashPw(d.pass); save(); f.reset(); toast('Palavra-passe alterada'); };

/* ---------- Painel do vendedor ---------- */
function viewSellerPanel(q){
  const u = me(); if(!u) return requireLogin('/vendedor');
  const s = mySeller(u);
  if(!s) return userShell('conta','resumo','Painel do vendedor', `<div class="card p"><p>Ainda não tem uma loja.</p><button class="btn pri" data-act="becomeRole" data-r="vendedor">🏪 Criar a minha loja</button></div>`);
  const tab = q.get('tab') || 'resumo';
  const mine = DB.products.filter(p=>p.seller===s.id);
  const orders = DB.orders.filter(o=>o.items.some(i=>i.seller===s.id));
  const myPart = o => o.items.filter(i=>i.seller===s.id);
  const mySub = o => myPart(o).reduce((a,i)=>a+i.price*i.qty,0);
  const okO = orders.filter(o=>!['cancelado','devolvido'].includes(o.status));
  const fin = sellerFinance(s.id);
  const banner = s.status==='pendente' ? `<div class="card p" style="border-left:4px solid var(--acc);margin-bottom:14px">⏳ <b>A sua loja aguarda aprovação.</b> Já pode preparar os produtos: ficam visíveis na loja assim que a equipa KL Market aprovar (até 48h).</div>`
    : s.status==='suspenso' ? `<div class="card p" style="border-left:4px solid var(--red);margin-bottom:14px">⛔ <b>A sua loja está suspensa.</b> Contacte o apoio.</div>` : '';
  let inner = '', title = esc(s.name) + (s.verified?' <span class="tag blue">✔ Oficial</span>':'');
  if(tab==='resumo'){
    const toShip = orders.filter(o=>['pago','preparacao'].includes(o.status) || (o.status==='pendente' && o.payment==='cod'));
    const low = mine.filter(p=>p.stock<=5);
    inner = `<div class="kpis">${ukpi('Vendas (válidas)', fmt0(okO.reduce((a,o)=>a+mySub(o),0)), `${okO.length} pedidos`)}${ukpi('Por expedir', num(toShip.length), 'pagos ou na entrega')}${ukpi('Saldo a receber', fmt0(fin.balance), `comissão ${s.commission}%`)}${ukpi('Produtos', num(mine.length), `${mine.filter(p=>p.status==='activo').length} activos`)}</div>
      <div class="grid g2" style="margin-top:16px"><div class="card p"><h3>Pedidos para preparar</h3>${toShip.slice(0,6).map(o=>`<div class="list-item small"><b>${o.id}</b><span class="grow muted">${esc(o.cname)} · ${prov(o.province).name}</span>${statusTag(o.status)}</div>`).join('') || '<p class="muted">Nada por expedir. 🎉</p>'}<a href="#/vendedor?tab=pedidos" class="btn sm block" style="margin-top:8px">Ver pedidos</a></div>
      <div class="card p"><h3>⚠️ Stock baixo</h3>${low.map(p=>`<div class="list-item small"><span style="font-size:22px">${p.em}</span><span class="grow">${esc(p.name)}</span><span class="tag ${p.stock?'amber':'red'}">${p.stock} un.</span></div>`).join('') || '<p class="muted">Stock em ordem.</p>'}<a href="#/vendedor?tab=produtos" class="btn sm block" style="margin-top:8px">Gerir produtos</a></div></div>`;
  }
  if(tab==='produtos'){
    title = 'Os meus produtos';
    inner = `<div class="toolbar"><button class="btn pri" data-act="spEdit" data-id="">+ Publicar produto</button><span class="muted small">${mine.length} produto(s)</span></div>
      <div class="card"><div class="tbl-wrap"><table class="tbl"><thead><tr><th></th><th>Produto</th><th>Preço</th><th>Stock</th><th>Vendidos</th><th>Estado</th><th></th></tr></thead><tbody>
      ${mine.map(p=>`<tr><td>${thumb(p,'thumb')}</td><td><b>${esc(p.name)}</b><div class="small muted">${esc(p.sku)} · ${cat(p.cat).name}</div></td><td><b>${fmt0(p.price)}</b>${p.oldPrice>p.price?`<div class="small price-old">${fmt0(p.oldPrice)}</div>`:''}</td><td><span class="tag ${p.stock===0?'red':p.stock<=5?'amber':''}">${p.stock}</span></td><td>${num(p.sold)}</td><td>${p.status==='activo'?'<span class="tag">Na loja</span>':'<span class="tag gray">Oculto</span>'}</td>
      <td><button class="btn sm" data-act="spEdit" data-id="${p.id}">✏️ Editar</button> <button class="btn sm" data-act="spStock" data-id="${p.id}">+ Stock</button> <button class="btn sm ghost" data-act="spDel" data-id="${p.id}">🗑</button></td></tr>`).join('') || '<tr><td colspan="7" class="muted" style="text-align:center;padding:30px">Ainda não publicou produtos.</td></tr>'}
      </tbody></table></div></div>`;
  }
  if(tab==='pedidos'){
    title = 'Pedidos da minha loja';
    inner = `<div class="card"><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Pedido</th><th>Data</th><th>Cliente / destino</th><th>Os meus artigos</th><th>Valor</th><th>Estado</th><th>Acção</th></tr></thead><tbody>
      ${orders.slice(0,80).map(o=>{ const only = o.items.every(i=>i.seller===s.id); const i = FLOW.indexOf(o.status), nxt = (o.status==='pendente' && o.payment==='cod') ? 'preparacao' : (['pago','preparacao'].includes(o.status) ? FLOW.at(i+1) : null);
        return `<tr><td><b>${o.id}</b></td><td>${fdt(o.date)}</td><td>${esc(o.cname)}<div class="small muted">${esc(o.city)}, ${prov(o.province).name}</div></td><td class="small" style="white-space:normal;max-width:260px">${myPart(o).map(x=>`${x.em} ${esc(x.name)} ×${x.qty}`).join('<br>')}</td><td>${fmt0(mySub(o))}</td><td>${statusTag(o.status)}</td>
        <td>${nxt && only && s.status==='activo' ? `<button class="btn sm pri" data-act="spNext" data-id="${o.id}" data-s="${nxt}">→ ${stInfo(nxt).label}</button>` : (nxt && !only ? '<span class="small muted">vários vendedores: gerido pelo KL</span>' : '')}</td></tr>`; }).join('') || '<tr><td colspan="7" class="muted" style="text-align:center;padding:30px">Ainda sem pedidos.</td></tr>'}
      </tbody></table></div></div><p class="small muted">Marque “Em preparação” quando começar a embalar e “Enviado” quando entregar ao estafeta. A entrega final é confirmada pelo KL Market.</p>`;
  }
  if(tab==='financeiro'){
    title = 'Financeiro';
    const pays = (DB.payouts||[]).filter(p=>p.seller===s.id);
    inner = `<div class="kpis">${ukpi('Vendas entregues', fmt0(fin.gross))}${ukpi(`Comissão KL (${s.commission}%)`, fmt0(fin.com))}${ukpi('Já recebido', fmt0(fin.paidOut))}${ukpi('Saldo a receber', fmt0(fin.balance), 'liquidação semanal')}</div>
      <div class="card" style="margin-top:16px"><div style="padding:16px 18px 0"><h3>Liquidações recebidas</h3></div><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Ref.</th><th>Data</th><th>Valor</th><th>Método</th></tr></thead><tbody>${pays.map(p=>`<tr><td>${p.id}</td><td>${fdt(p.date)}</td><td><b>${fmt0(p.amount)}</b></td><td>${esc(p.method)}</td></tr>`).join('') || '<tr><td colspan="4" class="muted" style="text-align:center;padding:24px">Ainda sem liquidações.</td></tr>'}</tbody></table></div></div>
      <p class="small muted">O saldo conta só pedidos entregues. Recebe em ${esc(s.payTo || s.phone || '—')} (altere em “A minha loja”).</p>`;
  }
  if(tab==='loja'){
    title = 'A minha loja';
    inner = `<form class="card p" data-form="spStore" style="max-width:640px"><div class="field"><label>Nome da loja</label><input class="input" name="name" value="${esc(s.name)}" required></div><div class="field"><label>Descrição</label><input class="input" name="about" value="${esc(s.about||'')}"></div>
      <div class="grid g2" style="gap:0 12px"><div class="field"><label>Província</label><select class="input" name="province">${PROVINCES.map(p=>`<option value="${p.id}" ${p.id===s.province?'selected':''}>${p.name}</option>`).join('')}</select></div><div class="field"><label>Telemóvel / WhatsApp</label><input class="input" name="phone" value="${esc(normPhone(s.phone))}"></div>
      <div class="field"><label>Receber em (M-Pesa/e-Mola ou conta)</label><input class="input" name="payTo" value="${esc(s.payTo||'')}"></div><div class="field"><label>NUIT</label><input class="input" name="nuit" value="${esc(s.nuit||'')}"></div></div>
      <button class="btn pri">Guardar</button> <a class="btn" href="#/produtos?seller=${s.id}">Ver a minha loja</a><p class="small muted">Estado: <b>${s.status}</b> · comissão ${s.commission}% · ${s.verified?'loja oficial verificada':'ainda não verificada'}</p></form>`;
  }
  return userShell('vendedor', tab, title, banner + inner);
}
ACT.spEdit = a => {
  const u = me(), s = mySeller(u); const p = prod(a.dataset.id) || {name:'', cat:'tel', price:'', oldPrice:'', stock:10, em:'📦', desc:'', img:'', status:'activo', freeShip:false};
  if(p.seller && p.seller!==s.id) return;
  openModal(p.id ? 'Editar produto' : 'Publicar produto', `<form data-form="spSave" data-id="${p.id||''}" id="spf">
    <div class="field"><label>Nome do produto</label><input class="input" name="name" required value="${esc(p.name)}"></div>
    <div class="grid g2" style="gap:0 12px"><div class="field"><label>Categoria</label><select class="input" name="cat">${allCats().map(c=>`<option value="${c.id}" ${p.cat===c.id?'selected':''}>${c.name}</option>`).join('')}</select></div><div class="field"><label>Ícone (emoji)</label><input class="input" name="em" maxlength="4" value="${esc(p.em)}"></div>
    <div class="field"><label>Preço (MT, com IVA)</label><input class="input" name="price" type="number" min="1" step="0.01" required value="${p.price}"></div><div class="field"><label>Preço anterior (opcional)</label><input class="input" name="oldPrice" type="number" min="0" step="0.01" value="${p.oldPrice||''}"></div>
    <div class="field"><label>Stock</label><input class="input" name="stock" type="number" min="0" required value="${p.stock}"></div><div class="field"><label>URL da imagem (opcional)</label><input class="input" name="img" type="url" value="${esc(p.img||'')}"></div></div>
    <div class="field"><label>Descrição</label><textarea class="input" name="desc">${esc(p.desc)}</textarea></div>
    <div class="row wrap"><label class="row small"><input type="checkbox" name="freeShip" ${p.freeShip?'checked':''}> 🚚 Ofereço a entrega</label><label class="row small"><input type="checkbox" name="active" ${p.status==='activo'?'checked':''}> Mostrar na loja</label></div>
    ${s.status!=='activo'?'<p class="small muted">A loja ainda não foi aprovada: o produto fica oculto até à aprovação.</p>':''}</form>`,
    `<button class="btn" data-act="closeModal">Cancelar</button><button class="btn pri" form="spf">Guardar</button>`);
};
ACT.spSave = (f, d) => {
  const s = mySeller(me()), id = f.dataset.id;
  const data = {name:d.name.trim(), cat:d.cat, price:+d.price, oldPrice:+d.oldPrice||0, stock:+d.stock, em:d.em||'📦', img:(d.img||'').trim(), desc:d.desc.trim(), freeShip:!!d.freeShip, wantActive:!!d.active, status: d.active && s.status==='activo' ? 'activo' : 'inactivo'};
  if(id){ const p = prod(id); if(p.seller!==s.id) return; Object.assign(p, data); }
  else { const nid = 'P'+(Math.max(...DB.products.map(p=>+p.id.slice(1)||0))+1); DB.products.unshift({id:nid, sku:'KL-'+d.cat.toUpperCase()+'-'+nid.slice(1), seller:s.id, sold:0, rating:0, reviews:0, flash:false, ...data}); }
  save(); closeModal(); render(); toast(id ? 'Produto actualizado' : (s.status==='activo' ? '✅ Produto publicado na loja' : 'Produto guardado (aguarda aprovação da loja)'));
};
ACT.spStock = a => { const p = prod(a.dataset.id); openModal('Repor stock', `<p><b>${esc(p.name)}</b> · stock actual ${p.stock}</p><form data-form="spAddStock" data-id="${p.id}" id="ssf"><div class="field"><label>Unidades a adicionar</label><input class="input" name="n" type="number" min="1" value="10" required></div></form>`, `<button class="btn" data-act="closeModal">Cancelar</button><button class="btn pri" form="ssf">Adicionar</button>`); };
ACT.spAddStock = (f, d) => { const p = prod(f.dataset.id); if(p.seller!==mySeller(me()).id) return; p.stock += +d.n; save(); closeModal(); render(); toast('Stock actualizado: '+p.stock); };
ACT.spDel = a => { const p = prod(a.dataset.id), s = mySeller(me()); if(!p || p.seller!==s.id) return;
  confirmBox(`Eliminar <b>${esc(p.name)}</b>? Esta acção não pode ser desfeita. Se só quer escondê-lo, edite e desmarque “Mostrar na loja”.`, () => { DB.products = DB.products.filter(x=>x.id!==p.id); DB.cart = DB.cart.filter(c=>c.pid!==p.id); save(); render(); toast('Produto eliminado'); }, 'Eliminar'); };
ACT.spNext = a => { const o = DB.orders.find(x=>x.id===a.dataset.id), s = mySeller(me()); if(!o || !o.items.every(i=>i.seller===s.id)) return; setStatus(o, a.dataset.s); render(); toast(`Pedido ${o.id}: ${stInfo(a.dataset.s).label}`); };
ACT.spStore = (f, d) => { const s = mySeller(me()); Object.assign(s, {name:d.name.trim(), about:d.about, province:d.province, phone:normPhone(d.phone), payTo:d.payTo, nuit:d.nuit}); save(); render(); toast('Loja actualizada'); };

/* ---------- Painel de afiliado ---------- */
function viewAffPanel(q){
  const u = me(); if(!u) return requireLogin('/afiliado');
  const a = myAff(u);
  if(!a) return userShell('conta','resumo','Programa de afiliados', `<div class="card p"><p>Ainda não é afiliado.</p><button class="btn pri" data-act="becomeRole" data-r="afiliado">🤝 Aderir ao programa</button></div>`);
  const tab = q.get('tab') || 'resumo', st = affStats(a), S = DB.affSettings;
  const banner = a.status==='pendente' ? `<div class="card p" style="border-left:4px solid var(--acc);margin-bottom:14px">⏳ <b>A sua adesão aguarda aprovação.</b> Os seus links começam a contar assim que for aprovado.</div>`
    : a.status==='suspenso' ? `<div class="card p" style="border-left:4px solid var(--red);margin-bottom:14px">⛔ <b>A sua conta de afiliado está suspensa.</b> Contacte o apoio.</div>` : '';
  let inner = '', title = 'Painel de afiliado';
  const avail = Math.max(0, st.appr - st.requested);
  if(tab==='resumo'){
    inner = `<div class="aff-code card p"><div><div class="small muted">O seu código</div><div class="code">${esc(a.code)}</div></div><div class="grow"><div class="small muted">Link geral da loja</div><input class="input" readonly value="${esc(affLink(a.code))}" onclick="this.select()"></div><button class="btn pri" data-act="affCopy" data-url="${esc(affLink(a.code))}">Copiar</button></div>
      <div class="kpis" style="margin-top:14px">${ukpi('Cliques', num(a.clicks))}${ukpi('Pedidos', num(st.n), `conversão ${st.conv.toFixed(1)}%`)}${ukpi('Vendas geradas', fmt0(st.sales))}${ukpi('Comissões pendentes', fmt0(st.pend), 'aguardam entrega')}${ukpi('Disponível', fmt0(avail), `mínimo ${fmt0(S.minPayout)}`)}${ukpi('Já recebido', fmt0(st.paid))}</div>
      <div class="card p" style="margin-top:16px"><h3>Como ganhar</h3><div class="grid g3"><div class="list-item"><span style="font-size:24px">🔗</span><div class="small"><b>1. Crie um link</b><br>Para a loja ou para um produto.</div></div><div class="list-item"><span style="font-size:24px">📣</span><div class="small"><b>2. Partilhe</b><br>WhatsApp, Facebook, Instagram, TikTok…</div></div><div class="list-item"><span style="font-size:24px">💵</span><div class="small"><b>3. Ganhe</b><br>Comissão em cada compra feita até ${S.cookieDays} dias depois do clique.</div></div></div></div>`;
  }
  if(tab==='links'){
    title = 'Criar links';
    const qq = (q.get('q')||'').toLowerCase();
    const list = DB.products.filter(p=>p.status==='activo' && (!qq || p.name.toLowerCase().includes(qq))).sort((x,y)=>y.sold-x.sold).slice(0,30);
    inner = `<form class="toolbar" onsubmit="event.preventDefault();location.hash='/afiliado?tab=links&q='+encodeURIComponent(this.q.value)"><input class="input" name="q" placeholder="🔍 Procurar produto" value="${esc(q.get('q')||'')}"><button class="btn pri">Procurar</button></form>
      <div class="card"><div class="tbl-wrap"><table class="tbl"><thead><tr><th></th><th>Produto</th><th>Preço</th><th>Comissão</th><th>Partilhar</th></tr></thead><tbody>
      ${list.map(p=>{ const r = affRate(p.cat, a), url = affLink(a.code, p.id); return `<tr><td>${thumb(p,'thumb')}</td><td style="white-space:normal"><b>${esc(p.name)}</b><div class="small muted">${cat(p.cat).name}</div></td><td>${fmt0(p.price)}</td><td><b style="color:var(--pri)">${fmt(p.price*r/100)}</b><div class="small muted">${r}%</div></td>
        <td><button class="btn sm pri" data-act="affCopy" data-url="${esc(url)}">🔗 Copiar</button> <a class="btn sm" style="background:#25d366;color:#fff;border-color:#25d366" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent('🔥 '+p.name+' por apenas '+fmt0(p.price)+' no KL Market! Pague com M-Pesa ou na entrega 👉 '+url)}">WhatsApp</a> <a class="btn sm" target="_blank" rel="noopener" href="https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}">Facebook</a></td></tr>`; }).join('')}
      </tbody></table></div></div>`;
  }
  if(tab==='comissoes'){
    title = 'Comissões';
    inner = `<div class="kpis">${ukpi('Pendentes', fmt0(st.pend))}${ukpi('Aprovadas', fmt0(st.appr))}${ukpi('Pagas', fmt0(st.paid))}${ukpi('Canceladas', fmt0(st.canc))}</div>
      <div class="card" style="margin-top:16px"><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Pedido</th><th>Data</th><th>Artigos</th><th>Valor da venda</th><th>Comissão</th><th>Estado</th></tr></thead><tbody>
      ${st.orders.map(o=>`<tr><td><b>${o.id}</b></td><td>${fdt(o.date)}</td><td class="small" style="white-space:normal;max-width:280px">${o.items.map(i=>`${i.em} ${esc(i.name)} ×${i.qty}`).join('<br>')}</td><td>${fmt0(o.subtotal)}</td><td><b>${fmt(o.affCom||0)}</b></td><td>${affTag(affStatus(o))}</td></tr>`).join('') || '<tr><td colspan="6" class="muted" style="text-align:center;padding:24px">Ainda sem vendas pelos seus links.</td></tr>'}
      </tbody></table></div></div><p class="small muted">Para proteger os clientes, o nome e o contacto de quem comprou não são mostrados. A comissão fica aprovada quando o pedido é entregue e é cancelada se o pedido for cancelado ou devolvido.</p>`;
  }
  if(tab==='pagamentos'){
    title = 'Pagamentos';
    const pays = DB.affPayouts.filter(p=>p.aff===a.id).sort((x,y)=>y.date-x.date);
    inner = `<div class="kpis">${ukpi('Disponível para levantar', fmt0(avail), `mínimo ${fmt0(S.minPayout)}`)}${ukpi('Pedidos em análise', fmt0(st.requested))}${ukpi('Já recebido', fmt0(st.paid))}</div>
      <div class="card p" style="margin-top:16px"><h3>Pedir pagamento</h3><p class="small muted">Recebe em <b>${esc(a.payTo||a.phone)}</b> (M-Pesa/e-Mola). Pagamentos processados semanalmente.</p>
      <form data-form="affPayTo" class="row wrap"><input class="input" name="payTo" value="${esc(a.payTo||'')}" style="max-width:220px" placeholder="84xxxxxxx"><button class="btn">Mudar número</button></form>
      <button class="btn pri" style="margin-top:10px" data-act="affRequest" ${avail >= S.minPayout && a.status==='activo' ? '' : 'disabled'}>💸 Pedir ${fmt0(avail)}</button>${avail < S.minPayout ? `<span class="small muted"> Faltam ${fmt0(S.minPayout-avail)} para o mínimo.</span>`:''}</div>
      <div class="card" style="margin-top:16px"><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Ref.</th><th>Data</th><th>Valor</th><th>Método</th><th>Estado</th></tr></thead><tbody>${pays.map(p=>`<tr><td>${p.id}</td><td>${fdt(p.date)}</td><td><b>${fmt0(p.amount)}</b></td><td>${esc(p.method)}</td><td>${p.status==='pago'?'<span class="tag">Pago</span>':'<span class="tag amber">Em análise</span>'}</td></tr>`).join('') || '<tr><td colspan="5" class="muted" style="text-align:center;padding:24px">Sem pagamentos ainda.</td></tr>'}</tbody></table></div></div>`;
  }
  if(tab==='regras'){ title = 'Regras e materiais'; inner = affRulesHtml(a); }
  return userShell('afiliado', tab, title, banner + inner);
}
function affRulesHtml(a){
  const S = DB.affSettings;
  return `<div class="grid g2"><div class="card p"><h3>Comissão por categoria</h3><table class="tbl"><thead><tr><th>Categoria</th><th>Comissão</th></tr></thead><tbody>${allCats().map(c=>`<tr><td>${c.em} ${c.name}</td><td><b>${a && a.rate!=null ? a.rate : (S.rates[c.id] ?? 4)}%</b></td></tr>`).join('')}</tbody></table>${a && a.rate!=null?'<p class="small muted">Tem uma taxa especial acordada com o KL Market.</p>':''}</div>
    <div class="card p"><h3>Regras</h3><ul class="small" style="padding-left:18px;line-height:1.7">
      <li>Ganha comissão sobre o valor dos produtos (sem entrega) das compras feitas até <b>${S.cookieDays} dias</b> depois de alguém clicar no seu link.</li>
      <li>Conta o último link de afiliado clicado antes da compra.</li>
      <li>Compras feitas por si próprio não geram comissão.</li>
      <li>A comissão fica <b>pendente</b> até à entrega, passa a <b>aprovada</b> quando o pedido é entregue e é <b>cancelada</b> em cancelamentos e devoluções.</li>
      <li>Pode pedir o pagamento a partir de <b>${fmt0(S.minPayout)}</b> aprovados; pagamos em M-Pesa ou e-Mola, semanalmente.</li>
      <li>Proibido: spam, anúncios enganosos, usar a marca KL Market em anúncios pagos sem autorização, cupões falsos.</li></ul>
      <h3 style="margin-top:14px">Texto pronto a partilhar</h3><textarea class="input" readonly style="min-height:110px">🛍️ Já conhece o KL Market? Compre online em Moçambique e pague com M-Pesa, e-Mola ou na entrega. Entregam nas 11 províncias e é grátis acima de ${fmt0(DB.settings.freeShipFrom)}! 👉 ${a ? affLink(a.code) : '(o seu link)'}</textarea></div></div>`;
}
ACT.affPayTo = (f, d) => { const a = myAff(me()); if(!validPhone(d.payTo)){ toast('Número inválido','err'); return; } a.payTo = normPhone(d.payTo); save(); render(); toast('Número para pagamentos actualizado'); };
ACT.affRequest = () => { const a = myAff(me()), st = affStats(a), avail = Math.max(0, st.appr - st.requested);
  if(avail < DB.affSettings.minPayout) return;
  DB.affPayouts.unshift({id:'PA'+Date.now().toString(36).toUpperCase(), aff:a.id, amount:Math.round(avail*100)/100, date:Date.now(), method:'M-Pesa '+(a.payTo||a.phone), status:'pedido'});
  save(); render(); toast('✅ Pedido de pagamento enviado'); };

/* ---------- Página pública do programa de afiliados ---------- */
function viewAffLanding(){
  const S = DB.affSettings, rates = Object.values(S.rates), u = me();
  return storeShell(`
  <section class="hero-main" style="margin-top:18px;min-height:auto;background:radial-gradient(circle at 85% 30%,rgba(245,179,1,.45),transparent 40%),linear-gradient(120deg,#1e3a8a,#2563eb 60%,#059669)"><span class="tag" style="background:rgba(255,255,255,.18);color:#fff">Programa de afiliados</span><h1>Partilhe produtos e ganhe até ${Math.max(...rates)}% em cada venda</h1><p>Sem custos de adesão. Crie links para qualquer produto, partilhe no WhatsApp ou nas redes sociais e receba as comissões em M-Pesa ou e-Mola.</p>
    <div class="row wrap" style="margin-top:18px">${u && hasRole(u,'afiliado') ? `<a href="#/afiliado" class="btn acc lg">Abrir o meu painel</a>` : u ? `<button class="btn acc lg" data-act="becomeRole" data-r="afiliado">Aderir agora</button>` : `<a href="#/entrar?modo=registo&tipo=afiliado" class="btn acc lg">Criar conta de afiliado</a><a href="#/entrar?next=%2Fafiliado" class="btn lg" style="background:rgba(255,255,255,.15);color:#fff;border-color:rgba(255,255,255,.3)">Já tenho conta</a>`}</div><div class="big-emoji">🤝</div></section>
  <div class="grid g4" style="margin-top:16px">
    <div class="card p"><h3>💸 Até ${Math.max(...rates)}%</h3><p class="muted small">Comissão sobre o valor dos produtos, conforme a categoria.</p></div>
    <div class="card p"><h3>🍪 ${S.cookieDays} dias</h3><p class="muted small">Ganha nas compras feitas até ${S.cookieDays} dias depois do clique.</p></div>
    <div class="card p"><h3>📲 M-Pesa</h3><p class="muted small">Pagamentos semanais a partir de ${fmt0(S.minPayout)}.</p></div>
    <div class="card p"><h3>📊 Painel próprio</h3><p class="muted small">Cliques, pedidos, conversão e comissões em tempo real.</p></div>
  </div>
  <div class="section-title"><h2>Quanto pode ganhar</h2></div>${affRulesHtml(null)}`);
}

/* ---------- Painel de gestão: Contas ---------- */
function aUsers(q){
  const r = q.get('r') || '', s = (q.get('s')||'').toLowerCase();
  let list = DB.users.slice().sort((a,b)=>b.created-a.created);
  if(r) list = list.filter(u=>u.roles.includes(r));
  if(s) list = list.filter(u=>(u.name+' '+u.phone+' '+(u.email||'')).toLowerCase().includes(s));
  const cnt = k => DB.users.filter(u=>u.roles.includes(k)).length;
  return adminShell('utilizadores','Contas de utilizador', `
  <div class="kpis" style="margin-bottom:16px">${kpi('Contas', num(DB.users.length), '', '🔐', '#dbeafe')}${kpi('Compradores', num(cnt('comprador')), '', '🛍️', '#d1fae5')}${kpi('Vendedores', num(cnt('vendedor')), '', '🏪', '#fef3c7')}${kpi('Afiliados', num(cnt('afiliado')), '', '🤝', '#ede9fe')}</div>
  <form class="toolbar" data-form="aFilter" data-page="utilizadores"><input class="input" name="s" placeholder="🔍 Nome, telemóvel ou email" value="${esc(q.get('s')||'')}"><select class="input" name="r"><option value="">Todos os perfis</option>${Object.entries(ROLE).map(([k,v])=>`<option value="${k}" ${r===k?'selected':''}>${v.label}</option>`).join('')}</select><button class="btn pri">Filtrar</button><a class="btn" href="#/admin/utilizadores">Limpar</a></form>
  <div class="card"><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Utilizador</th><th>Contacto</th><th>Perfis</th><th>Loja / código</th><th>Pedidos</th><th>Criada</th><th>Estado</th><th></th></tr></thead><tbody>
  ${list.map(u=>{ const sl = mySeller(u), af = myAff(u), n = DB.orders.filter(o=>o.userId===u.id || o.phone===u.phone).length; return `<tr><td><div class="row" style="gap:10px"><div class="avatar" style="background:${colorFor(u.name)}">${initials(u.name)}</div><b>${esc(u.name)}</b></div></td><td>${esc(u.phone)}<div class="small muted">${esc(u.email||'')}</div></td><td>${u.roles.map(x=>`<span class="tag ${x==='vendedor'?'amber':x==='afiliado'?'purple':''}">${ROLE[x].em} ${ROLE[x].label}</span>`).join(' ')}</td><td class="small">${sl?`🏪 ${esc(sl.name)} (${sl.status})`:''}${af?`<br>🤝 ${esc(af.code)} (${af.status})`:''}</td><td>${n}</td><td>${fdate(u.created)}</td><td>${u.status==='activo'?'<span class="tag">Activa</span>':'<span class="tag red">Suspensa</span>'}</td><td>${u.status==='activo'?`<button class="btn sm" data-act="aUserSt" data-id="${u.id}" data-s="suspenso">Suspender</button>`:`<button class="btn sm" data-act="aUserSt" data-id="${u.id}" data-s="activo">Reactivar</button>`}</td></tr>`; }).join('')}
  </tbody></table></div></div><p class="small muted">As palavras-passe são guardadas apenas como hash e não podem ser vistas. Lojas e afiliados aprovam-se nas páginas Vendedores e Afiliados.</p>`);
}
ACT.aUserSt = a => { const u = DB.users.find(x=>x.id===a.dataset.id), s = a.dataset.s;
  const go = () => { u.status = s; if(s==='suspenso' && DB.session.user===u.id) DB.session.user = null; save(); render(); toast(`Conta ${s==='activo'?'reactivada':'suspensa'}`); };
  s==='suspenso' ? confirmBox(`Suspender a conta de <b>${esc(u.name)}</b>? Deixa de conseguir entrar.`, go, 'Suspender') : go(); };

/* ---------- Painel de gestão: Afiliados ---------- */
function aAffiliates(q){
  const tab = q.get('tab') || 'afiliados', S = DB.affSettings;
  const all = DB.orders.filter(o=>o.aff), stats = DB.affiliates.map(a=>({a, st:affStats(a)}));
  const tot = k => stats.reduce((s,x)=>s+x.st[k],0);
  const reqs = DB.affPayouts.filter(p=>p.status==='pedido');
  const head = `<div class="kpis" style="margin-bottom:16px">${kpi('Afiliados activos', num(DB.affiliates.filter(a=>a.status==='activo').length), `${DB.affiliates.filter(a=>a.status==='pendente').length} por aprovar`, '🤝', '#ede9fe')}${kpi('Cliques', num(DB.affiliates.reduce((s,a)=>s+(a.clicks||0),0)), '', '👆', '#dbeafe')}${kpi('Vendas por afiliados', fmt0(tot('sales')), `${all.length} pedidos`, '🛒', '#d1fae5')}${kpi('Comissões a pagar', fmt0(tot('appr')), `${fmt0(tot('pend'))} pendentes`, '💵', '#fef3c7')}</div>
  <div class="tabs">${[['afiliados','Afiliados'],['comissoes','Comissões'],['pagamentos',`Pagamentos${reqs.length?' ('+reqs.length+')':''}`],['regras','Regras e taxas']].map(([k,l])=>`<button class="${tab===k?'on':''}" onclick="location.hash='/admin/afiliados?tab=${k}'">${l}</button>`).join('')}</div>`;
  let inner = '';
  if(tab==='afiliados') inner = `<div class="card"><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Afiliado</th><th>Código</th><th>Canal</th><th>Cliques</th><th>Pedidos</th><th>Conversão</th><th>Vendas</th><th>A pagar</th><th>Taxa</th><th>Estado</th><th></th></tr></thead><tbody>
    ${stats.map(({a,st})=>`<tr><td><b>${esc(a.name)}</b><div class="small muted">${esc(a.phone||'')}</div></td><td><code>${esc(a.code)}</code></td><td>${esc(a.channel||'')}</td><td>${num(a.clicks)}</td><td>${st.n}</td><td>${st.conv.toFixed(1)}%</td><td>${fmt0(st.sales)}</td><td><b>${fmt0(st.appr)}</b></td><td>${a.rate!=null?a.rate+'%':'por categoria'}</td>
    <td>${a.status==='activo'?'<span class="tag">Activo</span>':a.status==='pendente'?'<span class="tag amber">Por aprovar</span>':'<span class="tag red">Suspenso</span>'}</td>
    <td>${a.status!=='activo'?`<button class="btn sm pri" data-act="aAffSt" data-id="${a.id}" data-s="activo">${a.status==='pendente'?'Aprovar':'Reactivar'}</button>`:`<button class="btn sm" data-act="aAffSt" data-id="${a.id}" data-s="suspenso">Suspender</button>`} <button class="btn sm" data-act="aAffRate" data-id="${a.id}">✏️ Taxa</button> ${st.appr>0?`<button class="btn sm" data-act="aAffPay" data-id="${a.id}">💸 Pagar</button>`:''}</td></tr>`).join('')}
    </tbody></table></div></div>`;
  if(tab==='comissoes') inner = `<div class="card"><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Pedido</th><th>Data</th><th>Afiliado</th><th>Cliente</th><th>Subtotal</th><th>Comissão</th><th>Estado do pedido</th><th>Comissão</th></tr></thead><tbody>
    ${all.slice(0,150).map(o=>`<tr data-act="aOrder" data-id="${o.id}" style="cursor:pointer"><td><b>${o.id}</b></td><td>${fdt(o.date)}</td><td><code>${esc(o.aff)}</code></td><td>${esc(o.cname)}</td><td>${fmt0(o.subtotal)}</td><td><b>${fmt(o.affCom||0)}</b></td><td>${statusTag(o.status)}</td><td>${affTag(affStatus(o))}</td></tr>`).join('')}
    </tbody></table></div></div>`;
  if(tab==='pagamentos') inner = `<div class="card"><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Ref.</th><th>Data</th><th>Afiliado</th><th>Valor</th><th>Para</th><th>Estado</th><th></th></tr></thead><tbody>
    ${DB.affPayouts.slice().sort((x,y)=>(x.status==='pedido'?0:1)-(y.status==='pedido'?0:1)||y.date-x.date).map(p=>{ const a = DB.affiliates.find(x=>x.id===p.aff)||{}; return `<tr><td>${p.id}</td><td>${fdt(p.date)}</td><td>${esc(a.name||p.aff)} <code>${esc(a.code||'')}</code></td><td><b>${fmt0(p.amount)}</b></td><td>${esc(p.method)}</td><td>${p.status==='pago'?'<span class="tag">Pago</span>':'<span class="tag amber">Pedido</span>'}</td><td>${p.status==='pedido'?`<button class="btn sm pri" data-act="aAffPay" data-id="${p.aff}" data-req="${p.id}">Marcar pago</button>`:''}</td></tr>`; }).join('') || '<tr><td colspan="7" class="muted" style="text-align:center;padding:24px">Sem pagamentos.</td></tr>'}
    </tbody></table></div></div>`;
  if(tab==='regras') inner = `<form class="card p" data-form="aAffRules" style="max-width:760px"><h3>Taxas de comissão por categoria (%)</h3><div class="grid g3" style="gap:0 12px">${allCats().map(c=>`<div class="field"><label>${c.em} ${c.name}</label><input class="input" type="number" min="0" max="50" step="0.5" name="r_${c.id}" value="${S.rates[c.id] ?? 4}"></div>`).join('')}</div>
    <div class="grid g3" style="gap:0 12px"><div class="field"><label>Validade do clique (dias)</label><input class="input" type="number" min="1" max="90" name="cookieDays" value="${S.cookieDays}"></div><div class="field"><label>Pagamento mínimo (MT)</label><input class="input" type="number" min="0" name="minPayout" value="${S.minPayout}"></div><div class="field"><label>Novos afiliados</label><select class="input" name="autoApprove"><option value="1" ${S.autoApprove?'selected':''}>Aprovados automaticamente</option><option value="0" ${S.autoApprove?'':'selected'}>Aprovação manual</option></select></div></div>
    <button class="btn pri">Guardar regras</button><p class="small muted">As novas taxas aplicam-se aos pedidos feitos a partir de agora; as comissões já registadas não mudam.</p></form>`;
  return adminShell('afiliados','Programa de afiliados', head + inner, `<button class="btn sm" data-act="exportAff">⬇ CSV</button>`);
}
ACT.aAffSt = a => { const af = DB.affiliates.find(x=>x.id===a.dataset.id), s = a.dataset.s;
  const go = () => { af.status = s; save(); render(); toast(`${esc(af.name)}: ${s}`); };
  s==='suspenso' ? confirmBox(`Suspender o afiliado <b>${esc(af.name)}</b>? Os links deixam de gerar comissão.`, go, 'Suspender') : go(); };
ACT.aAffRate = a => { const af = DB.affiliates.find(x=>x.id===a.dataset.id);
  openModal('Taxa do afiliado', `<form data-form="aAffRateSave" data-id="${af.id}" id="arf"><p class="small muted">Deixe vazio para usar as taxas por categoria.</p><div class="field"><label>Taxa especial (%)</label><input class="input" type="number" min="0" max="50" step="0.5" name="rate" value="${af.rate ?? ''}"></div></form>`, `<button class="btn" data-act="closeModal">Cancelar</button><button class="btn pri" form="arf">Guardar</button>`); };
ACT.aAffRateSave = (f, d) => { const af = DB.affiliates.find(x=>x.id===f.dataset.id); af.rate = d.rate === '' ? null : +d.rate; save(); closeModal(); render(); toast('Taxa guardada'); };
ACT.aAffPay = a => { const af = DB.affiliates.find(x=>x.id===a.dataset.id), st = affStats(af);
  const orders = st.orders.filter(o=>affStatus(o)==='aprovada'); const amount = orders.reduce((s,o)=>s+(o.affCom||0),0);
  if(!amount){ toast('Não há comissões aprovadas por pagar','err'); return; }
  confirmBox(`Registar o pagamento de <b>${fmt(amount)}</b> a <b>${esc(af.name)}</b> (${esc(af.payTo||af.phone)})? Inclui ${orders.length} comissões aprovadas.`, () => {
    let p = a.dataset.req ? DB.affPayouts.find(x=>x.id===a.dataset.req) : null;
    if(!p){ p = {id:'PA'+Date.now().toString(36).toUpperCase(), aff:af.id, date:Date.now(), method:'M-Pesa '+(af.payTo||af.phone)}; DB.affPayouts.unshift(p); }
    DB.affPayouts.filter(x=>x.aff===af.id && x.status==='pedido' && x!==p).forEach(x=>x.status='pago');
    Object.assign(p, {amount:Math.round(amount*100)/100, status:'pago', paidAt:Date.now()});
    orders.forEach(o=>o.affPaid = p.id); save(); render(); toast('Pagamento registado'); }, 'Registar', false); };
ACT.aAffRules = (f, d) => { const S = DB.affSettings; allCats().forEach(c=>{ S.rates[c.id] = +d['r_'+c.id]; }); S.cookieDays = +d.cookieDays; S.minPayout = +d.minPayout; S.autoApprove = d.autoApprove==='1'; save(); render(); toast('Regras do programa guardadas'); };
ACT.exportAff = () => download('afiliados-klmarket.csv', toCSV([['ID','Nome','Código','Canal','Telemóvel','Estado','Cliques','Pedidos','Vendas','Pendente','Aprovado','Pago']].concat(DB.affiliates.map(a=>{ const s = affStats(a); return [a.id,a.name,a.code,a.channel,a.phone,a.status,a.clicks,s.n,s.sales.toFixed(2),s.pend.toFixed(2),s.appr.toFixed(2),s.paid.toFixed(2)]; }))));

/* ---------- arranque ---------- */
migrateAccounts();
captureRef();
window.addEventListener('hashchange', captureRef);
