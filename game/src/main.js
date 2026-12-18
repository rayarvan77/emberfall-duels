// Emberfall Duels — game flow: title, rounds against Vex, victory/defeat.
// Keyboard and mouse both play; ?seed=N replays a duel, ?shot= stages the
// screenshot scenes (see shots.js). No network, no assets, all synth sound.
import { buildDeck, seededRng, shuffle, SUITS } from './deck.js';
import { START_LIFE, HAND_SIZE, resolveClash, nextMomentum, isDuelOver } from './rules.js';
import { DIFFICULTIES, vexTell, tellLine, chooseVexCard, vexQuip } from './ai.js';
import { tableHtml, titleHtml, endHtml } from './render.js';
import { playSound, toggleMute } from './sound.js';
import { stageTable, stageEnd } from './shots.js';

const stage = document.getElementById('stage');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || Math.floor(Math.random() * 1e9);
const rng = seededRng(seed);

const state = {
  phase: 'title', difficulty: DIFFICULTIES.sharp,
  deck: [], discard: [], yourHand: [], vexHand: [],
  yourLife: START_LIFE, vexLife: START_LIFE, vexMaxLife: START_LIFE,
  yourMomentum: 0, vexMomentum: 0, round: 1, focus: 2,
  tell: null, tellLine: '', clash: null, log: [],
  clashesWon: 0, damageDealt: 0, lastYourSuit: null, justDealt: false,
};

function draw(hand, count) {
  for (let i = 0; i < count; i += 1) {
    if (state.deck.length === 0) {
      state.deck = shuffle(state.discard, rng);
      state.discard = [];
      if (state.deck.length === 0) return;
    }
    hand.push(state.deck.pop());
  }
}

function newDuel() {
  state.deck = buildDeck(rng);
  state.discard = []; state.yourHand = []; state.vexHand = [];
  state.yourLife = START_LIFE;
  state.vexMaxLife = state.difficulty.vexLife;
  state.vexLife = state.vexMaxLife;
  state.yourMomentum = 0; state.vexMomentum = 0;
  state.round = 1; state.clash = null; state.log = [];
  state.clashesWon = 0; state.damageDealt = 0; state.lastYourSuit = null;
  draw(state.yourHand, HAND_SIZE);
  draw(state.vexHand, HAND_SIZE);
  state.phase = 'pick';
  state.justDealt = true;
  beginRound();
  playSound('deal');
}

function beginRound() {
  state.tell = vexTell(state.vexHand, state.difficulty, rng);
  const suit = SUITS[state.tell.suit];
  state.tellLine = tellLine(suit.glyph + ' ' + suit.name, rng);
  state.focus = Math.min(state.focus, state.yourHand.length - 1);
  render();
  state.justDealt = false;
}

function floatDamage(text, side, heal) {
  const el = document.createElement('div');
  el.className = 'damage' + (heal ? ' heal' : '');
  el.textContent = text;
  el.style.left = (side === 'vex' ? 62 : 30) + '%';
  el.style.top = (side === 'vex' ? 12 : 74) + '%';
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 1550);
}

function playCard(index) {
  if (state.phase !== 'pick' || !state.yourHand[index]) return;
  state.phase = 'reveal';
  const yourCard = state.yourHand.splice(index, 1)[0];
  const vexIndex = chooseVexCard(state, state.difficulty, rng);
  const vexCard = state.vexHand.splice(vexIndex, 1)[0];
  state.lastYourSuit = yourCard.suit;
  const clash = resolveClash(yourCard, vexCard, state.yourMomentum, state.vexMomentum);
  state.clash = { yourCard, vexCard, ...clash };
  playSound('flip');
  render();
  setTimeout(() => settleClash(yourCard, vexCard, clash), 620);
}

function settleClash(yourCard, vexCard, clash) {
  state.yourLife -= clash.damageToYou;
  state.vexLife -= clash.damageToVex;
  state.yourLife = Math.min(START_LIFE, state.yourLife + clash.healYou);
  state.vexLife = Math.min(state.vexMaxLife, state.vexLife + clash.healVex);
  state.damageDealt += clash.damageToVex;
  if (clash.winner === 'you') state.clashesWon += 1;
  state.yourMomentum = nextMomentum(state.yourMomentum, clash.winner, 'you');
  state.vexMomentum = nextMomentum(state.vexMomentum, clash.winner, 'vex');
  state.discard.push(yourCard, vexCard);
  const kind = clash.winner === 'you' ? 'good' : clash.winner === 'vex' ? 'bad' : '';
  state.log.push({
    kind,
    text: 'R' + state.round + ' · You ' + SUITS[yourCard.suit].name + ' ' + yourCard.value
      + ' vs Vex ' + SUITS[vexCard.suit].name + ' ' + vexCard.value
      + (clash.damageToVex ? ' · Vex −' + clash.damageToVex : '')
      + (clash.damageToYou ? ' · You −' + clash.damageToYou : '')
      + ' · ' + vexQuip(clash.winner === 'you' ? 'youWin' : clash.winner === 'vex' ? 'vexWin' : 'clash', rng),
  });
  playSound(clash.winner === 'you' ? 'winClash' : clash.winner === 'vex' ? 'loseClash' : 'clash');
  if (clash.damageToVex) floatDamage('−' + clash.damageToVex, 'vex');
  if (clash.damageToYou) floatDamage('−' + clash.damageToYou, 'you');
  if (clash.healYou) floatDamage('+' + clash.healYou + ' heal', 'you', true);
  if (clash.healVex) floatDamage('+' + clash.healVex + ' heal', 'vex', true);
  stage.classList.remove('shake'); void stage.offsetWidth; stage.classList.add('shake');
  render();
  setTimeout(() => {
    if (isDuelOver(state.yourLife, state.vexLife)) {
      state.phase = state.vexLife <= 0 && state.yourLife > 0 ? 'won' : 'lost';
      playSound(state.phase === 'won' ? 'victory' : 'defeat');
      render();
      return;
    }
    state.round += 1;
    draw(state.yourHand, HAND_SIZE - state.yourHand.length);
    draw(state.vexHand, HAND_SIZE - state.vexHand.length);
    state.phase = 'pick';
    beginRound();
  }, 1500);
}

function render() {
  if (state.phase === 'title') stage.innerHTML = titleHtml(state.difficulty.id, DIFFICULTIES);
  else if (state.phase === 'won' || state.phase === 'lost') stage.innerHTML = endHtml(state);
  else stage.innerHTML = tableHtml(state);
  bindScreen();
}

function bindScreen() {
  const start = document.getElementById('start-btn');
  if (start) start.addEventListener('click', () => { playSound('pick'); newDuel(); });
  const again = document.getElementById('again-btn');
  if (again) again.addEventListener('click', () => { playSound('pick'); newDuel(); });
  stage.querySelectorAll('[data-diff]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.difficulty = DIFFICULTIES[btn.dataset.diff];
      playSound('pick'); render();
    });
  });
  stage.querySelectorAll('[data-card-index]').forEach((el) => {
    el.addEventListener('click', () => playCard(Number(el.dataset.cardIndex)));
    el.addEventListener('mouseenter', () => { state.focus = Number(el.dataset.cardIndex); });
  });
}

document.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (key === 'm') { toggleMute(); return; }
  if (state.phase === 'title') {
    if (key === 'enter' || key === ' ') { event.preventDefault(); newDuel(); }
    if (key === '1') state.difficulty = DIFFICULTIES.casual;
    if (key === '2') state.difficulty = DIFFICULTIES.sharp;
    if (key === '3') state.difficulty = DIFFICULTIES.ruthless;
    if (['1', '2', '3'].includes(key)) render();
    return;
  }
  if (state.phase === 'won' || state.phase === 'lost') {
    if (key === 'enter' || key === ' ') { event.preventDefault(); newDuel(); }
    if (key === 't') { state.phase = 'title'; render(); }
    return;
  }
  if (key === 'r') { newDuel(); return; }
  if (state.phase !== 'pick') return;
  if (key >= '1' && key <= '9') playCard(Number(key) - 1);
  if (key === 'arrowleft') { state.focus = Math.max(0, state.focus - 1); render(); }
  if (key === 'arrowright') { state.focus = Math.min(state.yourHand.length - 1, state.focus + 1); render(); }
  if (key === 'enter' || key === ' ') { event.preventDefault(); playCard(state.focus); }
});

// Drifting embers behind the table, drawn on a plain canvas.
function emberField() {
  const canvas = document.getElementById('embers');
  const ctx = canvas.getContext('2d');
  let motes = [];
  function resize() {
    canvas.width = innerWidth; canvas.height = innerHeight;
    motes = Array.from({ length: 70 }, () => ({
      x: Math.random() * canvas.width, y: Math.random() * canvas.height,
      r: 0.8 + Math.random() * 2.4, vy: 0.15 + Math.random() * 0.5, sway: Math.random() * 6.28,
    }));
  }
  resize(); addEventListener('resize', resize);
  (function tick() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const m of motes) {
      m.y -= m.vy; m.sway += 0.01; m.x += Math.sin(m.sway) * 0.3;
      if (m.y < -4) { m.y = canvas.height + 4; m.x = Math.random() * canvas.width; }
      ctx.beginPath(); ctx.arc(m.x, m.y, m.r, 0, 6.29);
      ctx.fillStyle = 'rgba(255,176,66,0.55)'; ctx.fill();
    }
    requestAnimationFrame(tick);
  })();
}
emberField();

// Screenshot staging / first paint.
const shot = params.get('shot');
if (shot === 'table') { state.deck = buildDeck(rng); stageTable(state); render(); }
else if (shot === 'win' || shot === 'loss') { stageEnd(state, shot === 'win'); render(); }
else render();
