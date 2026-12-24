// 3D 盆栽の生成と和室（床の間）シーン（three.js）
// 座標系：Y が上、+Z が鑑賞者側。各盆栽はローカル +Z を「正面」として作る。
import * as THREE from 'three';
import { RoomEnvironment } from './vendor/addons/environments/RoomEnvironment.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const rand = (a, b) => a + Math.random() * (b - a);
// 同じ盆栽をもう一度作れるよう、作るあいだだけ Math.random を種つきの乱数に差し替える（広告を見てやり直すとき用）。
// 一度作れば使い回すテクスチャ類は、最初に作るときに種の乱数を消費しないよう元の乱数で作る
const NATIVE_RANDOM = Math.random;
function unseeded(fn) { const r = Math.random; Math.random = NATIVE_RANDOM; try { return fn(); } finally { Math.random = r; } }
export function withSeed(seed, fn) {
  let a = seed >>> 0;
  const r = Math.random;
  Math.random = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  try { return fn(); } finally { Math.random = r; }
}
const pick = a => a[Math.floor(Math.random() * a.length)];
const TAU = Math.PI * 2;
const UP = V(0, 1, 0);

// ================= 手続き生成テクスチャ =================
function ctex(w, h, draw, o = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  if (o.srgb !== false) t.colorSpace = THREE.SRGBColorSpace;
  const wrap = o.clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  t.wrapS = t.wrapT = wrap; t.anisotropy = 8;
  return t;
}
function speckle(g, w, h, cols, n, sw, sh, alpha = [0.2, 0.6]) {
  for (let i = 0; i < n; i++) {
    g.globalAlpha = rand(...alpha); g.fillStyle = pick(cols);
    g.fillRect(rand(0, w), rand(0, h), rand(...sw), rand(...sh));
  }
  g.globalAlpha = 1;
}
const grey = l => `hsl(0,0%,${Math.max(0, Math.min(100, l))}%)`;
// 端をまたぐ図形は反対側にも描いて、継ぎ目なく繰り返せるようにする
function wrapped(w, h, x, y, ew, eh, fn) {
  for (const ox of [0, -w, w]) for (const oy of [0, -h, h]) {
    if (x + ox + ew < 0 || x + ox > w || y + oy + eh < 0 || y + oy > h) continue;
    fn(x + ox, y + oy);
  }
}
// 樹皮片（x 方向に長い不定形の板）を敷き詰める
function plates(g, w, h, n, o) {
  for (let i = 0; i < n; i++) {
    const pw = rand(...o.pw), ph = rand(...o.ph), x = rand(0, w), y = rand(0, h);
    const hue = rand(...o.hue), sat = rand(...o.sat), l = rand(...o.l);
    const jag = Array.from({ length: 12 }, () => [rand(0.78, 1.05), rand(0.7, 1.05)]);
    wrapped(w, h, x, y, pw, ph, (X, Y) => {
      g.beginPath();
      jag.forEach(([jx, jy], k) => { const a = k / 12 * TAU, px = X + pw / 2 + Math.cos(a) * pw / 2 * jx, py = Y + ph / 2 + Math.sin(a) * ph / 2 * jy; k ? g.lineTo(px, py) : g.moveTo(px, py); });
      g.closePath();
      const gr = g.createLinearGradient(X, Y, X, Y + ph);
      gr.addColorStop(0, `hsl(${hue},${sat}%,${l + o.edge}%)`); gr.addColorStop(0.45, `hsl(${hue},${sat}%,${l}%)`); gr.addColorStop(1, `hsl(${hue},${sat}%,${l - o.edge}%)`);
      g.fillStyle = gr; g.fill();
      if (o.crack) { g.strokeStyle = `hsla(${hue},${sat}%,${l - 14}%,.6)`; g.lineWidth = 1; g.beginPath(); g.moveTo(X + pw * 0.15, Y + ph * rand(0.3, 0.7)); g.lineTo(X + pw * 0.85, Y + ph * rand(0.3, 0.7)); g.stroke(); }
    });
  }
}
// 色テクスチャの明るさを高さとみなして法線マップを作る
const NMAP = {};
function nmap(name, k = 2.5) {
  const key = name + k;
  if (NMAP[key]) return NMAP[key];
  const src = tex(name).image, w = src.width, h = src.height;
  const d = src.getContext('2d').getImageData(0, 0, w, h).data;
  const L = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) L[i] = (d[i * 4] * 0.3 + d[i * 4 + 1] * 0.55 + d[i * 4 + 2] * 0.15) / 255;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'), out = g.createImageData(w, h), o = out.data;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const xl = (x - 1 + w) % w, xr = (x + 1) % w, yu = (y - 1 + h) % h, yd = (y + 1) % h;
    let nx = -(L[y * w + xr] - L[y * w + xl]) * k, ny = (L[yd * w + x] - L[yu * w + x]) * k, nz = 1;
    const il = 1 / Math.hypot(nx, ny, nz), j = (y * w + x) * 4;
    o[j] = (nx * il * 0.5 + 0.5) * 255; o[j + 1] = (ny * il * 0.5 + 0.5) * 255; o[j + 2] = (nz * il * 0.5 + 0.5) * 255; o[j + 3] = 255;
  }
  g.putImageData(out, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = tex(name).wrapS; t.wrapT = tex(name).wrapT; t.anisotropy = 8;
  return (NMAP[key] = t);
}

const MAKERS = {
  // ---- 樹皮（x 方向が幹の長さ方向）----
  pine: () => ctex(1024, 512, (g, w, h) => { // 黒松：厚い亀甲状の樹皮片と深い割れ目
    g.fillStyle = '#100b08'; g.fillRect(0, 0, w, h);
    plates(g, w, h, 1100, { pw: [50, 150], ph: [16, 44], hue: [18, 30], sat: [8, 20], l: [20, 36], edge: 9, crack: true });
    plates(g, w, h, 300, { pw: [20, 60], ph: [8, 18], hue: [20, 30], sat: [6, 14], l: [34, 46], edge: 6 });
    speckle(g, w, h, ['#6d7262', '#8b8c7a', '#5b6650'], 260, [2, 10], [2, 8], [0.12, 0.3]); // 地衣
  }),
  redpine: () => ctex(1024, 512, (g, w, h) => { // 赤松：赤褐色で薄く剥がれる
    g.fillStyle = '#2a140b'; g.fillRect(0, 0, w, h);
    plates(g, w, h, 900, { pw: [40, 120], ph: [12, 34], hue: [16, 26], sat: [18, 32], l: [22, 36], edge: 8, crack: true });
    plates(g, w, h, 1500, { pw: [30, 90], ph: [8, 22], hue: [12, 20], sat: [38, 50], l: [30, 42], edge: 6 });
  }),
  shimpaku: () => ctex(512, 256, (g, w, h) => {
    g.fillStyle = '#5a3020'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) { // 縦に裂ける繊維状の樹皮
      g.strokeStyle = `hsl(${rand(12, 24)},${rand(35, 55)}%,${rand(18, 40)}%)`; g.lineWidth = rand(1, 4); g.globalAlpha = 0.8;
      const y = rand(0, h); g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * .3, y + rand(-14, 14), w * .7, y + rand(-14, 14), w, y + rand(-6, 6)); g.stroke();
    }
    g.globalAlpha = 1;
    for (let x = 0; x < w; x += 1) { // 舎利：白く枯れた部分が螺旋状に走る
      const c = h * 0.3 + Math.sin(x / w * TAU) * h * 0.16, bw = h * (0.2 + 0.06 * Math.sin(x / 23));
      const gr = g.createLinearGradient(0, c - bw / 2, 0, c + bw / 2);
      gr.addColorStop(0, '#8d8070'); gr.addColorStop(0.2, '#e8e1d3'); gr.addColorStop(0.6, '#f3eee4'); gr.addColorStop(1, '#9a8c78');
      g.fillStyle = gr; g.fillRect(x, c - bw / 2, 1.5, bw);
    }
    for (let i = 0; i < 160; i++) { g.strokeStyle = 'rgba(110,95,80,.45)'; g.lineWidth = 1; const y = rand(0, h); g.beginPath(); g.moveTo(rand(0, w), y); g.lineTo(rand(0, w), y + rand(-3, 3)); g.stroke(); }
  }),
  maple: () => ctex(1024, 512, (g, w, h) => { // 紅葉：灰緑の滑らかな樹皮と皮目
    g.fillStyle = '#6f6a60'; g.fillRect(0, 0, w, h);
    speckle(g, w, h, ['#827c70', '#5f5a50', '#8d887a', '#6e6e58', '#76806a'], 2600, [6, 40], [3, 10], [0.2, 0.5]);
    speckle(g, w, h, ['#3e3a34'], 500, [1, 2], [4, 9], [0.4, 0.7]);
    speckle(g, w, h, ['#a8a290'], 300, [1, 2], [3, 7], [0.3, 0.6]);
  }),
  smooth: () => ctex(1024, 512, (g, w, h) => { // 皐月：細かく剥がれる茶褐色
    g.fillStyle = '#3e2c22'; g.fillRect(0, 0, w, h);
    plates(g, w, h, 1800, { pw: [24, 90], ph: [6, 16], hue: [18, 26], sat: [20, 28], l: [28, 36], edge: 3 });
  }),
  jin: () => ctex(256, 128, (g, w, h) => {
    g.fillStyle = '#e9e3d6'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 80; i++) { g.strokeStyle = `rgba(120,105,85,${rand(0.2, 0.5)})`; g.lineWidth = rand(0.5, 2); const y = rand(0, h); g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * .4, y + rand(-8, 8), w * .6, y + rand(-8, 8), w, y); g.stroke(); }
  }),
  // ---- 葉カード（白〜灰で描き、インスタンス色で着色する）----
  needle: () => ctex(256, 256, (g, w, h) => {
    const cx = 128, by = 250;
    for (let i = 0; i < 110; i++) {
      const a = -Math.PI / 2 + (Math.random() + Math.random() - 1) * 0.95, L = rand(140, 240), bend = rand(-0.2, 0.2);
      g.strokeStyle = grey(30 + (i / 110) * 55 + rand(-8, 8)); g.lineWidth = rand(1.6, 2.8); g.lineCap = 'round';
      g.beginPath(); g.moveTo(cx + rand(-5, 5), by);
      g.quadraticCurveTo(cx + Math.cos(a + bend) * L * 0.5, by + Math.sin(a + bend) * L * 0.5, cx + Math.cos(a) * L, by + Math.sin(a) * L); g.stroke();
    }
    g.fillStyle = grey(22); g.beginPath(); g.ellipse(cx, by - 12, 7, 16, 0, 0, TAU); g.fill();
  }, { clamp: true }),
  needle5: () => ctex(256, 256, (g, w, h) => {
    const cx = 128, by = 250;
    for (let i = 0; i < 150; i++) {
      const a = -Math.PI / 2 + (Math.random() + Math.random() - 1) * 1.2, L = rand(80, 160), bend = rand(-0.25, 0.25);
      g.strokeStyle = grey(35 + (i / 150) * 50 + rand(-8, 8)); g.lineWidth = rand(1.1, 2); g.lineCap = 'round';
      g.beginPath(); g.moveTo(cx + rand(-8, 8), by);
      g.quadraticCurveTo(cx + Math.cos(a + bend) * L * 0.5, by + Math.sin(a + bend) * L * 0.5, cx + Math.cos(a) * L, by + Math.sin(a) * L); g.stroke();
    }
  }, { clamp: true }),
  spray: () => ctex(256, 256, (g, w, h) => { // 真柏の鱗状葉
    const spray = (x, y, a, len, r0, depth, lum) => {
      const steps = Math.max(3, Math.floor(len / 4.5));
      for (let i = 0; i < steps; i++) {
        const t = i / steps, px = x + Math.cos(a) * len * t, py = y + Math.sin(a) * len * t, r = r0 * (1 - t * 0.65);
        g.fillStyle = grey(lum + rand(-12, 18)); g.beginPath(); g.ellipse(px + rand(-1, 1), py + rand(-1, 1), r, r * 0.7, a, 0, TAU); g.fill();
        if (depth > 0 && i > 1 && i % 3 === 0) { const side = (i / 3) % 2 ? 1 : -1; spray(px, py, a + side * rand(0.5, 0.85), len * (1 - t) * 0.62, r * 0.85, depth - 1, lum); }
      }
    };
    spray(128, 252, -Math.PI / 2, 236, 12, 3, 38);
    spray(128, 248, -Math.PI / 2, 230, 9, 3, 62);
  }, { clamp: true }),
  maplecard: () => ctex(256, 256, (g, w, h) => {
    const cx = 128, cy = 128, lobes = 7;
    g.save(); g.beginPath();
    for (let k = 0; k <= 240; k++) {
      const th = k / 240 * TAU;
      let r = 108 * (0.42 + 0.58 * Math.pow(Math.abs(Math.cos(th * lobes / 2 + Math.PI / 2)), 0.55)) * (1 + 0.035 * Math.sin(th * 70));
      r *= 1 - 0.6 * Math.pow(Math.max(0, Math.sin(th)), 8);
      const x = cx + Math.cos(th) * r, y = cy + Math.sin(th) * r * 0.95;
      k ? g.lineTo(x, y) : g.moveTo(x, y);
    }
    g.closePath();
    const gr = g.createRadialGradient(cx, cy + 10, 5, cx, cy, 110); gr.addColorStop(0, grey(95)); gr.addColorStop(1, grey(70));
    g.fillStyle = gr; g.fill(); g.clip();
    g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 2;
    for (let m = 0; m < lobes; m++) { const th = -Math.PI / 2 + (m - 3) * TAU / lobes * 0.92; g.beginPath(); g.moveTo(cx, cy + 12); g.lineTo(cx + Math.cos(th) * 105, cy + Math.sin(th) * 100); g.stroke(); }
    g.restore();
    g.strokeStyle = grey(45); g.lineWidth = 3; g.beginPath(); g.moveTo(cx, cy + 12); g.lineTo(cx, 250); g.stroke();
  }, { clamp: true }),
  rosette: () => ctex(256, 256, (g, w, h) => { // 皐月の葉の輪生
    for (let i = 0; i < 9; i++) {
      const a = i / 9 * TAU + rand(-0.2, 0.2), d = rand(50, 70);
      g.save(); g.translate(128 + Math.cos(a) * d, 128 + Math.sin(a) * d); g.rotate(a);
      const gr = g.createLinearGradient(0, -20, 0, 20); gr.addColorStop(0, grey(rand(40, 55))); gr.addColorStop(0.5, grey(rand(70, 85))); gr.addColorStop(1, grey(rand(35, 50)));
      g.fillStyle = gr; g.beginPath(); g.ellipse(0, 0, rand(48, 58), rand(17, 22), 0, 0, TAU); g.fill();
      g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-50, 0); g.lineTo(50, 0); g.stroke();
      g.restore();
    }
  }, { clamp: true }),
  flower: () => ctex(256, 256, (g, w, h) => {
    for (let i = 0; i < 5; i++) {
      const a = i / 5 * TAU - Math.PI / 2;
      g.save(); g.translate(128, 128); g.rotate(a);
      const gr = g.createRadialGradient(0, 40, 4, 0, 50, 70); gr.addColorStop(0, grey(100)); gr.addColorStop(1, grey(84));
      g.fillStyle = gr; g.beginPath(); g.ellipse(0, 58, 46, 62, 0, 0, TAU); g.fill();
      g.restore();
    }
    for (let i = 0; i < 26; i++) { g.fillStyle = grey(55); g.beginPath(); g.arc(128 + rand(-22, 22), 92 + rand(-14, 14), 2.5, 0, TAU); g.fill(); } // 上弁の斑点
    g.strokeStyle = grey(96); g.lineWidth = 2; for (let i = 0; i < 6; i++) { const a = rand(0, TAU); g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + Math.cos(a) * 50, 128 + Math.sin(a) * 50); g.stroke(); }
  }, { clamp: true }),
  // ---- 鉢・土 ----
  glaze: () => ctex(256, 256, (g, w, h) => {
    g.fillStyle = grey(92); g.fillRect(0, 0, w, h);
    speckle(g, w, h, [grey(80), grey(100), grey(86)], 1600, [2, 12], [2, 12], [0.15, 0.4]);
    speckle(g, w, h, [grey(55)], 120, [1, 2], [1, 2], [0.5, 0.9]);
  }),
  glazeDrip: () => ctex(512, 512, (g, w, h) => { // 釉の流れ（上から下へ垂れる筋）
    g.fillStyle = grey(86); g.fillRect(0, 0, w, h);
    speckle(g, w, h, [grey(78), grey(94)], 2400, [3, 14], [3, 14], [0.12, 0.3]);
    for (let i = 0; i < 140; i++) {
      const x = rand(0, w), y0 = rand(-h * 0.2, h * 0.6), len = rand(40, 260), wd = rand(2, 9), l = rand(70, 98);
      const gr = g.createLinearGradient(0, y0, 0, y0 + len); gr.addColorStop(0, `hsla(0,0%,${l}%,0)`); gr.addColorStop(0.3, `hsla(0,0%,${l}%,.5)`); gr.addColorStop(1, `hsla(0,0%,${l - 10}%,.7)`);
      g.fillStyle = gr; wrapped(w, h, x - wd, y0, wd * 2, len + wd, (X, Y) => { g.beginPath(); g.roundRect(X, Y, wd, len, wd / 2); g.fill(); g.beginPath(); g.arc(X + wd / 2, Y + len, wd * 0.8, 0, TAU); g.fill(); });
    }
    speckle(g, w, h, [grey(50)], 160, [1, 2], [1, 2], [0.4, 0.8]); // 鉄粉
  }),
  crackle: () => ctex(512, 512, (g, w, h) => { // 貫入（釉の細かなひび）
    g.fillStyle = grey(90); g.fillRect(0, 0, w, h);
    speckle(g, w, h, [grey(84), grey(96)], 2000, [4, 16], [4, 16], [0.15, 0.3]);
    for (let i = 0; i < 260; i++) {
      let x = rand(0, w), y = rand(0, h), a = rand(0, TAU);
      g.strokeStyle = `hsla(30,20%,${rand(30, 55)}%,${rand(0.25, 0.6)})`; g.lineWidth = rand(0.5, 1.4);
      g.beginPath(); g.moveTo(x, y);
      for (let k = 0; k < 6; k++) { a += rand(-0.7, 0.7); x += Math.cos(a) * rand(8, 26); y += Math.sin(a) * rand(8, 26); g.lineTo(x, y); }
      g.stroke();
    }
  }),
  namako: () => ctex(512, 512, (g, w, h) => { // なまこ釉風のまだら
    g.fillStyle = grey(80); g.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) {
      const x = rand(0, w), y = rand(0, h), r = rand(10, 50), l = rand(70, 100);
      wrapped(w, h, x - r, y - r, r * 2, r * 3, (X, Y) => { const gr = g.createRadialGradient(X + r, Y + r, 1, X + r, Y + r * 1.4, r * 1.5); gr.addColorStop(0, `hsla(0,0%,${l}%,.55)`); gr.addColorStop(1, `hsla(0,0%,${l}%,0)`); g.fillStyle = gr; g.fillRect(X, Y, r * 2, r * 3); });
    }
  }),
  clay: () => ctex(256, 256, (g, w, h) => {
    g.fillStyle = grey(78); g.fillRect(0, 0, w, h);
    speckle(g, w, h, [grey(60), grey(92), grey(70), grey(100)], 6000, [1, 3], [1, 3], [0.3, 0.8]);
  }),
  soil: () => ctex(1024, 1024, (g, w, h) => { // 赤玉土の粒と苔
    g.fillStyle = '#2a1d13'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 26000; i++) {
      const x = rand(0, w), y = rand(0, h), r = rand(2, 5.5), l = rand(28, 48);
      wrapped(w, h, x - r, y - r, r * 2, r * 2, (X, Y) => {
        const gr = g.createRadialGradient(X + r * 0.7, Y + r * 0.6, r * 0.2, X + r, Y + r, r);
        gr.addColorStop(0, `hsl(${rand(20, 30)},${rand(35, 50)}%,${l + 10}%)`); gr.addColorStop(1, `hsl(22,40%,${l - 14}%)`);
        g.fillStyle = gr; g.beginPath(); g.arc(X + r, Y + r, r, 0, TAU); g.fill();
      });
    }
    for (let i = 0; i < 70; i++) { // 苔の群落
      const cx = rand(0, w), cy = rand(0, h), R = rand(30, 110);
      for (let k = 0; k < R * 22; k++) {
        const a = rand(0, TAU), d = R * Math.sqrt(Math.random()) * rand(0.6, 1), x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d;
        g.fillStyle = `hsla(${rand(75, 100)},${rand(35, 55)}%,${rand(14, 30)}%,${rand(0.6, 1)})`;
        wrapped(w, h, x, y, 4, 4, (X, Y) => { g.beginPath(); g.arc(X, Y, rand(1, 2.6), 0, TAU); g.fill(); });
      }
    }
  }),
  moss: () => ctex(256, 256, (g, w, h) => {
    g.fillStyle = '#3d3022'; g.fillRect(0, 0, w, h);
    speckle(g, w, h, ['#4f6b2a', '#6d8a35', '#3c5521', '#8aa04a', '#5f7a2e', '#a3b35a'], 3200, [2, 7], [2, 7], [0.6, 1]);
    speckle(g, w, h, ['#6b5a45', '#2a2016', '#8a7a60'], 400, [1, 4], [1, 4], [0.5, 0.9]);
  }),
  // ---- 和室 ----
  tatami: () => ctex(256, 512, (g, w, h) => {
    g.fillStyle = '#b5ab72'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 2.2) { g.fillStyle = `hsl(${rand(48, 58)},${rand(28, 40)}%,${rand(46, 62)}%)`; g.fillRect(0, y, w, 1.4); }
    for (let x = 0; x < w; x += 18) { g.fillStyle = 'rgba(70,60,30,.18)'; g.fillRect(x, 0, 1.2, h); }
    const heri = (x) => { g.fillStyle = '#20170f'; g.fillRect(x, 0, 16, h); g.fillStyle = 'rgba(160,130,80,.35)'; for (let y = 6; y < h; y += 12) g.fillRect(x + 4, y, 8, 4); };
    heri(0); heri(w - 16);
  }),
  keyaki: () => ctex(512, 256, (g, w, h) => {
    g.fillStyle = '#6b3e1f'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) {
      g.strokeStyle = `hsla(${rand(20, 30)},${rand(40, 60)}%,${rand(18, 40)}%,${rand(0.3, 0.7)})`; g.lineWidth = rand(0.6, 3);
      const y = rand(-20, h + 20), a = rand(4, 14), f = rand(0.006, 0.02);
      g.beginPath(); for (let x = 0; x <= w; x += 8) g.lineTo(x, y + Math.sin(x * f + i) * a); g.stroke();
    }
  }),
  hinoki: () => ctex(512, 256, (g, w, h) => {
    g.fillStyle = '#c9a77a'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) { g.strokeStyle = `rgba(140,100,60,${rand(0.15, 0.4)})`; g.lineWidth = rand(0.5, 2); const y = rand(0, h); g.beginPath(); for (let x = 0; x <= w; x += 16) g.lineTo(x, y + Math.sin(x * 0.01 + i) * 3); g.stroke(); }
  }),
  post: () => ctex(256, 512, (g, w, h) => { // 床柱（磨き丸太）
    g.fillStyle = '#b48a5c'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 60; i++) { g.strokeStyle = `rgba(110,70,35,${rand(0.15, 0.45)})`; g.lineWidth = rand(0.5, 3); const x = rand(0, w); g.beginPath(); for (let y = 0; y <= h; y += 16) g.lineTo(x + Math.sin(y * 0.012 + i) * 4, y); g.stroke(); }
    for (let i = 0; i < 4; i++) { const x = rand(20, w - 20), y = rand(40, h - 40); const gr = g.createRadialGradient(x, y, 1, x, y, 12); gr.addColorStop(0, '#4a2c14'); gr.addColorStop(1, 'rgba(74,44,20,0)'); g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, 8, 14, 0, 0, TAU); g.fill(); }
  }),
  juraku: () => ctex(512, 512, (g, w, h) => { // 聚楽壁
    g.fillStyle = '#a67f55'; g.fillRect(0, 0, w, h);
    speckle(g, w, h, ['#b48d62', '#95704a', '#c29d72', '#7e5d3c', '#d1b089'], 9000, [1, 3], [1, 3], [0.3, 0.8]);
    g.strokeStyle = 'rgba(230,200,150,.35)'; for (let i = 0; i < 700; i++) { const x = rand(0, w), y = rand(0, h), a = rand(0, TAU); g.lineWidth = 0.8; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 7, y + Math.sin(a) * 7); g.stroke(); }
  }),
  plaster: () => ctex(512, 512, (g, w, h) => {
    g.fillStyle = '#d9c8a6'; g.fillRect(0, 0, w, h);
    speckle(g, w, h, ['#cdbb97', '#e4d5b6', '#c4b18c'], 6000, [1, 3], [1, 3], [0.3, 0.7]);
  }),
  shoji: () => ctex(512, 512, (g, w, h) => {
    g.fillStyle = '#f6f0e2'; g.fillRect(0, 0, w, h);
    speckle(g, w, h, ['#ece4d0', '#fffaf0'], 2500, [1, 6], [1, 2], [0.3, 0.6]);
    g.fillStyle = '#6b4a2a';
    for (let x = 0; x <= w; x += w / 4) g.fillRect(x - 3, 0, 6, h);
    for (let y = 0; y <= h; y += h / 6) g.fillRect(0, y - 3, w, 6);
    g.fillRect(0, 0, w, 14); g.fillRect(0, h - 14, w, 14); g.fillRect(0, 0, 14, h); g.fillRect(w - 14, 0, 14, h);
  }),
  scroll: () => ctex(256, 768, (g, w, h) => { // 水墨山水の掛軸
    g.fillStyle = '#3c4a36'; g.fillRect(0, 0, w, h);
    speckle(g, w, h, ['#4a5a42', '#2e3a29', '#6a7a4c', '#8a7a40'], 1400, [2, 5], [2, 5], [0.3, 0.7]);
    g.fillStyle = '#a88f52'; g.fillRect(12, 110, w - 24, h - 210);
    const X = 22, Y = 128, PW = w - 44, PH = h - 246;
    g.fillStyle = '#efe6cf'; g.fillRect(X, Y, PW, PH);
    g.save(); g.beginPath(); g.rect(X, Y, PW, PH); g.clip();
    const mtn = (base, amp, col, blur) => {
      g.filter = `blur(${blur}px)`; g.fillStyle = col; g.beginPath(); g.moveTo(X, Y + PH);
      for (let x = 0; x <= PW; x += 4) g.lineTo(X + x, Y + base - amp * (0.5 + 0.5 * Math.sin(x * 0.03 + base)) * (0.6 + 0.4 * Math.sin(x * 0.011 + base * 0.1)));
      g.lineTo(X + PW, Y + PH); g.fill(); g.filter = 'none';
    };
    mtn(300, 150, 'rgba(60,55,50,.25)', 4);
    mtn(380, 120, 'rgba(40,36,32,.45)', 2);
    g.fillStyle = 'rgba(239,230,207,.85)'; g.fillRect(X, Y + 395, PW, 30); // 霞
    mtn(500, 110, 'rgba(25,22,20,.7)', 1);
    g.fillStyle = 'rgba(239,230,207,.8)'; g.fillRect(X, Y + 505, PW, 60);
    g.fillStyle = 'rgba(30,26,22,.8)'; g.fillRect(X + 120, Y + 520, 26, 3); g.fillRect(X + 132, Y + 510, 2, 10); // 小舟
    g.fillStyle = 'rgba(170,40,30,.75)'; g.beginPath(); g.arc(X + 150, Y + 90, 20, 0, TAU); g.fill();
    g.restore();
    g.fillStyle = '#1a1612'; g.font = '600 26px "Shippori Mincho","Hiragino Mincho ProN",serif'; g.textAlign = 'center';
    [...'正面を見よ'].forEach((ch, i) => g.fillText(ch, X + 30, Y + 50 + i * 30));
    g.fillStyle = '#b0281c'; g.fillRect(X + 22, Y + 210, 16, 16);
    g.fillStyle = '#c9b27a'; g.fillRect(w / 2 - 34, 0, 14, 110); g.fillRect(w / 2 + 20, 0, 14, 110); // 風帯
  })
};
const TEX = {};
const tex = name => TEX[name] || (TEX[name] = unseeded(MAKERS[name]));

// ---- 松の葉（樹種ごとに色付きで描く）----
// 付け根は褐色の葉鞘、葉は根元が濃く先へ行くほど明るい。中心の芽（みどり）は淡い褐色
function pineTex(h, s, l, five) {
  return ctex(512, 512, (g, w, h2) => {
    const H = h * 360, S = s * 100, L = l * 100, cx = 256, by = 508, top = 440;
    g.lineCap = 'round';
    const N = five ? 170 : 130;
    for (let i = 0; i < N; i++) {
      const t = Math.random(), sx = cx + rand(-3, 3), sy = by - (by - top) * t;
      const side = Math.random() < 0.5 ? -1 : 1;
      // 二本ずつ V 字に開く針葉が扇状に広がる
      const a = -Math.PI / 2 + side * (0.08 + Math.pow(Math.random(), 0.9) * (five ? 0.95 : 0.8));
      const len = (five ? rand(230, 330) : rand(300, 440)) * (1 - 0.25 * Math.abs(a + Math.PI / 2));
      const bend = rand(-0.1, 0.1) + side * 0.06, ex = sx + Math.cos(a) * len, ey = sy + Math.sin(a) * len;
      const shade = (i / N) * 12 - 6;
      const gr = g.createLinearGradient(sx, sy, ex, ey);
      gr.addColorStop(0, `hsl(${H + 10},${S * 0.6}%,${L * 0.5}%)`);
      gr.addColorStop(0.35, `hsl(${H},${S}%,${L + shade * 0.6}%)`);
      gr.addColorStop(0.85, `hsl(${H - 8},${S * 1.05}%,${L * 1.35 + shade}%)`);
      gr.addColorStop(1, `hsl(${H - 20},${S * 0.55}%,${L * 1.65}%)`);
      g.strokeStyle = gr; g.lineWidth = five ? rand(1.4, 2) : rand(1.8, 2.6);
      g.beginPath(); g.moveTo(sx, sy);
      g.quadraticCurveTo(sx + Math.cos(a + bend) * len * 0.5, sy + Math.sin(a + bend) * len * 0.5, ex, ey); g.stroke();
    }
    g.fillStyle = 'hsl(26,32%,24%)'; g.beginPath(); g.ellipse(cx, by - 30, 7, 34, 0, 0, TAU); g.fill(); // 葉鞘の付いた新梢
    const bg = g.createLinearGradient(cx, top + 10, cx, top - 70); bg.addColorStop(0, 'hsl(30,30%,40%)'); bg.addColorStop(1, 'hsl(40,30%,78%)');
    g.fillStyle = bg; g.beginPath(); g.ellipse(cx, top - 25, 7, 40, 0, 0, TAU); g.fill(); // 芽（みどり）
  }, { clamp: true });
}
const PINE_MAT = {};
function pineMat(key, sp) {
  return PINE_MAT[key] || (PINE_MAT[key] = swayify(new THREE.MeshStandardMaterial({ map: unseeded(() => pineTex(...sp.hsl, sp.card === 'needle5')), alphaTest: 0.45, roughness: 0.6, metalness: 0 })));
}

// ================= 樹種 =================
// card: 葉カードの種類, cs: カードの大きさ, cd: 面積あたりのカード数, fill: 内側を埋める塊の割合
export const SPECIES = {
  kuromatsu: { bark: 'pine', card: 'needle', mode: 'tuft', cs: 0.1, cd: 720, fill: 0.5, hsl: [0.3, 0.42, 0.24] },
  akamatsu: { bark: 'redpine', card: 'needle', mode: 'tuft', cs: 0.1, cd: 660, fill: 0.5, hsl: [0.26, 0.4, 0.3] },
  goyo: { bark: 'pine', card: 'needle5', mode: 'tuft', cs: 0.09, cd: 820, fill: 0.55, hsl: [0.38, 0.26, 0.3] },
  shimpaku: { bark: 'shimpaku', card: 'spray', mode: 'spray', cs: 0.085, cd: 1500, fill: 0.55, hsl: [0.25, 0.5, 0.2], jin: true },
  momiji: { bark: 'maple', card: 'maplecard', mode: 'leaf', cs: 0.075, cd: 900, fill: 0.15, colors: ['#c0271a', '#d8401c', '#e8661c', '#b81f1f', '#f0a028', '#d63a2a'], big: 1.12 },
  aomomiji: { bark: 'maple', card: 'maplecard', mode: 'leaf', cs: 0.075, cd: 900, fill: 0.15, colors: ['#4f8f2a', '#6aa83a', '#3f7a22', '#83b846', '#5c9a30', '#9cc455'], big: 1.12 },
  satsuki: { bark: 'smooth', card: 'rosette', mode: 'leaf', cs: 0.08, cd: 1100, fill: 0.5, hsl: [0.28, 0.55, 0.2], flowers: ['#ff5c9d', '#f7a1c4', '#ffffff', '#e8326c', '#ff8fb8'], big: 1.08 }
};
export const STYLE_SPECIES = {
  moyogi: ['kuromatsu', 'shimpaku', 'momiji', 'satsuki', 'goyo', 'aomomiji'],
  chokkan: ['kuromatsu', 'akamatsu', 'goyo'],
  shakan: ['kuromatsu', 'shimpaku', 'satsuki'],
  sokan: ['momiji', 'kuromatsu', 'goyo', 'aomomiji'],
  kabudachi: ['momiji', 'aomomiji', 'satsuki', 'shimpaku'],
  fukinagashi: ['kuromatsu', 'shimpaku', 'goyo'],
  neagari: ['kuromatsu', 'akamatsu', 'satsuki', 'aomomiji'],
  kengai: ['shimpaku', 'kuromatsu', 'satsuki'],
  hankengai: ['shimpaku', 'satsuki', 'goyo'],
  bunjin: ['akamatsu', 'shimpaku']
};

// ================= 葉カードのジオメトリ =================
// 両面の板。法線はすべて同じ向き（葉の塊の外向き）にして、塊として陰影がつくようにする
function cardGeo(planes, pivot, normal) {
  const pos = [], nor = [], uv = [];
  const y0 = pivot === 'bottom' ? 0 : -0.5, y1 = y0 + 1;
  const q = [[-0.5, y0, 0, 0, 0], [0.5, y0, 0, 1, 0], [0.5, y1, 0, 1, 1], [-0.5, y1, 0, 0, 1]];
  for (const rot of planes) {
    const c = Math.cos(rot), s = Math.sin(rot);
    const P = q.map(([x, y, z, u, v]) => [x * c + z * s, y, -x * s + z * c, u, v]);
    for (const tri of [[0, 1, 2], [0, 2, 3], [0, 2, 1], [0, 3, 2]]) for (const k of tri) {
      pos.push(P[k][0], P[k][1], P[k][2]); uv.push(P[k][3], P[k][4]); nor.push(...normal);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return g;
}
let GEO = null;
function geos() {
  if (GEO) return GEO;
  return unseeded(makeGeos);
}
function makeGeos() {
  const n = new THREE.Vector3(0, 0.75, 0.66).normalize();
  const mat = (map) => swayify(new THREE.MeshStandardMaterial({ map, alphaTest: 0.45, roughness: 0.78, metalness: 0 }));
  GEO = {
    tuft: cardGeo([0, Math.PI / 3, -Math.PI / 3], 'bottom', [0, 1, 0]),
    spray: cardGeo([0], 'bottom', [n.x, n.y, n.z]),
    leaf: cardGeo([0], 'center', [0, 0, 1]),
    blob: new THREE.IcosahedronGeometry(1, 1),
    mats: {
      needle: mat(tex('needle')), needle5: mat(tex('needle5')), spray: mat(tex('spray')),
      maplecard: mat(tex('maplecard')), rosette: mat(tex('rosette')), flower: mat(tex('flower'))
    },
    blobMat: new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 })
  };
  return GEO;
}
const _m = new THREE.Matrix4();
function qFromYZ(y, zHint) { // ローカル Y を y に、Z をおおむね zHint に向ける
  y = y.clone().normalize();
  let z = zHint.clone().addScaledVector(y, -zHint.dot(y));
  if (z.lengthSq() < 1e-6) z = V(1, 0, 0).addScaledVector(y, -y.x);
  z.normalize();
  const x = new THREE.Vector3().crossVectors(y, z);
  return new THREE.Quaternion().setFromRotationMatrix(_m.makeBasis(x, y, z));
}
function qFromZY(z, yHint) { // ローカル Z を z に、Y をおおむね yHint に向ける
  z = z.clone().normalize();
  let y = yHint.clone().addScaledVector(z, -yHint.dot(z));
  if (y.lengthSq() < 1e-6) y = V(1, 0, 0).addScaledVector(z, -z.x);
  y.normalize();
  const x = new THREE.Vector3().crossVectors(y, z);
  return new THREE.Quaternion().setFromRotationMatrix(_m.makeBasis(x, y, z));
}
const randDir = () => V(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize();

// ================= 回転に合わせた揺れ =================
// 回すと葉や枝が遅れてしなり、細かく震える（頂点シェーダで木のローカル座標を回す）
const SWAY = { uLag: { value: 0 }, uFlutter: { value: 0 }, uTime: { value: 0 } };
function swayify(mat) {
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, SWAY);
    sh.vertexShader = 'uniform float uLag; uniform float uFlutter; uniform float uTime;\n' + sh.vertexShader.replace('#include <project_vertex>', `
      vec4 ip = vec4(transformed, 1.0);
      float ph = 0.0;
      #ifdef USE_INSTANCING
        ip = instanceMatrix * ip;
        ph = dot(instanceMatrix[3].xyz, vec3(41.3, 17.9, 29.1));
      #endif
      float rr = length(ip.xz), hy = clamp(ip.y * 2.0, 0.0, 1.0);
      float k = uLag * (0.25 + rr * 1.6) * hy * hy;
      float cs = cos(-k), sn = sin(-k);
      ip.xz = mat2(cs, sn, -sn, cs) * ip.xz;
      float fl = uFlutter * hy * (0.4 + rr);
      ip.xyz += vec3(sin(uTime * 11.0 + ph), 0.6 * sin(uTime * 8.3 + ph * 1.7), cos(uTime * 9.7 + ph * 0.7)) * fl * 0.014;
      vec4 mvPosition = modelViewMatrix * ip;
      gl_Position = projectionMatrix * mvPosition;`);
  };
  mat.customProgramCacheKey = () => 'sway';
  return mat;
}

// ================= 幹・枝 =================
function taperTube(pts, r0, r1, o = {}) {
  const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  const tub = o.tub || Math.max(12, pts.length * 8), rad = o.rad || 10;
  const geo = new THREE.TubeGeometry(curve, tub, 1, rad, false);
  const pos = geo.attributes.position, v = new THREE.Vector3(), c = new THREE.Vector3();
  const s1 = rand(0, TAU), s2 = rand(0, TAU), k1 = Math.floor(rand(4, 7)), k2 = Math.floor(rand(2, 4));
  for (let i = 0; i <= tub; i++) {
    const t = i / tub; curve.getPointAt(t, c);
    let r = r0 + (r1 - r0) * Math.pow(t, o.pow || 0.8);
    if (o.flare) r *= 1 + o.flare * Math.pow(Math.max(0, 1 - t / 0.15), 2);
    const amp = o.ridge ? o.ridge * (0.35 + 0.65 * Math.max(0, 1 - t / 0.25)) : 0;
    for (let j = 0; j <= rad; j++) {
      const k = i * (rad + 1) + j, ph = (j % rad) / rad * TAU;
      const rr = r * (1 + amp * (0.6 * Math.sin(ph * k1 + t * 9 + s1) + 0.4 * Math.sin(ph * k2 - t * 6 + s2)));
      v.fromBufferAttribute(pos, k).sub(c).multiplyScalar(rr).add(c);
      pos.setXYZ(k, v.x, v.y, v.z);
    }
  }
  pos.needsUpdate = true; geo.computeVertexNormals();
  // 樹皮の模様が太さに対して一定の大きさになるよう UV を張り直す（テクスチャは横 2：縦 1）
  const circ = TAU * (r0 * 0.6 + r1 * 0.4), nv = Math.max(1, Math.round(circ / 0.22)), tileL = 2 * circ / nv;
  const nu = Math.max(1, Math.round(curve.getLength() / tileL)), uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * nu, uv.getY(i) * nv);
  return { geo, curve };
}
function tube(T, pts, r0, r1, mat, o = {}) {
  const { geo, curve } = taperTube(pts, r0, r1, o);
  const m = new THREE.Mesh(geo, mat || T.barkMat);
  m.castShadow = true; m.receiveShadow = true;
  T.tree.add(m); T.disp.push(geo);
  return curve;
}

// ================= 葉の棚（雲状の塊） =================
function leafColor(sp, ao) {
  let c;
  if (sp.colors) { c = new THREE.Color(pick(sp.colors)); c.offsetHSL(rand(-0.015, 0.015), rand(-0.08, 0.04), rand(-0.05, 0.05)); }
  else if (sp.mode === 'tuft') c = new THREE.Color().setHSL(rand(0.18, 0.3), rand(0.05, 0.2), rand(0.82, 0.95)); // 色はテクスチャ側
  else { const [h, s, l] = sp.hsl; c = new THREE.Color().setHSL(h + rand(-0.025, 0.025), s + rand(-0.07, 0.07), l + rand(-0.06, 0.06)); }
  return c.multiplyScalar(ao);
}
function addPad(T, c, dir, a, b, th) {
  const sp = T.sp, big = sp.big || 1;
  a *= big; b *= big;
  c = c.clone(); c.y -= th * 0.3; // 幹・枝の先端を葉の塊の中に包み込む高さにする
  const perp = V(-dir.z, 0, dir.x);
  const area = Math.PI * a * b;
  // 棚は 2〜5 個の小さな塊（雲）の集まり
  const K = a > 0.13 ? 3 + Math.floor(rand(0, 3)) : 2, subs = [];
  for (let k = 0; k < K; k++) {
    const ang = k / K * TAU + rand(-0.4, 0.4), rr = k === 0 ? 0 : rand(0.3, 0.48);
    subs.push({ u: Math.cos(ang) * rr, w: Math.sin(ang) * rr, s: k === 0 ? rand(0.62, 0.72) : rand(0.46, 0.6), h: k === 0 ? 1 : rand(0.7, 0.95) });
  }
  const n = Math.min(900, Math.round(area * sp.cd * 1.35));
  for (let i = 0; i < n; i++) {
    const sb = subs[i % K], inner = Math.random() < 0.3;
    const r = inner ? Math.sqrt(Math.random()) * 0.8 : Math.pow(Math.random(), 0.35), t = Math.random() * TAU;
    const cu = Math.cos(t) * r, cw = Math.sin(t) * r;
    const u = sb.u + sb.s * cu, w = sb.w + sb.s * cw;
    const dome = Math.sqrt(Math.max(0, 1 - r * r));
    const under = !inner && r > 0.6 && Math.random() < 0.16; // 棚の下面
    const p = c.clone().addScaledVector(dir, a * u).addScaledVector(perp, b * w);
    const hh = th * sb.h;
    p.y += inner ? hh * dome * rand(-0.3, 0.55) : under ? -hh * dome * 0.3 : hh * dome * rand(0.62, 1.02);
    const out = dir.clone().multiplyScalar(cu / a).addScaledVector(perp, cw / b).add(V(0, (under ? -0.6 : 1) * dome / hh * 0.9, 0)).normalize();
    const ao = inner ? rand(0.26, 0.4) : under ? rand(0.36, 0.48) : (0.55 + 0.45 * Math.min(1, dome * 0.55 + r * 0.45)) * (0.88 + 0.12 * sb.h);
    const s = sp.cs * rand(0.75, 1.25) * (inner ? 1.15 : 1);
    let q;
    if (sp.mode === 'tuft') q = qFromYZ(out.clone().add(UP.clone().multiplyScalar(0.6)).add(randDir().multiplyScalar(0.3)), randDir());
    else if (sp.mode === 'spray') {
      const o = V(out.x, 0, out.z); if (o.lengthSq() < 0.01) o.copy(randDir()).setY(0); o.normalize().add(V(0, rand(0.05, 0.4), 0));
      q = qFromYZ(o, UP.clone().add(randDir().multiplyScalar(0.25)));
    } else q = qFromZY(UP.clone().addScaledVector(out, 0.7).add(randDir().multiplyScalar(0.35)), randDir());
    T.items.push({ p, q, s: V(s, s, s), c: leafColor(sp, ao) });
    if (sp.flowers && !under && !inner && dome > 0.35 && Math.random() < 0.3) {
      const fp = p.clone(); fp.y += s * 0.25;
      const fq = qFromZY(UP.clone().addScaledVector(out, 0.8).add(randDir().multiplyScalar(0.3)), randDir());
      const fs = s * rand(0.55, 0.75);
      const fc = new THREE.Color(pick(sp.flowers)).multiplyScalar(rand(0.85, 1));
      T.flowers.push({ p: fp, q: fq, s: V(fs, fs, fs), c: fc });
    }
  }
}

const sideA = sd => (sd > 0 ? rand(-0.42, 0.06) : Math.PI + rand(-0.06, 0.42)); // 左右（やや奥）
const backA = () => -Math.PI / 2 + rand(-0.6, 0.6);                               // 奥
const dirOf = a => V(Math.cos(a), 0, Math.sin(a));

// 枝の角度：針葉樹（松・真柏）の主な枝は幹から下がって出て、先で少し持ち上がる。落葉樹（もみじ・皐月）は上向きに伸びる。
// 下の枝ほど角度が強い
const conifer = sp => sp.mode !== 'leaf';
function branch(T, curve, s, a, L, R0, o = {}) {
  const O = curve.getPointAt(s), d = dirOf(a);
  const droop = o.droop || 0;
  const ka = Math.max(0.35, 1.15 - s) * rand(0.8, 1.2);
  const ys = conifer(T.sp) ? [-0.14, -0.27, -0.24].map(y => y * L * ka) : [0.1, 0.22, 0.33].map(y => y * L * ka);
  const pts = [
    O.clone(),
    O.clone().addScaledVector(d, L * 0.3).add(V(0, ys[0] - 0.01 - droop * 0.3, 0)),
    O.clone().addScaledVector(d, L * 0.65).add(V(rand(-0.025, 0.025), ys[1] - 0.02 - droop * 0.7, rand(-0.025, 0.025))),
    O.clone().addScaledVector(d, L).add(V(0, ys[2] - 0.01 - droop, 0))
  ];
  const r = Math.max(0.012, R0 * (1 - 0.75 * Math.pow(s, 0.8)) * 0.55);
  tube(T, pts, r, 0.007, null, { tub: 16, rad: 7 });
  const sub = pts[2].clone(), sd = V(-d.z, 0, d.x).multiplyScalar(Math.random() < 0.5 ? 1 : -1); // 小枝
  // 長い枝はときどき二股にして、小枝の先にも小さな葉の塊を付ける（段が重なって複雑に見える）
  const fork = !o.noFork && L > 0.22 && Math.random() < 0.6;
  const subEnd = sub.clone().addScaledVector(sd, L * (fork ? 0.34 : 0.2)).addScaledVector(d, L * 0.15).add(V(0, fork ? rand(0.02, 0.06) : 0.01, 0));
  tube(T, [sub, sub.clone().lerp(subEnd, 0.5).add(V(0, 0.01, 0)), subEnd], r * (fork ? 0.55 : 0.4), 0.005, null, { tub: 6, rad: 5 });
  const k = fork ? 0.82 : 1;
  addPad(T, pts[3].clone().add(V(0, 0.025, 0)), d, (L * 0.42 + 0.07) * k, (L * 0.32 + 0.07) * k, o.th || 0.08);
  if (fork) addPad(T, subEnd.clone().add(V(0, 0.02, 0)), sd.clone().add(d).normalize(), L * 0.24 + 0.05, L * 0.2 + 0.05, (o.th || 0.08) * 0.8);
}
function apex(T, top, a = 0.16, b = 0.14, th = 0.12) {
  // 頂上：幹の先から小枝を何本か葉の中へ伸ばし、その上に葉を茂らせる（葉が浮いて見えないように）
  const base = top.clone().add(V(0, -0.04, 0));
  for (let i = 0; i < 4; i++) {
    const d = dirOf(i / 4 * TAU + rand(-0.4, 0.4)), L = rand(0.45, 0.7);
    const tip = top.clone().addScaledVector(d, a * L).add(V(0, rand(0.0, 0.04), 0));
    tube(T, [base, base.clone().lerp(tip, 0.5).add(V(0, 0.02, 0)), tip], 0.011, 0.004, null, { tub: 8, rad: 5 });
  }
  tube(T, [base, top.clone().add(V(rand(-0.01, 0.01), th * 0.5, rand(-0.01, 0.01)))], 0.012, 0.004, null, { tub: 6, rad: 5 });
  addPad(T, top.clone().add(V(0, 0.04, 0)), dirOf(rand(0, TAU)), a, b, th);
}

function roots(T, R0, bias = 0, scale = 1) {
  for (let i = 0; i < 9; i++) { // 八方根張り
    const a = i / 9 * TAU + rand(-0.18, 0.18), c = Math.cos(a), s = Math.sin(a);
    let st = 0.5 + 0.35 * Math.abs(c) + 0.3 * Math.max(0, s) - 0.22 * Math.max(0, -s) + bias * c * 0.35;
    st = Math.max(0.22, st) * scale;
    const len = 0.07 + 0.18 * st, r = R0 * 0.55 * st;
    tube(T, [V(c * 0.01, 0.055, s * 0.01), V(c * len * 0.35, 0.016, s * len * 0.35), V(c * len * 0.72, -0.002, s * len * 0.72), V(c * len, -0.014, s * len)],
      r, r * 0.12, null, { tub: 12, rad: 7, pow: 0.65 });
  }
}
function jin(T, curve, s, a, len) {
  const O = curve.getPointAt(s), d = dirOf(a);
  tube(T, [O, O.clone().addScaledVector(d, len * 0.5).add(V(0, 0.03, 0)), O.clone().addScaledVector(d, len).add(V(rand(-0.02, 0.02), rand(0.03, 0.08), 0))],
    0.012, 0.0015, T.jinMat, { tub: 10, rad: 6 });
}
function branchSet(T, curve, R0, first, ss, Ls) {
  ss = ss.map(s => Math.min(0.9, s + rand(-0.035, 0.035))); Ls = Ls.map(L => L * rand(0.82, 1.18));
  if (ss.length > 4 && Math.random() < 0.3) { ss = ss.slice(0, -1); Ls = Ls.slice(0, -1); } // 枝の数も変える
  const angs = [sideA(first), sideA(-first), backA(), sideA(first) + rand(-0.3, 0.25), sideA(-first) + rand(-0.25, 0.3), Math.random() < 0.5 ? backA() : sideA(first), sideA(-first)];
  ss.forEach((s, i) => branch(T, curve, s, angs[i % angs.length], Ls[i], R0));
  frontBranches(T, curve, R0, ss[Math.floor(ss.length / 2)]);
}
// 正面側の枝：幹の中ほどより上に、手前へ斜めに出る短い枝を 1〜2 本（幹の立ち上がりが隠れないよう短く高く）
const frontA = () => Math.PI / 2 + (Math.random() < 0.5 ? 1 : -1) * rand(0.55, 0.95);
function frontBranches(T, curve, R0, s0) {
  const n = Math.random() < 0.45 ? 2 : 1;
  for (let i = 0; i < n; i++) {
    const s = Math.min(0.86, s0 + 0.06 + i * rand(0.1, 0.14) + rand(0, 0.04));
    branch(T, curve, s, frontA(), rand(0.13, 0.19) * (1 - i * 0.2), R0, { noFork: true, th: 0.07 });
  }
}
const TRUNK = { flare: 0.9, ridge: 0.09, rad: 18 };

// ================= 樹形 =================
const BUILD = {
  moyogi(T) {
    const h = rand(0.85, 1.0), A = rand(0.12, 0.18), k = rand(1.4, 1.9), ph = Math.random() < 0.5 ? 0 : Math.PI, lean = rand(0.1, 0.15);
    const N = 8, pts = [];
    for (let i = 0; i < N; i++) { const s = i / (N - 1); pts.push(V(A * Math.sin(s * Math.PI * k + ph) * (1 - 0.4 * s), s * h, lean * s * s + 0.035 * Math.sin(Math.min(1, s / 0.35) * Math.PI))); }
    const ex = pts[N - 1].x; pts.forEach((p, i) => { p.x -= ex * (i / (N - 1)) * 0.8; });
    const R0 = rand(0.075, 0.095);
    const c = tube(T, pts, R0, R0 * 0.22, null, TRUNK);
    roots(T, R0);
    branchSet(T, c, R0, Math.random() < 0.5 ? 1 : -1, [0.3, 0.42, 0.52, 0.62, 0.71, 0.79], [0.46, 0.4, 0.3, 0.27, 0.21, 0.16]);
    apex(T, pts[N - 1]);
    if (T.sp.jin) jin(T, c, rand(0.7, 0.85), backA(), 0.15);
  },
  chokkan(T) {
    const h = rand(1.0, 1.12), N = 7, pts = [];
    for (let i = 0; i < N; i++) { const s = i / (N - 1); pts.push(V(rand(-0.008, 0.008) * s, s * h, 0.07 * s * s)); }
    const R0 = rand(0.09, 0.11);
    const c = tube(T, pts, R0, R0 * 0.16, null, { ...TRUNK, flare: 0.8, pow: 0.9 });
    roots(T, R0);
    const f = Math.random() < 0.5 ? 1 : -1;
    const ss = [0.36, 0.46, 0.55, 0.63, 0.71, 0.78, 0.85], Ls = [0.42, 0.38, 0.32, 0.27, 0.22, 0.17, 0.13];
    const angs = [sideA(f), sideA(-f), backA(), sideA(f), sideA(-f), backA(), sideA(f)];
    ss.forEach((s, i) => branch(T, c, s, angs[i], Ls[i], R0));
    frontBranches(T, c, R0, 0.6);
    apex(T, pts[N - 1], 0.13, 0.12, 0.12);
  },
  shakan(T) {
    const sd = Math.random() < 0.5 ? 1 : -1, h = rand(0.78, 0.9), N = 8, pts = [];
    for (let i = 0; i < N; i++) { const s = i / (N - 1); pts.push(V(sd * 0.42 * s * h + 0.04 * Math.sin(s * Math.PI * 1.5), s * h, 0.1 * s * s)); }
    const R0 = rand(0.08, 0.095);
    const c = tube(T, pts, R0, R0 * 0.2, null, { ...TRUNK, flare: 1 });
    roots(T, R0, -sd);
    branchSet(T, c, R0, -sd, [0.3, 0.42, 0.53, 0.63, 0.73, 0.8], [0.44, 0.36, 0.3, 0.26, 0.2, 0.15]);
    apex(T, pts[N - 1]);
    if (T.sp.jin) jin(T, c, rand(0.55, 0.75), backA(), 0.14);
  },
  sokan(T) {
    const sd = Math.random() < 0.5 ? 1 : -1, h = rand(0.9, 1.0), N = 8, p1 = [], p2 = [];
    for (let i = 0; i < N; i++) {
      const s = i / (N - 1);
      p1.push(V(-sd * 0.03 + 0.07 * Math.sin(s * Math.PI * 1.6), s * h, 0.11 * s * s));
      p2.push(V(sd * (0.05 + 0.22 * s) + 0.03 * Math.sin(s * Math.PI * 2), s * h * 0.68, 0.07 * s * s));
    }
    const R0 = rand(0.075, 0.09);
    const c1 = tube(T, p1, R0, R0 * 0.2, null, TRUNK);
    const c2 = tube(T, p2, R0 * 0.68, R0 * 0.16, null, { ...TRUNK, flare: 0.4 });
    roots(T, R0 * 1.1);
    branchSet(T, c1, R0, -sd, [0.38, 0.5, 0.6, 0.7, 0.8], [0.4, 0.32, 0.27, 0.22, 0.16]);
    [[0.45, sideA(sd), 0.3], [0.62, backA(), 0.24], [0.78, sideA(sd), 0.17]].forEach(([s, a, L]) => branch(T, c2, s, a, L, R0 * 0.68));
    apex(T, p1[N - 1]); apex(T, p2[N - 1], 0.13, 0.11, 0.1);
  },
  // 株立ち：一つの根元から 3〜5 本の幹。いちばん高い幹は中央のやや奥、ほかの幹は左右と奥へ広がる（手前には出ない）
  kabudachi(T) {
    const n = 3 + Math.floor(rand(0, 3)), h = rand(0.85, 1.0), R0 = rand(0.05, 0.065);
    const trunks = [{ x: 0, z: -0.03, h, lean: 0 }];
    for (let i = 1; i < n; i++) {
      const sd = i % 2 ? 1 : -1, j = Math.ceil(i / 2);
      trunks.push({ x: sd * (0.05 + 0.045 * j) * rand(0.85, 1.15), z: -rand(0, 0.06) * j, h: h * rand(0.5, 0.85) / Math.sqrt(j), lean: sd * rand(0.08, 0.16) * j });
    }
    trunks.forEach((t, i) => {
      const N = 7, pts = [], ph = rand(0, TAU), A = rand(0.02, 0.05);
      for (let k = 0; k < N; k++) {
        const s = k / (N - 1);
        pts.push(V(t.x * (0.35 + 0.65 * Math.min(1, s * 4)) + t.lean * s * s + A * Math.sin(s * Math.PI * 2 + ph), s * t.h, t.z + 0.07 * s * s));
      }
      const r0 = R0 * (i ? rand(0.6, 0.8) : 1);
      const c = tube(T, pts, r0, r0 * 0.25, null, { ...TRUNK, flare: i ? 0.5 : 0.9 });
      const out = t.x === 0 ? (Math.random() < 0.5 ? 1 : -1) : Math.sign(t.x);
      const ss = i ? [0.55, 0.72] : [0.42, 0.56, 0.7, 0.82], Ls = i ? [0.22, 0.16] : [0.3, 0.26, 0.2, 0.15];
      const angs = i ? [sideA(out), Math.random() < 0.5 ? backA() : sideA(out)] : [sideA(out), sideA(-out), backA(), sideA(out)];
      ss.forEach((s, k) => branch(T, c, s, angs[k], Ls[k] * rand(0.85, 1.15), r0, { noFork: !!i }));
      apex(T, pts[N - 1], i ? 0.11 : 0.14, i ? 0.1 : 0.12, i ? 0.09 : 0.11);
    });
    roots(T, R0 * 1.5, 0, 1.15);
  },
  // 吹き流し：幹も枝も風下の一方向へ流れる。流れは正面から見て左右に見える
  fukinagashi(T) {
    const sd = Math.random() < 0.5 ? 1 : -1, h = rand(0.72, 0.85), N = 8, pts = [];
    for (let i = 0; i < N; i++) { const s = i / (N - 1); pts.push(V(sd * (0.5 * s * s * h + 0.05 * Math.sin(s * Math.PI * 2)), s * h, 0.08 * s * s)); }
    const R0 = rand(0.07, 0.085);
    const c = tube(T, pts, R0, R0 * 0.2, null, { ...TRUNK, flare: 1 });
    roots(T, R0, -sd * 1.2);
    const ss = [0.3, 0.42, 0.53, 0.64, 0.74, 0.84];
    ss.forEach((s, i) => {
      const a = i % 3 === 2 ? backA() * 0.6 + (sd > 0 ? 0 : -Math.PI * 0.4) : (sd > 0 ? 0 : Math.PI) + (sd > 0 ? -1 : 1) * rand(-0.15, 0.6); // ほぼ風下、ときどき奥
      branch(T, c, s + rand(-0.03, 0.03), a, rand(0.32, 0.46) * (1.1 - s * 0.5), R0, { droop: rand(0.02, 0.06), th: 0.07 });
    });
    apex(T, pts[N - 1], 0.17, 0.12, 0.1);
    if (T.sp.jin || Math.random() < 0.5) { jin(T, c, rand(0.35, 0.5), Math.PI * (sd > 0 ? 1 : 0) + rand(-0.3, 0.3), 0.16); jin(T, c, rand(0.6, 0.72), Math.PI * (sd > 0 ? 1 : 0) + rand(-0.3, 0.3), 0.12); }
  },
  // 根上がり：太い根が鉢の上に高く持ち上がり、その上から幹が立つ。根は左右に大きく開いて見える
  neagari(T) {
    const lift = rand(0.2, 0.28), h = rand(0.85, 1.0), A = rand(0.08, 0.13), ph = Math.random() < 0.5 ? 0 : Math.PI, N = 7, pts = [];
    for (let i = 0; i < N; i++) { const s = i / (N - 1); pts.push(V(A * Math.sin(s * Math.PI * 1.5 + ph) * (1 - 0.5 * s), lift + s * (h - lift), 0.1 * s * s)); }
    const ex = pts[N - 1].x; pts.forEach((p, i) => { p.x -= ex * (i / (N - 1)) * 0.7; });
    const R0 = rand(0.07, 0.085);
    const c = tube(T, pts, R0, R0 * 0.22, null, TRUNK);
    const nr = 4 + Math.floor(rand(0, 2)), base = pts[0];
    for (let i = 0; i < nr; i++) {
      // 左右に大きく、奥へ少し。手前へ出る根は短く
      const a = [0, Math.PI, Math.PI * 0.15 + rand(-0.2, 0.2), Math.PI * 0.85 + rand(-0.2, 0.2), -Math.PI / 2 + rand(-0.4, 0.4), Math.PI / 2][i] + rand(-0.15, 0.15);
      const front = Math.sin(a) > 0.5, L = front ? rand(0.14, 0.18) : rand(0.24, 0.32);
      const d = dirOf(a);
      const rp = [base.clone().add(V(0, 0.02, 0)), base.clone().addScaledVector(d, L * 0.3).add(V(0, -lift * 0.25, 0)),
        base.clone().addScaledVector(d, L * 0.65).add(V(rand(-0.02, 0.02), -lift * 0.7, rand(-0.02, 0.02))), V(d.x * L, -0.01, d.z * L)];
      tube(T, rp, R0 * rand(0.45, 0.6), R0 * 0.15, null, { tub: 24, rad: 9, pow: 0.7 });
    }
    roots(T, R0 * 0.6, 0, 0.8);
    branchSet(T, c, R0, Math.random() < 0.5 ? 1 : -1, [0.3, 0.44, 0.56, 0.68, 0.8], [0.4, 0.34, 0.28, 0.22, 0.16]);
    apex(T, pts[N - 1]);
  },
  kengai(T) { cascade(T, true); },
  hankengai(T) { cascade(T, false); },
  bunjin(T) {
    const h = rand(1.2, 1.36), A = rand(0.17, 0.23), k = rand(2.0, 2.4), ph = Math.random() < 0.5 ? 0 : Math.PI, N = 10, pts = [];
    for (let i = 0; i < N; i++) { const s = i / (N - 1); pts.push(V(A * Math.sin(s * Math.PI * k + ph) * (0.45 + 0.55 * s), s * h, 0.15 * s * s * s)); }
    const ex = pts[N - 1].x; pts.forEach((p, i) => { p.x -= ex * (i / (N - 1)) * 0.6; });
    const R0 = rand(0.045, 0.055);
    const c = tube(T, pts, R0, 0.012, null, { flare: 0.7, pow: 0.6, ridge: 0.08, rad: 14 });
    roots(T, R0 * 1.4, 0, 0.7);
    const sd = pts[N - 1].x > 0 ? -1 : 1;
    branch(T, c, 0.8, sideA(sd), 0.3, R0 * 1.3, { droop: 0.12, th: 0.06 });
    branch(T, c, 0.9, sideA(-sd), 0.13, R0 * 1.3, { th: 0.05 });
    apex(T, pts[N - 1], 0.12, 0.1, 0.08);
    jin(T, c, rand(0.4, 0.5), backA(), rand(0.12, 0.18));
    jin(T, c, rand(0.58, 0.68), sideA(sd) - 0.6 * sd, rand(0.1, 0.14));
  }
};
function cascade(T, full) {
  const sd = Math.random() < 0.5 ? 1 : -1;
  const raw = full
    ? [[0, 0, 0], [0.02, 0.1, 0.02], [0.12, 0.2, 0.05], [0.3, 0.2, 0.08], [0.45, 0.05, 0.1], [0.52, -0.22, 0.11], [0.48, -0.48, 0.1], [0.55, -0.72, 0.12], [0.6, -0.9, 0.13]]
    : [[0, 0, 0], [0.03, 0.12, 0.02], [0.14, 0.2, 0.05], [0.3, 0.16, 0.08], [0.45, 0.04, 0.1], [0.58, -0.08, 0.11], [0.72, -0.16, 0.12]];
  const pts = raw.map(([x, y, z]) => V(sd * x * rand(0.95, 1.05), y, z));
  const R0 = rand(0.075, 0.09);
  const c = tube(T, pts, R0, R0 * 0.2, null, { ...TRUNK, flare: 0.8, tub: 80 });
  roots(T, R0 * 0.85, 0, 0.8);
  const ts = full ? [0.36, 0.48, 0.6, 0.71, 0.82] : [0.45, 0.6, 0.74, 0.86];
  ts.forEach((t, i) => {
    const P = c.getPointAt(t), side = i % 2 ? 1 : -1;
    const d = V(sd * 0.55, 0, side).normalize();
    const tip = P.clone().addScaledVector(d, 0.13).add(V(0, 0.01, 0));
    tube(T, [P, P.clone().addScaledVector(d, 0.07), tip], 0.022, 0.008, null, { tub: 8, rad: 6 });
    addPad(T, tip.clone().add(V(0, 0.03, 0)), d, 0.17, 0.12, 0.07);
  });
  const end = pts[pts.length - 1];
  addPad(T, end.clone().add(V(0, 0.02, 0)), V(sd, 0, 0), 0.2, 0.15, 0.09);
  const H0 = c.getPointAt(0.1), head = V(-sd * 0.07, 0.3, 0.05);
  tube(T, [H0, H0.clone().lerp(head, 0.5).add(V(0, 0.02, 0)), head], 0.03, 0.01, null, { tub: 10, rad: 7 });
  addPad(T, head.clone().add(V(0, 0.03, 0)), V(-sd, 0, 0.2).normalize(), 0.15, 0.13, 0.09);
  if (T.sp.jin) jin(T, c, 0.2, backA(), 0.14);
}

// ================= 鉢（向きの手がかりにならない対称形のみ） =================
const POT_UNGLAZED = ['#5b3a29', '#6e4632', '#3b2f2a', '#4d3a30', '#7a4b35'];
const POT_GLAZED = ['#2f5d7c', '#5f8b8a', '#d8d2c2', '#7b2d26', '#3d4f6b', '#8a9a6a'];
// 断面形状：丸・六角・八角・輪花
const SECTIONS = {
  round: () => 1,
  hex: th => { const N = 6, s = TAU / N, m = ((th % s) + s) % s - s / 2; return 0.85 * Math.cos(Math.PI / N) / Math.cos(m) + 0.15; },
  oct: th => { const N = 8, s = TAU / N, m = ((th % s) + s) % s - s / 2; return 0.85 * Math.cos(Math.PI / N) / Math.cos(m) + 0.15; },
  lobed: th => 1 - 0.07 * Math.pow(Math.abs(Math.sin(th * 3)), 0.6)
};
function potGeo(prof, sec, segs = 96, colAt = null) {
  const pos = [], uv = [], idx = [], col = [], cols = segs + 1;
  prof.forEach(([r, y], i) => {
    const c = colAt && colAt(i, r, y);
    for (let k = 0; k <= segs; k++) {
      const th = k / segs * TAU, rr = r * sec(th);
      pos.push(Math.cos(th) * rr, y, Math.sin(th) * rr); uv.push(k / segs * 4, y * 4 + i * 0.01);
      if (c) col.push(c.r, c.g, c.b);
    }
  });
  if (colAt) var colAttr = new THREE.Float32BufferAttribute(col, 3);
  for (let i = 0; i < prof.length - 1; i++) for (let k = 0; k < segs; k++) {
    const a = i * cols + k, b = a + cols, c = b + 1, d = a + 1;
    idx.push(a, b, d, d, b, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  if (colAt) g.setAttribute('color', colAttr);
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}
function makePot(kind, glazed) {
  const g = new THREE.Group(), disp = [];
  const color = new THREE.Color(pick(glazed ? POT_GLAZED : POT_UNGLAZED));
  const clayC = new THREE.Color(pick(['#8a5a3c', '#6e4a36', '#9a7050', '#5a3f30']));
  // 釉薬：流れ・貫入・まだらのどれか。白や青磁系は貫入が入りやすい
  const light = color.getHSL({}).l > 0.5;
  const gtex = light && Math.random() < 0.7 ? 'crackle' : pick(['glazeDrip', 'glazeDrip', 'namako']);
  const mat = glazed
    ? new THREE.MeshPhysicalMaterial({ vertexColors: true, map: tex(gtex), normalMap: nmap(gtex, 1.2), normalScale: new THREE.Vector2(0.5, 0.5), roughness: rand(0.12, 0.3), clearcoat: 0.8, clearcoatRoughness: rand(0.05, 0.2), metalness: 0, side: THREE.DoubleSide })
    : new THREE.MeshStandardMaterial({ vertexColors: true, map: tex('clay'), normalMap: nmap('clay', 2), normalScale: new THREE.Vector2(0.8, 0.8), roughness: 0.82, metalness: 0, side: THREE.DoubleSide });
  const footMat = new THREE.MeshStandardMaterial({ color: glazed ? clayC : color.clone().multiplyScalar(0.85), map: tex('clay'), roughness: 0.9 }); // 足は釉を掛けない
  const soilMat = new THREE.MeshStandardMaterial({ map: tex('soil'), normalMap: nmap('soil', 5), normalScale: new THREE.Vector2(1.5, 1.5), roughness: 1 });
  disp.push(mat, footMat, soilMat);
  const sec = SECTIONS[kind === 'tall' || kind === 'semi' ? pick(['hex', 'round', 'oct']) : pick(['round', 'round', 'hex', 'oct', 'lobed'])];
  const R = kind === 'tall' ? 0.23 : kind === 'semi' ? 0.26 : kind === 'small' ? 0.3 : rand(0.46, 0.52);
  const H = kind === 'tall' ? 0.52 : kind === 'semi' ? 0.3 : kind === 'small' ? 0.09 : rand(0.12, 0.16);
  const f = 0.03, bowl = kind === 'small' || (kind === 'basin' && Math.random() < 0.4);
  // 縁の作り：外縁（外へ巻いた玉縁）・内縁（内へ折り返し）・切立（平らな縁）
  const rim = pick(['outer', 'inner', 'plain']), band = !bowl && Math.random() < 0.45; // 帯（胴の上部の筋）
  let prof;
  if (bowl) prof = [[0.001, f], [R * 0.6, f], [R * 0.72, f + 0.012], [R * 0.88, f + H * 0.35], [R * 0.98, H * 0.85], [R * 1.03, H - 0.004], [R * 1.055, H + 0.004], [R * 1.045, H + 0.012], [R * 1.0, H + 0.014], [R * 0.96, H + 0.004], [R * 0.94, H - 0.05]];
  else {
    prof = [[0.001, f], [R * 0.9, f], [R * 0.93, f + 0.008], [R * 0.95, f + 0.03]];
    if (band) prof.push([R * 0.985, H - 0.07], [R * 0.975, H - 0.062], [R * 0.99, H - 0.055]);
    if (rim === 'outer') prof.push([R, H - 0.036], [R + 0.01, H - 0.03], [R + 0.024, H - 0.02], [R + 0.029, H - 0.008], [R + 0.024, H + 0.003], [R + 0.01, H + 0.007], [R - 0.008, H + 0.005], [R - 0.016, H - 0.004], [R - 0.02, H - 0.05]);
    else if (rim === 'inner') prof.push([R, H - 0.02], [R + 0.004, H - 0.006], [R, H + 0.004], [R - 0.012, H + 0.008], [R - 0.03, H + 0.005], [R - 0.036, H - 0.004], [R - 0.03, H - 0.014], [R - 0.026, H - 0.05]);
    else prof.push([R, H - 0.012], [R + 0.002, H - 0.003], [R - 0.004, H + 0.004], [R - 0.02, H + 0.004], [R - 0.026, H - 0.003], [R - 0.024, H - 0.05]);
  }
  // 輪ごとの色：底は土見せ、下ほど釉が溜まって濃く、縁の角は釉が薄く素地の色が透ける
  const top = prof.reduce((m, p) => Math.max(m, p[1]), 0), rOut = prof.reduce((m, p) => Math.max(m, p[0]), 0);
  const tmp = new THREE.Color();
  const colAt = (i, r, y) => {
    if (y < f + 0.006) return tmp.copy(glazed ? clayC : color).multiplyScalar(0.7).clone();
    const t = (y - f) / (top - f), edge = Math.max(0, 1 - Math.abs(y - top) / 0.012) * (r > rOut - 0.035 ? 1 : 0.6);
    const c = color.clone();
    if (glazed) {
      c.offsetHSL(0, 0.06 * (1 - t), -0.07 * (1 - t)); // 溜まり
      c.lerp(clayC, edge * 0.55).offsetHSL(0, 0, edge * 0.05); // 釉切れ
    } else {
      c.multiplyScalar(0.85 + 0.15 * t).offsetHSL(0, 0, edge * 0.06); // 縁は手擦れで明るい
    }
    return c;
  };
  const body = new THREE.Mesh(potGeo(prof, sec, 96, colAt), mat); body.castShadow = body.receiveShadow = true; g.add(body); disp.push(body.geometry);
  // 足（3 か 4 本）
  const nf = pick([3, 4]), fr = R * (bowl ? 0.55 : 0.78), rot0 = rand(0, TAU);
  const fg = new THREE.CylinderGeometry(0.038, 0.05, f, 10); disp.push(fg);
  for (let i = 0; i < nf; i++) {
    const a = rot0 + i / nf * TAU, m = new THREE.Mesh(fg, footMat);
    m.position.set(Math.cos(a) * fr * sec(a), f / 2, Math.sin(a) * fr * sec(a)); m.scale.set(1.3, 1, 0.9); m.rotation.y = -a;
    m.castShadow = true; g.add(m);
  }
  // 土と苔
  const soilY = H - (bowl ? 0.03 : 0.018), sr = (bowl ? R * 0.93 : rim === 'inner' ? R - 0.03 : R - 0.02);
  const shape = new THREE.Shape();
  for (let k = 0; k <= 96; k++) { const th = k / 96 * TAU, rr = sr * sec(th); k ? shape.lineTo(Math.cos(th) * rr, -Math.sin(th) * rr) : shape.moveTo(Math.cos(th) * rr, -Math.sin(th) * rr); }
  const sg = new THREE.ShapeGeometry(shape, 24); sg.rotateX(-Math.PI / 2);
  const soil = new THREE.Mesh(sg, soilMat); soil.position.y = soilY; soil.receiveShadow = true; g.add(soil); disp.push(sg);
  const mossG = new THREE.SphereGeometry(1, 14, 7, 0, TAU, 0, Math.PI / 2); disp.push(mossG);
  const mm = new THREE.MeshStandardMaterial({ map: tex('moss'), normalMap: nmap('moss', 4), roughness: 1 }); disp.push(mm);
  const nm = Math.round(sr * sr * 150), moss = new THREE.InstancedMesh(mossG, mm, nm), M = new THREE.Matrix4(), cc = new THREE.Color();
  for (let i = 0; i < nm; i++) {
    const th = rand(0, TAU), rr = sr * sec(th) * Math.sqrt(rand(0.03, 0.8)), s = rand(0.03, 0.075);
    const stone = Math.random() < 0.06;
    M.compose(V(Math.cos(th) * rr, soilY - 0.006, Math.sin(th) * rr), new THREE.Quaternion().setFromAxisAngle(UP, rand(0, TAU)), stone ? V(s * 0.35, s * 0.25, s * 0.3) : V(s, s * rand(0.12, 0.25), s * rand(0.6, 1)));
    moss.setMatrixAt(i, M);
    moss.setColorAt(i, stone ? cc.setHSL(0.08, 0.04, rand(0.25, 0.4)) : cc.setHSL(rand(0.2, 0.26), rand(0.3, 0.5), rand(0.45, 0.62)));
  }
  moss.receiveShadow = true; g.add(moss);
  g.rotation.y = rand(0, TAU); // 鉢の向きはランダム（手がかりにならない）
  return { group: g, top: H, half: R + 0.02, disp, extra: [moss] };
}

function makeStand(kind) {
  const g = new THREE.Group(), disp = [];
  const mat = new THREE.MeshPhysicalMaterial({ color: kind === 'board' ? '#7a5634' : '#2e170e', map: tex('keyaki'), roughness: 0.32, clearcoat: 0.5, clearcoatRoughness: 0.3 });
  disp.push(mat);
  const add = (geo, x, y, z) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); disp.push(geo); return o; };
  let H;
  if (kind === 'board') { H = 0.035; add(new THREE.CylinderGeometry(0.62, 0.62, H, 72), 0, H / 2, 0); }
  else { // 卓（懸崖用の高い丸卓）
    H = kind === 'high' ? 0.78 : 0.34;
    add(new THREE.CylinderGeometry(0.34, 0.34, 0.04, 48), 0, H - 0.02, 0);
    add(new THREE.CylinderGeometry(0.3, 0.3, 0.05, 48), 0, H - 0.065, 0);
    const n = 5, r0 = rand(0, TAU);
    for (let i = 0; i < n; i++) { const a = r0 + i / n * TAU; add(new THREE.CylinderGeometry(0.022, 0.03, H - 0.04, 10), Math.cos(a) * 0.25, (H - 0.04) / 2, Math.sin(a) * 0.25); }
    add(new THREE.TorusGeometry(0.25, 0.012, 8, 48), 0, 0.06, 0).rotation.x = Math.PI / 2;
  }
  return { group: g, H, disp };
}

// ================= 盆栽一式 =================
export function buildBonsai(style, spKey) {
  const sp = SPECIES[spKey], G = geos();
  const content = new THREE.Group();
  const disp = [];
  const potKind = style === 'kengai' ? 'tall' : style === 'hankengai' ? 'semi' : style === 'bunjin' ? 'small' : 'basin';
  const stand = makeStand(style === 'kengai' ? 'high' : style === 'hankengai' ? 'mid' : 'board');
  content.add(stand.group); disp.push(...stand.disp);
  const glazed = (spKey === 'momiji' || spKey === 'satsuki') ? Math.random() < 0.8 : Math.random() < 0.25;
  const pot = makePot(potKind, glazed); pot.group.position.y = stand.H; content.add(pot.group); disp.push(...pot.disp);
  const baseY = stand.H + pot.top - 0.02;

  const tree = new THREE.Group(); tree.position.y = baseY; content.add(tree);
  const barkMat = swayify(new THREE.MeshStandardMaterial({ map: tex(sp.bark), normalMap: nmap(sp.bark, 4), normalScale: new THREE.Vector2(1.4, 1.4), roughness: 0.95, metalness: 0 }));
  const jinMat = swayify(new THREE.MeshStandardMaterial({ map: tex('jin'), normalMap: nmap('jin', 3), roughness: 0.6, metalness: 0 }));
  disp.push(barkMat, jinMat);
  const T = { tree, sp, items: [], flowers: [], fill: [], barkMat, jinMat, disp };
  BUILD[style](T);

  const M = new THREE.Matrix4();
  const inst = (geo, mat, items) => {
    const m = new THREE.InstancedMesh(geo, mat, items.length);
    items.forEach((it, i) => { M.compose(it.p, it.q, it.s); m.setMatrixAt(i, M); m.setColorAt(i, it.c); });
    m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false;
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    tree.add(m); return m;
  };
  const geoFor = { tuft: G.tuft, spray: G.spray, leaf: G.leaf };
  const sets = [];
  if (T.items.length) sets.push({ mesh: inst(geoFor[sp.mode], sp.mode === 'tuft' ? pineMat(spKey, sp) : G.mats[sp.card], T.items), items: T.items });
  if (T.flowers.length) sets.push({ mesh: inst(G.leaf, G.mats.flower, T.flowers), items: T.flowers });

  // 画面に収めるための範囲（ローカル座標）
  let minY = stand.H < 0.1 ? -0.06 : stand.H, maxY = baseY + 0.3, R = Math.max(pot.half, 0.5);
  for (const it of T.items) {
    minY = Math.min(minY, baseY + it.p.y - 0.05); maxY = Math.max(maxY, baseY + it.p.y + 0.08);
    R = Math.max(R, Math.hypot(it.p.x, it.p.z) + 0.06);
  }

  const brown = new THREE.Color('#7a4a22'), tmpC = new THREE.Color(), tmpP = new THREE.Vector3(), tmpQ = new THREE.Quaternion(), spinQ = new THREE.Quaternion(), tmpS = new THREE.Vector3();
  let falling = false;
  const sw = { lag: 0, v: 0, fl: 0, t: 0 };
  return {
    content, style, spKey, bounds: { minY, maxY, R }, barkMat,
    startFall() {
      falling = true;
      for (const s of sets) for (const it of s.items) {
        it.delay = rand(0, 0.45); it.vx = rand(-0.35, 0.35); it.vz = rand(-0.35, 0.35); it.ph = rand(0, TAU); it.spin = rand(2, 7);
        it.ax = randDir();
      }
    },
    updateFall(t) {
      if (!falling) return;
      const floor = -baseY + 0.01;
      for (const s of sets) {
        s.items.forEach((it, i) => {
          const tt = Math.max(0, t - it.delay);
          if (s.filler) { // 内側の塊は縮んで消える
            const k = Math.max(0, 1 - tt * 2.5); tmpS.copy(it.s).multiplyScalar(k);
            M.compose(it.p, it.q, tmpS); s.mesh.setMatrixAt(i, M); return;
          }
          tmpP.copy(it.p);
          tmpP.x += it.vx * tt + Math.sin(tt * 5 + it.ph) * 0.03 * tt;
          tmpP.z += it.vz * tt;
          tmpP.y -= 1.0 * tt * tt;
          const tLand = Math.sqrt(Math.max(0, it.p.y - floor) / 1.0);
          if (tmpP.y < floor) tmpP.y = floor;
          spinQ.setFromAxisAngle(it.ax, Math.min(tt, tLand) * it.spin); tmpQ.copy(it.q).multiply(spinQ);
          M.compose(tmpP, tmpQ, it.s); s.mesh.setMatrixAt(i, M);
          tmpC.copy(it.c).lerp(brown, Math.min(1, tt * 1.4)); s.mesh.setColorAt(i, tmpC);
        });
        s.mesh.instanceMatrix.needsUpdate = true; if (s.mesh.instanceColor) s.mesh.instanceColor.needsUpdate = true;
      }
    },
    // w: 回転の角速度 (rad/s)。葉は遅れてしなり（ばね）、速く回すほど細かく震える
    sway(w, dt) {
      if (!(dt > 0)) return;
      const target = Math.max(-0.2, Math.min(0.2, w * 0.02));
      const acc = (target - sw.lag) * 90 - sw.v * 9;
      sw.v += acc * dt; sw.lag += sw.v * dt;
      sw.fl += (Math.min(2.4, Math.abs(w) * 0.2 + Math.abs(sw.v) * 2.2) - sw.fl) * Math.min(1, dt * 6);
      sw.t += dt;
      SWAY.uLag.value = sw.lag; SWAY.uFlutter.value = sw.fl; SWAY.uTime.value = sw.t;
    },
    // 神正面で木全体が金色に輝く（葉の素材は共有なので 0 に戻すこと）
    setGlow(k) {
      const c = new THREE.Color(1.0, 0.6, 0.12).multiplyScalar(k * 0.38);
      barkMat.emissive.copy(c);
      for (const st of sets) st.mesh.material.emissive.copy(c).multiplyScalar(0.8);
    },
    setBlush(b) { barkMat.emissive.setRGB(0.16 * b, 0.015 * b, 0.025 * b); },
    dispose() {
      for (const st of sets) st.mesh.material.emissive.setRGB(0, 0, 0);
      for (const d of disp) d.dispose();
      for (const s of sets) s.mesh.dispose();
      for (const e of pot.extra) e.dispose();
    }
  };
}

// ================= 和室シーン =================
export function createScene(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.92;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#1c130d');
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture;
  const camera = new THREE.PerspectiveCamera(30, 1, 0.05, 40);

  // 光：右手の障子越しの柔らかな昼光＋室内の反射光
  scene.add(new THREE.HemisphereLight(0xfff2dc, 0x4a3420, 0.35));
  const sun = new THREE.DirectionalLight(0xfff0d8, 0.9); // 正面からの控えめな拡散光（影なし）
  sun.position.set(1.5, 4.2, 4.2); sun.target.position.set(0, 0.6, 0);
  scene.add(sun, sun.target);
  const fillL = new THREE.DirectionalLight(0xc8d8ff, 0.3); fillL.position.set(-3, 2, 2); scene.add(fillL);

  // ---- 障子から差し込む光 ----
  // 画面の右外にある障子越しの日差し。和紙で和らいだ格子の影を床の間に落とす
  const cookie = ctex(512, 512, (g, w, h) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
    g.save(); g.beginPath(); g.ellipse(w / 2, h / 2, w * 0.47, h * 0.47, 0, 0, TAU); g.clip();
    g.fillStyle = '#fff1dc'; g.fillRect(0, 0, w, h);
    g.filter = 'blur(5px)'; g.fillStyle = 'rgba(40,28,18,.78)';
    for (let i = 1; i < 5; i++) g.fillRect(i * w / 5 - 5, 0, 10, h);   // 縦の組子
    for (let i = 1; i < 7; i++) g.fillRect(0, i * h / 7 - 4, w, 8);    // 横の組子
    g.filter = 'none'; g.restore();
    const gr = g.createRadialGradient(w / 2, h / 2, w * 0.2, w / 2, h / 2, w * 0.5); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.9)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  }, { clamp: true });
  const shojiL = new THREE.SpotLight(0xffe2b8, 16, 0, 0.42, 0.45, 0);
  shojiL.position.set(4.4, 2.5, 1.0); shojiL.target.position.set(-0.7, 0.45, -1.7);
  shojiL.map = cookie;
  shojiL.castShadow = true; shojiL.shadow.mapSize.set(2048, 2048);
  shojiL.shadow.camera.near = 1.5; shojiL.shadow.camera.far = 12; shojiL.shadow.bias = -0.0003; shojiL.shadow.normalBias = 0.02; shojiL.shadow.radius = 4;
  scene.add(shojiL, shojiL.target);
  // 光の筋（ごく淡い加算の帯）と、光の中を漂う埃
  const beamDir = shojiL.target.position.clone().sub(shojiL.position).normalize();
  const shaftT = ctex(256, 64, (g, w, h) => {
    const gx = g.createLinearGradient(0, 0, w, 0); gx.addColorStop(0, 'rgba(255,255,255,0)'); gx.addColorStop(0.2, 'rgba(255,255,255,1)'); gx.addColorStop(0.65, 'rgba(255,255,255,.6)'); gx.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gx; g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = 'destination-in';
    const gy = g.createLinearGradient(0, 0, 0, h); gy.addColorStop(0, 'rgba(0,0,0,0)'); gy.addColorStop(0.5, 'rgba(0,0,0,1)'); gy.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gy; g.fillRect(0, 0, w, h);
  }, { clamp: true });
  const shafts = new THREE.Group(); scene.add(shafts);
  {
    const toCam = V(0, 0.5, 1).normalize(), nrm = toCam.clone().addScaledVector(beamDir, -toCam.dot(beamDir)).normalize();
    const yAx = new THREE.Vector3().crossVectors(nrm, beamDir).normalize();
    const basis = new THREE.Matrix4().makeBasis(beamDir, yAx, nrm);
    for (let i = 0; i < 7; i++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(6.2, rand(0.18, 0.5)), new THREE.MeshBasicMaterial({
        map: shaftT, color: 0xffe2b0, transparent: true, opacity: rand(0.05, 0.1), blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false
      }));
      m.quaternion.setFromRotationMatrix(basis);
      m.position.copy(shojiL.position).addScaledVector(beamDir, 3.1).addScaledVector(yAx, rand(-0.5, 0.5)).addScaledVector(nrm, rand(-0.4, 0.2));
      m.renderOrder = 2; shafts.add(m);
    }
  }
  const dustN = 260, dustPos = new Float32Array(dustN * 3), dustSeed = [];
  for (let i = 0; i < dustN; i++) dustSeed.push({ t: rand(0.25, 0.95), a: rand(-0.55, 0.55), b: rand(-0.45, 0.45), ph: rand(0, TAU), sp: rand(0.02, 0.06) });
  const dustGeo = new THREE.BufferGeometry(); dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dustT = ctex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }, { clamp: true });
  const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ map: dustT, color: 0xffe9c8, size: 0.018, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }));
  dust.frustumCulled = false; dust.renderOrder = 3; scene.add(dust);
  const bY = new THREE.Vector3().crossVectors(beamDir, UP).normalize(), bZ = new THREE.Vector3().crossVectors(bY, beamDir).normalize();
  const beamLen = shojiL.position.distanceTo(shojiL.target.position) * 1.15, dv = new THREE.Vector3();
  function updateDust(time) {
    for (let i = 0; i < dustN; i++) {
      const d = dustSeed[i], t = d.t + Math.sin(time * d.sp + d.ph) * 0.03, R = 0.15 + t * 0.9;
      dv.copy(shojiL.position).addScaledVector(beamDir, t * beamLen)
        .addScaledVector(bY, (d.a + Math.sin(time * 0.13 + d.ph) * 0.05) * R)
        .addScaledVector(bZ, (d.b + Math.cos(time * 0.11 + d.ph * 1.7) * 0.05) * R);
      dv.y += Math.sin(time * 0.07 + d.ph) * 0.06;
      dustPos[i * 3] = dv.x; dustPos[i * 3 + 1] = dv.y; dustPos[i * 3 + 2] = dv.z;
    }
    dustGeo.attributes.position.needsUpdate = true;
  }
  updateDust(0);
  const glow = new THREE.PointLight(0xffe6c0, 3, 6, 1.6); glow.position.set(2.4, 1.2, -1.8); scene.add(glow);

  const FL = -0.32; // 畳の高さ
  const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.8, metalness: 0, ...o });
  const box = (w, h, d, mat, x, y, z, shadow = true) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.receiveShadow = true; m.castShadow = shadow; scene.add(m); return m; };
  const plane = (w, h, mat, x, y, z, ry = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.position.set(x, y, z); m.rotation.y = ry; m.receiveShadow = true; scene.add(m); return m; };

  // 畳（縁付き。床の間の前に敷き並べる）
  const tatamiT = tex('tatami');
  const tatamiMat = std({ map: tatamiT, bumpMap: tatamiT, bumpScale: 0.6, roughness: 0.85 });
  const mats = [[-3, 0.85, 0], [0, 0.85, 0], [3, 0.85, 0], [-3.75, 3.85, 1], [-2.25, 3.85, 1], [-0.75, 3.85, 1], [0.75, 3.85, 1], [2.25, 3.85, 1], [3.75, 3.85, 1]];
  for (const [x, z, rot] of mats) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 3), tatamiMat);
    m.rotation.x = -Math.PI / 2; if (!rot) m.rotation.z = Math.PI / 2;
    m.position.set(x, FL, z - 0.65); m.receiveShadow = true; scene.add(m);
  }
  // 床の間
  const AX0 = -2.9, AX1 = 1.15, ZB = -3.3, ZF = -1.72, FH = FL + 0.18;
  const keyakiT = tex('keyaki'); keyakiT.repeat.set(2, 1);
  box(AX1 - AX0, 0.16, ZF - ZB, new THREE.MeshPhysicalMaterial({ map: keyakiT, roughness: 0.3, clearcoat: 0.6, clearcoatRoughness: 0.25 }), (AX0 + AX1) / 2, FL + 0.1, (ZB + ZF) / 2, false);
  box(AX1 - AX0, 0.2, 0.1, new THREE.MeshPhysicalMaterial({ color: '#0b0908', roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05 }), (AX0 + AX1) / 2, FL + 0.1, ZF + 0.03, false); // 床框（黒漆）
  const jurakuT = tex('juraku'); jurakuT.repeat.set(3, 3);
  const juraku = std({ map: jurakuT, bumpMap: jurakuT, bumpScale: 1, roughness: 1 });
  plane(AX1 - AX0, 4, juraku, (AX0 + AX1) / 2, FH + 2, ZB);
  plane(ZF - ZB + 0.2, 4, juraku, AX0, FH + 2, (ZB + ZF) / 2, Math.PI / 2);
  const hinokiT = tex('hinoki');
  box(AX1 - AX0 + 0.1, 0.12, 0.1, std({ map: hinokiT, color: '#3a2414', roughness: 0.5 }), (AX0 + AX1) / 2, FH + 2.45, ZF, false); // 落とし掛け
  const plasterT = tex('plaster'); plasterT.repeat.set(4, 1);
  plane(AX1 - AX0 + 0.2, 1.6, std({ map: plasterT, roughness: 1 }), (AX0 + AX1) / 2, FH + 3.3, ZF - 0.02);
  const hashira = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.11, 5, 32), new THREE.MeshPhysicalMaterial({ map: tex('post'), roughness: 0.35, clearcoat: 0.4 }));
  hashira.position.set(AX1 + 0.08, FL + 2.5, ZF); hashira.castShadow = true; scene.add(hashira); // 床柱
  // 掛軸
  plane(0.62, 1.86, std({ map: tex('scroll'), roughness: 0.9 }), -1.35, FH + 1.55, ZB + 0.03);
  for (const y of [FH + 0.6, FH + 2.5]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.74, 12), std({ color: '#1a120c', roughness: 0.4 })); r.rotation.z = Math.PI / 2; r.position.set(-1.35, y, ZB + 0.05); scene.add(r); }
  // 水石（添配）
  const stoneG = new THREE.IcosahedronGeometry(0.16, 3), spos = stoneG.attributes.position, sv = new THREE.Vector3();
  for (let i = 0; i < spos.count; i++) { sv.fromBufferAttribute(spos, i); const k = 1 + 0.25 * Math.sin(sv.x * 18) * Math.cos(sv.z * 15) + 0.15 * Math.sin(sv.y * 25); sv.multiplyScalar(k); sv.y = Math.max(sv.y * 1.3, -0.02); spos.setXYZ(i, sv.x * 1.5, sv.y, sv.z * 0.8); }
  stoneG.computeVertexNormals();
  const stone = new THREE.Mesh(stoneG, new THREE.MeshPhysicalMaterial({ color: '#222120', roughness: 0.45, clearcoat: 0.3 })); stone.position.set(-2.35, FH + 0.04, -2.5); stone.castShadow = true; scene.add(stone);
  box(0.62, 0.03, 0.34, new THREE.MeshPhysicalMaterial({ map: keyakiT, color: '#5a3018', roughness: 0.3, clearcoat: 0.6 }), -2.35, FH + 0.015, -2.5);
  // 付書院（障子窓）
  const shojiT = tex('shoji');
  plane(2.6, 4, std({ map: plasterT, roughness: 1 }), AX1 + 1.45, FH + 2, -2.6);
  box(2.4, 0.06, 0.45, new THREE.MeshPhysicalMaterial({ map: keyakiT, roughness: 0.3, clearcoat: 0.5 }), AX1 + 1.45, FL + 0.75, -2.38);
  const shoji = plane(2.2, 1.35, new THREE.MeshStandardMaterial({ map: shojiT, emissive: '#ffe9c4', emissiveMap: shojiT, emissiveIntensity: 1.25, roughness: 1 }), AX1 + 1.45, FL + 1.48, -2.58);
  shoji.receiveShadow = false;

  // コンベア（白木のローラー）
  const conveyor = new THREE.Group(); scene.add(conveyor);
  const railMat = std({ map: tex('hinoki'), color: '#6b4a2c', roughness: 0.5 });
  for (const z of [-0.72, 0.72]) { const r = new THREE.Mesh(new THREE.BoxGeometry(20, 0.12, 0.07), railMat); r.position.set(0, -0.15, z); r.receiveShadow = true; r.castShadow = true; conveyor.add(r); }
  const rollerMat = std({ map: tex('hinoki'), roughness: 0.45 });
  const rollerGeo = new THREE.CylinderGeometry(0.055, 0.055, 1.38, 20);
  const rollers = [];
  for (let x = -10; x <= 10; x += 0.34) {
    const r = new THREE.Mesh(rollerGeo, rollerMat); r.rotation.x = Math.PI / 2; r.position.set(x, -0.15, 0);
    r.receiveShadow = true; conveyor.add(r); rollers.push(r);
  }
  for (const x of [-9, -6, -3, 0, 3, 6, 9]) for (const z of [-0.72, 0.72]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.12, 0.07), railMat); l.position.set(x, FL + 0.06, z); conveyor.add(l); }

  // 回転台（スライド用 carrier > 回転用 spin）
  const carrier = new THREE.Group(); scene.add(carrier);
  const spin = new THREE.Group(); carrier.add(spin);
  const ttT = ctex(512, 512, (g, w, h) => {
    g.fillStyle = '#8a5f3a'; g.fillRect(0, 0, w, h);
    for (let r = 4; r < 256; r += rand(3, 9)) { g.strokeStyle = pick(['#7a5232', '#986c45', '#6e4828']); g.lineWidth = rand(1, 3); g.beginPath(); g.arc(256, 256, r, 0, TAU); g.stroke(); }
    g.strokeStyle = 'rgba(30,18,8,.6)'; g.lineWidth = 3;
    for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; g.beginPath(); g.moveTo(256 + Math.cos(a) * 228, 256 + Math.sin(a) * 228); g.lineTo(256 + Math.cos(a) * 250, 256 + Math.sin(a) * 250); g.stroke(); }
  });
  const side = new THREE.MeshPhysicalMaterial({ color: '#3a2414', roughness: 0.35, clearcoat: 0.5 });
  const topM = new THREE.MeshPhysicalMaterial({ map: ttT, roughness: 0.4, clearcoat: 0.4 });
  const table = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.82, 0.06, 96), [side, topM, side]);
  table.position.y = -0.03; table.receiveShadow = true; table.castShadow = true; spin.add(table);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.55, 0.04, 48), side); hub.position.y = -0.08; carrier.add(hub);

  // 本当の正面を示す朱の矢印
  const marker = new THREE.Group();
  const mm = new THREE.MeshStandardMaterial({ color: '#e0302a', emissive: '#7a0d08', roughness: 0.4 });
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.15, 20), mm); cone.rotation.x = -Math.PI / 2; marker.add(cone);
  const stem = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.015, 0.12), mm); stem.position.z = 0.12; marker.add(stem);
  marker.position.set(0, 0.03, 0.7); marker.visible = false; spin.add(marker);

  // ---- 仕上げ：被写界深度（盆栽にピント、背景と手前をぼかす）と周辺減光 ----
  // 深度はメイン描画のものを使うので、葉カードの透明部分も正しく扱える
  let post = null;
  try {
    const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
    rt.depthTexture = new THREE.DepthTexture(4, 4);
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        tColor: { value: rt.texture }, tDepth: { value: rt.depthTexture }, uRes: { value: new THREE.Vector2(4, 4) },
        uNear: { value: camera.near }, uFar: { value: camera.far }, uFocus: { value: 4 }, uRange: { value: 0.6 },
        uAperture: { value: 10 }, uMaxR: { value: 8 }, uVig: { value: 0.55 }
      },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: `
        #include <packing>
        uniform sampler2D tColor; uniform sampler2D tDepth; uniform vec2 uRes;
        uniform float uNear, uFar, uFocus, uRange, uAperture, uMaxR, uVig;
        varying vec2 vUv;
        float coc(vec2 uv) {
          float z = -perspectiveDepthToViewZ(texture2D(tDepth, uv).x, uNear, uFar);
          return min(uMaxR, uAperture * max(0.0, abs(z - uFocus) - uRange) / z);
        }
        void main() {
          vec3 col = texture2D(tColor, vUv).rgb;
          float c0 = coc(vUv);
          if (c0 > 0.6) {
            vec3 acc = col; float ws = 1.0;
            for (int i = 0; i < 28; i++) {
              float fi = float(i) + 0.5, r = sqrt(fi / 28.0) * c0, a = fi * 2.39996;
              vec2 uv = vUv + vec2(cos(a), sin(a)) * r / uRes;
              float w = smoothstep(r - 1.5, r + 0.5, coc(uv)); // ピントの合った物は背景ににじませない
              acc += texture2D(tColor, uv).rgb * w; ws += w;
            }
            col = acc / ws;
          }
          vec2 q = vUv - 0.5;
          col *= 1.0 - uVig * dot(q, q) * 1.5;
          gl_FragColor = vec4(col, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
      depthTest: false, depthWrite: false
    });
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); quad.frustumCulled = false;
    const pScene = new THREE.Scene(); pScene.add(quad);
    post = { rt, mat, pScene, pCam: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), on: true, times: [], last: 0 };
  } catch (e) { post = null; }

  // ---- PERFECT の花吹雪 ----
  // 木の頂から噴き上がる花びらと、上から舞い落ちる花びら。神正面では金箔も混ざる
  const PN = 760;
  const petalT = ctex(128, 128, (g) => {
    g.beginPath(); g.moveTo(64, 122);
    g.bezierCurveTo(10, 96, 8, 30, 40, 10); g.lineTo(64, 24); g.lineTo(88, 10);
    g.bezierCurveTo(120, 30, 118, 96, 64, 122); g.closePath();
    const gr = g.createLinearGradient(0, 122, 0, 10); gr.addColorStop(0, grey(72)); gr.addColorStop(0.5, grey(92)); gr.addColorStop(1, grey(100));
    g.fillStyle = gr; g.fill();
    g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(64, 118); g.lineTo(64, 40); g.stroke();
  }, { clamp: true });
  const petalMat = new THREE.MeshStandardMaterial({ map: petalT, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.6, emissive: '#ffffff', emissiveMap: petalT, emissiveIntensity: 0.22 });
  const petals = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), petalMat, PN);
  petals.frustumCulled = false; petals.renderOrder = 4; scene.add(petals);
  const PP = Array.from({ length: PN }, () => ({ on: false, p: new THREE.Vector3(), v: new THREE.Vector3(), ax: new THREE.Vector3(), q: new THREE.Quaternion(), s: 0, age: 0, life: 0, ph: 0, spin: 0 }));
  const PINKS = ['#ffb3c7', '#ff9fb8', '#ffc0d0', '#ffd6e0', '#fff0f4', '#ff8aa8'], GOLDS = ['#ffd76a', '#f4c24a', '#fff0b0'];
  const pc = new THREE.Color(), pm = new THREE.Matrix4(), pq = new THREE.Quaternion(), ps = new THREE.Vector3(), zero = new THREE.Vector3();
  const hideAll = () => { pm.makeScale(0, 0, 0); for (let i = 0; i < PN; i++) petals.setMatrixAt(i, pm); petals.instanceMatrix.needsUpdate = true; };
  hideAll(); petals.visible = false;
  let petalLive = 0;
  function celebrate(god) {
    const Hh = cam.dist * Math.tan(camera.fov * Math.PI / 360), Wh = Hh * camera.aspect;
    const top = current ? current.bounds.maxY - 0.1 : cam.y + Hh * 0.3;
    const n = god ? PN : 380;
    petals.visible = true; petalLive = n;
    for (let i = 0; i < PN; i++) {
      const P = PP[i]; P.on = i < n; if (!P.on) continue;
      const burst = i < n * 0.5;
      if (burst) { // 頂から噴き上がる（神正面は二段）
        const second = god && i > n * 0.28;
        const a = rand(0, TAU), sp = rand(1.2, 3.4) * (god ? 1.3 : 1) * (second ? 1.2 : 1);
        P.p.set(rand(-0.08, 0.08), top + rand(-0.05, 0.1), rand(-0.08, 0.08));
        P.v.set(Math.cos(a) * sp, rand(1.8, 3.6) * (god ? 1.2 : 1), Math.sin(a) * sp * 0.7 + 0.4);
        P.age = second ? -rand(0.75, 0.95) : -rand(0, 0.25);
      } else { // 上から舞い落ちる（手前のものはボケる）
        P.p.set(rand(-Wh * 1.1, Wh * 1.1), cam.y + Hh * rand(0.95, 1.9), rand(-0.9, cam.dist * 0.6));
        P.v.set(rand(-0.15, 0.15), -rand(0.35, 0.7), rand(-0.05, 0.1));
        P.age = -rand(0, 0.9);
      }
      P.life = rand(3.4, 4.8); P.s = rand(0.05, 0.08) * (Math.random() < 0.12 ? 1.4 : 1);
      P.ax.copy(randDir()); P.spin = rand(3, 9); P.ph = rand(0, TAU); P.q.setFromEuler(new THREE.Euler(rand(0, TAU), rand(0, TAU), 0));
      const gold = god && Math.random() < 0.4;
      petals.setColorAt(i, pc.set(pick(gold ? GOLDS : PINKS)));
      if (gold) P.s *= 0.7;
    }
    for (let i = n; i < PN; i++) { pm.makeScale(0, 0, 0); petals.setMatrixAt(i, pm); }
    petals.instanceColor.needsUpdate = true;
  }
  let petalPrev = 0;
  function updatePetals(time) {
    const dt = Math.min(0.05, Math.max(0, time - petalPrev)); petalPrev = time;
    if (!petals.visible) return;
    let alive = 0;
    for (let i = 0; i < PN; i++) {
      const P = PP[i]; if (!P.on) continue;
      P.age += dt;
      if (P.age < 0) { pm.makeScale(0, 0, 0); petals.setMatrixAt(i, pm); alive++; continue; }
      if (P.age > P.life) { P.on = false; pm.makeScale(0, 0, 0); petals.setMatrixAt(i, pm); continue; }
      alive++;
      // 空気抵抗で終端速度に近づき、ひらひらと横に揺れる
      P.v.y -= 2.2 * dt; P.v.multiplyScalar(Math.exp(-2.4 * dt));
      if (P.v.y < -0.55) P.v.y = -0.55;
      P.p.addScaledVector(P.v, dt);
      P.p.x += Math.sin(P.age * 2.2 + P.ph) * 0.25 * dt; P.p.z += Math.cos(P.age * 1.7 + P.ph) * 0.15 * dt;
      pq.setFromAxisAngle(P.ax, P.age * P.spin); pq.premultiply(P.q);
      const k = Math.min(1, P.age * 8) * Math.min(1, (P.life - P.age) * 2);
      ps.setScalar(P.s * k);
      pm.compose(P.p, pq, ps); petals.setMatrixAt(i, pm);
    }
    petals.instanceMatrix.needsUpdate = true;
    if (!alive) { petals.visible = false; hideAll(); }
  }

  // 室内の環境光を少し抑えて、障子からの光を際立たせる
  const envK = 0.5;
  const damp = o => { const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : []; for (const m of ms) if ('envMapIntensity' in m) m.envMapIntensity = envK; };
  scene.traverse(damp);

  const cam = { y: 0.6, dist: 4 };
  const EL = 0.14;
  let current = null;

  // 盆栽の頂点が画面上端から TOP 割の位置（上部の表示の下）に来るよう距離と注視点を決める
  function fit(b, w, h) {
    const aspect = w / h, fov = camera.fov * Math.PI / 180, tv = Math.tan(fov / 2);
    const TOP = h < 560 ? 0.17 : 0.13, BOT = 0.03;
    const span = (b.maxY - b.minY) + b.R * 0.25; // 手前に張り出す分の余裕
    let Hh = Math.max(span / (2 * (1 - TOP - BOT)), (b.R * (aspect < 0.8 ? 0.92 : 1.08)) / aspect);
    // 上下の余白の中央に盆栽の中心が来るように（縦長画面でも下が空きすぎない）
    const fc = (TOP + 1 - BOT) / 2, yc = (b.maxY + b.minY) / 2 + b.R * 0.06;
    // 判定後に手前に出る赤い矢印（台の手前）が、横長の画面でも下で切れないよう、入るまで少し引く
    const sE = Math.sin(EL), cE = Math.cos(EL), mz = marker.position.z + 0.1;
    for (let i = 0; i < 30; i++) {
      const dist = Hh / tv + b.R * 0.45, y = yc - Hh * (1 - 2 * fc);
      const dy = -0.01 - (y + sE * dist), dz = mz - cE * dist;   // 矢印の先（カメラから見た位置）
      const depth = -dy * sE - dz * cE, vy = dy * cE - dz * sE;
      if (vy / (depth * tv) > -0.97) break;
      Hh *= 1.04;
    }
    return { y: yc - Hh * (1 - 2 * fc), dist: Hh / tv + b.R * 0.45 };
  }

  return {
    renderer, scene, camera, carrier, spin, marker, rollers,
    resize(w, h) {
      renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
      if (post) {
        const v = renderer.getDrawingBufferSize(new THREE.Vector2());
        post.rt.setSize(v.x, v.y); post.mat.uniforms.uRes.value.copy(v);
        post.mat.uniforms.uAperture.value = v.y * 0.03; post.mat.uniforms.uMaxR.value = v.y * 0.012;
      }
    },
    setBonsai(b) {
      if (current) { spin.remove(current.content); current.dispose(); }
      current = b; if (b) { b.content.traverse(damp); spin.add(b.content); }
    },
    get bonsai() { return current; },
    frameTarget(w, h) { return current ? fit(current.bounds, w, h) : { y: 0.6, dist: 4 }; },
    updateCamera(target, k) {
      cam.y += (target.y - cam.y) * k; cam.dist += (target.dist - cam.dist) * k;
      camera.position.set(0, cam.y + Math.sin(EL) * cam.dist, Math.cos(EL) * cam.dist);
      camera.lookAt(0, cam.y, 0);
    },
    snapCamera(target) { cam.y = target.y; cam.dist = target.dist; this.updateCamera(target, 1); },
    celebrate,
    punch() { cam.dist *= 0.86; }, // カメラが一瞬寄って、ゆっくり戻る
    render() {
      updateDust(performance.now() / 1000);
      updatePetals(performance.now() / 1000);
      if (!post || !post.on) { renderer.render(scene, camera); return; }
      const u = post.mat.uniforms;
      u.uFocus.value = cam.dist; u.uRange.value = current ? current.bounds.R * 0.9 : 0.6;
      renderer.setRenderTarget(post.rt); renderer.render(scene, camera);
      renderer.setRenderTarget(null); renderer.render(post.pScene, post.pCam);
      // 重い端末では自動的に仕上げ処理を切る
      const t = performance.now();
      if (post.last) { post.times.push(t - post.last); if (post.times.length > 90) post.times.shift(); }
      post.last = t;
      if (post.times.length >= 90) {
        const avg = post.times.reduce((a, b) => a + b, 0) / post.times.length;
        if (avg > 42) { post.on = false; post.rt.dispose(); }
        post.times.length = 0;
      }
    },
    setPost(on) { if (post) post.on = on; }
  };
}
