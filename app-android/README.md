# KL Market — App Android (Google Play)

App Android do KL Market feita com **Capacitor 8** (Android 16 / API 36, mínimo Android 7). A app inclui o site completo (loja + assistente Xava) dentro do APK, por isso abre rápido e funciona sem internet para navegar no catálogo.

## Como é compilada

Não é preciso Android Studio. A cada `push` para `main`, o GitHub Actions (`.github/workflows/android.yml`):

1. copia o site para `www/` em modo app (sem atalhos do painel de gestão, sem fontes externas);
2. cria o projecto Android com o Capacitor;
3. aplica ícones, ecrã de arranque, cores e versão (`1.0.<número da compilação>`);
4. compila o **APK de teste**;
5. se os segredos de assinatura existirem, compila o **AAB assinado** para a Play Store e um **APK assinado**;
6. publica tudo em *Releases* e em *Actions → Artifacts*.

## Segredos de assinatura (uma vez)

No GitHub: **Settings → Secrets and variables → Actions → New repository secret**

| Nome | Valor |
|---|---|
| `KEYSTORE_BASE64` | conteúdo de `klmarket-upload.jks.base64.txt` |
| `KEYSTORE_PASSWORD` | palavra-passe da chave |
| `KEY_ALIAS` | `klmarket` |
| `KEY_PASSWORD` | palavra-passe da chave |

Os valores estão em `D:\KL Market\_assinatura-android\LEIA-ME-SEGREDOS.txt`. **Guarde essa pasta com cópia de segurança e nunca a coloque no GitHub.**

## Publicar na Google Play

1. Crie a conta de programador em https://play.google.com/console (pagamento único de 25 USD e verificação de identidade).
2. **Criar app** → nome, idioma pt-PT, App, Gratuita.
3. Preencha a ficha com os textos de `playstore/FICHA-PLAY-STORE.md` e carregue as imagens da pasta `playstore/`.
4. Complete: política de privacidade, acesso à app, anúncios, classificação de conteúdo, público-alvo, segurança dos dados.
5. **Testes → Teste fechado** → criar versão → carregar `KLMarket-playstore-v1.0.X.aab` → aceitar a *Assinatura de apps do Google Play* → adicionar os testadores (lista de emails Google).
6. Contas **pessoais** criadas depois de 13/11/2023: é obrigatório um teste fechado com **pelo menos 12 testadores inscritos durante 14 dias seguidos** antes de pedir acesso à produção (o teste interno não conta). Convide 15–20 pessoas para ter margem. Contas de **organização** (com número D-U-N-S) não têm esta exigência.
7. **Produção → Criar versão** → carregar o AAB → enviar para revisão.

Cada nova versão: faça `push` (ou *Run workflow*), descarregue o novo `.aab` em Releases e carregue-o na Play Console. O `versionCode` aumenta sozinho.

## Testar no telemóvel

Descarregue `KLMarket-teste-v1.0.X.apk` em Releases e abra-o no Android (permita "instalar apps desconhecidas").

## Ficheiros

```
app-android/
├── capacitor.config.json   # mz.co.klmarket.app, cores
├── package.json            # Capacitor 8
├── scripts/prepare.mjs     # copia o site e personaliza o projecto Android
├── resources/res/          # ícones adaptativos (mdpi → xxxhdpi)
└── playstore/              # ícone 512, gráfico 1024×500, 6 capturas, ficha da loja
```
