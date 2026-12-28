import fs from 'node:fs';
import path from 'node:path';

const distDir = path.resolve(process.cwd(), process.argv[2] || 'dist');
const publicDir = path.resolve(process.cwd(), 'public');
const rawBase = (process.env.EXPO_PUBLIC_BASE_URL || '').trim().replace(/\/+$/, '');
const basePrefix = rawBase ? (rawBase.startsWith('/') ? rawBase : `/${rawBase}`) : '';

if (!fs.existsSync(distDir)) {
  console.error(`Expected export directory not found: ${distDir}`);
  process.exit(1);
}

// 1. Copy public/ PWA files (manifest.json, sw.js, icons) into dist/
for (const entry of fs.readdirSync(publicDir)) {
  const src = path.join(publicDir, entry);
  const dst = path.join(distDir, entry);
  if (fs.statSync(src).isFile()) {
    fs.copyFileSync(src, dst);
  }
}

// 2. Rewrite dist/manifest.json with exact basePrefix when deployed on a subpath
const manifestPath = path.join(distDir, 'manifest.json');
if (fs.existsSync(manifestPath)) {
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const rootUrl = `${basePrefix}/`;
  manifest.start_url = rootUrl;
  manifest.scope = rootUrl;
  if (Array.isArray(manifest.icons)) {
    manifest.icons = manifest.icons.map((icon) => ({
      ...icon,
      src: `${basePrefix}/${String(icon.src).replace(/^\.?\//, '')}`,
    }));
  }
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), 'utf8');
}

// 3. Collect all exported files for offline Service Worker precaching
const precacheUrls = [`${basePrefix}/`, `${basePrefix}/index.html`];
function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(full);
    } else {
      const rel = path.relative(distDir, full).replace(/\\/g, '/');
      if (
        rel === 'sw.js' ||
        rel === '404.html' ||
        rel === '.nojekyll' ||
        rel === 'metadata.json'
      ) {
        continue;
      }
      const assetPath = `${basePrefix}/${rel}`;
      if (!precacheUrls.includes(assetPath)) {
        precacheUrls.push(assetPath);
      }
    }
  }
}
walk(distDir);

// 4. Stamp versioned cache name & exact precache list into dist/sw.js
const swPath = path.join(distDir, 'sw.js');
if (fs.existsSync(swPath)) {
  const stamp = `bo-puppy-trainer-${Date.now()}`;
  let swCode = fs.readFileSync(swPath, 'utf8');
  swCode = swCode.replace(
    /const CACHE_NAME = ['"][^'"]+['"];/,
    `const CACHE_NAME = '${stamp}';`
  );
  swCode = swCode.replace(
    /const PRECACHE_ASSETS = \[[\s\S]*?\];/,
    `const PRECACHE_ASSETS = ${JSON.stringify(precacheUrls, null, 2)};`
  );
  swCode = swCode.replaceAll("'./index.html'", `'${basePrefix}/index.html'`);
  swCode = swCode.replaceAll("'./'", `'${basePrefix}/'`);
  fs.writeFileSync(swPath, swCode, 'utf8');
}

// 5. Inject PWA manifest, iOS home-screen meta tags, and Service Worker registration into dist/index.html
const indexPath = path.join(distDir, 'index.html');
let html = fs.readFileSync(indexPath, 'utf8');

const pwaHeadTags = `
  <link rel="manifest" href="${basePrefix}/manifest.json" />
  <link rel="apple-touch-icon" href="${basePrefix}/apple-touch-icon.png" />
  <meta name="apple-mobile-web-app-capable" content="yes" />
  <meta name="mobile-web-app-capable" content="yes" />
  <meta name="apple-mobile-web-app-status-bar-style" content="default" />
  <meta name="apple-mobile-web-app-title" content="BoBo Trainer" />
  <meta name="theme-color" content="#1D5B43" />
`;

if (!html.includes('rel="manifest"')) {
  html = html.replace('</head>', `${pwaHeadTags}</head>`);
}

html = html.replace(
  /<meta name="viewport"[^>]*>/,
  '<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, viewport-fit=cover" />'
);

const swRegisterScript = `
  <script>
    if ('serviceWorker' in navigator) {
      var hadController = Boolean(navigator.serviceWorker.controller);
      var refreshing = false;
      navigator.serviceWorker.addEventListener('controllerchange', function () {
        if (!hadController || refreshing) return;
        refreshing = true;
        window.location.reload();
      });
      window.addEventListener('load', function () {
        navigator.serviceWorker
          .register('${basePrefix}/sw.js', { scope: '${basePrefix}/', updateViaCache: 'none' })
          .then(function (reg) { reg.update(); })
          .catch(function () {});
      });
    }
  </script>
`;

if (!html.includes('serviceWorker')) {
  html = html.replace('</body>', `${swRegisterScript}</body>`);
}

fs.writeFileSync(indexPath, html, 'utf8');

// 6. Add GitHub Pages SPA fallback (404.html) and .nojekyll (required so _expo/ is never ignored!)
fs.copyFileSync(indexPath, path.join(distDir, '404.html'));
fs.writeFileSync(path.join(distDir, '.nojekyll'), '', 'utf8');

console.log(
  `Finalized PWA in ${distDir} (base='${basePrefix || '/'}'): precaching ${precacheUrls.length} offline assets (+ 404.html & .nojekyll).`
);
