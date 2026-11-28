<p align="center"><img src="img/logo.svg" alt="KL Market" height="80"></p>

# KL Market — Marketplace para Moçambique

Loja online multi-vendedor + painel de gestão completo, pensado para a realidade moçambicana.

## Funcionalidades

**Loja (cliente)**
- Catálogo com pesquisa, 12 categorias, filtros (preço, avaliação, entrega grátis, promoções) e ordenação
- Ofertas relâmpago com contagem decrescente, cupões de desconto, lojas oficiais verificadas
- Preços em Meticais (MT) com IVA de 16% incluído
- Entrega nas 11 províncias com tarifa e prazo por província, ao domicílio ou em ponto de recolha
- Checkout com **M-Pesa (84/85), e-Mola (86/87), mKesh (82/83)**, cartão e pagamento na entrega — com validação do prefixo do número
- Encomenda e apoio por WhatsApp, rastreio de pedidos, favoritos, avaliações
- Registo de novos vendedores
- Página de análise dos marketplaces (Mercado Livre, Shopee, Amazon, Shein, AliExpress, Jumia, Temu…)

**Contas e programa de afiliados**
- Registo e entrada de **compradores** (pedidos em qualquer dispositivo, endereços), **vendedores** (painel próprio: publicar produtos, stock, preparar pedidos, saldo) e **afiliados** (código, links por produto, cliques, comissões, pedidos de pagamento)
- Links `?ref=CÓDIGO` com atribuição de 30 dias e comissões de 2% a 8% por categoria
- No painel de gestão: páginas **Afiliados** e **Contas**
- Contas demo (palavra-passe `demo123`): cliente@ · vendedor@ · afiliado@klmarket.co.mz

**Xava — assistente virtual (chatbot)**
- Botão flutuante em todas as páginas da loja; abre uma conversa com a Xava (o nome vem de *ku xava*, “comprar” em xichangana)
- Procura produtos (inclusive por preço: “telemóvel até 15000”) e adiciona ao carrinho dentro da conversa
- Custo e prazo de entrega por província/cidade, formas de pagamento, cupões e ofertas, devoluções, registo de vendedores
- Rastreio de pedidos pelo número (KL…) e passagem para uma pessoa no WhatsApp
- Aprende com o `klmarket.md`: lê a secção “Perguntas frequentes” e as secções públicas do documento
- No painel (`Chatbot Xava`): base de conhecimento, teste de perguntas, estatísticas, perguntas sem resposta, respostas personalizadas por palavras-chave e configuração

**Painel de gestão** (`#/admin` — demo: `admin@klmarket.co.mz` / `admin123`)
- Visão geral com KPIs (GMV, pedidos, ticket médio, comissões, cancelamentos) e gráficos
- Pedidos: filtros, alteração de estado, registo de pagamento, factura-recibo com IVA
- Produtos (CRUD, stock, CSV), categorias, vendedores (aprovação, comissão, liquidações), clientes
- Pagamentos por método, cobranças na entrega pendentes, liquidações a vendedores
- Logística: tarifas por província, transportadoras, envios em trânsito
- Marketing: cupões e ofertas relâmpago · Moderação de avaliações · Relatórios e exportação CSV/JSON

## App Android (Google Play)
Pasta `app-android/` — app Capacitor 8 (API 36) compilada automaticamente pelo GitHub Actions. APK de teste e AAB para a Play Store em *Releases*. Guia completo em [`app-android/README.md`](app-android/README.md); ficha da loja em `app-android/playstore/`.

## Tecnologia
HTML + CSS + JavaScript puro (sem build), Chart.js via CDN. Os dados são guardados no `localStorage` do navegador (versão de demonstração).

## Próximos passos para produção
1. Base de dados e autenticação (ex. Supabase/PostgreSQL)
2. Integração real M-Pesa Open API / e-Mola / mKesh (ou agregador licenciado pelo Banco de Moçambique)
3. Upload de imagens dos produtos e painel próprio para cada vendedor
4. Notificações por SMS/WhatsApp

## Identidade visual
| Ficheiro | Uso |
|---|---|
| `img/logo.svg` | Logótipo horizontal (fundos claros) |
| `img/logo-white.svg` | Logótipo horizontal (fundos escuros/verdes) |
| `img/logo-mark.svg` / `favicon.svg` | Símbolo (saco de compras com “KL”) |
| `img/icon-192.png`, `icon-512.png`, `apple-touch-icon.png` | Ícones de app/telemóvel |
| `img/xava-avatar.svg` | Avatar da Xava (chatbot) |
| `img/og-image.png` | Imagem de partilha (WhatsApp, Facebook) |

Cores: verde esmeralda `#059669` / `#065f46`, dourado `#f5b301`, tinta `#0f172a`.
