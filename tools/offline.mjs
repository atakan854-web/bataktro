import { readFileSync, writeFileSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import { join, extname } from 'node:path';
const files = readdirSync('dist', { recursive: true }).filter(
  (f) => f !== 'sw.js' && statSync(join('dist', f)).isFile(),
);
const read = (file) => readFileSync(join('dist', file), 'utf8');
const uri = (file) => {
  const mime = { '.svg': 'image/svg+xml', '.png': 'image/png', '.woff': 'font/woff', '.woff2': 'font/woff2' }[
    extname(file)
  ];
  if (!mime) throw Error('Offline asset type ' + file);
  return 'data:' + mime + ';base64,' + readFileSync(join('dist', file)).toString('base64');
};
// Ship the font notices in both the served and standalone editions.
const licenses = ['caprasimo', 'bree-serif', 'rubik']
  .map((name) => readFileSync(join('node_modules', '@fontsource', name, 'LICENSE'), 'utf8'))
  .join('\n\n');
const html = read('index.html').replace(
  '</html>',
  () => '</html>\n<!-- Local font notices\n' + licenses.replaceAll('-->', '-- >') + '\n-->',
);
writeFileSync('dist/index.html', html);
const code = html.match(/<script type="module" crossorigin src="([^"]+)"/)[1];
const sheet = html.match(/<link rel="stylesheet" crossorigin href="([^"]+)"/)[1];
const css = read(sheet).replace(/url\(([^)]+)\)/g, (_, path) =>
  path.startsWith('data:') ? 'url(' + path + ')' : 'url(' + uri(join('assets', path)) + ')',
);
const single = html
  .replace(/<link rel="preload"[^>]+>/, '')
  .replace(/<link rel="manifest"[^>]+>/, '')
  .replace('./koz.svg', () => uri('koz.svg'))
  .replace(/<link rel="stylesheet"[^>]+>/, () => '<style>' + css + '</style>')
  .replace(
    /<script type="module"[^>]+><\/script>/,
    () => '<script type="module">' + read(code).replace(/<\/script/gi, '<\\/script') + '</script>',
  );
mkdirSync('renders/final', { recursive: true });
writeFileSync('renders/final/Bataktro.html', single);
const urls = files.map((f) => './' + f);
const sw = `const version='bataktro-'+${JSON.stringify(code + sheet)};
const urls=${JSON.stringify(urls)};
self.addEventListener('install',e=>e.waitUntil(caches.open(version).then(c=>c.addAll(urls)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith('bataktro-')&&k!==version)await caches.delete(k);
 await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
 const req=e.request,url=new URL(req.url);
 if(req.method!=='GET'||url.origin!==self.location.origin||!req.url.startsWith(self.registration.scope))return;
 if(req.mode==='navigate'){e.respondWith(fetch(req).catch(()=>caches.open(version).then(c=>c.match('./index.html'))));return}
 if(urls.includes('./'+url.href.slice(self.registration.scope.length)))e.respondWith(caches.open(version).then(async c=>(await c.match(req,{ignoreVary:true}))||fetch(req)));
});`;
writeFileSync('dist/sw.js', sw);
console.log('Offline assets', urls.length, '· renders/final/Bataktro.html');
