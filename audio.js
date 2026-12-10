// WebAudio で和楽器風の BGM と効果音をその場で合成する（音源ファイル不要）
// 都節音階 E F A B C を基調に、太鼓・三味線・拍子木・篠笛・鉦・銅鑼を鳴らす。

const SCALE = [0, 1, 5, 7, 8]; // 都節音階（半音）
const BASE = 164.81;           // E3
const hz = (deg, oct = 0) => {
  const o = Math.floor(deg / 5) + oct, d = ((deg % 5) + 5) % 5;
  return BASE * Math.pow(2, o + SCALE[d] / 12);
};

export class Sound {
  constructor() {
    this.ac = null;
    this.muted = false;
    this.motif = null;
  }

  init() {
    if (this.ac) { if (this.ac.state === 'suspended') this.ac.resume(); return true; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    try { this.ac = new AC(); } catch (e) { return false; }
    const ac = this.ac;
    this.master = ac.createGain();
    this.master.gain.value = this.muted ? 0 : 0.8;
    const comp = ac.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 4;
    this.master.connect(comp).connect(ac.destination);
    this.bgm = ac.createGain(); this.bgm.gain.value = 0.55; this.bgm.connect(this.master);
    this.sfx = ac.createGain(); this.sfx.gain.value = 0.9; this.sfx.connect(this.master);
    // 簡易リバーブ（ディレイの重ね合わせ）
    this.rev = ac.createGain(); this.rev.gain.value = 0.22;
    [0.07, 0.113, 0.161].forEach((dt, i) => {
      const d = ac.createDelay(1); d.delayTime.value = dt;
      const fb = ac.createGain(); fb.gain.value = 0.38 - i * 0.06;
      const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2600;
      this.rev.connect(d); d.connect(lp).connect(fb).connect(d); lp.connect(this.master);
    });
    const len = ac.sampleRate * 1.5;
    this.noise = ac.createBuffer(1, len, ac.sampleRate);
    const ch = this.noise.getChannelData(0);
    for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
    return true;
  }

  get now() { return this.ac ? this.ac.currentTime : performance.now() / 1000; }

  setMuted(m) {
    this.muted = m;
    if (this.ac) this.master.gain.setTargetAtTime(m ? 0 : 0.8, this.ac.currentTime, 0.03);
  }

  // ---------- 基本部品 ----------
  _env(g, t, a, peak, d) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0002), t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
  }
  _osc(type, f, t, dur, bus, peak, a = 0.005, f2 = null, bendT = 0.2) {
    const ac = this.ac, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + bendT);
    this._env(g, t, a, peak, dur);
    o.connect(g).connect(bus); o.start(t); o.stop(t + a + dur + 0.05);
    return g;
  }
  _noise(t, dur, bus, peak, type = 'bandpass', freq = 1000, q = 1, f2 = null) {
    const ac = this.ac, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = this.noise; f.type = type; f.frequency.setValueAtTime(freq, t); f.Q.value = q;
    if (f2) f.frequency.exponentialRampToValueAtTime(f2, t + dur);
    this._env(g, t, 0.004, peak, dur);
    s.connect(f).connect(g).connect(bus); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05);
    return g;
  }

  // ---------- 楽器 ----------
  taiko(t, v = 1, bus = this.bgm) {
    this._osc('sine', 150, t, 0.5 * v + 0.1, bus, 0.95 * v, 0.004, 48, 0.3);
    this._osc('triangle', 95, t, 0.25, bus, 0.3 * v, 0.004, 60, 0.2);
    this._noise(t, 0.09, bus, 0.45 * v, 'lowpass', 380);
  }
  ka(t, v = 1, bus = this.bgm) {
    this._noise(t, 0.04, bus, 0.45 * v, 'bandpass', 1900, 2);
    this._osc('triangle', 1250, t, 0.03, bus, 0.25 * v);
  }
  hyoshigi(t, v = 1, bus = this.bgm) {
    this._osc('sine', 2150, t, 0.1, bus, 0.5 * v);
    this._osc('sine', 3290, t, 0.07, bus, 0.25 * v);
    this._noise(t, 0.015, bus, 0.3 * v, 'highpass', 3000);
    const g = this._osc('sine', 2150, t, 0.12, this.rev, 0.2 * v);
    return g;
  }
  shami(t, f, v = 1, bus = this.bgm) {
    const ac = this.ac, o = ac.createOscillator(), o2 = ac.createOscillator();
    const lp = ac.createBiquadFilter(), g = ac.createGain();
    o.type = 'sawtooth'; o2.type = 'square';
    o.frequency.setValueAtTime(f * 1.025, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.03);
    o2.frequency.setValueAtTime(f * 1.004, t);
    const g2 = ac.createGain(); g2.gain.value = 0.25;
    lp.type = 'lowpass'; lp.Q.value = 7;
    lp.frequency.setValueAtTime(4200, t); lp.frequency.exponentialRampToValueAtTime(700, t + 0.18);
    this._env(g, t, 0.002, 0.28 * v, 0.32);
    o.connect(lp); o2.connect(g2).connect(lp); lp.connect(g); g.connect(bus); g.connect(this.rev);
    o.start(t); o2.start(t); o.stop(t + 0.4); o2.stop(t + 0.4);
    this._noise(t, 0.012, bus, 0.18 * v, 'highpass', 2500); // 撥の当たり
  }
  bass(t, f, v = 1) { this._osc('triangle', f, t, 0.32, this.bgm, 0.42 * v, 0.006); }
  chappa(t, v = 1) { this._noise(t, 0.13, this.bgm, 0.12 * v, 'highpass', 6500); }
  flute(t, f, dur, v = 1, bus = this.bgm) {
    const ac = this.ac, o = ac.createOscillator(), g = ac.createGain();
    const lfo = ac.createOscillator(), lg = ac.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(f * 0.97, t); o.frequency.linearRampToValueAtTime(f, t + 0.06);
    lfo.frequency.value = 5.5; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * 0.012, t + dur * 0.6);
    lfo.connect(lg).connect(o.frequency);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.22 * v, t + 0.07);
    g.gain.setValueAtTime(0.22 * v, t + dur); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.25);
    o.connect(g); g.connect(bus); g.connect(this.rev);
    o.start(t); lfo.start(t); o.stop(t + dur + 0.3); lfo.stop(t + dur + 0.3);
    this._noise(t, dur * 0.6, bus, 0.03 * v, 'bandpass', f * 2, 3);
  }
  bell(t, f = 1320, v = 1, bus = this.sfx) {
    [[1, 0.5, 1.6], [2.76, 0.25, 0.9], [5.4, 0.12, 0.5], [8.93, 0.06, 0.3]].forEach(([m, a, d]) => {
      this._osc('sine', f * m, t, d, bus, a * v, 0.002);
      this._osc('sine', f * m, t, d, this.rev, a * v * 0.5, 0.002);
    });
  }
  gong(t, v = 1, bus = this.sfx) {
    [[68, 0.6, 3.2], [97, 0.35, 2.6], [131, 0.25, 2.2], [187, 0.15, 1.6], [262, 0.08, 1.2]].forEach(([f, a, d]) => {
      this._osc('sine', f * 1.02, t, d, bus, a * v, 0.02, f, 1.5);
    });
    this._noise(t, 1.2, bus, 0.18 * v, 'lowpass', 900, 1, 200);
    this._noise(t, 1.5, this.rev, 0.12 * v, 'bandpass', 500);
  }
  pon(t, v = 1, bus = this.sfx) { // 小鼓「ポン」
    this._osc('sine', 560, t, 0.35, bus, 0.6 * v, 0.003, 410, 0.12);
    this._osc('triangle', 840, t, 0.08, bus, 0.15 * v);
    this._osc('sine', 560, t, 0.4, this.rev, 0.25 * v, 0.003, 410, 0.12);
  }

  // ---------- 効果音 ----------
  sfxGrab() { if (!this.ac) return; const t = this.now; this._osc('sine', 720, t, 0.06, this.sfx, 0.5); this._noise(t, 0.02, this.sfx, 0.3, 'bandpass', 1500, 3); }
  sfxWhoosh(v) { if (!this.ac) return; const t = this.now; this._noise(t, 0.28, this.sfx, Math.min(0.5, 0.1 + v * 0.06), 'bandpass', 380, 2.5, 2200); }
  sfxTick() { if (!this.ac) return; this._osc('sine', 1800, this.now, 0.02, this.sfx, 0.05); }
  sfxGod() {
    if (!this.ac) return; const t = this.now;
    this.gong(t, 0.8); this.pon(t + 0.02, 1);
    [0, 2, 4, 5, 7].forEach((d, i) => this.bell(t + 0.08 + i * 0.07, hz(d, 2), 0.7));
    this.flute(t + 0.45, hz(7, 1), 1.0, 1, this.sfx);
  }
  sfxPerfect() {
    if (!this.ac) return; const t = this.now;
    this.pon(t, 1); this.bell(t + 0.04, 1318, 0.9); this.bell(t + 0.16, 1760, 0.7);
  }
  sfxGood() { if (!this.ac) return; const t = this.now; this.pon(t, 0.8); this.bell(t + 0.05, 988, 0.5); }
  sfxBad() {
    if (!this.ac) return; const t = this.now;
    const ac = this.ac, o = ac.createOscillator(), g = ac.createGain(), lfo = ac.createOscillator(), lg = ac.createGain();
    o.type = 'triangle'; o.frequency.setValueAtTime(880, t); o.frequency.exponentialRampToValueAtTime(140, t + 0.9);
    lfo.frequency.value = 11; lg.gain.value = 40; lfo.connect(lg).connect(o.frequency);
    this._env(g, t, 0.01, 0.4, 0.95); o.connect(g).connect(this.sfx);
    o.start(t); lfo.start(t); o.stop(t + 1.1); lfo.stop(t + 1.1);
    this.taiko(t, 0.6, this.sfx);
    this._noise(t + 0.15, 1.3, this.sfx, 0.16, 'bandpass', 4200, 0.7); // 落葉のざわざわ
  }
  sfxBonus() { if (!this.ac) return; const t = this.now; [0, 2, 4, 7].forEach((d, i) => this.bell(t + i * 0.06, hz(d, 2), 0.5)); }
  sfxBoss(t) { if (!this.ac) return; t = t || this.now; this.gong(t, 1); for (let i = 0; i < 8; i++) this.taiko(t + i * 0.06, 0.4 + i * 0.07, this.sfx); }
  sfxStart() { if (!this.ac) return; const t = this.now; this.hyoshigi(t, 1, this.sfx); this.hyoshigi(t + 0.32, 1, this.sfx); this.pon(t + 0.6, 0.8); }
  sfxGameOver() {
    if (!this.ac) return; const t = this.now;
    this.gong(t, 0.7);
    [7, 5, 4, 2, 1, 0].forEach((d, i) => this.flute(t + 0.3 + i * 0.32, hz(d, 1), 0.3, 0.8, this.sfx));
  }

  // ---------- BGM シーケンサ ----------
  // round: { bl(拍長), P(制限拍数), level, boss, rnd(乱数シード) }
  // idx: ラウンド内の 16 分音符番号（-4 から始まる）
  newMotif(level, boss) {
    const m = [];
    const dens = boss ? 0.8 : Math.min(0.75, 0.42 + level * 0.025);
    let deg = 5;
    for (let i = 0; i < 16; i++) {
      const strong = i % 4 === 0;
      if (strong || Math.random() < dens * (i % 2 ? 0.7 : 1)) {
        deg += [-2, -1, -1, 1, 1, 2, 0][Math.floor(Math.random() * 7)];
        deg = Math.max(2, Math.min(11, deg));
        m.push(deg);
      } else m.push(null);
    }
    m[0] = 5; m[8] = boss ? 6 : 7; // 主音と属音で骨格を作る
    this.motif = m;
  }

  step(round, idx, t) {
    if (!this.ac) return;
    const s = ((idx % 16) + 16) % 16, beat = Math.floor(idx / 4), sub = ((idx % 4) + 4) % 4;
    const P = round.P, lv = round.level, boss = round.boss;
    if (!this.motif) this.newMotif(lv, boss);

    if (idx < 0) { // 搬入：拍子木で合図
      if (sub === 0) this.hyoshigi(t, beat === -1 ? 1 : 0.6);
      if (idx === -2) this.hyoshigi(t, 0.8);
      if (idx === -4 && boss) this.sfxBoss(t);
      return;
    }
    if (idx < P * 4) { // 制限時間中：攻めのリズム
      const last = beat === P - 1;
      if (sub === 0) this.taiko(t, beat === 0 ? 1 : 0.75);
      if (last && sub > 0) this.taiko(t, 0.35 + sub * 0.12); // 最後の拍はロール
      if (sub === 2) this.ka(t, 0.7);
      if (lv >= 5 && sub === 3) this.ka(t, 0.4);
      if (lv >= 8 || boss) { if (sub % 2 === 1) this.chappa(t, 0.8); }
      const n = this.motif[s];
      if (n != null) this.shami(t, hz(n), sub === 0 ? 1 : 0.75);
      if (lv >= 3 && sub === 0) this.bass(t, hz(beat % 2 ? 3 : 0, -1));
      return;
    }
    if (idx === P * 4) { // 判定の一打
      this.taiko(t, 1.15); this.ka(t, 1);
      return;
    }
    // 判定後〜搬出：少し落ち着いた合いの手
    const after = idx - P * 4;
    if (sub === 0 && after % 8 === 4) this.taiko(t, 0.5);
    if (sub === 2) this.ka(t, 0.35);
    const n = this.motif[(s + 8) % 16];
    if (n != null && after % 2 === 0) this.shami(t, hz(n, 1), 0.5);
    if (after === 4 && round.grade && round.grade <= 2) this.flute(t, hz(round.grade === 1 ? 9 : 7, 1), round.bl * 1.6, 0.8);
  }
}
