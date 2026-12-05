// Formatting shared by the /compare components: places, points and the chip that colours a place.

export function ordinal(k: number): string {
  const suffix = k % 10 === 1 && k !== 11 ? "st" : k % 10 === 2 && k !== 12 ? "nd" : k % 10 === 3 && k !== 13 ? "rd" : "th";
  return `${k}${suffix}`;
}

/** Points are whole or halves: 18.5 stays as it is, 25 has no decimals. */
export function points(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

/** The chip class for a place: the top three, the upper half, or the lower half of `of` players. */
export function placeClass(place: number, of: number): "top" | "mid" | "low" {
  return place <= 3 ? "top" : place <= of / 2 + 1 ? "mid" : "low";
}

/** "A", "A and B", "A, B and C": the names, as the page lists them. */
export function listed(names: string[]): string {
  return names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : names.join("");
}

const NUMBER = new Intl.NumberFormat("en", { maximumFractionDigits: 2 });

/** A measured value with at most two decimals, as the measurements page shows it. */
export function formatNumber(value: number): string {
  return NUMBER.format(value);
}

/** The rendering profile a measurement belongs to, from its row id: `gpu.` or `cpu.` (software rendering). */
export function profileOf(rowId: string): string {
  return rowId.startsWith("gpu.") ? "GPU" : rowId.startsWith("cpu.") ? "Software rendering" : "";
}
