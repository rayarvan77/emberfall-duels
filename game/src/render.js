// Rendering: every screen as HTML built from game state. Cards are CSS —
// a coloured suit band, a big shape glyph, a value coin, name and trait —
// so values and suits read even shrunk to a thumbnail.
import { SUITS, suitBeats } from './deck.js';
import { START_LIFE, MOMENTUM_CAP } from './rules.js';

export function cardHtml(card, opts = {}) {
  const suit = SUITS[card.suit];
  const classes = ['card', card.suit, opts.extra || ''].join(' ');
  const style = '--tilt:' + (opts.tilt || 0) + 'deg;--delay:' + (opts.delay || 0) + 's';
  return '<div class="' + classes + '" style="' + style + '"'
    + (opts.index !== undefined ? ' data-card-index="' + opts.index + '"' : '') + '>'
    + '<div class="band"></div>'
    + '<div class="value">' + card.value + '</div>'
    + '<div class="suitname">' + suit.name + '</div>'
    + '<div class="glyph">' + suit.glyph + '</div>'
    + '<div class="cardname">' + card.name + '</div>'
    + '<div class="trait">' + card.trait.label + '</div>'
    + (opts.hotkey ? '<div class="hotkey">' + opts.hotkey + '</div>' : '')
    + '</div>';
}

export function cardBackHtml(opts = {}) {
  const style = '--tilt:' + (opts.tilt || 0) + 'deg;--delay:' + (opts.delay || 0) + 's';
  return '<div class="card back ' + (opts.extra || '') + '" style="' + style + '"><div class="sigil">✦</div></div>';
}

function pipsHtml(momentum) {
  let pips = '';
  for (let i = 0; i < MOMENTUM_CAP; i += 1) pips += '<span class="pip' + (i < momentum ? ' on' : '') + '"></span>';
  return '<div class="pips" title="Momentum: +1 power per pip">MOMENTUM ' + pips + '</div>';
}

function duelistHtml(side, name, title, life, maxLife, momentum, tellHtml) {
  const pct = Math.max(0, Math.min(100, (life / maxLife) * 100));
  return '<section class="duelist">'
    + '<div class="avatar ' + side + '">' + (side === 'vex' ? '🦊' : '🧙') + '</div>'
    + '<div class="who"><div class="name">' + name + '</div><div class="title">' + title + '</div></div>'
    + '<div class="lifewrap"><div class="lifebar"><div class="lifefill ' + side + '" style="width:' + pct + '%"></div></div>'
    + '<div class="lifetext"><span>LIFE</span><span><b>' + Math.max(0, life) + '</b> / ' + maxLife + '</span></div></div>'
    + pipsHtml(momentum)
    + (tellHtml || '')
    + '</section>';
}

function handHtml(cards, opts) {
  const mid = (cards.length - 1) / 2;
  return '<div class="hand ' + (opts.foe ? 'foe' : '') + '">'
    + cards.map((card, i) => {
      const tilt = (i - mid) * (opts.foe ? -3.2 : 3.2);
      if (opts.faceDown) return cardBackHtml({ tilt, delay: i * 0.07, extra: opts.dealt ? 'dealt' : '' });
      const beats = opts.tellSuit && suitBeats(card.suit, opts.tellSuit);
      return cardHtml(card, {
        tilt, delay: i * 0.07, index: i,
        hotkey: opts.playable ? String(i + 1) : '',
        extra: (opts.playable ? 'playable ' : '') + (opts.dealt ? 'dealt ' : '')
          + (beats ? 'advantage ' : '') + (opts.focus === i ? 'focused' : ''),
      });
    }).join('')
    + '</div>';
}

function arenaHtml(state) {
  const c = state.clash;
  const yourSlot = c && c.yourCard
    ? '<div class="slot ' + (c.winner === 'you' ? 'winner' : c.winner === 'vex' ? 'loser' : '') + '">'
      + cardHtml(c.yourCard, { extra: 'slam' }) + '</div>'
    : '<div class="slot">your card<br>lands here</div>';
  const vexSlot = c && c.vexCard
    ? '<div class="slot ' + (c.winner === 'vex' ? 'winner' : c.winner === 'you' ? 'loser' : '') + '">'
      + cardHtml(c.vexCard, { extra: 'flip' }) + '</div>'
    : '<div class="slot">Vex answers<br>face-down…</div>';
  const verdict = c ? c.verdict : 'Round ' + state.round;
  const math = c ? c.detail : 'Suit cycle bonus +4 · momentum +1 per pip';
  return '<section class="arena">' + yourSlot
    + '<div class="versus"><div class="vs">⚔ VS ⚔</div>'
    + '<div class="verdict">' + verdict + '</div><div class="math">' + math + '</div></div>'
    + vexSlot + '</section>';
}

export function tableHtml(state) {
  const tell = state.phase === 'pick' && state.tell
    ? '<div class="tell">' + state.tellLine + '</div>' : '';
  const prompt = state.phase === 'pick'
    ? 'Pick a card — click it, press <b>1–' + state.yourHand.length + '</b>, or use <b>← →</b> + <b>Enter</b>. '
      + 'Counter her tell, or save your giants?'
    : state.phase === 'reveal' ? 'The cards speak…' : '';
  return '<header class="topbar"><span class="brand">✦ EMBERFALL DUELS</span>'
    + '<span>Round ' + state.round + ' · Deck ' + state.deck.length + ' · ' + state.difficulty.label + '</span>'
    + '<span class="keys"><kbd>M</kbd> sound · <kbd>R</kbd> restart</span></header>'
    + duelistHtml('vex', 'VEX', 'the fox of the falling ember', state.vexLife, state.vexMaxLife, state.vexMomentum, tell)
    + handHtml(state.vexHand, { foe: true, faceDown: true, dealt: state.justDealt })
    + arenaHtml(state)
    + handHtml(state.yourHand, {
      playable: state.phase === 'pick', tellSuit: state.tell && state.tell.suit,
      focus: state.focus, dealt: state.justDealt,
    })
    + duelistHtml('you', 'YOU', 'challenger of the ember table', state.yourLife, START_LIFE, state.yourMomentum, '')
    + '<div class="prompt">' + prompt + '</div>'
    + '<div class="log">' + state.log.slice(-4).map((l) => '<span class="' + l.kind + '">' + l.text + '</span>').join('') + '</div>';
}

const FAN = [
  { suit: 'tide', value: 10, name: 'Moon Tsunami', trait: { label: 'Pierce · ignores Guard' } },
  { suit: 'ember', value: 9, name: 'Solar Wyrm', trait: { label: 'Pierce · ignores Guard' } },
  { suit: 'star', value: 10, name: 'First Star', trait: { label: 'Pierce · ignores Guard' } },
  { suit: 'thorn', value: 8, name: 'Grove Titan', trait: { label: 'Surge · +3 power on a streak' } },
  { suit: 'ember', value: 3, name: 'Coal Sprite', trait: { label: 'Drain · heal 3 on a win' } },
];

export function titleHtml(difficultyId, difficulties) {
  const fan = FAN.map((card, i) => cardHtml(card, { tilt: (i - 2) * 7 })).join('');
  const diffs = Object.values(difficulties).map((d) =>
    '<button class="diff' + (d.id === difficultyId ? ' sel' : '') + '" data-diff="' + d.id + '">'
    + d.label + '<small>' + d.blurb + '</small></button>').join('');
  return '<section class="screen">'
    + '<div class="game-title">EMBERFALL<br>DUELS</div>'
    + '<div class="subtitle">Out-read Vex the fox. One card each, every round — first to burn the other\'s life to zero wins.</div>'
    + '<div class="fan">' + fan + '</div>'
    + '<div class="triangle"><span class="chip ember">▲ EMBER</span><span class="arrow">burns →</span>'
    + '<span class="chip thorn">◆ THORN</span><span class="arrow">drinks →</span>'
    + '<span class="chip tide">● TIDE</span><span class="arrow">douses →</span>'
    + '<span class="chip ember">▲ EMBER</span><span class="chip star">★ STAR is wild</span></div>'
    + '<p class="rules">Winning the suit cycle adds <b>+4 power</b>. Vex shows a <b>tell</b> each round — '
    + 'usually honest, sometimes a bluff. Streaks build <b>momentum</b> (+1 power a pip). '
    + 'Small cards <b>Drain</b>, mid cards <b>Guard</b>, 8s <b>Surge</b>, giants <b>Pierce</b>. '
    + 'Play with <b>mouse</b> or keys <b>1–5</b> / <b>← → Enter</b>.</p>'
    + '<div class="diffrow">' + diffs + '</div>'
    + '<button class="bigbtn" id="start-btn">⚔ &nbsp;DUEL VEX&nbsp; ⚔</button>'
    + '<div class="muted">Press Enter to start · M for sound · an original card duel, no downloads, works offline</div>'
    + '</section>';
}

export function endHtml(state) {
  const won = state.phase === 'won';
  const stats = [
    [state.round, 'rounds'], [state.clashesWon, 'clashes won'],
    [state.damageDealt, 'damage dealt'], [Math.max(0, state.yourLife), 'life left'],
  ].map(([num, lab]) => '<div class="stat"><div class="num">' + num + '</div><div class="lab">' + lab + '</div></div>').join('');
  return '<section class="screen">'
    + '<div style="font-size:64px">' + (won ? '🏆' : '🦊') + '</div>'
    + '<div class="end-title ' + (won ? 'win' : 'lose') + '">' + (won ? 'VICTORY!' : 'DEFEAT') + '</div>'
    + '<p class="quote">' + (won
      ? 'Vex bows over the ashes. “You read every tell… even the lies. The ember table is yours, challenger.”'
      : 'Vex gathers the cards with a grin. “The ember falls where it pleases. Shuffle up and try again?”')
    + '</p>'
    + '<div class="stats">' + stats + '</div>'
    + '<p class="rules">' + (won
      ? 'Final life — <b>You ' + Math.max(0, state.yourLife) + '</b> vs <b>Vex ' + Math.max(0, state.vexLife) + '</b> on ' + state.difficulty.label + '.'
      : 'Final life — <b>You ' + Math.max(0, state.yourLife) + '</b> vs <b>Vex ' + Math.max(0, state.vexLife) + '</b> on ' + state.difficulty.label + '. Watch her tells: counter the suit, keep a Guard for her giants.')
    + '</p>'
    + '<div class="endfan">' + FAN.map((card, i) => cardHtml(card, { tilt: (i - 2) * 6 })).join('') + '</div>'
    + '<button class="bigbtn" id="again-btn">' + (won ? '↻ &nbsp;DUEL AGAIN' : '↻ &nbsp;REMATCH') + '</button>'
    + '<div class="muted">Press Enter for a rematch · T for the title screen</div>'
    + '</section>';
}
