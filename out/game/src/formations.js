// Named wave formations: the choreography vocabulary of the run. Every escalation tier and
// every boss wave is staged under a name, so the promise a wave makes is readable in one glance
// instead of arriving as an anonymous number. The director in waves.js reads the same table so
// the subtitle, the banner and the spawn plan stay in step.

export const FORMATION_NAMES = Object.freeze({
  gather: 'OPENING GATHER',
  pair: 'SEEKER PAIR',
  swarm: 'AMBER SWARM',
  minefield: 'MINE TIDE',
  storm: 'DART STORM',
  gauntlet: 'POLARITY GAUNTLET',
  overcharge: 'OVERCHARGE',
  negation: 'NEGATION',
});

export const BOSS_EVERY = 5;

export function isBossWave(wave) {
  return wave > 0 && wave % BOSS_EVERY === 0;
}

export function bossName(wave) {
  const index = Math.floor(wave / BOSS_EVERY) - 1;
  return index % 2 === 0 ? 'OVERCHARGE' : 'NEGATION';
}

export function formationFor(wave) {
  if (wave <= 0) return { key: 'gather', name: 'OPENING GATHER', kind: 'gather', wave: 1 };
  if (wave % BOSS_EVERY === 0) {
    const name = bossName(wave);
    return { key: name.toLowerCase(), name, kind: 'boss', wave };
  }
  if (wave === 1) return { key: 'gather', name: 'OPENING GATHER', kind: 'gather', wave };
  if (wave === 2) return { key: 'pair', name: 'SEEKER PAIR', kind: 'pair', wave };
  if (wave < 4) return { key: 'swarm', name: 'AMBER SWARM', kind: 'swarm', wave };
  if (wave < 7) return { key: 'minefield', name: 'MINE TIDE', kind: 'minefield', wave };
  if (wave < 10) return { key: 'storm', name: 'DART STORM', kind: 'storm', wave };
  if (wave < 15) return { key: 'gauntlet', name: 'POLARITY GAUNTLET', kind: 'gauntlet', wave };
  return { key: 'gauntlet', name: 'POLARITY GAUNTLET', kind: 'gauntlet', wave };
}
