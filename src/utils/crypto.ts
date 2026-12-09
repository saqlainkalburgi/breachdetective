export async function sha1Hex(input: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(input);
  const hashBuffer = await crypto.subtle.digest('SHA-1', data);
  const bytes = Array.from(new Uint8Array(hashBuffer));
  return bytes.map((b) => b.toString(16).padStart(2, '0')).join('').toUpperCase();
}

// Pure JS MD4 over UTF-16LE for local NTLM password hashing (RFC 1320)
export function ntlmHex(input: string): string {
  const utf16 = new Uint8Array(input.length * 2);
  for (let i = 0; i < input.length; i += 1) {
    const code = input.charCodeAt(i);
    utf16[i * 2] = code & 0xff;
    utf16[i * 2 + 1] = (code >>> 8) & 0xff;
  }

  const bitLen = utf16.length * 8;
  const paddedLen = Math.ceil((utf16.length + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLen);
  padded.set(utf16);
  padded[utf16.length] = 0x80;
  const view = new DataView(padded.buffer);
  view.setUint32(paddedLen - 8, bitLen >>> 0, true);
  view.setUint32(paddedLen - 4, Math.floor(bitLen / 0x100000000), true);

  let a = 0x67452301;
  let b = 0xefcdab89;
  let c = 0x98badcfe;
  let d = 0x10325476;

  const rotl = (x: number, n: number) => ((x << n) | (x >>> (32 - n))) >>> 0;
  const f = (x: number, y: number, z: number) => ((x & y) | (~x & z)) >>> 0;
  const g = (x: number, y: number, z: number) => ((x & y) | (x & z) | (y & z)) >>> 0;
  const h = (x: number, y: number, z: number) => (x ^ y ^ z) >>> 0;

  const x = new Uint32Array(16);
  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i += 1) {
      x[i] = view.getUint32(offset + i * 4, true);
    }

    const aa = a;
    const bb = b;
    const cc = c;
    const dd = d;

    // Round 1
    const r1Shifts = [3, 7, 11, 19];
    for (let i = 0; i < 16; i += 4) {
      a = rotl((a + f(b, c, d) + x[i]) >>> 0, r1Shifts[0]);
      d = rotl((d + f(a, b, c) + x[i + 1]) >>> 0, r1Shifts[1]);
      c = rotl((c + f(d, a, b) + x[i + 2]) >>> 0, r1Shifts[2]);
      b = rotl((b + f(c, d, a) + x[i + 3]) >>> 0, r1Shifts[3]);
    }

    // Round 2
    const r2Shifts = [3, 5, 9, 13];
    for (let i = 0; i < 4; i += 1) {
      a = rotl((a + g(b, c, d) + x[i] + 0x5a827999) >>> 0, r2Shifts[0]);
      d = rotl((d + g(a, b, c) + x[i + 4] + 0x5a827999) >>> 0, r2Shifts[1]);
      c = rotl((c + g(d, a, b) + x[i + 8] + 0x5a827999) >>> 0, r2Shifts[2]);
      b = rotl((b + g(c, d, a) + x[i + 12] + 0x5a827999) >>> 0, r2Shifts[3]);
    }

    // Round 3
    const r3Idx = [0, 8, 4, 12, 2, 10, 6, 14, 1, 9, 5, 13, 3, 11, 7, 15];
    const r3Shifts = [3, 9, 11, 15];
    for (let i = 0; i < 16; i += 4) {
      a = rotl((a + h(b, c, d) + x[r3Idx[i]] + 0x6ed9eba1) >>> 0, r3Shifts[0]);
      d = rotl((d + h(a, b, c) + x[r3Idx[i + 1]] + 0x6ed9eba1) >>> 0, r3Shifts[1]);
      c = rotl((c + h(d, a, b) + x[r3Idx[i + 2]] + 0x6ed9eba1) >>> 0, r3Shifts[2]);
      b = rotl((b + h(c, d, a) + x[r3Idx[i + 3]] + 0x6ed9eba1) >>> 0, r3Shifts[3]);
    }

    a = (a + aa) >>> 0;
    b = (b + bb) >>> 0;
    c = (c + cc) >>> 0;
    d = (d + dd) >>> 0;
  }

  const out = new Uint8Array(16);
  const outView = new DataView(out.buffer);
  outView.setUint32(0, a, true);
  outView.setUint32(4, b, true);
  outView.setUint32(8, c, true);
  outView.setUint32(12, d, true);

  return Array.from(out)
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase();
}

export interface PasswordStrength {
  score: number; // 0-4
  label: 'Very Weak' | 'Weak' | 'Fair' | 'Strong' | 'Very Strong';
  entropyBits: number;
  checks: {
    length12: boolean;
    upper: boolean;
    lower: boolean;
    digit: boolean;
    symbol: boolean;
  };
}

export function evaluatePasswordStrength(password: string): PasswordStrength {
  const checks = {
    length12: password.length >= 12,
    upper: /[A-Z]/.test(password),
    lower: /[a-z]/.test(password),
    digit: /[0-9]/.test(password),
    symbol: /[^A-Za-z0-9]/.test(password),
  };

  let charsetSize = 0;
  if (checks.lower) charsetSize += 26;
  if (checks.upper) charsetSize += 26;
  if (checks.digit) charsetSize += 10;
  if (checks.symbol) charsetSize += 32;

  const entropyBits =
    password.length > 0 && charsetSize > 0
      ? Math.round(password.length * Math.log2(charsetSize))
      : 0;

  let score = 0;
  if (password.length >= 8) score += 1;
  if (checks.length12) score += 1;
  if (checks.upper && checks.lower) score += 1;
  if (checks.digit && checks.symbol) score += 1;
  if (entropyBits >= 72 && password.length >= 14) score = 4;
  if (password.length < 6) score = 0;

  const labels: PasswordStrength['label'][] = [
    'Very Weak',
    'Weak',
    'Fair',
    'Strong',
    'Very Strong',
  ];

  return {
    score,
    label: labels[Math.min(4, score)],
    entropyBits,
    checks,
  };
}

export function stripHtml(html: string): string {
  const doc = new DOMParser().parseFromString(html || '', 'text/html');
  return doc.body.textContent || '';
}
