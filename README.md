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

**Painel de gestão** (`#/admin` — demo: `admin@klmarket.co.mz` / `admin123`)
- Visão geral com KPIs (GMV, pedidos, ticket médio, comissões, cancelamentos) e gráficos
- Pedidos: filtros, alteração de estado, registo de pagamento, factura-recibo com IVA
- Produtos (CRUD, stock, CSV), categorias, vendedores (aprovação, comissão, liquidações), clientes
- Pagamentos por método, cobranças na entrega pendentes, liquidações a vendedores
- Logística: tarifas por província, transportadoras, envios em trânsito
- Marketing: cupões e ofertas relâmpago · Moderação de avaliações · Relatórios e exportação CSV/JSON

## Tecnologia
HTML + CSS + JavaScript puro (sem build), Chart.js via CDN. Os dados são guardados no `localStorage` do navegador (versão de demonstração).

## Próximos passos para produção
1. Base de dados e autenticação (ex. Supabase/PostgreSQL)
2. Integração real M-Pesa Open API / e-Mola / mKesh (ou agregador licenciado pelo Banco de Moçambique)
3. Upload de imagens dos produtos e painel próprio para cada vendedor
4. Notificações por SMS/WhatsApp
