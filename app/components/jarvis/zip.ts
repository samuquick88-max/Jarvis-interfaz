export interface ZipEntry {
  name: string;
  size: number;
  risky: boolean;
}

const RISKY = /\.(sh|bash|bat|cmd|exe|js|mjs|py|ps1|vbs|jar|app|msi|command)$/i;

export async function listZip(file: File): Promise<ZipEntry[] | null> {
  const tailSize = Math.min(file.size, 65557);
  const tail = new DataView(await file.slice(file.size - tailSize).arrayBuffer());
  let eocd = -1;
  for (let i = tailSize - 22; i >= 0; i--) {
    if (tail.getUint32(i, true) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) return null;
  const count = tail.getUint16(eocd + 10, true);
  const cdSize = tail.getUint32(eocd + 12, true);
  const cdOffset = tail.getUint32(eocd + 16, true);
  if (cdOffset + cdSize > file.size || cdSize > 8_000_000) return null;
  const buf = await file.slice(cdOffset, cdOffset + cdSize).arrayBuffer();
  const dv = new DataView(buf);
  const dec = new TextDecoder();
  const out: ZipEntry[] = [];
  let p = 0;
  for (let n = 0; n < count && p + 46 <= buf.byteLength; n++) {
    if (dv.getUint32(p, true) !== 0x02014b50) break;
    const size = dv.getUint32(p + 24, true);
    const nl = dv.getUint16(p + 28, true);
    const el = dv.getUint16(p + 30, true);
    const cl = dv.getUint16(p + 32, true);
    const name = dec.decode(new Uint8Array(buf, p + 46, nl));
    out.push({ name, size, risky: RISKY.test(name) });
    p += 46 + nl + el + cl;
  }
  return out;
}

export function formatBytes(n: number) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}
