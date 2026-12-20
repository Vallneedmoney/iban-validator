import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
const name = readdirSync('/input')[0];
const buf = readFileSync('/input/' + name);
const n = buf.length;
let cap = 1 << 21;
let out = Buffer.allocUnsafe(cap);
let dv = new DataView(out.buffer, out.byteOffset, cap);
let o = 0, i = 0;
while (i < n) {
  let c1 = -1, valid = false, needSkip = false;
  let ffull = 0, pw = 0, haveBody = false;
  // fast header: CCdd compact, either case
  const b0 = buf[i] | 32, b1 = buf[i + 1] | 32, b2 = buf[i + 2], b3 = buf[i + 3];
  if (b0 >= 97 && b0 <= 122 && b1 >= 97 && b1 <= 122 && b2 >= 48 && b2 <= 57 && b3 >= 48 && b3 <= 57) {
    c1 = b1 - 32; pw = (b0 - 32) | (c1 << 8);
    ffull = (b0 - 87) * 10000 + (b1 - 87) * 100 + (b2 - 48) * 10 + (b3 - 48);
    i += 4; haveBody = true;
  } else {
    // slow header: spaces anywhere, junk lines
    let c0 = -1;
    while (buf[i] === 32) i++;
    if (i < n && buf[i] !== 10) {
      let b = buf[i++];
      if (b >= 97 && b <= 122) b -= 32;
      if (b >= 65 && b <= 90) {
        c0 = b;
        while (buf[i] === 32) i++;
        if (i < n && buf[i] !== 10) {
          b = buf[i++];
          if (b >= 97 && b <= 122) b -= 32;
          if (b >= 65 && b <= 90) { c1 = b; pw = c0 | (c1 << 8); }
        }
      }
    }
    if (c1 >= 0) {
      let d2 = -1, d3 = -1;
      while (buf[i] === 32) i++;
      if (i < n && buf[i] !== 10) { const b = buf[i++]; if (b >= 48 && b <= 57) d2 = b - 48; }
      if (d2 >= 0) {
        while (buf[i] === 32) i++;
        if (i < n && buf[i] !== 10) { const b = buf[i++]; if (b >= 48 && b <= 57) d3 = b - 48; }
      }
      if (d3 >= 0) {
        ffull = (c0 - 55) * 10000 + (c1 - 55) * 100 + d2 * 10 + d3;
        haveBody = true;
      } else needSkip = true;
    } else needSkip = true;
  }
  if (haveBody) {
    let count = 4, acc = 0, bad = false;
    while (true) {
      const b = buf[i++];
      if (b >= 48 && b <= 57) { acc = acc * 10 + (b - 48); count++; }
      else if (b === 32) continue;
      else if ((b | 32) >= 97 && (b | 32) <= 122) { acc = acc * 100 + ((b | 32) - 87); count++; }
      else if (b === 10 || b === undefined) break;
      else { bad = true; break; }
      if (count > 34) { bad = true; break; }
      if (acc > 90000000000000) acc %= 97;
    }
    if (bad) needSkip = true;
    // first four chars appended: multiplier 10^6, and 10^6 mod 97 = 27
    else if (count >= 15) valid = ((acc % 97) * 27 + ffull) % 97 === 1;
  }
  if (needSkip && i < n) {
    if (buf[i] === 10) i++;
    else { const e = buf.indexOf(10, i); i = e < 0 ? n : e + 1; }
  }
  if (o + 11 > cap) { const nb = Buffer.allocUnsafe(cap * 2); out.copy(nb, 0, 0, o); out = nb; cap *= 2; dv = new DataView(out.buffer, out.byteOffset, cap); }
  if (c1 < 0) { dv.setUint32(o, 0x49205858, true); dv.setUint32(o + 4, 0x4c41564e, true); dv.setUint16(o + 8, 0x4449, true); out[o+10]=10; o += 11; }
  else if (valid) { dv.setUint32(o, pw | 0x56200000, true); dv.setUint32(o + 4, 0x44494c41, true); out[o+8]=10; o += 9; }
  else { dv.setUint32(o, pw | 0x49200000, true); dv.setUint32(o + 4, 0x4c41564e, true); dv.setUint16(o + 8, 0x4449, true); out[o+10]=10; o += 11; }
}
writeFileSync('/output/' + name.slice(0, -2) + 'out', out.subarray(0, o));
