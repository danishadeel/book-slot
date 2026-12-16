export type Band = {
  weekdays: number[];
  startMinute: number;
  endMinute: number;
  /** Price per hour by court id. A court that isn't listed keeps its base price. */
  prices: Record<string, number>;
};

/**
 * Price of a game in whole currency units. Each minute costs the first band that covers it (bands come
 * sorted by priority), else the court's base price. Minutes count from the club day's midnight, so
 * 1 am on Friday's grid is minute 1500 of Friday.
 */
export function priceFor({ court, weekday, start, length, bands }: {
  court: { id: string; pricePerHour: number };
  weekday: number;
  start: number;
  length: number;
  bands: Band[];
}) {
  const today = bands.filter((b) => b.weekdays.includes(weekday) && b.prices[court.id] != null);
  let total = 0;
  for (let m = start; m < start + length; m++) {
    const band = today.find((b) => m >= b.startMinute && m < b.endMinute);
    total += band ? band.prices[court.id]! : court.pricePerHour;
  }
  return Math.round(total / 60);
}
