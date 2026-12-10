import { buildBonsai, createScene, STYLE_SPECIES } from './bonsai3d.js';
import { Sound } from './audio.js';
import { lang, setLang, tr, applyI18n, fmtDeg, fmtInt } from './i18n.js';

const $ = id => document.getElementById(id);
const TAU = Math.PI * 2, DEG = 180 / Math.PI;
const rand = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const wrap = a => { a = (a + Math.PI) % TAU; if (a < 0) a += TAU; return a - Math.PI; };
const ease = t => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);

const stage = $('stage'), cv = $('cv');
const snd = new Sound();
let S;
try { S = createScene(cv); } catch (e) {
  $('loading').textContent = 'WebGL is not available in this browser.';
  throw e;
}

// ---------------- 状態 ----------------
const G = {
  mode: 'title',       // title | play | end
  score: 0, combo: 0, maxCombo: 0, lives: 3, n: 0,
  counts: [0, 0, 0, 0, 0],
  theta: 0, vel: 0, dragging: false, keyDir: 0, keySlow: false,
  fakeT: 0, round: null, sched: null
};
const now = () => (snd.ac ? snd.ac.currentTime : G.fakeT);
let best = 0;
try { best = +localStorage.getItem('bonsai-front-best') || 0; } catch (e) { /* ignore */ }

// ---------------- UI ----------------
function setBubble(text) {
  const b = $('bubble'); b.textContent = text;
  b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop');
}
function hud() {
  $('hudScore').textContent = fmtInt(G.score);
  $('hudCombo').textContent = G.combo;
  $('hudLives').innerHTML = [0, 1, 2].map(i => `<i class="leaf${i < G.lives ? '' : ' lost'}"></i>`).join('');
}
function showBest() { $('best').textContent = best ? tr('best', { n: fmtInt(best) }) : ''; }
function nameOf(r) { return `${tr('sp.' + r.sp)} · ${tr('st.' + r.style)}`; }
function setBeats(P) { $('beats').innerHTML = Array.from({ length: P }, (_, i) => `<i${i === P - 1 ? ' class="k"' : ''}></i>`).join(''); }

function refreshTexts() {
  applyI18n();
  $('lang').value = lang;
  $('sndBtn').textContent = snd.muted ? '♪ OFF' : '♪ ON';
  const hl = $('howtoLink'); hl.href = `howto.html?lang=${lang}`;
  showBest(); hud();
  if (G.mode === 'title') setBubble(tr('lines.start')[0]);
  if (G.round) $('levelTag').textContent = (G.round.boss ? tr('boss') + ' · ' : '') + tr('level', { n: G.round.n + 1 }) + ' · ' + nameOf(G.round);
  if (G.mode === 'end') fillEnd();
}

// ---------------- ラウンド生成 ----------------
const NORMAL = ['moyogi', 'moyogi', 'chokkan', 'shakan', 'sokan'];
const BOSSES = ['kengai', 'bunjin', 'hankengai'];
function isBoss(n) { return n >= 7 && ((n - 7) % 5 === 0 || (n > 14 && Math.random() < 0.25)); }

function makeRound(n, t0) {
  const boss = isBoss(n);
  const style = boss ? BOSSES[Math.floor((n - 7) / 5) % 3] : (n < 2 ? 'moyogi' : pick(NORMAL));
  const sp = pick(STYLE_SPECIES[style]);
  const bpm = Math.min(132, 80 + n * 2.4);
  const bl = 60 / bpm;
  const spinDir = Math.random() < 0.5 ? 1 : -1;
  return {
    n, t0, bl, P: boss ? 6 : 4, boss, style, sp,
    offset: rand(50, 310) / DEG,
    vel0: boss ? spinDir * rand(9, 12) : (n >= 4 ? spinDir * Math.min(5, rand(1.5, 2 + n * 0.15)) : 0),
    free: boss, judged: false, grade: 0, err: 0, saidBack: false,
    bonsai: null, next: null, last: false, started: false
  };
}
function ensureNext(r) {
  if (r.next || r.last) return r.next;
  const bl2 = 60 / Math.min(132, 80 + (r.n + 1) * 2.4);
  r.next = makeRound(r.n + 1, r.t0 + (r.P + 3) * r.bl + bl2);
  return r.next;
}
function prepare(r) {
  if (!r.bonsai) r.bonsai = buildBonsai(r.style, r.sp, r.n < 3);
}

// ---------------- 進行 ----------------
function startGame() {
  snd.init();
  if (snd.ac && snd.ac.state === 'suspended') snd.ac.resume();
  Object.assign(G, { mode: 'play', score: 0, combo: 0, maxCombo: 0, lives: 3, counts: [0, 0, 0, 0, 0] });
  $('titlePanel').hidden = true; $('endPanel').hidden = true;
  hud();
  snd.sfxStart();
  const t0 = now() + 1.1;
  let lv0 = 0; try { lv0 = Math.max(0, +new URLSearchParams(location.search).get('lv') || 0); } catch (e) { /* ignore */ }
  const r = makeRound(lv0, t0);
  prepare(r);
  G.sched = { round: r, idx: -4, time: r.t0 - r.bl };
  snd.newMotif(0, false);
  beginRound(r);
}

function beginRound(r) {
  G.round = r; r.started = true;
  S.setBonsai(r.bonsai);
  S.marker.visible = false;
  G.theta = 0; G.vel = r.vel0; G.dragging = false;
  S.spin.rotation.y = r.offset;
  S.carrier.position.x = 4.5;
  setBeats(r.P);
  $('gaugeFill').style.width = '100%';
  $('levelTag').textContent = (r.boss ? tr('boss') + ' · ' : '') + tr('level', { n: r.n + 1 }) + ' · ' + nameOf(r);
  $('levelTag').classList.toggle('boss', r.boss);
  stage.classList.toggle('bossMode', r.boss);
  setBubble(r.boss ? tr('bossIntro', { name: tr('st.' + r.style) }) : pick(tr('lines.start')));
  hideFx();
}

function judge(early) {
  const r = G.round; if (!r || r.judged) return;
  r.judged = true;
  G.vel = 0; G.dragging = false; G.keyDir = 0;
  const b = (now() - r.t0) / r.bl;
  const err = Math.abs(wrap(G.theta + r.offset)) * DEG;
  const grade = err < 1 ? 1 : err < 6 ? 2 : err < 25 ? 3 : 4;
  r.grade = grade; r.err = err;
  const rem = early ? Math.max(0, (r.P - b) / r.P) : 0;
  let add = 0;
  if (grade < 4) {
    const base = [0, 2000, 1000, 300][grade];
    add = Math.round((base + (25 - err) * 24 + rem * 400) * (1 + Math.min(G.combo, 30) * 0.05) * (r.boss ? 2 : 1));
    G.combo++; G.maxCombo = Math.max(G.maxCombo, G.combo);
  } else {
    G.combo = 0; G.lives--;
  }
  G.score += add; G.counts[grade]++;
  let bonus = false;
  if (grade < 4 && G.combo > 0 && G.combo % 10 === 0 && G.lives < 3) { G.lives++; bonus = true; }
  if (G.lives <= 0) r.last = true;
  hud();

  const main = grade === 1 ? tr('god') : ['', '', 'PERFECT', 'GOOD', 'BAD'][grade];
  const sub = grade === 1 ? tr('godSub') : grade === 2 ? tr('perfectSub') : grade === 3 ? tr('goodSub') : tr('badSub') + '\n' + tr('badFx');
  showFx(grade, main, tr('err', { d: fmtDeg(err) }) + (add ? `  +${fmtInt(add)}` : ''), sub + (bonus ? '\n' + tr('bonus') : ''));
  setBubble(pick(tr(grade <= 2 ? 'lines.perfect' : grade === 3 ? 'lines.good' : 'lines.bad')));
  const m = $('master'); m.classList.remove('nod', 'shake', 'cry'); void m.offsetWidth;
  if (grade <= 2) m.classList.add('nod'); if (grade === 1) m.classList.add('cry'); if (grade === 4) m.classList.add('shake');
  [null, () => snd.sfxGod(), () => snd.sfxPerfect(), () => snd.sfxGood(), () => snd.sfxBad()][grade]();
  if (bonus) setTimeout(() => snd.sfxBonus(), 500);
  if (grade === 4) { r.bonsai.startFall(); r.fallT0 = now(); }
  S.marker.visible = grade >= 3;
  r.judgeT = now();
  r.fromTheta = G.theta;
  // 正面に最も近い向きへ戻すための目標
  r.toTheta = G.theta - wrap(G.theta + r.offset);
  stage.classList.remove('flash1', 'flash4'); void stage.offsetWidth;
  stage.classList.add(grade <= 2 ? 'flash1' : grade === 4 ? 'flash4' : 'flashx');
}

function showFx(grade, main, err, sub) {
  const fx = $('fx');
  fx.className = 'fx show g' + grade;
  $('fxMain').textContent = main; $('fxErr').textContent = err; $('fxSub').textContent = sub;
}
function hideFx() { $('fx').className = 'fx'; }

function endGame() {
  G.mode = 'end';
  G.round = null; G.sched = null;
  stage.classList.remove('bossMode');
  if (G.score > best) { best = G.score; try { localStorage.setItem('bonsai-front-best', String(best)); } catch (e) { /* ignore */ } }
  snd.sfxGameOver();
  hideFx();
  fillEnd();
  $('endPanel').hidden = false;
  setBubble(pick(tr('lines.bad')));
  $('levelTag').textContent = '';
  $('againBtn').focus({ preventScroll: true });
}

function rankOf(s) { const th = [0, 6000, 18000, 40000, 80000]; let i = 0; th.forEach((v, k) => { if (s >= v) i = k; }); return tr('ranks')[i]; }
function shareText() { return tr('shareText', { s: fmtInt(G.score), r: rankOf(G.score), c: G.maxCombo }); }
function gameUrl() { return location.origin + location.pathname.replace(/index\.html$/, ''); }

function fillEnd() {
  $('total').textContent = fmtInt(G.score);
  $('rank').textContent = rankOf(G.score);
  const c = G.counts;
  $('endDetail').textContent = tr('endDetail', { g: c[1], p: c[2], o: c[3], b: c[4], c: G.maxCombo, n: c[1] + c[2] + c[3] + c[4] });
  const text = shareText(), url = gameUrl(), e = encodeURIComponent;
  $('shX').href = `https://twitter.com/intent/tweet?text=${e(text)}&url=${e(url)}&hashtags=${e('盆栽俺の正面を見ろ')}`;
  $('shLine').href = `https://social-plugins.line.me/lineit/share?url=${e(url)}&text=${e(text)}`;
  $('shFb').href = `https://www.facebook.com/sharer/sharer.php?u=${e(url)}`;
  $('shNative').hidden = !navigator.share;
  showBest();
}

// ---------------- 入力 ----------------
const canInput = () => G.mode === 'play' && G.round && !G.round.judged && (now() - G.round.t0) / G.round.bl > -0.6;
let lastX = 0, lastT = 0, lastMove = 0;
stage.addEventListener('pointerdown', e => {
  if (e.target.closest('button, a, select, .panel')) return;
  if (!canInput()) return;
  G.dragging = true; stage.classList.add('dragging');
  try { stage.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
  lastX = e.clientX; lastT = lastMove = performance.now();
  if (Math.abs(G.vel) > 0.5) snd.sfxGrab();
  G.vel = 0; G.round.free = false;
});
stage.addEventListener('pointermove', e => {
  if (!G.dragging) return;
  if (!canInput()) { G.dragging = false; return; }
  const t = performance.now(), dx = e.clientX - lastX, k = TAU / (stage.clientWidth * 1.15);
  G.theta += dx * k;
  const dt = (t - lastT) / 1000;
  if (dt > 0) G.vel = G.vel * 0.5 + 0.5 * (dx * k / dt);
  lastX = e.clientX; lastT = t; if (dx) lastMove = t;
});
const release = () => {
  if (!G.dragging) return;
  G.dragging = false; stage.classList.remove('dragging');
  if (performance.now() - lastMove > 70) G.vel = 0;
  G.vel = Math.max(-25, Math.min(25, G.vel));
  if (Math.abs(G.vel) > 3) snd.sfxWhoosh(Math.abs(G.vel));
};
stage.addEventListener('pointerup', release);
stage.addEventListener('pointercancel', release);

function decide() {
  if (G.mode === 'title') return startGame();
  if (G.mode === 'end') return startGame();
  if (canInput() && (now() - G.round.t0) >= -0.2 * G.round.bl) judge(true);
}
$('decideBtn').addEventListener('click', decide);
$('startBtn').addEventListener('click', startGame);
$('againBtn').addEventListener('click', startGame);

function holdBtn(el, dir) {
  const on = e => { e.preventDefault(); if (canInput()) { G.keyDir = dir; G.keySlow = true; G.vel = 0; G.round.free = false; } };
  const off = () => { if (G.keyDir === dir) G.keyDir = 0; };
  el.addEventListener('pointerdown', on); el.addEventListener('pointerup', off);
  el.addEventListener('pointerleave', off); el.addEventListener('pointercancel', off);
}
holdBtn($('leftBtn'), -1); holdBtn($('rightBtn'), 1);

window.addEventListener('keydown', e => {
  if (e.target.tagName === 'SELECT') return;
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    e.preventDefault();
    if (canInput()) { G.keyDir = e.key === 'ArrowLeft' ? -1 : 1; G.keySlow = e.shiftKey; G.vel = 0; G.round.free = false; }
  } else if (e.key === ' ' || e.key === 'Enter') {
    if (e.target.tagName === 'BUTTON' || e.target.tagName === 'A') return;
    e.preventDefault(); decide();
  }
});
window.addEventListener('keyup', e => {
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') G.keyDir = 0;
  if (e.key === 'Shift') G.keySlow = false;
});

$('sndBtn').addEventListener('click', () => {
  snd.init(); snd.setMuted(!snd.muted);
  $('sndBtn').textContent = snd.muted ? '♪ OFF' : '♪ ON';
  $('sndBtn').setAttribute('aria-pressed', String(!snd.muted));
  try { localStorage.setItem('bonsai-muted', snd.muted ? '1' : '0'); } catch (e) { /* ignore */ }
});
try { if (localStorage.getItem('bonsai-muted') === '1') { snd.muted = true; $('sndBtn').setAttribute('aria-pressed', 'false'); } } catch (e) { /* ignore */ }

$('lang').addEventListener('change', e => { setLang(e.target.value); refreshTexts(); });

$('copyBtn').addEventListener('click', async () => {
  const text = shareText() + ' ' + gameUrl();
  try { await navigator.clipboard.writeText(text); $('copyBtn').textContent = tr('copied'); }
  catch (e) { $('copyBtn').textContent = '×'; }
  setTimeout(() => { $('copyBtn').textContent = tr('copy'); }, 1600);
});
$('shNative').addEventListener('click', async () => {
  try { await navigator.share({ title: document.title, text: shareText(), url: gameUrl() }); } catch (e) { /* cancelled */ }
});

document.addEventListener('visibilitychange', () => {
  if (!snd.ac) return;
  if (document.hidden) snd.ac.suspend(); else if (G.mode === 'play') snd.ac.resume();
});

// ---------------- メインループ ----------------
let W = stage.clientWidth || 800, H = stage.clientHeight || 600;
S.resize(W, H);
const ro = new ResizeObserver(() => {
  W = stage.clientWidth; H = stage.clientHeight;
  S.resize(W, H);
});
ro.observe(stage);

function scheduleMusic() {
  const sq = G.sched; if (!sq) return;
  const ahead = now() + 0.15;
  let guard = 0;
  while (sq.time < ahead && guard++ < 64) {
    snd.step(sq.round, sq.idx, sq.time);
    sq.idx++;
    if (sq.idx >= (sq.round.P + 3) * 4) {
      const nx = ensureNext(sq.round);
      if (!nx) { G.sched = null; return; }
      sq.round = nx; sq.idx = -4;
      snd.newMotif(nx.n, nx.boss);
      sq.time = nx.t0 - nx.bl;
    } else sq.time = sq.round.t0 + sq.idx * sq.round.bl / 4;
  }
}

let prev = performance.now(), titleBonsaiT = 0;
function frame(t) {
  const dt = Math.min(0.05, (t - prev) / 1000); prev = t;
  G.fakeT += dt;
  if (G.mode === 'play') { scheduleMusic(); updatePlay(dt); }
  else updateIdle(dt);
  const target = S.frameTarget(W, H);
  S.updateCamera(target, 1 - Math.exp(-dt * 4));
  S.render();
  requestAnimationFrame(frame);
}

function updateIdle(dt) {
  if (!S.bonsai || titleBonsaiT > 14) {
    const st = pick(['moyogi', 'kengai', 'bunjin', 'sokan', 'shakan', 'chokkan']);
    S.setBonsai(buildBonsai(st, pick(STYLE_SPECIES[st]), false));
    titleBonsaiT = 0;
    if (!S._snapped) { S.snapCamera(S.frameTarget(W, H)); S._snapped = true; $('loading').hidden = true; }
  }
  titleBonsaiT += dt;
  S.carrier.position.x = 0;
  S.spin.rotation.y += dt * 0.35;
}

function updatePlay(dt) {
  const r = G.round; if (!r) return;
  const b = (now() - r.t0) / r.bl;

  // 搬入
  if (b < 0) S.carrier.position.x = 4.5 * (1 - ease(b + 1));
  else if (b < r.P + 2.25) S.carrier.position.x = 0;

  // 回転の物理
  if (!r.judged && b > -1) {
    if (G.keyDir) { G.theta += G.keyDir * (G.keySlow ? 0.35 : 1.6) * dt; G.vel = 0; }
    else if (!G.dragging) {
      G.theta += G.vel * dt;
      G.vel *= Math.exp(-(r.free ? 0.12 : 4.5) * dt);
      if (Math.abs(G.vel) < 0.01) G.vel = 0;
    }
  }
  if (r.judged && r.grade >= 3) { // 判定後に本当の正面へ回して見せる
    const k = ease(((now() - r.judgeT) / r.bl - 0.6) / 1.2);
    G.theta = r.fromTheta + (r.toTheta - r.fromTheta) * k;
  }
  S.spin.rotation.y = G.theta + r.offset;
  for (const rl of S.rollers) rl.rotation.y -= (b < 0 ? 6 : 0) * dt;

  // 制限時間と拍
  if (b >= 0 && b < r.P && !r.judged) {
    $('gaugeFill').style.width = `${(1 - b / r.P) * 100}%`;
    const lit = Math.floor(b) + 1;
    $('beats').querySelectorAll('i').forEach((el, i) => el.classList.toggle('on', i < lit));
    const err = Math.abs(wrap(G.theta + r.offset)) * DEG;
    if (err > 140 && !r.saidBack && b > 0.8 && Math.abs(G.vel) < 1) { r.saidBack = true; setBubble(pick(tr('lines.back'))); }
    if (b > 1.2 && r.boss && !r.saidBoss) { r.saidBoss = true; setBubble(pick(tr('lines.' + (r.style === 'bunjin' ? 'bunjin' : 'kengai')))); }
  }
  if (b >= r.P && !r.judged) judge(false);
  if (r.judged) $('gaugeFill').style.width = '0%';

  // 落葉と赤面
  if (r.fallT0) { const ft = now() - r.fallT0; r.bonsai.updateFall(ft); r.bonsai.setBlush(Math.min(1, ft * 3) * Math.max(0, 1 - (ft - 1.6) * 2)); }

  // 搬出と次の盆栽
  if (b >= r.P + 1.2 && !r.last) { const nx = ensureNext(r); if (nx && !nx.bonsai) prepare(nx); }
  if (b >= r.P + 2.25) S.carrier.position.x = -4.5 * ease((b - r.P - 2.25) / 0.75);
  if (b >= r.P + 2.6) hideFx();
  if (b >= r.P + 3) {
    if (r.last) { endGame(); return; }
    const nx = ensureNext(r); prepare(nx);
    beginRound(nx);
  }
}

// 起動
refreshTexts();
setBubble(tr('lines.start')[0]);
requestAnimationFrame(frame);
