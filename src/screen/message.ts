import { formatMoney } from './money';

/** 文字の色。gain は増えた金額(青)、loss は減った金額やマイナスの所持金(赤)。 */
export type MessageTone = 'gain' | 'loss';

/** メッセージは、文字列と、色を付ける部分の並び。 */
export type MessagePart = string | { text: string; tone: MessageTone };
export type Message = MessagePart[];

/** 増減した金額。増えたときは青、減ったときは赤で、どちらも金額の大きさを出す。 */
export function changePart(amount: number): MessagePart {
  return { text: formatMoney(Math.abs(amount)), tone: amount < 0 ? 'loss' : 'gain' };
}

/** 所持金。マイナスのときは赤文字にする。 */
export function balancePart(money: number): MessagePart {
  const text = formatMoney(money);
  return money < 0 ? { text, tone: 'loss' } : text;
}

/** target の中身を、メッセージに置き換える。 */
export function renderMessage(target: HTMLElement, message: Message): void {
  target.replaceChildren(
    ...message.map((part) => {
      if (typeof part === 'string') return part;
      const span = document.createElement('span');
      span.className = `tone-${part.tone}`;
      span.textContent = part.text;
      return span;
    }),
  );
}
