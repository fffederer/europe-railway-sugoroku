import {
  MONEY_UNIT,
  neighborsOf,
  type AmountSquareKind,
  type Board,
  type CardDefinition,
  type CardId,
  type Month,
  type Property,
  type PropertyId,
  type Section,
  type SquareId,
  type StationSquare,
} from '../board/types';
import {
  applyCardEffect,
  cardDefinition,
  cardUseProblem,
  drawCard,
  HAND_LIMIT,
  holdCard,
  type HeldCard,
  type Warp,
} from './cards';
import {
  attachToFarthest,
  doMischief,
  koboldHops,
  meetAlongPath,
  type KoboldMoveCause,
  type MischiefOutcome,
} from './kobold';
import {
  canEnter,
  drawMonthlyEvent,
  passableNeighborsOf,
  type EventMoneyChange,
} from './events';
import { pickOne, rollFaces, type RandomSource } from './random';
import { planRoutes } from './route';

/** 社長の色。地図の上で社長を見分けるために使う。 */
export const PRESIDENT_COLORS = ['red', 'blue', 'green', 'orange', 'purple'] as const;
export type PresidentColor = (typeof PRESIDENT_COLORS)[number];

export const MIN_PRESIDENTS = 2;
export const MAX_PRESIDENTS = 4;
export const MIN_YEARS = 1;
export const MAX_YEARS = 99;
export const DEFAULT_YEARS = 5;

/** 初期所持金(円)。 */
export const INITIAL_MONEY = 10_000_000;

/**
 * 援助金の基準額(円)の段階。fromYear 年目から、次の段階の前の年まで使う。
 * 受け取る額は、その年の基準額に年数の補正値を掛けたもの。
 */
export const DESTINATION_REWARD_BASES: readonly { fromYear: number; amount: number }[] = [
  { fromYear: 1, amount: 146_200_000 },
  { fromYear: 8, amount: 213_500_000 },
  { fromYear: 16, amount: 323_700_000 },
  { fromYear: 32, amount: 543_800_000 },
  { fromYear: 64, amount: 822_200_000 },
];

/** year 年目の援助金の基準額(円)。年数の補正値を掛ける前の額。 */
export function destinationRewardBase(year: number): number {
  const reached = DESTINATION_REWARD_BASES.filter((s) => s.fromYear <= year);
  return (reached.at(-1) ?? DESTINATION_REWARD_BASES[0]!).amount;
}

/** 独占している駅の、決算の収益の倍率。 */
const MONOPOLY_FACTOR = 2;

const MONTHS_PER_YEAR = 12;
/** 決算を行う月。 */
const SETTLEMENT_MONTH = 3;
/** 1年は4月に始まり、3月に終わる。 */
const FIRST_MONTH = 4;

/** ダイヤ改正のある年。その年の4月の初めに、カード売り場の価格が、それまでの2倍になる。 */
export const TIMETABLE_REVISION_YEARS: readonly number[] = [17, 37, 57, 77];

/**
 * CPU の強さ(よわい・ふつう・つよい)。強さごとの判断の数値の表は、CPU のモジュール(cpu/cpu.ts)が持つ。
 * クイズの正答率だけは、CPU の番の出題をエンジンが代わりに判定するので、ここ(CPU_QUIZ_ACCURACY)に持つ。
 */
export const CPU_LEVELS = ['weak', 'normal', 'strong'] as const;
export type CpuLevel = (typeof CPU_LEVELS)[number];

/** CPU のクイズの正答率(0〜1)。CPU の番では出題せず、この確率で正否を決める。遊びながら調整する。 */
export const CPU_QUIZ_ACCURACY: Record<CpuLevel, number> = { weak: 0.3, normal: 0.6, strong: 0.9 };

/** 駅に止まったときに、クイズが出題される確率。目的地に着いたときは必ず出題される。 */
export const QUIZ_CHANCE = 0.5;
/** クイズの賞金: 援助金の基準額に対する割合。年数の補正値を掛けて使う。 */
export const QUIZ_PRIZE_RATE = 0.05;
/**
 * 連続到着ボーナスの、援助金に対する割合。添字は続けて到着した回数で、表より多い回数は最後の割合。
 * 1回目(連続していない)は 0。
 */
const ARRIVAL_STREAK_BONUS_RATES: readonly number[] = [0, 0, 0.25, 0.5, 1, 1.2, 1.5, 2, 3, 4, 5, 6, 7, 8, 9, 10];

/** 続けて count 回目の到着の、連続到着ボーナスの援助金に対する割合。 */
export function arrivalStreakBonusRate(count: number): number {
  return ARRIVAL_STREAK_BONUS_RATES[Math.min(count, ARRIVAL_STREAK_BONUS_RATES.length - 1)]!;
}

/** 目的地でのクイズに正解したときの、援助金の上乗せの割合。 */
export const DESTINATION_QUIZ_BONUS_RATE = 0.1;

/** ゲームを始めるときの設定。 */
export type GameSetup = {
  /** cpu は、CPU が操作する社長の強さ。人間が操作する社長は、省くか null。 */
  presidents: { name: string; color: PresidentColor; cpu?: CpuLevel | null }[];
  /** 遊ぶ年数。 */
  years: number;
  /** クイズを出すか。省くとオン。オフでは出題も賞金もなく、駅の解説は表示する。 */
  quiz?: boolean;
};

export type SetupProblem = 'presidentCount' | 'years' | 'nameMissing' | 'colorDuplicated';

/** 所持金の単位は円。 */
export type President = {
  name: string;
  color: PresidentColor;
  /** CPU が操作する社長なら、その強さ。人間が操作する社長は null。 */
  cpu: CpuLevel | null;
  position: SquareId;
  money: number;
  /** 手札。手に入れた順に並ぶ。 */
  hand: HeldCard[];
  /** 休みの残りの月数。休みでなければ 0。休みの社長は、番が来ても行動できず、月数が1つ減る。 */
  restMonths: number;
  /** 徐行: サイコロの目が 1〜maxFace になる。months は残りの月数で、番が終わるたびに1つ減る。徐行でなければ null。 */
  slow: { months: number; maxFace: number } | null;
  /** 止まったことのある駅。初めて止まった順に並ぶ。開始駅にいるだけでは数えない。 */
  visited: SquareId[];
  /** 答えたクイズの数(CPU の番で正否を決めたものを含む)。 */
  quizzesAsked: number;
  /** 正解したクイズの数。 */
  quizzesCorrect: number;
};

/** ゲーム状態。丸ごとシリアライズできる値で、乱数源の状態も含む。 */
export type GameState = {
  rngState: number;
  years: number;
  /** 行動順に並ぶ。順番は開始時に抽選し、以後は変わらない。 */
  presidents: President[];
  /** 開始から終わった月の数。0 なら1年目の4月。ゲームが終わったあとは、最後の月のまま。 */
  elapsedMonths: number;
  /** いまの番の社長(presidents の添字)。 */
  currentIndex: number;
  turn: Turn;
  /** いまの目的地の駅。全社長に共通。 */
  destination: SquareId;
  /** 物件の所有者(presidents の添字)。持ち主のいない物件は載らない。 */
  owners: Record<PropertyId, number>;
  /** コボルトが付いている社長(presidents の添字)。まだ誰にも付いていなければ null。 */
  kobold: number | null;
  /** クイズを出すか(設定)。 */
  quiz: boolean;
  /** ランダムイベントで、いま通れない区間。月の初めに空に戻る。 */
  closedSections: Section[];
  /**
   * 目的地に続けて到着している社長(presidents の添字)と、続けて到着した回数。
   * ほかの社長が到着すると、その社長の1回目になる。まだだれも到着していなければ null。
   */
  arrivalStreak: { president: number; count: number } | null;
  /** カード売り場の、今月の品ぞろえ(駅ごと)。毎月の初めに抽選し、その月の間は変わらない。 */
  shopLineups: ShopLineups;
};

/** 駅ごとの、カード売り場の品ぞろえ。売り場のない駅は載らない。 */
export type ShopLineups = Record<SquareId, CardId[]>;

/**
 * 番の社長が止まった駅で、クイズに答える段階。quiz は、その駅のクイズの中の番号(0始まり)。
 * atDestination は、目的地に着いて出題されたか(正解すると援助金が上乗せされる)。
 */
export type QuizTurn = { phase: 'quiz'; station: SquareId; quiz: number; atDestination: boolean };

/**
 * roll は今回の移動で進む歩数(サイコロなら目の合計)、faces は振ったサイコロの1個ずつの目(振っていなければ空)。
 * path は今回の移動で通ったマスの列。先頭は移動を始めたマス、末尾が今いるマス。
 * card は、この移動を始めるのに使ったカード。サイコロを振って始めた移動では null。
 */
export type MovingTurn = {
  phase: 'moving';
  roll: number;
  faces: number[];
  path: SquareId[];
  card: CardId | null;
};

/**
 * カードの効果による、物件の割引。percentOff は割引の割合(%)。
 * remaining は、あと何件買えるか。何件でも買えるなら null。
 */
export type Discount = { percentOff: number; remaining: number | null };

/**
 * buying は、番の社長が止まった駅で物件を買う段階。discount があれば、その途中で割引のカードを使い、割引で買える間。
 * selling は、所持金がマイナスになった番の社長が、売る物件を選ぶ段階。
 * discarding は、手札が上限を超えた番の社長が、捨てる1枚を選ぶ段階。
 * shopping は、番の社長が止まった駅のカード売り場で、カードを買ったり、手札を売ったりする段階。物件を買う段階のあとに来る。
 * quiz は、人間の番の社長が止まった駅で、クイズに答える段階。物件を買う段階の前に来る。
 */
export type Turn =
  | { phase: 'awaitingRoll' }
  | MovingTurn
  | QuizTurn
  | { phase: 'buying'; discount?: Discount }
  | { phase: 'selling' }
  | { phase: 'discarding' }
  | ShoppingTurn
  | { phase: 'gameOver' };

/** カード売り場で買う段階。品ぞろえは GameState.shopLineups にある。 */
export type ShoppingTurn = { phase: 'shopping' };

export type Command =
  | { type: 'rollDice' }
  /** 隣のマスへ動く。直前のマスへ戻る場合は、1歩の取り消しになる。 */
  | { type: 'step'; to: SquareId }
  /** 歩数を使い切ったマスに止まる。 */
  | { type: 'confirmMove' }
  /** 止まった駅の、持ち主のいない物件をまとめて買う。1件でも買えないものがあれば、どれも買わない。 */
  | { type: 'buyProperties'; properties: PropertyId[] }
  /** 物件の購入を終えて、番を終える。 */
  | { type: 'finishBuying' }
  /**
   * 所持金がマイナスのとき、選んだ所有物件をまとめて、定価の半額で売る。
   * 1件でも売れないものがあれば、どれも売らない。
   */
  | { type: 'sellProperties'; properties: PropertyId[] }
  /**
   * サイコロを振る代わりに、手札のカードを1枚使う。index は手札の中の番号(0始まり)。
   * target は、対象の社長を選ぶカードで選んだ社長(行動順での番号)。
   */
  | { type: 'useCard'; index: number; target?: number }
  /** 手札が上限を超えたとき、手札のカードを1枚捨てる。index は手札の中の番号(0始まり)。 */
  | { type: 'discardCard'; index: number }
  /**
   * 止まった駅のカード売り場で、カードを1枚買う。
   * 手札が上限の枚数のときは、discard に、先に捨てる1枚(手札の中の番号、0始まり)を選ぶ。
   */
  | { type: 'buyCard'; card: CardId; discard?: number }
  /**
   * 止まった駅のカード売り場で、カードを何枚かまとめて買う(並べた順に手札に入る)。同じカードを並べてもよい。
   * 合計の価格が所持金以下で、買ったあとの手札が上限の枚数以下のときだけ買える(捨てるカードは選べない)。
   */
  | { type: 'buyCards'; cards: CardId[] }
  /** 止まった駅のカード売り場で、手札のカードを1枚売る。index は手札の中の番号(0始まり)。 */
  | { type: 'sellCard'; index: number }
  /** カード売り場を出て、番を終える。 */
  | { type: 'finishShopping' }
  /** 出題されたクイズに答える。choice は選んだ選択肢の番号(0始まり)。 */
  | { type: 'answerQuiz'; choice: number };

/**
 * 所持金が増減した理由。quizPrize は駅のクイズの賞金、destinationQuizBonus は目的地のクイズに正解した援助金の上乗せ。
 * arrivalStreakBonus は、同じ社長が続けて目的地に到着したときの連続到着ボーナス。
 */
export type MoneyCause =
  | 'plusSquare'
  | 'minusSquare'
  | 'destinationReward'
  | 'debtCleared'
  | 'quizPrize'
  | 'destinationQuizBonus'
  | 'arrivalStreakBonus';

export type RejectionReason =
  | 'alreadyRolled'
  | 'notRolled'
  | 'notAdjacent'
  | 'sectionClosed'
  | 'noStepsRemaining'
  | 'stepsRemaining'
  | 'buying'
  | 'notBuying'
  | 'nothingSelected'
  | 'notSoldHere'
  | 'alreadyOwned'
  | 'cannotAfford'
  | 'selling'
  | 'notSelling'
  | 'notOwned'
  | 'tooManySelected'
  | 'cardUsedThisMonth'
  | 'noSuchCard'
  | 'targetRequired'
  | 'invalidTarget'
  | 'noDebt'
  | 'noKobold'
  | 'discarding'
  | 'notDiscarding'
  | 'shopping'
  | 'notShopping'
  | 'notSoldAtShop'
  | 'notSellable'
  | 'handFull'
  | 'notAtStation'
  | 'nothingToBuy'
  | 'onlyWhileBuying'
  | 'discountActive'
  | 'notDiscountCard'
  | 'discountLimit'
  | 'quizPending'
  | 'notQuiz'
  | 'noSuchChoice'
  | 'gameOver';

export type GameEvent =
  /** サイコロを振った。faces は1個ずつの目、value はその合計(進める歩数)。 */
  | { type: 'diceRolled'; value: number; faces: number[] }
  /** 社長がカードマスでカードを手に入れた。 */
  | { type: 'cardGained'; president: number; card: CardId }
  /** 社長の手札が上限を超え、捨てる1枚を選ぶ段階になった。 */
  | { type: 'discardRequired'; president: number }
  /** 社長がカードを捨てた。 */
  | { type: 'cardDiscarded'; president: number; card: CardId }
  /** 社長がカード売り場のある駅に止まり、売り場でカードを買える段階になった。lineup は今月の品ぞろえ。 */
  | { type: 'cardShopOpened'; president: number; station: SquareId; lineup: CardId[] }
  /** 社長が売り場でカードを買った。price は払った金額、money は払ったあとの所持金。 */
  | { type: 'cardBought'; president: number; card: CardId; price: number; money: number }
  /** 社長が売り場で手札のカードを売った。price は受け取った金額、money は受け取ったあとの所持金。 */
  | { type: 'cardSold'; president: number; card: CardId; price: number; money: number }
  /** 社長が使ったカードの効果が、失敗して何も起きなかった(カードはなくなる)。 */
  | { type: 'cardFailed'; president: number; card: CardId }
  /**
   * ダイヤ改正: year 年目の4月の初めに、カード売り場の価格がそれまでの2倍になった。
   * factor は、1年目の価格に対する倍率。monthStarted に続けて返る。
   */
  | { type: 'timetableRevised'; year: number; factor: number }
  /** 社長がカードを使った。usedUp は、使い切って手札からなくなったか。続けて、カードの効果の出来事が返る。 */
  | { type: 'cardUsed'; president: number; card: CardId; usedUp: boolean }
  /** 社長が、カードの効果で from から to へ移動した。 */
  | { type: 'presidentMoved'; president: number; from: SquareId; to: SquareId }
  /** 社長が休みになった。months は休みの残りの月数。 */
  | { type: 'restStarted'; president: number; months: number }
  /** 休みの社長の番が飛ばされた。remaining は休みの残りの月数。 */
  | { type: 'turnSkipped'; president: number; remaining: number }
  /**
   * 社長が、ランダムイベントで通れない区間に阻まれて動けないので、その月は休みになり、番が飛ばされた。
   * いる駅から出る区間がすべて通れないとき(番の初め)と、サイコロやカードで始めた移動の歩数ちょうどで止まれるマスがないとき。
   */
  | { type: 'turnBlocked'; president: number }
  /** 社長が徐行になった。months か月の間、サイコロの目が 1〜maxFace になる。 */
  | { type: 'slowStarted'; president: number; months: number; maxFace: number }
  | { type: 'stepped'; from: SquareId; to: SquareId; remaining: number }
  | { type: 'stepUndone'; from: SquareId; to: SquareId; remaining: number }
  /** president は行動順での番号(0始まり)。 */
  | { type: 'moveConfirmed'; president: number; from: SquareId; to: SquareId }
  /** 所持金が増減した。amount は増減した金額(減ったときは負)、money は増減後の所持金。 */
  | { type: 'moneyChanged'; president: number; cause: MoneyCause; amount: number; money: number }
  /** 同じ社長が続けて目的地に到着した(count は続けて到着した回数で、2以上)。続けて連続到着ボーナスの moneyChanged が返る。 */
  | { type: 'arrivalStreakContinued'; president: number; count: number }
  /**
   * プラスマス・マイナスマスの金額が当たりで何倍かになった。amount は当たる前の金額(大きさ)、factor は倍率。
   * 続けて、倍率を掛けた金額の moneyChanged が返る。
   */
  | { type: 'squareAmountBoosted'; president: number; kind: AmountSquareKind; amount: number; factor: number }
  /** 社長が物件のある駅に止まり、その駅の物件を買える段階になった。 */
  | { type: 'propertiesOffered'; president: number; station: SquareId }
  /** 社長が、解説のある駅に初めて止まった。画面は、人間の社長ならその駅の解説を表示する。 */
  | { type: 'stationIntroduced'; president: number; station: SquareId }
  /**
   * 人間の社長に、止まった駅のクイズが出題され、答える段階になった。quiz は駅のクイズの中の番号(0始まり)。
   * atDestination は、目的地に着いて出題されたか。
   */
  | { type: 'quizAsked'; president: number; station: SquareId; quiz: number; atDestination: boolean }
  /**
   * 社長がクイズに答えた。choice は選んだ選択肢の番号で、CPU の番(出題せずに正否を決めた)なら null。
   * 正解なら、続けて賞金か援助金の上乗せの moneyChanged が返る。
   */
  | {
      type: 'quizAnswered';
      president: number;
      station: SquareId;
      quiz: number;
      choice: number | null;
      correct: boolean;
      atDestination: boolean;
    }
  /**
   * 社長が、止まった駅で物件を買う途中で割引のカードを使い、この駅の物件を割引で買えるようになった。
   * percentOff は割引の割合(%)、limit は買える件数の上限(何件でも買えるなら null)。
   */
  | {
      type: 'discountOffered';
      president: number;
      station: SquareId;
      percentOff: number;
      limit: number | null;
    }
  /** 社長が物件を買った。price は払った金額(割引で買ったら、割引後の金額)、money は払ったあとの所持金。 */
  | { type: 'propertyBought'; president: number; property: PropertyId; price: number; money: number }
  /** 社長が、駅の物件をすべて所有して独占した。 */
  | { type: 'monopolyAchieved'; president: number; station: SquareId }
  /** 社長の所持金がマイナスになり、物件を売る段階になった。money はいまの所持金(負)。 */
  | { type: 'saleRequired'; president: number; money: number }
  /** 社長が物件を売った。price は受け取った金額(定価の半額)、money は受け取ったあとの所持金。 */
  | { type: 'propertySold'; president: number; property: PropertyId; price: number; money: number }
  /** 社長が物件を売って、駅の独占が解けた。 */
  | { type: 'monopolyLost'; president: number; station: SquareId }
  /** 社長が借金になった番に、売る物件がないまま借金を持ち越した。money はいまの所持金(負)。 */
  | { type: 'debtCarried'; president: number; money: number }
  /**
   * 社長が目的地に出目ぴったりで止まるか、カードの効果で移動して、到着した。続けて援助金の moneyChanged が返る。
   * 次の目的地の destinationChosen は、番の社長ならその駅での物件の購入とカード売り場を終えたときに、
   * 番でない社長(カードの効果で移動した)ならすぐに返る。
   */
  | { type: 'destinationReached'; president: number; destination: SquareId }
  /**
   * コボルトが社長 to に付いた。from は、それまで付いていた社長(誰にも付いていなかったら null)。
   * cause は理由(KoboldMoveCause)。移動中のすれ違いで移るのは、移動を確定したとき。
   * 到着のときは、付いていた社長がまた最も遠ければ、from と to が同じになる。
   */
  | { type: 'koboldMoved'; from: number | null; to: number; cause: KoboldMoveCause }
  /**
   * コボルトが、付いている社長の番の終わりに悪さをした。outcome は悪さの内容と結果。
   * 物件を売って独占が解けたら、続けて monopolyLost が返る。
   */
  | { type: 'koboldMischief'; president: number; outcome: MischiefOutcome }
  /** 次の目的地が決まった。 */
  | { type: 'destinationChosen'; destination: SquareId }
  /** 次の社長の番になった。president は行動順での番号(0始まり)。 */
  | { type: 'turnStarted'; president: number }
  /** 全社長が1回ずつ行動して、新しい月が始まった。続けて turnStarted が返る。 */
  | { type: 'monthStarted'; year: number; month: number }
  /**
   * 月の初めに、ランダムイベント eventId(盤面データのイベントの ID)が起きた。monthStarted に続けて返る。
   * changes は、イベントで所持金が動いた社長ごとの結果(行動順)。区間が通れなくなるイベントでは空。
   */
  | { type: 'randomEvent'; eventId: string; changes: EventMoneyChange[] }
  /** year 年目の決算が行われ、収益が所持金に加わった。results は行動順に並ぶ。 */
  | { type: 'settlementHeld'; year: number; results: SettlementResult[] }
  /** 設定した年数の3月が終わった。最後の決算の settlementHeld に続けて返る。 */
  | { type: 'gameEnded' }
  | { type: 'commandRejected'; reason: RejectionReason };

/** 社長の資産の状況。president は行動順での番号(0始まり)、rank は総資産の多い順の順位(1始まり)。 */
export type Standing = { president: number; money: number; totalAssets: number; rank: number };

/** 決算の結果。income は受け取った収益で、money・totalAssets・rank は受け取ったあとのもの。 */
export type SettlementResult = Standing & { income: number };

export type Result = { state: GameState; events: GameEvent[] };

/** 設定の問題の一覧。問題がなければ空。 */
export function checkSetup(setup: GameSetup): SetupProblem[] {
  const problems: SetupProblem[] = [];
  const { presidents, years } = setup;
  if (presidents.length < MIN_PRESIDENTS || presidents.length > MAX_PRESIDENTS) {
    problems.push('presidentCount');
  }
  if (!Number.isInteger(years) || years < MIN_YEARS || years > MAX_YEARS) problems.push('years');
  if (presidents.some((p) => p.name.trim() === '')) problems.push('nameMissing');
  if (new Set(presidents.map((p) => p.color)).size < presidents.length) {
    problems.push('colorDuplicated');
  }
  return problems;
}

/**
 * 全社長が開始駅にいる、最初の状態を作る。行動順はここで抽選する。
 * 問題のある設定(checkSetup で分かる)では例外を投げる。
 */
export function startGame(
  board: Board,
  setup: GameSetup,
  random: RandomSource,
  seed: number,
): GameState {
  const problems = checkSetup(setup);
  if (problems.length > 0) throw new Error(`設定に問題があります: ${problems.join(', ')}`);
  const order = shuffle(setup.presidents, random, seed);
  const presidents: President[] = order.items.map(({ name, color, cpu }) => ({
    name: name.trim(),
    color,
    cpu: cpu ?? null,
    position: board.startStationId,
    money: INITIAL_MONEY,
    hand: [],
    restMonths: 0,
    slow: null,
    visited: [],
    quizzesAsked: 0,
    quizzesCorrect: 0,
  }));
  const destination = drawDestination(board, board.startStationId, random, order.rngState);
  const stocked = drawShopLineups(board, random, destination.rngState);
  return {
    rngState: stocked.rngState,
    years: setup.years,
    presidents,
    elapsedMonths: 0,
    currentIndex: 0,
    turn: { phase: 'awaitingRoll' },
    destination: destination.id,
    owners: {},
    kobold: null,
    quiz: setup.quiz ?? true,
    closedSections: [],
    arrivalStreak: null,
    shopLineups: stocked.lineups,
  };
}

/** `excluded` を除く全駅から、目的地を抽選する。 */
function drawDestination(
  board: Board,
  excluded: SquareId,
  random: RandomSource,
  rngState: number,
): { id: SquareId; rngState: number } {
  const candidates = board.squares.filter((s) => s.kind === 'station' && s.id !== excluded);
  if (candidates.length === 0) throw new Error('目的地にできる駅がありません');
  const drawn = pickOne(candidates, random, rngState);
  return { id: drawn.item.id, rngState: drawn.rngState };
}

/** 並びを抽選で入れ替えたものと、抽選後の乱数源の状態を返す。 */
function shuffle<T>(
  items: readonly T[],
  random: RandomSource,
  rngState: number,
): { items: T[]; rngState: number } {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const drawn = random.next(rngState);
    rngState = drawn.state;
    const j = Math.floor(drawn.value * (i + 1));
    [result[i], result[j]] = [result[j]!, result[i]!];
  }
  return { items: result, rngState };
}

/** いまが何年目の何月か。1年は4月に始まり、3月に終わる。 */
export function calendar(state: GameState): { year: number; month: Month } {
  return {
    year: Math.floor(state.elapsedMonths / MONTHS_PER_YEAR) + 1,
    month: (((state.elapsedMonths + FIRST_MONTH - 1) % MONTHS_PER_YEAR) + 1) as Month,
  };
}

/**
 * 年数の補正値。プラスマス・マイナスマスの金額と援助金に掛ける。
 * 1年目は 1 で、毎年3月が終わるたびに、盤面データで決めた幅だけ上がる。
 */
export function yearMultiplier(board: Board, state: GameState): number {
  return 1 + board.squareAmounts.yearlyGrowth * (calendar(state).year - 1);
}

/**
 * いまプラスマス・マイナスマスに止まったときに増減する金額の候補(金額の大きさ)。
 * その月の候補に年数の補正値を掛け、10万円未満を四捨五入したもの。止まると、この中から1つを抽選する。
 */
export function squareAmountCandidates(
  board: Board,
  state: GameState,
  kind: AmountSquareKind,
): number[] {
  return board.squareAmounts[kind][calendar(state).month].map((amount) =>
    adjustForYear(board, state, amount),
  );
}

/**
 * カード売り場の価格の倍率。1年目は 1 で、ダイヤ改正のたびに2倍になる。
 * カードマスでの入手には関わらない。
 */
export function shopPriceFactor(state: GameState): number {
  const { year } = calendar(state);
  return 2 ** TIMETABLE_REVISION_YEARS.filter((revised) => revised <= year).length;
}

/** いま、カード売り場でこのカードを買うときの価格。売り場に置けないカード(価格がない)は 0。 */
export function shopPriceOf(state: GameState, card: CardDefinition): number {
  return (card.price ?? 0) * shopPriceFactor(state);
}

/** カード売り場で売り値として受け取る、価格に対する割合。 */
export const CARD_SALE_RATE = 1 / 4;

/** カード売り場1か所に並ぶカードの種類の数。 */
export const SHOP_LINEUP_SIZE = 4;

/** カード売り場に置けるカード(売り場での価格があるもの)。盤面データの並びの順。 */
export function shopCards(board: Board): CardDefinition[] {
  return board.cards.filter((card) => card.price !== undefined);
}

/** 駅にカード売り場があるか。駅でないマスでは false。 */
export function hasCardShop(board: Board, station: SquareId): boolean {
  return stationAt(board, station)?.cardShop === true;
}

/** いま開いている売り場の品ぞろえ。売り場にいないときは空。 */
export function shopLineupAt(board: Board, state: GameState, station: SquareId): CardDefinition[] {
  return (state.shopLineups[station] ?? []).flatMap((id) => {
    const card = cardDefinition(board, id);
    return card && card.price !== undefined ? [card] : [];
  });
}

/** いまの番の社長がいるカード売り場に並ぶカード。売り場の段階でなければ空。 */
export function shopLineup(board: Board, state: GameState): CardDefinition[] {
  if (state.turn.phase !== 'shopping') return [];
  return shopLineupAt(board, state, currentPresident(state).position);
}

/** いま、カード売り場でこのカードを売るときに受け取る金額。売り場に置けないカードは売れないので null。 */
export function cardSalePriceOf(state: GameState, card: CardDefinition): number | null {
  if (card.price === undefined) return null;
  return roundMoney(shopPriceOf(state, card) * CARD_SALE_RATE);
}

/**
 * 売り場の品ぞろえを抽選する。売り場に置けるカードから、重ならないように SHOP_LINEUP_SIZE 種を選ぶ。
 * 並びは盤面データの順。
 */
function drawLineup(
  board: Board,
  random: RandomSource,
  rngState: number,
): { lineup: CardId[]; rngState: number } {
  const rest = shopCards(board);
  const chosen = new Set<CardId>();
  while (chosen.size < SHOP_LINEUP_SIZE && rest.length > 0) {
    const drawn = random.next(rngState);
    rngState = drawn.state;
    const [card] = rest.splice(Math.floor(drawn.value * rest.length), 1);
    chosen.add(card!.id);
  }
  return { lineup: shopCards(board).filter((card) => chosen.has(card.id)).map((card) => card.id), rngState };
}

/** すべてのカード売り場の、ひと月分の品ぞろえを抽選する。 */
export function drawShopLineups(
  board: Board,
  random: RandomSource,
  rngState: number,
): { lineups: ShopLineups; rngState: number } {
  const lineups: ShopLineups = {};
  for (const square of board.squares) {
    if (!hasCardShop(board, square.id)) continue;
    const drawn = drawLineup(board, random, rngState);
    rngState = drawn.rngState;
    lineups[square.id] = drawn.lineup;
  }
  return { lineups, rngState };
}

/** 設定した年数が終わり、ゲームが終わっているか。 */
export function isOver(state: GameState): boolean {
  return state.turn.phase === 'gameOver';
}

/**
 * 途中のゲームで選べる遊ぶ年数の範囲。いちばん短くていまいる年、いちばん長くて MAX_YEARS。
 * 終わったゲームでは変えられないので null。
 */
export function yearsRange(state: GameState): { min: number; max: number } | null {
  if (isOver(state)) return null;
  return { min: calendar(state).year, max: MAX_YEARS };
}

/** 遊ぶ年数を years に変えたゲーム。範囲の外か、終わったゲームなら null。 */
export function withYears(state: GameState, years: number): GameState | null {
  const range = yearsRange(state);
  if (!range || !Number.isInteger(years) || years < range.min || years > range.max) return null;
  return { ...state, years };
}

/** いまの番の社長。 */
export function currentPresident(state: GameState): President {
  return state.presidents[state.currentIndex]!;
}

/** 移動中の残り歩数。移動中でなければ 0。 */
export function remainingSteps(state: GameState): number {
  return state.turn.phase === 'moving' ? remainingIn(state.turn) : 0;
}

/** いまの番の社長がいるマス。移動中は確定前の移動先、それ以外は社長の位置。 */
export function currentSquare(state: GameState): SquareId {
  return state.turn.phase === 'moving' ? headOf(state.turn) : currentPresident(state).position;
}

/**
 * マス `from` から目的地までの、路線をたどった最短のマス数。目的地にいるときは 0。
 * closures が avoid(省いたとき)なら、ランダムイベントで通れない区間は避けて数える。目的地までの道が
 * すべて閉ざされているときは、通れない区間も通れるものとして数える(その月は、動ける範囲で目的地に近づくため)。
 * ignore なら、通れない区間も通れるものとして数える(コボルトが付く相手は、通行止めに左右されない)。
 * 検証を通った盤面ではどのマスからも目的地へ行けるが、行けない場合は Infinity。
 */
export function distanceToDestination(
  board: Board,
  state: GameState,
  from: SquareId,
  closures: 'avoid' | 'ignore' = 'avoid',
): number {
  if (closures === 'ignore') return shortestDistance(board, state, from, false);
  const passable = shortestDistance(board, state, from, true);
  return passable === Infinity ? shortestDistance(board, state, from, false) : passable;
}

/**
 * 移動中の社長が次に進める(または戻れる)マスのうち、目的地への最短の経路にあるもの。同じ長さの経路が
 * いくつもあれば、すべて返す。移動中でないとき、歩数を使い切ったとき、目的地にいるときは空。
 */
export function shortestSteps(board: Board, state: GameState): SquareId[] {
  if (remainingSteps(state) === 0) return [];
  const here = distanceToDestination(board, state, currentSquare(state));
  if (here === 0) return [];
  const steps = availableSteps(board, state).map(({ to }) => ({
    to,
    distance: distanceToDestination(board, state, to),
  }));
  const nearest = Math.min(...steps.map(({ distance }) => distance));
  if (nearest >= here) return [];
  return steps.filter(({ distance }) => distance === nearest).map(({ to }) => to);
}

/** マス from から目的地までの最短のマス数。avoidClosed なら、通れない区間を避ける。 */
function shortestDistance(
  board: Board,
  state: GameState,
  from: SquareId,
  avoidClosed: boolean,
): number {
  // 目的地から逆向きに幅優先でたどり、from に着いたところで止める。next から id へ進めるかを調べる。
  const distances = new Map<SquareId, number>([[state.destination, 0]]);
  const queue = [state.destination];
  for (let head = 0; head < queue.length; head++) {
    const id = queue[head]!;
    const distance = distances.get(id)!;
    if (id === from) return distance;
    for (const next of neighborsOf(board, id)) {
      if (distances.has(next)) continue;
      if (avoidClosed && !canEnter(board, state, next, id)) continue;
      distances.set(next, distance + 1);
      queue.push(next);
    }
  }
  return Infinity;
}

/**
 * いまの経路で移動を確定したら、コボルトが付く社長(行動順での番号)。移動中でなければ、いま付いている社長。
 * 移るのは確定したときなので、移動中に地図で見込みを示すのに使う。1歩を取り消せば、見込みも元に戻る。
 */
export function koboldOnTheWay(state: GameState): number | null {
  if (state.turn.phase !== 'moving') return state.kobold;
  return koboldHops(state, state.turn.path.slice(1)).at(-1) ?? state.kobold;
}

/** 物件の所有者(行動順での番号)。持ち主がいなければ null。 */
export function ownerOf(state: GameState, property: PropertyId): number | null {
  return state.owners[property] ?? null;
}

/** 社長が所有している物件。盤面の駅の順、駅の中の物件の順に並ぶ。 */
export function propertiesOf(board: Board, state: GameState, president: number): Property[] {
  return board.squares.flatMap((square) =>
    square.kind === 'station'
      ? square.properties.filter((p) => ownerOf(state, p.id) === president)
      : [],
  );
}

/** 駅を独占している社長(行動順での番号)。独占されていない駅や、物件のない駅、駅でないマスは null。 */
export function monopolistOf(board: Board, state: GameState, station: SquareId): number | null {
  const properties = stationAt(board, station)?.properties ?? [];
  const first = properties[0];
  if (!first) return null;
  const owner = ownerOf(state, first.id);
  return properties.every((p) => ownerOf(state, p.id) === owner) ? owner : null;
}

/** 物件を売ったときに受け取る金額。定価の半額で、10万円未満は四捨五入する。 */
export function salePriceOf(property: Property): number {
  return Math.round(property.price / 2 / MONEY_UNIT) * MONEY_UNIT;
}

/** いま、割引のカードを使って物件を買う段階なら、その割引。ほかは undefined。 */
export function discountOf(state: GameState): Discount | undefined {
  return state.turn.phase === 'buying' ? state.turn.discount : undefined;
}

/**
 * いまの番の社長が、物件を買うときに払う金額。
 * 割引のカードを使って買う段階なら、定価から割り引いて、10万円未満を四捨五入した金額。ほかは定価。
 */
export function buyingPriceOf(state: GameState, property: Property): number {
  const discount = discountOf(state);
  if (!discount) return property.price;
  const price = (property.price * (100 - discount.percentOff)) / 100;
  return Math.round(price / MONEY_UNIT) * MONEY_UNIT;
}

/** 総資産: 所持金と、所有物件の定価の合計。割引で買った物件も定価で数える。借金はマイナスとして数える。 */
export function totalAssets(board: Board, state: GameState, president: number): number {
  const prices = propertiesOf(board, state, president).reduce((sum, p) => sum + p.price, 0);
  return state.presidents[president]!.money + prices;
}

/**
 * 全社長の所持金・総資産・順位。行動順に並ぶ。
 * 順位は総資産の多い順で、総資産が同じ社長は同じ順位になる。
 */
export function standings(board: Board, state: GameState): Standing[] {
  const assets = state.presidents.map((_, president) => totalAssets(board, state, president));
  return state.presidents.map(({ money }, president) => ({
    president,
    money,
    totalAssets: assets[president]!,
    rank: 1 + assets.filter((other) => other > assets[president]!).length,
  }));
}

/**
 * 社長が決算で受け取る収益。物件ごとの価格×収益率の合計で、独占している駅のプラスの収益は2倍になる。
 * 収益率がマイナスの物件の分は、2倍にせずに差し引く(合計がマイナスなら、所持金が減る)。
 * 10万円未満は四捨五入する。
 */
function settlementIncome(board: Board, state: GameState, president: number): number {
  let income = 0;
  for (const square of board.squares) {
    if (square.kind !== 'station') continue;
    const monopolized = monopolistOf(board, state, square.id) === president;
    for (const property of square.properties) {
      if (ownerOf(state, property.id) !== president) continue;
      const factor = monopolized && property.ratePercent > 0 ? MONOPOLY_FACTOR : 1;
      income += ((property.price * property.ratePercent) / 100) * factor;
    }
  }
  return Math.round(income / MONEY_UNIT) * MONEY_UNIT;
}

function remainingIn(turn: MovingTurn): number {
  return turn.roll - (turn.path.length - 1);
}

function headOf(turn: MovingTurn): SquareId {
  return turn.path[turn.path.length - 1]!;
}

/** 今いるマスから動けるマスと、そこへ動いたときの扱い(1歩進む / 1歩の取り消し)。 */
export type AvailableStep = { to: SquareId; effect: 'advance' | 'undo' };

export function availableSteps(board: Board, state: GameState): AvailableStep[] {
  const { turn } = state;
  if (turn.phase !== 'moving') return [];
  const steps: AvailableStep[] = [];
  for (const to of neighborsOf(board, headOf(turn))) {
    const effect = classifyStep(board, state, turn, to);
    if (effect === 'advance' || effect === 'undo') steps.push({ to, effect });
  }
  return steps;
}

/**
 * ゲームエンジンの唯一の入口。
 * 現在の状態・コマンド・乱数源を受け取り、新しい状態と起きた出来事の列を返す。
 * 受け付けられないコマンドは、状態を変えずに commandRejected を返す。
 */
export function applyCommand(
  board: Board,
  state: GameState,
  command: Command,
  random: RandomSource,
): Result {
  if (isOver(state)) return rejected(state, 'gameOver');
  if (state.turn.phase === 'quiz') {
    return command.type === 'answerQuiz'
      ? answerQuiz(board, state, state.turn, command.choice, random)
      : rejected(state, 'quizPending');
  }
  if (command.type === 'answerQuiz') return rejected(state, 'notQuiz');
  if (state.turn.phase === 'buying') {
    switch (command.type) {
      case 'buyProperties':
        return buyProperties(board, state, command.properties);
      case 'useCard':
        return useDiscountCard(board, state, command.index, random);
      case 'finishBuying':
        // 割引のカードを使っていても、止まった駅での購入なので、続きは同じ(売り場があれば開く)。
        // 購入の段階で所持金がマイナスになることはないので、借金があっても前の番からのもの。
        return afterBuying(board, state, random, false);
      case 'sellProperties':
        return rejected(state, 'notSelling');
      default:
        return rejected(state, 'buying');
    }
  }
  if (state.turn.phase === 'shopping') {
    switch (command.type) {
      case 'buyCard':
        return buyCard(board, state, command.card, command.discard ?? null, random);
      case 'buyCards':
        return buyCards(board, state, command.cards, random);
      case 'sellCard':
        return sellCard(board, state, command.index);
      case 'finishShopping':
        // 売り場で所持金がマイナスになることはないので、借金があっても前の番からのもの。
        return finishStop(board, state, random, false);
      default:
        return rejected(state, 'shopping');
    }
  }
  if (state.turn.phase === 'selling') {
    return command.type === 'sellProperties'
      ? sellProperties(board, state, command.properties, random)
      : rejected(state, 'selling');
  }
  if (state.turn.phase === 'discarding') {
    return command.type === 'discardCard'
      ? discardCard(board, state, command.index, random)
      : rejected(state, 'discarding');
  }
  switch (command.type) {
    case 'rollDice':
      return rollDice(board, state, random);
    case 'useCard':
      return useCard(board, state, command.index, command.target ?? null, random);
    case 'discardCard':
      return rejected(state, 'notDiscarding');
    case 'step':
      return step(board, state, command.to);
    case 'confirmMove':
      return confirmMove(board, state, random);
    case 'buyProperties':
    case 'finishBuying':
      return rejected(state, 'notBuying');
    case 'sellProperties':
      return rejected(state, 'notSelling');
    case 'buyCard':
    case 'buyCards':
    case 'sellCard':
    case 'finishShopping':
      return rejected(state, 'notShopping');
  }
}

function rejected(state: GameState, reason: RejectionReason): Result {
  return { state, events: [{ type: 'commandRejected', reason }] };
}

/** サイコロを振ることも、カードを使うこともできない理由。番の行動をまだ選んでいなければ null。 */
function actionTaken(state: GameState): RejectionReason | null {
  if (state.turn.phase !== 'moving') return null;
  return state.turn.card === null ? 'alreadyRolled' : 'cardUsedThisMonth';
}

/**
 * サイコロを振って、出目の数だけ進む移動を始める。
 * 通れない区間に阻まれて、出目の数だけ進んで止まれるマスがなければ、その月は休みになり、番を終える(restIfNoStop)。
 */
function rollDice(board: Board, state: GameState, random: RandomSource): Result {
  const taken = actionTaken(state);
  if (taken) return rejected(state, taken);
  const maxFace = currentPresident(state).slow?.maxFace;
  const { faces, rngState } = rollFaces(1, random, state.rngState, maxFace);
  const face = faces[0]!;
  const rolled: GameState = {
    ...state,
    rngState,
    turn: {
      phase: 'moving',
      roll: face,
      faces,
      path: [currentPresident(state).position],
      card: null,
    },
  };
  return restIfNoStop(board, { state: rolled, events: [{ type: 'diceRolled', value: face, faces }] }, random);
}

/**
 * 移動を始めたところ(started)で、通れない区間に阻まれて、歩数ちょうどで止まれるマスがなければ、
 * 動かずにその月は休みになり、番を終える。止まれるマスがあれば、そのまま返す。
 */
function restIfNoStop(board: Board, started: Result, random: RandomSource): Result {
  const { state } = started;
  if (state.closedSections.length === 0 || planRoutes(board, state).stops.length > 0) return started;
  const passed = endTurn(board, state, random);
  return {
    state: passed.state,
    events: [...started.events, { type: 'turnBlocked', president: state.currentIndex }, ...passed.events],
  };
}

/** いまの番の社長の手札を、hand に置き換える。 */
function withHand(state: GameState, hand: HeldCard[]): GameState {
  const president = state.currentIndex;
  return {
    ...state,
    presidents: state.presidents.map((p, i) => (i === president ? { ...p, hand } : p)),
  };
}

/**
 * いまの番の社長が、サイコロを振る代わりに手札のカードを1枚使う。
 * 使える回数を1つ減らし、使い切ったカードは手札からなくなる。効果は、カードの効果の表が及ぼす。
 * 移動を始めるカード(きっぷなど)や、物件を買う段階にするカード(割引カードなど)でなければ、
 * 効果のあとで番が終わる。
 */
function useCard(
  board: Board,
  state: GameState,
  index: number,
  target: number | null,
  random: RandomSource,
): Result {
  const taken = actionTaken(state);
  if (taken) return rejected(state, taken);
  const president = state.currentIndex;
  const { hand } = currentPresident(state);
  const held = hand[index];
  const definition = held && cardDefinition(board, held.card);
  if (!held || !definition) return rejected(state, 'noSuchCard');
  const problem = cardUseProblem(board, state, definition, target);
  if (problem) return rejected(state, problem);
  const usedUp = held.remainingUses <= 1;
  const used = withHand(
    state,
    usedUp
      ? hand.filter((_, i) => i !== index)
      : hand.map((h, i) => (i === index ? { ...h, remainingUses: h.remainingUses - 1 } : h)),
  );
  const effect = applyCardEffect(used, definition, { board, target, random });
  const events: GameEvent[] = [
    { type: 'cardUsed', president, card: held.card, usedUp },
    ...effect.events,
  ];
  // 移動を始めるカードでも、歩数ちょうどで止まれるマスがなければ、その月は休み。
  if (effect.state.turn.phase === 'moving') return restIfNoStop(board, { state: effect.state, events }, random);
  if (effect.state.turn.phase !== 'awaitingRoll') return { state: effect.state, events };
  const warped = warpPresidents(board, effect.state, effect.warps ?? [], random);
  events.push(...warped.events);
  // 使った社長が移動したら、止まったマスでの処理をしてから番を終える。
  const { position } = currentPresident(warped.state);
  if (position === currentPresident(state).position) {
    const ended = endTurn(board, warped.state, random);
    return { state: ended.state, events: [...events, ...ended.events] };
  }
  // 着いたマスにほかの社長がいれば、コボルトが移る。
  const met = meetAlongPath(warped.state, [position]);
  const stopped = afterStop(board, met.state, currentPresident(state).money < 0, random);
  return { state: stopped.state, events: [...events, ...met.events, ...stopped.events] };
}

/**
 * カードの効果で、社長を順に、候補から抽選したマスへ移動させる。
 * 番でない社長が偶然目的地に着いたら、その社長の到着として援助金を渡し、すぐに次の目的地を抽選する。
 * 番の社長の到着は、止まったマスでの処理(afterStop)で扱う。
 */
function warpPresidents(
  board: Board,
  state: GameState,
  warps: Warp[],
  random: RandomSource,
): Result {
  let next = state;
  const events: GameEvent[] = [];
  for (const { president, candidates } of warps) {
    if (candidates.length === 0) continue;
    const drawn = pickOne(candidates, random, next.rngState);
    const from = next.presidents[president]!.position;
    const to = drawn.item;
    next = {
      ...next,
      rngState: drawn.rngState,
      presidents: next.presidents.map((p, i) => (i === president ? { ...p, position: to } : p)),
    };
    events.push({ type: 'presidentMoved', president, from, to });
    if (president === next.currentIndex || to !== next.destination) continue;
    const arrived = arriveAtDestination(board, next, random, president);
    const chosen = drawNextDestination(board, arrived.state, random);
    next = chosen.state;
    events.push(...arrived.events, ...chosen.events);
  }
  return { state: next, events };
}

/** 手札が上限を超えたいまの番の社長が、カードを1枚捨てる。捨てると番が進む。 */
function discardCard(board: Board, state: GameState, index: number, random: RandomSource): Result {
  const { hand } = currentPresident(state);
  const held = hand[index];
  if (!held) return rejected(state, 'noSuchCard');
  const discarded = withHand(
    state,
    hand.filter((_, i) => i !== index),
  );
  // カードマスでは所持金が変わらないので、借金があっても前の番からのもの。
  const finished = finishStop(board, discarded, random, false);
  return {
    state: finished.state,
    events: [
      { type: 'cardDiscarded', president: state.currentIndex, card: held.card },
      ...finished.events,
    ],
  };
}

/**
 * 今いるマスから `to` へ動く操作が、1歩進むことになるか、1歩の取り消しになるか、できないか。
 *
 * 直前のマスへ戻る操作は、いつでも1歩の取り消し。行き止まりでも例外はなく、
 * 往復で出目を消費することはできない。
 * ランダムイベントで通れない区間には、駅から入れない(区間の途中からは、どちら向きにも進める)。
 */
function classifyStep(
  board: Board,
  state: GameState,
  turn: MovingTurn,
  to: SquareId,
): 'advance' | 'undo' | RejectionReason {
  const previous = turn.path[turn.path.length - 2];
  if (!neighborsOf(board, headOf(turn)).includes(to)) return 'notAdjacent';
  if (to === previous) return 'undo';
  if (!canEnter(board, state, headOf(turn), to)) return 'sectionClosed';
  return remainingIn(turn) > 0 ? 'advance' : 'noStepsRemaining';
}

function step(board: Board, state: GameState, to: SquareId): Result {
  if (state.turn.phase !== 'moving') return rejected(state, 'notRolled');
  const effect = classifyStep(board, state, state.turn, to);
  if (effect === 'undo') return undoStep(state, state.turn);
  if (effect !== 'advance') return rejected(state, effect);
  const from = headOf(state.turn);
  const next: GameState = {
    ...state,
    turn: { ...state.turn, path: [...state.turn.path, to] },
  };
  return {
    state: next,
    events: [{ type: 'stepped', from, to, remaining: remainingSteps(next) }],
  };
}

/** 直前の1歩を取り消す。1歩以上進んでいるときだけ呼ぶ。 */
function undoStep(state: GameState, turn: MovingTurn): Result {
  const from = headOf(turn);
  const to = turn.path[turn.path.length - 2]!;
  const next: GameState = { ...state, turn: { ...turn, path: turn.path.slice(0, -1) } };
  return {
    state: next,
    events: [{ type: 'stepUndone', from, to, remaining: remainingSteps(next) }],
  };
}

function confirmMove(board: Board, state: GameState, random: RandomSource): Result {
  if (state.turn.phase !== 'moving') return rejected(state, 'notRolled');
  if (remainingSteps(state) > 0) return rejected(state, 'stepsRemaining');
  const president = state.currentIndex;
  const from = currentPresident(state).position;
  const to = headOf(state.turn);
  const presidents = state.presidents.map((p, i) => (i === president ? { ...p, position: to } : p));
  const wasInDebt = currentPresident(state).money < 0;
  // 確定した経路(移動を始めたマスは数えない)で出会った社長と、コボルトが移る。
  const met = meetAlongPath({ ...state, presidents }, state.turn.path.slice(1));
  const stopped = afterStop(board, met.state, wasInDebt, random);
  return {
    state: stopped.state,
    events: [{ type: 'moveConfirmed', president, from, to }, ...met.events, ...stopped.events],
  };
}

/**
 * いまの番の社長が、いまいるマスに止まったときの処理。サイコロやきっぷで進んで止まったときと、
 * カードの効果で移動したときに行う。マスの効果を受け、目的地なら到着になり、
 * 手札を捨てる段階・物件を買う段階を経て、番が終わる。
 * wasInDebt は、止まる前から借金があったか。
 */
function afterStop(
  board: Board,
  state: GameState,
  wasInDebt: boolean,
  random: RandomSource,
): Result {
  const president = state.currentIndex;
  const to = currentPresident(state).position;
  const landed = landOnSquare(board, state, random);
  // 目的地に着いたら、先に援助金を受け取る。受け取った援助金で、その駅の物件を買える。
  const arrived = arriveAtDestination(board, landed.state, random);
  const events: GameEvent[] = [...landed.events, ...arrived.events];
  // 手札が上限を超えたら、捨てる1枚を選んでから番を終える。
  // 止まって手札が上限を超えるのはカードマスだけで、駅ではないので、物件の購入や売り場の段階とは重ならない
  // (売り場では、捨てる1枚を選んでから買うので、上限を超えない)。
  if (currentPresident(arrived.state).hand.length > HAND_LIMIT) {
    return {
      state: { ...arrived.state, turn: { phase: 'discarding' } },
      events: [...events, { type: 'discardRequired', president }],
    };
  }
  const station = stationAt(board, to);
  if (!station) {
    const finished = afterBuying(board, arrived.state, random, !wasInDebt);
    return { state: finished.state, events: [...events, ...finished.events] };
  }
  // 駅では、解説を表示し、クイズを出してから、物件を買う段階にする。
  const visited = visitStation(arrived.state, station);
  const atDestination = arrived.events.some((event) => event.type === 'destinationReached');
  const quizzed = quizAtStation(board, visited.state, station, atDestination, random);
  events.push(...visited.events, ...quizzed.events);
  if (quizzed.state.turn.phase === 'quiz') return { state: quizzed.state, events };
  const offered = offerProperties(board, quizzed.state, random, !wasInDebt);
  return { state: offered.state, events: [...events, ...offered.events] };
}

/**
 * 番の社長が止まった駅で、解説の表示とクイズが済んだあとの処理。
 * 目的地に着いていたら、物件を買う前に、次の目的地を抽選する。
 * 物件のある駅では、購入を終えてから番を終える。debtIsNew は afterBuying と同じ。
 */
function offerProperties(
  board: Board,
  stopped: GameState,
  random: RandomSource,
  debtIsNew: boolean,
): Result {
  const { state, events } = chooseNextDestination(board, stopped, random);
  const president = state.currentIndex;
  const station = currentPresident(state).position;
  if (stationAt(board, station)?.properties.length) {
    return {
      state: { ...state, turn: { phase: 'buying' } },
      events: [...events, { type: 'propertiesOffered', president, station }],
    };
  }
  const bought = afterBuying(board, state, random, debtIsNew);
  return { state: bought.state, events: [...events, ...bought.events] };
}

/** いまの番の社長を書き換える。 */
function updateCurrent(state: GameState, change: (president: President) => President): GameState {
  const president = state.currentIndex;
  return {
    ...state,
    presidents: state.presidents.map((p, i) => (i === president ? change(p) : p)),
  };
}

/**
 * いまの番の社長が駅に止まったことを記録する。初めて止まった駅で、解説があれば、解説を表示する出来事を返す。
 */
function visitStation(state: GameState, station: StationSquare): Result {
  if (currentPresident(state).visited.includes(station.id)) return { state, events: [] };
  const next = updateCurrent(state, (p) => ({ ...p, visited: [...p.visited, station.id] }));
  return {
    state: next,
    events: station.info
      ? [{ type: 'stationIntroduced', president: state.currentIndex, station: station.id }]
      : [],
  };
}

/**
 * 止まった駅でのクイズ。クイズがオンで、駅にクイズがあるときだけ出す。
 * 目的地に着いたときは必ず、ほかは QUIZ_CHANCE の確率で、駅のクイズから1問を抽選する。
 * 人間の社長には出題して答える段階にする。CPU の社長には出題せず、強さに応じた正答率で正否を決める。
 */
function quizAtStation(
  board: Board,
  state: GameState,
  station: StationSquare,
  atDestination: boolean,
  random: RandomSource,
): Result {
  const quizzes = station.quizzes ?? [];
  if (!state.quiz || quizzes.length === 0) return { state, events: [] };
  let { rngState } = state;
  if (!atDestination) {
    const chance = random.next(rngState);
    rngState = chance.state;
    if (chance.value >= QUIZ_CHANCE) return { state: { ...state, rngState }, events: [] };
  }
  const drawn = pickOne(
    quizzes.map((_, index) => index),
    random,
    rngState,
  );
  const turn: QuizTurn = { phase: 'quiz', station: station.id, quiz: drawn.item, atDestination };
  const asked: GameState = { ...state, rngState: drawn.rngState };
  const { cpu } = currentPresident(state);
  if (cpu === null) {
    return {
      state: { ...asked, turn },
      events: [{ type: 'quizAsked', president: state.currentIndex, ...quizEventFields(turn) }],
    };
  }
  const judged = random.next(asked.rngState);
  return settleQuiz(board, { ...asked, rngState: judged.state }, turn, null, judged.value < CPU_QUIZ_ACCURACY[cpu]);
}

/** 出題の段階から、クイズの出来事に載せる項目(駅・番号・目的地か)を取り出す。 */
function quizEventFields({ phase: _phase, ...rest }: QuizTurn): Omit<QuizTurn, 'phase'> {
  return rest;
}

/** 人間の番の社長が、出題されたクイズに答える。答えると、物件を買う段階へ進む。 */
function answerQuiz(
  board: Board,
  state: GameState,
  turn: QuizTurn,
  choice: number,
  random: RandomSource,
): Result {
  const quiz = stationAt(board, turn.station)?.quizzes?.[turn.quiz];
  if (!quiz) throw new Error(`クイズがありません: ${turn.station} の ${turn.quiz} 番`);
  if (!Number.isInteger(choice) || choice < 0 || choice >= quiz.choices.length) {
    return rejected(state, 'noSuchChoice');
  }
  // 答える段階を抜ける。次の段階(物件の購入など)は、offerProperties が決める。
  const answered: GameState = { ...state, turn: { phase: 'awaitingRoll' } };
  const settled = settleQuiz(board, answered, turn, choice, choice === quiz.answer);
  // 止まった駅では所持金が減らないので、借金があっても前の番からのもの。
  const offered = offerProperties(board, settled.state, random, false);
  return { state: offered.state, events: [...settled.events, ...offered.events] };
}

/**
 * いまの番の社長のクイズの正否を記録し、正解なら賞金(目的地なら援助金の上乗せ)を渡す。
 * choice は選んだ選択肢で、CPU の番なら null。
 */
function settleQuiz(
  board: Board,
  state: GameState,
  turn: QuizTurn,
  choice: number | null,
  correct: boolean,
): Result {
  const president = state.currentIndex;
  const recorded = updateCurrent(state, (p) => ({
    ...p,
    quizzesAsked: p.quizzesAsked + 1,
    quizzesCorrect: p.quizzesCorrect + (correct ? 1 : 0),
  }));
  const events: GameEvent[] = [
    { type: 'quizAnswered', president, ...quizEventFields(turn), choice, correct },
  ];
  if (!correct) return { state: recorded, events };
  const paid = turn.atDestination
    ? changeMoney(recorded, 'destinationQuizBonus', destinationQuizBonus(board, state))
    : changeMoney(recorded, 'quizPrize', quizPrize(board, state));
  return { state: paid.state, events: [...events, ...paid.events] };
}

/** いま駅のクイズに正解したときの賞金。援助金の基準額の約5%に年数の補正値を掛け、10万円未満を四捨五入した額。 */
export function quizPrize(board: Board, state: GameState): number {
  return adjustForYear(board, state, rewardBaseNow(state) * QUIZ_PRIZE_RATE);
}

/** いま目的地のクイズに正解したときの、援助金の上乗せ。いま受け取る援助金の10%で、10万円未満を四捨五入した額。 */
export function destinationQuizBonus(board: Board, state: GameState): number {
  const reward = adjustForYear(board, state, rewardBaseNow(state));
  return roundMoney(reward * DESTINATION_QUIZ_BONUS_RATE);
}

/**
 * 止まったマスでの物件の購入が済んだ(か、買う物件がない)あとの処理。
 * カード売り場のある駅なら、売り場を出てから番を終える。
 */
function afterBuying(
  board: Board,
  state: GameState,
  random: RandomSource,
  debtIsNew: boolean,
): Result {
  const president = state.currentIndex;
  const station = currentPresident(state).position;
  if (!hasCardShop(board, station)) return finishStop(board, state, random, debtIsNew);
  const lineup = state.shopLineups[station] ?? [];
  return {
    state: { ...state, turn: { phase: 'shopping' } },
    events: [{ type: 'cardShopOpened', president, station, lineup }],
  };
}

/**
 * いまの番の社長が、止まった駅のカード売り場で、カードを1枚買う。
 * 手札が上限の枚数のときは、選んだ1枚(discard)を捨ててから買う。選んでいなければ買えない。
 * 定期券は、カードマスと同じく、使える回数を抽選する。
 */
function buyCard(
  board: Board,
  state: GameState,
  id: CardId,
  discard: number | null,
  random: RandomSource,
): Result {
  const president = state.currentIndex;
  const { hand } = currentPresident(state);
  const card = shopLineup(board, state).find((sold) => sold.id === id);
  if (!card) return rejected(state, 'notSoldAtShop');
  const price = shopPriceOf(state, card);
  const money = currentPresident(state).money - price;
  if (money < 0) return rejected(state, 'cannotAfford');
  const events: GameEvent[] = [];
  let kept = hand;
  if (hand.length >= HAND_LIMIT) {
    if (discard === null) return rejected(state, 'handFull');
    const thrown = hand[discard];
    if (!thrown) return rejected(state, 'noSuchCard');
    kept = hand.filter((_, i) => i !== discard);
    events.push({ type: 'cardDiscarded', president, card: thrown.card });
  }
  const bought = holdCard(card, random, state.rngState);
  return {
    state: {
      ...state,
      rngState: bought.rngState,
      presidents: state.presidents.map((p, i) =>
        i === president ? { ...p, money, hand: [...kept, bought.held] } : p,
      ),
    },
    events: [...events, { type: 'cardBought', president, card: id, price, money }],
  };
}

/**
 * いまの番の社長が、止まった駅のカード売り場で、カードを何枚かまとめて買う。
 * 1枚ずつ買うのと同じ結果になるが、どれか1枚でも買えなければ(所持金が足りない、手札があふれるなど)、1枚も買わない。
 */
function buyCards(board: Board, state: GameState, ids: CardId[], random: RandomSource): Result {
  if (ids.length === 0) return rejected(state, 'nothingSelected');
  const total = ids.reduce((sum, id) => {
    const card = shopLineup(board, state).find((sold) => sold.id === id);
    return sum + (card ? shopPriceOf(state, card) : 0);
  }, 0);
  if (total > currentPresident(state).money) return rejected(state, 'cannotAfford');
  if (currentPresident(state).hand.length + ids.length > HAND_LIMIT) return rejected(state, 'handFull');
  let next = state;
  const events: GameEvent[] = [];
  for (const id of ids) {
    const result = buyCard(board, next, id, null, random);
    const refused = result.events.find((event) => event.type === 'commandRejected');
    if (refused) return { state, events: [refused] };
    next = result.state;
    events.push(...result.events);
  }
  return { state: next, events };
}

/**
 * いまの番の社長が、止まった駅のカード売り場で、手札のカードを1枚売る。
 * 売り値は、いまの売り場での価格の CARD_SALE_RATE。売り場に置けないカード(価格がない)は売れない。
 * 定期券は、残りの回数にかかわらず同じ売り値。
 */
function sellCard(board: Board, state: GameState, index: number): Result {
  const president = state.currentIndex;
  const { hand, money } = currentPresident(state);
  const held = hand[index];
  if (!held) return rejected(state, 'noSuchCard');
  const definition = cardDefinition(board, held.card);
  const price = definition ? cardSalePriceOf(state, definition) : null;
  if (price === null) return rejected(state, 'notSellable');
  const after = money + price;
  return {
    state: {
      ...state,
      presidents: state.presidents.map((p, i) =>
        i === president ? { ...p, money: after, hand: hand.filter((_, j) => j !== index) } : p,
      ),
    },
    events: [{ type: 'cardSold', president, card: held.card, price, money: after }],
  };
}

/**
 * 止まったマスでの処理が済んだあとの処理。
 * 所持金がマイナスなら、0以上に戻るか、売る物件がなくなるまで、物件を売る段階にする。
 * そのあと、目的地に着いていたら次の目的地を抽選し、番を次へ移す。
 * debtIsNew は、借金がこの番にできたものか。借金を持ち越す出来事は、借金になった番にだけ返す。
 */
function finishStop(
  board: Board,
  state: GameState,
  random: RandomSource,
  debtIsNew: boolean,
): Result {
  const president = state.currentIndex;
  const { money } = currentPresident(state);
  const events: GameEvent[] = [];
  if (money < 0) {
    if (propertiesOf(board, state, president).length > 0) {
      return {
        state: { ...state, turn: { phase: 'selling' } },
        events: [{ type: 'saleRequired', president, money }],
      };
    }
    if (debtIsNew) events.push({ type: 'debtCarried', president, money });
  }
  const next = endTurn(board, state, random);
  return { state: next.state, events: [...events, ...next.events] };
}

/**
 * いまの番の社長が、選んだ所有物件を、渡された順にまとめて定価の半額で売る。売った物件は持ち主なしに戻る。
 * 1件でも売れないもの(所有していない、所持金が0以上に戻ったあとの分)があれば、どれも売らない。
 * 所持金が0以上に戻るか、売る物件がなくなると、売却が終わって番が進む。
 */
function sellProperties(
  board: Board,
  state: GameState,
  ids: PropertyId[],
  random: RandomSource,
): Result {
  if (ids.length === 0) return rejected(state, 'nothingSelected');
  const president = state.currentIndex;
  let sold = state;
  const events: GameEvent[] = [];
  for (const id of ids) {
    // 売れるのは、所持金がマイナスの間だけ。
    if (currentPresident(sold).money >= 0) return rejected(state, 'tooManySelected');
    const result = sellProperty(board, sold, id);
    const rejection = result.events.find((event) => event.type === 'commandRejected');
    if (rejection) return rejected(state, rejection.reason);
    sold = result.state;
    events.push(...result.events);
  }
  // まだマイナスで物件が残っていれば、売却の段階を続ける。
  if (currentPresident(sold).money < 0 && propertiesOf(board, sold, president).length > 0) {
    return { state: sold, events };
  }
  const finished = finishStop(board, sold, random, true);
  return { state: finished.state, events: [...events, ...finished.events] };
}

/** いまの番の社長が、所有物件を1件、定価の半額で売る。 */
function sellProperty(board: Board, state: GameState, id: PropertyId): Result {
  const president = state.currentIndex;
  const station = board.squares.find(
    (s): s is StationSquare => s.kind === 'station' && s.properties.some((p) => p.id === id),
  );
  const property = station?.properties.find((p) => p.id === id);
  if (!station || !property || ownerOf(state, id) !== president) return rejected(state, 'notOwned');
  const price = salePriceOf(property);
  const money = currentPresident(state).money + price;
  const { [id]: _sold, ...owners } = state.owners;
  const sold: GameState = {
    ...state,
    presidents: state.presidents.map((p, i) => (i === president ? { ...p, money } : p)),
    owners,
  };
  const events: GameEvent[] = [{ type: 'propertySold', president, property: id, price, money }];
  if (monopolistOf(board, state, station.id) === president) {
    events.push({ type: 'monopolyLost', president, station: station.id });
  }
  return { state: sold, events };
}

/**
 * いまの番の社長が、いまいる駅の物件を、渡された順にまとめて買う。
 * 1件でも買えないもの(合計が所持金を超える、持ち主がいる、この駅のものでない)があれば、どれも買わない。
 * 割引のカードを使っている間は、割引の価格で買い、割引で買える件数を超える分は買えない。
 * 割引で買える件数を使い切ったら、割引をやめ、続けて定価で買える。
 */
function buyProperties(board: Board, state: GameState, ids: PropertyId[]): Result {
  if (ids.length === 0) return rejected(state, 'nothingSelected');
  const discount = discountOf(state);
  const remaining = discount?.remaining ?? null;
  if (remaining !== null && ids.length > remaining) return rejected(state, 'discountLimit');
  let bought = state;
  const events: GameEvent[] = [];
  for (const id of ids) {
    const result = buyProperty(board, bought, id);
    const rejection = result.events.find((event) => event.type === 'commandRejected');
    if (rejection) return rejected(state, rejection.reason);
    bought = result.state;
    events.push(...result.events);
  }
  if (!discount || remaining === null) return { state: bought, events };
  // 割引で買える件数を使い切ったら、割引をやめて、残りは定価で買える。
  const turn: Turn =
    ids.length < remaining
      ? { phase: 'buying', discount: { ...discount, remaining: remaining - ids.length } }
      : { phase: 'buying' };
  return { state: { ...bought, turn }, events };
}

/**
 * 止まった駅で物件を買う途中で、手札の割引のカードを使う。この駅の持ち主のいない物件を、割引で買えるようになる。
 * 割引で買える間は、ほかの割引のカードを重ねて使えない(使い切ったら、また使える)。
 */
function useDiscountCard(board: Board, state: GameState, index: number, random: RandomSource): Result {
  const president = state.currentIndex;
  const { hand } = currentPresident(state);
  const held = hand[index];
  const definition = held && cardDefinition(board, held.card);
  if (!held || !definition) return rejected(state, 'noSuchCard');
  const problem = cardUseProblem(board, state, definition);
  if (problem) return rejected(state, problem);
  const usedUp = held.remainingUses <= 1;
  const used = withHand(
    state,
    usedUp
      ? hand.filter((_, i) => i !== index)
      : hand.map((h, i) => (i === index ? { ...h, remainingUses: h.remainingUses - 1 } : h)),
  );
  const effect = applyCardEffect(used, definition, { board, target: null, random });
  return {
    state: effect.state,
    events: [{ type: 'cardUsed', president, card: held.card, usedUp }, ...effect.events],
  };
}

/** いまの番の社長が、いまいる駅の持ち主のいない物件を、所持金の範囲で買う。割引の段階なら、割引の価格で買う。 */
function buyProperty(board: Board, state: GameState, id: PropertyId): Result {
  const president = state.currentIndex;
  const station = stationAt(board, currentPresident(state).position);
  const property = station?.properties.find((p) => p.id === id);
  if (!property) return rejected(state, 'notSoldHere');
  if (ownerOf(state, id) !== null) return rejected(state, 'alreadyOwned');
  const price = buyingPriceOf(state, property);
  const money = currentPresident(state).money - price;
  if (money < 0) return rejected(state, 'cannotAfford');
  const next: GameState = {
    ...state,
    presidents: state.presidents.map((p, i) => (i === president ? { ...p, money } : p)),
    owners: { ...state.owners, [id]: president },
  };
  const events: GameEvent[] = [
    { type: 'propertyBought', president, property: id, price, money },
  ];
  if (monopolistOf(board, next, station!.id) === president) {
    events.push({ type: 'monopolyAchieved', president, station: station!.id });
  }
  return { state: next, events };
}

/** 決算: 全社長が、所有物件の収益を受け取る。 */
function holdSettlement(board: Board, state: GameState): Result {
  const incomes = state.presidents.map((_, president) => settlementIncome(board, state, president));
  const settled: GameState = {
    ...state,
    presidents: state.presidents.map((p, i) => ({ ...p, money: p.money + incomes[i]! })),
  };
  const results = standings(board, settled).map((standing) => ({
    ...standing,
    income: incomes[standing.president]!,
  }));
  return {
    state: settled,
    events: [{ type: 'settlementHeld', year: calendar(state).year, results }],
  };
}

/** マスが駅なら、その駅。 */
function stationAt(board: Board, id: SquareId): StationSquare | undefined {
  const square = board.squares.find((s) => s.id === id);
  return square?.kind === 'station' ? square : undefined;
}

/** いまの年の援助金の基準額(円)。 */
function rewardBaseNow(state: GameState): number {
  return destinationRewardBase(calendar(state).year);
}

/** 金額の10万円未満を四捨五入する。 */
function roundMoney(amount: number): number {
  return Math.round(amount / MONEY_UNIT) * MONEY_UNIT;
}

/** 金額に年数の補正値を掛け、10万円未満を四捨五入する。 */
function adjustForYear(board: Board, state: GameState, amount: number): number {
  return roundMoney(amount * yearMultiplier(board, state));
}

/** 社長(省くと、いまの番の社長)の所持金を amount だけ増減する(減らすときは負)。 */
function changeMoney(
  state: GameState,
  cause: MoneyCause,
  amount: number,
  president = state.currentIndex,
): Result {
  const money = state.presidents[president]!.money + amount;
  return {
    state: {
      ...state,
      presidents: state.presidents.map((p, i) => (i === president ? { ...p, money } : p)),
    },
    events: [{ type: 'moneyChanged', president, cause, amount, money }],
  };
}

/** いまの番の社長が、カードマスで抽選したカードを1枚手に入れる。 */
function gainCard(board: Board, state: GameState, random: RandomSource): Result {
  const drawn = drawCard(board, random, state.rngState);
  if (!drawn.held) return { state, events: [] };
  return {
    state: withHand({ ...state, rngState: drawn.rngState }, [
      ...currentPresident(state).hand,
      drawn.held,
    ]),
    events: [{ type: 'cardGained', president: state.currentIndex, card: drawn.held.card }],
  };
}

/**
 * いまの番の社長が止まったマスの効果。
 * プラスマスは所持金が増え、マイナスマスは減る。
 * 金額は、その月の候補(squareAmountCandidates)から抽選する。
 * カードマスは、カードが1枚手に入る。
 */
function landOnSquare(board: Board, state: GameState, random: RandomSource): Result {
  const square = board.squares.find((s) => s.id === currentPresident(state).position);
  if (square?.kind === 'card') return gainCard(board, state, random);
  if (square?.kind !== 'plus' && square?.kind !== 'minus') return { state, events: [] };
  const kind = square.kind;
  const candidates = squareAmountCandidates(board, state, kind);
  const drawn = pickOne(candidates, random, state.rngState);
  const boost = drawBoost(board, state, kind, random, drawn.rngState);
  const size = drawn.item * boost.factor;
  const drawnState = { ...state, rngState: boost.rngState };
  const changed =
    kind === 'plus' ? changeMoney(drawnState, 'plusSquare', size) : changeMoney(drawnState, 'minusSquare', -size);
  if (boost.factor === 1) return changed;
  const boosted: GameEvent = {
    type: 'squareAmountBoosted',
    president: state.currentIndex,
    kind,
    amount: drawn.item,
    factor: boost.factor,
  };
  return { state: changed.state, events: [boosted, ...changed.events] };
}

/**
 * プラスマス・マイナスマスの金額の当たりを抽選し、倍率を返す。当たらなければ 1。
 * 当たりのない月・年数では、乱数を使わない。
 */
function drawBoost(
  board: Board,
  state: GameState,
  kind: AmountSquareKind,
  random: RandomSource,
  rngState: number,
): { factor: number; rngState: number } {
  const boost = board.squareAmounts.boosts?.[kind];
  const { year, month } = calendar(state);
  if (!boost || year > boost.untilYear || !boost.months.includes(month)) return { factor: 1, rngState };
  const hit = random.next(rngState);
  if (hit.value >= boost.chance) return { factor: 1, rngState: hit.state };
  const factor = pickOne(boost.factors, random, hit.state);
  return { factor: factor.item, rngState: factor.rngState };
}

/** いまの番の社長が、目的地に止まっているか。次の目的地を抽選するまでは、到着した社長だけが当てはまる。 */
function isAtDestination(state: GameState): boolean {
  return currentPresident(state).position === state.destination;
}

/**
 * 社長(省くと、いまの番の社長)が止まったマスが目的地なら、到着になり、
 * 援助金(基準額に年数の補正値を掛けた額)を受け取る。
 * 到着した時点で、到着された目的地から最も遠い社長に、コボルトが付く。
 */
function arriveAtDestination(
  board: Board,
  state: GameState,
  random: RandomSource,
  president = state.currentIndex,
): Result {
  if (state.presidents[president]!.position !== state.destination) return { state, events: [] };
  const reward = adjustForYear(board, state, rewardBaseNow(state));
  const rewarded = changeMoney(state, 'destinationReward', reward, president);
  const streaked = continueArrivalStreak(rewarded.state, president, reward);
  const attached = attachToFarthest(board, streaked.state, president, random);
  return {
    state: attached.state,
    events: [
      { type: 'destinationReached', president, destination: state.destination },
      ...rewarded.events,
      ...streaked.events,
      ...attached.events,
    ],
  };
}

/**
 * 到着した社長の連続到着を数える。続けて2回目以降なら、援助金(reward)に回数に応じた割合を掛けた
 * 連続到着ボーナス(10万円未満を四捨五入)を渡す。
 */
function continueArrivalStreak(state: GameState, president: number, reward: number): Result {
  const previous = state.arrivalStreak;
  const count = previous?.president === president ? previous.count + 1 : 1;
  const counted: GameState = { ...state, arrivalStreak: { president, count } };
  if (count < 2) return { state: counted, events: [] };
  const bonus = roundMoney(reward * arrivalStreakBonusRate(count));
  const paid = changeMoney(counted, 'arrivalStreakBonus', bonus, president);
  return {
    state: paid.state,
    events: [{ type: 'arrivalStreakContinued', president, count }, ...paid.events],
  };
}

/** いまの番の社長が目的地に着いていたら、次の目的地を抽選する。 */
function chooseNextDestination(board: Board, state: GameState, random: RandomSource): Result {
  return isAtDestination(state) ? drawNextDestination(board, state, random) : { state, events: [] };
}

/** 到着した目的地を除く全駅から、次の目的地を抽選する。 */
function drawNextDestination(board: Board, state: GameState, random: RandomSource): Result {
  const next = drawDestination(board, state.destination, random, state.rngState);
  return {
    state: { ...state, rngState: next.rngState, destination: next.id },
    events: [{ type: 'destinationChosen', destination: next.id }],
  };
}

/**
 * いまの番を終えて、次に行動できる社長の番にする。
 * 番を終えた社長にコボルトが付いていれば、悪さが1つ起きる(休みで番が飛ばされたときも起きる)。
 * 番を終えた社長が徐行なら、残りの月数を1つ減らす(休みで番が飛ばされたときも、月が過ぎたものとして減らす)。
 * 休みの社長は、番が来ても行動できず、休みの残りの月数が1つ減って、番が飛ばされる。
 */
function endTurn(board: Board, state: GameState, random: RandomSource): Result {
  const mischief = doMischief(board, state, random);
  const advanced = advanceTurn(board, passSlowMonth(mischief.state), random);
  const events = [...mischief.events, ...advanced.events];
  const president = advanced.state.currentIndex;
  const { restMonths } = currentPresident(advanced.state);
  if (isOver(advanced.state)) return { state: advanced.state, events };
  const started = { state: advanced.state, events };
  if (restMonths <= 0) {
    // 通れない区間に阻まれた社長は、その月は休み。休みの月数は変えずに、番を飛ばす。
    if (!isBlocked(board, advanced.state)) return started;
    return skipTurn(board, started, advanced.state, { type: 'turnBlocked', president }, random);
  }
  const remaining = restMonths - 1;
  const rested: GameState = {
    ...advanced.state,
    presidents: advanced.state.presidents.map((p, i) => (i === president ? { ...p, restMonths: remaining } : p)),
  };
  return skipTurn(board, started, rested, { type: 'turnSkipped', president, remaining }, random);
}

/**
 * 番が始まったところ(started。最後の出来事は turnStarted)で、その番を飛ばす。
 * 番が始まった出来事の代わりに skipped を返し、state から続けて番を終える。
 */
function skipTurn(board: Board, started: Result, state: GameState, skipped: GameEvent, random: RandomSource): Result {
  const passed = endTurn(board, state, random);
  return { state: passed.state, events: [...started.events.slice(0, -1), skipped, ...passed.events] };
}

/**
 * いまの番の社長が、通れない区間に阻まれて、いる駅から出られないか(出る区間がすべて通れない)。
 * 通れない区間の途中にいる社長は、どちら向きにも進めるので、当てはまらない。
 */
function isBlocked(board: Board, state: GameState): boolean {
  if (state.closedSections.length === 0) return false;
  return passableNeighborsOf(board, state, currentPresident(state).position).length === 0;
}

/** いまの番の社長が徐行なら、残りの月数を1つ減らす。0 になったら、もとに戻る。 */
function passSlowMonth(state: GameState): GameState {
  const president = state.currentIndex;
  const { slow } = currentPresident(state);
  if (!slow) return state;
  const next = slow.months > 1 ? { ...slow, months: slow.months - 1 } : null;
  return {
    ...state,
    presidents: state.presidents.map((p, i) => (i === president ? { ...p, slow: next } : p)),
  };
}

/**
 * 番を次の社長へ移す。全社長が行動し終えていたら月を進める。
 * 3月の終わりには決算を行い、設定した年数の3月が終わっていたらゲームを終える。
 * 新しい月の初めには、前の月に通れなかった区間を元に戻し、その月のランダムイベントを抽選する
 * (1年目の4月は、月の変わり目がないので抽選しない)。
 * ゲームが終わらなければ、最後の出来事は turnStarted。
 */
function advanceTurn(board: Board, state: GameState, random: RandomSource): Result {
  const awaitingRoll: Turn = { phase: 'awaitingRoll' };
  if (state.currentIndex + 1 < state.presidents.length) {
    const currentIndex = state.currentIndex + 1;
    return {
      state: { ...state, currentIndex, turn: awaitingRoll },
      events: [{ type: 'turnStarted', president: currentIndex }],
    };
  }
  const settled =
    calendar(state).month === SETTLEMENT_MONTH
      ? holdSettlement(board, state)
      : { state, events: [] };
  if (state.elapsedMonths + 1 >= state.years * MONTHS_PER_YEAR) {
    return {
      state: { ...settled.state, turn: { phase: 'gameOver' } },
      events: [...settled.events, { type: 'gameEnded' }],
    };
  }
  const next: GameState = {
    ...settled.state,
    elapsedMonths: state.elapsedMonths + 1,
    currentIndex: 0,
    turn: awaitingRoll,
    closedSections: [],
  };
  const { year, month } = calendar(next);
  const revised: GameEvent[] =
    month === FIRST_MONTH && TIMETABLE_REVISION_YEARS.includes(year)
      ? [{ type: 'timetableRevised', year, factor: shopPriceFactor(next) }]
      : [];
  const stocked = drawShopLineups(board, random, next.rngState);
  const happened = drawMonthlyEvent(
    board,
    { ...next, shopLineups: stocked.lineups, rngState: stocked.rngState },
    random,
  );
  return {
    state: happened.state,
    events: [
      ...settled.events,
      { type: 'monthStarted', year, month },
      ...revised,
      ...happened.events,
      { type: 'turnStarted', president: next.currentIndex },
    ],
  };
}
