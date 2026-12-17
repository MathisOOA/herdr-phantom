// The scene's scale (px per art unit): the largest the strip's height allows, stepped down
// by halves until the room's right end, `endAt(p)`, fits the width. Never below MIN_SCALE.
export const MIN_SCALE = 2;

export function fitScale(W, H, endAt) {
  let p = H < 210 ? 3 : H < 330 ? 4 : 6;
  while (p > MIN_SCALE && endAt(p) > W - 12) p -= 0.5;
  return p;
}
