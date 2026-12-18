// Clash maths: how two revealed cards settle a round of Emberfall Duels.
import { suitBeats, suitName } from './deck.js';

export const START_LIFE = 24;
export const HAND_SIZE = 5;
export const SUIT_BONUS = 4;      // winning the suit cycle is worth +4 power
export const MOMENTUM_CAP = 3;    // streak pips, each +1 power next clash

// Effective power of one card in a clash: printed value, plus the suit-cycle
// bonus, plus momentum, plus Surge when its owner is already on a streak.
export function effectivePower(card, foeCard, momentum) {
  let power = card.value + momentum;
  const parts = [String(card.value)];
  if (suitBeats(card.suit, foeCard.suit)) { power += SUIT_BONUS; parts.push('+' + SUIT_BONUS + ' suit'); }
  if (momentum > 0) parts.push('+' + momentum + ' momentum');
  if (card.trait.id === 'surge' && momentum > 0) { power += 3; parts.push('+3 surge'); }
  return { power, parts };
}

// Settle one clash. Returns who won ('you' | 'vex' | 'clash'), the damage each
// side takes, healing from Drain, and a plain-words verdict for the table.
export function resolveClash(yourCard, vexCard, yourMomentum, vexMomentum) {
  const yours = effectivePower(yourCard, vexCard, yourMomentum);
  const hers = effectivePower(vexCard, yourCard, vexMomentum);
  const result = {
    yourPower: yours.power, vexPower: hers.power,
    yourParts: yours.parts, vexParts: hers.parts,
    damageToYou: 0, damageToVex: 0, healYou: 0, healVex: 0,
    winner: 'clash', verdict: '', detail: '',
  };
  if (yours.power === hers.power) {
    result.damageToYou = 2; result.damageToVex = 2;
    result.verdict = 'Dead even — both duelists reel!';
    result.detail = yours.power + ' vs ' + hers.power + ' · clash burns both for 2';
    return result;
  }
  const youWin = yours.power > hers.power;
  result.winner = youWin ? 'you' : 'vex';
  const winCard = youWin ? yourCard : vexCard;
  const loseCard = youWin ? vexCard : yourCard;
  let damage = Math.abs(yours.power - hers.power);
  let guardNote = '';
  if (loseCard.trait.id === 'guard' && winCard.trait.id !== 'pierce') {
    damage = Math.max(1, damage - 3); guardNote = ' · Guard soaks 3';
  }
  if (winCard.trait.id === 'pierce' && loseCard.trait.id === 'guard') guardNote = ' · Pierce cracks Guard';
  if (youWin) {
    result.damageToVex = damage;
    if (winCard.trait.id === 'drain') result.healYou = 3;
  } else {
    result.damageToYou = damage;
    if (winCard.trait.id === 'drain') result.healVex = 3;
  }
  const suitNote = suitBeats(winCard.suit, loseCard.suit)
    ? suitName(winCard.suit) + ' beats ' + suitName(loseCard.suit) + '!'
    : 'Raw power tells.';
  result.verdict = (youWin ? 'You win the clash — ' : 'Vex wins the clash — ') + suitNote;
  result.detail = 'You ' + yours.parts.join(' ') + ' = ' + yours.power
    + '  vs  Vex ' + hers.parts.join(' ') + ' = ' + hers.power
    + ' · ' + damage + ' damage' + guardNote;
  return result;
}

// Momentum after a clash: the winner's streak grows (capped), the loser's
// breaks, and a dead-even clash breaks both.
export function nextMomentum(current, winner, side) {
  if (winner === 'clash') return 0;
  if (winner === side) return Math.min(MOMENTUM_CAP, current + 1);
  return 0;
}

export function isDuelOver(yourLife, vexLife) {
  return yourLife <= 0 || vexLife <= 0;
}
