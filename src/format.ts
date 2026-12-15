/**
 * Whole pesos with thousands separators: `peso(1234.5)` → "₱1,235", `peso(-30)` → "-₱30".
 * Written by hand rather than with toLocaleString so it is the same on Hermes, the web
 * and Node, whatever Intl data the runtime ships.
 */
export function peso(n: number): string {
  const r = Math.round(n);
  const s = Math.abs(r)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${r < 0 ? '-' : ''}₱${s}`;
}
