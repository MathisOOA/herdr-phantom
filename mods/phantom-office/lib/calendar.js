// The wall calendar's face for a date: month and weekday in short capitals, the day of the month,
// and the part of the day (MORNING 5–11, DAYTIME 11–17, EVENING 17–21, NIGHT otherwise).
const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
const DAYS = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];

export function calendarFace(date) {
  const h = date.getHours();
  const part = h >= 5 && h < 11 ? "MORNING" : h >= 11 && h < 17 ? "DAYTIME" : h >= 17 && h < 21 ? "EVENING" : "NIGHT";
  return { month: MONTHS[date.getMonth()], day: String(date.getDate()), weekday: DAYS[date.getDay()], part };
}

// What hangs on the wall between `left` (the calling card's right edge) and `right` (the heist
// board's left edge): the dartboard and the calendar side by side, centred, `margin` from each edge.
// The board is drawn big when there's room, else at the usual size, else left out; the calendar,
// left out only when even it alone doesn't fit. Returns { dart: { x, big } | null, cal: x | null }.
export function dartCorner(left, right, { big, small, cal, gap, margin }) {
  const room = right - left - 2 * margin;
  const mid = (left + right) / 2;
  for (const [w, isBig] of [[big, true], [small, false]]) {
    const total = w + gap + cal;
    if (total <= room) {
      const x = Math.round(mid - total / 2);
      return { dart: { x, big: isBig }, cal: x + w + gap };
    }
  }
  if (cal <= room) return { dart: null, cal: Math.round(mid - cal / 2) };
  return { dart: null, cal: null };
}
