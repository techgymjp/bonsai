// WebAudio で和の BGM と効果音をその場で合成する（音源ファイル不要）
// 琴のつま弾き・笙のような和音の持続音・篠笛・木魚のような拍・りん（鈴）で、静かで上品な構成にする。

const SCALE = [0, 2, 3, 7, 8]; // 平調子（琴の音階）
const BASE = 146.83;           // D3
const rand01 = () => Math.random();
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
    this.master.gain.value = this.muted ? 0 : 0.85;
    const comp = ac.createDynamicsCompressor();
    comp.threshold.value = -16; comp.ratio.value = 3;
    this.master.connect(comp).connect(ac.destination);
    this.bgm = ac.createGain(); this.bgm.gain.value = 0.6; this.bgm.connect(this.master);
    this.sfx = ac.createGain(); this.sfx.gain.value = 0.85; this.sfx.connect(this.master);
    // 広い残響（畳の間の余韻）
    this.rev = ac.createGain(); this.rev.gain.value = 0.32;
    [0.083, 0.127, 0.191, 0.263].forEach((dt, i) => {
      const d = ac.createDelay(1); d.delayTime.value = dt;
      const fb = ac.createGain(); fb.gain.value = 0.5 - i * 0.07;
      const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2200;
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
    if (this.ac) this.master.gain.setTargetAtTime(m ? 0 : 0.85, this.ac.currentTime, 0.03);
  }

  // ---------- 基本部品 ----------
  _env(g, t, a, peak, d) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0002), t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
  }
  _osc(type, f, t, dur, bus, peak, a = 0.005, f2 = null, bendT = 0.2, send = 0) {
    const ac = this.ac, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + bendT);
    this._env(g, t, a, peak, dur);
    o.connect(g).connect(bus);
    if (send) { const s = ac.createGain(); s.gain.value = send; g.connect(s).connect(this.rev); }
    o.start(t); o.stop(t + a + dur + 0.05);
    return g;
  }
  _noise(t, dur, bus, peak, type = 'bandpass', freq = 1000, q = 1, f2 = null) {
    const ac = this.ac, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = this.noise; f.type = type; f.frequency.setValueAtTime(freq, t); f.Q.value = q;
    if (f2) f.frequency.exponentialRampToValueAtTime(f2, t + dur);
    this._env(g, t, 0.004, peak, dur);
    s.connect(f).connect(g).connect(bus); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05);
  }

  // ---------- 回転台のゴロゴロ ----------
  // 重い回転台が木のローラーの上を転がる低い音。回す速さ w（rad/秒）に合わせて大きさと粒の細かさが変わる
  setRumble(w) {
    if (!this.ac) return;
    const ac = this.ac, t = ac.currentTime;
    if (!this.rum) {
      // 低音を強めた雑音（ブラウンノイズ）をくり返し鳴らし続け、音量 0 から上げ下げする
      const len = ac.sampleRate * 2, buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.5; }
      const src = ac.createBufferSource(); src.buffer = buf; src.loop = true;
      const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 160; lp.Q.value = 0.7;
      const body = ac.createBiquadFilter(); body.type = 'peaking'; body.frequency.value = 70; body.gain.value = 9; body.Q.value = 1.2; // 木の台の胴鳴り
      const am = ac.createGain(); am.gain.value = 0.55;            // ゴロゴロの粒：音量を周期的に揺らす
      const lfo = ac.createOscillator(); lfo.type = 'triangle'; lfo.frequency.value = 8;
      const depth = ac.createGain(); depth.gain.value = 0.45; lfo.connect(depth).connect(am.gain);
      const out = ac.createGain(); out.gain.value = 0;
      src.connect(lp).connect(body).connect(am).connect(out).connect(this.sfx);
      src.start(); lfo.start();
      this.rum = { lp, lfo, out, level: 0 };
    }
    const sp = Math.abs(w);
    const k = Math.min(1, Math.max(0, (sp - 0.5) / 9));          // ゆっくりの回転では鳴らさない
    const level = k ? 0.1 + 0.4 * Math.sqrt(k) : 0;
    if (Math.abs(level - this.rum.level) < 0.01) return;
    this.rum.level = level;
    this.rum.out.gain.setTargetAtTime(level, t, level > 0 ? 0.04 : 0.12);
    this.rum.lp.frequency.setTargetAtTime(120 + 260 * k, t, 0.05);  // 速いほど明るい音
    this.rum.lfo.frequency.setTargetAtTime(5 + 22 * k, t, 0.05);    // 速いほど細かく転がる
  }

  // ---------- 楽器 ----------
  koto(t, f, v = 1, bus = this.bgm) { // 琴：柔らかい撥音と長い余韻
    const ac = this.ac, g = ac.createGain(), lp = ac.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.setValueAtTime(3800, t); lp.frequency.exponentialRampToValueAtTime(1200, t + 0.6);
    this._env(g, t, 0.003, 0.2 * v, 1.5);
    [[1, 'triangle', 1], [2, 'sine', 0.35], [3, 'sine', 0.12]].forEach(([m, type, a]) => {
      const o = ac.createOscillator(), og = ac.createGain();
      o.type = type; o.frequency.setValueAtTime(f * m * 1.008, t); o.frequency.exponentialRampToValueAtTime(f * m, t + 0.05);
      og.gain.value = a; o.connect(og).connect(lp); o.start(t); o.stop(t + 1.7);
    });
    lp.connect(g); g.connect(bus);
    const s = ac.createGain(); s.gain.value = 0.7; g.connect(s).connect(this.rev);
    this._noise(t, 0.015, bus, 0.05 * v, 'bandpass', 3000, 2);
  }
  sho(t, freqs, dur, v = 1) { // 笙のような静かな和音
    const ac = this.ac, g = ac.createGain(), lp = ac.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = 1800;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.05 * v, t + Math.min(0.8, dur * 0.3));
    g.gain.setValueAtTime(0.05 * v, t + dur * 0.75); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    freqs.forEach(f => [0.997, 1.003].forEach(dt => {
      const o = ac.createOscillator(); o.type = 'sine'; o.frequency.value = f * dt; o.connect(lp); o.start(t); o.stop(t + dur + 0.05);
    }));
    lp.connect(g); g.connect(this.bgm); const s = ac.createGain(); s.gain.value = 0.6; g.connect(s).connect(this.rev);
  }
  flute(t, f, dur, v = 1, bus = this.bgm) { // 篠笛
    const ac = this.ac, o = ac.createOscillator(), g = ac.createGain();
    const lfo = ac.createOscillator(), lg = ac.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(f * 0.97, t); o.frequency.linearRampToValueAtTime(f, t + 0.08);
    lfo.frequency.value = 5; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * 0.01, t + dur * 0.7);
    lfo.connect(lg).connect(o.frequency);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.13 * v, t + 0.12);
    g.gain.setValueAtTime(0.13 * v, t + dur); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.4);
    o.connect(g); g.connect(bus); g.connect(this.rev);
    o.start(t); lfo.start(t); o.stop(t + dur + 0.45); lfo.stop(t + dur + 0.45);
    this._noise(t, dur * 0.5, bus, 0.015 * v, 'bandpass', f * 2, 3);
  }
  wood(t, v = 1, bus = this.bgm) { // 拍を刻む木の「コン」
    this._osc('sine', 820, t, 0.09, bus, 0.22 * v, 0.002, 640, 0.05, 0.4);
    this._osc('sine', 1640, t, 0.03, bus, 0.05 * v, 0.002);
  }
  drum(t, v = 1, bus = this.bgm) { // 遠くの大太鼓（控えめ）
    this._osc('sine', 95, t, 0.7, bus, 0.32 * v, 0.006, 48, 0.4, 0.3);
    this._noise(t, 0.06, bus, 0.05 * v, 'lowpass', 300);
  }
  rin(t, f = 1760, v = 1, bus = this.sfx) { // りん（澄んだ鈴）
    [[1, 0.35, 2.2], [2.71, 0.12, 1.2], [5.18, 0.05, 0.6]].forEach(([m, a, d]) => {
      this._osc('sine', f * m, t, d, bus, a * v, 0.002, null, 0, 0.8);
    });
  }
  gong(t, v = 1, bus = this.sfx) {
    [[68, 0.4, 3.2], [97, 0.22, 2.6], [131, 0.15, 2.2], [187, 0.08, 1.6]].forEach(([f, a, d]) => {
      this._osc('sine', f * 1.02, t, d, bus, a * v, 0.03, f, 1.5, 0.6);
    });
  }

  // ---------- 効果音 ----------
  sfxGrab() { if (!this.ac) return; const t = this.now; this._osc('sine', 600, t, 0.05, this.sfx, 0.18, 0.002); }
  sfxWhoosh(v) { if (!this.ac) return; this._noise(this.now, 0.3, this.sfx, Math.min(0.25, 0.05 + v * 0.03), 'bandpass', 380, 2, 1800); }
  // 神正面：PERFECT の全部に、太鼓の連打・銅鑼・笙の和音のふくらみを重ねる
  sfxGod() {
    if (!this.ac) return; const t = this.now;
    this.sfxPerfect(true);
    [0.9, 1.0, 1.1, 1.2, 1.3, 1.45].forEach((d, i) => this.drum(t + d, 0.6 + i * 0.12, this.sfx));
    this.gong(t + 1.45, 1.0);
    const g = this.ac.createGain(); g.gain.setValueAtTime(0.0001, t + 0.3); g.gain.exponentialRampToValueAtTime(0.14, t + 1.4); g.gain.exponentialRampToValueAtTime(0.0001, t + 3.6); g.connect(this.sfx);
    [hz(0, 1), hz(3, 1), hz(5, 1), hz(7, 1), hz(10, 1)].forEach(f => [0.996, 1.004].forEach(k => {
      const o = this.ac.createOscillator(); o.type = 'sine'; o.frequency.value = f * k; o.connect(g); o.start(t + 0.3); o.stop(t + 3.7);
    }));
    for (let i = 0; i < 14; i++) this.rin(t + 1.5 + i * 0.07, hz(10 + Math.floor(rand01() * 6), 1), 0.16);
  }
  hyoshigi(t, v = 1) { // 拍子木の「カン」
    this._osc('sine', 2350, t, 0.07, this.sfx, 0.28 * v, 0.001, 2100, 0.05, 0.6);
    this._osc('sine', 3900, t, 0.03, this.sfx, 0.08 * v, 0.001);
    this._noise(t, 0.03, this.sfx, 0.22 * v, 'bandpass', 2600, 6);
  }
  // PERFECT：太鼓「ドドン」と拍子木の後、琴が二オクターブを駆け上がり、鈴がきらめく
  sfxPerfect(big = false) {
    if (!this.ac) return; const t = this.now;
    this.drum(t, 1.5, this.sfx); this.drum(t + 0.15, 1.2, this.sfx);
    this.hyoshigi(t + 0.01); this.hyoshigi(t + 0.16, 0.8);
    for (let d = 0; d <= 11; d++) this.koto(t + 0.28 + d * 0.035, hz(d, 1), 0.55 + d * 0.03, this.sfx);
    [hz(0, 3), hz(3, 3), hz(5, 2)].forEach((f, i) => this.rin(t + 0.72 + i * 0.03, f, 0.55));
    for (let i = 0; i < 9; i++) this.rin(t + 0.8 + i * rand01() * 0.12 + i * 0.05, hz(Math.floor(rand01() * 8), 3), 0.18);
    if (big) { this.gong(t + 0.05, 0.7); this.flute(t + 0.9, hz(7, 1), 1.2, 0.9, this.sfx); this.flute(t + 1.05, hz(10, 1), 0.9, 0.5, this.sfx); }
  }
  sfxGood() { if (!this.ac) return; const t = this.now; this.rin(t, 1318, 0.6); this.koto(t + 0.03, hz(4, 1), 0.6, this.sfx); }
  sfxBad() {
    if (!this.ac) return; const t = this.now;
    [7, 5, 4, 3, 1, 0].forEach((d, i) => this.koto(t + i * 0.06, hz(d, 1), 0.7, this.sfx)); // 琴のすべり落ち
    this._noise(t + 0.15, 1.3, this.sfx, 0.08, 'bandpass', 4200, 0.7); // 落葉の音
  }
  sfxBonus() { if (!this.ac) return; const t = this.now; [0, 2, 4, 7].forEach((d, i) => this.rin(t + i * 0.08, hz(d, 3), 0.4)); }
  sfxBoss(t) { if (!this.ac) return; t = t || this.now; this.gong(t, 0.9); this.drum(t, 0.8, this.sfx); this.drum(t + 0.45, 0.6, this.sfx); }
  sfxStart() { if (!this.ac) return; const t = this.now; this.wood(t, 1, this.sfx); this.wood(t + 0.35, 1, this.sfx); this.rin(t + 0.7, 1760, 0.7); }
  sfxGameOver() {
    if (!this.ac) return; const t = this.now;
    this.rin(t, 1318, 0.6);
    [7, 5, 4, 3, 2, 0].forEach((d, i) => this.flute(t + 0.3 + i * 0.4, hz(d, 1), 0.35, 0.8, this.sfx));
  }

  // ---------- BGM シーケンサ ----------
  // round: { bl(拍長), P(制限拍数), n, boss }
  // idx: ラウンド内の 16 分音符番号（-4 から始まる）
  newMotif(n, boss) {
    const m = [];
    const dens = boss ? 0.6 : Math.min(0.55, 0.3 + n * 0.02);
    let deg = 5;
    for (let i = 0; i < 8; i++) { // 8 分音符 8 つ（2 拍 × 2）
      if (i === 0 || Math.random() < dens) {
        deg += [-2, -1, -1, 1, 1, 2][Math.floor(Math.random() * 6)];
        deg = Math.max(2, Math.min(10, deg));
        m.push(deg);
      } else m.push(null);
    }
    m[0] = 5;
    this.motif = m;
  }

  step(round, idx, t) {
    if (!this.ac) return;
    const beat = Math.floor(idx / 4), sub = ((idx % 4) + 4) % 4;
    const P = round.P, boss = round.boss;
    if (!this.motif) this.newMotif(round.n, boss);

    if (idx < 0) { // 搬入：静かな合図
      if (idx === -4) { this.wood(t, 0.7); if (boss) this.sfxBoss(t); }
      return;
    }
    if (idx < P * 4) { // 制限時間中
      if (idx === 0) {
        const root = boss ? [hz(0, -1), hz(3, -1), hz(5, 0)] : [hz(0, 0), hz(2, 0), hz(4, 0), hz(5, 0)];
        this.sho(t, root, P * round.bl + 0.4, boss ? 1.3 : 1);
        this.drum(t, 0.8);
      }
      if (sub === 0) this.wood(t, beat === 0 ? 1 : 0.75);
      if (sub % 2 === 0) {
        const n = this.motif[(idx / 2) % 8];
        if (n != null) this.koto(t, hz(n), sub === 0 ? 0.9 : 0.65);
      }
      if (boss && sub % 2 === 1 && Math.random() < 0.5) this.koto(t, hz(this.motif[0] + 5), 0.35); // ボス：細かいトレモロで緊張感
      if (sub === 0 && beat % 2 === 0) this.koto(t, hz(0, -1), 0.6);
      return;
    }
    if (idx === P * 4) { // 判定の瞬間
      this.drum(t, 1); this.rin(t, 1760, 0.6, this.bgm);
      return;
    }
    // 判定後：余韻
    const after = idx - P * 4;
    if (after % 4 === 2 && after < 10) { const n = this.motif[(after / 2 + 3) % 8]; if (n != null) this.koto(t, hz(n, 1), 0.45); }
    if (after === 4 && round.grade && round.grade <= 2) this.flute(t, hz(round.grade === 1 ? 9 : 7, 1), round.bl * 1.6, 0.7);
  }
}
