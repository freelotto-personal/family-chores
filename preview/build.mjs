// PREVIEW ONLY: bundles the real app files + sample data into one HTML page.
// node preview/build.mjs <state.json> <out.html>
import { readFileSync, writeFileSync } from 'node:fs';
const [stateFile, out] = process.argv.slice(2);
const r = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const logo = 'data:image/png;base64,' + readFileSync(new URL('../public/icons/icon-192.png', import.meta.url)).toString('base64');
let html = r('public/index.html');
const app = r('public/app.js').replaceAll('/icons/icon-192.png', logo).replace("if('serviceWorker' in navigator)", 'if(false)');
const banner = `<div id="pv">Preview with sample data · PINs: Dad 1111 · Mom 2222 · Vivi 3333 · Ella 4444 · Vince 5555</div>
<style>#pv{position:relative;z-index:5;font:600 12px/1.35 'Plus Jakarta Sans',system-ui;background:var(--ink);color:var(--bg);padding:7px 14px;text-align:center}</style>`;
html = html.replace('<body>', () => '<body>' + banner).replace(/<link rel="(manifest|icon|apple-touch-icon)"[^>]*>\n/g, '')
  .replace('<link rel="stylesheet" href="/app.css">', () => `<style>${r('public/app.css')}</style>`)
  .replace('<script src="/app.js" defer></script>\n<script src="/rewards.js" defer></script>\n<script src="/store.js" defer></script>\n<script src="/pdf.js" defer></script>\n<script src="/setup.js" defer></script>\n<script src="/badges.js" defer></script>\n<script src="/goals.js" defer></script>\n<script src="/push.js" defer></script>\n<script src="/wizards.js" defer></script>\n<script src="/update.js" defer></script>',
    () => `<script>const BASE=${readFileSync(stateFile, 'utf8')};\n${r('preview/mock.js')}</script>\n<script>${app}\n</script>\n<script>${r('public/rewards.js')}</script>\n<script>${r('public/store.js')}</script>\n<script>${r('public/pdf.js')}</script>\n<script>${r('public/setup.js')}</script>\n<script>${r('public/badges.js')}</script>\n<script>${r('public/goals.js')}</script>\n<script>${r('public/push.js')}</script>\n<script>${r('public/wizards.js')}</script>\n<script>${r('public/update.js')}</script>`)
  .replace('<title>Homebase</title>', '<title>Homebase · Rewards preview</title>');
writeFileSync(out, html);
console.log(out, Math.round(html.length / 1024) + ' KB');
