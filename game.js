import { buildBonsai, createScene, STYLE_SPECIES, withSeed } from './bonsai3d.js';
import { Sound } from './audio.js';
import { lang, setLang, tr, applyI18n, fmtDeg, fmtInt } from './i18n.js';

const $ = id => document.getElementById(id);
const TAU = Math.PI * 2, DEG = 180 / Math.PI;
const rand = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const wrap = a => { a = (a + Math.PI) % TAU; if (a < 0) a += TAU; return a - Math.PI; };
const ease = t => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);

// ---------------- アプリ（Android）----------------
// Capacitor のアプリの中で動いているときだけ、戻るボタン・シェア・広告を使う（Web 版では何もしない）
const cap = window.Capacitor;
const NATIVE = !!(cap && cap.isNativePlatform && cap.isNativePlatform());
const plugin = name => (NATIVE && cap.Plugins ? cap.Plugins[name] || null : null);
const Ads = window.Ads || { available: false, canReward: false, showing: false, privacyOptionsRequired: false, initDone: Promise.resolve(),
  showInterstitial: async () => {}, showRewarded: async () => 'unavailable', setBanner() {}, showPrivacyOptions: async () => {} };
const REDO_DELAY = 2.6, REDO_WAIT = 6, REDO_MAX = 5; // 失敗から何秒後にやり直しを聞くか・何秒待つか・1ゲームの上限
if (NATIVE) document.body.classList.add('app');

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
  score: 0, combo: 0, maxCombo: 0, lives: 3,
  counts: [0, 0, 0, 0, 0], log: [],
  theta: 0, vel: 0, dragging: false, keyDir: 0, keySlow: false,
  fakeT: 0, round: null, sched: null,
  paused: false, redo: null, redos: 0, practice: false,
  relax: false         // じっくり鑑賞（拍が倍・テンポは上がらない）
};
const now = () => (snd.ac ? snd.ac.currentTime : G.fakeT);
// 自己ベストは、ふつうとじっくり鑑賞で別に記録する
const BEST_KEY = () => (G.relax ? 'bonsai-front-best-relax' : 'bonsai-front-best');
let best = 0;
function loadBest() { try { best = +localStorage.getItem(BEST_KEY()) || 0; } catch (e) { best = 0; } }
loadBest();

// ---------------- UI ----------------
function hud() {
  $('hudScore').textContent = fmtInt(G.score);
  $('hudCombo').textContent = G.combo;
  $('hudLives').innerHTML = [0, 1, 2].map(i => `<i class="leaf${i < G.lives ? '' : ' lost'}"></i>`).join('');
}
// タイトルには、ふつうとじっくり鑑賞の両方の自己ベストを出す
function showBest() {
  let b0 = 0, b1 = 0;
  try { b0 = +localStorage.getItem('bonsai-front-best') || 0; b1 = +localStorage.getItem('bonsai-front-best-relax') || 0; } catch (e) { /* ignore */ }
  $('best').textContent = [b0 ? tr('best', { n: fmtInt(b0) }) : '', b1 ? `${tr('relaxTag')} ${tr('best', { n: fmtInt(b1) })}` : ''].filter(Boolean).join('　');
}
const nameOf = r => `${tr('sp.' + r.sp)} · ${tr('st.' + r.style)}`;
const tagOf = r => (G.relax ? tr('relaxTag') + ' · ' : '') + (r.boss ? tr('boss') + ' · ' : '') + tr('level', { n: r.n + 1 }) + ' · ' + nameOf(r);
function setBeats(P) { $('beats').innerHTML = Array.from({ length: P }, (_, i) => `<i${i === P - 1 ? ' class="k"' : ''}></i>`).join(''); }
// GOOD のうちズレが 15° 以上のものは NOT BAD と表示する（得点の計算は同じ）
const gradeName = (g, err = 0) => (g === 1 ? tr('god') : g === 3 && err >= 15 ? 'NOT BAD' : ['', '', 'PERFECT', 'GOOD', 'BAD'][g]);
const gradeSub = (g, err = 0) => (g === 1 ? tr('godSub') : g === 2 ? tr('perfectSub') : g === 3 ? tr(err < 15 ? 'goodSub2' : 'goodSub') : tr('badSub') + ' ' + tr('badFx'));

function chip(cls, html) {
  const c = $('chip');
  c.className = 'chip'; c.innerHTML = html; void c.offsetWidth;
  if (cls) c.className = 'chip show ' + cls;
}

function refreshTexts() {
  applyI18n();
  $('lang').value = lang;
  $('sndBtn').textContent = snd.muted ? '♪ OFF' : '♪ ON';
  $('howtoLink').href = `howto.html?lang=${lang}`;
  showBest(); hud();
  if (G.round) $('levelTag').textContent = tagOf(G.round);
  if (G.mode === 'end') fillEnd();
  $('privacyLink').href = lang === 'ja' ? 'https://techgym.jp/privacy-policy/' : 'https://techgym.jp/privacy-policy-en/';
  if (G.redo && !$('redo').hidden) $('redoNote').textContent = tr('redoNote', { m: REDO_MAX, n: REDO_MAX - G.redos });
}

// ---------------- ラウンド生成 ----------------
const NORMAL = ['moyogi', 'moyogi', 'chokkan', 'shakan', 'sokan', 'kabudachi', 'fukinagashi', 'neagari'];
const BOSSES = ['kengai', 'bunjin', 'hankengai'];
const isBoss = n => n >= 7 && ((n - 7) % 5 === 0 || (n > 14 && Math.random() < 0.25));
// じっくり鑑賞はテンポを上げない（1 拍 0.8 秒）
const bplOf = n => (G.relax ? 60 / 75 : 60 / Math.min(126, 80 + n * 2.2));

function makeRound(n, t0) {
  const boss = isBoss(n);
  const style = boss ? BOSSES[Math.floor((n - 7) / 5) % 3] : (n < 2 ? 'moyogi' : pick(n < 4 ? NORMAL.slice(0, 5) : NORMAL));
  const sp = pick(STYLE_SPECIES[style]);
  const spinDir = Math.random() < 0.5 ? 1 : -1;
  return {
    n, t0, bl: bplOf(n), P: (boss ? 6 : 4) * (G.relax ? 2 : 1), boss, style, sp, seed: Math.floor(Math.random() * 4294967296),
    offset: rand(50, 310) / DEG,
    vel0: boss ? spinDir * rand(9, 12) * (G.relax ? 0.7 : 1) : (n >= 4 ? spinDir * Math.min(G.relax ? 3 : 5, rand(1.5, 2 + n * 0.15)) : 0),
    free: boss, judged: false, grade: 0, err: 0,
    bonsai: null, next: null, last: false
  };
}
function ensureNext(r) {
  if (r.next || r.last) return r.next;
  r.next = makeRound(r.n + 1, r.t0 + (r.P + 3) * r.bl + bplOf(r.n + 1));
  return r.next;
}
function prepare(r) {
  if (r.bonsai) return;
  r.bonsai = withSeed(r.seed, () => buildBonsai(r.style, r.sp)); // やり直しで同じ木をもう一度作れるよう種を固定
  if (r.boss) { // ボスは高速で回るので、垂れた枝や台の脚が切れないよう少し引いて映す
    const b = r.bonsai.bounds; b.R *= 1.12; b.minY = Math.min(b.minY - 0.1, -0.04); b.maxY += 0.04;
  }
}

// ---------------- 進行 ----------------
function startGame(relax = G.relax) {
  snd.init();
  G.relax = relax; loadBest();
  dropRounds();
  Object.assign(G, { mode: 'play', score: 0, combo: 0, maxCombo: 0, lives: 3, counts: [0, 0, 0, 0, 0], log: [], paused: false, redo: null, redos: 0 });
  syncAudio();
  $('titlePanel').hidden = true; $('endPanel').hidden = true; $('pauseMenu').hidden = true; $('redo').hidden = true;
  hud(); updateBanner();
  snd.sfxStart();
  let lv0 = 0;
  // web-only:start
  // 開発用：?lv=N で途中の鉢から始める（この得点は自己ベストに残さない）
  try { lv0 = Math.max(0, Math.floor(+new URLSearchParams(location.search).get('lv') || 0)); } catch (e) { /* ignore */ }
  // web-only:end
  G.practice = lv0 > 0;
  const r = makeRound(lv0, now() + 1.1);
  prepare(r);
  G.sched = { round: r, idx: -4, time: r.t0 - r.bl };
  snd.newMotif(r.n, r.boss);
  beginRound(r);
}

function beginRound(r) {
  G.round = r;
  S.setBonsai(r.bonsai);
  S.marker.visible = false;
  G.theta = 0; G.vel = r.vel0; G.dragging = false; G.keyDir = 0;
  S.spin.rotation.y = r.offset;
  S.carrier.position.x = 4.5;
  setBeats(r.P);
  $('gaugeFill').style.width = '100%';
  $('levelTag').textContent = tagOf(r);
  $('levelTag').classList.toggle('boss', r.boss);
  stage.classList.toggle('bossMode', r.boss);
  if (r.boss) chip('boss', `${tr('boss')}　${tr('st.' + r.style)}`); else chip('', '');
}

// 4 拍目の瞬間の向きで判定する
// 墨しぶき：毎回ちがう形。不規則な墨だまり、尖った跳ね、外へ細くなる飛沫の列、霧状の細かな点
function drawInk(cv) {
  const g = cv.getContext('2d'), W = cv.width, C = W / 2, R0 = W * 0.25;
  g.clearRect(0, 0, W, W);
  const ink = () => '#120b07'; // 重なりが透けないよう不透明で描き、全体の濃さは CSS で調整
  // 墨だまり（輪郭をいくつかの波で揺らす）
  const waves = Array.from({ length: 6 }, (_, i) => [rand(0.04, 0.12) / (1 + i * 0.4), Math.floor(rand(2, 9)) + i * 2, rand(0, TAU)]);
  g.fillStyle = ink(); g.beginPath();
  for (let k = 0; k <= 240; k++) {
    const a = k / 240 * TAU;
    let r = R0 * (1 + waves.reduce((v, [amp, f, ph]) => v + amp * Math.sin(a * f + ph), 0));
    const x = C + Math.cos(a) * r, y = C + Math.sin(a) * r * 0.92;
    k ? g.lineTo(x, y) : g.moveTo(x, y);
  }
  g.fill();
  // 跳ね（根元が太く先が細い。少し曲がり、先に墨の玉が残る）
  const ns = Math.floor(rand(6, 10));
  for (let i = 0; i < ns; i++) {
    const a = i / ns * TAU + rand(-0.3, 0.3), L = R0 * rand(1.15, 1.7), w = R0 * rand(0.08, 0.2), bend = rand(-0.25, 0.25);
    const bx = C + Math.cos(a) * R0 * 0.75, by = C + Math.sin(a) * R0 * 0.7;
    const tx = C + Math.cos(a + bend * 0.3) * L, ty = C + Math.sin(a + bend * 0.3) * L, nx = -Math.sin(a), ny = Math.cos(a);
    const mx = (bx + tx) / 2 + nx * R0 * bend * 0.3, my = (by + ty) / 2 + ny * R0 * bend * 0.3;
    g.beginPath(); g.moveTo(bx + nx * w, by + ny * w);
    g.quadraticCurveTo(mx + nx * w * 0.45, my + ny * w * 0.45, tx, ty);
    g.quadraticCurveTo(mx - nx * w * 0.45, my - ny * w * 0.45, bx - nx * w, by - ny * w);
    g.fill();
    const k = rand(0.4, 0.7); g.beginPath(); g.ellipse(tx + Math.cos(a) * w * 0.9, ty + Math.sin(a) * w * 0.9, w * k, w * k * rand(0.7, 0.95), a, 0, TAU); g.fill();
  }
  // 飛沫の列（外へ行くほど小さく、細長く）
  for (let i = 0; i < 12; i++) {
    const a0 = rand(0, TAU); let d = R0 * rand(1.05, 1.4), s = R0 * rand(0.04, 0.1), n = 0;
    while (d < W * 0.48 && s > 1 && n++ < 5) {
      const a = a0 + rand(-0.08, 0.08);
      g.beginPath();
      g.ellipse(C + Math.cos(a) * d, C + Math.sin(a) * d, s * rand(1.2, 2.2), s * rand(0.7, 1), a + rand(-0.2, 0.2), 0, TAU); g.fill();
      d += s * rand(2, 7) + R0 * rand(0, 0.15); s *= rand(0.45, 0.85);
    }
  }
  // 霧状の細かな点
  for (let i = 0; i < 420; i++) {
    const a = rand(0, TAU), d = R0 * (0.95 + Math.pow(Math.random(), 1.8) * 1.0), s = rand(0.6, 2.8) * (W / 640);
    g.beginPath(); g.arc(C + Math.cos(a) * d, C + Math.sin(a) * d, s, 0, TAU); g.fill();
  }
}

function judge() {
  const r = G.round; if (!r || r.judged) return;
  r.judged = true;
  r.snap = { score: G.score, combo: G.combo, maxCombo: G.maxCombo, lives: G.lives, counts: G.counts.slice(), logLen: G.log.length };
  r.judgeW = performance.now();
  $('beats').querySelectorAll('i').forEach(el => el.classList.add('on'));
  G.vel = 0; G.dragging = false; G.keyDir = 0; stage.classList.remove('dragging');
  const err = Math.abs(wrap(G.theta + r.offset)) * DEG;
  const grade = err < 1 ? 1 : err < 6 ? 2 : err < 25 ? 3 : 4;
  r.grade = grade; r.err = err;
  let add = 0;
  if (grade < 4) {
    add = Math.round(([0, 2000, 1000, 300][grade] + (25 - err) * 24) * (1 + Math.min(G.combo, 30) * 0.05) * (r.boss ? 2 : 1));
    G.combo++; G.maxCombo = Math.max(G.maxCombo, G.combo);
  } else { G.combo = 0; G.lives--; }
  G.score += add; G.counts[grade]++;
  let bonus = false;
  if (grade < 4 && G.combo > 0 && G.combo % 10 === 0 && G.lives < 3) { G.lives++; bonus = true; }
  if (G.lives <= 0) r.last = true;
  G.log.push({ n: r.n, style: r.style, sp: r.sp, boss: r.boss, grade, err, add });
  hud();

  // プレイ中は短い表示だけ（コメントは結果画面で）
  chip('g' + grade, `<b>${gradeName(grade, err)}</b><span>${fmtDeg(err)}°</span>${add ? `<span>+${fmtInt(add)}</span>` : ''}${bonus ? '<span class="leaf"></span>' : ''}`);
  [null, () => snd.sfxGod(), () => snd.sfxPerfect(), () => snd.sfxGood(), () => snd.sfxBad()][grade]();
  if (bonus) setTimeout(() => snd.sfxBonus(), 500);
  if (grade === 4) { r.bonsai.startFall(); r.fallT0 = now(); }
  S.marker.visible = grade >= 3;
  r.judgeT = now(); r.fromTheta = G.theta;
  r.toTheta = G.theta - wrap(G.theta + r.offset); // 本当の正面へ回して見せる
  stage.classList.remove('flash1', 'flash4', 'godShake', 'godFlash'); $('chip').classList.remove('pop'); void stage.offsetWidth;
  const rays = $('rays'); rays.classList.remove('on', 'god');
  $('halo').classList.remove('on'); $('godStamp').classList.remove('on');
  if (grade === 1) { // 神正面：さらに後光・「神」の字・画面の揺れ・カメラの寄り・木が金色に輝く
    $('godWord').textContent = tr('god'); drawInk($('ink')); void $('godStamp').offsetWidth;
    $('halo').classList.add('on'); $('godStamp').classList.add('on');
    stage.classList.add('godShake', 'godFlash'); S.punch(); r.godT0 = now();
  }
  if (grade <= 2) { // PERFECT：光の放射・花吹雪・判定の文字が弾ける
    void rays.offsetWidth; rays.classList.add('on'); if (grade === 1) rays.classList.add('god');
    if (grade === 2) stage.classList.add('flash1'); S.celebrate(grade === 1);
    $('chip').classList.add('pop');
  }
  else if (grade === 4) stage.classList.add('flash4');
}

function endGame() {
  G.mode = 'end';
  G.round = null; G.sched = null;
  stage.classList.remove('bossMode');
  updateBanner();
  if (!G.practice && G.score > best) { best = G.score; try { localStorage.setItem(BEST_KEY(), String(best)); } catch (e) { /* ignore */ } }
  snd.sfxGameOver();
  chip('', '');
  fillEnd();
  $('endPanel').hidden = false;
  $('levelTag').textContent = '';
  $('beats').innerHTML = '';
  $('endPanel').scrollTop = 0; // 前回スクロールした位置から始まらないように
  $('againBtn').focus({ preventScroll: true });
}

function rankOf(s) { const th = [0, 6000, 18000, 40000, 80000]; let i = 0; th.forEach((v, k) => { if (s >= v) i = k; }); return tr('ranks')[i]; }
const shareText = () => tr('shareText', { s: fmtInt(G.score), r: rankOf(G.score), c: G.maxCombo }) + (G.redos ? ` (${tr('redoUsed', { n: G.redos })})` : '');
// シェアで共有するのは Web 版のゲーム（GitHub Pages）。共有文には全言語で #techgym を付ける
const SHARE_URL = 'https://techgymjp.github.io/bonsai/';
const gameUrl = () => SHARE_URL;
const SHARE_TAG = 'techgym';
const tagged = t => t.includes('#' + SHARE_TAG) ? t : `${t} #${SHARE_TAG}`;

function fillEnd() {
  $('total').textContent = fmtInt(G.score);
  $('rank').textContent = rankOf(G.score);
  const c = G.counts;
  const nb = G.log.filter(L => L.grade === 3 && L.err >= 15).length;
  $('endDetail').textContent = tr('endDetail', { g: c[1], p: c[2], o: c[3] - nb, nb, b: c[4], c: G.maxCombo, n: G.log.length }) + (G.redos ? '　' + tr('redoUsed', { n: G.redos }) : '');
  // web-only:start
  // Web 版だけの共有ボタン(アプリでは端末の共有メニューだけを使うので、アプリのファイルには入れない)
  const text = shareText(), url = gameUrl(), e = encodeURIComponent;
  $('shX').href = `https://twitter.com/intent/tweet?text=${e(text)}&url=${e(url)}&hashtags=${e('盆栽俺の正面を見ろ,' + SHARE_TAG)}`;
  $('shLine').href = `https://social-plugins.line.me/lineit/share?url=${e(url)}&text=${e(tagged(text))}`;
  $('shFb').href = `https://www.facebook.com/sharer/sharer.php?u=${e(url)}`;
  // web-only:end
  $('shNative').hidden = !navigator.share && !plugin('Share');
  // 鑑賞記録：鉢ごとの判定とコメント
  const ol = $('log'); ol.innerHTML = '';
  for (const L of G.log) {
    const li = document.createElement('li'); li.className = 'g' + L.grade;
    const h = document.createElement('div'); h.className = 'lh';
    const g = document.createElement('b'); g.textContent = gradeName(L.grade, L.err);
    const d = document.createElement('span'); d.className = 'num'; d.textContent = `${fmtDeg(L.err)}°`;
    const nm = document.createElement('span'); nm.className = 'nm'; nm.textContent = `${L.boss ? tr('boss') + ' · ' : ''}${tr('level', { n: L.n + 1 })} · ${tr('sp.' + L.sp)} · ${tr('st.' + L.style)}`;
    h.append(g, d, nm);
    const p = document.createElement('p'); p.textContent = gradeSub(L.grade, L.err);
    li.append(h, p); ol.appendChild(li);
  }
  showBest();
}

// ---------------- 入力（フリックのみ。PC は ← → キーも可） ----------------
const canInput = () => G.mode === 'play' && !G.paused && !G.redo && G.round && !G.round.judged && (now() - G.round.t0) / G.round.bl > -0.6;
let lastX = 0, lastT = 0, lastMove = 0;
stage.addEventListener('pointerdown', e => {
  if (e.target.closest('button, a, select, .panel')) return;
  if (!canInput()) return;
  G.dragging = true; stage.classList.add('dragging');
  try { stage.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
  lastX = e.clientX; lastT = lastMove = performance.now();
  if (Math.abs(G.vel) > 0.5) { snd.sfxGrab(); vibe(Math.abs(G.vel) > 6 ? 'HEAVY' : 'MEDIUM', 25); } // 回っている重い台をつかんで止める手ごたえ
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

// アプリでは、遊び始め・もう一度・タイトルへ戻る・再開のたびに全画面広告を挟む
$('startBtn').addEventListener('click', () => { snd.init(); withInterstitial(() => startGame(false)); });
$('relaxBtn').addEventListener('click', () => { snd.init(); withInterstitial(() => startGame(true)); });
$('againBtn').addEventListener('click', () => { snd.init(); withInterstitial(() => startGame()); });
$('endTitle').addEventListener('click', () => withInterstitial(goTitle));
$('pauseResume').addEventListener('click', resumeGame);
$('pauseTitle').addEventListener('click', () => withInterstitial(goTitle));
$('redoWatch').addEventListener('click', redoWatch);
$('redoNext').addEventListener('click', redoSkip);

window.addEventListener('keydown', e => {
  if (e.target.tagName === 'SELECT') return;
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    e.preventDefault();
    if (canInput()) { G.keyDir = e.key === 'ArrowLeft' ? -1 : 1; G.keySlow = e.shiftKey; G.vel = 0; G.round.free = false; }
  } else if ((e.key === 'Escape' || e.key === 'p' || e.key === 'P') && G.mode === 'play' && !G.redo) {
    e.preventDefault(); if (G.paused) resumeGame(); else pause();
  } else if ((e.key === ' ' || e.key === 'Enter') && G.mode !== 'play' && !howtoOpen) {
    if (e.target.tagName === 'BUTTON' || e.target.tagName === 'A') return;
    e.preventDefault(); startGame();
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

// web-only:start
$('copyBtn').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(tagged(shareText()) + ' ' + gameUrl()); $('copyBtn').textContent = tr('copied'); }
  catch (e) { $('copyBtn').textContent = '×'; }
  setTimeout(() => { $('copyBtn').textContent = tr('copy'); }, 1600);
});
// web-only:end
$('shNative').addEventListener('click', async () => {
  const Share = plugin('Share');
  try {
    if (Share) await Share.share({ title: document.title, text: tagged(shareText()), url: gameUrl(), dialogTitle: tr('share') });
    else await navigator.share({ title: document.title, text: tagged(shareText()), url: gameUrl() });
  } catch (e) { /* cancelled */ }
});

// ---------------- 一時停止・広告・やり直し ----------------
// 時計は AudioContext の時刻なので、音を止めるとゲームの進行も止まる
const clockRuns = () => !document.hidden && !Ads.showing && !G.paused && !G.redo;
function syncAudio() {
  if (!snd.ac) return;
  if (clockRuns()) { if (snd.ac.state === 'suspended') snd.ac.resume(); }
  else if (snd.ac.state === 'running') snd.ac.suspend();
}
// ads.js が広告を出す前後に呼ぶ
window.AdAudio = { suspend: () => { if (snd.ac && snd.ac.state === 'running') snd.ac.suspend(); }, resume: syncAudio };

let adBusy = false, howtoOpen = false;
function updateBanner() {
  Ads.setBanner(NATIVE && !adBusy && (howtoOpen || G.mode !== 'play' || G.paused));
}
async function withInterstitial(next) {
  if (adBusy) return;
  if (Ads.available) {
    adBusy = true; updateBanner();
    try { await Ads.showInterstitial(2500); } catch (e) { /* 出せなくても続ける */ }
    adBusy = false;
  }
  next(); updateBanner();
}

function pause() {
  if (G.mode !== 'play' || G.paused || G.redo) return;
  G.paused = true; G.dragging = false; G.keyDir = 0; stage.classList.remove('dragging');
  syncAudio();
  $('pauseMenu').hidden = false; updateBanner();
}
function resumeGame() {
  if (!G.paused) return;
  withInterstitial(() => { $('pauseMenu').hidden = true; G.paused = false; syncAudio(); });
}

// 準備済みで使われなかった盆栽を片づける
function dropRounds() {
  for (let r = G.round; r; r = r.next) if (r.next && r.next.bonsai && r.next.bonsai !== S.bonsai) { r.next.bonsai.dispose(); r.next.bonsai = null; }
}
function goTitle() {
  dropRounds();
  clearRedo();
  Object.assign(G, { mode: 'title', paused: false, redo: null, round: null, sched: null, vel: 0, dragging: false, keyDir: 0 });
  $('pauseMenu').hidden = true; $('endPanel').hidden = true; $('redo').hidden = true; $('titlePanel').hidden = false;
  stage.classList.remove('bossMode', 'flash1', 'flash4', 'godShake', 'godFlash');
  $('rays').classList.remove('on', 'god'); $('halo').classList.remove('on'); $('godStamp').classList.remove('on');
  chip('', ''); $('levelTag').textContent = ''; $('beats').innerHTML = ''; $('gaugeFill').style.width = '100%';
  S.marker.visible = false;
  titleT = 99; // タイトル用の盆栽に差し替える
  syncAudio(); showBest(); updateBanner();
  $('startBtn').focus({ preventScroll: true });
}

// BAD のあと、広告を見ればその鉢をやり直せる（1ゲーム REDO_MAX 回まで）
const canRedo = () => NATIVE && Ads.canReward && G.redos < REDO_MAX;
let redoTimers = [];
function clearRedo() { redoTimers.forEach(clearTimeout); redoTimers = []; }
function askRedo(r) {
  G.redo = { r }; G.dragging = false; G.keyDir = 0;
  syncAudio(); // ここで時計が止まり、木が裸になった姿のまま待つ
  const wait = Math.max(0, REDO_DELAY * 1000 - (performance.now() - r.judgeW));
  redoTimers.push(setTimeout(() => {
    if (G.redo?.r !== r) return;
    $('redoNote').textContent = tr('redoNote', { m: REDO_MAX, n: REDO_MAX - G.redos });
    $('redoWatch').disabled = false;
    const bar = $('redoBar'); bar.style.transition = 'none'; bar.style.transform = 'scaleX(1)'; void bar.offsetWidth;
    bar.style.transition = `transform ${REDO_WAIT}s linear`; bar.style.transform = 'scaleX(0)';
    chip('', ''); $('redo').hidden = false;
    redoTimers.push(setTimeout(redoSkip, REDO_WAIT * 1000));
  }, wait));
}
function redoSkip() {
  if (!G.redo || G.redo.watching) return;
  clearRedo();
  $('redo').hidden = true; G.redo = null; syncAudio();
}
async function redoWatch() {
  const rd = G.redo; if (!rd || rd.watching) return;
  clearRedo(); rd.watching = true; $('redoWatch').disabled = true; $('redoBar').style.transition = 'none';
  const res = await Ads.showRewarded();
  rd.watching = false;
  if (res === 'rewarded') redoRound(rd.r); else redoSkip();
}
// その鉢の成績を取り消し、同じ盆栽・同じ向きでもう一度
function redoRound(r) {
  $('redo').hidden = true; G.redo = null; G.redos++;
  const sn = r.snap;
  Object.assign(G, { score: sn.score, combo: sn.combo, maxCombo: sn.maxCombo, lives: sn.lives, counts: sn.counts.slice() });
  G.log.length = sn.logLen;
  hud();
  if (r.next && r.next.bonsai) { r.next.bonsai.dispose(); r.next.bonsai = null; }
  syncAudio();
  stage.classList.remove('flash4'); chip('', '');
  const rr = { n: r.n, t0: now() + 1.1, bl: r.bl, P: r.P, boss: r.boss, style: r.style, sp: r.sp, seed: r.seed, offset: r.offset, vel0: r.vel0,
    free: r.boss, judged: false, grade: 0, err: 0, bonsai: null, next: null, last: false };
  prepare(rr);
  G.sched = { round: rr, idx: -4, time: rr.t0 - rr.bl };
  snd.newMotif(rr.n, rr.boss);
  beginRound(rr);
}

// 戻るボタン：プレイ中は一時停止（一時停止中なら再開）、タイトル・結果画面ではアプリを終了
const AppPlugin = plugin('App');
if (AppPlugin) AppPlugin.addListener('backButton', () => {
  if (Ads.showing || adBusy) return;
  if (howtoOpen) { closeHowto('top'); return; }
  if (G.mode === 'play') {
    if (G.redo) redoSkip(); else if (G.paused) resumeGame(); else pause();
    return;
  }
  AppPlugin.exitApp();
});

// 別のアプリに切り替えたら一時停止して音を止める
document.addEventListener('visibilitychange', () => {
  if (document.hidden && G.mode === 'play' && !G.redo && !Ads.showing && !adBusy) pause();
  syncAudio();
});

// アプリでは遊び方のページを重ねて開く（広告の状態をページ移動で失わないため）
function openHowto(e) {
  if (!NATIVE) return;
  e.preventDefault();
  howtoOpen = true;
  $('howtoFrame').src = `howto.html?lang=${lang}&embed=1`;
  $('howtoLayer').hidden = false; updateBanner();
}
function closeHowto(action, l) {
  if (!howtoOpen) return;
  howtoOpen = false;
  $('howtoLayer').hidden = true; $('howtoFrame').src = 'about:blank';
  if (l && l !== lang) { setLang(l); refreshTexts(); }
  withInterstitial(action === 'play' ? startGame : () => {});
}
$('howtoLink').addEventListener('click', openHowto);
window.addEventListener('message', e => {
  if (e.source === $('howtoFrame').contentWindow && e.data && e.data.howto) closeHowto(e.data.howto, e.data.lang);
});

// タイトル画面：バージョン、プライバシーポリシー、（必要な地域では）広告の設定
if (NATIVE) {
  $('legal').hidden = false;
  $('buildInfo').textContent = window.APP_VERSION || '';
  // アプリでは端末の共有メニューを使う(X などのボタンはアプリ用のビルドで取り除いてある)
  $('shNative').setAttribute('data-i18n', 'share');
  Ads.initDone.then(() => { $('adPrivacy').hidden = !Ads.privacyOptionsRequired; updateBanner(); });
  $('adPrivacy').addEventListener('click', () => Ads.showPrivacyOptions());
}

// ---------------- 回したときの重さ（ゴロゴロという音と振動） ----------------
// 振動は台の目盛りを越えるたびに短く「コツッ」と鳴らす。速く回すほど細かく、強くなる
const Haptics = plugin('Haptics');
let feelAcc = 0, feelLast = 0;
function vibe(style, ms) {
  if (Haptics) Haptics.impact({ style }).catch(() => {});
  else if (navigator.vibrate) { try { navigator.vibrate(ms); } catch (e) { /* ignore */ } }
}
function spinFeel(w, dt) {
  snd.setRumble(w);
  const sp = Math.abs(w);
  if (sp < 0.8) { feelAcc = 0; return; }
  feelAcc += sp * dt;
  const t = performance.now();
  if (feelAcc >= 0.26 && t - feelLast > 45) { // 約 15° ごと
    feelAcc = 0; feelLast = t;
    vibe(sp > 9 ? 'MEDIUM' : 'LIGHT', sp > 9 ? 12 : 7);
  }
}

// ---------------- メインループ ----------------
let W = stage.clientWidth || 800, H = stage.clientHeight || 600;
S.resize(W, H);
const ro = new ResizeObserver(() => { W = stage.clientWidth; H = stage.clientHeight; S.resize(W, H); });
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

let prev = performance.now(), titleT = 0, snapped = false;
let prevAng = 0;
function frame(t) {
  const dt = Math.min(0.05, (t - prev) / 1000); prev = t;
  if (clockRuns()) G.fakeT += dt;
  if (G.mode === 'play') { scheduleMusic(); updatePlay(dt); }
  else updateIdle(dt);
  S.updateCamera(S.frameTarget(W, H), 1 - Math.exp(-dt * 4));
  // 回転の速さに合わせて葉を揺らす
  const ang = S.spin.rotation.y;
  const w = dt > 0 ? wrap(ang - prevAng) / dt : 0;
  if (S.bonsai && dt > 0) S.bonsai.sway(w, dt);
  prevAng = ang;
  // 重い回転台のゴロゴロ（音と振動）。プレイ中だけ
  spinFeel(G.mode === 'play' && clockRuns() && !G.round?.judged ? w : 0, dt);
  S.render();
  requestAnimationFrame(frame);
}

function updateIdle(dt) {
  if (!S.bonsai || titleT > 14) {
    const st = pick(['moyogi', 'kengai', 'bunjin', 'sokan', 'shakan', 'chokkan', 'moyogi', 'kabudachi', 'fukinagashi', 'neagari']);
    S.setBonsai(buildBonsai(st, pick(STYLE_SPECIES[st])));
    titleT = 0;
    if (!snapped) { S.snapCamera(S.frameTarget(W, H)); snapped = true; $('loading').hidden = true; }
  }
  titleT += dt;
  S.carrier.position.x = 0;
  S.spin.rotation.y += dt * 0.3;
}

function updatePlay(dt) {
  const r = G.round; if (!r) return;
  const b = (now() - r.t0) / r.bl;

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
  if (r.judged && r.grade >= 3) {
    const k = ease(((now() - r.judgeT) / r.bl - 0.6) / 1.2);
    G.theta = r.fromTheta + (r.toTheta - r.fromTheta) * k;
  }
  S.spin.rotation.y = G.theta + r.offset;
  for (const rl of S.rollers) rl.rotation.y -= (b < 0 || b > r.P + 2.25 ? 6 : 0) * dt;

  // 制限時間と拍
  if (b >= 0 && b < r.P && !r.judged) {
    $('gaugeFill').style.width = `${(1 - b / r.P) * 100}%`;
    const lit = Math.floor(b); // 1拍ごとに点が灯り、最後の点が灯る瞬間（太鼓）が判定
    $('beats').querySelectorAll('i').forEach((el, i) => el.classList.toggle('on', i < lit));
    if (r.boss && b > 1) chip('', '');
  }
  if (b >= r.P && !r.judged) judge();
  if (r.judged) $('gaugeFill').style.width = '0%';

  // 落葉と赤面
  if (r.godT0) { const gt = now() - r.godT0; r.bonsai.setGlow(gt > 3 ? 0 : Math.min(1, gt * 4) * (0.55 + 0.45 * Math.cos(gt * 7)) * Math.max(0, 1 - gt / 3)); if (gt > 3) r.godT0 = 0; }
  if (r.fallT0) { const ft = now() - r.fallT0; r.bonsai.updateFall(ft); r.bonsai.setBlush(Math.min(1, ft * 3) * Math.max(0, 1 - (ft - 1.6) * 2)); }

  // BAD のあと、広告を見てやり直すか聞く（木が恥ずかしがる様子を見届けてから）
  if (r.judged && r.grade === 4 && !r.redoAsked && b >= r.P + 2.1 && canRedo()) { r.redoAsked = true; askRedo(r); }
  if (G.redo) { S.carrier.position.x = 0; return; } // 聞いているあいだは盆栽をその場に残す

  // 搬出と次の盆栽
  if (b >= r.P + 1.2 && !r.last) { const nx = ensureNext(r); if (nx && !nx.bonsai) prepare(nx); }
  if (b >= r.P + 2.25) S.carrier.position.x = -4.5 * ease((b - r.P - 2.25) / 0.75);
  if (b >= r.P + 2.4) chip('', '');
  if (b >= r.P + 3) {
    if (r.last) { endGame(); return; }
    const nx = ensureNext(r); prepare(nx);
    beginRound(nx);
  }
}

refreshTexts();
requestAnimationFrame(frame);
// web-only:start
// 開発用（?debug を付けたときだけ）
if (/[?&]debug\b/.test(location.search)) window.__bonsai = { drawInk, G, S, snd, askRedo, redoRound, pause, goTitle };
// web-only:end
