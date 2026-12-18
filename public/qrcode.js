/**
 * Minimal offline QR Code SVG generator (Byte mode, ECC Level L, Versions 1..5).
 * Supports URLs up to 106 ASCII bytes (e.g. http://192.168.x.x:3456).
 */
(function (global) {
  const EXP = new Uint8Array(512);
  const LOG = new Uint8Array(256);
  let x = 1;
  for (let i = 0; i < 255; i++) {
    EXP[i] = x;
    LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];

  function gfMul(a, b) {
    return a === 0 || b === 0 ? 0 : EXP[LOG[a] + LOG[b]];
  }

  function rsGenerator(degree) {
    let poly = [1];
    for (let i = 0; i < degree; i++) {
      const next = new Array(poly.length + 1).fill(0);
      for (let j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= gfMul(poly[j], EXP[i]);
      }
      poly = next;
    }
    return poly;
  }

  function rsEncode(data, ecCount) {
    const gen = rsGenerator(ecCount);
    const out = new Uint8Array(data.length + ecCount);
    out.set(data);
    for (let i = 0; i < data.length; i++) {
      const factor = out[i];
      if (factor !== 0) {
        for (let j = 0; j < gen.length; j++) {
          out[i + j] ^= gfMul(gen[j], factor);
        }
      }
    }
    return out.slice(data.length);
  }

  // Version specs for ECC-L (single block for versions 1..5)
  const VERSIONS = [
    null,
    { size: 21, dataBytes: 19, ecBytes: 7, align: [] },
    { size: 25, dataBytes: 34, ecBytes: 10, align: [6, 18] },
    { size: 29, dataBytes: 55, ecBytes: 15, align: [6, 22] },
    { size: 33, dataBytes: 80, ecBytes: 20, align: [6, 26] },
    { size: 37, dataBytes: 108, ecBytes: 26, align: [6, 30] },
  ];

  // Precomputed 15-bit format info for ECC-L (01) and masks 0..7
  const FORMAT_INFO_L = [
    0x77c4, 0x72f3, 0x7daa, 0x789d, 0x662f, 0x6318, 0x6c41, 0x6976,
  ];

  function encodeData(text) {
    const bytes = Array.from(new TextEncoder().encode(text));
    let ver = 1;
    while (ver <= 5 && bytes.length + 2 > VERSIONS[ver].dataBytes) ver++;
    if (ver > 5) throw new Error('Teks terlalu panjang untuk QR');

    const spec = VERSIONS[ver];
    const bits = [];
    const pushBits = (val, len) => {
      for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
    };

    pushBits(0b0100, 4); // Byte mode
    pushBits(bytes.length, 8);
    for (const b of bytes) pushBits(b, 8);

    const maxBits = spec.dataBytes * 8;
    const term = Math.min(4, maxBits - bits.length);
    for (let i = 0; i < term; i++) bits.push(0);
    while (bits.length % 8 !== 0) bits.push(0);

    const data = [];
    for (let i = 0; i < bits.length; i += 8) {
      let byte = 0;
      for (let j = 0; j < 8; j++) byte = (byte << 1) | bits[i + j];
      data.push(byte);
    }
    const padBytes = [0xec, 0x11];
    let p = 0;
    while (data.length < spec.dataBytes) {
      data.push(padBytes[p % 2]);
      p++;
    }

    const ec = rsEncode(data, spec.ecBytes);
    const codewords = data.concat(Array.from(ec));
    return { ver, spec, codewords };
  }

  function buildMatrix(text) {
    const { spec, codewords } = encodeData(text);
    const n = spec.size;
    const mat = Array.from({ length: n }, () => new Int8Array(n)); // 0=empty, 1=dark, -1=light
    const reserved = Array.from({ length: n }, () => new Uint8Array(n));

    const setMod = (r, c, dark, isRes = true) => {
      if (r < 0 || c < 0 || r >= n || c >= n) return;
      mat[r][c] = dark ? 1 : -1;
      if (isRes) reserved[r][c] = 1;
    };

    const drawFinder = (r0, c0) => {
      for (let r = -1; r <= 7; r++) {
        for (let c = -1; c <= 7; c++) {
          const inBox = r >= 0 && r <= 6 && c >= 0 && c <= 6;
          const dark =
            inBox &&
            (r === 0 || r === 6 || c === 0 || c === 6 || (r >= 2 && r <= 4 && c >= 2 && c <= 4));
          setMod(r0 + r, c0 + c, dark, true);
        }
      }
    };

    drawFinder(0, 0);
    drawFinder(0, n - 7);
    drawFinder(n - 7, 0);

    // Alignment patterns
    for (const r of spec.align) {
      for (const c of spec.align) {
        if (reserved[r][c]) continue;
        for (let dr = -2; dr <= 2; dr++) {
          for (let dc = -2; dc <= 2; dc++) {
            const dark = Math.max(Math.abs(dr), Math.abs(dc)) !== 1;
            setMod(r + dr, c + dc, dark, true);
          }
        }
      }
    }

    // Timing patterns
    for (let i = 8; i < n - 8; i++) {
      if (!reserved[6][i]) setMod(6, i, i % 2 === 0, true);
      if (!reserved[i][6]) setMod(i, 6, i % 2 === 0, true);
    }

    // Dark module
    setMod(n - 8, 8, true, true);

    // Reserve format info areas
    for (let i = 0; i < 9; i++) {
      if (i !== 6) {
        reserved[8][i] = 1;
        reserved[i][8] = 1;
      }
    }
    for (let i = 0; i < 8; i++) {
      reserved[8][n - 1 - i] = 1;
      reserved[n - 1 - i][8] = 1;
    }

    // Place data bits with mask 0: (r + c) % 2 === 0
    const allBits = [];
    for (const cw of codewords) {
      for (let b = 7; b >= 0; b--) allBits.push((cw >> b) & 1);
    }

    let bitIdx = 0;
    let upward = true;
    for (let col = n - 1; col > 0; col -= 2) {
      if (col === 6) col--;
      for (let i = 0; i < n; i++) {
        const r = upward ? n - 1 - i : i;
        for (let dc = 0; dc < 2; dc++) {
          const c = col - dc;
          if (!reserved[r][c]) {
            let bit = bitIdx < allBits.length ? allBits[bitIdx++] : 0;
            if ((r + c) % 2 === 0) bit ^= 1; // mask 0
            mat[r][c] = bit ? 1 : -1;
          }
        }
      }
      upward = !upward;
    }

    // Write format info for ECC-L, mask 0
    const fmt = FORMAT_INFO_L[0];
    const fmtBits = [];
    for (let i = 14; i >= 0; i--) fmtBits.push((fmt >> i) & 1);

    const coords1 = [
      [8, 0], [8, 1], [8, 2], [8, 3], [8, 4], [8, 5], [8, 7], [8, 8],
      [7, 8], [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8],
    ];
    const coords2 = [
      [n - 1, 8], [n - 2, 8], [n - 3, 8], [n - 4, 8], [n - 5, 8], [n - 6, 8], [n - 7, 8],
      [8, n - 8], [8, n - 7], [8, n - 6], [8, n - 5], [8, n - 4], [8, n - 3], [8, n - 2], [8, n - 1],
    ];
    for (let i = 0; i < 15; i++) {
      mat[coords1[i][0]][coords1[i][1]] = fmtBits[i] ? 1 : -1;
      mat[coords2[i][0]][coords2[i][1]] = fmtBits[i] ? 1 : -1;
    }

    return mat;
  }

  function toSvg(text, sizePx = 220) {
    try {
      const mat = buildMatrix(text);
      const n = mat.length;
      const quiet = 3;
      const total = n + quiet * 2;
      let paths = '';
      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          if (mat[r][c] === 1) {
            paths += `M${c + quiet},${r + quiet}h1v1h-1z`;
          }
        }
      }
      return `<svg xmlns="http://www.w3.org/2000/svg" width="${sizePx}" height="${sizePx}" viewBox="0 0 ${total} ${total}" shape-rendering="crispEdges"><rect width="${total}" height="${total}" fill="#ffffff" rx="2"/><path d="${paths}" fill="#0f172a"/></svg>`;
    } catch {
      return '';
    }
  }

  global.MiniQR = { toSvg };
})(window);
