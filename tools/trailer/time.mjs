/** Everything is counted in bars of 126 beats a minute, rounded to whole pictures at 30 a second. */
export const BAR = 240 / 126, bars = (n) => Math.round(n * BAR * 30) / 30;
