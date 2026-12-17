import { countryOf } from '../board/countries';
import { INDUSTRY_NAMES, type Board, type StationSquare } from '../board/types';
import {
  distanceToDestination,
  hasCardShop,
  monopolistOf,
  ownerOf,
  shopLineupAt,
  shopPriceOf,
  type GameState,
} from '../engine/engine';
import { actionButton, dialog, element, monopolyBadge, presidentLabel } from './assets';
import { formatMoney } from './money';

/** 見出しの行と、行の並びの表。 */
function table(headings: string[], rows: HTMLTableRowElement[]): HTMLTableElement {
  return element(
    'table',
    'property-table',
    element('thead', '', element('tr', '', ...headings.map((heading) => element('th', '', heading)))),
    element('tbody', '', ...rows),
  );
}

const nameCell = (name: string, description: string): HTMLTableCellElement =>
  element('td', 'property-name', element('strong', '', name), element('span', 'property-description', description));

/** 窓から選べること。goHere は、今回の歩数で止まれる駅のときだけ渡す。 */
export type InspectActions = { openInfo: () => void; goHere: (() => void) | null; close: () => void };

/**
 * 駅を調べる窓。駅の国・目的地までのマス数・物件・カード売り場の今月の品ぞろえを出す。見るだけで、買うことはできない。
 */
export function createInspectDialog(
  board: Board,
  state: GameState,
  station: StationSquare,
  { openInfo, goHere, close }: InspectActions,
): HTMLElement {
  const country = countryOf(station.country);
  const heading = element('h2', '', station.nameKana, element('span', 'station-name-en', station.nameEn));
  const monopolist = monopolistOf(board, state, station.id);
  if (monopolist !== null) heading.append(monopolyBadge(state.presidents[monopolist]!));
  const distance = distanceToDestination(board, state, station.id);
  const facts = element(
    'p',
    'inspect-facts',
    country ? `${country.nameKana} ／ ` : '',
    station.id === state.destination ? 'ここが目的地です' : `目的地まで ${distance} マス`,
  );

  const body = element('div', 'inspect-body', element('h3', 'shop-section-title', '物件'));
  if (station.properties.length === 0) body.append(element('p', '', '物件はありません。'));
  else {
    body.append(
      table(
        ['物件', '種別', '価格', '収益率', '所有者'],
        station.properties.map((property) => {
          const owner = ownerOf(state, property.id);
          return element(
            'tr',
            owner === null ? '' : 'is-owned',
            nameCell(property.name, property.description),
            element('td', 'property-industry', INDUSTRY_NAMES[property.industry]),
            element('td', 'number', formatMoney(property.price)),
            element('td', 'number', `${property.ratePercent}%`),
            element('td', 'property-owner', owner === null ? '持ち主なし' : presidentLabel(state.presidents[owner]!)),
          );
        }),
      ),
    );
  }
  if (hasCardShop(board, station.id)) {
    body.append(
      element('h3', 'shop-section-title', '🎫 カード売り場(今月の品ぞろえ)'),
      table(
        ['カード', '価格'],
        shopLineupAt(board, state, station.id).map((card) =>
          element(
            'tr',
            '',
            nameCell(card.name, card.description),
            element('td', 'number', formatMoney(shopPriceOf(state, card))),
          ),
        ),
      ),
    );
  }

  const actions = element('div', 'inspect-actions', actionButton('閉じる', 'primary', close));
  if (station.info) actions.prepend(actionButton('📖 駅の解説を見る', '', openInfo));
  if (goHere) actions.prepend(actionButton('🎯 ここまで進む', '', goHere));
  const box = dialog(
    `${station.nameKana}を調べる`,
    element('p', 'learning-kicker', '🔍 駅を調べる'),
    heading,
    facts,
    body,
    actions,
  );
  box.classList.add('inspect');
  return box;
}
