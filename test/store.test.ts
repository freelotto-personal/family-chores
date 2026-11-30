import { describe, it, expect, vi, afterEach } from 'vitest';
import { preview, safeUrl } from '../src/store';

const page = (html: string, type = 'text/html; charset=utf-8') => vi.fn(async () => new Response(html, { headers: { 'content-type': type } }));
afterEach(() => vi.unstubAllGlobals());

describe('store links', () => {
  it('only allows public web addresses', () => {
    expect(safeUrl('https://www.target.com/p/hoodie')).toBeTruthy();
    for (const bad of ['file:///etc/passwd', 'http://localhost:8787', 'http://10.0.0.1/', 'http://[::1]/', 'javascript:alert(1)', 'https://user:pw@shop.com/', 'http://shop.com:8080/', 'http://intranet/'])
      expect(safeUrl(bad)).toBeNull();
  });
  it('reads Open Graph name, photo and price', async () => {
    vi.stubGlobal('fetch', page(`<html><head><title>x</title><meta property="og:title" content="Gray Zip Hoodie &amp; Pocket | Old Navy">
      <meta property="og:image" content="/img/hoodie.jpg"><meta property="product:price:amount" content="39.99"></head></html>`));
    const p = await preview('https://oldnavy.gap.com/browse/product.do?pid=1');
    expect(p).toMatchObject({ name: 'Gray Zip Hoodie & Pocket', img: 'https://oldnavy.gap.com/img/hoodie.jpg', cents: 3999, site: 'oldnavy.gap.com', found: true });
  });
  it('falls back to the structured-data price and the page title', async () => {
    vi.stubGlobal('fetch', page(`<title>Minecraft Legends - Xbox</title><script type="application/ld+json">{"@type":"Product","offers":{"@type":"Offer","price":"29.99"}}</script>`));
    const p = await preview('https://www.example-games.com/minecraft');
    expect(p.name).toBe('Minecraft Legends');
    expect(p.cents).toBe(2999);
  });
  it('gives up quietly when the page can\'t be read', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('blocked'); }));
    expect(await preview('https://www.amazon.com/dp/B0')).toMatchObject({ found: false, site: 'amazon.com' });
    vi.stubGlobal('fetch', page('{}', 'application/json'));
    expect((await preview('https://shop.com/x')).found).toBe(false);
  });
});
