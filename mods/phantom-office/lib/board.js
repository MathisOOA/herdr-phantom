// Pure geometry and rules for the small objectives board on the wall.

export const WHITEBOARD_W = 156;
export const MAX_DOTS = 8;
export const BOARD_CHAT = ["that's the target", "deadline's tight…", "stay low", "who's on it?"];

/** The plate sits right of the heist board. Null when the strip is too narrow for it. */
export function plateRect({ zoneX, W, dots }) {
  const w = Math.max(70, 16 + Math.min(dots, MAX_DOTS) * 14);
  const x = zoneX + WHITEBOARD_W + 8;
  return x + w > W - 8 ? null : { x, y: 14, w, h: 34 };
}

/** Which idle agents go and look at the board: two or more are needed, three at most, never at a party. */
export function gatherPick(idleAddresses, party) {
  return party || idleAddresses.length < 2 ? [] : idleAddresses.slice(0, 3);
}
