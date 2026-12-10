// 3D 盆栽の生成と床の間シーン（three.js）
// 座標系：Y が上、+Z が鑑賞者側。各盆栽はローカル +Z を「正面」として作る。
import * as THREE from 'three';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const rand = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const TAU = Math.PI * 2;

// ---------------- 手続き生成テクスチャ ----------------
function ctex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  return t;
}
function speckle(g, w, h, cols, n, sw, sh, alpha = [0.2, 0.6]) {
  for (let i = 0; i < n; i++) {
    g.globalAlpha = rand(...alpha); g.fillStyle = pick(cols);
    g.fillRect(rand(0, w), rand(0, h), rand(...sw), rand(...sh));
  }
  g.globalAlpha = 1;
}
const MAKERS = {
  pine: () => ctex(256, 128, (g, w, h) => {
    g.fillStyle = '#433429'; g.fillRect(0, 0, w, h);
    speckle(g, w, h, ['#5d4b3c', '#3a2c22', '#6e5b49', '#2a2019', '#7b6855'], 260, [12, 46], [6, 20], [0.5, 0.9]);
    g.strokeStyle = '#1c1410'; g.lineWidth = 1.5;
    for (let i = 0; i < 70; i++) { const x = rand(0, w), y = rand(0, h); g.beginPath(); g.moveTo(x, y); g.lineTo(x + rand(10, 40), y + rand(-4, 4)); g.stroke(); }
  }),
  redpine: () => ctex(256, 128, (g, w, h) => {
    g.fillStyle = '#8c4a2a'; g.fillRect(0, 0, w, h);
    speckle(g, w, h, ['#a65a32', '#c0703f', '#6e3a22', '#7d6a5a', '#b5643a'], 260, [10, 40], [5, 16], [0.5, 0.9]);
    g.strokeStyle = '#3a1f12'; g.lineWidth = 1.2;
    for (let i = 0; i < 50; i++) { const x = rand(0, w), y = rand(0, h); g.beginPath(); g.moveTo(x, y); g.lineTo(x + rand(10, 30), y + rand(-3, 3)); g.stroke(); }
  }),
  shimpaku: () => ctex(256, 128, (g, w, h) => {
    g.fillStyle = '#6a3c28'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 140; i++) {
      g.strokeStyle = pick(['#7d4a33', '#55301f', '#8a5a40', '#4a2a1a']); g.lineWidth = rand(1, 3); g.globalAlpha = 0.7;
      const y = rand(0, h); g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * .3, y + rand(-8, 8), w * .7, y + rand(-8, 8), w, y); g.stroke();
    }
    g.globalAlpha = 1;
    // 舎利（白く枯れた部分）が螺旋状に走る
    for (let x = 0; x < w; x += 1) {
      const c = h * 0.32 + Math.sin(x / w * TAU) * h * 0.16, bw = h * (0.16 + 0.05 * Math.sin(x / 19));
      g.fillStyle = '#e4ddd0'; g.fillRect(x, c - bw / 2, 1.5, bw);
      g.fillStyle = 'rgba(120,110,95,.5)'; g.fillRect(x, c - bw / 2 + rand(0, bw), 1.5, 1);
    }
  }),
  maple: () => ctex(256, 128, (g, w, h) => {
    g.fillStyle = '#7a7266'; g.fillRect(0, 0, w, h);
    speckle(g, w, h, ['#8a8276', '#6a6358', '#958d80', '#5e584f'], 400, [2, 10], [2, 5], [0.3, 0.7]);
  }),
  smooth: () => ctex(256, 128, (g, w, h) => {
    g.fillStyle = '#6b5141'; g.fillRect(0, 0, w, h);
    speckle(g, w, h, ['#7c5f4c', '#5a4234', '#8a6c58'], 300, [8, 30], [1, 3], [0.3, 0.7]);
  }),
  jin: () => ctex(128, 64, (g, w, h) => {
    g.fillStyle = '#e6e0d4'; g.fillRect(0, 0, w, h);
    speckle(g, w, h, ['#c9c1b2', '#f4f0e8', '#b0a796'], 120, [10, 40], [1, 2], [0.4, 0.8]);
  }),
  moss: () => ctex(256, 256, (g, w, h) => {
    g.fillStyle = '#4a3a2a'; g.fillRect(0, 0, w, h);
    speckle(g, w, h, ['#4f6b2a', '#6d8a35', '#3c5521', '#8aa04a', '#5f7a2e'], 2600, [2, 7], [2, 7], [0.6, 1]);
    speckle(g, w, h, ['#6b5a45', '#3a2d20'], 300, [1, 4], [1, 4], [0.5, 0.9]);
  }),
  turntable: () => ctex(512, 512, (g, w, h) => {
    g.fillStyle = '#9a7048'; g.fillRect(0, 0, w, h);
    for (let r = 4; r < 256; r += rand(4, 10)) { g.strokeStyle = pick(['#86603c', '#a87d52', '#7a5534']); g.lineWidth = rand(1, 3); g.beginPath(); g.arc(256, 256, r, 0, TAU); g.stroke(); }
    g.strokeStyle = 'rgba(40,25,10,.55)'; g.lineWidth = 3;
    for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; g.beginPath(); g.moveTo(256 + Math.cos(a) * 226, 256 + Math.sin(a) * 226); g.lineTo(256 + Math.cos(a) * 250, 256 + Math.sin(a) * 250); g.stroke(); }
  }),
  floor: () => ctex(512, 512, (g, w, h) => {
    for (let i = 0; i < 8; i++) {
      g.fillStyle = pick(['#4a301d', '#553822', '#3f2818', '#5c3d25']); g.fillRect(0, i * 64, w, 64);
      g.strokeStyle = 'rgba(0,0,0,.25)'; for (let k = 0; k < 14; k++) { g.lineWidth = rand(.5, 2); g.beginPath(); const y = i * 64 + rand(4, 60); g.moveTo(0, y); g.bezierCurveTo(170, y + rand(-6, 6), 340, y + rand(-6, 6), w, y); g.stroke(); }
      g.fillStyle = '#1a0f08'; g.fillRect(0, i * 64, w, 2);
    }
  }),
  wall: () => ctex(512, 512, (g, w, h) => {
    g.fillStyle = '#c9b085'; g.fillRect(0, 0, w, h);
    speckle(g, w, h, ['#b89d70', '#d6bf95', '#a88c60', '#e0cba3'], 5000, [1, 3], [1, 3], [0.3, 0.8]);
    g.strokeStyle = 'rgba(90,70,40,.35)'; for (let i = 0; i < 500; i++) { const x = rand(0, w), y = rand(0, h), a = rand(0, TAU); g.lineWidth = .7; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 6, y + Math.sin(a) * 6); g.stroke(); }
  }),
  scroll: () => ctex(256, 768, (g, w, h) => {
    g.fillStyle = '#3f5137'; g.fillRect(0, 0, w, h);
    speckle(g, w, h, ['#4c6142', '#34452d', '#5a6e4c'], 900, [2, 6], [2, 6], [0.4, 0.8]);
    g.fillStyle = '#b89a5e'; g.fillRect(14, 100, w - 28, h - 200);
    g.fillStyle = '#f1e8d2'; g.fillRect(24, 120, w - 48, h - 240);
    g.fillStyle = '#16120e'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '800 150px "Shippori Mincho","Hiragino Mincho ProN","Yu Mincho",serif';
    g.fillText('正', w / 2, 300); g.fillText('面', w / 2, 470);
    g.fillStyle = '#b0281c'; g.fillRect(w / 2 + 30, 560, 30, 30);
  }),
  seal: () => ctex(128, 128, (g, w, h) => {
    g.fillStyle = '#c62a1e'; g.beginPath(); g.roundRect(6, 6, w - 12, h - 12, 14); g.fill();
    g.strokeStyle = '#fbe9dc'; g.lineWidth = 6; g.strokeRect(18, 18, w - 36, h - 36);
    g.fillStyle = '#fbe9dc'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '800 70px "Shippori Mincho","Hiragino Mincho ProN",serif'; g.fillText('俺', w / 2, h / 2 + 4);
  })
};
const TEX = {};
const tex = name => TEX[name] || (TEX[name] = MAKERS[name]());

// ---------------- 樹種 ----------------
export const SPECIES = {
  kuromatsu: { bark: 'pine', leaf: 'blob', size: 0.05, density: 420, hsl: [0.30, 0.38, 0.16] },
  akamatsu: { bark: 'redpine', leaf: 'blob', size: 0.05, density: 360, hsl: [0.25, 0.34, 0.21] },
  goyo: { bark: 'pine', leaf: 'blob', size: 0.042, density: 520, hsl: [0.40, 0.24, 0.24] },
  shimpaku: { bark: 'shimpaku', leaf: 'blob', size: 0.034, density: 820, hsl: [0.24, 0.48, 0.23], jin: true },
  momiji: { bark: 'maple', leaf: 'maple', size: 0.045, density: 600, colors: ['#b8261c', '#d0401f', '#e0641f', '#c93a2a', '#e8a02a', '#9e1f1a'], big: 1.15 },
  satsuki: { bark: 'smooth', leaf: 'blob', size: 0.026, density: 1150, hsl: [0.27, 0.5, 0.16], flowers: ['#ff5c9d', '#f7a1c4', '#ffffff', '#e23c74'], big: 1.1 }
};
export const STYLE_SPECIES = {
  moyogi: ['kuromatsu', 'shimpaku', 'momiji', 'satsuki', 'goyo'],
  chokkan: ['kuromatsu', 'akamatsu', 'goyo'],
  shakan: ['kuromatsu', 'shimpaku', 'satsuki'],
  sokan: ['momiji', 'kuromatsu', 'goyo'],
  kengai: ['shimpaku', 'kuromatsu', 'satsuki'],
  hankengai: ['shimpaku', 'satsuki', 'goyo'],
  bunjin: ['akamatsu', 'shimpaku']
};

// ---------------- 共有ジオメトリ ----------------
let GEO = null;
function geos() {
  if (GEO) return GEO;
  const leafShape = new THREE.Shape();
  for (let k = 0; k <= 60; k++) {
    const th = k / 60 * TAU, r = 0.45 + 0.55 * Math.pow(Math.abs(Math.cos(th * 2.5)), 0.7);
    const x = Math.cos(th + Math.PI / 2) * r, y = Math.sin(th + Math.PI / 2) * r * 0.95;
    k ? leafShape.lineTo(x, y) : leafShape.moveTo(x, y);
  }
  const maple = new THREE.ShapeGeometry(leafShape); maple.rotateX(-Math.PI / 2);
  const fShape = new THREE.Shape();
  for (let k = 0; k <= 50; k++) {
    const th = k / 50 * TAU, r = 0.35 + 0.65 * Math.abs(Math.cos(th * 2.5));
    k ? fShape.lineTo(Math.cos(th) * r, Math.sin(th) * r) : fShape.moveTo(Math.cos(th) * r, Math.sin(th) * r);
  }
  const flower = new THREE.ShapeGeometry(fShape); flower.rotateX(-Math.PI / 2);
  GEO = {
    blob: new THREE.IcosahedronGeometry(1, 1),
    maple, flower,
    blobMat: new THREE.MeshStandardMaterial({ roughness: 0.88, metalness: 0 }),
    mapleMat: new THREE.MeshStandardMaterial({ roughness: 0.65, metalness: 0, side: THREE.DoubleSide }),
    flowerMat: new THREE.MeshStandardMaterial({ roughness: 0.5, metalness: 0, side: THREE.DoubleSide, emissive: 0x220a12 })
  };
  return GEO;
}

// ---------------- 幹・枝（先細りのチューブ） ----------------
function taperTube(pts, r0, r1, o = {}) {
  const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  const tub = o.tub || Math.max(12, pts.length * 7), rad = o.rad || 10;
  const geo = new THREE.TubeGeometry(curve, tub, 1, rad, false);
  const pos = geo.attributes.position, v = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i <= tub; i++) {
    const t = i / tub; curve.getPointAt(t, c);
    let r = r0 + (r1 - r0) * Math.pow(t, o.pow || 0.8);
    if (o.flare) r *= 1 + o.flare * Math.pow(Math.max(0, 1 - t / 0.14), 2);
    for (let j = 0; j <= rad; j++) {
      const k = i * (rad + 1) + j;
      v.fromBufferAttribute(pos, k).sub(c).multiplyScalar(r).add(c);
      pos.setXYZ(k, v.x, v.y, v.z);
    }
  }
  pos.needsUpdate = true; geo.computeVertexNormals();
  return { geo, curve };
}

function tube(T, pts, r0, r1, mat, o) {
  const { geo, curve } = taperTube(pts, r0, r1, o);
  const m = new THREE.Mesh(geo, mat || T.barkMat);
  m.castShadow = true; m.receiveShadow = true;
  T.tree.add(m); T.disp.push(geo);
  // 枝先の切り口を隠す小球
  if (o && o.cap) {
    const s = new THREE.Mesh(new THREE.SphereGeometry(r1 * 1.05, 8, 6), mat || T.barkMat);
    s.position.copy(pts[pts.length - 1]); T.tree.add(s); T.disp.push(s.geometry);
  }
  return curve;
}

const hsl = new THREE.Color();
function leafColor(T, yRel) {
  const sp = T.sp;
  if (sp.colors) {
    const c = new THREE.Color(pick(sp.colors));
    c.offsetHSL(rand(-0.015, 0.015), rand(-0.05, 0.05), rand(-0.06, 0.06) + yRel * 0.05);
    return c;
  }
  const [h, s, l] = sp.hsl;
  return new THREE.Color().setHSL(h + rand(-0.02, 0.02), s + rand(-0.06, 0.06), Math.max(0.05, l + rand(-0.05, 0.05) + yRel * 0.07));
}

// 葉の塊（雲状の棚）。c:中心, dir:枝の向き(XZ単位ベクトル), a/b:半径, th:厚み
function addPad(T, c, dir, a, b, th, mul = 1) {
  const sp = T.sp, big = sp.big || 1;
  a *= big; b *= big;
  const perp = V(-dir.z, 0, dir.x);
  const n = Math.min(320, Math.round(sp.density * Math.PI * a * b * mul));
  for (let i = 0; i < n; i++) {
    const r = Math.sqrt(Math.random()), t = Math.random() * TAU, u = r * Math.cos(t), w = r * Math.sin(t);
    const dome = Math.sqrt(Math.max(0, 1 - r * r));
    const yRel = dome * rand(-0.2, 1) - 0.1;
    const p = c.clone().addScaledVector(dir, a * u).addScaledVector(perp, b * w);
    p.y += th * yRel;
    const s = sp.size * rand(0.7, 1.3);
    let q, sc;
    if (sp.leaf === 'maple') {
      q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rand(-0.6, 0.6), rand(0, TAU), rand(-0.6, 0.6)));
      sc = V(s, s, s);
    } else {
      q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rand(0, TAU), rand(0, TAU), rand(0, TAU)));
      sc = V(s, s * 0.72, s);
    }
    T.items.push({ p, q, s: sc, c: leafColor(T, yRel) });
    if (sp.flowers && yRel > 0.25 && Math.random() < 0.32) {
      const fp = p.clone(); fp.y += s * 0.6;
      const fq = new THREE.Quaternion().setFromEuler(new THREE.Euler(rand(-0.4, 0.4), rand(0, TAU), rand(-0.4, 0.4)));
      const fs = sp.size * rand(1.4, 1.9);
      T.flowers.push({ p: fp, q: fq, s: V(fs, fs, fs), c: new THREE.Color(pick(sp.flowers)) });
    }
  }
}

const sideA = sd => (sd > 0 ? rand(-0.42, 0.06) : Math.PI + rand(-0.06, 0.42)); // 左右（やや奥）
const backA = () => -Math.PI / 2 + rand(-0.6, 0.6);                               // 奥
const dirOf = a => V(Math.cos(a), 0, Math.sin(a));

function branch(T, curve, s, a, L, R0, o = {}) {
  const O = curve.getPointAt(s), d = dirOf(a);
  const droop = o.droop || 0;
  const pts = [
    O.clone(),
    O.clone().addScaledVector(d, L * 0.3).add(V(0, -0.01 - droop * 0.3, 0)),
    O.clone().addScaledVector(d, L * 0.65).add(V(rand(-0.02, 0.02), -0.035 - droop * 0.7, rand(-0.02, 0.02))),
    O.clone().addScaledVector(d, L).add(V(0, -0.015 - droop, 0))
  ];
  const r = Math.max(0.012, R0 * (1 - 0.75 * Math.pow(s, 0.8)) * 0.55);
  tube(T, pts, r, 0.008, null, { tub: 14, rad: 6 });
  addPad(T, pts[3].clone().add(V(0, 0.03, 0)), d, L * 0.42 + 0.07, L * 0.32 + 0.07, o.th || 0.075);
}

function apex(T, top, a = 0.16, b = 0.14, th = 0.12) {
  addPad(T, top.clone().add(V(0, 0.03, 0)), dirOf(rand(0, TAU)), a, b, th);
}

function roots(T, R0, bias = 0, scale = 1) {
  for (let i = 0; i < 8; i++) { // 八方根張り
    const a = i / 8 * TAU + rand(-0.2, 0.2), c = Math.cos(a), s = Math.sin(a);
    let st = 0.5 + 0.35 * Math.abs(c) + 0.3 * Math.max(0, s) - 0.22 * Math.max(0, -s) + bias * c * 0.35;
    st = Math.max(0.22, st) * scale;
    const len = 0.06 + 0.17 * st, r = R0 * 0.55 * st;
    tube(T, [V(c * 0.015, 0.045, s * 0.015), V(c * len * 0.4, 0.012, s * len * 0.4), V(c * len * 0.75, -0.002, s * len * 0.75), V(c * len, -0.012, s * len)],
      r, r * 0.15, null, { tub: 10, rad: 6, pow: 0.7 });
  }
}

function jin(T, curve, s, a, len) {
  const O = curve.getPointAt(s), d = dirOf(a);
  tube(T, [O, O.clone().addScaledVector(d, len * 0.5).add(V(0, 0.03, 0)), O.clone().addScaledVector(d, len).add(V(0, rand(0.03, 0.08), 0))],
    0.012, 0.002, T.jinMat, { tub: 8, rad: 5 });
}

function branchSet(T, curve, R0, first, ss, Ls) {
  const angs = [sideA(first), sideA(-first), backA(), sideA(first) + rand(-0.3, 0.25), sideA(-first) + rand(-0.25, 0.3), Math.random() < 0.5 ? backA() : sideA(first), sideA(-first)];
  ss.forEach((s, i) => branch(T, curve, s, angs[i % angs.length], Ls[i], R0));
}

// ---------------- 樹形 ----------------
const BUILD = {
  moyogi(T) {
    const h = rand(0.85, 1.0), A = rand(0.12, 0.18), k = rand(1.4, 1.9), ph = Math.random() < 0.5 ? 0 : Math.PI, lean = rand(0.1, 0.15);
    const N = 8, pts = [];
    for (let i = 0; i < N; i++) { const s = i / (N - 1); pts.push(V(A * Math.sin(s * Math.PI * k + ph) * (1 - 0.4 * s), s * h, lean * s * s + 0.035 * Math.sin(Math.min(1, s / 0.35) * Math.PI))); }
    const ex = pts[N - 1].x; pts.forEach((p, i) => { p.x -= ex * (i / (N - 1)) * 0.8; });
    const R0 = rand(0.075, 0.095);
    const c = tube(T, pts, R0, R0 * 0.22, null, { flare: 0.9 });
    roots(T, R0);
    branchSet(T, c, R0, Math.random() < 0.5 ? 1 : -1, [0.3, 0.42, 0.52, 0.62, 0.71, 0.79], [0.46, 0.4, 0.3, 0.27, 0.21, 0.16]);
    apex(T, pts[N - 1]);
    if (T.sp.jin) jin(T, c, rand(0.7, 0.85), backA(), 0.15);
  },
  chokkan(T) {
    const h = rand(1.0, 1.12), N = 7, pts = [];
    for (let i = 0; i < N; i++) { const s = i / (N - 1); pts.push(V(rand(-0.008, 0.008) * s, s * h, 0.07 * s * s)); }
    const R0 = rand(0.09, 0.11);
    const c = tube(T, pts, R0, R0 * 0.16, null, { flare: 0.8, pow: 0.9 });
    roots(T, R0);
    const f = Math.random() < 0.5 ? 1 : -1;
    const ss = [0.36, 0.46, 0.55, 0.63, 0.71, 0.78, 0.85], Ls = [0.42, 0.38, 0.32, 0.27, 0.22, 0.17, 0.13];
    const angs = [sideA(f), sideA(-f), backA(), sideA(f), sideA(-f), backA(), sideA(f)];
    ss.forEach((s, i) => branch(T, c, s, angs[i], Ls[i], R0));
    apex(T, pts[N - 1], 0.13, 0.12, 0.12);
  },
  shakan(T) {
    const sd = Math.random() < 0.5 ? 1 : -1, h = rand(0.78, 0.9), N = 8, pts = [];
    for (let i = 0; i < N; i++) { const s = i / (N - 1); pts.push(V(sd * 0.42 * s * h + 0.04 * Math.sin(s * Math.PI * 1.5), s * h, 0.1 * s * s)); }
    const R0 = rand(0.08, 0.095);
    const c = tube(T, pts, R0, R0 * 0.2, null, { flare: 1 });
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
    const c1 = tube(T, p1, R0, R0 * 0.2, null, { flare: 0.9 });
    const c2 = tube(T, p2, R0 * 0.68, R0 * 0.16, null, { flare: 0.4 });
    roots(T, R0 * 1.1);
    branchSet(T, c1, R0, -sd, [0.38, 0.5, 0.6, 0.7, 0.8], [0.4, 0.32, 0.27, 0.22, 0.16]);
    [[0.45, sideA(sd), 0.3], [0.62, backA(), 0.24], [0.78, sideA(sd), 0.17]].forEach(([s, a, L]) => branch(T, c2, s, a, L, R0 * 0.68));
    apex(T, p1[N - 1]); apex(T, p2[N - 1], 0.13, 0.11, 0.1);
  },
  kengai(T) { cascade(T, true); },
  hankengai(T) { cascade(T, false); },
  bunjin(T) {
    const h = rand(1.2, 1.36), A = rand(0.17, 0.23), k = rand(2.0, 2.4), ph = Math.random() < 0.5 ? 0 : Math.PI, N = 10, pts = [];
    for (let i = 0; i < N; i++) { const s = i / (N - 1); pts.push(V(A * Math.sin(s * Math.PI * k + ph) * (0.45 + 0.55 * s), s * h, 0.15 * s * s * s)); }
    const ex = pts[N - 1].x; pts.forEach((p, i) => { p.x -= ex * (i / (N - 1)) * 0.6; });
    const R0 = rand(0.045, 0.055);
    const c = tube(T, pts, R0, 0.012, null, { flare: 0.7, pow: 0.6 });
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
  const c = tube(T, pts, R0, R0 * 0.2, null, { flare: 0.8, tub: 70 });
  roots(T, R0 * 0.85, 0, 0.8);
  const ts = full ? [0.36, 0.48, 0.6, 0.71, 0.82] : [0.45, 0.6, 0.74, 0.86];
  ts.forEach((t, i) => {
    const P = c.getPointAt(t), side = i % 2 ? 1 : -1;
    const d = V(sd * 0.55, 0, side).normalize();
    const tip = P.clone().addScaledVector(d, 0.13).add(V(0, 0.01, 0));
    tube(T, [P, P.clone().addScaledVector(d, 0.07), tip], 0.022, 0.009, null, { tub: 8, rad: 6 });
    addPad(T, tip.clone().add(V(0, 0.03, 0)), d, 0.17, 0.12, 0.07);
  });
  const end = pts[pts.length - 1];
  addPad(T, end.clone().add(V(0, 0.02, 0)), V(sd, 0, 0), 0.2, 0.15, 0.09);
  // 頭（樹冠の上の小さな棚）
  const H0 = c.getPointAt(0.1), head = V(-sd * 0.07, 0.3, 0.05);
  tube(T, [H0, H0.clone().lerp(head, 0.5).add(V(0, 0.02, 0)), head], 0.03, 0.01, null, { tub: 10, rad: 6 });
  addPad(T, head.clone().add(V(0, 0.03, 0)), V(-sd, 0, 0.2).normalize(), 0.15, 0.13, 0.09);
  if (T.sp.jin) jin(T, c, 0.2, backA(), 0.14);
}

// ---------------- 鉢と台 ----------------
const POT_UNGLAZED = ['#5b3a29', '#6e4632', '#3b2f2a', '#4d3a30'];
const POT_GLAZED = ['#2f5d7c', '#5f8b8a', '#c9c2b2', '#7b2d26', '#3d4f6b'];

function box(w, h, d, taper = 1) {
  const g = new THREE.BoxGeometry(w, h, d, 1, 1, 1), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getY(i) < 0) { p.setX(i, p.getX(i) * taper); p.setZ(i, p.getZ(i) * taper); }
  g.computeVertexNormals();
  return g;
}

function makePot(kind, glazed) {
  const g = new THREE.Group(), disp = [];
  const mat = new THREE.MeshStandardMaterial({ color: pick(glazed ? POT_GLAZED : POT_UNGLAZED), roughness: glazed ? 0.32 : 0.82, metalness: 0 });
  const soilMat = new THREE.MeshStandardMaterial({ map: tex('moss'), roughness: 1 });
  disp.push(mat, soilMat);
  const add = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); disp.push(geo); return o; };
  let top, frontZ, sealY, half;
  if (kind === 'rect' || kind === 'tall') {
    const tall = kind === 'tall';
    const w = tall ? 0.42 : rand(0.9, 1.1), d = tall ? 0.42 : w * rand(0.56, 0.64), h = tall ? 0.5 : rand(0.12, 0.16), feet = 0.03;
    add(box(w, h, d, 0.92), mat, 0, feet + h / 2, 0);
    add(new THREE.BoxGeometry(w + 0.035, 0.024, d + 0.035), mat, 0, feet + h - 0.012, 0);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(new THREE.BoxGeometry(0.09, feet, 0.06), mat, sx * (w / 2 - 0.08), feet / 2, sz * (d / 2 - 0.06));
    const soil = add(new THREE.PlaneGeometry(w - 0.04, d - 0.04), soilMat, 0, feet + h - 0.006, 0); soil.rotation.x = -Math.PI / 2;
    top = feet + h; frontZ = d / 2 * 0.965 + 0.004; sealY = feet + h * 0.5; half = w / 2;
  } else if (kind === 'oval' || kind === 'round') {
    const oval = kind === 'oval', R = oval ? 0.5 : 0.3, h = oval ? rand(0.12, 0.15) : 0.09, sz = oval ? 0.64 : 1;
    const prof = [[0.001, 0], [R * 0.8, 0], [R * 0.86, 0.02], [R, h - 0.02], [R * 1.07, h], [R, h + 0.004]].map(([x, y]) => new THREE.Vector2(x, y));
    const body = add(new THREE.LatheGeometry(prof, 64), mat, 0, 0, 0); body.scale.set(oval ? 1.05 : 1, 1, sz);
    const soil = add(new THREE.CircleGeometry(R * 0.98, 48), soilMat, 0, h - 0.006, 0); soil.rotation.x = -Math.PI / 2; soil.scale.set(oval ? 1.05 : 1, sz, 1);
    top = h; frontZ = R * 0.93 * sz + 0.006; sealY = h * 0.5; half = R;
  } else { // semi：八角鉢
    const h = 0.3;
    const body = add(new THREE.CylinderGeometry(0.25, 0.21, h, 8), mat, 0, h / 2 + 0.02, 0); body.rotation.y = Math.PI / 8;
    add(new THREE.CylinderGeometry(0.265, 0.265, 0.02, 8), mat, 0, h + 0.01, 0).rotation.y = Math.PI / 8;
    const soil = add(new THREE.CircleGeometry(0.23, 8), soilMat, 0, h + 0.016, 0); soil.rotation.x = -Math.PI / 2; soil.rotation.z = Math.PI / 8;
    top = h + 0.02; frontZ = 0.23 * Math.cos(Math.PI / 8) + 0.006; sealY = h * 0.55; half = 0.25;
  }
  return { group: g, top, frontZ, sealY, half, disp };
}

function makeStand(kind) {
  const g = new THREE.Group(), disp = [];
  const mat = new THREE.MeshStandardMaterial({ color: kind === 'board' ? '#8a6a48' : '#3b2016', roughness: 0.45 });
  disp.push(mat);
  const add = (geo, x, y, z) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); disp.push(geo); };
  let H;
  if (kind === 'board') { H = 0.035; add(new THREE.BoxGeometry(1.25, H, 0.82), 0, H / 2, 0); }
  else if (kind === 'roundboard') { H = 0.035; add(new THREE.CylinderGeometry(0.45, 0.45, H, 48), 0, H / 2, 0); }
  else { // 卓（懸崖用の高い台）
    H = kind === 'high' ? 0.78 : 0.34;
    add(new THREE.BoxGeometry(0.62, 0.04, 0.62), 0, H - 0.02, 0);
    add(new THREE.BoxGeometry(0.56, 0.05, 0.56), 0, H - 0.065, 0);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(new THREE.BoxGeometry(0.05, H - 0.04, 0.05), sx * 0.26, (H - 0.04) / 2, sz * 0.26);
  }
  return { group: g, H, disp };
}

// ---------------- 盆栽一式 ----------------
export function buildBonsai(style, spKey, withSeal) {
  const sp = SPECIES[spKey], G = geos();
  const content = new THREE.Group();
  const disp = [];
  const potKind = style === 'kengai' ? 'tall' : style === 'hankengai' ? 'semi' : style === 'bunjin' ? 'round'
    : (spKey === 'momiji' || spKey === 'satsuki') ? pick(['oval', 'oval', 'rect']) : pick(['rect', 'rect', 'oval']);
  const standKind = style === 'kengai' ? 'high' : style === 'hankengai' ? 'mid' : style === 'bunjin' ? 'roundboard' : 'board';
  const stand = makeStand(standKind); content.add(stand.group); disp.push(...stand.disp);
  const glazed = (spKey === 'momiji' || spKey === 'satsuki') ? Math.random() < 0.8 : Math.random() < 0.25;
  const pot = makePot(potKind, glazed); pot.group.position.y = stand.H; content.add(pot.group); disp.push(...pot.disp);
  const baseY = stand.H + pot.top - 0.012;

  const tree = new THREE.Group(); tree.position.y = baseY; content.add(tree);
  const barkTex = tex(sp.bark); barkTex.repeat.set(2, 1);
  const barkMat = new THREE.MeshStandardMaterial({ map: barkTex, bumpMap: barkTex, bumpScale: 1.5, roughness: 0.95, metalness: 0 });
  const jinMat = new THREE.MeshStandardMaterial({ map: tex('jin'), roughness: 0.7, metalness: 0 });
  disp.push(barkMat, jinMat);
  const T = { tree, sp, items: [], flowers: [], barkMat, jinMat, disp };
  BUILD[style](T);

  const M = new THREE.Matrix4();
  const inst = (geo, mat, items) => {
    const m = new THREE.InstancedMesh(geo, mat, items.length);
    items.forEach((it, i) => { M.compose(it.p, it.q, it.s); m.setMatrixAt(i, M); m.setColorAt(i, it.c); });
    m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false;
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    tree.add(m); return m;
  };
  const sets = [];
  if (T.items.length) sets.push({ mesh: inst(sp.leaf === 'maple' ? G.maple : G.blob, sp.leaf === 'maple' ? G.mapleMat : G.blobMat, T.items), items: T.items });
  if (T.flowers.length) sets.push({ mesh: inst(G.flower, G.flowerMat, T.flowers), items: T.flowers });

  if (withSeal) {
    const sm = new THREE.MeshStandardMaterial({ map: tex('seal'), roughness: 0.6 });
    const sg = new THREE.PlaneGeometry(0.075, 0.075);
    const seal = new THREE.Mesh(sg, sm); seal.position.set(0, stand.H + pot.sealY, pot.frontZ);
    content.add(seal); disp.push(sm, sg);
  }

  // 画面に収めるための範囲（ローカル座標）
  let minY = stand.H < 0.1 ? -0.06 : stand.H, maxY = baseY + 0.3, R = Math.max(pot.half, 0.5);
  for (const it of T.items) {
    minY = Math.min(minY, baseY + it.p.y - 0.05); maxY = Math.max(maxY, baseY + it.p.y + 0.05);
    R = Math.max(R, Math.hypot(it.p.x, it.p.z) + 0.05);
  }

  const brown = new THREE.Color('#8a5a2b'), tmpC = new THREE.Color(), tmpP = new THREE.Vector3(), tmpQ = new THREE.Quaternion(), spinQ = new THREE.Quaternion(), ax = new THREE.Vector3();
  let falling = false;
  return {
    content, style, spKey, bounds: { minY, maxY, R }, barkMat,
    startFall() {
      falling = true;
      for (const s of sets) for (const it of s.items) {
        it.delay = rand(0, 0.45); it.vx = rand(-0.35, 0.35); it.vz = rand(-0.35, 0.35); it.ph = rand(0, TAU); it.spin = rand(2, 7);
        it.ax = V(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize();
      }
    },
    updateFall(t) {
      if (!falling) return;
      const floor = -baseY + 0.01;
      for (const s of sets) {
        s.items.forEach((it, i) => {
          const tt = Math.max(0, t - it.delay);
          tmpP.copy(it.p);
          tmpP.x += it.vx * tt + Math.sin(tt * 5 + it.ph) * 0.03 * tt;
          tmpP.z += it.vz * tt;
          tmpP.y -= 1.1 * tt * tt;
          if (tmpP.y < floor) tmpP.y = floor;
          spinQ.setFromAxisAngle(it.ax, tt * it.spin); tmpQ.copy(it.q).multiply(spinQ);
          M.compose(tmpP, tmpQ, it.s); s.mesh.setMatrixAt(i, M);
          tmpC.copy(it.c).lerp(brown, Math.min(1, tt * 1.4)); s.mesh.setColorAt(i, tmpC);
        });
        s.mesh.instanceMatrix.needsUpdate = true; s.mesh.instanceColor.needsUpdate = true;
      }
    },
    setBlush(b) { barkMat.emissive.setRGB(0.28 * b, 0.02 * b, 0.04 * b); },
    dispose() {
      for (const d of disp) d.dispose();
      for (const s of sets) s.mesh.dispose();
    }
  };
}

// ---------------- シーン ----------------
export function createScene(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#2a1d14');
  scene.fog = new THREE.Fog('#2a1d14', 9, 18);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.05, 40);

  scene.add(new THREE.HemisphereLight(0xfff0d8, 0x3a2818, 0.75));
  const sun = new THREE.DirectionalLight(0xffe2b8, 2.4);
  sun.position.set(-2.2, 4.5, 3.4); sun.target.position.set(0, 0.6, 0);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -1.7, right: 1.7, top: 2.2, bottom: -1.2, near: 0.5, far: 12 });
  sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.02;
  scene.add(sun, sun.target);
  const rim = new THREE.DirectionalLight(0xbfd4ff, 0.6); rim.position.set(2.5, 2, -2.5); scene.add(rim);

  // 床の間
  const floorT = tex('floor'); floorT.repeat.set(6, 6);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshStandardMaterial({ map: floorT, roughness: 0.55 }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -0.3; floor.receiveShadow = true; scene.add(floor);
  const wallT = tex('wall'); wallT.repeat.set(6, 2);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(30, 10), new THREE.MeshStandardMaterial({ map: wallT, roughness: 1 }));
  wall.position.set(0, 4.7, -3.2); wall.receiveShadow = true; scene.add(wall);
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.13, 10, 24), new THREE.MeshStandardMaterial({ color: '#5b3a22', roughness: 0.5 }));
  post.position.set(-2.6, 4.7, -3.0); scene.add(post);
  const scroll = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 2.16), new THREE.MeshStandardMaterial({ map: tex('scroll'), roughness: 0.9 }));
  scroll.position.set(1.75, 1.95, -3.15); scene.add(scroll);
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.86, 12), new THREE.MeshStandardMaterial({ color: '#2a1a10' }));
  rod.rotation.z = Math.PI / 2; rod.position.set(1.75, 0.86, -3.12); scene.add(rod);

  // コンベア
  const conveyor = new THREE.Group(); scene.add(conveyor);
  const railMat = new THREE.MeshStandardMaterial({ color: '#2b2420', roughness: 0.4, metalness: 0.3 });
  for (const z of [-0.7, 0.7]) { const r = new THREE.Mesh(new THREE.BoxGeometry(20, 0.1, 0.06), railMat); r.position.set(0, -0.14, z); r.receiveShadow = true; conveyor.add(r); }
  const rollerMat = new THREE.MeshStandardMaterial({ color: '#8d8478', roughness: 0.3, metalness: 0.6 });
  const rollerGeo = new THREE.CylinderGeometry(0.055, 0.055, 1.36, 16);
  const rollers = [];
  for (let x = -10; x <= 10; x += 0.34) {
    const r = new THREE.Mesh(rollerGeo, rollerMat); r.rotation.x = Math.PI / 2; r.position.set(x, -0.15, 0);
    r.receiveShadow = true; conveyor.add(r); rollers.push(r);
  }

  // 回転台（スライド用 carrier > 回転用 spin）
  const carrier = new THREE.Group(); scene.add(carrier);
  const spin = new THREE.Group(); carrier.add(spin);
  const side = new THREE.MeshStandardMaterial({ color: '#5a3c22', roughness: 0.5 });
  const topM = new THREE.MeshStandardMaterial({ map: tex('turntable'), roughness: 0.55 });
  const table = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.82, 0.06, 72), [side, topM, side]);
  table.position.y = -0.03; table.receiveShadow = true; table.castShadow = true; spin.add(table);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.55, 0.04, 48), side); hub.position.y = -0.08; carrier.add(hub);

  // 本当の正面を示す朱の矢印
  const marker = new THREE.Group();
  const mm = new THREE.MeshStandardMaterial({ color: '#e0302a', emissive: '#7a0d08', roughness: 0.4 });
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.15, 20), mm); cone.rotation.x = -Math.PI / 2; marker.add(cone);
  const stem = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.015, 0.12), mm); stem.position.z = 0.12; marker.add(stem);
  marker.position.set(0, 0.03, 0.66); marker.visible = false; spin.add(marker);

  const cam = { y: 0.6, dist: 4, tx: 0 };
  let current = null, aspect = 1;

  function fit(b, w, h) {
    aspect = w / h;
    const fov = camera.fov * Math.PI / 180, tv = Math.tan(fov / 2);
    const halfV = (b.maxY - b.minY) / 2 * 1.32, halfH = b.R * 1.06;
    const dist = Math.max(halfV / tv, halfH / (tv * aspect)) + b.R * 0.55;
    return { y: (b.maxY + b.minY) / 2 + halfV * 0.1, dist };
  }

  return {
    renderer, scene, camera, carrier, spin, marker, rollers,
    resize(w, h) {
      renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); aspect = w / h;
    },
    setBonsai(b) {
      if (current) { spin.remove(current.content); current.dispose(); }
      current = b; if (b) spin.add(b.content);
    },
    get bonsai() { return current; },
    frameTarget(w, h) { return current ? fit(current.bounds, w, h) : { y: 0.6, dist: 4 }; },
    updateCamera(target, k) {
      cam.y += (target.y - cam.y) * k; cam.dist += (target.dist - cam.dist) * k;
      const el = 0.14;
      camera.position.set(0, cam.y + Math.sin(el) * cam.dist, Math.cos(el) * cam.dist);
      camera.lookAt(0, cam.y, 0);
    },
    snapCamera(target) { cam.y = target.y; cam.dist = target.dist; this.updateCamera(target, 1); },
    render() { renderer.render(scene, camera); }
  };
}
