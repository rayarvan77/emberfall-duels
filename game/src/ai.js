// Vex, the rival duelist: a readable opponent. Every round she shows a "tell"
// — the suit she is leaning toward. Usually it is honest; sometimes it is a
// bluff, and the difficulty sets how often, and how sharply she picks.
import { suitBeats } from './deck.js';
import { effectivePower } from './rules.js';

export const DIFFICULTIES = {
  casual: { id: 'casual', label: 'Casual', blurb: 'honest tells, gentle picks', bluff: 0.08, sharpness: 0.35, vexLife: 18 },
  sharp: { id: 'sharp', label: 'Sharp', blurb: 'the intended duel', bluff: 0.22, sharpness: 0.65, vexLife: 19 },
  ruthless: { id: 'ruthless', label: 'Ruthless', blurb: 'bluffs often, punishes greed', bluff: 0.38, sharpness: 1, vexLife: 25 },
};

// Her tell: the suit of the card she most wants to play, unless she bluffs.
export function vexTell(hand, difficulty, rng) {
  const counts = {};
  for (const card of hand) counts[card.suit] = (counts[card.suit] || 0) + card.value;
  const suits = Object.keys(counts).sort((a, b) => counts[b] - counts[a]);
  const honest = suits[0];
  if (rng() < difficulty.bluff && suits.length > 1) {
    const others = suits.slice(1);
    return { suit: others[Math.floor(rng() * others.length)], bluffing: true };
  }
  return { suit: honest, bluffing: false };
}

const TELL_LINES = [
  (s) => 'Vex twirls a card… her eyes keep drifting to <b>' + s + '</b>.',
  (s) => '“' + s + ' suits me tonight,” Vex purrs. Bluff or truth?',
  (s) => 'Vex taps the table in a <b>' + s + '</b> rhythm. A tell?',
  (s) => 'Her sleeve glows faintly <b>' + s + '</b>-coloured…',
];
export function tellLine(suitLabel, rng) {
  return TELL_LINES[Math.floor(rng() * TELL_LINES.length)](suitLabel);
}

// Score one of Vex's cards against what she expects from you: the suit that
// beats her tell, at a middling value, plus whatever you played last round.
function vexCardScore(card, expected, vexMomentum, yourMomentum, vexLife) {
  const mine = effectivePower(card, expected, vexMomentum).power;
  const yours = effectivePower(expected, card, yourMomentum).power;
  let score = (mine - yours) * 2;
  if (mine > yours) score += 4;                       // winning matters
  if (card.trait.id === 'drain' && vexLife < 14) score += 3;  // heal when hurt
  if (card.trait.id === 'guard' && mine < yours) score += 2; // soften a loss
  score -= card.value * 0.35;                          // don't waste big cards
  if (card.value >= 9 && mine - yours > 6) score -= 5; // overkill is waste
  return score;
}

export function chooseVexCard(state, difficulty, rng) {
  const { vexHand, tell, vexMomentum, yourMomentum, vexLife, lastYourSuit } = state;
  // She expects you to counter her tell with the suit that beats it.
  const counterSuit = ['ember', 'thorn', 'tide'].find((s) => suitBeats(s, tell.suit)) || 'star';
  const expected = { suit: lastYourSuit && rng() < 0.4 ? lastYourSuit : counterSuit, value: 6, trait: { id: 'plain' } };
  const scored = vexHand.map((card, index) => ({
    index, card, score: vexCardScore(card, expected, vexMomentum, yourMomentum, vexLife) + rng() * 6 * (1 - difficulty.sharpness),
  })).sort((a, b) => b.score - a.score);
  // Casual Vex sometimes just plays the card her tell promised.
  if (rng() > difficulty.sharpness) {
    const promised = vexHand.findIndex((c) => c.suit === tell.suit);
    if (promised >= 0 && rng() < 0.6) return promised;
    return Math.floor(rng() * vexHand.length);
  }
  return scored[0].index;
}

export const VEX_QUIPS = {
  vexWin: ['“The table loves me.”', '“Read you like a cheap novel.”', '“Again? Bold.”'],
  youWin: ['“Hmph. Lucky.”', '“You countered my tell…”', '“Fine. That one stung.”'],
  clash: ['“We bleed together, then.”', '“Even. How dull.”'],
};
export function vexQuip(kind, rng) {
  const lines = VEX_QUIPS[kind];
  return lines[Math.floor(rng() * lines.length)];
}
