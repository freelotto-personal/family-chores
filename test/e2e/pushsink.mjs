// A fake push service: records each push, decrypts it with the test phone's keys, prints JSON lines.
import http from 'node:http'; import fs from 'node:fs'; import { createRequire } from 'node:module';
const require = createRequire('/home/claude/family-chores/package.json'); const ece = require('http_ece'); const crypto = require('node:crypto');
const keys = JSON.parse(fs.readFileSync('/tmp/phone.json')); const ua = crypto.createECDH('prime256v1'); ua.setPrivateKey(Buffer.from(keys.priv, 'base64url'));
http.createServer((req, res) => { const chunks = []; req.on('data', c => chunks.push(c)).on('end', () => {
  let msg; try { msg = ece.decrypt(Buffer.concat(chunks), { version: 'aes128gcm', privateKey: ua, authSecret: Buffer.from(keys.auth, 'base64url') }).toString(); } catch (e) { msg = 'DECRYPT FAIL ' + e.message; }
  fs.appendFileSync('/tmp/pushes.log', JSON.stringify({ path: req.url, auth: (req.headers.authorization || '').slice(0, 12), enc: req.headers['content-encoding'], msg }) + '\n');
  res.writeHead(201); res.end(); }); }).listen(9999);
