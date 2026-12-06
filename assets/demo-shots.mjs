// Genera las capturas de las demos para el README (assets/demo-<id>.jpg).
// Uso: cd catalog && npm run build && cd .. && node assets/demo-shots.mjs
// Necesita Playwright y un Chrome o Chromium instalado.
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const dist = path.join(root, 'catalog', 'dist');
const P = JSON.parse(fs.readFileSync(path.join(root, 'assets', 'profile.json'), 'utf8'));
const base = '/manymetrics-ai';
const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.jpg': 'image/jpeg' };

const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p.startsWith(base)) p = p.slice(base.length);
  let f = path.join(dist, p);
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
  if (!fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
}).listen(0);
const port = server.address().port;

const exe = ['/usr/bin/google-chrome', '/usr/bin/chromium', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find((x) => fs.existsSync(x));
const browser = await chromium.launch(exe ? { executablePath: exe } : {});
const page = await browser.newPage({ viewport: { width: 1180, height: 900 }, deviceScaleFactor: 1.5 });
for (const d of P.deliverables) {
  await page.goto(`http://localhost:${port}${base}/en/demo/${d.id}/`);
  await page.waitForTimeout(400);
  const box = await page.locator('article.demo-doc').boundingBox();
  await page.screenshot({ path: path.join(root, 'assets', `demo-${d.id}.jpg`), type: 'jpeg', quality: 86,
    clip: { x: box.x, y: box.y, width: box.width, height: Math.min(box.height, d.crop ?? 1250) }, fullPage: true });
  console.log('OK', d.id);
}
await browser.close();
server.close();
