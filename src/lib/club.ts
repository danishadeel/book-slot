// Club identity from the environment. NEXT_PUBLIC_* values are inlined at build time,
// so they are safe to read on both server and client.

export const CLUB_NAME = process.env.NEXT_PUBLIC_CLUB_NAME || "Padel Club";
export const CLUB_TZ = process.env.NEXT_PUBLIC_CLUB_TZ || "Asia/Karachi";
export const CURRENCY = process.env.NEXT_PUBLIC_CURRENCY || "PKR";

const money = new Intl.NumberFormat("en-PK", { style: "currency", currency: CURRENCY, maximumFractionDigits: 0 });

/** 8000 → "Rs 8,000" (whole currency units). */
export const formatMoney = (amount: number) => money.format(amount);

/** Minutes from a day's midnight → "07:00". 1560 → "02:00" (next day). */
export function formatMinute(m: number) {
  const h = Math.floor(m / 60) % 24;
  const min = m % 60;
  return `${String(h).padStart(2, "0")}:${String(min).padStart(2, "0")}`;
}

/** Same as formatMinute but in 12-hour style: 1170 → "7:30 pm". */
export function formatMinute12(m: number) {
  const h24 = Math.floor(m / 60) % 24;
  const min = m % 60;
  const suffix = h24 < 12 ? "am" : "pm";
  const h = h24 % 12 || 12;
  return min ? `${h}:${String(min).padStart(2, "0")} ${suffix}` : `${h} ${suffix}`;
}

export const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
export const WEEKDAYS_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
