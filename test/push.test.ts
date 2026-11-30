// @ts-nocheck  (Node-only test: uses node:crypto and Buffer)
// Checks our Web Push encryption against http_ece (the library web-push uses), and the VAPID signature with Node's crypto.
import { describe, it, expect } from 'vitest';
import { createECDH, randomBytes, createPublicKey, verify } from 'node:crypto';
// @ts-ignore no types
import ece from 'http_ece';
import { encrypt, jwt } from '../src/push';
const b64u = (b: Buffer) => b.toString('base64url');
describe('web push', () => {
  it('encrypts a message the receiving browser can decrypt (RFC 8291 aes128gcm)', async () => {
    const ua = createECDH('prime256v1'); ua.generateKeys(); const auth = randomBytes(16);
    const msg = JSON.stringify({ title: 'Homebase', body: 'You met your Read goal this week! 🎉' });
    const body = await encrypt(b64u(ua.getPublicKey()), b64u(auth), new TextEncoder().encode(msg));
    const out = ece.decrypt(Buffer.from(body), { version: 'aes128gcm', privateKey: ua, authSecret: auth });
    expect(out.toString('utf8')).toBe(msg);
  });
  it('signs a VAPID token that verifies with the public key', async () => {
    const kp = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']) as CryptoKeyPair;
    const t = await jwt(kp.privateKey, 'https://web.push.apple.com');
    const [h, p, s] = t.split('.');
    expect(JSON.parse(Buffer.from(p, 'base64url').toString()).aud).toBe('https://web.push.apple.com');
    const pub = createPublicKey({ key: await crypto.subtle.exportKey('jwk', kp.publicKey) as any, format: 'jwk' });
    expect(verify('sha256', Buffer.from(`${h}.${p}`), { key: pub, dsaEncoding: 'ieee-p1363' }, Buffer.from(s, 'base64url'))).toBe(true);
  });
});
