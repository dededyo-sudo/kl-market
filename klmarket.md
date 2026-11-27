# KL Market — Documentação do projecto

> Marketplace multi-vendedor e painel de gestão para venda de produtos em Moçambique.

| | |
|---|---|
| **Site (teste)** | https://kl-market.vercel.app |
| **Painel de gestão** | https://kl-market.vercel.app/#/admin |
| **Repositório** | https://github.com/dededyo-sudo/kl-market |
| **Pasta local** | `D:\KL Market` |
| **Acesso demo ao painel** | `admin@klmarket.co.mz` / `admin123` |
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
| Pagamentos | Volume por método, cobranças na entrega pendentes, transacções, liquidações, integrações |
| Logística | Tarifas e prazos por província, pontos de recolha, transportadoras, envios em trânsito |
| Marketing | Cupões (%, valor fixo, entrega grátis), prazo das ofertas relâmpago |
| Chatbot Xava | Estatísticas, perguntas sem resposta, respostas personalizadas, configuração |
| Avaliações | Moderação (publicar/rejeitar) |
| Relatórios | Resumo mensal (receita, comissões, IVA), exportação CSV e cópia de segurança JSON |
| Definições | Nome da loja, WhatsApp, email, IVA, entrega grátis, devoluções, pagamento na entrega, repor dados |

### 3.3 Xava — assistente virtual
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
- O login do painel é de demonstração (credenciais fixas no código).
- Imagens dos produtos são emojis ou URL; não há upload.
- A Xava funciona por regras, sem IA.

## 8. Próximos passos para produção

| Prioridade | Tarefa |
|---|---|
| Alta | Base de dados e autenticação (ex.: Supabase/PostgreSQL) com perfis admin, vendedor e cliente |
| Alta | Integração real M-Pesa Open API (C2B e B2C), e-Mola e mKesh — ou um agregador licenciado pelo Banco de Moçambique |
| Alta | Registo e licenciamento do serviço electrónico; termos, privacidade e política de devoluções |
| Média | Painel próprio para cada vendedor (produtos, pedidos, extractos) |
| Média | Upload de imagens dos produtos (armazenamento em nuvem) |
| Média | Notificações por SMS e WhatsApp Business (confirmação, envio, entrega) |
| Média | Xava ligada a um modelo de IA e ao WhatsApp Business |
| Baixa | App Android (PWA ou nativa), domínio próprio `.co.mz` |
| Baixa | Confirmar o nome "Xava" (existe uma loja online moçambicana com esse nome) |

## 9. Histórico de versões

| Data | Alteração |
|---|---|
| 27/11/2026 | Versão inicial: loja, checkout com carteiras móveis, painel de gestão completo, análise de marketplaces |
| 27/11/2026 | Novo logótipo, favicon, ícones de app e imagem de partilha |
| 27/11/2026 | Chatbot Xava e página de gestão do chatbot |
| 27/11/2026 | Documentação `klmarket.md` |
