import * as fs from 'fs';
const name = fs.readdirSync('/input')[0];
const buf = fs.readFileSync('/input/' + name);
const len = buf.length;
let cap = (len >> 2) + 16;
let starts = new Int32Array(cap);
let hashes = new Uint32Array(cap);
let lines = 0;
let start = 0;
let h = 2166136261;
for (let i = 0; i < len; i++) {
  const b = buf[i];
  if (b === 10) {
    if (lines === cap) {
      cap *= 2;
      const ns = new Int32Array(cap); ns.set(starts); starts = ns;
      const nh = new Uint32Array(cap); nh.set(hashes); hashes = nh;
    }
    starts[lines] = start;
    let x = (h ^ (i - start)) >>> 0;
    x ^= x >>> 16; x = Math.imul(x, 2246822519); x ^= x >>> 13;
    hashes[lines] = x >>> 0;
    lines++;
    start = i + 1;
    h = 2166136261;
  } else {
    h = Math.imul(h ^ b, 16777619);
  }
}
let tcap = 16;
while (tcap < lines * 2) tcap *= 2;
const mask = tcap - 1;
const table = new Int32Array(tcap).fill(-1);
const thash = new Uint32Array(tcap);
const kept = new Uint8Array(lines);
for (let i = 0; i < lines; i++) {
  const hash = hashes[i];
  const s = starts[i];
  const e = i + 1 < lines ? starts[i + 1] : len;
  const llen = e - s;
  let idx = hash & mask;
  for (;;) {
    const j = table[idx];
    if (j === -1) { table[idx] = i; thash[idx] = hash; kept[i] = 1; break; }
    if (thash[idx] === hash) {
      const js = starts[j];
      const je = j + 1 < lines ? starts[j + 1] : len;
      if (je - js === llen) {
        let same = true;
        for (let k = 0; k < llen; k++) {
          if (buf[js + k] !== buf[s + k]) { same = false; break; }
        }
        if (same) { table[idx] = i; kept[j] = 0; kept[i] = 1; break; }
      }
    }
    idx = (idx + 1) & mask;
  }
}
let w = 0;
let i = 0;
while (i < lines) {
  if (!kept[i]) { i++; continue; }
  const s = starts[i];
  let e = i + 1 < lines ? starts[i + 1] : len;
  i++;
  while (i < lines && kept[i]) { e = i + 1 < lines ? starts[i + 1] : len; i++; }
  if (w !== s) buf.copy(buf, w, s, e);
  w += e - s;
}
fs.writeFileSync('/output/' + name.slice(0, -2) + 'out', buf.subarray(0, w));
