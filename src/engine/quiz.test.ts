import { describe, expect, it } from 'vitest';
import type { Board, Quiz, Square, StationInfo } from '../board/types';
import {
  CPU_LEVELS,
  CPU_QUIZ_ACCURACY,
  type Command,
  type GameSetup,
  type GameState,
} from './engine';
import {
  board,
  confirm,
  diceSequence,
  newGame,
  play,
  roll,
  step,
  twoPresidents,
  valueSequence,
} from './testing';

const MAN = 10_000;

const info: StationInfo = {
  population: 1_000_000,
  description: '川の町。',
  history: '昔、橋がかかった。',
  source: 'https://example.org/town',
};

/** 正解が answer 番目の選択肢のクイズ。 */
const quiz = (answer: number): Quiz => ({
  question: `問${answer}`,
  choices: ['あ', 'い', 'う', 'え'],
  answer,
  topic: 'history',
  source: 'https://example.org/quiz',
});

/**
 * テスト用の盤面(A - B - C - D と、環状の B - E - F - B)の駅 B と C に、解説とクイズ3問を付けたもの。
 * B のクイズの正解は、問0が0番目、問1が1番目、問2が2番目の選択肢。B には物件が1件ある。
 */
const quizBoard: Board = {
  ...board,
  squares: board.squares.map((s): Square => {
    if (s.kind !== 'station' || (s.id !== 'B' && s.id !== 'C')) return s;
    const properties =
      s.id === 'B'
        ? [
            {
              id: 'b1',
              name: 'パン屋',
              industry: 'food' as const,
              price: 1000 * MAN,
              ratePercent: 10,
              description: 'パンを売る。',
              source: 'https://example.org/bakery',
            },
          ]
        : [];
    return { ...s, info, quizzes: [quiz(0), quiz(1), quiz(2)], properties };
  }),
};

const answer = (choice: number): Command => ({ type: 'answerQuiz', choice });

/** 目的地が destination の、人間2人のゲーム。setup を渡すと、その設定で始める。 */
const game = (destination = 'Z', setup: GameSetup = twoPresidents): GameState => ({
  ...newGame(setup, 0, quizBoard),
  destination,
});

/** 出目1で A から B へ進んで止まる。values は、出目のあとに使う乱数の値。 */
const stopAtB = (values: number[], from: GameState = game(), more: Command[] = []) =>
  play(valueSequence(0, ...values), [roll, step('B'), confirm, ...more], from, quizBoard);

describe('駅の解説', () => {
  it('社長が駅に初めて止まると、解説を表示する出来事が返り、訪れた駅として記録される', () => {
    const { state, events } = stopAtB([0.9]);
    expect(events).toContainEqual({ type: 'stationIntroduced', president: 0, station: 'B' });
    expect(state.presidents[0]!.visited).toEqual(['B']);
    expect(state.presidents[1]!.visited).toEqual([]);
  });

  it('2回目以降に止まったときは、解説を表示する出来事は返らない', () => {
    // 出目はいつも1。クイズはオフにして、出題の乱数を使わない。
    const { state, events } = play(
      diceSequence(1),
      [
        roll, step('B'), confirm, { type: 'finishBuying' },
        roll, step('B'), confirm, { type: 'finishBuying' },
        roll, step('C'), confirm,
        roll, step('C'), confirm,
        // 社長0が、もう一度 B に止まる。
        roll, step('B'), confirm,
      ],
      game('Z', { ...twoPresidents, quiz: false }),
      quizBoard,
    );
    const introduced = events.filter((e) => e.type === 'stationIntroduced');
    expect(introduced).toEqual([
      { type: 'stationIntroduced', president: 0, station: 'B' },
      { type: 'stationIntroduced', president: 1, station: 'B' },
      { type: 'stationIntroduced', president: 0, station: 'C' },
      { type: 'stationIntroduced', president: 1, station: 'C' },
    ]);
    expect(state.presidents[0]!.visited).toEqual(['B', 'C']);
  });

  it('解説のない駅では、訪れた駅として記録するが、解説を表示する出来事は返らない', () => {
    const { state, events } = play(valueSequence(0), [roll, step('B'), confirm], newGame());
    expect(events.some((e) => e.type === 'stationIntroduced')).toBe(false);
    expect(state.presidents[0]!.visited).toEqual(['B']);
  });

  it('駅以外のマスは、訪れた駅として数えない', () => {
    const plain: Board = {
      ...quizBoard,
      squares: quizBoard.squares.map((s) => (s.id === 'B' ? { id: 'B', kind: 'plus', lat: 0, lon: 0 } : s)),
    };
    const { state } = play(valueSequence(0), [roll, step('B'), confirm], newGame(twoPresidents, 0, plain), plain);
    expect(state.presidents[0]!.visited).toEqual([]);
  });
});

describe('駅に止まったときのクイズ', () => {
  it('50%の確率で出題され、その駅の問題に答える段階になる', () => {
    const asked = stopAtB([0.49, 0.5]);
    expect(asked.events).toContainEqual({
      type: 'quizAsked',
      president: 0,
      station: 'B',
      quiz: 1,
      atDestination: false,
    });
    expect(asked.state.turn).toEqual({ phase: 'quiz', station: 'B', quiz: 1, atDestination: false });

    const skipped = stopAtB([0.5]);
    expect(skipped.events.some((e) => e.type === 'quizAsked')).toBe(false);
    expect(skipped.state.turn.phase).toBe('buying');
  });

  it('問題は、その駅の3問からランダムに1問を選ぶ', () => {
    const drawn = [0, 0.34, 0.99].map((value) => stopAtB([0, value]).state.turn);
    expect(drawn.map((turn) => (turn.phase === 'quiz' ? turn.quiz : null))).toEqual([0, 1, 2]);
  });

  it('解説は、クイズより先に返る', () => {
    const types = stopAtB([0, 0]).events.map((e) => e.type);
    expect(types.indexOf('stationIntroduced')).toBeLessThan(types.indexOf('quizAsked'));
  });

  it('正解すると、援助金基準額の約5%の賞金を受け取り、その駅の物件を買う段階になる', () => {
    const { state, events } = stopAtB([0, 0.5], game(), [answer(1)]);
    expect(events).toContainEqual({
      type: 'quizAnswered',
      president: 0,
      station: 'B',
      quiz: 1,
      choice: 1,
      correct: true,
      atDestination: false,
    });
    // 1億1250万円の5% = 562万5000円で、10万円未満を四捨五入して 560万円。
    expect(events).toContainEqual({
      type: 'moneyChanged',
      president: 0,
      cause: 'quizPrize',
      amount: 560 * MAN,
      money: 1560 * MAN,
    });
    expect(events.at(-1)).toEqual({ type: 'propertiesOffered', president: 0, station: 'B' });
    expect(state.turn.phase).toBe('buying');
  });

  it('賞金には年数の補正値を掛ける', () => {
    const growing: Board = { ...quizBoard, squareAmounts: { ...quizBoard.squareAmounts, yearlyGrowth: 0.5 } };
    // 2年目(補正値 1.5): 562万5000円 × 1.5 = 843万7500円で、840万円。
    const from = { ...newGame(twoPresidents, 0, growing), destination: 'Z', elapsedMonths: 12 };
    const { events } = play(valueSequence(0, 0, 0), [roll, step('B'), confirm, answer(0)], from, growing);
    expect(events).toContainEqual(
      expect.objectContaining({ type: 'moneyChanged', cause: 'quizPrize', amount: 840 * MAN }),
    );
  });

  it('不正解でも罰はなく、所持金は変わらない', () => {
    const { state, events } = stopAtB([0, 0.5], game(), [answer(3)]);
    expect(events).toContainEqual(
      expect.objectContaining({ type: 'quizAnswered', choice: 3, correct: false }),
    );
    expect(events.some((e) => e.type === 'moneyChanged')).toBe(false);
    expect(state.presidents[0]!.money).toBe(1000 * MAN);
    expect(state.turn.phase).toBe('buying');
  });

  it('出題と正解の数を、社長ごとに記録する', () => {
    const { state } = play(
      valueSequence(0, 0, 0),
      [roll, step('B'), confirm, answer(0), { type: 'finishBuying' }, roll, step('B'), confirm, answer(3)],
      game(),
      quizBoard,
    );
    expect(state.presidents.map((p) => [p.quizzesAsked, p.quizzesCorrect])).toEqual([
      [1, 1],
      [1, 0],
    ]);
  });

  it('答えるまでは、ほかのコマンドを受け付けない', () => {
    const { state } = stopAtB([0, 0]);
    for (const command of [roll, { type: 'finishBuying' } as Command, { type: 'buyProperties', properties: ['b1'] } as Command]) {
      expect(play(valueSequence(0), [command], state, quizBoard).events).toEqual([
        { type: 'commandRejected', reason: 'quizPending' },
      ]);
    }
  });

  it('選択肢にない番号の答えは受け付けない', () => {
    const { state } = stopAtB([0, 0]);
    for (const choice of [-1, 4, 1.5]) {
      expect(play(valueSequence(0), [answer(choice)], state, quizBoard).events).toEqual([
        { type: 'commandRejected', reason: 'noSuchChoice' },
      ]);
    }
  });

  it('出題されていないときは、答えを受け付けない', () => {
    expect(play(valueSequence(0), [answer(0)], game(), quizBoard).events).toEqual([
      { type: 'commandRejected', reason: 'notQuiz' },
    ]);
  });

  it('クイズのない駅では、出題せず、乱数も使わない', () => {
    const plainB: Board = {
      ...quizBoard,
      squares: quizBoard.squares.map((s) => (s.id === 'B' && s.kind === 'station' ? { ...s, quizzes: [] } : s)),
    };
    const from = { ...newGame(twoPresidents, 0, plainB), destination: 'Z' };
    const { state, events } = play(valueSequence(0), [roll, step('B'), confirm], from, plainB);
    expect(events.some((e) => e.type === 'quizAsked')).toBe(false);
    expect(state.rngState).toBe(1);
  });
});

describe('目的地でのクイズ', () => {
  it('目的地に着くと、必ず1問出題される', () => {
    const { state, events } = stopAtB([0.99], game('B'));
    expect(events).toContainEqual({
      type: 'quizAsked',
      president: 0,
      station: 'B',
      quiz: 2,
      atDestination: true,
    });
    expect(state.turn).toEqual({ phase: 'quiz', station: 'B', quiz: 2, atDestination: true });
  });

  it('援助金を受け取ったあとに出題される', () => {
    const types = stopAtB([0], game('B')).events.map((e) => e.type);
    expect(types.indexOf('destinationReached')).toBeLessThan(types.indexOf('quizAsked'));
  });

  it('正解すると、援助金が10%上乗せされる(10万円未満は四捨五入)', () => {
    // 1億1250万円の10% = 1125万円で、1130万円。
    const { events } = stopAtB([0], game('B'), [answer(0)]);
    expect(events).toContainEqual({
      type: 'moneyChanged',
      president: 0,
      cause: 'destinationQuizBonus',
      amount: 1130 * MAN,
      money: (1000 + 11250 + 1130) * MAN,
    });
    expect(events.some((e) => e.type === 'moneyChanged' && e.cause === 'quizPrize')).toBe(false);
  });

  it('不正解なら、上乗せはない', () => {
    const { state } = stopAtB([0], game('B'), [answer(1)]);
    expect(state.presidents[0]!.money).toBe((1000 + 11250) * MAN);
  });

  it('答えて物件の購入を終えてから、次の目的地を抽選する', () => {
    const { events } = stopAtB([0, 0, 0], game('B'), [answer(0), { type: 'finishBuying' }]);
    const types = events.map((e) => e.type);
    expect(types.indexOf('quizAnswered')).toBeLessThan(types.indexOf('destinationChosen'));
  });
});

describe('クイズをオフにした設定', () => {
  const off: GameSetup = { ...twoPresidents, quiz: false };

  it('駅に止まっても出題されず、乱数も使わない', () => {
    const { state, events } = stopAtB([0], game('Z', off));
    expect(events.some((e) => e.type === 'quizAsked' || e.type === 'quizAnswered')).toBe(false);
    expect(state.rngState).toBe(1);
  });

  it('目的地に着いても出題されず、援助金の上乗せもない', () => {
    const { state, events } = stopAtB([0, 0], game('B', off));
    expect(events.some((e) => e.type === 'quizAsked')).toBe(false);
    expect(state.turn.phase).toBe('buying');
    expect(state.presidents[0]!.money).toBe((1000 + 11250) * MAN);
  });

  it('解説は表示される', () => {
    expect(stopAtB([0], game('Z', off)).events).toContainEqual({
      type: 'stationIntroduced',
      president: 0,
      station: 'B',
    });
  });

  it('設定を省くと、クイズはオン', () => {
    expect(game().quiz).toBe(true);
    expect(game('Z', off).quiz).toBe(false);
  });
});

describe('CPU のクイズ', () => {
  /** 行動順で最初の社長が、つよい CPU のゲーム。 */
  const cpuGame = (destination = 'Z'): GameState => {
    const from = game(destination);
    return {
      ...from,
      presidents: from.presidents.map((p, i) => (i === 0 ? { ...p, cpu: 'strong' as const } : p)),
    };
  };

  it('出題せず、強さに応じた正答率で正否を決め、結果だけを返す', () => {
    // 出題(0.4)、問題(0 で問0)、正否(つよいの正答率 0.9 より小さければ正解)。
    const right = stopAtB([0.4, 0, 0.89], cpuGame());
    expect(right.events.some((e) => e.type === 'quizAsked')).toBe(false);
    expect(right.events).toContainEqual({
      type: 'quizAnswered',
      president: 0,
      station: 'B',
      quiz: 0,
      choice: null,
      correct: true,
      atDestination: false,
    });
    expect(right.events).toContainEqual(
      expect.objectContaining({ type: 'moneyChanged', cause: 'quizPrize', amount: 560 * MAN }),
    );
    expect(right.state.turn.phase).toBe('buying');

    const wrong = stopAtB([0.4, 0, 0.9], cpuGame());
    expect(wrong.events).toContainEqual(expect.objectContaining({ type: 'quizAnswered', correct: false }));
    expect(wrong.state.presidents[0]!.money).toBe(1000 * MAN);
  });

  it('目的地では必ず正否を決め、正解なら援助金が上乗せされる', () => {
    const { state } = stopAtB([0, 0], cpuGame('B'));
    expect(state.presidents[0]!.money).toBe((1000 + 11250 + 1130) * MAN);
    expect(state.presidents[0]!.quizzesAsked).toBe(1);
  });

  it('強いほど正答率が高い', () => {
    const [weak, normal, strong] = CPU_LEVELS.map((level) => CPU_QUIZ_ACCURACY[level]);
    expect(weak).toBeLessThan(normal!);
    expect(normal).toBeLessThan(strong!);
    expect(strong).toBeLessThanOrEqual(1);
    expect(weak).toBeGreaterThanOrEqual(0);
  });
});
