// The heist table: one long table where the crew works together. One thief sits at each
// end, side-on, typing; everyone else sits behind it, facing the room. All in sprite px,
// from the left edge of the table's zone (the left end's chair).
export const TABLE = {
  top: 30, // the table top, above the floor: the old desks' height, so the typing pose fits
  reach: 26, // from an end chair's left edge to the table: how far a seated thief reaches
  chairW: 29,
  seat: 14, // the middle of a chair's seat, from its left edge
  step: 40, // between two thieves behind the table
  pad: 28, // from a table end to the nearest thief behind it
  minLen: 110,
  rise: 22, // the row behind stands this much further up the floor, further back in the room
};

// Two ends and three chairs behind, however few are in.
export const MIN_SEATS = 5;

export function tableLength(seats) {
  const behind = Math.max(0, seats - 2);
  return Math.max(TABLE.minLen, behind * TABLE.step + 2 * TABLE.pad);
}

// The table plus a chair's reach at both ends.
export const zoneWidth = (seats) => tableLength(seats) + 2 * TABLE.reach;

// Seat i of n: who sits where. x is where their feet are; chairX is the end chair's left edge.
export function seatAt(i, n) {
  const L = tableLength(n);
  if (i === 0) return { kind: "left", x: TABLE.seat, rise: 0, face: 1, chairX: 0 };
  if (i === 1) {
    const chairX = TABLE.reach + L - (TABLE.chairW - TABLE.reach);
    return { kind: "right", x: chairX + TABLE.chairW - TABLE.seat, rise: 0, face: -1, chairX };
  }
  const behind = Math.max(1, n - 2);
  const k = i - 2;
  return { kind: "behind", x: TABLE.reach + L / 2 + (k - (behind - 1) / 2) * TABLE.step, rise: TABLE.rise, face: 1, chairX: null };
}
