// Run: node --experimental-strip-types --no-warnings tests/media-base.unit.test.ts
import { mediaUrl, setMediaBase } from '../lib/format.ts';
let pass = 0, fail = 0; const ok = (n: string, c: boolean) => { c ? pass++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + n); };
const k = 'img/team/abcdefghijkl.webp';
ok('default: served by the /media route', mediaUrl(k) === '/media/' + k);
ok('null/empty key gives null', mediaUrl(null) === null && mediaUrl('') === null && mediaUrl(undefined) === null);
setMediaBase('https://media.example.org'); ok('https base: files are linked straight to it', mediaUrl(k) === 'https://media.example.org/' + k);
setMediaBase('https://media.example.org///'); ok('trailing slashes are trimmed', mediaUrl(k) === 'https://media.example.org/' + k);
setMediaBase('https://cdn.example.org/assets'); ok('a path prefix is allowed', mediaUrl(k) === 'https://cdn.example.org/assets/' + k);
for (const bad of ['http://insecure.example.org', 'javascript:alert(1)', 'data:text/html,x', '//evil.example', 'media.example.org', 'https://', 'https://a b.example', '']) { setMediaBase(bad); ok(`rejected and falls back to /media: "${bad}"`, mediaUrl(k) === '/media/' + k); }
setMediaBase(undefined); ok('unset falls back', mediaUrl(k) === '/media/' + k);
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
