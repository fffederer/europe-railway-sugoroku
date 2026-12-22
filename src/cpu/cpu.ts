import {
  MAN,
  type Board,
  type CardDefinition,
  type CardId,
  type CardTarget,
  type Property,
  type PropertyId,
  type Square,
  type SquareId,
} from '../board/types';
import { cardDefinition, cardUseProblem, HAND_LIMIT } from '../engine/cards';
import {
  buyingPriceOf,
  currentPresident,
  discountOf,
  distanceToDestination,
  ownerOf,
  propertiesOf,
  salePriceOf,
  shopLineup,
  shopLineupAt,
  shopPriceOf,
  totalAssets,
  yearMultiplier,
  type Command,
  type CpuLevel,
  type GameState,
  type MovingTurn,
} from '../engine/engine';
import { planRoutes, type Route, type Stop } from '../engine/route';

/**
 * CPU: エンジンの状態を読み、エンジンに渡すコマンドを決める。
 * 出すのは人間と同じコマンドだけで、状態は書き換えない。乱数は使わず、同じ状態からは同じコマンドを返す。
 * 強さの3段階は同じ仕組みで、数値の表(CPU_SETTINGS)だけが違う。
 */

/** CPU の判断を決める数値。遊びながら調整する。 */
export type CpuSettings = {
  /**
   * 手元に残す金額(円)。年数の補正値を掛けて使う。
   * 所持金からこれを引いた残りで買える物件だけを買う。
   */
  reserve: number;
  /**
   * 寄り道の幅(マス数)。止まれるマスのうち、目的地にいちばん近いものより、
   * このマス数まで遠いマスを、止まる候補にする。
   */
  detour: number;
  // クイズの正答率は、CPU の番の出題をエンジンが代わりに判定するので、エンジンの CPU_QUIZ_ACCURACY にある。
  /**
   * きっぷを使う距離(マス数)。目的地までがこのマス数以上のときに、サイコロを振る代わりに、
   * きっぷ・定期券・遠距離移動のカードを使う。
   */
  ticketDistance: number;
  /**
   * 妨害する距離(マス数)。目的地までがこのマス数以内で、自分より目的地に近い社長を、妨害のカードの相手にする。
   */
  attackDistance: number;
  /**
   * 売り場でそろえる手札の枚数。手札がこの枚数になるまで、カード売り場でカードを買う。
   * 手札の上限より多くしても、上限までしか買わない。
   */
  shopHandSize: number;
  /** 止まるマスを選ぶときに、カード売り場の今月の品ぞろえを見るか。 */
  readsShops: boolean;
  /** 止まった駅で物件を買うときに、手札の割引のカードを使うか。 */
  usesDiscountCards: boolean;
};

/**
 * 強さごとの数値の表。
 * 物件は総資産に定価で数えるので、手元に多く残すほど買う物件が減って弱くなる。
 * 寄り道の幅が広いほど、マイナスマスを避けて、物件を買える駅やプラスマスに止まれる。
 * きっぷを使う距離が短いほど、手札をためずに使って速く進み、妨害する距離が長いほど、早めに相手を止める。
 * 売り場でそろえる手札が多いほど、使えるカードが手元にある。
 */
export const CPU_SETTINGS: Record<CpuLevel, CpuSettings> = {
  weak: {
    reserve: 10_000 * MAN,
    detour: 0,
    ticketDistance: 15,
    attackDistance: 2,
    shopHandSize: 2,
    readsShops: false,
    usesDiscountCards: false,
  },
  normal: {
    reserve: 5000 * MAN,
    detour: 2,
    ticketDistance: 10,
    attackDistance: 4,
    shopHandSize: 4,
    readsShops: true,
    usesDiscountCards: true,
  },
  strong: {
    reserve: 500 * MAN,
    detour: 4,
    ticketDistance: 7,
    attackDistance: 6,
    shopHandSize: 6,
    readsShops: true,
    usesDiscountCards: true,
  },
};

/**
 * いまの番の社長が次に出すコマンドを決める。settings を省くと、その社長の強さの表を使う。
 * ゲームが終わっているときは、出せるコマンドがないので例外を投げる。
 */
export function chooseCommand(
  board: Board,
  state: GameState,
  settings: CpuSettings = CPU_SETTINGS[currentPresident(state).cpu ?? 'normal'],
): Command {
  const { turn } = state;
  switch (turn.phase) {
    case 'awaitingRoll':
      return cardToUse(board, state, settings) ?? { type: 'rollDice' };
    case 'moving':
      return nextMove(board, state, turn, settings);
    case 'buying': {
      const discount = discountCardToUse(board, state, settings);
      if (discount !== null) return { type: 'useCard', index: discount };
      const properties = propertiesToBuy(board, state, settings);
      return properties.length > 0 ? { type: 'buyProperties', properties } : { type: 'finishBuying' };
    }
    case 'selling':
      return { type: 'sellProperties', properties: propertiesToSell(board, state) };
    case 'discarding':
      return { type: 'discardCard', index: cardToDiscard(board, state) };
    case 'shopping': {
      const card = cardToBuy(board, state, settings);
      return card === null ? { type: 'finishShopping' } : { type: 'buyCard', card };
    }
    case 'quiz':
      // CPU の番では、エンジンが出題せずに正否を決めるので、答える段階にはならない。
      throw new Error('CPU の番では、クイズに答える段階になりません');
    case 'gameOver':
      throw new Error('ゲームが終わっているので、CPU の出すコマンドはありません');
  }
}

/** サイコロ1個の目の最大。 */
const DIE_FACES = 6;

/**
 * カードの使い方。rank の小さいものを先に使い、同じなら fit の大きいものを使う。
 * target は、対象を選ぶカードで選ぶ社長(行動順での番号)。
 */
type CardPlan = { rank: number; fit?: number; target?: number };

/**
 * サイコロを振る代わりに使うカード。使うカードがなければ null。
 * 使う順は、目的地にちょうど届くマスきっぷ、債務免除、妖精おまかせ、休みにするカード、ふっとばし、徐行、
 * チャーター機、きっぷ・定期券、夜行列車、一斉夜行(物件を割引で買うカードは、止まった駅で使う)。きっぷ・定期券どうしは、進む数の見込みが
 * 目的地までの距離にいちばん近いものを使い、ほかの同じ順のカードは、手札の先のものを使う。
 */
function cardToUse(board: Board, state: GameState, settings: CpuSettings): Command | null {
  const { hand } = currentPresident(state);
  if (hand.length === 0) return null;
  const situation = situationOf(board, state, settings);
  let best: { plan: CardPlan; index: number } | undefined;
  for (const [index, held] of hand.entries()) {
    const definition = cardDefinition(board, held.card);
    const plan = definition && planCard(definition, situation);
    if (!definition || !plan) continue;
    // エンジンが受け付けない使い方(借金がないのに債務免除、など)は、ここで外す。
    if (cardUseProblem(board, state, definition, plan.target ?? null) !== null) continue;
    const better =
      !best ||
      plan.rank < best.plan.rank ||
      (plan.rank === best.plan.rank && (plan.fit ?? 0) > (best.plan.fit ?? 0));
    if (better) best = { plan, index };
  }
  if (!best) return null;
  const { target } = best.plan;
  return target === undefined
    ? { type: 'useCard', index: best.index }
    : { type: 'useCard', index: best.index, target };
}

/** カードを使うかどうかを決める材料。番の初めに、手札があるときだけ調べる。 */
type Situation = {
  /** 番の社長から目的地までのマス数。 */
  distance: number;
  /** 目的地まで遠いか(きっぷを使う距離以上か)。 */
  far: boolean;
  /** サイコロ1個で進む数の見込み。徐行の間は小さい。 */
  perDie: number;
  /** steps マスちょうどで、目的地に止まれるか。 */
  reaches(steps: number): boolean;
  /** いまいる駅を除く駅から目的地までの、マス数の平均。夜行列車で着く駅の見込み。 */
  stationAverage(): number;
  /** ほかの社長のだれよりも、目的地から遠いか。 */
  farthest: boolean;
  /**
   * 妨害の相手: 休みでなく、自分より目的地に近く、目的地まで妨害する距離以内の社長(行動順での番号)。
   * 目的地に近い順に並ぶ。
   */
  threats: number[];
  /** threats のうち、徐行でない社長。 */
  unslowedThreats: number[];
  /** ほかの社長のうち、総資産のいちばん多い社長。 */
  richest: number | undefined;
};

function situationOf(board: Board, state: GameState, settings: CpuSettings): Situation {
  const self = state.currentIndex;
  const president = currentPresident(state);
  const distanceFrom = (square: SquareId): number => distanceToDestination(board, state, square);
  const distance = distanceFrom(president.position);
  const rivals = state.presidents
    .map((p, index) => ({ index, president: p, distance: distanceFrom(p.position) }))
    .filter((rival) => rival.index !== self);
  const threats = rivals
    .filter(
      (rival) =>
        rival.president.restMonths === 0 &&
        rival.distance < distance &&
        rival.distance <= settings.attackDistance,
    )
    .sort((a, b) => a.distance - b.distance);
  const byAssets = [...rivals].sort(
    (a, b) => totalAssets(board, state, b.index) - totalAssets(board, state, a.index),
  );
  return {
    distance,
    // 目的地へ行けない盤面(距離が Infinity)では、遠いものとして扱わない。
    far: Number.isFinite(distance) && distance >= settings.ticketDistance,
    perDie: ((president.slow?.maxFace ?? DIE_FACES) + 1) / 2,
    reaches(steps) {
      if (steps < distance) return false;
      const moving: GameState = {
        ...state,
        turn: { phase: 'moving', roll: steps, faces: [], path: [president.position], card: null },
      };
      return planRoutes(board, moving).stops.some((stop) => stop.square === state.destination);
    },
    stationAverage() {
      const stations = board.squares.filter(
        (s) => s.kind === 'station' && s.id !== president.position,
      );
      return stations.reduce((sum, s) => sum + distanceFrom(s.id), 0) / stations.length;
    },
    farthest: rivals.every((rival) => rival.distance < distance),
    threats: threats.map((rival) => rival.index),
    unslowedThreats: threats
      .filter((rival) => rival.president.slow === null)
      .map((rival) => rival.index),
    richest: byAssets[0]?.index,
  };
}

/** いまの状況で、このカードを使うなら、その使い方。使わないなら null。 */
function planCard(definition: CardDefinition, situation: Situation): CardPlan | null {
  const { effect } = definition;
  const [threat] = situation.threats;
  switch (effect.kind) {
    case 'steps':
      return situation.reaches(effect.steps) ? { rank: 0 } : null;
    case 'clearDebt':
      return { rank: 1 };
    case 'passKobold':
      return situation.richest === undefined ? null : { rank: 2, target: situation.richest };
    case 'rest':
      if (threat === undefined) return null;
      return effect.target === 'one' ? { rank: 3, target: threat } : { rank: 3 };
    case 'warp':
      return planWarp(effect.target, situation);
    case 'slow': {
      const [target] = situation.unslowedThreats;
      return target === undefined ? null : { rank: 5, target };
    }
    case 'charter':
      return situation.far && situation.distance > effect.range ? { rank: 7 } : null;
    case 'dice': {
      if (!situation.far) return null;
      // 進む数の見込みが、目的地までの距離からどれだけ外れるか。
      // サイコロ1個を振るより外れるカード(目的地を大きく通り過ぎるものなど)は使わない。
      const missBy = (dice: number): number =>
        Math.abs(dice * situation.perDie - situation.distance);
      return missBy(effect.dice) < missBy(1) ? { rank: 8, fit: -missBy(effect.dice) } : null;
    }
    case 'discount':
      // 割引のカードは、止まった駅で物件を買うときに使う(discountCardToUse)。
      return null;
  }
}

/** ランダムな駅へ移動させるカードの使い方。相手を動かすのは妨害、自分が動くのは遠距離移動。 */
function planWarp(target: CardTarget, situation: Situation): CardPlan | null {
  const [threat] = situation.threats;
  // 目的地まで遠く、ほかの駅のほうが平均して目的地に近いなら、自分が動く値打ちがある。
  const worthMoving = (): boolean =>
    situation.far && situation.stationAverage() < situation.distance;
  switch (target) {
    case 'one':
      return threat === undefined ? null : { rank: 4, target: threat };
    case 'others':
      return threat === undefined ? null : { rank: 4 };
    case 'self':
      // 着く駅は抽選なので、確実に進めるきっぷがあれば、そちらを先に使う。
      return worthMoving() ? { rank: 9 } : null;
    case 'all':
      // ほかの社長も動かすので、自分がいちばん遠いときだけ。
      return situation.farthest && worthMoving() ? { rank: 10 } : null;
  }
}

/**
 * 手札に残す値打ち。大きいほど残す。
 * 妨害と遠距離移動のカードは手に入りにくいので高く、きっぷは振るサイコロが多いほど高く(同じ数なら定期券が上)、
 * マスきっぷは進む数が多いほど高い。
 */
function keepValueOf(definition: CardDefinition): number {
  const { effect } = definition;
  switch (effect.kind) {
    case 'rest':
      return effect.target === 'others' ? 100 : 90;
    case 'charter':
      return 80;
    case 'warp':
      return { others: 70, one: 65, all: 45, self: 40 }[effect.target];
    case 'clearDebt':
      return 60;
    case 'passKobold':
      return 55;
    case 'slow':
      return 50;
    case 'discount':
      // 何件でも買えるカードのほうを残す。
      return effect.limit === undefined ? 35 : 30;
    case 'dice':
      return 20 + effect.dice * 2 + (definition.uses ? 1 : 0);
    case 'steps':
      return 10 + effect.steps;
  }
}

/** 手札が上限を超えたときに捨てるカード(手札の中の番号)。残す値打ちのいちばん低いもので、同じなら新しいもの。 */
function cardToDiscard(board: Board, state: GameState): number {
  const values = currentPresident(state).hand.map((held) => {
    const definition = cardDefinition(board, held.card);
    return definition ? keepValueOf(definition) : -Infinity;
  });
  return values.lastIndexOf(Math.min(...values));
}

/** 物件の購入に使える金額: 所持金から、手元に残す金額(年数の補正値を掛けたもの)を引いた残り。 */
function budgetOf(board: Board, state: GameState, settings: CpuSettings): number {
  return currentPresident(state).money - settings.reserve * yearMultiplier(board, state);
}

/** 駅の、持ち主のいない物件。 */
function unownedAt(state: GameState, square: Square | undefined): Property[] {
  if (square?.kind !== 'station') return [];
  return square.properties.filter((p) => ownerOf(state, p.id) === null);
}

/**
 * 移動中の次の1歩。止まるマスと経路を選び、その経路を1歩ずつ進んで、着いたら確定する。
 * 止まるマスは、移動を始めたマスから毎回選び直す(移動中は選ぶ材料が変わらないので、同じマスになる)。
 */
function nextMove(board: Board, state: GameState, turn: MovingTurn, settings: CpuSettings): Command {
  const taken = turn.path.slice(1);
  if (taken.length === turn.roll) return { type: 'confirmMove' };
  const route = chooseRoute(board, state, settings);
  const onRoute = taken.every((square, i) => route.steps[i] === square);
  // 選んだ経路から外れていたら、来た道を1歩ずつ戻る。
  return { type: 'step', to: onRoute ? route.steps[taken.length]! : turn.path[turn.path.length - 2]! };
}

/**
 * 止まるマスまでの経路を選ぶ。
 * 目的地にぴったり止まれるなら、行く。そうでなければ、寄り道の幅に収まるマスのうち、
 * 物件を買える駅、欲しいカードを買える売り場(品ぞろえを見る強さだけ)、プラスマス、カードマス、ほかの駅、
 * マイナスマスの順に選ぶ。
 * 同じ種類なら目的地に近いマス、それも同じなら盤面のマスの順で先のマスにする。
 * 同じマスへの経路がいくつかあれば、コボルトが自分に付かない経路(先頭)を選ぶ。
 */
function chooseRoute(board: Board, state: GameState, settings: CpuSettings): Route {
  const { stops } = planRoutes(board, state, 1);
  const arriving = stops.find((stop) => stop.square === state.destination);
  if (arriving) return arriving.routes[0]!;

  const budget = budgetOf(board, state, settings);
  const squares = new Map(board.squares.map((s) => [s.id, s]));
  const rankOf = (id: SquareId): number => {
    const square = squares.get(id);
    if (unownedAt(state, square).some((p) => p.price <= budget)) return 0;
    if (settings.readsShops && wantedCard(state, settings, budget, shopLineupAt(board, state, id)) !== null) return 1;
    if (square?.kind === 'plus') return 2;
    if (square?.kind === 'card') return 3;
    return square?.kind === 'minus' ? 5 : 4;
  };

  const distances = new Map(
    stops.map((stop) => [stop.square, distanceToDestination(board, state, stop.square)]),
  );
  const nearest = Math.min(...distances.values());
  let best: { stop: Stop; rank: number; distance: number } | null = null;
  for (const stop of stops) {
    const distance = distances.get(stop.square)!;
    if (distance > nearest + settings.detour) continue;
    const rank = rankOf(stop.square);
    if (!best || rank < best.rank || (rank === best.rank && distance < best.distance)) {
      best = { stop, rank, distance };
    }
  }
  // 検証を通った盤面では、どの出目でも止まれるマスがある。
  if (!best) throw new Error('止まれるマスがありません');
  return best.stop.routes[0]!;
}

/**
 * いまいる駅で買う物件。使える金額の範囲で、収益率の高い順(同じなら価格の高い順)に選ぶ。
 * 収益率が0%やマイナスの物件も、除かずに同じ基準で選ぶ(物件のルールで決めた扱い)。
 * 割引のカードで買う段階では、割引の価格で見積もる。買える件数が決まっているときは、
 * 割引で浮く金額の大きい、定価の高い順に、その件数まで選ぶ。
 */
function propertiesToBuy(board: Board, state: GameState, settings: CpuSettings): PropertyId[] {
  const here = board.squares.find((s) => s.id === currentPresident(state).position);
  const limit = discountOf(state)?.remaining ?? null;
  const wanted = unownedAt(state, here).sort((a, b) =>
    limit === null ? b.ratePercent - a.ratePercent || b.price - a.price : b.price - a.price,
  );
  let budget = budgetOf(board, state, settings);
  const chosen: PropertyId[] = [];
  for (const property of wanted) {
    if (limit !== null && chosen.length >= limit) break;
    const price = buyingPriceOf(state, property);
    if (price > budget) continue;
    budget -= price;
    chosen.push(property.id);
  }
  return chosen;
}

/**
 * 止まった駅で物件を買うときに使う、手札の割引のカード(手札の中の番号)。使わないなら null。
 * 使ったら買う物件を見積もり、割引で浮く金額がいちばん大きいカードを使う。浮く金額がなければ使わない。
 */
function discountCardToUse(board: Board, state: GameState, settings: CpuSettings): number | null {
  if (!settings.usesDiscountCards || discountOf(state)) return null;
  const here = board.squares.find((s) => s.id === currentPresident(state).position);
  let best: { index: number; saving: number } | null = null;
  for (const [index, held] of currentPresident(state).hand.entries()) {
    const definition = cardDefinition(board, held.card);
    if (definition?.effect.kind !== 'discount') continue;
    if (cardUseProblem(board, state, definition) !== null) continue;
    const { percentOff } = definition.effect;
    const remaining = definition.effect.limit ?? null;
    const discounted: GameState = { ...state, turn: { phase: 'buying', discount: { percentOff, remaining } } };
    const chosen = new Set(propertiesToBuy(board, discounted, settings));
    const saving = unownedAt(state, here)
      .filter((property) => chosen.has(property.id))
      .reduce((sum, property) => sum + property.price - buyingPriceOf(discounted, property), 0);
    if (saving > 0 && (!best || saving > best.saving)) best = { index, saving };
  }
  return best?.index ?? null;
}

/** カード売り場で次に買うカード。買わずに出るなら null。 */
function cardToBuy(board: Board, state: GameState, settings: CpuSettings): CardId | null {
  return wantedCard(state, settings, budgetOf(board, state, settings), shopLineup(board, state));
}

/**
 * 売り場に並ぶカード lineup のうち、使える金額 budget で買いたいもの。なければ null。
 * 手札が、売り場でそろえる枚数(手札の上限まで)になるまで、手札にないカードのうち、
 * 手元に残す金額を割らずに買えるものを、残す値打ちの高い順(同じなら売り場の並びの順)に買う。
 */
function wantedCard(
  state: GameState,
  settings: CpuSettings,
  budget: number,
  lineup: CardDefinition[],
): CardId | null {
  const { hand } = currentPresident(state);
  if (hand.length >= Math.min(settings.shopHandSize, HAND_LIMIT)) return null;
  let best: CardDefinition | null = null;
  for (const sold of lineup) {
    if (hand.some((held) => held.card === sold.id)) continue;
    if (shopPriceOf(state, sold) > budget) continue;
    if (!best || keepValueOf(sold) > keepValueOf(best)) best = sold;
  }
  return best?.id ?? null;
}

/**
 * 借金を返すために売る物件。手放す物件の価格の合計を抑える:
 * 1件で返せるなら、返せる中でいちばん安い物件を売る。返せなければ、いちばん高い物件を売って、残りで繰り返す。
 * 所持金が0円以上に戻るか、物件がなくなるところまでを選ぶ。
 */
function propertiesToSell(board: Board, state: GameState): PropertyId[] {
  const owned = propertiesOf(board, state, state.currentIndex).sort((a, b) => a.price - b.price);
  let debt = -currentPresident(state).money;
  const chosen: PropertyId[] = [];
  while (debt > 0 && owned.length > 0) {
    const covering = owned.findIndex((p) => salePriceOf(p) >= debt);
    const [sold] = owned.splice(covering >= 0 ? covering : owned.length - 1, 1);
    debt -= salePriceOf(sold!);
    chosen.push(sold!.id);
  }
  return chosen;
}
