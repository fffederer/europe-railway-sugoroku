/** 大きい順の単位。万円未満は表示しない。 */
const UNITS: [name: string, yen: number][] = [
  ['兆', 1_000_000_000_000],
  ['億', 100_000_000],
  ['万', 10_000],
];

/** 金額(円)を「99兆9999億9990万円」「1億1250万円」の形で表す。マイナスは「－550万円」。 */
export function formatMoney(yen: number): string {
  const sign = yen < 0 ? '－' : '';
  let rest = Math.abs(yen);
  let text = '';
  for (const [name, unit] of UNITS) {
    const count = Math.floor(rest / unit);
    rest -= count * unit;
    if (count > 0) text += `${count}${name}`;
  }
  return `${sign}${text === '' ? '0万' : text}円`;
}

/** 所持金の表示。マイナスのときは赤文字にする。 */
export function moneyElement(className: string, yen: number): HTMLSpanElement {
  const element = document.createElement('span');
  element.className = className;
  if (yen < 0) element.classList.add('money-negative');
  element.textContent = formatMoney(yen);
  return element;
}
