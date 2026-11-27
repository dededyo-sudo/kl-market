/* KL Market — dados de referência e geração de dados de demonstração */
const PROVINCES = [
  {id:'MPC', name:'Maputo Cidade',    fee:150, eta:'24h',      cities:['KaMpfumo','KaMaxakeni','KaMavota','KaMubukwana','Nlhamankulu','KaTembe']},
  {id:'MPP', name:'Maputo Província', fee:250, eta:'1–2 dias', cities:['Matola','Boane','Marracuene','Namaacha','Manhiça']},
  {id:'GAZ', name:'Gaza',             fee:400, eta:'2–3 dias', cities:['Xai-Xai','Chókwè','Chibuto','Bilene']},
  {id:'INH', name:'Inhambane',        fee:450, eta:'2–3 dias', cities:['Inhambane','Maxixe','Vilankulo','Massinga']},
  {id:'SOF', name:'Sofala',           fee:600, eta:'3–4 dias', cities:['Beira','Dondo','Nhamatanda','Búzi']},
  {id:'MAN', name:'Manica',           fee:650, eta:'3–4 dias', cities:['Chimoio','Manica','Gondola','Catandica']},
  {id:'TET', name:'Tete',             fee:750, eta:'4–5 dias', cities:['Tete','Moatize','Angónia','Songo']},
  {id:'ZAM', name:'Zambézia',         fee:750, eta:'4–5 dias', cities:['Quelimane','Mocuba','Gurué','Milange']},
  {id:'NAM', name:'Nampula',          fee:850, eta:'4–6 dias', cities:['Nampula','Nacala','Ilha de Moçambique','Angoche']},
  {id:'CAB', name:'Cabo Delgado',     fee:950, eta:'5–7 dias', cities:['Pemba','Montepuez','Chiúre']},
  {id:'NIA', name:'Niassa',           fee:950, eta:'5–7 dias', cities:['Lichinga','Cuamba','Marrupa']}
];

const PAYMENTS = [
  {id:'mpesa', name:'M-Pesa', sub:'Vodacom · 84/85', color:'#e60000', abbr:'M-P', prefixes:['84','85']},
  {id:'emola', name:'e-Mola', sub:'Movitel · 86/87', color:'#f97316', abbr:'e-M', prefixes:['86','87']},
  {id:'mkesh', name:'mKesh',  sub:'Tmcel · 82/83',   color:'#0ea5e9', abbr:'mK',  prefixes:['82','83']},
  {id:'card',  name:'Cartão Visa/Mastercard', sub:'BCI · BIM · Standard', color:'#1e3a8a', abbr:'💳'},
  {id:'cod',   name:'Pagamento na entrega', sub:'Numerário ou POS', color:'#059669', abbr:'💵'}
];

const ORDER_STATUS = [
  {id:'pendente',  label:'Pendente',       cls:'amber'},
  {id:'pago',      label:'Pago',           cls:'blue'},
  {id:'preparacao',label:'Em preparação',  cls:'purple'},
  {id:'enviado',   label:'Enviado',        cls:'blue'},
  {id:'entregue',  label:'Entregue',       cls:''},
  {id:'cancelado', label:'Cancelado',      cls:'red'},
  {id:'devolvido', label:'Devolvido',      cls:'gray'}
];
const FLOW = ['pendente','pago','preparacao','enviado','entregue'];

const CATEGORIES = [
  {id:'tel', name:'Telemóveis', em:'📱', color:'#dbeafe'},
  {id:'ele', name:'Electrónicos', em:'📺', color:'#e0e7ff'},
  {id:'inf', name:'Informática', em:'💻', color:'#ede9fe'},
  {id:'mod', name:'Moda', em:'👗', color:'#fce7f3'},
  {id:'cap', name:'Capulanas & Artesanato', em:'🧺', color:'#fef3c7'},
  {id:'cas', name:'Casa & Cozinha', em:'🍳', color:'#ffedd5'},
  {id:'bel', name:'Beleza & Saúde', em:'💄', color:'#fae8ff'},
  {id:'sup', name:'Supermercado', em:'🛒', color:'#dcfce7'},
  {id:'beb', name:'Bebés & Brinquedos', em:'🧸', color:'#fef9c3'},
  {id:'des', name:'Desporto', em:'⚽', color:'#ccfbf1'},
  {id:'aut', name:'Auto & Moto', em:'🚗', color:'#e2e8f0'},
  {id:'agr', name:'Agro & Jardim', em:'🌱', color:'#d9f99d'}
];

const SELLERS_SEED = [
  ['KL Oficial','MPC',true,8,'Loja oficial KL Market'],
  ['TechZone Moz','MPC',true,10,'Telemóveis e acessórios originais'],
  ['Capulana Chic Beira','SOF',true,12,'Moda e capulanas feitas em Moçambique'],
  ['Casa & Lar Matola','MPP',true,10,'Tudo para a sua casa'],
  ['Beleza Natural Nampula','NAM',false,12,'Cosméticos naturais'],
  ['AgroFresh Chimoio','MAN',true,7,'Insumos agrícolas e produtos frescos'],
  ['Kids World Xai-Xai','GAZ',false,11,'Brinquedos e artigos de bebé'],
  ['Desporto Total','INH',true,10,'Equipamento desportivo'],
  ['AutoPeças Tete','TET',false,9,'Peças e acessórios auto'],
  ['InfoMoz Solutions','MPC',true,9,'Portáteis, impressoras e redes']
];

// [nome, categoria, preço, emoji, vendedor(índice), preçoAntigo|0, stock]
const PRODUCTS_SEED = [
  ['Samsung Galaxy A16 128GB Dual SIM','tel',12990,'📱',1,14500,34],
  ['Tecno Spark 30 Pro 256GB','tel',10490,'📱',1,11990,51],
  ['iPhone 13 128GB (recondicionado A+)','tel',38900,'📱',1,42000,8],
  ['Xiaomi Redmi Note 14 8/256GB','tel',15990,'📱',1,0,22],
  ['Power Bank 20.000mAh carga rápida','tel',1290,'🔋',1,1690,140],
  ['Auriculares Bluetooth TWS Pro','tel',890,'🎧',1,1290,210],
  ['Smart TV Hisense 43" Full HD','ele',21500,'📺',0,24900,12],
  ['Coluna JBL Flip 6 Original','ele',8900,'🔊',0,9900,18],
  ['Painel Solar 200W + Inversor','ele',18900,'☀️',0,21000,15],
  ['Ventoinha de Pé 16" Silenciosa','ele',2490,'🌀',3,2990,60],
  ['Portátil HP 15 Core i5 8GB/512GB','inf',42900,'💻',9,46900,9],
  ['Router 4G LTE Wi-Fi (todas as redes)','inf',3490,'📶',9,0,40],
  ['Impressora Multifunções Epson EcoTank','inf',17900,'🖨️',9,19500,7],
  ['Disco SSD 1TB Externo USB-C','inf',4990,'💾',9,5800,25],
  ['Rato + Teclado sem fios','inf',1190,'⌨️',9,0,80],
  ['Vestido de Capulana Moderno','cap',1850,'👗',2,2300,45],
  ['Capulana Tradicional 2 metros (pack 3)','cap',990,'🧺',2,0,120],
  ['Cesto de Palha Artesanal Inhambane','cap',650,'🧺',2,0,60],
  ['Escultura Makonde em Pau-Preto','cap',4500,'🗿',2,0,6],
  ['Camisa Social Homem Slim','mod',1390,'👔',2,1690,70],
  ['Ténis Desportivos Unissexo','mod',2890,'👟',7,3490,55],
  ['Mala de Senhora em Pele','mod',2450,'👜',2,2990,30],
  ['Óculos de Sol Polarizados','mod',790,'🕶️',2,0,90],
  ['Panela de Pressão Inox 7L','cas',2290,'🍲',3,2690,38],
  ['Liquidificador 1.5L 600W','cas',1990,'🥤',3,2390,44],
  ['Frigorífico Combinado 260L','cas',32900,'🧊',0,35900,5],
  ['Fogão a Gás 4 Bocas com Forno','cas',14900,'🔥',3,16500,9],
  ['Conjunto de Lençóis Casal 100% Algodão','cas',1490,'🛏️',3,0,50],
  ['Rede Mosquiteira Impregnada Casal','cas',590,'🦟',3,0,160],
  ['Óleo de Coco Natural 500ml','bel',450,'🥥',4,0,85],
  ['Kit Cuidados Capilares Afro','bel',1250,'💆',4,1490,40],
  ['Perfume Masculino 100ml','bel',2990,'🧴',4,3590,26],
  ['Protector Solar FPS 50','bel',890,'🧴',4,0,48],
  ['Arroz Perfumado 25kg','sup',2150,'🍚',0,2400,70],
  ['Óleo Alimentar 5L','sup',780,'🫒',0,0,120],
  ['Cesta Básica Família (15 itens)','sup',3990,'🛒',0,4500,35],
  ['Fraldas Bebé Tamanho 4 (60 un.)','beb',990,'👶',6,1190,90],
  ['Carrinho de Bebé Dobrável','beb',6900,'🍼',6,7900,11],
  ['Carro Telecomandado 4x4','beb',1690,'🚙',6,1990,33],
  ['Bola de Futebol Oficial Tam. 5','des',890,'⚽',7,1090,75],
  ['Camisola Os Mambas 2026','des',1590,'👕',7,1890,64],
  ['Bicicleta Montanha Aro 26','des',11900,'🚲',7,13500,8],
  ['Bateria Auto 12V 70Ah','aut',6490,'🔋',8,7200,14],
  ['Capacete Moto Certificado','aut',1890,'🪖',8,0,27],
  ['Óleo Motor 5W-30 Sintético 4L','aut',2190,'🛢️',8,2490,40],
  ['Sementes Milho Híbrido 10kg','agr',1850,'🌽',5,0,55],
  ['Pulverizador Costal 16L','agr',1990,'💦',5,2290,24],
  ['Kit Rega Gota-a-Gota 500m²','agr',4900,'🌱',5,5600,13],
  ['Fertilizante NPK 12-24-12 50kg','agr',3450,'🌾',5,0,30]
];

const FIRST = ['Ana','João','Maria','Carlos','Fátima','Paulo','Celeste','Armando','Lurdes','Edson','Neide','Hélio','Graça','Sérgio','Inês','Albino','Rosa','Nelson','Judite','Abel','Telma','Dércio','Yolanda','Orlando','Sónia','Elias','Marta','Rui','Lúcia','Jorge','Benedita','Hermínio','Cátia','Amade','Zaida','Tomás'];
const LAST = ['Machava','Cossa','Mondlane','Sitoe','Langa','Muianga','Nhantumbo','Chissano','Tembe','Mabunda','Macuácua','Matsinhe','Cumbe','Bila','Massingue','Zandamela','Uamusse','Momade','Chaúque','Sumbane','Nhaca','Guambe'];

/* gerador pseudo-aleatório determinístico */
function rng(seed){ let s = seed>>>0; return ()=>{ s = (s*1664525+1013904223)>>>0; return s/4294967296; }; }

function buildSeed(){
  const R = rng(20261127);
  const pick = a => a[Math.floor(R()*a.length)];
  const wpick = (arr, w) => { let t = w.reduce((a,b)=>a+b,0), r = R()*t; for(let i=0;i<arr.length;i++){ if((r-=w[i])<0) return arr[i]; } return arr[0]; };
  const now = Date.now(), DAY = 864e5;

  const sellers = SELLERS_SEED.map((s,i)=>({
    id:'S'+(i+1), name:s[0], province:s[1], verified:s[2], commission:s[3], about:s[4],
    status: i===6 ? 'pendente' : 'activo', rating:(4+R()*0.9).toFixed(1)*1,
    phone:'+258 8'+(4+Math.floor(R()*4))+' '+Math.floor(100+R()*899)+' '+Math.floor(1000+R()*8999),
    joined: now - Math.floor(R()*700+60)*DAY
  }));

  const products = PRODUCTS_SEED.map((p,i)=>({
    id:'P'+(1001+i), name:p[0], cat:p[1], price:p[2], em:p[3], seller:sellers[p[4]].id,
    oldPrice:p[5]||0, stock:p[6], sold:Math.floor(R()*900+10), rating:+(3.9+R()*1.1).toFixed(1),
    reviews:Math.floor(R()*240+3), freeShip: p[2] >= 5000, flash: p[5] > 0 && R() < .35, img:'',
    status:'activo', sku:'KL-'+p[1].toUpperCase()+'-'+(1001+i),
    desc:'Produto de qualidade, vendido por '+sellers[p[4]].name+'. Garantia do vendedor e devolução em 7 dias. Entrega para todas as 11 províncias de Moçambique.'
  }));

  const provW = [32,20,7,6,10,5,4,5,7,2,2];
  const customers = [];
  for(let i=0;i<140;i++){
    const prov = wpick(PROVINCES, provW);
    const pre = wpick(['84','85','86','87','82','83'],[30,15,22,15,10,8]);
    const fn = pick(FIRST), ln = pick(LAST);
    customers.push({
      id:'C'+(5001+i), name:fn+' '+ln, phone:pre+String(Math.floor(1000000+R()*8999999)),
      email:(fn+'.'+ln).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'')+'@mail.co.mz',
      province:prov.id, city:pick(prov.cities), joined: now - Math.floor(R()*360)*DAY, status:'activo'
    });
  }

  const orders = [];
  const N = 320;
  for(let i=0;i<N;i++){
    // mais pedidos nos dias recentes (tendência de crescimento)
    const age = Math.floor(Math.pow(R(),1.35)*90);
    const date = now - age*DAY - Math.floor(R()*DAY*0.9);
    const c = pick(customers);
    const nItems = wpick([1,2,3],[60,28,12]);
    const items = [];
    for(let k=0;k<nItems;k++){
      const pr = products[Math.floor(Math.pow(R(),1.6)*products.length)];
      if(items.find(x=>x.pid===pr.id)) continue;
      items.push({pid:pr.id, name:pr.name, em:pr.em, price:pr.price, qty:wpick([1,2,3],[75,20,5]), seller:pr.seller});
    }
    const sub = items.reduce((a,b)=>a+b.price*b.qty,0);
    const prov = PROVINCES.find(p=>p.id===c.province);
    const ship = sub >= 5000 ? 0 : prov.fee;
    const pay = wpick(['mpesa','emola','mkesh','card','cod'],[45,22,6,7,20]);
    let status;
    if(age > 10) status = wpick(['entregue','cancelado','devolvido'],[88,8,4]);
    else if(age > 4) status = wpick(['entregue','enviado','cancelado'],[60,32,8]);
    else if(age > 1) status = wpick(['enviado','preparacao','pago','entregue'],[35,30,20,15]);
    else status = wpick(['pendente','pago','preparacao'],[40,35,25]);
    if(pay==='cod' && status==='pago') status='preparacao';
    const delivery = wpick(['domicilio','recolha'],[70,30]);
    orders.push({
      id:'KL'+String(240000+i), date, customer:c.id, cname:c.name, phone:c.phone,
      province:c.province, city:c.city, address:'Bairro '+pick(['Central','Polana','Malhangalene','Chamanculo','Ferroviário','Munhava','Liberdade','Unidade 7','Muhalaze','Machava']) +', casa '+Math.floor(R()*900+1),
      items, subtotal:sub, shipping:ship, discount:0, total:sub+ship, payment:pay, delivery,
      paid: pay!=='cod' ? status!=='pendente' && status!=='cancelado' : status==='entregue',
      status, history:[{s:status,t:date}]
    });
  }
  orders.sort((a,b)=>b.date-a.date);

  const reviewTexts = ['Chegou rápido a Maputo, recomendo!','Produto original, igual à descrição.','Bom preço, mas a entrega demorou um pouco.','Excelente vendedor, respondeu no WhatsApp.','Qualidade muito boa. Voltarei a comprar.','Paguei com M-Pesa e foi muito fácil.','Embalagem cuidada. Satisfeito.','Pequeno atraso mas valeu a pena.'];
  const reviews = [];
  for(let i=0;i<120;i++){
    const p = pick(products), c = pick(customers);
    reviews.push({id:'R'+(i+1), pid:p.id, cname:c.name, stars:wpick([5,4,3,2,1],[55,28,10,4,3]), text:pick(reviewTexts), date: now-Math.floor(R()*80)*DAY, status: R()<.08 ? 'pendente':'aprovado'});
  }

  return {
    version:1,
    settings:{ storeName:'KL Market', slogan:'O marketplace de Moçambique', currency:'MT', vat:16, whatsapp:'258840000000', email:'apoio@klmarket.co.mz', freeShipFrom:5000, returnsDays:7, codEnabled:true, flashEnds: now + 9*3600e3 },
    sellers, products, customers, orders, reviews,
    zones: PROVINCES.map(p=>({id:p.id, name:p.name, fee:p.fee, eta:p.eta, active:true, pickup: Math.max(1, Math.round(p.cities.length/2))})),
    couriers:[
      {id:'K1', name:'KL Express (frota própria)', area:'Maputo Cidade e Província', active:true},
      {id:'K2', name:'Correios de Moçambique', area:'Nacional', active:true},
      {id:'K3', name:'Transportadora parceira Norte', area:'Nampula, Cabo Delgado, Niassa', active:true},
      {id:'K4', name:'Mota-entrega (Beira)', area:'Sofala', active:false}
    ],
    coupons:[
      {code:'BEMVINDO10', type:'pct', value:10, min:1000, uses:184, active:true, desc:'10% na primeira compra'},
      {code:'MPESA200', type:'fix', value:200, min:2500, uses:96, active:true, desc:'200 MT pagando com M-Pesa'},
      {code:'FRETEGRATIS', type:'ship', value:0, min:2000, uses:57, active:true, desc:'Entrega grátis'},
      {code:'BLACK25', type:'pct', value:25, min:5000, uses:12, active:false, desc:'Black Friday'}
    ],
    cart:[], favs:[], myOrders:[], province:'MPC',
    session:{admin:false}
  };
}
