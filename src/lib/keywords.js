/**
 * Random Keyword Generator for automated domain hunting.
 *
 * Instead of cycling through a fixed niche list, this pulls from a large
 * pool of common English words that make valuable single-word domains.
 * Every run gets a fresh random pick — no limits, no repeats within a session.
 *
 * Criteria for good domain-hunting words:
 *  - Short (3–12 chars) — premium domain territory
 *  - Real English words people would type into a browser
 *  - Mix of nouns, verbs, adjectives across every category
 *  - No obscure/academic words — these need commercial value
 */

const WORDS = [
  // Business & services
  'lawyer', 'plumber', 'dentist', 'doctor', 'broker', 'tailor', 'barber',
  'baker', 'driver', 'trainer', 'tutor', 'chef', 'pilot', 'agent', 'clerk',
  'nurse', 'coach', 'guide', 'guard', 'mover', 'dealer', 'vendor', 'founder',

  // Trades & industry
  'roofing', 'paving', 'welding', 'painting', 'fencing', 'towing', 'mining',
  'fishing', 'farming', 'logging', 'drilling', 'shipping', 'trucking', 'forging',

  // Tech & digital
  'pixel', 'cloud', 'stack', 'cache', 'router', 'socket', 'kernel', 'cipher',
  'binary', 'vector', 'matrix', 'signal', 'sensor', 'render', 'deploy', 'stream',

  // Commerce & money
  'market', 'trade', 'profit', 'credit', 'equity', 'asset', 'margin', 'yield',
  'invoice', 'budget', 'wallet', 'vault', 'ledger', 'stock', 'bond', 'loan',

  // Food & drink
  'coffee', 'burger', 'pizza', 'sushi', 'taco', 'steak', 'pasta', 'brunch',
  'juice', 'whiskey', 'vodka', 'cider', 'honey', 'spice', 'grill', 'feast',

  // Home & living
  'garden', 'kitchen', 'closet', 'garage', 'patio', 'cabin', 'lodge', 'manor',
  'cellar', 'attic', 'fence', 'gutter', 'drywall', 'tile', 'carpet', 'blinds',

  // Health & body
  'muscle', 'spine', 'joint', 'nerve', 'pulse', 'breath', 'vision', 'dental',
  'rehab', 'clinic', 'remedy', 'dosage', 'therapy', 'immune', 'vitamin', 'fiber',

  // Nature & outdoors
  'river', 'mountain', 'forest', 'desert', 'island', 'canyon', 'glacier', 'volcano',
  'sunset', 'thunder', 'breeze', 'coral', 'timber', 'boulder', 'meadow', 'marsh',

  // Animals
  'falcon', 'panther', 'cobra', 'wolf', 'eagle', 'shark', 'tiger', 'lion',
  'raven', 'mustang', 'viper', 'jaguar', 'stallion', 'hawk', 'fox', 'bear',

  // Action & energy
  'launch', 'sprint', 'strike', 'charge', 'boost', 'surge', 'spark', 'ignite',
  'thrust', 'forge', 'clash', 'grind', 'hustle', 'rally', 'quest', 'blitz',

  // Descriptors & abstract
  'prime', 'bold', 'swift', 'sharp', 'solid', 'vivid', 'fierce', 'sleek',
  'noble', 'golden', 'silver', 'crystal', 'royal', 'supreme', 'phantom', 'stealth',

  // Lifestyle & culture
  'travel', 'cruise', 'resort', 'lounge', 'studio', 'gallery', 'theater', 'arcade',
  'casino', 'salon', 'tattoo', 'vinyl', 'retro', 'urban', 'nomad', 'rebel',

  // Real estate & property
  'condo', 'loft', 'ranch', 'estate', 'tower', 'plaza', 'terrace', 'penthouse',
  'duplex', 'harbor', 'haven', 'summit', 'ridge', 'landing', 'crossing', 'commons',

  // Objects & things
  'blade', 'hammer', 'anvil', 'anchor', 'compass', 'lantern', 'beacon', 'prism',
  'mirror', 'shield', 'arrow', 'throne', 'crown', 'torch', 'saddle', 'helmet',

  // Abstract / brand-worthy
  'zenith', 'apex', 'nexus', 'vertex', 'orbit', 'pulse', 'aura', 'flux',
  'echo', 'cipher', 'enigma', 'origin', 'atlas', 'titan', 'omega', 'nova',

  // Emotions & states
  'bliss', 'fury', 'grace', 'grit', 'pride', 'glory', 'valor', 'wonder',
  'thrive', 'delight', 'triumph', 'serene', 'zen', 'calm', 'fierce', 'frenzy',

  // Misc high-value short words
  'couple', 'single', 'double', 'triple', 'mega', 'ultra', 'hyper', 'turbo',
  'rapid', 'instant', 'direct', 'express', 'global', 'local', 'central', 'metro',
  'genius', 'maverick', 'legend', 'pioneer', 'outlaw', 'bandit', 'bounty', 'hunter',
];

// Track used words within this server lifecycle to avoid repeats
const usedWords = new Set();

/**
 * Get a random keyword. Avoids repeats within the server lifecycle.
 * Resets the pool when all words have been used.
 */
export function getRandomKeyword() {
  if (usedWords.size >= WORDS.length) {
    usedWords.clear(); // reset pool
  }

  let word;
  do {
    word = WORDS[Math.floor(Math.random() * WORDS.length)];
  } while (usedWords.has(word));

  usedWords.add(word);
  return word;
}

/**
 * Get multiple random keywords at once (no duplicates within the batch).
 */
export function getRandomKeywords(count = 1) {
  const results = [];
  for (let i = 0; i < Math.min(count, WORDS.length); i++) {
    results.push(getRandomKeyword());
  }
  return results;
}

/**
 * Total available words in the pool.
 */
export function getPoolSize() {
  return WORDS.length;
}
