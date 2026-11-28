// Prepara a app Android do KL Market (Capacitor).
//   node scripts/prepare.mjs web      -> copia o site (pasta acima) para www/, em modo app
//   node scripts/prepare.mjs android  -> ícones, ecrã de arranque, cores, versão e assinatura
import fs from 'node:fs';
import path from 'node:path';

const step = process.argv[2];
const ROOT = path.resolve('..');
const copy = (from, to) => {
  if (fs.statSync(from).isDirectory()) {
    fs.mkdirSync(to, { recursive: true });
    for (const f of fs.readdirSync(from)) copy(path.join(from, f), path.join(to, f));
  } else fs.copyFileSync(from, to);
};

if (step === 'web') {
  fs.rmSync('www', { recursive: true, force: true });
  fs.mkdirSync('www');
  for (const f of ['index.html', 'privacidade.html', 'klmarket.md', 'manifest.webmanifest', 'css', 'js', 'img']) {
    if (fs.existsSync(path.join(ROOT, f))) copy(path.join(ROOT, f), path.join('www', f));
  }
  // Modo app: marca o <html> e esconde atalhos do painel de gestão (a app é para clientes)
  let html = fs.readFileSync('www/index.html', 'utf8');
  html = html.replace('<html lang="pt">', '<html lang="pt" class="in-app">');
  // Sem pedidos a servidores de terceiros na app: usa a fonte do sistema
  html = html.replace(/\s*<link rel="preconnect"[^>]*>/, '').replace(/\s*<link href="https:\/\/fonts\.googleapis\.com[^>]*>/, '');
  html = html.replace('</head>', `  <style>
    .in-app .topbar a[href="#/admin"], .in-app footer.site a[href="#/admin"] { display: none; }
    .in-app body { -webkit-tap-highlight-color: transparent; }
  </style>
</head>`);
  fs.writeFileSync('www/index.html', html);
  console.log('www/ preparado a partir do site');
}

if (step === 'android') {
  const res = 'android/app/src/main/res';

  // 1) Ícones (adaptativos + legado)
  copy('resources/res', res);

  // 2) Ecrã de arranque com o logótipo KL Market
  for (const d of fs.readdirSync(res)) {
    const f = path.join(res, d, 'splash.png');
    if (d.startsWith('drawable') && fs.existsSync(f)) fs.rmSync(f);
  }
  fs.mkdirSync(path.join(res, 'drawable'), { recursive: true });
  fs.writeFileSync(path.join(res, 'drawable/splash.xml'), `<?xml version="1.0" encoding="utf-8"?>
<layer-list xmlns:android="http://schemas.android.com/apk/res/android">
    <item android:drawable="@color/ic_launcher_background" />
    <item android:width="200dp" android:height="200dp" android:gravity="center" android:drawable="@mipmap/ic_launcher_foreground" />
</layer-list>
`);

  // 3) Cores do tema (barra de estado verde)
  const colPath = path.join(res, 'values/colors.xml');
  fs.writeFileSync(colPath, `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="colorPrimary">#059669</color>
    <color name="colorPrimaryDark">#065f46</color>
    <color name="colorAccent">#f5b301</color>
</resources>
`);

  // 4) Versão (número da compilação no GitHub)
  const gPath = 'android/app/build.gradle';
  let g = fs.readFileSync(gPath, 'utf8');
  const code = parseInt(process.env.VERSION_CODE || '1', 10);
  const name = process.env.VERSION_NAME || '1.0.' + code;
  g = g.replace(/versionCode\s+\d+/, `versionCode ${code}`).replace(/versionName\s+"[^"]*"/, `versionName "${name}"`);

  // 5) Assinatura de release (usada só quando KEYSTORE_FILE existe, ou seja, com os segredos do GitHub)
  if (!g.includes('signingConfigs')) {
    g = g.replace(/(\n\s*)buildTypes \{/, `$1signingConfigs {
        release {
            if (System.getenv("KEYSTORE_FILE")) {
                storeFile file(System.getenv("KEYSTORE_FILE"))
                storePassword System.getenv("KEYSTORE_PASSWORD")
                keyAlias System.getenv("KEY_ALIAS")
                keyPassword System.getenv("KEY_PASSWORD")
            }
        }
    }$1buildTypes {`);
    g = g.replace(/(buildTypes \{\s*release \{)/, `$1
            if (System.getenv("KEYSTORE_FILE")) { signingConfig signingConfigs.release }`);
  }
  fs.writeFileSync(gPath, g);
  console.log(`Android preparado: v${name} (${code})`);
}
