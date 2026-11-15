/** 大きい順の単位。万円未満は表示しない。 */
const UNITS: [name: string, yen: number][] = [
  ['兆', 1_000_000_000_000],
  ['億', 100_000_000],
  ['万', 10_000],
];

/** 金額(円)を「99兆9999億9990万円」「1億1250万円」の形で表す。 */
export function formatMoney(yen: number): string {
  const sign = yen < 0 ? '-' : '';
  let rest = Math.abs(yen);
  let text = '';
  for (const [name, unit] of UNITS) {
    const count = Math.floor(rest / unit);
    rest -= count * unit;
    if (count > 0) text += `${count}${name}`;
  }
  return `${sign}${text === '' ? '0万' : text}円`;
}
