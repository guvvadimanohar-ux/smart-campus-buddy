import { inflateRawSync } from 'node:zlib';

// Inspect the ZIP directory and the OOXML declarations within a bounded expansion budget.
export function isWordDocument(bytes: Buffer) {
  const end = bytes.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  if (end < 0 || end + 22 > bytes.length || end + 22 + bytes.readUInt16LE(end + 20) !== bytes.length) return false;
  const entries = bytes.readUInt16LE(end + 10);
  if (entries > 4096 || bytes.readUInt32LE(end + 4) !== 0) return false;
  let cursor = bytes.readUInt32LE(end + 16),
    doc = false,
    types = false;
  for (let i = 0; i < entries; i++) {
    if (cursor + 46 > end || bytes.readUInt32LE(cursor) !== 0x02014b50) return false;
    const length = bytes.readUInt16LE(cursor + 28),
      name = bytes.toString('utf8', cursor + 46, cursor + 46 + length);
    if (name === 'word/document.xml' || name === '[Content_Types].xml') {
      const offset = bytes.readUInt32LE(cursor + 42),
        size = bytes.readUInt32LE(cursor + 20),
        method = bytes.readUInt16LE(cursor + 10);
      if (offset + 30 > end || bytes.readUInt32LE(offset) !== 0x04034b50 || bytes.readUInt16LE(cursor + 8) & 1) return false;
      const start = offset + 30 + bytes.readUInt16LE(offset + 26) + bytes.readUInt16LE(offset + 28);
      if (start + size > end || bytes.readUInt32LE(cursor + 24) > 16 * 1024 * 1024) return false;
      const packed = bytes.subarray(start, start + size);
      try {
        const xml = method === 0 ? packed : method === 8 ? inflateRawSync(packed, {
          maxOutputLength: 16 * 1024 * 1024
        }) : null;
        if (!xml) return false;
        if (name === 'word/document.xml') doc = /<(?:\w+:)?document\b/.test(xml.toString('utf8', 0, 4096));else types = xml.includes(Buffer.from('application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml'));
      } catch {
        return false;
      }
    }
    cursor += 46 + length + bytes.readUInt16LE(cursor + 30) + bytes.readUInt16LE(cursor + 32);
  }
  return cursor === end && doc && types;
}
