import type { Board, RandomEventDefinition } from '../board/types';
import type { EventMoneyChange } from '../engine/events';
import type { GameState } from '../engine/engine';
import { actionButton, dialog, element, presidentLabel } from './assets';
import { formatMoney, moneyElement } from './money';

/** ランダムイベントの印。メッセージと窓の見出しに付ける。 */
export const EVENT_ICON = '🌍';

/** 盤面データの中の、ランダムイベントの定義。 */
export function eventDefinition(board: Board, id: string): RandomEventDefinition | undefined {
  return board.events?.find((event) => event.id === id);
}

/**
 * ランダムイベントが起きたことを知らせる窓。何が起きたか、各社長への影響、学べる内容(地理・気候上の理由)を出す。
 * changes は、イベントで所持金が動いた社長ごとの結果。
 */
export function createRandomEventDialog(
  definition: RandomEventDefinition,
  state: GameState,
  changes: EventMoneyChange[],
  close: () => void,
): HTMLElement {
  return dialog(
    definition.name,
    element('h2', '', `${EVENT_ICON} ${definition.name}`),
    element('p', '', definition.description),
    impact(definition, state, changes),
    element('h3', 'random-event-heading', 'なぜ起きるの?'),
    element('p', 'random-event-lesson', definition.lesson),
    actionButton('閉じる', 'primary', close),
  );
}

/** 各社長への影響。所持金が動いた社長ごとに、増減と、増減後の所持金を出す。 */
function impact(definition: RandomEventDefinition, state: GameState, changes: EventMoneyChange[]): HTMLElement {
  if (definition.effect.kind === 'closeSections') {
    return element('p', 'random-event-impact', '⛔ 地図の赤い破線の区間は、今月の終わりまで、駅から入れません。');
  }
  if (changes.length === 0) {
    return element('p', 'random-event-impact', '対象の物件を持っている社長がいないので、影響を受けた社長はいません。');
  }
  const list = element('ul', 'random-event-changes');
  for (const { president, amount, money } of changes) {
    const verb = amount < 0 ? '払った' : '受け取った';
    list.append(
      element(
        'li',
        '',
        presidentLabel(state.presidents[president]!),
        ` は ${formatMoney(Math.abs(amount))} を${verb}。所持金 `,
        moneyElement('random-event-money', money),
      ),
    );
  }
  return list;
}
