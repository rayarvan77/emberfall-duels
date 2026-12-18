// Screenshot staging behind ?shot=table|title|win|loss (with ?seed=).
// Each scene is a real game state run through the real clash rules, so the
// frame is exactly what playing the game looks like — just dealt on cue.
import { makeCard } from './deck.js';
import { resolveClash } from './rules.js';

function hand(specs) {
  return specs.map(([suit, value]) => makeCard(suit, value));
}

// A mid-duel table: Vex has just been countered — your Tide 8 doused her
// Ember 9 thanks to the suit bonus — and her next tell is already showing.
export function stageTable(state) {
  state.phase = 'pick';
  state.round = 7;
  state.yourLife = 17; state.vexLife = 13;
  state.yourMomentum = 1; state.vexMomentum = 0;
  state.yourHand = hand([['thorn', 9], ['ember', 5], ['star', 8], ['tide', 3], ['ember', 10]]);
  state.vexHand = hand([['tide', 6], ['thorn', 4], ['ember', 7], ['star', 5]]);
  const yourCard = makeCard('tide', 8);
  const vexCard = makeCard('ember', 9);
  const clash = resolveClash(yourCard, vexCard, 0, 0);
  state.clash = { yourCard, vexCard, ...clash };
  state.tell = { suit: 'thorn', bluffing: false };
  state.tellLine = 'Vex twirls a card… her eyes keep drifting to <b>◆ THORN</b>.';
  state.focus = 0;
  state.deck = state.deck.slice(0, 14);
  state.log = [
    { kind: 'bad', text: 'R5 · Vex STAR 7 beat your THORN 6 · −3 life' },
    { kind: 'good', text: 'R6 · Your TIDE 8 doused EMBER 9 · Vex −3 life' },
    { kind: '', text: 'Momentum is yours — a Surge 8 would hit for +3 more' },
  ];
  return state;
}

export function stageEnd(state, won) {
  state.phase = won ? 'won' : 'lost';
  state.round = won ? 11 : 12;
  state.yourLife = won ? 9 : 0;
  state.vexLife = won ? 0 : 6;
  state.clashesWon = won ? 7 : 4;
  state.damageDealt = won ? 31 : 18;
  return state;
}

export const SHOT_NAMES = ['table', 'title', 'win', 'loss'];
