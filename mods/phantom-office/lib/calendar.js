// The wall calendar's face for a date: month and weekday in short capitals, the day of the month,
// and the part of the day (MORNING 5–11, DAYTIME 11–17, EVENING 17–21, NIGHT otherwise).
const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
const DAYS = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];

export function calendarFace(date) {
  const h = date.getHours();
  const part = h >= 5 && h < 11 ? "MORNING" : h >= 11 && h < 17 ? "DAYTIME" : h >= 17 && h < 21 ? "EVENING" : "NIGHT";
  return { month: MONTHS[date.getMonth()], day: String(date.getDate()), weekday: DAYS[date.getDay()], part };
}
