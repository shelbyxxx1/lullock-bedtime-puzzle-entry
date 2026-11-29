export function seededRandom(seed = 1) {
  let value = seed >>> 0;
  return () => {
    value += 0x6d2b79f5;
    let mixed = value;
    mixed = Math.imul(mixed ^ (mixed >>> 15), mixed | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

export function makeMotes(seed = 1, count = 18) {
  const random = seededRandom(seed);
  return Array.from({ length: count }, (_, index) => ({
    x: 80 + random() * 1120,
    y: 120 + random() * 430,
    radius: 0.7 + random() * 1.4,
    drift: 0.4 + random() * 1.1,
    phase: random() * Math.PI * 2 + index,
  }));
}
