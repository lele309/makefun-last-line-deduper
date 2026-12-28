const fs = require('fs');
const inputDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const entryName = fs.readdirSync(inputDir)[0];
const bytes = fs.readFileSync(inputDir + '/' + entryName);
const total = bytes.length;
const starts = new Int32Array((total >> 1) + 2);
let lineCount = 0;
for (let i = 0; i < total; i++) if (bytes[i] === 10) starts[++lineCount] = i + 1;
let capacity = 1024;
while (capacity < total * 0.125) capacity *= 2;
let table = new Float64Array(capacity);
let mask = capacity - 1;
let stored = 0;
let threshold = capacity * 0.92;
let outputStart = total;
for (let k = lineCount - 1; k >= 0; k--) {
  const start = starts[k];
  const end = starts[k + 1] - 1;
  const length = end - start;
  let key;
  if (length <= 6) {
    key = length + 1;
    for (let i = start; i < end; i++) key = key * 256 + bytes[i];
  } else {
    let h1 = 2166136261;
    let h2 = 5381;
    for (let i = start; i < end; i++) {
      const b = bytes[i];
      h1 = Math.imul(h1 ^ b, 16777619);
      h2 = (Math.imul(h2, 33) ^ b) | 0;
    }
    key = 4503599627370496 + (h1 >>> 0) * 1048576 + (h2 >>> 12);
  }
  const hash = Math.imul((key | 0) ^ ((key * 2.3283064365386963e-10) | 0), 2654435761);
  let slot = (hash ^ (hash >>> 16)) & mask;
  while (table[slot] !== 0 && table[slot] !== key) slot = (slot + 1) & mask;
  if (table[slot] === 0) {
    table[slot] = key;
    stored++;
    outputStart -= length + 1;
    for (let i = length; i >= 0; i--) bytes[outputStart + i] = bytes[start + i];
    if (stored > threshold) {
      const prev = table;
      capacity *= 2; mask = capacity - 1; threshold = capacity * 0.92;
      table = new Float64Array(capacity);
      for (let i = 0; i < prev.length; i++) {
        const v = prev[i];
        if (v === 0) continue;
        const hh = Math.imul((v | 0) ^ ((v * 2.3283064365386963e-10) | 0), 2654435761);
        let j = (hh ^ (hh >>> 16)) & mask;
        while (table[j] !== 0) j = (j + 1) & mask;
        table[j] = v;
      }
    }
  }
}
fs.writeFileSync(outputDir + '/' + entryName.replace(/\.in$/, '.out'), bytes.subarray(outputStart));
