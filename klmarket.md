# KL Market — Documentação do projecto

> Marketplace multi-vendedor e painel de gestão para venda de produtos em Moçambique.

| | |
|---|---|
| **Site (teste)** | https://kl-market.vercel.app |
| **Painel de gestão** | https://kl-market.vercel.app/#/admin |
| **Repositório** | https://github.com/dededyo-sudo/kl-market |
| **Pasta local** | `D:\KL Market` |
| **Acesso demo ao painel** | `admin@klmarket.co.mz` / `admin123` |
| **App Android** | `mz.co.klmarket.app` — compilada no GitHub Actions; ficheiros em *Releases* (ver `app-android/README.md`) |
| **Estado** | Protótipo funcional (dados de demonstração, pagamentos simulados) |
| **Última actualização** | 27 de Novembro de 2026 |

---

## 1. Objectivo

Criar uma plataforma de comércio electrónico pensada para a realidade moçambicana: pagamentos por carteira móvel, entregas nas 11 províncias, preços em Meticais com IVA e confiança do comprador. Inclui uma loja online para clientes, um painel de gestão para a administração e um assistente virtual (Xava).

## 2. Análise dos marketplaces de referência

| Marketplace | Presença em Moçambique | Taxas ao vendedor (referência) | O que o KL Market adoptou |
|---|---|---|---|
| **Mercado Livre** | Não opera (América Latina) | ~10–14% (Clássico) · ~15–19% (Premium) | Reputação do vendedor, lojas oficiais |
| **Shopee** | Não opera (Ásia, Brasil) | ~20% + taxa fixa (Brasil, itens baratos) | Ofertas relâmpago com contagem, cupões |
| **Amazon** | Sem loja local (Amazon.co.za desde 2024) | 8–15% típico + FBA | Avaliações, produtos relacionados |
| **Shein** | Só envio internacional, com alfândega | Stock próprio | Catálogo dinâmico, filtros |
| **AliExpress** | Envia, com prazos de semanas | ~5–8% | Protecção do comprador, devolução |
| **Jumia** | Não opera (8 países africanos) | Por categoria | Pontos de recolha, pagamento na entrega |
| **Temu** | Limitado | Stock próprio | — |
| **OLX / Facebook / WhatsApp** | Canal informal principal | Grátis | Encomenda e apoio por WhatsApp |
| **Lojas locais** (Compra.co.mz, Izyshop, Xava…) | Activas em nichos | Stock próprio | Foco local com expansão às províncias |

**Contexto do mercado (fontes: ECDB, trade.gov, Banco de Moçambique):**
- E-commerce em Moçambique: cerca de 117 milhões de USD em 2025, com crescimento previsto de ~23% ao ano até 2029.
- Electrónicos são a maior categoria (~24% das receitas), seguidos de lazer e moda.
- Mais de 12 milhões de contas de carteira móvel (M-Pesa, e-Mola, mKesh); poucos consumidores têm cartão.
- Cerca de 65% da população tem menos de 25 anos: público jovem e mobile-first.

**Conclusões:**
1. Há espaço livre: os grandes marketplaces não operam localmente e o cross-border é lento e caro.
2. O pagamento tem de começar pela carteira móvel e manter o pagamento na entrega.
3. A logística decide: tarifas por província, pontos de recolha e entrega grátis acima de um valor.
4. Confiança primeiro: lojas verificadas, reputação e avaliações moderadas.
5. Promoções que envolvem (relâmpago, cupões) funcionam com público jovem.
6. O WhatsApp é canal de venda: integrar, não competir.

## 3. Funcionalidades

### 3.1 Loja online (cliente)
- Página inicial com banner, benefícios, ofertas relâmpago (contagem decrescente), categorias, mais vendidos, lojas oficiais e maiores descontos.
- Catálogo com pesquisa, 12 categorias, filtros (preço, avaliação, entrega grátis, promoção) e ordenação.
- Página de produto: preço com IVA incluído, stock, custo e prazo de entrega para a província escolhida, avaliações, vendedor, produtos relacionados, encomenda por WhatsApp e botão "Pergunte à Xava".
- Carrinho e checkout:
  - Entrega ao domicílio ou em ponto de recolha (50% da tarifa).
  - Pagamento: **M-Pesa (84/85)**, **e-Mola (86/87)**, **mKesh (82/83)**, cartão Visa/Mastercard, pagamento na entrega.
  - Validação do número de telemóvel e do prefixo da carteira.
  - Simulação do pedido de pagamento no telemóvel (USSD/PIN).
  - Cupões de desconto e entrega grátis a partir de 5 000 MT.
- Os meus pedidos e rastreio por número + telemóvel, com linha temporal do estado.
- Favoritos, tema claro/escuro, registo de novos vendedores.
- Página "Análise de marketplaces".

### 3.2 Painel de gestão (`#/admin`)
| Página | Conteúdo |
|---|---|
| Visão geral | KPIs (GMV, pedidos, ticket médio, comissões, clientes, cancelamentos) com comparação ao período anterior; gráficos de receita diária, métodos de pagamento, vendas por província, por categoria e estado dos pedidos; top produtos, top vendedores, stock baixo, pedidos recentes |
| Pedidos | Filtros por estado, província e pagamento; detalhe do pedido; mudança de estado; registo de pagamento; factura-recibo com IVA; exportação CSV |
| Produtos | Criar, editar, repor stock, eliminar (com confirmação); ofertas relâmpago; exportação CSV |
| Categorias | Receita e stock por categoria; nova categoria |
| Vendedores | Aprovar, suspender, editar comissão, loja oficial, saldo a pagar e liquidações |
| Clientes | Pedidos, total gasto, carteira móvel detectada, taxa de recompra |
| Afiliados | Aprovar/suspender, taxa especial, cliques, conversão, comissões, pedidos de pagamento, regras e taxas por categoria, exportação CSV |
| Contas | Todas as contas com perfis (comprador, vendedor, afiliado), suspender/reactivar |
| Pagamentos | Volume por método, cobranças na entrega pendentes, transacções, liquidações, integrações |
| Logística | Tarifas e prazos por província, pontos de recolha, transportadoras, envios em trânsito |
| Marketing | Cupões (%, valor fixo, entrega grátis), prazo das ofertas relâmpago |
| Chatbot Xava | Estatísticas, perguntas sem resposta, respostas personalizadas, configuração |
| Avaliações | Moderação (publicar/rejeitar) |
| Relatórios | Resumo mensal (receita, comissões, IVA), exportação CSV e cópia de segurança JSON |
| Definições | Nome da loja, WhatsApp, email, IVA, entrega grátis, devoluções, pagamento na entrega, repor dados |

### 3.3 Contas de utilizador
Registo e entrada com **telemóvel ou email + palavra-passe** (guardada como hash SHA-256). Comprar sem conta continua possível. Um utilizador pode ter vários perfis:

| Perfil | Onde | O que faz |
|---|---|---|
| **Comprador** | `#/conta` | Resumo, todos os pedidos (em qualquer dispositivo), endereços guardados, favoritos, dados e palavra-passe |
| **Vendedor** | `#/vendedor` | Publica e edita produtos, controla stock, prepara pedidos (Em preparação → Enviado), vê vendas, comissão e saldo, edita a loja e o número para receber |
| **Afiliado** | `#/afiliado` | Código próprio, cria links para a loja ou para produtos, partilha no WhatsApp/Facebook, vê cliques, pedidos, conversão e comissões, pede pagamento |

- Novas lojas ficam **por aprovar**; os produtos publicados entretanto aparecem na loja quando o administrador aprova.
- Pedidos de clientes com sessão iniciada ficam ligados à conta; o checkout preenche nome, telemóvel e endereço principal.
- Contas de demonstração (palavra-passe `demo123`): `cliente@klmarket.co.mz`, `vendedor@klmarket.co.mz`, `afiliado@klmarket.co.mz`.

### 3.4 Programa de afiliados
Inspirado no Mercado Livre Afiliados, Shopee Affiliate e Amazon Associates.
- **Link:** `https://kl-market.vercel.app/?ref=CÓDIGO#/produto/P1001` (ou só `?ref=CÓDIGO` para a loja).
- **Atribuição:** último clique, válido **30 dias**; o clique conta uma vez por sessão; compras do próprio afiliado não contam.
- **Comissão** sobre o subtotal dos produtos (sem entrega), por categoria: Telemóveis 3%, Electrónicos 4%, Informática 3%, Moda 8%, Capulanas 8%, Casa 6%, Beleza 8%, Supermercado 2%, Bebés 6%, Desporto 6%, Auto 4%, Agro 4% (configurável; taxa especial por afiliado possível).
- **Estados:** pendente (até à entrega) → aprovada (pedido entregue) → paga; cancelada se o pedido for cancelado ou devolvido.
- **Pagamento:** mínimo 500 MT, em M-Pesa/e-Mola, semanal; o afiliado pede no painel e o administrador marca como pago.

### 3.5 Xava — assistente virtual
O nome vem de *ku xava*, "comprar" em xichangana. Botão flutuante em todas as páginas da loja.

| Pergunta do cliente | Resposta |
|---|---|
| "telemóvel até 12000" | Lista de produtos com botões Ver / Adicionar ao carrinho |
| "entrega para Beira" | Tarifa e prazo da província, ponto de recolha, entrega grátis |
| "como pagar com M-Pesa" | Métodos de pagamento e passo a passo |
| "KL240190" | Estado do pedido e próximo passo |
| "tem cupões?" | Cupões activos e ofertas relâmpago |
| "quero devolver" | Política de devolução e garantia |
| "quero vender" | Encaminha para o registo de vendedor |
| "falar com uma pessoa" | Passa para o WhatsApp com a pergunta escrita |

- Respostas personalizadas por palavras-chave, editáveis no painel e com prioridade.
- Registo das perguntas (até 500) para identificar o que falta responder.
- Funciona por regras com os dados da loja: sem custos de API.
- **Aprende com este ficheiro:** ao abrir, a Xava lê o `klmarket.md` e usa a secção 10 (perguntas frequentes) e as secções públicas como base de conhecimento. No painel, em *Chatbot Xava → Base de conhecimento*, escolhe que secções são públicas e testa perguntas.

## 4. Identidade visual

| Elemento | Valor |
|---|---|
| Símbolo | Saco de compras branco com "KL", asa e ponto dourados, sobre quadrado verde |
| Verde principal | `#059669` (escuro `#065f46`) |
| Dourado | `#f5b301` |
| Tinta | `#0f172a` |
| Tipografia | Inter (400–900) |

| Ficheiro | Uso |
|---|---|
| `img/logo.svg` | Logótipo horizontal, fundos claros |
| `img/logo-white.svg` | Logótipo horizontal, fundos escuros |
| `img/logo-mark.svg`, `img/favicon.svg` | Símbolo e ícone do separador |
| `img/icon-192.png`, `img/icon-512.png`, `img/apple-touch-icon.png` | Ícones de app/telemóvel |
| `img/og-image.png` | Imagem de partilha (WhatsApp, Facebook) |
| `img/xava-avatar.svg` | Avatar da Xava |

## 5. Arquitectura técnica

- **Front-end:** HTML, CSS e JavaScript puro, sem build. Aplicação de página única com rotas por hash (`#/produtos`, `#/admin/pedidos`…).
- **Gráficos:** Chart.js 4.4.1 (incluído localmente em `js/vendor/`).
- **Dados:** `localStorage` do navegador (chave `klmarket_v1`), gerados por `buildSeed()` na primeira visita.
- **Alojamento:** Vercel (site estático), publicação automática a cada `push` para `main`.

```
KL Market/
├── index.html            # página única
├── klmarket.md           # esta documentação
├── README.md
├── manifest.webmanifest  # instalação no telemóvel
├── vercel.json
├── css/style.css         # estilos (loja, painel, Xava, tema escuro)
├── img/                  # logótipos, ícones, avatar da Xava
└── js/
    ├── data.js           # províncias, pagamentos, categorias, dados de demonstração
    ├── app.js            # núcleo, carrinho, loja, checkout, rotas
    ├── admin.js          # painel de gestão
    ├── accounts.js       # contas, painéis do comprador/vendedor/afiliado, programa de afiliados
    ├── xava.js           # chatbot Xava e respectiva página no painel
    └── vendor/chart.umd.min.js
```

### Modelo de dados (resumo)
| Colecção | Campos principais |
|---|---|
| `settings` | storeName, whatsapp, email, vat (16), freeShipFrom (5000), returnsDays (7), codEnabled, flashEnds |
| `products` | id, sku, name, cat, seller, price, oldPrice, stock, sold, rating, flash, freeShip, img, status |
| `sellers` | id, name, province, verified, commission (%), status (activo/pendente/suspenso) |
| `customers` | id, name, phone, email, province, city |
| `orders` | id (KL…), date, customer, items[], subtotal, shipping, discount, total, payment, delivery, paid, status, history[] |
| `zones` | id da província, fee, eta, pickup, active |
| `coupons` | code, type (pct/fix/ship), value, min, uses, active |
| `reviews` | pid, cname, stars, text, status |
| `payouts` | seller, amount, date, method |
| `xava` | enabled, name, greeting, faq[], logs[] |
| `users` | id, name, phone, email, pass (hash), roles[], sellerId, affId, addresses[], status |
| `affiliates` | id, name, code, channel, payTo, rate (opcional), status, clicks, userId |
| `affPayouts` | id, aff, amount, date, method, status (pedido/pago) |
| `affSettings` | rates{categoria: %}, cookieDays (30), minPayout (500), autoApprove |
| `orders` (novos campos) | userId, aff (código), affCom, affPaid |

**Estados do pedido:** Pendente → Pago → Em preparação → Enviado → Entregue (ou Cancelado / Devolvido; cancelar ou devolver repõe o stock).

### Tarifas de entrega iniciais
| Província | Tarifa | Prazo |
|---|---|---|
| Maputo Cidade | 150 MT | 24h |
| Maputo Província | 250 MT | 1–2 dias |
| Gaza | 400 MT | 2–3 dias |
| Inhambane | 450 MT | 2–3 dias |
| Sofala | 600 MT | 3–4 dias |
| Manica | 650 MT | 3–4 dias |
| Tete | 750 MT | 4–5 dias |
| Zambézia | 750 MT | 4–5 dias |
| Nampula | 850 MT | 4–6 dias |
| Cabo Delgado | 950 MT | 5–7 dias |
| Niassa | 950 MT | 5–7 dias |

## 6. Publicação

1. Editar os ficheiros em `D:\KL Market` (ou no repositório).
2. `git add -A && git commit -m "…" && git push origin main`
3. A Vercel publica automaticamente em https://kl-market.vercel.app (1–2 minutos).

Para testar localmente: abrir a pasta com um servidor estático (ex.: `npx serve .` ou a extensão Live Server do VS Code) e aceder a `http://localhost:3000`.

## 7. Limitações da versão actual

- Os dados ficam apenas no navegador de cada utilizador (não há servidor nem base de dados).
- Pagamentos M-Pesa, e-Mola, mKesh e cartão são **simulados**.
- O login do painel de gestão é de demonstração (credenciais fixas no código); as contas de utilizador ficam só no dispositivo.
- Imagens dos produtos são emojis ou URL; não há upload.
- A Xava funciona por regras, sem IA.

## 8. Próximos passos para produção

| Prioridade | Tarefa |
|---|---|
| Alta | Base de dados e autenticação (ex.: Supabase/PostgreSQL) com perfis admin, vendedor e cliente |
| Alta | Integração real M-Pesa Open API (C2B e B2C), e-Mola e mKesh — ou um agregador licenciado pelo Banco de Moçambique |
| Alta | Registo e licenciamento do serviço electrónico; termos, privacidade e política de devoluções |
| Alta | Contas e sessões num servidor (para entrar em vários dispositivos) e recuperação de palavra-passe por SMS |
| Média | Upload de imagens dos produtos (armazenamento em nuvem) |
| Média | Notificações por SMS e WhatsApp Business (confirmação, envio, entrega) |
| Média | Xava ligada a um modelo de IA e ao WhatsApp Business |
| Alta | Publicar a app Android na Google Play (segredos de assinatura, conta de programador, teste fechado) |
| Baixa | Domínio próprio `.co.mz` |
| Baixa | Confirmar o nome "Xava" (existe uma loja online moçambicana com esse nome) |

## 9. Histórico de versões

| Data | Alteração |
|---|---|
| 27/11/2026 | Versão inicial: loja, checkout com carteiras móveis, painel de gestão completo, análise de marketplaces |
| 27/11/2026 | Novo logótipo, favicon, ícones de app e imagem de partilha |
| 27/11/2026 | Chatbot Xava e página de gestão do chatbot |
| 27/11/2026 | Documentação `klmarket.md` |
| 27/11/2026 | Xava passa a aprender com este ficheiro (secção 10) |
| 27/11/2026 | App Android para a Google Play (Capacitor 8, API 36), política de privacidade e materiais da loja |
| 27/11/2026 | Contas de comprador, vendedor e afiliado; painel do vendedor; programa de afiliados |

## 10. Perguntas frequentes (base de conhecimento da Xava)

> A Xava lê esta secção automaticamente. Cada título `###` é uma pergunta e o texto por baixo é a resposta. Para ensinar algo novo à Xava, acrescente aqui uma pergunta e a resposta, faça `push` e a Xava aprende após a publicação na Vercel.

### O que é o KL Market?
O KL Market é um marketplace moçambicano onde lojas verificadas vendem produtos para todo o país. Paga com **M-Pesa, e-Mola, mKesh**, cartão ou na entrega, e recebe em casa ou num ponto de recolha, nas 11 províncias.

### É seguro comprar no KL Market?
Sim. As lojas oficiais são verificadas, as avaliações são moderadas e cada compra tem **devolução em 7 dias**. Nunca pedimos o PIN da sua carteira móvel por mensagem ou telefone: o PIN só é introduzido no seu próprio telemóvel.

### Preciso de criar conta para comprar?
Não. Basta indicar o nome, o telemóvel e o endereço no checkout. Use sempre o mesmo número de telemóvel para conseguir rastrear os seus pedidos.

### Como faço uma compra?
1. Procure o produto e clique em **Comprar agora** ou **Adicionar ao carrinho**.
2. No checkout, indique os seus dados e a província.
3. Escolha entrega ao domicílio ou ponto de recolha.
4. Escolha a forma de pagamento e confirme.
Recebe o número do pedido (começa por KL) para acompanhar a entrega.

### Como pago com M-Pesa, e-Mola ou mKesh?
Escolha a carteira no checkout e indique o número (M-Pesa 84/85, e-Mola 86/87, mKesh 82/83). Recebe no telemóvel um pedido de pagamento com o valor e a referência KL Market. Confirme com o seu PIN e o pedido fica pago na hora.

### Posso pagar em prestações?
De momento não. Pode pagar de uma só vez por carteira móvel, cartão ou na entrega.

### Posso pagar quando receber?
Sim, com **pagamento na entrega**: paga ao estafeta em numerário ou cartão no POS. O estafeta liga antes de chegar.

### Entregam em todo o país?
Sim, nas 11 províncias. O custo depende da província (de 150 MT em Maputo Cidade a 950 MT em Cabo Delgado e Niassa) e a entrega é **grátis em compras a partir de 5 000 MT**.

### Quanto tempo demora a entrega?
Em Maputo Cidade, 24 horas. Na Província de Maputo, 1 a 2 dias. Nas restantes províncias, entre 2 e 7 dias úteis, conforme a distância.

### O que é o ponto de recolha?
É um local parceiro na sua cidade onde pode levantar a encomenda. Custa metade da tarifa de entrega ao domicílio e recebe um SMS quando o pedido estiver pronto para levantar.

### Como rastreio o meu pedido?
Escreva o número do pedido (ex.: KL240123) aqui na conversa ou vá a **Os meus pedidos → Rastrear um pedido** e indique o número e o telemóvel usado na compra.

### Posso cancelar um pedido?
Sim, enquanto o pedido ainda não foi enviado. Fale com o apoio pelo WhatsApp com o número do pedido. Se já tiver pago, o reembolso é feito na mesma carteira ou conta.

### Como devolvo ou troco um produto?
Tem **7 dias** após a entrega. O artigo deve estar em bom estado e na embalagem original. Contacte o apoio com o número do pedido e combinamos a recolha.

### E se o produto chegar com defeito?
Trocamos sem custos para si ou devolvemos o dinheiro. Envie fotos do defeito ao apoio pelo WhatsApp nas primeiras 48 horas após a entrega.

### Quando recebo o reembolso?
Até 5 dias úteis depois de recebermos o artigo devolvido, na mesma carteira móvel ou conta usada no pagamento.

### Os produtos são originais?
Sim. As lojas com o selo **✔ Oficial** foram verificadas pela equipa KL Market. Produtos recondicionados estão sempre identificados no nome.

### Os produtos têm garantia?
Os electrónicos têm a garantia do vendedor indicada na descrição do produto, além do direito de devolução em 7 dias.

### Passam factura com NUIT?
Sim, todas as compras têm factura-recibo com IVA de 16%. Para incluir o seu NUIT, escreva-o nas notas do pedido no checkout.

### Como uso um cupão de desconto?
No carrinho ou no checkout, escreva o código no campo **Código de cupão** e clique em Aplicar. Cada cupão tem uma compra mínima.

### Como posso vender no KL Market?
Registe a sua loja na página **Vender no KL Market**. Não há mensalidade: paga apenas uma comissão por venda, entre 7% e 12% conforme a categoria. A equipa verifica os dados e activa a loja em até 48 horas.

### Quando é que o vendedor recebe o dinheiro?
As vendas entregues são liquidadas semanalmente para M-Pesa, e-Mola ou conta bancária (BIM, BCI), já descontada a comissão do KL Market.

### Que documentos preciso para vender?
Bilhete de identidade, NUIT e um número de telemóvel com carteira móvel ou uma conta bancária para receber.

### Qual é o horário do apoio?
A loja online funciona 24 horas por dia. O apoio humano por WhatsApp responde de segunda a sábado, das 8h às 20h.

### Como protegem os meus dados?
Usamos os seus dados apenas para processar e entregar o pedido. Não guardamos dados de cartão nem PINs, e não partilhamos os seus contactos com terceiros para publicidade.

### Como crio uma conta?
Toque em 👤 no topo da loja e depois em **Criar conta**. Escolha **Comprador**, **Vendedor** ou **Afiliado**, indique o nome, o telemóvel e uma palavra-passe. Todas as contas podem comprar.

### Esqueci a palavra-passe. O que faço?
Fale com o apoio pelo WhatsApp a partir do número da sua conta. Depois de entrar, pode mudar a palavra-passe em **A minha conta → Dados e segurança**.

### Onde vejo todos os meus pedidos?
Com sessão iniciada, em **A minha conta → Pedidos**. Aparecem os pedidos feitos com a sua conta ou com o seu número de telemóvel.

### Como publico produtos na minha loja?
Entre com a conta de vendedor e vá a **Painel do vendedor → Produtos → Publicar produto**. Indique o nome, a categoria, o preço, o stock e a descrição. Os produtos aparecem na loja quando a loja estiver aprovada.

### O que é o programa de afiliados?
É uma forma de ganhar dinheiro a divulgar o KL Market. Cria links para produtos, partilha no WhatsApp ou nas redes sociais e ganha entre **2% e 8%** de cada venda feita até **30 dias** depois do clique. A adesão é grátis.

### Como me torno afiliado?
Crie uma conta de afiliado em **Entrar → Criar conta → Afiliado**, ou, se já tem conta, toque em **Tornar-me afiliado** em A minha conta. Recebe logo o seu código e os seus links.

### Quanto ganha um afiliado?
Depende da categoria: Moda, Capulanas e Beleza 8%; Casa, Bebés e Desporto 6%; Electrónicos, Auto e Agro 4%; Telemóveis e Informática 3%; Supermercado 2%. A comissão é calculada sobre o valor dos produtos, sem a entrega.

### Quando é que o afiliado recebe a comissão?
A comissão fica pendente até a encomenda ser entregue e passa a aprovada depois da entrega. Com pelo menos 500 MT aprovados, peça o pagamento no painel de afiliado; pagamos em M-Pesa ou e-Mola, semanalmente.
