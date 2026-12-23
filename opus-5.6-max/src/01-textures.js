/* ============================================================
 * 01-textures  全部贴图都在浏览器里用 canvas 现画：
 *   材质数组（瓦垄、茅草、木纹、船板、席纹……），绢纹，招牌字集
 * ============================================================ */
const TEXN = 512;
function mkCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}
const INK = a => `rgba(50,34,20,${a})`;

const TexPaint = {
  _speck(g, S, R, n, a, r = 1.4) {
    for (let i = 0; i < n; i++) {
      const d = R.f() < 0.5;
      g.fillStyle = d ? `rgba(60,40,24,${a * R.f()})` : `rgba(255,248,230,${a * R.f()})`;
      const q = R.r(0.5, r);
      g.fillRect(R.f() * S, R.f() * S, q * R.r(1, 3), q);
    }
  },
  _wash(g, S, R, n, a) {
    for (let i = 0; i < n; i++) {
      const x = R.f() * S,
        y = R.f() * S,
        r = R.r(S * 0.06, S * 0.24);
      for (const ox of [-S, 0, S])
        for (const oy of [-S, 0, S]) {
          if (x + ox + r < 0 || x + ox - r > S || y + oy + r < 0 || y + oy - r > S) continue;
          const q = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r);
          const c = i & 1 ? '70,48,28' : '255,246,224';
          q.addColorStop(0, `rgba(${c},${a})`);
          q.addColorStop(1, `rgba(${c},0)`);
          g.fillStyle = q;
          g.fillRect(x + ox - r, y + oy - r, r * 2, r * 2);
        }
    }
  },
  _line(g, pts, w, a) {
    g.strokeStyle = INK(a);
    g.lineWidth = w;
    g.beginPath();
    pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
    g.stroke();
  },
  /* 横向可平铺的波动墨线 */
  _wavy(g, S, R, y, amp, w, a, vertical = false) {
    const p = R.f() * 9,
      k1 = 1 + R.i(2),
      k2 = 2 + R.i(4),
      pts = [];
    for (let i = 0; i <= 32; i++) {
      const t = (i / 32) * TAU,
        d = Math.sin(t * k1 + p) * amp + Math.sin(t * k2 + p * 2.3) * amp * 0.5;
      pts.push(vertical ? [y + d, (i / 32) * S] : [(i / 32) * S, y + d]);
    }
    this._line(g, pts, w, a);
  },
  plain(g, S, R) {
    g.fillStyle = '#f6f2ea';
    g.fillRect(0, 0, S, S);
    this._wash(g, S, R, 14, 0.05);
    this._speck(g, S, R, 1400, 0.1);
  },
  tile(g, S, R) {
    // 4 垄 × 4 叠
    g.fillStyle = '#cfc6ba';
    g.fillRect(0, 0, S, S);
    const w = S / 4;
    for (let i = 0; i < 4; i++) {
      const x = i * w; // 板瓦沟
      const q = g.createLinearGradient(x, 0, x + w, 0);
      q.addColorStop(0, 'rgba(40,28,20,.10)');
      q.addColorStop(0.3, 'rgba(40,28,20,.42)');
      q.addColorStop(0.52, 'rgba(40,28,20,.34)');
      q.addColorStop(0.6, 'rgba(255,248,235,.12)');
      q.addColorStop(0.78, 'rgba(255,248,235,.42)');
      q.addColorStop(0.97, 'rgba(40,28,20,.16)');
      q.addColorStop(1, 'rgba(40,28,20,.10)');
      g.fillStyle = q;
      g.fillRect(x, 0, w, S);
      for (let k = 0; k < 4; k++) {
        const y = (k * S) / 4 + R.r(-7, 7) + (i & 1 ? 14 : 0),
          sh = 0.86 + R.f() * 0.28;
        g.fillStyle = sh > 1 ? `rgba(255,246,228,${(sh - 1) * 0.9})` : `rgba(45,32,22,${(1 - sh) * 0.9})`;
        g.fillRect(x + w * 0.56, y, w * 0.42, S / 4);
        g.fillStyle = `rgba(45,32,22,${R.r(0, 0.1)})`;
        g.fillRect(x, y + 30, w * 0.56, S / 4);
        g.strokeStyle = INK(0.72);
        g.lineWidth = 3.4;
        g.beginPath();
        g.moveTo(x + w * 0.57, y);
        g.quadraticCurveTo(x + w * 0.775, y + 17, x + w * 0.98, y);
        g.stroke();
        g.strokeStyle = INK(0.55);
        g.lineWidth = 2.6;
        g.beginPath();
        g.moveTo(x + w * 0.0, y + 40);
        g.quadraticCurveTo(x + w * 0.28, y + 26, x + w * 0.55, y + 40);
        g.stroke();
      }
      this._line(
        g,
        [
          [x + w * 0.565, 0],
          [x + w * 0.565, S]
        ],
        3.6,
        0.8
      );
      this._line(
        g,
        [
          [x + w * 0.985, 0],
          [x + w * 0.985, S]
        ],
        3.2,
        0.7
      );
    }
    this._speck(g, S, R, 900, 0.12);
  },
  thatch(g, S, R) {
    g.fillStyle = '#d8ccb6';
    g.fillRect(0, 0, S, S);
    this._wash(g, S, R, 16, 0.12);
    for (let i = 0; i < 2600; i++) {
      const x = R.f() * S,
        y = R.f() * S,
        l = R.r(24, 90),
        dx = R.r(-7, 7);
      g.strokeStyle = R.f() < 0.62 ? `rgba(58,40,24,${R.r(0.12, 0.5)})` : `rgba(255,244,214,${R.r(0.1, 0.4)})`;
      g.lineWidth = R.r(0.8, 2.2);
      for (const oy of [0, -S]) {
        g.beginPath();
        g.moveTo(x, y + oy);
        g.lineTo(x + dx, y + l + oy);
        g.stroke();
      }
    }
    for (let k = 0; k < 4; k++) {
      const y = ((k + 0.5) * S) / 4;
      for (let i = 0; i < 90; i++) {
        const x = R.f() * S;
        g.strokeStyle = INK(R.r(0.15, 0.45));
        g.lineWidth = R.r(1, 2.4);
        g.beginPath();
        g.moveTo(x, y + R.r(-9, 9));
        g.lineTo(x + R.r(-3, 3), y + R.r(12, 30));
        g.stroke();
      }
    }
  },
  wood(g, S, R) {
    g.fillStyle = '#efe5d6';
    g.fillRect(0, 0, S, S);
    this._wash(g, S, R, 8, 0.08);
    for (let i = 0; i < 46; i++) this._wavy(g, S, R, R.f() * S, R.r(1, 7), R.r(0.7, 2), R.r(0.07, 0.3));
    for (let i = 0; i < 3; i++) {
      const x = R.f() * S,
        y = R.f() * S;
      for (let k = 1; k < 5; k++) {
        g.strokeStyle = INK(0.22);
        g.lineWidth = 1.2;
        g.beginPath();
        g.ellipse(x, y, k * 8, k * 3, 0, 0, TAU);
        g.stroke();
      }
    }
  },
  plank(g, S, R) {
    const n = 8,
      h = S / n;
    for (let k = 0; k < n; k++) {
      const v = 214 + R.i(30);
      g.fillStyle = `rgb(${v},${v - 9},${v - 22})`;
      g.fillRect(0, k * h, S, h);
    }
    this._wash(g, S, R, 8, 0.06);
    for (let i = 0; i < 44; i++) this._wavy(g, S, R, R.f() * S, R.r(0.5, 2.5), R.r(0.7, 1.6), R.r(0.06, 0.24));
    for (let k = 0; k < n; k++) {
      this._line(
        g,
        [
          [0, k * h],
          [S, k * h]
        ],
        3.2,
        0.72
      );
      const x = R.f() * S;
      this._line(
        g,
        [
          [x, k * h],
          [x, k * h + h]
        ],
        2.6,
        0.6
      );
      g.fillStyle = INK(0.7);
      for (const d of [-12, 12])
        for (const e of [0.28, 0.72]) {
          g.beginPath();
          g.arc(x + d, (k + e) * h, 2.4, 0, TAU);
          g.fill();
        }
    }
  },
  brick(g, S, R) {
    g.fillStyle = '#d9cfbf';
    g.fillRect(0, 0, S, S);
    const n = 10,
      h = S / n,
      w = S / 3;
    for (let k = 0; k < n; k++)
      for (let i = 0; i < 3; i++) {
        const x = i * w + (k & 1 ? w / 2 : 0),
          v = R.r(-0.16, 0.14) * 0.5; // 砖色只略有深浅，远看是一片匀净的横纹
        g.fillStyle = v > 0 ? `rgba(255,248,232,${v})` : `rgba(56,38,24,${-v})`;
        for (const o of [0, -S]) g.fillRect(x + o + 2, k * h + 2, w - 4, h - 4);
        g.strokeStyle = INK(0.5);
        g.lineWidth = 2;
        for (const o of [0, -S]) {
          g.beginPath();
          g.moveTo(x + o, k * h);
          g.lineTo(x + o, k * h + h);
          g.stroke();
        }
      }
    for (let k = 0; k < n; k++)
      this._line(
        g,
        [
          [0, k * h],
          [S, k * h]
        ],
        2.4,
        0.62
      );
    this._speck(g, S, R, 1800, 0.12);
    this._wash(g, S, R, 10, 0.07);
  },
  earth(g, S, R) {
    g.fillStyle = '#eee4d2';
    g.fillRect(0, 0, S, S);
    this._wash(g, S, R, 24, 0.1);
    this._speck(g, S, R, 3000, 0.18, 2);
    for (let i = 0; i < 70; i++) {
      const x = R.f() * S,
        y = R.f() * S,
        l = R.r(14, 80);
      g.strokeStyle = INK(R.r(0.05, 0.24));
      g.lineWidth = R.r(1, 3);
      g.beginPath();
      g.moveTo(x, y);
      g.quadraticCurveTo(x + l / 2, y + R.r(-6, 6), x + l, y + R.r(-5, 5));
      g.stroke();
    }
  },
  lattice(g, S, R) {
    g.fillStyle = '#fff6e2';
    g.fillRect(0, 0, S, S);
    this._wash(g, S, R, 6, 0.08);
    const n = 5,
      c = S / n;
    for (let k = 0; k < n; k++)
      for (const v of [0, 1]) {
        const p = k * c + c / 2;
        g.fillStyle = 'rgb(148,112,76)';
        v ? g.fillRect(p - 11, 0, 22, S) : g.fillRect(0, p - 11, S, 22);
      }
    for (let k = 0; k < n; k++)
      for (const d of [-11, 11]) {
        const p = k * c + c / 2 + d;
        this._line(
          g,
          [
            [p, 0],
            [p, S]
          ],
          2.4,
          0.62
        );
        this._line(
          g,
          [
            [0, p],
            [S, p]
          ],
          2.4,
          0.62
        );
      }
  },
  mullion(g, S, R) {
    g.fillStyle = '#5a4532';
    g.fillRect(0, 0, S, S);
    const n = 7,
      c = S / n;
    for (let k = 0; k < n; k++) {
      const x = k * c + c * 0.2;
      const q = g.createLinearGradient(x, 0, x + c * 0.6, 0);
      q.addColorStop(0, '#cfb58d');
      q.addColorStop(0.5, '#fff0d2');
      q.addColorStop(1, '#b89c74');
      g.fillStyle = q;
      g.fillRect(x, 0, c * 0.6, S);
      this._line(
        g,
        [
          [x, 0],
          [x, S]
        ],
        2.6,
        0.7
      );
      this._line(
        g,
        [
          [x + c * 0.6, 0],
          [x + c * 0.6, S]
        ],
        2.6,
        0.7
      );
    }
  },
  mat(g, S, R) {
    g.fillStyle = '#e6d8ba';
    g.fillRect(0, 0, S, S);
    const n = 12,
      c = S / n;
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        const x = i * c,
          y = j * c,
          h = (i + j) % 2 === 0;
        const v = R.r(-0.18, 0.14);
        g.fillStyle = v > 0 ? `rgba(255,248,224,${v})` : `rgba(64,44,24,${-v})`;
        g.fillRect(x, y, c, c);
        for (let k = 0; k <= 3; k++) {
          const d = (k * c) / 3;
          h
            ? this._line(
                g,
                [
                  [x, y + d],
                  [x + c, y + d]
                ],
                k % 3 ? 1.2 : 2,
                k % 3 ? 0.32 : 0.55
              )
            : this._line(
                g,
                [
                  [x + d, y],
                  [x + d, y + c]
                ],
                k % 3 ? 1.2 : 2,
                k % 3 ? 0.32 : 0.55
              );
        }
      }
    this._wash(g, S, R, 8, 0.07);
  },
  basket(g, S, R) {
    g.fillStyle = '#dccaa6';
    g.fillRect(0, 0, S, S);
    const n = 10,
      h = S / n,
      m = 8,
      w = S / m;
    for (let k = 0; k < n; k++)
      for (let i = 0; i < m; i++) {
        const x = i * w + (k & 1 ? w / 2 : 0);
        for (const o of [0, -S]) {
          const q = g.createLinearGradient(x + o, 0, x + o + w, 0);
          q.addColorStop(0, 'rgba(50,32,18,.55)');
          q.addColorStop(0.5, 'rgba(255,244,214,.35)');
          q.addColorStop(1, 'rgba(50,32,18,.55)');
          g.fillStyle = q;
          g.fillRect(x + o, k * h + 2, w, h - 4);
        }
        this._line(
          g,
          [
            [0, k * h],
            [S, k * h]
          ],
          3,
          0.6
        );
      }
  },
  cloth(g, S, R) {
    g.fillStyle = '#faf7f0';
    g.fillRect(0, 0, S, S);
    this._wash(g, S, R, 10, 0.05);
    for (let i = 0; i < 9; i++) {
      const x = ((i + R.r(0.2, 0.8)) * S) / 9;
      const w = R.r(12, 30);
      for (const o of [-S, 0, S]) {
        const q = g.createLinearGradient(x + o - w, 0, x + o + w, 0);
        q.addColorStop(0, 'rgba(60,42,26,0)');
        q.addColorStop(0.5, `rgba(60,42,26,${R.r(0.1, 0.22)})`);
        q.addColorStop(1, 'rgba(60,42,26,0)');
        g.fillStyle = q;
        g.fillRect(x + o - w, 0, w * 2, S);
      }
      this._wavy(g, S, R, x, R.r(2, 6), R.r(1.4, 2.6), R.r(0.25, 0.5), true);
    }
  },
  bark(g, S, R) {
    g.fillStyle = '#cbbda6';
    g.fillRect(0, 0, S, S);
    this._wash(g, S, R, 26, 0.2);
    for (let i = 0; i < 90; i++) this._wavy(g, S, R, R.f() * S, R.r(3, 13), R.r(1.4, 5), R.r(0.16, 0.6), true);
    for (let i = 0; i < 12; i++) {
      const x = R.f() * S,
        y = R.f() * S,
        r = R.r(10, 28);
      for (let k = 1; k < 4; k++) {
        g.strokeStyle = INK(0.5);
        g.lineWidth = 2.6;
        g.beginPath();
        g.ellipse(x, y, (r * k) / 3, (r * k) / 2.4, R.f(), 0, TAU);
        g.stroke();
      }
    }
  },
  hull(g, S, R) {
    const n = 8,
      h = S / n;
    for (let k = 0; k < n; k++) {
      const v = 212 + R.i(32);
      g.fillStyle = `rgb(${v},${v - 11},${v - 28})`;
      g.fillRect(0, k * h, S, h);
    }
    this._wash(g, S, R, 10, 0.07);
    for (let i = 0; i < 40; i++) this._wavy(g, S, R, R.f() * S, R.r(0.5, 2.5), R.r(0.7, 1.4), R.r(0.05, 0.2));
    for (let k = 0; k < n; k++) {
      this._line(
        g,
        [
          [0, k * h],
          [S, k * h]
        ],
        3.4,
        0.76
      );
      this._line(
        g,
        [
          [0, k * h + 5],
          [S, k * h + 5]
        ],
        1.4,
        0.3
      );
      g.fillStyle = INK(0.82);
      for (let i = 0; i < 9; i++) {
        const x = ((i + 0.5 + (k & 1) * 0.5) * S) / 9;
        g.fillRect(x - 5, k * h + 13, 10, 4.2);
      }
    }
  },
  reed(g, S, R) {
    g.fillStyle = '#dccdad';
    g.fillRect(0, 0, S, S);
    const n = 22;
    for (let k = 0; k < n; k++) {
      const x = (k * S) / n,
        v = R.r(-0.25, 0.2);
      g.fillStyle = v > 0 ? `rgba(255,246,218,${v})` : `rgba(56,38,22,${-v})`;
      g.fillRect(x, 0, S / n, S);
      this._wavy(g, S, R, x, 1.8, R.r(1.6, 3.4), R.r(0.4, 0.78), true);
    }
    for (const y of [0.2, 0.7]) for (let k = 0; k < 3; k++) this._wavy(g, S, R, y * S + k * 6, 2, 2, 0.5);
  },
  rib(g, S, R) {
    g.fillStyle = '#e9dcc3';
    g.fillRect(0, 0, S, S);
    this._wash(g, S, R, 10, 0.1);
    const n = 4;
    for (let k = 0; k < n; k++) {
      const x = (k * S) / n;
      const q = g.createLinearGradient(x, 0, x + S / n, 0);
      q.addColorStop(0, 'rgba(52,34,20,.38)');
      q.addColorStop(0.3, 'rgba(52,34,20,0)');
      q.addColorStop(1, 'rgba(52,34,20,.12)');
      g.fillStyle = q;
      g.fillRect(x, 0, S / n, S);
      this._line(
        g,
        [
          [x, 0],
          [x, S]
        ],
        5,
        0.72
      );
      this._line(
        g,
        [
          [x + S / n / 2, 0],
          [x + S / n / 2, S]
        ],
        1.6,
        0.3
      );
    }
    for (let k = 0; k < 10; k++) this._wavy(g, S, R, (k * S) / 10, 2, 1.2, 0.2);
  },
  fur(g, S, R) {
    g.fillStyle = '#ece3d6';
    g.fillRect(0, 0, S, S);
    this._wash(g, S, R, 14, 0.09);
    for (let i = 0; i < 2200; i++) {
      const x = R.f() * S,
        y = R.f() * S,
        l = R.r(8, 26);
      g.strokeStyle = R.f() < 0.6 ? INK(R.r(0.06, 0.26)) : `rgba(255,246,226,${R.r(0.08, 0.25)})`;
      g.lineWidth = R.r(0.8, 1.8);
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + R.r(-4, 4), y + l);
      g.stroke();
    }
  },
  straw(g, S, R) {
    g.fillStyle = '#d9c9a2';
    g.fillRect(0, 0, S, S);
    this._wash(g, S, R, 14, 0.12);
    for (let i = 0; i < 2000; i++) {
      const x = R.f() * S,
        y = R.f() * S,
        a = R.r(-0.5, 0.5) + (R.f() < 0.5 ? 0 : (PI / 2) * R.r(0.6, 1)),
        l = R.r(16, 60);
      g.strokeStyle = R.f() < 0.55 ? INK(R.r(0.12, 0.5)) : `rgba(255,244,206,${R.r(0.15, 0.5)})`;
      g.lineWidth = R.r(1, 2.4);
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
      g.stroke();
    }
  },
  stone(g, S, R) {
    g.fillStyle = '#e4d9c6';
    g.fillRect(0, 0, S, S);
    this._wash(g, S, R, 20, 0.12);
    const rows = 5,
      h = S / rows;
    for (let k = 0; k < rows; k++) {
      let x = R.r(0, 90);
      const x0 = x;
      while (x < S + x0 - 40) {
        const w = R.r(80, 170);
        const v = R.r(-0.18, 0.14);
        g.fillStyle = v > 0 ? `rgba(255,248,232,${v})` : `rgba(56,38,24,${-v})`;
        for (const o of [0, -S]) {
          g.fillRect(x + o, k * h, Math.min(w, S + x0 - x), h);
          this._line(
            g,
            [
              [x + o, k * h],
              [x + o + R.r(-5, 5), k * h + h]
            ],
            3,
            0.62
          );
        }
        x += w;
      }
      this._wavy(g, S, R, k * h, 2.4, 3.4, 0.68);
    }
    this._speck(g, S, R, 1800, 0.14);
  },
  goods(g, S, R) {
    g.fillStyle = '#e6dac0';
    g.fillRect(0, 0, S, S);
    this._wash(g, S, R, 14, 0.12);
    for (let k = 0; k < 4; k++)
      for (const v of [0, 1]) {
        const p = ((k + 0.5) * S) / 4;
        for (const d of [-4, 4]) this._wavy(g, S, R, p + d, 3, 2.4, 0.6, !!v);
      }
    this._speck(g, S, R, 1600, 0.16);
  }
};

/* 组装成 WebGL2 贴图数组 */
function buildTextureArray(maxAniso) {
  const names = Object.keys(TX),
    n = names.length,
    S = TEXN,
    data = new Uint8Array(S * S * 4 * n),
    c = mkCanvas(S, S),
    g = c.getContext('2d', { willReadFrequently: true });
  names.forEach((nm, k) => {
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, S, S);
    g.lineCap = 'round';
    TexPaint[nm](g, S, new RNG(900 + k * 37));
    const d = g.getImageData(0, 0, S, S).data,
      o = k * S * S * 4;
    for (let y = 0; y < S; y++) data.set(d.subarray((S - 1 - y) * S * 4, (S - y) * S * 4), o + y * S * 4);
  });
  // 瓦面远看的平均色（相对素面）：筒瓦垄在远处照它并色
  const A = [0, 1, 2].map(c => {
    let m = 0;
    for (let i = 0; i < S * S; i++) m += data[(TX.tile * S * S + i) * 4 + c];
    const q = [0, S - 1, S * (S - 1), S * S - 1].reduce((v, i) => v + data[(TX.plain * S * S + i) * 4 + c], 0) / 4;
    return m / (S * S) / q;
  });
  U.uTile.value.set(...A);
  const t = new THREE.DataTexture2DArray(data, S, S, n);
  t.format = THREE.RGBAFormat;
  t.type = THREE.UnsignedByteType;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.generateMipmaps = true;
  t.anisotropy = Math.min(8, maxAniso);
  t.unpackAlignment = 4;
  t.needsUpdate = true;
  return t;
}

/* 绢纹：R 经纬线，G 大片污渍，B 细噪声 */
function buildSilkTexture() {
  const S = 512,
    c = mkCanvas(S, S),
    g = c.getContext('2d'),
    id = g.createImageData(S, S),
    R = new RNG(4711);
  const col = [],
    row = [];
  for (let i = 0; i < S; i++) {
    col.push(R.r(-1, 1));
    row.push(R.r(-1, 1));
  }
  const wrapN = (x, y, k) => {
    const a = noise2(x * k, y * k),
      b = noise2((x + 1) * k, y * k),
      e = noise2(x * k, (y + 1) * k),
      f = noise2((x + 1) * k, (y + 1) * k);
    const u = x,
      v = y;
    return lerp(lerp(b, a, u), lerp(f, e, u), v);
  };
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      const o = (y * S + x) * 4;
      const weave =
        128 +
        24 * (Math.sin(y * PI * 0.5) * 0.7 + row[y] * 0.9) +
        16 * (Math.sin(x * PI * 0.5 + (y & 1) * PI) * 0.6 + col[x] * 0.8) +
        (R.f() - 0.5) * 26;
      const s = wrapN(x / S, y / S, 5) * 0.55 + wrapN(x / S, y / S, 13) * 0.3 + wrapN(x / S, y / S, 37) * 0.15;
      id.data[o] = weave;
      id.data[o + 1] = s * 255;
      id.data[o + 2] = R.f() * 255;
      id.data[o + 3] = 255;
    }
  g.putImageData(id, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  return t;
}

/* 枝条图集：八列，红通道是枝、绿通道是芽叶。0–3 柳梢（一枝三番五次分杈，梢头齐齐散成扇面）4–5 蟹爪枝 6 垂条 7 带芽的柳梢 */
function buildSprayTexture() {
  const W = 256,
    H = 1024,
    N = 8,
    c = mkCanvas(W * N, H),
    g = c.getContext('2d'),
    R = new RNG(909);
  g.fillStyle = '#000';
  g.fillRect(0, 0, W * N, H);
  g.lineCap = g.lineJoin = 'round';
  let hw = 0.45;
  const line = (P, w0, w1, col = '#f00') => {
    g.strokeStyle = col;
    for (let i = 1; i < P.length; i++) {
      g.lineWidth = lerp(w0, w1, (i - 1) / (P.length - 1));
      g.beginPath();
      g.moveTo(P[i - 1][0], P[i - 1][1]);
      g.lineTo(P[i][0], P[i][1]);
      g.stroke();
    }
  };
  const cell = (i, mw, mh, fn) => {
    hw = mw / 2;
    g.save();
    g.beginPath();
    g.rect(i * W + 3, 0, W - 6, H);
    g.clip();
    g.setTransform(W / mw, 0, 0, -H / mh, (i + 0.5) * W, H);
    g.globalCompositeOperation = 'lighten';
    fn();
    g.restore();
  };
  /* 从 b 点以角 a（对竖直）走 len 米，渐渐扳到 a1 */
  const walk = (b, a, a1, len, n, wob) => {
    const P = [b.slice()];
    let x = b[0],
      y = b[1];
    for (let i = 1; i <= n; i++) {
      let t = lerp(a, a1, i / n) + R.g() * wob;
      if (Math.abs(x) > hw * 0.84 && x * t > 0) t *= -0.1;
      x += (Math.sin(t) * len) / n;
      y += (Math.cos(t) * len) / n;
      P.push([x, y]);
    }
    return P;
  };
  const bud = (P, f, s, l) => {
    const b = P[Math.min(P.length - 1, Math.round(f * (P.length - 1)))];
    g.strokeStyle = '#0f0';
    g.lineWidth = 0.013;
    const t = s * R.r(0.4, 0.9);
    g.beginPath();
    g.moveTo(b[0], b[1]);
    g.lineTo(b[0] + Math.sin(t) * l, b[1] + Math.cos(t) * l);
    g.stroke();
  };
  /* 从 b 沿角 a 直走到扇面的边，路上再分杈；越分越细，角度越贴着外沿的方向 */
  const FL = 1.95;
  const fan = (forks, buds) => () => {
    const go = (b, a, w, dep, lim) => {
      const L = FL * R.r(0.9, 1.0),
        c = Math.sin(a) * b[0] + Math.cos(a) * b[1],
        len = -c + Math.sqrt(Math.max(0.01, c * c + L * L - b[0] * b[0] - b[1] * b[1])),
        P = walk(b, a, a + R.g() * 0.05, len, 12, 0.045);
      line(P, w, Math.max(0.0036, w * 0.36));
      for (let m = 0; m < buds; m++) bud(P, R.r(0.35, 1), R.sgn(), R.r(0.05, 0.09));
      if (dep > 2) return;
      const n = [forks, 3, 1][dep];
      for (let i = 0; i < n; i++) {
        const f = lerp(dep ? 0.18 : 0.04, dep ? 0.62 : 0.72, (i + R.r(0.15, 0.85)) / n),
          s = dep === 0 ? (i & 1 ? 1 : -1) : i & 1 ? -Math.sign(a) || 1 : Math.sign(a) || -1,
          na = clamp(a + s * R.r(0.13, 0.27), -lim, lim);
        go(P[Math.max(1, Math.round(f * 12))], na, w * 0.62, dep + 1, lim);
      }
    };
    go([0, 0], R.g() * 0.03, 0.0185, 0, 0.36);
  };
  /* 蟹爪：主枝曲折，旁枝一左一右、往外一弯，梢上三两短钩 */
  const claw = () => {
    const L = 1.02,
      M = [[0, 0]];
    let x = 0,
      y = 0;
    for (let i = 0; i < 6; i++) {
      const a = (i & 1 ? 1 : -1) * R.r(0.2, 0.42) - x * 1.4;
      for (let k = 0; k < 3; k++) {
        x += (Math.sin(a) * L) / 18;
        y += (Math.cos(a) * L) / 18;
        M.push([x, y]);
      }
    }
    line(M, 0.022, 0.009);
    const hook = (p, a, l, w) => {
      const s = Math.sign(a) || 1,
        P = walk(p, a, a + s * R.r(0.5, 1.1), l, 6, 0.1);
      line(P, w, w * 0.45);
      return P;
    };
    for (let i = 1; i <= 8; i++) {
      const b = M[Math.min(18, Math.round(i * 2.15))],
        s = i & 1 ? 1 : -1,
        l = R.r(0.2, 0.33) * (1.15 - i * 0.05),
        P = hook(b, s * R.r(0.5, 0.95), l, 0.0135);
      for (let k = 0; k < 4; k++) hook(P[2 + k], s * (k & 1 ? R.r(-0.5, 0.1) : R.r(1.0, 1.7)), l * R.r(0.24, 0.42), 0.0085);
    }
    for (const a of [-0.9, -0.3, 0.4, 1.0]) hook(M[18], a, R.r(0.08, 0.14), 0.009);
  };
  /* 垂条：三根一把，从一处生出、渐渐分开，两边对着长细叶 */
  const strand = () => {
    for (const dx of [-0.1, 0.005, 0.105]) {
      const M = walk([0, 0], 0, 0, R.r(4.1, 4.92), 40, 0.035).map(p => [p[0] * 0.45 + dx * sstep(0, 1.1, p[1]), p[1]]);
      line(M, 0.0095, 0.005);
      for (let i = 1; i < 52; i++) {
        if (R.chance(0.24)) continue;
        const b = M[Math.min(40, Math.round((i / 52) * 40))],
          s = i & 1 ? 1 : -1,
          l = R.r(0.08, 0.15);
        g.fillStyle = R.chance(0.25) ? '#f00' : '#0f0';
        const x1 = b[0] + s * l * 0.5,
          y1 = b[1] + l,
          nx = -l * 0.1,
          ny = s * l * 0.06;
        g.beginPath();
        g.moveTo(b[0], b[1]);
        g.quadraticCurveTo((b[0] + x1) / 2 + nx, (b[1] + y1) / 2 + ny, x1, y1);
        g.quadraticCurveTo((b[0] + x1) / 2 - nx, (b[1] + y1) / 2 - ny, b[0], b[1]);
        g.fill();
      }
    }
  };
  for (let i = 0; i < 4; i++) cell(i, 1.24, 2, fan(6 + (i & 1), 0));
  cell(4, 0.86, 1.14, claw);
  cell(5, 0.86, 1.14, claw);
  cell(6, 0.34, 5, strand);
  cell(7, 1.24, 2, fan(6, 1));
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  return t;
}

/* 招牌字集：一张 2048×1024 的画布，按格子排 */
const Signs = {
  W: 2048,
  H: 1024,
  list: [],
  x: 4,
  y: 4,
  rh: 0,
  map: {},
  used: 0,
  /* style: board 木牌白地黑字竖写 / hboard 横额 / dark 黑地 / red 褪了色的红字牌 / flag 布招 / stripe 三道青条的宽酒旗 / lamp 灯箱 / paper 字纸 / seal 白牌上一方看不清的印记 / script 写满小字的书屏 */
  get(text, style = 'board', wpx = 0, hpx = 0) {
    if (style !== 'script') this.used++; // 书屏不算招牌
    const key = text + '|' + style;
    if (this.map[key]) return this.map[key];
    const n = text.length;
    let w, h;
    const horiz = style === 'hboard' || style === 'hdark';
    const u = 46;
    const cols = text.split('|');
    if (style === 'stripe') {
      w = 200;
      h = 300;
    } else if (style === 'seal') {
      w = 64;
      h = 176;
    } else if (style === 'script') {
      w = 430;
      h = 200;
    } else if (cols.length > 1) {
      w = cols.length * u + 22;
      h = Math.max(...cols.map(c => c.length)) * u + 26;
    } else if (horiz) {
      w = wpx || n * u + 26;
      h = hpx || u + 20;
    } else {
      w = wpx || u + 20;
      h = hpx || n * u + 28;
    }
    if (this.x + w + 4 > this.W) {
      this.x = 4;
      this.y += this.rh + 6;
      this.rh = 0;
    }
    const r = { x: this.x, y: this.y, w, h, text, style };
    this.x += w + 6;
    this.rh = Math.max(this.rh, h);
    this.list.push(r);
    if (this.y + h > this.H) console.warn('招牌字集已满', text);
    r.uv = [r.x / this.W, 1 - (r.y + r.h) / this.H, (r.x + r.w) / this.W, 1 - r.y / this.H];
    r.asp = w / h;
    return (this.map[key] = r);
  },
  texture() {
    const c = mkCanvas(this.W, this.H),
      g = c.getContext('2d');
    g.fillStyle = '#d8c6a2';
    g.fillRect(0, 0, this.W, this.H);
    const F = '"QMKai","LXGW WenKai GB","KaiTi","STKaiti",serif';
    const R = new RNG(77);
    for (const r of this.list) {
      const dark = r.style === 'dark' || r.style === 'hdark',
        flag = r.style === 'flag',
        lamp = r.style === 'lamp',
        red = r.style === 'red',
        horiz = r.style === 'hboard' || r.style === 'hdark',
        n1 = r.text.length;
      g.save();
      g.beginPath();
      g.rect(r.x - 3, r.y - 3, r.w + 6, r.h + 6);
      g.clip();
      g.fillStyle = dark ? '#4a3a2c' : red ? '#5a4334' : lamp ? '#ecdcb6' : flag ? '#e2d3ae' : r.style === 'stripe' ? '#d9c69c' : '#e6d5ae';
      g.fillRect(r.x - 3, r.y - 3, r.w + 6, r.h + 6);
      for (let i = 0; i < 60; i++) {
        g.fillStyle = `rgba(70,48,28,${R.r(0, 0.08)})`;
        g.fillRect(r.x + R.f() * r.w, r.y + R.f() * r.h, R.r(2, 26), R.r(1, 3));
      }
      if (r.style === 'seal') {
        g.strokeStyle = 'rgba(74,48,28,.8)';
        g.lineWidth = 3;
        g.strokeRect(r.x + 1.5, r.y + 1.5, r.w - 3, r.h - 3);
        g.lineWidth = 2.4;
        g.strokeRect(r.x + 17, r.y + 46, r.w - 34, 54);
        g.lineCap = 'round';
        for (let i = 0; i < 9; i++) {
          const a = r.x + R.r(23, r.w - 25),
            b = r.y + R.r(53, 92);
          g.lineWidth = R.r(1.2, 2.6);
          g.beginPath();
          g.moveTo(a, b);
          i & 1 ? g.lineTo(a + R.r(4, 11), b + R.r(-2, 2)) : g.lineTo(a + R.r(-2, 2), b + R.r(5, 14));
          g.stroke();
        }
        g.fillStyle = 'rgba(60,40,24,.85)';
        g.fillRect(r.x + r.w / 2 - 3, r.y + 126, 5, 5);
        g.restore();
        continue;
      }
      if (r.style === 'script') {
        // 分图 16 大宅厅堂里那架书屏：竖行小字写得满满的，画上就认不出，这里也只画笔意
        g.lineCap = 'round';
        const T = [
          '0 -1 .2 -.7,-.5 -.5 .5 -.5,0 -.5 0 .9,-.1 0 -1 .7,.1 -.2 1 .8,.7 -.3 .2 .1',
          '-.7 -.9 -.7 .9,.7 -.9 .7 .9,-.7 -.9 .7 -.9,-.6 -.3 .6 -.3,-.6 .25 .6 .25,-.7 .85 .7 .85',
          '-.6 -1 -1 -.1,-.75 -.4 -.75 1,-.2 -.7 1 -.75,-.1 -.2 .9 -.25,.4 -1 .4 .3,-.1 .3 -.1 .9,-.1 .3 .8 .3,.8 .3 .8 .9,-.1 .9 .8 .9',
          '-.9 -.6 .9 -.65,-.4 -1 -.4 -.4,.4 -1 .4 -.4,0 -.5 -.9 .3,-.5 .1 .5 .1,-.5 .1 -.5 .9,.5 .1 .5 .9,-.5 .9 .5 .9,-.5 .5 .5 .5',
          '0 -1 0 .9,-.8 -.4 .8 -.45,-1 .9 1 .85,-.6 .2 .6 .15',
          '-.1 -1 .1 -.75,-.8 -.5 .8 -.55,.6 -.5 -.6 .5,-.9 .4 -.4 .8,-.4 .8 1 .9',
          '0 -1 0 1,-.7 -.4 -.2 -.1,-.2 -.1 -.9 .7,.7 -.6 .2 -.1,.15 -.1 1 .8',
          '-.9 -.5 .9 -.55,0 -1 -.9 .9,0 -.3 .9 .8,-.4 .2 .4 .15,0 .2 0 .9',
          '-.9 -.7 -.2 -.75,-.55 -1 -.55 .9,-.95 .3 -.2 0,.1 -.8 .9 -.85,.5 -.8 .1 .2,.1 -.1 .9 -.1,.8 -.1 0 .9,.2 .2 1 .9',
          '-.8 -.8 .8 -.85,-.6 -.3 .6 -.35,-1 .15 1 .1,-.1 .1 -.7 .8,-.7 .8 .7 .7,.4 .4 .9 1',
          '-.3 -1 -.9 -.4,-.8 -.4 -.2 -.45,-.5 -.4 -.5 .9,-.9 .1 -.1 .05,.1 -.9 .1 .6,.1 -.9 .9 -.9,.9 -.9 .9 .9,.2 -.4 .8 -.4,.2 .1 .8 .1',
          '0 -1 -.9 -.2,0 -.95 .9 -.2,-.5 -.1 .5 -.15,0 -.1 0 .9,-.7 .35 .7 .3,-.9 .9 .9 .85'
        ].map(t => t.split(',').map(q => q.split(' ').map(Number)));
        for (let i = 0; i < 16; i++)
          for (let k = 0; k < 7; k++) {
            const X = r.x + 20 + i * 26,
              Y = r.y + 17 + k * 27.6 + R.r(-1, 1),
              a = R.r(6.6, 8.4);
            for (const [x0, y0, x1, y1] of R.pick(T)) {
              const j = () => R.r(-0.7, 0.7),
                p = [X + x0 * a + j(), Y + y0 * 8.6 + j(), X + x1 * a + j(), Y + y1 * 8.6 + j()];
              g.strokeStyle = `rgba(52,36,23,${R.r(0.7, 0.95)})`;
              g.lineWidth = R.r(1, 1.9);
              g.beginPath();
              g.moveTo(p[0], p[1]);
              g.quadraticCurveTo((p[0] + p[2]) / 2 + j(), (p[1] + p[3]) / 2 - 0.7, p[2], p[3]);
              g.stroke();
            }
          }
        g.restore();
        continue;
      }
      if (r.style === 'stripe') {
        const X = r.x + r.w / 2,
          Y = r.y + r.h / 2,
          s = 37;
        g.fillStyle = 'rgba(80,82,80,.93)';
        for (const [a, b] of [
          [-3, 0.17],
          [0.4, 0.6],
          [0.83, 1.02]
        ])
          g.fillRect(a < 0 ? r.x - 3 : r.x + a * r.w, r.y - 3, (b - Math.max(a, 0)) * r.w + 3, r.h + 6);
        g.fillStyle = '#ddcba2';
        if (n1) g.fillRect(X - 21, Y - s * n1 * 0.5 - 7, 42, s * n1 + 14);
        g.fillStyle = '#2a1d12';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.font = `${s}px ${F}`;
        for (let i = 0; i < n1; i++) g.fillText(r.text[i], X, Y + (i - (n1 - 1) / 2) * s);
        g.restore();
        continue;
      }
      if (flag) {
        g.fillStyle = 'rgba(86,92,92,.92)';
        const k = r.w / 5;
        g.fillRect(r.x - 3, r.y - 3, k + 3, r.h + 6);
        g.fillRect(r.x + r.w - k, r.y - 3, k + 3, r.h + 6);
      } else if (r.style !== 'paper') {
        g.strokeStyle = dark ? 'rgba(214,188,140,.85)' : 'rgba(74,48,28,.9)';
        g.lineWidth = 4;
        g.strokeRect(r.x + 2, r.y + 2, r.w - 4, r.h - 4);
        g.lineWidth = 1.5;
        g.strokeRect(r.x + 7, r.y + 7, r.w - 14, r.h - 14);
      }
      g.fillStyle = dark ? '#ead6a8' : red ? '#b4462c' : '#2a1d12';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      const n = r.text.length;
      if (red) {
        // 分图 15 上缘那块红字立牌，字迹漫漶认不出，只画残存的笔痕，不替它编字
        const s = (r.h - 26) / n,
          q = Math.min(s, r.w - 18) * 0.42;
        g.lineCap = 'round';
        for (let i = 0; i < n; i++)
          for (let k = 0; k < 8; k++) {
            const X = r.x + r.w / 2,
              Y = r.y + 13 + (i + 0.5) * s,
              a = (k / 7 - 0.5) * 2 * q * R.r(0.75, 1.05),
              b0 = -q * R.r(0.25, 1),
              b1 = q * R.r(0.25, 1);
            g.strokeStyle = `rgba(196,74,46,${R.r(0.2, 0.8)})`;
            g.lineWidth = R.r(2, 4.4);
            g.beginPath();
            if (k & 1) {
              g.moveTo(X + a, Y + b0);
              g.lineTo(X + a + R.r(-3, 3), Y + b1);
            } else {
              g.moveTo(X + b0, Y + a);
              g.lineTo(X + b1, Y + a + R.r(-4, 1));
            }
            g.stroke();
          }
        for (let i = 0; i < 80; i++) {
          g.fillStyle = `rgba(90,67,52,${R.r(0.3, 0.9)})`;
          g.fillRect(r.x + 9 + R.f() * (r.w - 22), r.y + 9 + R.f() * (r.h - 22), R.r(2, 9), R.r(1, 3.4));
        }
      } else if (n) {
        const cols = r.text.split('|');
        if (cols.length > 1) {
          const s = (r.w - 22) / cols.length;
          g.font = `${s * 0.96}px ${F}`;
          cols.forEach((t, k) => {
            for (let i = 0; i < t.length; i++)
              g.fillText(t[i], r.x + r.w - 11 - s * (k + 0.5), r.y + r.h / 2 + (i - (t.length - 1) / 2) * s * 1.02);
          });
        } else if (horiz) {
          const s = Math.min((r.w - 18) / n, r.h - 14);
          g.font = `${s * 0.94}px ${F}`;
          for (let i = 0; i < n; i++) g.fillText(r.text[i], r.x + r.w / 2 + (i - (n - 1) / 2) * s * -1, r.y + r.h / 2 + 1);
        } // 横额自右向左
        else {
          const s = Math.min((r.h - 20) / n, r.w - 14);
          g.font = `${s * 0.94}px ${F}`;
          for (let i = 0; i < n; i++)
            g.fillText(r.text[i], r.x + r.w / 2, r.y + r.h / 2 + (i - (n - 1) / 2) * Math.min(s * 1.06, (r.h - 16) / n));
        }
      }
      g.restore();
    }
    this.canvas = c;
    const t = new THREE.CanvasTexture(c);
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true;
    t.anisotropy = 4;
    return t;
  }
};
