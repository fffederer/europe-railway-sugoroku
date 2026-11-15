const YEN_PER_MAN = 10_000;
const YEN_PER_OKU = 100_000_000;

/** 金額(円)を「1億1250万円」の形で表す。 */
export function formatMoney(yen: number): string {
  const sign = yen < 0 ? '-' : '';
  const amount = Math.abs(yen);
  const oku = Math.floor(amount / YEN_PER_OKU);
  const man = Math.floor((amount % YEN_PER_OKU) / YEN_PER_MAN);
  if (oku > 0) return `${sign}${oku}億${man > 0 ? `${man}万` : ''}円`;
  return `${sign}${man}万円`;
}
