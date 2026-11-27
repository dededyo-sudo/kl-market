/* Xava — assistente virtual do KL Market
   "Ku xava" significa "comprar" em xichangana. A Xava responde a perguntas sobre produtos,
   preços, entregas, pagamentos, cupões e pedidos usando os dados da própria loja. */
const XAVA_DEFAULTS = {
  enabled: true,
  name: 'Xava',
  greeting: 'Olá! 👋 Sou a Xava, a assistente do KL Market. Posso ajudar a encontrar produtos, ver o custo de entrega, rastrear o seu pedido ou explicar como pagar com M-Pesa.',
  faq: [
    {id:'f1', q:'horário', keys:'horario,hora,aberto,funciona,atendimento', a:'A loja online funciona 24 horas por dia. O apoio humano por WhatsApp responde de segunda a sábado, das 8h às 20h.'},
    {id:'f2', q:'factura com NUIT', keys:'nuit,factura,fatura,recibo,empresa', a:'Todas as compras têm factura-recibo com IVA (16%). Se precisar do seu NUIT na factura, escreva-o nas notas do pedido no checkout.'},
    {id:'f3', q:'levantar na loja', keys:'levantar,recolha,ponto,buscar', a:'Pode escolher “Ponto de recolha” no checkout: paga apenas 50% da tarifa de entrega e levanta o pedido no ponto mais próximo da sua cidade.'}
  ],
  logs: []
};
const XS = { open:false, msgs:[], greeted:false };

function xavaCfg(){ if(!DB.xava){ DB.xava = JSON.parse(JSON.stringify(XAVA_DEFAULTS)); save(); } return DB.xava; }
const norm = s => String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9\s]/g,' ').replace(/\s+/g,' ').trim();
const has = (t, words) => words.some(w => new RegExp('(^|\\s)'+w+'(\\s|$)').test(t) || (w.length>5 && t.includes(w)));

const STOP = new Set('o a os as um uma uns umas de do da dos das no na nos nas em para por com sem e ou que qual quais quero queria tem tens ha voces vcs voce preciso procuro procurar busco comprar compra ver mostrar mostra me mim eu algum alguma alguns barato barata baratos mais menos ate preco precos quanto custa custam mt meticais sobre favor por favor ola bom boa dia tarde noite'.split(' '));

/* ---------- interpretação ---------- */
function findProvince(t){
  const alias = {matola:'MPP', boane:'MPP', marracuene:'MPP', beira:'SOF', dondo:'SOF', chimoio:'MAN', xai:'GAZ', chokwe:'GAZ', maxixe:'INH', vilankulo:'INH', inhambane:'INH', tete:'TET', moatize:'TET', quelimane:'ZAM', mocuba:'ZAM', nampula:'NAM', nacala:'NAM', pemba:'CAB', montepuez:'CAB', lichinga:'NIA', cuamba:'NIA', gaza:'GAZ', sofala:'SOF', manica:'MAN', zambezia:'ZAM', niassa:'NIA', cabo:'CAB'};
  if(/maputo (provincia|prov)/.test(t)) return 'MPP';
  if(/maputo/.test(t)) return 'MPC';
  for(const [k,v] of Object.entries(alias)) if(new RegExp('(^|\\s)'+k).test(t)) return v;
  for(const p of PROVINCES) for(const c of p.cities) if(t.includes(norm(c))) return p.id;
  return null;
}
function searchProducts(text){
  const t = norm(text);
  let max = 0; const m = t.match(/(ate|menos de|abaixo de|max|maximo)\s*(\d[\d ]*)/); if(m) max = +m[2].replace(/\s/g,'');
  const toks = t.split(' ').filter(w => w.length>2 && !STOP.has(w) && !/^\d+$/.test(w));
  const cats = allCats().filter(c => toks.some(w => norm(c.name).includes(w)));
  let list = DB.products.filter(p=>p.status==='activo').map(p => {
    const hay = norm(p.name+' '+cat(p.cat).name+' '+(seller(p.seller)||{}).name);
    let sc = 0; toks.forEach(w => { if(hay.includes(w)) sc += 2; else if(w.length>4 && hay.includes(w.slice(0,-1))) sc += 1; });
    if(cats.some(c=>c.id===p.cat)) sc += 1;
    return {p, sc};
  }).filter(x => x.sc>0);
  if(/barat|economic|promo|desconto|oferta/.test(t)) list.forEach(x => x.sc += pct(x.p)/20);
  if(max) list = list.filter(x => x.p.price <= max);
  list.sort((a,b) => b.sc-a.sc || b.p.sold-a.p.sold);
  if(list.length){ const top = list[0].sc; list = list.filter(x => x.sc >= top*0.6); }
  return {items:list.slice(0,4).map(x=>x.p), total:list.length, max, toks};
}

function xavaAnswer(raw){
  const cfg = xavaCfg(), t = norm(raw);
  const reply = (intent, html, extra={}) => ({intent, html, ...extra});
  const wa = `https://wa.me/${DB.settings.whatsapp}?text=${encodeURIComponent('Olá KL Market, a Xava encaminhou-me. Pergunta: '+raw)}`;

  // 1) pedido / rastreio
  const ord = raw.toUpperCase().match(/KL\s?-?(\d{6})/);
  if(ord){
    const o = DB.orders.find(x=>x.id==='KL'+ord[1]);
    if(!o) return reply('rastreio', `Não encontrei o pedido <b>KL${ord[1]}</b>. Confirme o número no SMS ou no email da compra.`, {chips:['Os meus pedidos','Falar com uma pessoa']});
    const nxt = {pendente:'Estamos a aguardar a confirmação do pagamento.', pago:'O pagamento foi confirmado e o vendedor vai preparar a encomenda.', preparacao:'O vendedor está a embalar a sua encomenda.', enviado:`Está a caminho! Prazo estimado para ${prov(o.province).name}: ${zone(o.province).eta}.`, entregue:'Foi entregue. Esperamos que goste! ⭐', cancelado:'Este pedido foi cancelado.', devolvido:'Este pedido foi devolvido e o reembolso é processado em até 5 dias úteis.'}[o.status];
    return reply('rastreio', `📦 Pedido <b>${o.id}</b> — ${statusTag(o.status)}<br>${nxt}<br><span class="small muted">${o.items.length} artigo(s) · ${fmt(o.total)} · ${payM(o.payment).name}${o.paid?'':' (por pagar)'}</span>`, {link:['Ver detalhes do pedido','#/pedido/'+o.id]});
  }
  if(has(t,['rastrear','rastreio','encomenda','pedido','pedidos','onde esta','chegou','estado'])) {
    const mine = DB.myOrders.map(id=>DB.orders.find(o=>o.id===id)).filter(Boolean);
    if(mine.length) return reply('rastreio', `O seu último pedido é o <b>${mine[0].id}</b>: ${statusTag(mine[0].status)}. Para outro pedido, escreva o número (ex.: KL240123).`, {link:['Ver os meus pedidos','#/pedidos']});
    return reply('rastreio', 'Claro! Escreva o número do pedido (começa por <b>KL</b>, ex.: KL240123) e digo-lhe onde ele está.');
  }

  // 2) FAQ personalizada (editável no painel)
  for(const f of cfg.faq){ const keys = f.keys.split(',').map(k=>norm(k)).filter(Boolean); if(keys.length && has(t, keys)) return reply('faq:'+f.q, esc(f.a)); }

  // 3) saudações e cortesia
  if(/^(ola|oi|bom dia|boa tarde|boa noite|hello|hi|hey|saudacoes|e ai)\b/.test(t) && t.split(' ').length<=4)
    return reply('saudacao', `Olá! 😊 Em que posso ajudar hoje?`, {chips:['Ofertas de hoje','Custo de entrega','Como pagar','Rastrear pedido']});
  if(has(t,['obrigado','obrigada','obg','valeu','agradeco'])) return reply('agradecimento', 'De nada! Se precisar de mais alguma coisa, estou aqui. 💚');
  if(has(t,['adeus','tchau','xau','ate logo'])) return reply('despedida', 'Até já! Boas compras no KL Market. 🛍️');
  if(has(t,['quem es','quem e voce','teu nome','seu nome','xava','robot','robo','bot'])) return reply('sobre', `Sou a <b>${esc(cfg.name)}</b> — o meu nome vem de “ku xava”, que quer dizer <i>comprar</i> em xichangana. Sou a assistente virtual do KL Market e respondo 24 horas por dia.`);

  // 4) humano
  if(has(t,['humano','pessoa','atendente','operador','reclamar','reclamacao','problema','whatsapp','ligar','telefone','contacto','contato','apoio']))
    return reply('humano', `Vou passá-lo a um colega da equipa de apoio. 👩🏾‍💼<br><a class="btn sm" style="background:#25d366;color:#fff;border-color:#25d366;margin-top:8px" href="${wa}" target="_blank" rel="noopener">💬 Continuar no WhatsApp</a><div class="small muted" style="margin-top:6px">Email: ${esc(DB.settings.email)}</div>`);

  // 5) entrega
  const isDel = has(t,['entrega','entregar','entregam','envio','enviam','frete','portes','transporte','prazo','demora','chega','domicilio','provincia']);
  const isPay = has(t,['pagar','pagamento','pagamentos','mpesa','m pesa','emola','e mola','mkesh','cartao','visa','numerario','dinheiro','pos','paga']);
  const shortPlace = findProvince(t) && t.split(' ').length <= 3;
  if(shortPlace || (isDel && !(isPay && !findProvince(t)))){
    const pid = findProvince(t) || (t.includes('aqui')?DB.province:null);
    if(pid){ const z = zone(pid); return reply('entrega', `🚚 Entrega em <b>${prov(pid).name}</b>: <b>${fmt0(z.fee)}</b>, prazo <b>${z.eta}</b>.<br>Ponto de recolha: ${fmt0(Math.round(z.fee/2))} (${z.pickup} ponto(s)).<br>Entrega <b>grátis</b> em compras a partir de ${fmt0(DB.settings.freeShipFrom)}.`, {chips:['Como pagar','Ofertas de hoje']}); }
    return reply('entrega', `Entregamos nas 11 províncias. Algumas tarifas:<br>${DB.zones.filter(z=>z.active).slice(0,6).map(z=>`• ${z.name}: ${fmt0(z.fee)} (${z.eta})`).join('<br>')}<br>…e entrega grátis acima de ${fmt0(DB.settings.freeShipFrom)}. Diga-me a sua cidade para o valor exacto.`, {chips:['Maputo','Beira','Nampula','Chimoio']});
  }

  // 6) pagamento
  if(isPay){
    let h = `💳 Pode pagar com:<br>• <b>M-Pesa</b> (números 84/85)<br>• <b>e-Mola</b> (86/87)<br>• <b>mKesh</b> (82/83)<br>• Cartão Visa/Mastercard${DB.settings.codEnabled?'<br>• <b>Pagamento na entrega</b> (numerário ou POS)':''}`;
    if(has(t,['mpesa','m pesa','emola','e mola','mkesh'])) h += '<br><br>Como funciona: no checkout escolhe a carteira, indica o número e recebe no telemóvel um pedido de pagamento. Confirma com o seu PIN e pronto — o pedido fica pago na hora. Nunca lhe pediremos o PIN por mensagem.';
    if(/na entrega|ao receber|cash|numerario|dinheiro/.test(t)) h += '<br><br>💵 Pagamento na entrega: paga ao estafeta quando recebe a encomenda, em numerário ou cartão no POS. O estafeta liga antes de chegar.';
    return reply('pagamento', h, {chips:['Custo de entrega','Ver carrinho']});
  }

  // 7) cupões e promoções
  if(has(t,['cupao','cupoes','cupom','codigo','desconto','descontos','promocao','promocoes','oferta','ofertas','black friday','saldos'])){
    const cs = DB.coupons.filter(c=>c.active);
    const flash = DB.products.filter(p=>p.flash && p.status==='activo' && p.stock>0).slice(0,3);
    return reply('promocoes', `🎟️ Cupões activos:<br>${cs.map(c=>`• <b>${esc(c.code)}</b> — ${esc(c.desc)} (mín. ${fmt0(c.min)})`).join('<br>') || 'Neste momento não há cupões.'}${flash.length?'<br><br>⚡ Ofertas relâmpago a decorrer:':''}`, {products:flash, link:['Ver todas as ofertas','#/produtos?promo=1']});
  }

  // 8) devoluções / garantia
  if(has(t,['devolver','devolucao','devolucoes','troca','trocar','garantia','reembolso','avariado','defeito','estragado']))
    return reply('devolucao', `🛡️ Tem <b>${DB.settings.returnsDays} dias</b> após a entrega para devolver ou trocar. O artigo deve estar em bom estado e na embalagem. Produtos com defeito são trocados sem custos. O reembolso é feito na mesma carteira ou conta usada no pagamento.`, {chips:['Falar com uma pessoa']});

  // 9) vender
  if(has(t,['vender','vendedor','vendedora','minha loja','abrir loja','revender','parceiro','comissao','fornecedor']))
    return reply('vender', '🏪 Pode abrir a sua loja no KL Market sem mensalidade: paga apenas uma comissão por venda (7% a 12%). Nós tratamos do pagamento e da entrega.', {link:['Registar a minha loja','#/vender']});

  // 10) carrinho
  if(has(t,['carrinho','checkout','finalizar','cesto'])){
    const items = cartItems();
    if(!items.length) return reply('carrinho', 'O seu carrinho está vazio. Quer que procure algum produto?', {chips:['Telemóveis','Ofertas de hoje']});
    const tot = items.reduce((a,b)=>a+b.p.price*b.qty,0);
    return reply('carrinho', `🛒 Tem ${cartCount()} artigo(s) no carrinho, total ${fmt(tot)} (sem entrega).`, {link:['Finalizar compra','#/checkout']});
  }

  // 11) categorias
  if(has(t,['categoria','categorias','o que vendem','que produtos','catalogo']))
    return reply('categorias', 'Estas são as nossas categorias:', {chips: allCats().map(c=>c.name)});

  // 12) produtos
  const r = searchProducts(raw);
  if(r.items.length) return reply('produto', `Encontrei ${r.total} produto(s)${r.max?' até '+fmt0(r.max):''}. Os melhores resultados:`, {products:r.items, link: r.total>4 ? ['Ver todos os resultados', '#/produtos?q='+encodeURIComponent(r.toks.join(' '))] : null});

  // 13) não percebi
  return reply('desconhecido', `Desculpe, ainda não sei responder a isso. 🙏 Posso ajudar com produtos, entregas, pagamentos ou pedidos — ou passo-o a uma pessoa.`, {chips:['Ofertas de hoje','Custo de entrega','Como pagar','Falar com uma pessoa'], unanswered:true});
}

/* ---------- interface ---------- */
function xavaMount(){
  if($('#xava')) return;
  const cfg = xavaCfg();
  const w = document.createElement('div'); w.id = 'xava'; w.className = 'no-print';
  w.innerHTML = `
    <div class="xava-teaser" id="xavaTeaser" data-act="xavaToggle"><b>${esc(cfg.name)}</b> Olá! Precisa de ajuda? 👋<span data-act="xavaHideTeaser" class="x">✕</span></div>
    <button class="xava-fab" data-act="xavaToggle" aria-label="Abrir conversa com a ${esc(cfg.name)}"><img src="img/xava-avatar.svg" alt=""><span class="xava-dot"></span></button>
    <section class="xava-panel" id="xavaPanel" role="dialog" aria-label="Conversa com a ${esc(cfg.name)}">
      <header><img src="img/xava-avatar.svg" alt=""><div class="grow"><b>${esc(cfg.name)}</b><div class="small"><span class="online"></span> Assistente KL Market · responde na hora</div></div>
        <button class="icon-btn" data-act="xavaReset" title="Nova conversa">↺</button><button class="icon-btn" data-act="xavaToggle" title="Fechar">✕</button></header>
      <div class="xava-body" id="xavaBody"></div>
      <form class="xava-input" data-form="xavaSend"><input name="m" id="xavaIn" autocomplete="off" placeholder="Escreva a sua pergunta…" maxlength="300"><button aria-label="Enviar">➤</button></form>
      <div class="xava-foot">A ${esc(cfg.name)} é uma assistente automática · <a href="https://wa.me/${DB.settings.whatsapp}" target="_blank" rel="noopener">falar com uma pessoa</a></div>
    </section>`;
  document.body.appendChild(w);
  if(sessionStorage.getItem('xavaTeaser')==='no') $('#xavaTeaser').remove();
  xavaVisibility();
}
function xavaVisibility(){
  const w = $('#xava'); if(!w) return;
  w.style.display = (!xavaCfg().enabled || location.hash.startsWith('#/admin')) ? 'none' : '';
}
function bubble(m){
  if(m.from==='user') return `<div class="xm user"><div class="xb">${esc(m.text)}</div></div>`;
  const prods = (m.products||[]).map(id=>prod(id)).filter(Boolean);
  return `<div class="xm bot"><img src="img/xava-avatar.svg" alt=""><div class="xb">${m.html}
    ${prods.length?`<div class="xprods">${prods.map(p=>`<div class="xprod"><div class="xpt" style="background:${cat(p.cat).color}">${p.img?`<img src="${esc(p.img)}" alt="">`:p.em}</div><div class="grow"><div class="xpn">${esc(p.name)}</div><b>${fmt0(p.price)}</b>${p.oldPrice>p.price?` <span class="price-old">${fmt0(p.oldPrice)}</span>`:''}</div><div class="xpa"><a class="btn sm" href="#/produto/${p.id}">Ver</a><button class="btn sm pri" data-act="addOne" data-id="${p.id}" ${p.stock?'':'disabled'}>+🛒</button></div></div>`).join('')}</div>`:''}
    ${m.link?`<a class="btn sm pri" style="margin-top:8px" href="${m.link[1]}">${esc(m.link[0])} →</a>`:''}
  </div></div>${m.chips?`<div class="xchips">${m.chips.map(c=>`<button data-act="xavaChip" data-q="${esc(c)}">${esc(c)}</button>`).join('')}</div>`:''}`;
}
function xavaRender(typing=false){
  const b = $('#xavaBody'); if(!b) return;
  b.innerHTML = XS.msgs.map(bubble).join('') + (typing?'<div class="xm bot"><img src="img/xava-avatar.svg" alt=""><div class="xb typing"><i></i><i></i><i></i></div></div>':'');
  b.scrollTop = b.scrollHeight;
}
function xavaGreet(){
  if(XS.greeted) return; XS.greeted = true;
  XS.msgs.push({from:'bot', html:esc(xavaCfg().greeting), chips:['Ofertas de hoje','Custo de entrega','Como pagar','Rastrear pedido','Vender no KL Market']});
}
function xavaAsk(q){
  q = q.trim(); if(!q) return;
  const chipMap = {'ofertas de hoje':'ofertas','custo de entrega':'entrega','como pagar':'pagamento','rastrear pedido':'rastrear pedido','falar com uma pessoa':'falar com pessoa','os meus pedidos':'meus pedidos','ver carrinho':'carrinho','vender no kl market':'vender'};
  XS.msgs.push({from:'user', text:q}); xavaRender(true);
  const query = chipMap[norm(q)] || (/(^|\s)(maputo|beira|nampula|chimoio)$/.test(norm(q)) && XS.msgs.length>2 ? 'entrega '+q : q);
  const r = xavaAnswer(query);
  const cfg = xavaCfg();
  cfg.logs.unshift({t:Date.now(), q:q.slice(0,200), intent:r.intent, ok:!r.unanswered});
  if(cfg.logs.length>500) cfg.logs.length = 500;
  save();
  setTimeout(()=>{ XS.msgs.push({from:'bot', html:r.html, chips:r.chips, link:r.link, products:(r.products||[]).map(p=>p.id)}); xavaRender(); }, 450 + Math.min(900, r.html.length*2));
}
ACT.xavaToggle = () => {
  XS.open = !XS.open; $('#xavaPanel').classList.toggle('open', XS.open);
  const t = $('#xavaTeaser'); if(t){ t.remove(); sessionStorage.setItem('xavaTeaser','no'); }
  if(XS.open){ xavaGreet(); xavaRender(); setTimeout(()=>$('#xavaIn')?.focus(), 100); }
};
ACT.xavaHideTeaser = () => { $('#xavaTeaser')?.remove(); sessionStorage.setItem('xavaTeaser','no'); };
ACT.xavaSend = (f, d) => { f.reset(); xavaAsk(d.m||''); };
ACT.xavaChip = a => xavaAsk(a.dataset.q);
ACT.xavaReset = () => { XS.msgs = []; XS.greeted = false; xavaGreet(); xavaRender(); };
ACT.askXava = a => { if(!XS.open) ACT.xavaToggle(); xavaAsk(a.dataset.q); };

window.addEventListener('hashchange', () => { xavaVisibility(); if(XS.open && innerWidth<600){ XS.open=false; $('#xavaPanel')?.classList.remove('open'); } });
document.addEventListener('DOMContentLoaded', () => { xavaMount(); setTimeout(()=>{ const t=$('#xavaTeaser'); if(t) t.classList.add('show'); }, 2500); });

/* ---------- página do painel: Chatbot Xava ---------- */
function aXava(q){
  const cfg = xavaCfg(), logs = cfg.logs, tab = q.get('tab') || 'resumo';
  const byIntent = {}; logs.forEach(l => { const k = l.intent.startsWith('faq:') ? 'FAQ' : l.intent; byIntent[k] = (byIntent[k]||0)+1; });
  const ok = logs.filter(l=>l.ok).length, last7 = logs.filter(l=>l.t > Date.now()-7*864e5).length;
  const unans = logs.filter(l=>!l.ok);
  const labels = {produto:'Pesquisa de produtos', entrega:'Entregas', pagamento:'Pagamentos', rastreio:'Rastreio de pedidos', promocoes:'Cupões e ofertas', devolucao:'Devoluções', vender:'Vender no KL', carrinho:'Carrinho', humano:'Pedido de pessoa', saudacao:'Saudações', desconhecido:'Sem resposta', FAQ:'Perguntas frequentes', categorias:'Categorias', sobre:'Sobre a Xava', agradecimento:'Agradecimentos', despedida:'Despedidas'};
  const top = Object.entries(byIntent).sort((a,b)=>b[1]-a[1]);
  const maxI = top[0] ? top[0][1] : 1;
  return adminShell('xava', `<span class="row" style="gap:8px"><img src="img/xava-avatar.svg" alt="" style="width:30px;height:30px">Chatbot ${esc(cfg.name)}</span>`, `
  <div class="tabs">${[['resumo','Resumo'],['faq','Respostas personalizadas'],['conversas','Perguntas recebidas'],['config','Configuração']].map(([id,l])=>`<button class="${tab===id?'on':''}" onclick="location.hash='/admin/xava?tab=${id}'">${l}</button>`).join('')}</div>
  ${tab==='resumo' ? `
  <div class="kpis">
    ${kpi('Perguntas recebidas', num(logs.length), `<span class="small muted">${last7} nos últimos 7 dias</span>`, '💬', '#d1fae5')}
    ${kpi('Taxa de resposta', (logs.length?ok/logs.length*100:0).toFixed(0)+'%', '<span class="small muted">respondidas sem ajuda humana</span>', '✅', '#dbeafe')}
    ${kpi('Sem resposta', num(unans.length), '<a class="small" style="color:var(--pri)" href="#/admin/xava?tab=conversas">ver perguntas →</a>', '❓', '#fef3c7')}
    ${kpi('Estado', cfg.enabled?'Activa':'Desligada', '<span class="small muted">na loja online</span>', cfg.enabled?'🟢':'⚪', '#ede9fe')}
  </div>
  <div class="grid g2" style="margin-top:16px">
    <div class="card p"><h3>Assuntos mais perguntados</h3>${top.length ? top.map(([k,v])=>`<div style="margin-bottom:10px"><div class="row between small"><b>${labels[k]||k}</b><span>${v}</span></div><div class="progress"><i style="width:${v/maxI*100}%;${k==='desconhecido'?'background:var(--acc)':''}"></i></div></div>`).join('') : '<p class="muted">Ainda sem conversas. Abra a loja e fale com a Xava para testar.</p>'}</div>
    <div class="card p"><h3>O que a ${esc(cfg.name)} sabe fazer</h3>
      ${[['🔎','Procurar produtos por nome, categoria ou preço (“telemóvel até 15000”) e adicionar ao carrinho'],['🚚','Dizer o custo e o prazo de entrega para cada província ou cidade'],['💳','Explicar o pagamento com M-Pesa, e-Mola, mKesh, cartão ou na entrega'],['📦','Rastrear pedidos pelo número (KL…)'],['🎟️','Mostrar cupões activos e ofertas relâmpago'],['🛡️','Explicar devoluções e garantia'],['🏪','Encaminhar novos vendedores para o registo'],['💬','Passar a conversa para uma pessoa no WhatsApp']].map(([i,tx])=>`<div class="list-item small"><span style="font-size:20px">${i}</span><span>${tx}</span></div>`).join('')}
      <a href="#/" class="btn sm pri" style="margin-top:10px" target="_blank">Testar na loja</a></div>
  </div>` : ''}
  ${tab==='faq' ? `
  <div class="card"><div class="row between" style="padding:16px 18px 0"><div><h3 style="margin:0">Respostas personalizadas</h3><p class="small muted">Quando a pergunta do cliente contém uma das palavras-chave, a ${esc(cfg.name)} responde com o texto definido. Estas respostas têm prioridade.</p></div><button class="btn sm pri" data-act="aXavaFaq" data-id="">+ Nova resposta</button></div>
  <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Tema</th><th>Palavras-chave</th><th>Resposta</th><th></th></tr></thead><tbody>
  ${cfg.faq.map(f=>`<tr><td><b>${esc(f.q)}</b></td><td class="small">${esc(f.keys)}</td><td class="small" style="white-space:normal;max-width:420px">${esc(f.a)}</td><td><button class="btn sm" data-act="aXavaFaq" data-id="${f.id}">✏️</button> <button class="btn sm ghost" data-act="aXavaDelFaq" data-id="${f.id}">🗑</button></td></tr>`).join('') || '<tr><td colspan="4" class="muted" style="text-align:center;padding:24px">Sem respostas personalizadas.</td></tr>'}
  </tbody></table></div></div>` : ''}
  ${tab==='conversas' ? `
  <div class="card"><div class="row between" style="padding:16px 18px 0"><h3 style="margin:0">Perguntas recebidas</h3><span class="small muted">As perguntas sem resposta ajudam a criar novas respostas personalizadas.</span></div>
  <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Data</th><th>Pergunta</th><th>Assunto</th><th>Resultado</th><th></th></tr></thead><tbody>
  ${logs.slice(0,150).map((l,i)=>`<tr><td>${fdt(l.t)}</td><td style="white-space:normal;max-width:380px">${esc(l.q)}</td><td>${labels[l.intent.startsWith('faq:')?'FAQ':l.intent]||esc(l.intent)}</td><td>${l.ok?'<span class="tag">Respondida</span>':'<span class="tag amber">Sem resposta</span>'}</td><td>${l.ok?'':`<button class="btn sm" data-act="aXavaFaq" data-id="" data-q="${esc(l.q)}">Criar resposta</button>`}</td></tr>`).join('') || '<tr><td colspan="5" class="muted" style="text-align:center;padding:24px">Ainda sem perguntas.</td></tr>'}
  </tbody></table></div></div>` : ''}
  ${tab==='config' ? `
  <form class="card p" data-form="aXavaCfg" style="max-width:720px"><h3>Configuração</h3>
    <div class="field"><label>Nome da assistente</label><input class="input" name="name" value="${esc(cfg.name)}" required></div>
    <div class="field"><label>Mensagem de boas-vindas</label><textarea class="input" name="greeting">${esc(cfg.greeting)}</textarea></div>
    <label class="row small" style="margin-bottom:12px"><input type="checkbox" name="enabled" ${cfg.enabled?'checked':''}> Mostrar a ${esc(cfg.name)} na loja online</label>
    <div class="row"><button class="btn pri">Guardar</button><button type="button" class="btn" data-act="aXavaClear">Limpar histórico de perguntas</button></div>
    <p class="small muted" style="margin-top:12px">Nesta versão a ${esc(cfg.name)} funciona com regras e com os dados da loja (produtos, tarifas, cupões, pedidos), sem custos de API. Pode ser ligada mais tarde a um modelo de IA e ao WhatsApp Business.</p>
  </form>` : ''}`);
}
ACT.aXavaFaq = a => {
  const cfg = xavaCfg(), f = cfg.faq.find(x=>x.id===a.dataset.id) || {q:'', keys:'', a:''};
  if(a.dataset.q) { f.keys = norm(a.dataset.q).split(' ').filter(w=>w.length>3 && !STOP.has(w)).slice(0,4).join(','); }
  openModal(f.id?'Editar resposta':'Nova resposta', `<form data-form="aXavaSaveFaq" data-id="${f.id||''}" id="xf">
    ${a.dataset.q?`<p class="small" style="background:var(--bg);padding:8px;border-radius:8px">Pergunta do cliente: “${esc(a.dataset.q)}”</p>`:''}
    <div class="field"><label>Tema</label><input class="input" name="q" value="${esc(f.q)}" required placeholder="Ex.: horário de funcionamento"></div>
    <div class="field"><label>Palavras-chave (separadas por vírgula)</label><input class="input" name="keys" value="${esc(f.keys)}" required placeholder="horario, aberto, hora"></div>
    <div class="field"><label>Resposta da Xava</label><textarea class="input" name="a" required>${esc(f.a)}</textarea></div></form>`,
    `<button class="btn" data-act="closeModal">Cancelar</button><button class="btn pri" form="xf">Guardar</button>`);
};
ACT.aXavaSaveFaq = (f, d) => {
  const cfg = xavaCfg(), id = f.dataset.id;
  const data = {q:d.q.trim(), keys:d.keys.split(',').map(s=>s.trim()).filter(Boolean).join(','), a:d.a.trim()};
  if(id) Object.assign(cfg.faq.find(x=>x.id===id), data); else cfg.faq.unshift({id:'f'+Date.now().toString(36), ...data});
  save(); closeModal(); location.hash = '/admin/xava?tab=faq'; render(); toast('Resposta guardada');
};
ACT.aXavaDelFaq = a => confirmBox('Eliminar esta resposta personalizada?', () => { const cfg = xavaCfg(); cfg.faq = cfg.faq.filter(x=>x.id!==a.dataset.id); save(); render(); toast('Resposta eliminada'); }, 'Eliminar');
ACT.aXavaCfg = (f, d) => { Object.assign(xavaCfg(), {name:d.name.trim()||'Xava', greeting:d.greeting.trim(), enabled:!!d.enabled}); save(); $('#xava')?.remove(); xavaMount(); XS.msgs=[]; XS.greeted=false; render(); toast('Configuração da Xava guardada'); };
ACT.aXavaClear = () => confirmBox('Limpar todo o histórico de perguntas recebidas pela Xava?', () => { xavaCfg().logs = []; save(); render(); toast('Histórico limpo'); }, 'Limpar');
