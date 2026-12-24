const PAIR = { left: 'right', right: 'left', west: 'east', east: 'west', LEFT: 'RIGHT', RIGHT: 'LEFT', West: 'East', East: 'West' };
/** In a mirror the midway is east of the carousel. Only directions change: "all right" stays all right. */
export const SIDES = {
  en: (t) => t.replace(/\b(south-|north-)?(west|east|West|East)\b/g, (_, p, w) => (p || '') + PAIR[w]).replace(/\b(to|on|To|On) (the) (left|right)\b(?! way| side of)/g, (_, a, b, w) => `${a} ${b} ${PAIR[w]}`).replace(/\b(LEFT|RIGHT)-hand\b/g, (_, w) => `${PAIR[w]}-hand`),
  fr: (t) => t.replace(/([àÀ] l’|sud-|nord-)(ouest|est)(?![\wÀ-ÿ-])/g, (_, a, w) => a + (w === 'est' ? 'ouest' : 'est')).replace(/((?:gauche|droite|GAUCHE|DROITE)(?: est| EST)?)?(^|[\s«])(à|À|de) (gauche|droite|GAUCHE|DROITE)(?= d|[.,;:!?]| a |$)/g, (m, x, a, b, w) => (x ? m : `${a}${b} ${{ gauche: 'droite', droite: 'gauche', GAUCHE: 'DROITE', DROITE: 'GAUCHE' }[w]}`)),
  it: (t) => t.replace(/\b(ovest|est|Ovest|Est)\b(?!’)/g, (w) => ({ ovest: 'est', est: 'ovest', Ovest: 'Est', Est: 'Ovest' })[w]).replace(/((?:sinistra|destra|SINISTRA|DESTRA)(?: è| È)?)?(^|[\s«])([aA]) (sinistra|destra|SINISTRA|DESTRA)(?= d|[.,;:!?]| ha |$)/g, (m, x, a, b, w) => (x ? m : `${a}${b} ${{ sinistra: 'destra', destra: 'sinistra', SINISTRA: 'DESTRA', DESTRA: 'SINISTRA' }[w]}`)),
};
