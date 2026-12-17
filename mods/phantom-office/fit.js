// The scene's scale (px per art unit): the largest the strip's height allows, stepped down
// by halves until the room's right end, `endAt(p)`, fits the width. Never below MIN_SCALE.
export const MIN_SCALE = 2;

export function fitScale(W, H, endAt) {
  let p = H < 210 ? 3 : H < 330 ? 4 : 6;
  while (p > MIN_SCALE && endAt(p) > W - 12) p -= 0.5;
  return p;
}

// on_size_change gives window px; the scene is laid out in the px a script writes, which
// Herdr's zoom (settings().zoom, e.g. 1.1) enlarges. Without this the right end hangs off.
export function logicalSize(size, zoom) {
  const z = typeof zoom === "number" && zoom > 0 ? zoom : 1;
  return { width: size.width / z, height: size.height / z };
}
