const fs = require('fs');
const entryName = fs.readdirSync('/input')[0];
const bytes = fs.readFileSync('/input/' + entryName);
const total = bytes.length;
let shortCapacity = 1024;
while (shortCapacity < total * 0.125) shortCapacity *= 2;
let shortTable = new Float64Array(shortCapacity);
let shortMask = shortCapacity - 1;
let shortStored = 0;
let longCapacity = 1024;
while (longCapacity < total / 64) longCapacity *= 2;
let longHashFirst = new Uint32Array(longCapacity);
let longHashSecond = new Uint32Array(longCapacity);
let longLengths = new Int32Array(longCapacity);
let longMask = longCapacity - 1;
let longStored = 0;
let outputStart = total;
let currentEnd = total - 1;
while (currentEnd >= 0) {
  const currentStart = bytes.lastIndexOf(10, currentEnd - 1) + 1;
  const currentLength = currentEnd - currentStart;
  let firstSeen = false;
  if (currentLength <= 6) {
    let packedLine = currentLength + 1;
    for (let i = currentStart; i < currentEnd; i++) packedLine = packedLine * 256 + bytes[i];
    const packedHash = Math.imul((packedLine | 0) ^ Math.floor(packedLine / 4294967296), 2654435761);
    let slot = (packedHash ^ (packedHash >>> 16)) & shortMask;
    while (true) {
      const existingLine = shortTable[slot];
      if (existingLine === 0) { shortTable[slot] = packedLine; firstSeen = true; shortStored++; break; }
      if (existingLine === packedLine) break;
      slot = (slot + 1) & shortMask;
    }
    if (shortStored > shortCapacity * 0.92) {
      const previousTable = shortTable;
      shortCapacity *= 2; shortMask = shortCapacity - 1;
      shortTable = new Float64Array(shortCapacity);
      for (let i = 0; i < previousTable.length; i++) {
        const storedLine = previousTable[i];
        if (storedLine === 0) continue;
        const storedHash = Math.imul((storedLine | 0) ^ Math.floor(storedLine / 4294967296), 2654435761);
        let j = (storedHash ^ (storedHash >>> 16)) & shortMask;
        while (shortTable[j] !== 0) j = (j + 1) & shortMask;
        shortTable[j] = storedLine;
      }
    }
  } else {
    let firstHash = 2166136261;
    let secondHash = 5381;
    for (let i = currentStart; i < currentEnd; i++) {
      const byteValue = bytes[i];
      firstHash = Math.imul(firstHash ^ byteValue, 16777619);
      secondHash = (Math.imul(secondHash, 33) ^ byteValue) | 0;
    }
    let slot = (firstHash ^ (firstHash >>> 13)) & longMask;
    while (true) {
      if (longLengths[slot] === 0) {
        longHashFirst[slot] = firstHash; longHashSecond[slot] = secondHash;
        longLengths[slot] = currentLength;
        firstSeen = true; longStored++; break;
      }
      if (longLengths[slot] === currentLength && longHashFirst[slot] === (firstHash >>> 0) && longHashSecond[slot] === (secondHash >>> 0)) break;
      slot = (slot + 1) & longMask;
    }
    if (longStored > longCapacity * 0.92) {
      const previousFirst = longHashFirst, previousSecond = longHashSecond, previousLengths = longLengths;
      longCapacity *= 2; longMask = longCapacity - 1;
      longHashFirst = new Uint32Array(longCapacity); longHashSecond = new Uint32Array(longCapacity);
      longLengths = new Int32Array(longCapacity);
      for (let i = 0; i < previousLengths.length; i++) {
        if (previousLengths[i] === 0) continue;
        let j = ((previousFirst[i] | 0) ^ ((previousFirst[i] | 0) >>> 13)) & longMask;
        while (longLengths[j] !== 0) j = (j + 1) & longMask;
        longHashFirst[j] = previousFirst[i]; longHashSecond[j] = previousSecond[i];
        longLengths[j] = previousLengths[i];
      }
    }
  }
  if (firstSeen) {
    outputStart -= currentLength + 1;
    if (outputStart !== currentStart) bytes.copy(bytes, outputStart, currentStart, currentEnd + 1);
  }
  currentEnd = currentStart - 1;
}
fs.writeFileSync('/output/' + entryName.replace(/\.in$/, '.out'), bytes.subarray(outputStart));
