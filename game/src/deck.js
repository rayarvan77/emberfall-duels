// The Emberfall deck: four suits in a beating cycle, named cards, and traits.
// Ember burns Thorn, Thorn drinks Tide, Tide douses Ember. Star is wild: it
// beats nothing and loses to nothing, but its cards carry the strongest traits.

export const SUITS = {
  ember: { id: 'ember', name: 'EMBER', glyph: '♠', mark: '▲', beats: 'thorn', color: '#e8491d' },
  thorn: { id: 'thorn', name: 'THORN', glyph: '♣', mark: '◆', beats: 'tide', color: '#1e9e57' },
  tide: { id: 'tide', name: 'TIDE', glyph: '♥', mark: '●', beats: 'ember', color: '#1477c9' },
  star: { id: 'star', name: 'STAR', glyph: '★', mark: '★', beats: null, color: '#8b3fd9' },
};
// Suit glyphs are shapes first, colour second, so a card reads at thumbnail size.
SUITS.ember.glyph = '▲'; SUITS.thorn.glyph = '◆'; SUITS.tide.glyph = '●';

const NAMES = {
  ember: ['Cinder Imp', 'Ash Fox', 'Coal Sprite', 'Spark Hound', 'Ember Knight', 'Magma Ram', 'Pyre Dancer', 'Cinder Lance', 'Solar Wyrm'],
  thorn: ['Bramble Pup', 'Moss Turtle', 'Vine Sprite', 'Thorn Archer', 'Briar Knight', 'Oak Warden', 'Rose Duelist', 'Grove Titan', 'Elder Treant'],
  tide: ['Puddle Eel', 'Mist Crab', 'Reef Sprite', 'Wave Runner', 'Tide Knight', 'Kelp Serpent', 'Storm Caller', 'Abyss Leviathan', 'Moon Tsunami'],
  star: ['Dust Mote', 'Comet Cat', 'Nebula Sprite', 'Orbit Juggler', 'Star Knight', 'Nova Fox', 'Eclipse Oracle', 'Void Dragon', 'First Star'],
};

// Traits by printed value, so a player learns to read a hand at a glance.
export function traitFor(value) {
  if (value <= 3) return { id: 'drain', label: 'Drain · heal 3 on a win' };
  if (value === 5 || value === 6) return { id: 'guard', label: 'Guard · take 3 less if beaten' };
  if (value === 8) return { id: 'surge', label: 'Surge · +3 power on a streak' };
  if (value >= 9) return { id: 'pierce', label: 'Pierce · ignores Guard' };
  return { id: 'plain', label: 'Steady · no trick, pure power' };
}

export function makeCard(suit, value) {
  return {
    suit, value,
    name: NAMES[suit][value - 2],
    trait: traitFor(value),
    id: suit + '-' + value + '-' + Math.random().toString(36).slice(2, 7),
  };
}

// 36 cards: every suit, values 2..10. Both duelists draw from this one deck,
// so counting what has been played is a real skill.
export function buildDeck(rng) {
  const deck = [];
  for (const suit of Object.keys(SUITS)) {
    for (let value = 2; value <= 10; value += 1) deck.push(makeCard(suit, value));
  }
  return shuffle(deck, rng);
}

export function shuffle(cards, rng) {
  const out = cards.slice();
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// Small deterministic RNG so ?seed= replays the same duel (and screenshots).
export function seededRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function suitBeats(a, b) {
  return SUITS[a].beats === b;
}

export function suitName(suit) {
  return SUITS[suit].name;
}
