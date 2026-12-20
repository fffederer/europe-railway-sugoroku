import './style.css';
import { loadBundledBoard } from '../board/bundled';
import { applyEdits, loadEdits } from '../edit/edits';
import {
  neighborsOf,
  sectionSquares,
  type Board,
  type CardId,
  type PropertyId,
  type Square,
  type SquareId,
  type StationSquare,
} from '../board/types';
import { chooseCommand } from '../cpu/cpu';
import { cardDefinition, HAND_LIMIT } from '../engine/cards';
import {
  applyCommand,
  availableSteps,
  calendar,
  currentPresident,
  currentSquare,
  destinationQuizBonus,
  distanceToDestination,
  DESTINATION_QUIZ_BONUS_RATE,
  isOver,
  koboldOnTheWay,
  monopolistOf,
  quizPrize,
  remainingSteps,
  shortestSteps,
  squareAmountCandidates,
  standings,
  startGame,
  type Command,
  type GameEvent,
  type GameSetup,
  type GameState,
  type MovingTurn,
  type President,
  type RejectionReason,
  type Standing,
} from '../engine/engine';
import { mulberry32 } from '../engine/random';
import { applyRecorded, redrawn, stirred } from '../engine/redraw';
import { planRoutes, routeCommands, type Route, type RoutePlan, type Stop } from '../engine/route';
import {
  actionButton,
  assetsOverview,
  createAssetsDialog,
  createBuyingPrompt,
  createBuyingWindow,
  createSellingWindow,
  createSettlementDialog,
  dialog,
  element,
} from './assets';
import { colorCode } from './colors';
import { conditionLabels, KOBOLD_ICON } from './condition';
import { holdSpotlight, playCelebration, playRoulette, prefersReducedMotion, type Roulette } from './effects';
import { createDiscardDialog, createHandDialog } from './hand';
import { createHowToDialog } from './howto';
import { createHud, renderHud, tumbleDice } from './hud';
import {
  createQuizDialog,
  createQuizResultDialog,
  createStationInfoDialog,
  learningTable,
} from './learning';
import { drawTrainIcon } from './icons';
import { createInspectDialog } from './inspect';
import { createBoardMap, markTransform, svgElement, type BoardMap, type Point } from './map';
import { createShopWindow, createTimetableDialog } from './shop';
import { createRandomEventDialog, EVENT_ICON, eventDefinition } from './random-event';
import { balancePart, changePart, renderMessage, type Message } from './message';
import { formatMoney, moneyElement } from './money';
import { clearSlot, loadSlots, saveGame, type SaveStorage } from '../save/save';
import { createSetupScreen, defaultSetup } from './setup';
import { createStartScreen } from './slots';
import { fitScreen } from './fit';
import { createUpdater, type Updater } from './update';
import { registerSW } from 'virtual:pwa-register';

const REJECTION_MESSAGES: Record<RejectionReason, string> = {
  alreadyRolled: 'サイコロはもう振っています。',
  cardUsedThisMonth: 'この月は、もうカードを使っています。',
  noSuchCard: 'そのカードは、手札にありません。',
  targetRequired: 'カードを使う相手の社長を選んでください。',
  invalidTarget: 'その社長には、カードを使えません。',
  noDebt: '借金がないときは、このカードを使えません。',
  noKobold: 'コボルトが付いていないときは、このカードを使えません。',
  discarding: '先に、捨てるカードを選んでください。',
  notDiscarding: 'いまはカードを捨てられません。',
  shopping: '先に、カード売り場を出てください。',
  notShopping: 'いまはカード売り場にいません。',
  notSoldAtShop: 'そのカードは、この売り場に置いていません。',
  notSellable: 'そのカードは、売り場で売れません。',
  handFull: '手札がいっぱいです。代わりに捨てるカードを選んでください。',
  notAtStation: 'このカードは、駅にいるときだけ使えます。',
  nothingToBuy: 'この駅には、持ち主のいない物件がありません。',
  discountLimit: '割引で買える件数を超えています。選び直してください。',
  notRolled: '先にサイコロを振ってください。',
  notAdjacent: 'そのマスへは路線がつながっていません。',
  sectionClosed: 'その区間は、ランダムイベントで今月は通れません。',
  noStepsRemaining: '歩数を使い切りました。確定するか、来た道を戻ってやり直せます。',
  stepsRemaining: '歩数が残っています。出目の数だけ進んでください。',
  buying: '先に物件の購入を終えてください。',
  notBuying: 'いまは物件を買えません。',
  nothingSelected: '買う物件を選んでください。',
  notSoldHere: 'その物件は、この駅のものではありません。',
  alreadyOwned: 'その物件には、もう持ち主がいます。',
  cannotAfford: '所持金が足りません。',
  selling: '先に物件を売ってください。',
  notSelling: 'いまは物件を売れません。',
  notOwned: 'その物件は、所有していません。',
  tooManySelected: '所持金が 0円以上に戻る分より多く選んでいます。選び直してください。',
  quizPending: '先に、クイズに答えてください。',
  notQuiz: 'いまはクイズに答えられません。',
  noSuchChoice: 'その答えは、選択肢にありません。',
  gameOver: 'ゲームは終わっています。',
};

const KIND_NAMES: Record<Square['kind'], string> = {
  station: '駅',
  plus: 'プラスマス',
  minus: 'マイナスマス',
  card: 'カードマス',
};

const COMPASS = ['東', '南東', '南', '南西', '西', '北西', '北', '北東'] as const;

/**
 * 画面を表示領域に合わせる。スマホの横向きの画面では、PC と同じ画面構成を縮小して使う。
 * 表示領域の大きさが変わるたびに合わせ直す。
 */
function fitToViewport(root: HTMLElement): void {
  const fit = (): void => {
    const { scale, width, height } = fitScreen({ width: window.innerWidth, height: window.innerHeight });
    root.style.width = `${width}px`;
    root.style.height = `${height}px`;
    root.style.transform = scale === 1 ? '' : `scale(${scale})`;
  };
  window.addEventListener('resize', fit);
  fit();
}

/**
 * オフラインで動かすための Service Worker を登録する。
 * 新しい版が公開されていれば、オンラインで開いたときに読み込み、開始画面か設定画面にいるときに切り替える。
 * 切り替える時を決める Updater を返す。
 */
function registerOffline(): Updater {
  const updater = createUpdater(() => void applyUpdate(true));
  const applyUpdate = registerSW({ onNeedRefresh: () => updater.ready() });
  return updater;
}

/**
 * ブラウザ内の保存領域。保存領域が使えないブラウザでは、触れるたびに例外になるので、
 * 使うときに初めて触れる(例外は、セーブのモジュールが受け止める)。
 */
const browserStorage: SaveStorage = {
  getItem: (key) => window.localStorage.getItem(key),
  setItem: (key, value) => window.localStorage.setItem(key, value),
  removeItem: (key) => window.localStorage.removeItem(key),
};

const SAVE_FAILED_MESSAGE =
  '自動保存ができませんでした。このまま遊べますが、画面を閉じると続きから再開できません。';

function start(root: HTMLElement, updater: Updater, storage: SaveStorage): void {
  let board: Board;
  try {
    // 編集画面で直したクイズ(ブラウザ内の編集結果)を、同梱の盤面に反映する。読めなければ同梱のまま。
    const bundled = loadBundledBoard();
    board = applyEdits(bundled, loadEdits(storage, bundled).edits);
  } catch (error) {
    root.textContent = error instanceof Error ? error.message : String(error);
    return;
  }

  const squaresById = new Map(board.squares.map((s) => [s.id, s]));
  const squareName = (id: SquareId): string => {
    const square = squaresById.get(id);
    if (!square) return id;
    // 英語名を併記するのは地図の上の駅名だけで、ほかはカタカナ名だけを出す。
    return square.kind === 'station' ? square.nameKana : KIND_NAMES[square.kind];
  };

  const propertyNames = new Map(
    board.squares.flatMap((s) =>
      s.kind === 'station' ? s.properties.map((p) => [p.id, p.name] as const) : [],
    ),
  );
  const names: Names = {
    square: squareName,
    property: (id) => propertyNames.get(id) ?? id,
    card: (id) => cardDefinition(board, id)?.name ?? id,
    isPass: (id) => cardDefinition(board, id)?.uses !== undefined,
    event: (id) => eventDefinition(board, id)?.name ?? id,
  };

  // 地図は最初のゲームで作り、以後のゲームでも使い回す。
  let map: BoardMap | null = null;
  let lastSetup = defaultSetup();

  /** 開始画面。保存枠を選んで、新しく始めるか、続きから再開する。 */
  const showStart = (): void => {
    root.replaceChildren(
      createStartScreen(loadSlots(storage, board), {
        startNew: showSetup,
        resume: (slot, saved) => showGame(slot, { saved }),
        changeYears: (slot, changed) => {
          saveGame(storage, slot, changed, Date.now());
          showStart();
        },
        clear: (slot) => {
          clearSlot(storage, slot);
          showStart();
        },
        showHowTo: () => {
          const howTo = createHowToDialog(() => howTo.remove());
          root.append(howTo);
          howTo.querySelector<HTMLElement>('button.primary')?.focus();
        },
      }),
    );
    updater.setPlaying(false);
  };

  /** 設定画面。保存枠 slot で始める、新しいゲームの設定を決める。 */
  const showSetup = (slot: number): void => {
    root.replaceChildren(
      createSetupScreen(
        lastSetup,
        squareName(board.startStationId),
        `保存枠 ${slot + 1}`,
        (setup) => showGame(slot, { setup }),
        showStart,
      ),
    );
    updater.setPlaying(false);
  };

  /**
   * ゲームの画面。保存枠 slot に自動保存しながら遊ぶ。
   * from は、新しいゲームの設定(setup)か、保存枠から読み込んだ、続きから再開するゲーム状態(saved)。
   */
  const showGame = (slot: number, from: { setup: GameSetup } | { saved: GameState }): void => {
    updater.setPlaying(true);
    if ('setup' in from) lastSetup = from.setup;
    map ??= createBoardMap(board);
    const gameMap = map;
    const panel = document.createElement('aside');
    panel.className = 'panel';
    // 右の欄のうち、状態が変わるたびに描き直す部分と、描き直さない末尾のボタン。
    // 描き直す部分に早送りのボタンを置くと、早送りの間は押している途中で作り直されて、押せないことがある。
    const panelBody = document.createElement('div');
    const footer = document.createElement('div');
    footer.className = 'panel-footer';
    panel.append(panelBody, footer);
    const mapArea = document.createElement('main');
    mapArea.className = 'map-area';
    const hud = createHud();
    mapArea.append(gameMap.svg, hud, gameMap.overviewButton);
    root.replaceChildren(mapArea, panel);

    let state =
      'saved' in from ? from.saved : startGame(board, from.setup, mulberry32, entropy());
    /** いまの状態を保存枠に保存する。保存できたかを返す。番の初めか、ゲームが終わったときに呼ぶ。 */
    const autosave = (): boolean => saveGame(storage, slot, state, Date.now());
    let message: Message = [];
    /** 目的地の候補の駅名。excluded(いまの目的地か、開始駅)は候補にならない。 */
    const candidateNames = (excluded: SquareId): string[] =>
      board.squares.filter((s) => s.kind === 'station' && s.id !== excluded).map((s) => squareName(s.id));
    // 地図の上のメッセージ欄は、メッセージが変わってから次の操作(1歩進むなど)が始まるまで出す。
    let messageOnMap = true;

    // 演出と案内の間は、操作を受け付けない。
    let busy = false;
    // メッセージ欄を押して次の1枚へ進めるのを待っている間の、次へ進める関数。待っていなければ null。
    let noticeWait: (() => void) | null = null;
    /**
     * まだ見せていない出来事を隠すための、描くときだけ state に重ねる値。エンジンの返した新しい状態をそのまま描くと、
     * あとで発表するもの(次の目的地、決算の収益、次の社長の番など)が先に見えてしまう。
     */
    let veil: Partial<GameState> = {};
    /**
     * コボルトが移ったことの文章で、まだ出していないもの。止まったマスでのこと(クイズ・物件の購入・売り場など)が
     * 済んで番が終わるところか、目的地に着いたときは次の目的地を発表したあとで出す。
     * hidden は、出すまで地図に描いておく、移る前に付いていた社長(隠さないなら undefined)。
     */
    const koboldNews: { pages: Message[]; hidden: number | null | undefined } = { pages: [], hidden: undefined };
    // 決まった目的地や、カードの効果で移動した社長を見せている間は、そのマスを地図の中心にする。
    let spotlight: SquareId | null = null;
    // カードの効果で移動した社長を見せている間は、地図の上の札が知らせるので、メッセージ欄を出さない。
    let warping = false;
    // 駅に着いた番の社長には、物件を買う窓の前に、買うかどうかを尋ねる
    // (サイコロで止まったときも、カードの効果で移動したときも)。割引のカードで開く窓の前には尋ねない。
    let askBeforeBuying = false;
    /**
     * 地図のマスを押したときの働き。move は隣のマスへ進む・戻る、stops は止まれるマスまで進む、inspect は駅を調べる。
     * 番が終わると move に戻す。
     */
    let mapMode: MapMode = 'move';
    // 調べている駅。閉じるまで窓で出す。
    let inspected: StationSquare | null = null;

    /** ゲームの画面を離れたあとは、演出の続きを進めない(別のゲームの保存枠に触れないように)。 */
    const alive = (): Promise<void> => (mapArea.isConnected ? Promise.resolve() : new Promise(() => {}));
    const pause = async (milliseconds: number): Promise<void> => {
      await new Promise((resolve) => window.setTimeout(resolve, milliseconds));
      await alive();
    };
    /** 見せたいものを出したまま待つ。押すと先へ進める。 */
    const hold = async (milliseconds: number): Promise<void> => {
      await new Promise<void>((resolve) => holdSpotlight(mapArea, milliseconds, resolve));
      await alive();
    };
    /** 押されるまで回るルーレット。押した瞬間に decide で結果を決める。 */
    const spinRoulette = async (roulette: Roulette, decide: () => string): Promise<void> => {
      await new Promise<void>((resolve) => playRoulette(mapArea, roulette, decide, resolve));
      await alive();
    };
    /** いまの1枚を出したまま、メッセージ欄が押されるのを待つ。auto なら少し待って進む。 */
    const waitForClick = async (auto: boolean): Promise<void> => {
      await new Promise<void>((resolve) => {
        let timer: number | null = null;
        const next = (): void => {
          if (noticeWait !== next) return;
          if (timer !== null) window.clearTimeout(timer);
          noticeWait = null;
          resolve();
        };
        noticeWait = next;
        render();
        if (auto) {
          timer = window.setTimeout(next, fastForward ? NOTICE_FAST_MILLISECONDS : CPU_ACTION_MILLISECONDS);
        }
      });
      await alive();
    };
    /**
     * いまの状態を描く。地図の中心が遠くへ移るときは、酔わないよう、すべらせずに、地図を暗くしている間に移す。
     * 早送りの間と、動きを減らす設定では、暗くせずに移す。
     */
    const reveal = async (): Promise<void> => {
      if (!centerJumps() || (fastForward && cpuTurn()) || prefersReducedMotion()) {
        render();
        return;
      }
      const curtain = document.createElement('div');
      curtain.className = 'map-curtain';
      mapArea.append(curtain);
      await pause(CURTAIN_MILLISECONDS);
      render();
      curtain.classList.add('is-lifting');
      await pause(CURTAIN_MILLISECONDS);
      curtain.remove();
    };
    // 演出の途中で開いた窓を閉じたときに、続きを進める関数。
    let dialogWait: (() => void) | null = null;
    /** 窓を出し、閉じられるのを待つ。出す窓は、呼ぶ前に変数(settlement など)に入れておく。 */
    const dialogClosed = async (): Promise<void> => {
      const closed = new Promise<void>((resolve) => (dialogWait = resolve));
      await reveal();
      await closed;
      await alive();
    };
    /** 窓を閉じたあとの処理。演出の途中なら続きを進め、そうでなければ描き直す。 */
    const afterDialog = (): void => {
      const next = dialogWait;
      dialogWait = null;
      render();
      next?.();
    };

    /** 目的地をルーレットで決め、その駅を地図に出して、旗を立てて見せる。decide は、押した瞬間に目的地を決める。 */
    const announceDestination = async (
      heading: string,
      excluded: SquareId,
      auto: boolean,
      decide: () => void,
    ): Promise<void> => {
      await spinRoulette(
        { kind: 'destination', heading, candidates: candidateNames(excluded), result: 'に決定！', auto },
        () => {
          decide();
          return squareName(state.destination);
        },
      );
      spotlight = state.destination;
      await reveal();
      gameMap.overlay.querySelector('.destination-marker')?.classList.add('is-planting');
      await hold(DESTINATION_SPOTLIGHT_MILLISECONDS);
    };

    /**
     * カードの効果で移動した社長を、元の位置から着いたマスまで、ゆっくり追って見せ、輪と札で場所を示す。
     * before はこの社長が移動する前の、after は移動したところまでの、描く状態。
     */
    const showWarp = async (
      move: Extract<GameEvent, { type: 'presidentMoved' }>,
      before: GameState,
      after: GameState,
    ): Promise<void> => {
      const president = after.presidents[move.president]!;
      warping = true;
      veil = before;
      spotlight = move.from;
      await reveal();
      await hold(WARP_READY_MILLISECONDS);
      const from = gameMap.pointOf(move.from);
      const at = gameMap.pointOf(move.to);
      veil = after;
      spotlight = move.to;
      if (prefersReducedMotion()) render();
      else {
        const milliseconds = warpMilliseconds(Math.hypot(at.x - from.x, at.y - from.y));
        centerMap(move.to, milliseconds);
        render();
        // 飛ばされた社長の印も、地図と同じ速さで動かす(画面のまん中に見え続ける)。
        const token = gameMap.overlay.querySelector<SVGGElement>(`.president[data-color='${president.color}']`);
        const landed = token?.style.transform ?? '';
        const flight = token?.animate(
          [{ transform: landed.replace(AT_SQUARE, markTransform(from)) }, { transform: landed }],
          { duration: milliseconds, easing: 'ease-in-out' },
        );
        await hold(milliseconds);
        // 途中で押されたら、着いたところまで進める。
        flight?.finish();
        gameMap.centerOn(move.to, 0);
      }
      const marker = svgElement('g', { class: 'warp-marker' });
      marker.style.transform = markTransform(at);
      marker.style.setProperty('--president-color', colorCode(president.color));
      marker.append(
        svgElement('circle', { class: 'warp-ring', r: 20 }),
        svgElement('circle', { class: 'warp-ring warp-ring-late', r: 20 }),
      );
      gameMap.overlay.append(marker);
      const caption = document.createElement('p');
      caption.className = 'warp-caption';
      caption.setAttribute('role', 'status');
      caption.style.setProperty('--president-color', colorCode(president.color));
      const station = document.createElement('strong');
      station.textContent = `「${squareName(move.to)}」`;
      caption.append(colorChip(president), `${president.name}社長は `, station, ' へ！');
      mapArea.append(caption);
      await hold(WARP_SPOTLIGHT_MILLISECONDS);
      caption.remove();
      marker.remove();
      warping = false;
      spotlight = null;
    };
    // 決算の結果は、閉じるまで窓で出す。
    let settlement: Extract<GameEvent, { type: 'settlementHeld' }> | null = null;
    // ダイヤ改正の告知は、決算の窓のあとに、閉じるまで窓で出す。
    let revision: Extract<GameEvent, { type: 'timetableRevised' }> | null = null;
    // 月の初めに起きたランダムイベントは、ダイヤ改正の窓のあとに、閉じるまで窓で出す。
    let randomEvent: Extract<GameEvent, { type: 'randomEvent' }> | null = null;
    let assetsOpen = false;
    let handOpen = false;
    let howToOpen = false;
    // 人間の社長が初めて止まった駅の解説を、閉じるまで窓で出す。ボタンで開いた解説も、ここに入る。
    let stationInfo: StationSquare | null = null;
    // 人間の社長が答えたクイズの答え合わせを、閉じるまで窓で出す。reward は正解して受け取った額。
    let quizResult: { station: SquareId; quiz: number; choice: number; reward: number | null } | null = null;
    const stationOf = (id: SquareId): StationSquare | null => {
      const square = squaresById.get(id);
      return square?.kind === 'station' ? square : null;
    };
    const openHand = (): void => {
      handOpen = true;
      render();
    };

    /** いまが CPU の社長の番か。CPU の番は、画面からの操作を受け付けず、CPU の決めたコマンドで進める。 */
    const cpuTurn = (): boolean => !isOver(state) && currentPresident(state).cpu !== null;
    // CPU の番の早送り。間を詰め、演出を省く。
    let fastForward = false;
    // CPU の次のコマンドを待っているタイマー。
    let cpuTimer: number | null = null;
    const hasCpu = state.presidents.some((president) => president.cpu !== null);
    const fastState = document.createElement('span');
    fastState.className = 'fast-forward-state';
    // オンかオフかは aria-pressed で伝わる。
    fastState.setAttribute('aria-hidden', 'true');
    const showFastForward = (): void => {
      fastButton.classList.toggle('is-selected', fastForward);
      fastButton.setAttribute('aria-pressed', String(fastForward));
      fastState.textContent = fastForward ? 'オン' : 'オフ';
    };
    const fastButton = button('⏩ CPU の番を早送り', true, () => {
      fastForward = !fastForward;
      showFastForward();
      // 演出の途中では描き直さない(演出のあとで描く新しい状態が、先に見えてしまう)。次の1手から速さが変わる。
      if (busy) return;
      // 待っている途中の1手も、新しい速さで待ち直す。
      if (cpuTimer !== null) window.clearTimeout(cpuTimer);
      cpuTimer = null;
      render();
    });
    fastButton.className = 'fast-forward';
    fastButton.append(fastState);
    const restart = button('開始画面に戻る', true, () => {
      if (isOver(state)) showStart();
      else confirmQuit(showStart);
    });
    restart.classList.add('restart');
    // 早送りは一度オンにすれば続くので、欄の末尾に置く。CPU の社長がいるゲームでは、人間の番にも切り替えられる。
    // 地図の上には置かない(物件を買う窓や売り場の窓のボタンに重なり、窓を閉じられなくなる)。
    footer.append(fastButton, restart);

    /** 窓や演出を出している間は、CPU の番を進めない。 */
    const cpuPaused = (): boolean =>
      busy ||
      settlement !== null ||
      revision !== null ||
      randomEvent !== null ||
      spotlight !== null ||
      assetsOpen ||
      howToOpen ||
      stationInfo !== null ||
      quizResult !== null;

    /** CPU の番なら、次のコマンドを少し待ってから渡す。行動が見えるように、1手ずつ間を空ける。 */
    const scheduleCpu = (): void => {
      if (cpuTimer !== null || !cpuTurn() || cpuPaused()) return;
      const wait = fastForward
        ? CPU_FAST_MILLISECONDS
        : chooseCommand(board, state).type === 'step'
          ? CPU_STEP_MILLISECONDS
          : CPU_ACTION_MILLISECONDS;
      cpuTimer = window.setTimeout(() => {
        cpuTimer = null;
        // 待っている間に窓が開いていたら、閉じたときの描き直しで続きを進める。
        if (!mapArea.isConnected || cpuPaused() || !cpuTurn()) return;
        execute(chooseCommand(board, state));
      }, wait);
    };

    // 止まれるマスを押して経路を任せたときの、手で進めたところまでの経路の長さ(turn.path の先頭から何マス分か)。
    // 任せていなければ null。任せている間は、ここから先の行先を選び直せる。
    let routedFrom: number | null = null;
    let planned: { state: GameState; from: number | null; plan: RoutePlan } | null = null;
    /** いま選べる、止まれるマスと経路。探索は、状態が変わったときだけ行う。 */
    const currentPlan = (): RoutePlan => {
      if (planned?.state !== state || planned.from !== routedFrom) {
        planned = { state, from: routedFrom, plan: planRoutes(board, state, routedFrom ?? undefined) };
      }
      return planned.plan;
    };
    /** 経路を計画し始めるマス。経路を任せている間は、手で進めたところ。 */
    const planningSquare = (): SquareId =>
      state.turn.phase === 'moving' && routedFrom !== null
        ? (state.turn.path[routedFrom - 1] ?? currentSquare(state))
        : currentSquare(state);

    /** 止まれるマスまで、経路 route でまとめて進む。確定はしない。 */
    const takeRoute = (route: Route): void => {
      if (busy || cpuTurn() || state.turn.phase !== 'moving') return;
      const from = routedFrom ?? state.turn.path.length;
      let next = state;
      for (const command of routeCommands(state, route, from)) {
        const result = applyCommand(board, next, command, mulberry32);
        if (result.events.some((event) => event.type === 'commandRejected')) return;
        next = result.state;
      }
      state = next;
      routedFrom = from;
      message = [
        `「${squareName(currentSquare(state))}」まで進めます。止まるなら「ここに止まる」を、行先を変えるなら、ほかの止まれるマスを押してください。`,
      ];
      // 行先を見比べられるよう、地図の上のメッセージ欄は出さない(地図の札が「ここに止まる」を出す)。
      messageOnMap = false;
      render();
    };

    /** 同じマスに着く経路で、コボルトの付く社長が違うものがあるときに出す、結果の選択肢。 */
    const routeChoices = (): HTMLElement | null => {
      if (routedFrom === null || state.turn.phase !== 'moving') return null;
      const plan = currentPlan();
      const stop = plan.stops.find((s) => s.square === currentSquare(state));
      if (!stop || stop.routes.length < 2) return null;
      const mover = state.currentIndex;
      const chosen = koboldOnTheWay(state);
      const box = document.createElement('div');
      box.className = 'hud-route-choices';
      box.setAttribute('role', 'group');
      box.setAttribute('aria-label', 'コボルトをどうするか');
      const caption = document.createElement('span');
      caption.className = 'hud-route-caption';
      caption.textContent = `${KOBOLD_ICON} コボルト`;
      box.append(caption);
      for (const route of stop.routes) {
        const name = route.kobold === null ? '' : `${state.presidents[route.kobold]!.name}社長`;
        const label =
          route.kobold === mover
            ? plan.kobold === mover
              ? '自分に残す'
              : '自分が受け取る'
            : route.kobold === plan.kobold
              ? `${name}に付けたまま`
              : `${name}に移す`;
        const element = button(label, true, () => takeRoute(route));
        element.classList.add('hud-route-choice');
        if (route.kobold === chosen) {
          element.classList.add('is-selected');
          element.setAttribute('aria-pressed', 'true');
        }
        box.append(element);
      }
      return box;
    };

    /** 画面からの操作。CPU の番は受け付けない。 */
    const dispatch = (command: Command): void => {
      if (!cpuTurn()) execute(command);
    };

    /** コマンドをエンジンに渡し、起きた出来事を、順に、メッセージと演出で見せる。 */
    const execute = (command: Command): void => {
      if (busy) return;
      busy = true;
      // 手で操作したら、経路を任せた状態をやめる(止まれるマスは、いまいるマスから数え直す)。
      routedFrom = null;
      // 1歩ずつ進む間だけ、止まれるマスの表示を続ける。
      if (command.type !== 'step' || mapMode === 'inspect') mapMode = 'move';
      present(command).catch((error: unknown) => {
        // 演出が途中で止まっても、操作を続けられるようにする。
        busy = false;
        veil = {};
        spotlight = null;
        warping = false;
        render();
        throw error;
      });
    };

    const present = async (command: Command): Promise<void> => {
      const before = state;
      const byCpu = currentPresident(before).cpu !== null;
      // 早送りの間は、CPU の行動の演出を省いて、メッセージだけを出す。
      const quick = fastForward && byCpu;
      // 操作した時刻で、抽選の結果が変わるようにする。
      const base: GameState = { ...before, rngState: stirred(before.rngState, entropy()) };
      let outcome = applyRecorded(board, base, command, mulberry32);
      /** ルーレットやサイコロを止めた瞬間に、target の抽選だけを引き直す。 */
      const redraw = (isTarget: (event: GameEvent) => boolean): void => {
        outcome = redrawn(board, base, command, outcome, isTarget, mulberry32, stirred(base.rngState, entropy()));
        state = outcome.result.state;
      };
      const eventsNow = (): GameEvent[] => outcome.result.events;
      const last = <T extends GameEvent['type']>(type: T): Extract<GameEvent, { type: T }> | undefined =>
        eventsNow().findLast((event): event is Extract<GameEvent, { type: T }> => event.type === type);
      const has = (type: GameEvent['type']): boolean => eventsNow().some((event) => event.type === type);
      const moved = eventsNow().filter((event) => event.type === 'presidentMoved');

      /** もう見せたこと。まだのものは、veil で隠して描く。 */
      const seen = new Set<Hidden>();
      const veilOf = (): Partial<GameState> => {
        const hidden: Partial<GameState> = {};
        if (koboldNews.hidden !== undefined) hidden.kobold = koboldNews.hidden;
        if (has('destinationChosen') && !seen.has('destination')) hidden.destination = before.destination;
        if (!seen.has('turn') && (has('turnStarted') || isOver(state))) {
          hidden.currentIndex = before.currentIndex;
          hidden.turn = { phase: 'awaitingRoll' };
        }
        if (has('monthStarted') && !seen.has('month')) {
          hidden.elapsedMonths = before.elapsedMonths;
          hidden.closedSections = before.closedSections;
        } else if (has('randomEvent') && !seen.has('event')) hidden.closedSections = [];
        if (!seen.has('landing') && (has('cardGained') || eventsNow().some(isSquareMoney))) {
          // 止まったマスの金額とカードは、ルーレットが止まるまで見せない。
          hidden.presidents = state.presidents.map((p, i) => ({ ...before.presidents[i]!, position: p.position }));
          return hidden;
        }
        // まだ見せていない増減を、所持金から除く。
        const unseen = state.presidents.map(() => 0);
        for (const event of eventsNow()) {
          if (event.type === 'settlementHeld' && !seen.has('settlement')) {
            for (const { president, income } of event.results) unseen[president]! += income;
          } else if (event.type === 'randomEvent' && !seen.has('event')) {
            for (const { president, amount } of event.changes) unseen[president]! += amount;
          } else if (event.type === 'koboldMischief' && !seen.has('mischief')) {
            unseen[event.president]! += mischiefChange(event.outcome);
          }
        }
        if (unseen.some((amount) => amount !== 0)) {
          hidden.presidents = state.presidents.map((p, i) => ({ ...p, money: p.money - unseen[i]! }));
        }
        return hidden;
      };

      // 出している文章を、まだ読み終えていないか。次の文章や演出は、メッセージ欄が押されてから出す。
      let unread = false;
      const read = async (): Promise<void> => {
        if (!unread) return;
        // CPU の番から CPU の番へ続くときは、押さなくても、少し待って次へ進める。
        await waitForClick(byCpu && cpuTurn());
        unread = false;
      };
      /** いま組み立てている1枚と、それを出すときに見せること。 */
      const draft: { page: { text: Message; reveals: Hidden[] } | null } = { page: null };
      /**
       * 文章を足す。joined なら前の1枚に続け(ownLine なら行を改める)、そうでなければ新しい1枚にする。
       * reveals は、この文章を出すときに見せること。
       */
      const addPage = async (
        text: Message,
        { joined = false, ownLine = true, reveals = [] }: { joined?: boolean; ownLine?: boolean; reveals?: Hidden[] } = {},
      ): Promise<void> => {
        if (joined && draft.page) {
          draft.page.text.push(ownLine ? '\n' : ' ', ...text);
          draft.page.reveals.push(...reveals);
          return;
        }
        await flush();
        draft.page = { text: [...text], reveals: [...reveals] };
      };
      /** 組み立てた1枚を出す。 */
      const flush = async (): Promise<void> => {
        const { page } = draft;
        if (!page) return;
        draft.page = null;
        await read();
        for (const name of page.reveals) seen.add(name);
        message = page.text;
        messageOnMap = true;
        veil = veilOf();
        await reveal();
        unread = true;
      };
      const flushKobold = async (): Promise<void> => {
        const pages = koboldNews.pages.splice(0);
        for (const text of pages) {
          await flush();
          koboldNews.hidden = undefined;
          await addPage(text);
        }
        if (pages.length > 0) await flush();
      };

      const presidentName = (index: number): string => `${state.presidents[index]!.name}社長`;
      // 番が次の社長に移っていても、文章は、この番の社長のこととして書く。
      const describeNow = (event: GameEvent): Message | null =>
        describe(event, { ...state, currentIndex: before.currentIndex }, names);

      // サイコロ: 押されるまで転がし、止めた瞬間に出目を決める。
      const rolled = last('diceRolled');
      const tumbled = rolled !== undefined && !quick;
      if (tumbled) {
        const shown = { message, messageOnMap };
        const used = last('cardUsed');
        if (used) message = describe(used, before, names) ?? message;
        messageOnMap = used !== undefined;
        render();
        // 人間の番は、止める前なら、やめて振る前に戻れる(カードで振ったときは、カードも手札に戻る)。
        const stopped = await new Promise<boolean>((resolve) =>
          tumbleDice(
            hud,
            mapArea,
            rolled.faces.length,
            byCpu,
            () => resolve(true),
            byCpu ? undefined : () => resolve(false),
          ),
        );
        await alive();
        if (!stopped) {
          // コマンドを渡す前の状態のまま。何も起きなかったことにする。
          ({ message, messageOnMap } = shown);
          busy = false;
          render();
          return;
        }
        redraw((event) => event.type === 'diceRolled');
      }
      // 受け付けられなかったコマンドでは、状態は変わらない。
      state = has('commandRejected') ? before : outcome.result.state;

      // 目的地に着いてコボルトが付いたことは、文章を出すまで、地図でも見せない。
      if (eventsNow().some((event) => event.type === 'koboldMoved' && event.cause === 'farthest')) {
        koboldNews.hidden = before.kobold;
      }

      // カードの効果で移動した社長を、1人ずつ、着いたマスまで追って見せる。
      if (!quick && moved.length > 0) {
        let view = before;
        for (const move of moved) {
          const next: GameState = {
            ...view,
            presidents: view.presidents.map((p, i) => (i === move.president ? { ...p, position: move.to } : p)),
          };
          await showWarp(move, view, next);
          view = next;
        }
      }

      // プラスマス・マイナスマスの金額と、カードマスのカード: 止まるまで結果が分からないよう、止めてから新しい状態を描く。
      veil = veilOf();
      const landed = eventsNow().find(isSquareMoney);
      if (!quick && moved.length > 0) await reveal();
      if (landed && !quick) {
        const kind = landed.cause === 'plusSquare' ? 'plus' : 'minus';
        const label = (amount: number): string => `${kind === 'plus' ? '＋' : '－'}${formatMoney(amount)}`;
        await spinRoulette(
          {
            kind,
            heading: kind === 'plus' ? 'プラスマス！' : 'マイナスマス…',
            // 候補は、止まる前(コマンドを渡す前)の月と年数の補正値で決まる。
            candidates: [...new Set(squareAmountCandidates(board, before, kind).map(label))],
            result: kind === 'plus' ? 'を手に入れた！' : 'を失った…',
            auto: byCpu,
          },
          () => {
            redraw((event) => event.type === 'squareAmountBoosted' || isSquareMoney(event));
            // 当たりで何倍かになったときは、倍になる前の金額で止め、倍率はメッセージで知らせる。
            return label(last('squareAmountBoosted')?.amount ?? Math.abs(eventsNow().find(isSquareMoney)!.amount));
          },
        );
      }
      if (has('cardGained') && !quick) {
        await spinRoulette(
          {
            kind: 'card',
            heading: 'カードマス！',
            candidates: board.cards.filter((card) => card.weight > 0).map((card) => card.name),
            result: 'を手に入れた！',
            auto: byCpu,
          },
          () => {
            redraw((event) => event.type === 'cardGained');
            return names.card(last('cardGained')!.card);
          },
        );
      }
      seen.add('landing');

      const reached = last('destinationReached');
      // 出来事を、起きた順に見せる。目的地を引き直すと、その先の出来事が変わるので、毎回読み直す。
      for (let i = 0; i < eventsNow().length; i++) {
        const events = eventsNow();
        const event = events[i]!;
        const previous = events[i - 1];
        // CPU の番では、解説とクイズを窓で出さず、結果だけをメッセージで出す。
        const byHuman = (president: number): boolean => state.presidents[president]!.cpu === null;
        switch (event.type) {
          case 'cardUsed':
            // サイコロを転がしている間に、もう見せている。
            if (tumbled) continue;
            break;
          case 'koboldMoved': {
            if (event.cause === 'card') break;
            // 同じ移動で目的地に着いたときは、すぐ目的地から最も遠い社長に付くので、移したことは出さない。
            if (event.cause === 'passed' && reached) continue;
            // 付いたのか、付いたままなのかは、この移動の前に付いていた社長で決める。
            const text = describeNow(event.cause === 'farthest' ? { ...event, from: before.kobold } : event);
            if (text) koboldNews.pages.push(text);
            continue;
          }
          case 'stationIntroduced':
            if (!byHuman(event.president)) continue;
            await flush();
            veil = veilOf();
            stationInfo = stationOf(event.station);
            await dialogClosed();
            continue;
          case 'destinationChosen': {
            const draws = events.filter((e) => e.type === 'destinationChosen');
            // カードの効果で何人かが続けて到着したときは、最後に決まった目的地だけを発表する。
            if (event !== draws.at(-1)) continue;
            if (quick) {
              await addPage(describeNow(event)!, { reveals: ['destination'] });
              await flushKobold();
              continue;
            }
            await flush();
            await read();
            await announceDestination('次の目的地は…', draws.length > 1 ? '' : before.destination, byCpu, () => {
              redraw((e) => e.type === 'destinationChosen');
              seen.add('destination');
              veil = veilOf();
              message = [`次の目的地は「${squareName(state.destination)}」です。`];
              messageOnMap = true;
            });
            // コボルトの文章を読む間は、次の目的地を映したままにする。
            await flushKobold();
            await read();
            spotlight = null;
            continue;
          }
          case 'settlementHeld':
            await flushKobold();
            await flush();
            await read();
            seen.add('settlement');
            message = describeNow(event)!;
            messageOnMap = true;
            settlement = event;
            veil = veilOf();
            await dialogClosed();
            continue;
          case 'timetableRevised':
            await flush();
            revision = event;
            await dialogClosed();
            unread = false;
            continue;
          case 'randomEvent':
            await flush();
            seen.add('event');
            randomEvent = event;
            veil = veilOf();
            await dialogClosed();
            unread = false;
            // ランダムイベントの結果は、番の案内と同じ1枚に残す。
            await addPage(describeNow(event)!);
            continue;
          case 'monthStarted':
          case 'gameEnded': {
            await flushKobold();
            // 毎月の終わり(次の月の初めの番になったところ)と、ゲームが終わったときに、自動保存する。
            // 抽選は、ここまでにすべて済んでいる。
            const saved = autosave() ? [] : [`\n${SAVE_FAILED_MESSAGE}`];
            await addPage([...describeNow(event)!, ...saved], {
              reveals: [event.type === 'monthStarted' ? 'month' : 'turn'],
            });
            continue;
          }
          case 'turnStarted':
            await flushKobold();
            // 月の変わり目とランダムイベントの文章には、番の案内を続ける。
            await addPage(describeNow(event)!, {
              joined: previous?.type === 'monthStarted' || previous?.type === 'randomEvent',
              reveals: ['turn'],
            });
            continue;
          case 'koboldMischief':
            await flushKobold();
            await addPage(describeNow(event)!, { reveals: ['mischief'] });
            continue;
          case 'turnBlocked':
            await flushKobold();
            break;
          case 'turnSkipped': {
            await flushKobold();
            const remaining = event.remaining > 0 ? `あと${event.remaining}か月` : '今月まで';
            await addPage([`${presidentName(event.president)}は休みです(${remaining})。`], {
              joined: previous?.type === 'turnSkipped',
            });
            continue;
          }
          case 'presidentMoved': {
            // 何人かにまとめて起きた出来事は、最後の1件のところで、1つの文章にまとめて出す。
            if (event !== events.findLast((e) => e.type === 'presidentMoved')) continue;
            const each = moved.map((m) => `${presidentName(m.president)}は「${squareName(m.to)}」へ`);
            await addPage([`${each.join('、')}移動した。`], { joined: true });
            continue;
          }
          case 'restStarted': {
            const rested = events.filter((e) => e.type === 'restStarted');
            if (event !== rested.at(-1)) continue;
            // 休みの月数が人によって違う(すでに、もっと長く休みだった)ときは、1人ずつ書く。
            const text = rested.every((r) => r.months === event.months)
              ? `${rested.map((r) => presidentName(r.president)).join('・')}は ${event.months}か月休みになった。`
              : `${rested.map((r) => `${presidentName(r.president)}は ${r.months}か月`).join('、')}休みになった。`;
            await addPage([text], { joined: true });
            continue;
          }
          case 'propertyBought':
          case 'propertySold': {
            // まとめて買った・売ったときは、物件ごとの文章の代わりに、最後の1件のところで合計を出す。
            const batch = events.filter((e) => e.type === 'propertyBought' || e.type === 'propertySold');
            if (batch.length < 2) break;
            if (event !== batch.at(-1)) continue;
            await addPage([
              `${presidentName(event.president)}は 物件${batch.length}件を 合計 ${formatMoney(
                batch.reduce((sum, b) => sum + b.price, 0),
              )} で${event.type === 'propertyBought' ? '買った' : '売った'}。\n所持金は `,
              balancePart(event.money),
            ]);
            // まとめて売ると、途中の物件で独占が崩れることがある。合計の文章に続けて出す。
            for (const lost of events.slice(0, i).filter((e) => e.type === 'monopolyLost')) {
              await addPage(describeNow(lost)!, { joined: true });
            }
            continue;
          }
          case 'monopolyLost':
            // まとめて売った途中の分は、合計の文章に続けて出す。
            if (events.slice(i + 1).some((e) => e.type === 'propertySold')) continue;
            break;
          case 'cardBought': {
            // カードをまとめて買ったときは、カードごとの文章の代わりに、最後の1枚のところで合計を出す。
            const batch = events.filter((e) => e.type === 'cardBought');
            if (batch.length < 2) break;
            if (event !== batch.at(-1)) continue;
            await addPage([
              `${presidentName(event.president)}は ${batch.map((b) => `「${names.card(b.card)}」`).join('')}の ${batch.length}枚を 合計 ${formatMoney(
                batch.reduce((sum, b) => sum + b.price, 0),
              )} で買った。\n所持金は `,
              balancePart(event.money),
            ]);
            continue;
          }
          case 'propertiesOffered':
          case 'cardShopOpened':
            // 到着の続きで開く物件や売り場の窓は、案内を出さずに開く。
            if (has('destinationChosen')) continue;
            break;
        }
        const description = describeNow(event);
        if (description === null) continue;
        await addPage(description, { joined: joinsPrevious(event), ownLine: startsOwnLine(event) });

        const next = events[i + 1];
        if (next !== undefined && joinsPrevious(next)) continue;
        // 到着したときは、お祝いと援助金の文章を出し、その上で花火を上げる。
        if (reached && !quick && isArrivalNews(event) && event.president === reached.president) {
          const reward = events.findLast((e) => e.type === 'moneyChanged' && e.cause === 'destinationReward');
          await flush();
          await new Promise<void>((resolve) =>
            playCelebration(
              mapArea,
              {
                president: presidentName(reached.president),
                station: squareName(reached.destination),
                reward: reward?.type === 'moneyChanged' ? reward.amount : 0,
              },
              resolve,
            ),
          );
          await alive();
          unread = false;
        }
        // 人間の社長がクイズに答えたら、答え合わせの窓を出す。
        const answered = last('quizAnswered');
        if (answered && answered.choice !== null && byHuman(answered.president) && isQuizNews(event)) {
          await flush();
          quizResult = {
            station: answered.station,
            quiz: answered.quiz,
            choice: answered.choice,
            reward: event.type === 'moneyChanged' ? event.amount : null,
          };
          await dialogClosed();
          unread = false;
        }
      }
      await flush();

      // 物件を買う窓・売る窓・売り場の窓が出ている間は、窓が地図の上を使うので、メッセージ欄は出さない
      // (CPU の番は窓を出さないので、メッセージ欄を出す)。
      const { phase } = state.turn;
      const windowOpen = !cpuTurn() && (phase === 'buying' || phase === 'selling' || phase === 'shopping');
      // 独占したこと・独占が崩れたことは、窓を出す前に、地図の上で知らせる。
      const monopolized = has('monopolyAchieved');
      if (windowOpen && (monopolized || has('monopolyLost'))) await read();
      messageOnMap = !eventsNow().every(isMidMoveStep) && !windowOpen;
      // 番の社長が駅に着いて物件を買える段階になったら、物件を買う窓の前に、買うかどうかを尋ねる。
      // 番が終わったら、尋ねない。
      if (phase === 'awaitingRoll' || phase === 'gameOver') askBeforeBuying = false;
      else if (has('propertiesOffered') || moved.some((m) => m.president === before.currentIndex)) {
        askBeforeBuying = true;
      }
      for (const name of ALL_HIDDEN) seen.add(name);
      veil = veilOf();
      spotlight = null;
      await reveal();
      busy = false;
      // 独占した駅には、買える物件が残っていないので、購入を終える。
      if (monopolized && windowOpen && phase === 'buying') execute({ type: 'finishBuying' });
      else render();
    };

    /** 地図のマスを押したときの働きを切り替える。駅を調べ終えたら、地図を元の位置に戻す。 */
    const setMapMode = async (mode: MapMode): Promise<void> => {
      if (busy) return;
      if (mapMode === 'inspect') centered = null;
      // 隣のマスへ1歩ずつ進む操作に戻したら、任せた経路を、手で進めたものとして扱う。
      if (mode === 'move') routedFrom = null;
      mapMode = mode;
      busy = true;
      await reveal();
      busy = false;
      render();
    };

    /** 地図の操作を切り替えるボタン。人間の番の、振る前と移動中だけ出す。 */
    const mapTools = (): HTMLElement | null => {
      const { phase } = state.turn;
      if (phase !== 'awaitingRoll' && phase !== 'moving') return null;
      const tools = document.createElement('div');
      tools.className = 'map-tools';
      tools.setAttribute('role', 'group');
      tools.setAttribute('aria-label', '地図の操作');
      const add = (label: string, onClick: () => void): HTMLButtonElement => {
        const tool = button(label, true, onClick);
        tool.className = 'map-tool';
        tools.append(tool);
        return tool;
      };
      const toggle = (label: string, mode: 'stops' | 'inspect'): void =>
        add(label, () => void setMapMode(mapMode === mode ? 'move' : mode)).setAttribute(
          'aria-pressed',
          String(mapMode === mode),
        );
      // 任せた経路で着いたマスは、画面の外や窓の下にあることもあるので、地図の札のほかに、ここでも止まれるようにする。
      if (routedFrom !== null && remainingSteps(state) === 0) {
        add('✅ ここに止まる', () => dispatch({ type: 'confirmMove' }));
      }
      const here = stationOf(currentSquare(state));
      if (routedFrom !== null && here) {
        add('🔍 この駅を調べる', () => {
          inspected = here;
          render();
        });
      }
      if (phase === 'moving' && (remainingSteps(state) > 0 || routedFrom !== null)) {
        toggle('🎯 止まれるマス', 'stops');
      }
      toggle('🔍 駅を調べる', 'inspect');
      return tools;
    };

    /** 調べている駅が、今回の歩数で止まれる駅なら、そこまで進む関数。 */
    const goToInspected = (station: StationSquare): (() => void) | null => {
      const stop = currentPlan().stops.find((s) => s.square === station.id);
      if (!stop || station.id === currentSquare(state)) return null;
      return () => {
        inspected = null;
        if (mapMode === 'inspect') centered = null;
        mapMode = 'stops';
        takeRoute(stop.routes[0]!);
      };
    };

    // 地図の中心にしているマスと、そのときの番の社長。
    let centered: { square: SquareId; president: number } | null = null;
    /** いま地図の中心にするマス。経路を任せている間は、行先を見比べられるよう、手で進めたところから動かさない。 */
    const centerSquare = (): SquareId =>
      spotlight ?? (veil.currentIndex === undefined ? planningSquare() : currentSquare({ ...state, ...veil }));
    /** 次に描くと、地図の中心が遠くへ移るか(番の社長が替わるときと、隣のマスへ進むのでないとき)。 */
    const centerJumps = (): boolean => {
      const square = centerSquare();
      if (centered === null || centered.president !== (veil.currentIndex ?? state.currentIndex)) return true;
      return centered.square !== square && !neighborsOf(board, centered.square).includes(square);
    };
    /**
     * マスを地図の中心にする。中心にするマスか番の社長が変わったときだけ動かし、
     * 指やマウスで地図を動かして見ている間に、描き直しで元の位置へ戻らないようにする。
     * milliseconds を省くと、隣のマスへはすべらせ、遠くへは一瞬で移す。
     */
    const centerMap = (square: SquareId, milliseconds?: number): void => {
      const president = veil.currentIndex ?? state.currentIndex;
      if (centered?.square === square && centered.president === president) return;
      const speed = milliseconds ?? (centerJumps() ? 0 : undefined);
      centered = { square, president };
      gameMap.centerOn(square, speed);
    };

    /** 解説・クイズ・答え合わせのうち、いま出す窓。 */
    const learningDialog = (): HTMLElement => {
      if (stationInfo) {
        return createStationInfoDialog(stationInfo, () => {
          stationInfo = null;
          afterDialog();
        });
      }
      if (quizResult) {
        const { station, quiz, choice, reward } = quizResult;
        return createQuizResultDialog(stationOf(station)!.quizzes![quiz]!, choice, reward, () => {
          quizResult = null;
          afterDialog();
        });
      }
      const { turn } = state;
      if (turn.phase !== 'quiz') throw new Error('クイズに答える段階ではありません');
      const station = stationOf(turn.station)!;
      const reward = turn.atDestination
        ? `援助金に ${formatMoney(destinationQuizBonus(board, state))} 上乗せ`
        : `賞金 ${formatMoney(quizPrize(board, state))}`;
      return createQuizDialog(station, station.quizzes![turn.quiz]!, reward, (choice) =>
        dispatch({ type: 'answerQuiz', choice }),
      );
    };

    /** いまの番の社長がいる駅の解説を、ボタンで開けるか(止まったことのある、解説のある駅か)。 */
    const infoStation = (): StationSquare | null => {
      if (isOver(state) || state.turn.phase === 'moving') return null;
      const { position, visited } = currentPresident(state);
      const station = stationOf(position);
      return station?.info && visited.includes(position) ? station : null;
    };

    const render = (): void => {
      // 演出の途中で開始画面へ戻ったあとは、何も描かない。
      if (!mapArea.isConnected) return;
      // CPU の番と、演出や案内の途中は、操作する札や窓を出さない。
      const locked = cpuTurn() || busy;
      const plan: RoutePlan = locked || mapMode === 'move' ? { kobold: state.kobold, stops: [] } : currentPlan();
      // まだ見せていない出来事(次の目的地、次の社長の番など)は、隠して描く。
      const shown: GameState = { ...state, ...veil };
      // 番の社長がいるマスが、いつも地図の中心に来るようにする。
      const center = centerSquare();
      renderOverlay(gameMap, shown, board, dispatch, {
        plan,
        mode: mapMode,
        routed: routedFrom !== null,
        center,
        takeRoute,
        inspect: (station) => {
          inspected = station;
          render();
        },
        locked,
      });
      centerMap(center);
      const destination = {
        name: squareName(shown.destination),
        distance: distanceToDestination(board, shown, currentSquare(shown)),
      };
      renderHud(
        hud,
        shown,
        destination,
        // 進むマスを選ぶ間と、駅を調べる間は、メッセージ欄が地図のマスを隠さないよう、出さない(右の欄には出る)。
        // 移動した社長を見せている間は、地図の上の札が知らせるので、出さない。
        noticeWait !== null ||
          (messageOnMap && !warping && mapMode === 'move' && (locked || remainingSteps(state) === 0))
          ? message
          : null,
        dispatch,
        openHand,
        routeChoices(),
        locked,
        noticeWait,
        locked ? null : mapTools(),
      );
      renderPanel(
        panelBody,
        shown,
        board,
        warping ? [] : message,
        squareName,
        gameMap,
        dispatch,
        () => {
          assetsOpen = true;
          render();
        },
        openHand,
        () => {
          howToOpen = true;
          render();
        },
        locked,
        locked ? null : infoStation(),
        (station) => {
          stationInfo = station;
          render();
        },
      );
      fastButton.hidden = !hasCpu || isOver(state);
      showFastForward();
      // 物件を買う窓・売る窓は作り直すので、一覧をスクロールした位置を引き継ぐ。
      const scrolled = mapArea.querySelector('.buying-list')?.scrollTop ?? 0;
      mapArea.querySelector('.buying')?.remove();
      // 解説・クイズの窓を出している間も、物件や売り場の窓を出さない。
      // 解説と答え合わせの窓は人間の社長にだけ出すので、番が CPU に移っていても、閉じるまで出す。
      const learning =
        stationInfo !== null || quizResult !== null || (!locked && state.turn.phase === 'quiz');
      if (locked || learning) {
        // CPU は窓を使わずに買う・売るので、結果のメッセージだけを出す。
        // 演出や案内の途中も、窓を出さない。
      } else if (state.turn.phase === 'buying' && askBeforeBuying) {
        mapArea.append(
          createBuyingPrompt(
            currentPresident(state),
            squareName(currentPresident(state).position),
            () => {
              askBeforeBuying = false;
              render();
            },
            () => {
              askBeforeBuying = false;
              dispatch({ type: 'finishBuying' });
            },
          ),
        );
        // 「はい」を初めから選んでおく(Enter キーで物件を買う窓が開く)。
        mapArea.querySelector<HTMLElement>('.buying-prompt button.primary')?.focus();
      } else if (state.turn.phase === 'buying') {
        const buying = createBuyingWindow(board, state, dispatch);
        mapArea.append(buying);
        const list = buying.querySelector('.buying-list');
        if (list) list.scrollTop = scrolled;
      } else if (state.turn.phase === 'selling') {
        const selling = createSellingWindow(board, state, dispatch);
        mapArea.append(selling);
        const list = selling.querySelector('.buying-list');
        if (list) list.scrollTop = scrolled;
      } else if (state.turn.phase === 'shopping') {
        const shop = createShopWindow(board, state, dispatch);
        mapArea.append(shop);
        const list = shop.querySelector('.buying-list');
        if (list) list.scrollTop = scrolled;
      }
      for (const layer of root.querySelectorAll('.ending, .dialog')) layer.remove();
      // 最後の決算の窓を閉じてから、最終結果を出す。
      if (howToOpen) {
        // 遊び方は、ほかの窓より前に出す(押したのに出ないように見えないよう)。閉じると、元の窓に戻る。
        root.append(
          createHowToDialog(() => {
            howToOpen = false;
            render();
          }),
        );
      } else if (learning) {
        root.append(learningDialog());
      } else if (settlement) {
        const { year, results } = settlement;
        root.append(
          createSettlementDialog(state, year, results, () => {
            settlement = null;
            afterDialog();
          }),
        );
      } else if (revision) {
        root.append(
          createTimetableDialog(revision.year, revision.factor, () => {
            revision = null;
            afterDialog();
          }),
        );
      } else if (randomEvent) {
        const definition = eventDefinition(board, randomEvent.eventId);
        if (definition) {
          root.append(
            createRandomEventDialog(definition, state, randomEvent.changes, () => {
              randomEvent = null;
              afterDialog();
            }),
          );
        } else {
          randomEvent = null;
          queueMicrotask(afterDialog);
        }
      } else if (isOver(state) && !busy) {
        root.append(createEnding(state, board, showStart));
      } else if (state.turn.phase === 'discarding' && !locked) {
        // 捨てる1枚を選ぶまで、ほかの窓は出さない。
        root.append(
          createDiscardDialog(board, state, (index) => dispatch({ type: 'discardCard', index })),
        );
      } else if (inspected && !locked) {
        const station = inspected;
        root.append(
          createInspectDialog(board, state, station, {
            openInfo: () => {
              stationInfo = station;
              render();
            },
            goHere: goToInspected(station),
            close: () => {
              inspected = null;
              render();
            },
          }),
        );
      } else if (assetsOpen) {
        root.append(
          createAssetsDialog(board, state, () => {
            assetsOpen = false;
            render();
          }),
        );
      } else if (handOpen && !locked) {
        root.append(
          createHandDialog(
            board,
            state,
            (index, target) => {
              // 窓を閉じてから使う(サイコロを振るカードは、左下の窓でサイコロが転がる)。
              handOpen = false;
              render();
              dispatch(
                target === undefined ? { type: 'useCard', index } : { type: 'useCard', index, target },
              );
            },
            () => {
              handOpen = false;
              render();
            },
          ),
        );
      }
      root.querySelector<HTMLElement>('.dialog button.primary, .ending button.primary')?.focus();
      scheduleCpu();
    };

    /** 始めたとき・再開したときの案内を出してから、番を始める。新しいゲームでは、先に最初の目的地を決める。 */
    const open = async (): Promise<void> => {
      busy = true;
      const pages: Message[] = [];
      if ('saved' in from) {
        if (isOver(state)) pages.push([endingMessage(state)]);
        else pages.push([`${calendarLabel(calendar(state))}から再開します。`], [turnMessage(currentPresident(state))]);
        centerMap(currentSquare(state));
      } else {
        centerMap(board.startStationId);
        const { setup } = from;
        await announceDestination('最初の目的地は…', board.startStationId, false, () => {
          // 行動順はまだ見せていないので、押した瞬間に、ゲームの初めの抽選をすべてやり直す。
          state = startGame(board, setup, mulberry32, entropy());
          message = [`最初の目的地は「${squareName(state.destination)}」です。`];
        });
        spotlight = null;
        // 新しいゲームは、始めたときにも保存して、選んだ枠をこのゲームのものにする。
        const saved = autosave() ? [] : [`\n${SAVE_FAILED_MESSAGE}`];
        pages.push(['行動順が決まりました。'], [turnMessage(currentPresident(state)), ...saved]);
      }
      for (const [index, page] of pages.entries()) {
        message = page;
        await reveal();
        if (index < pages.length - 1) await waitForClick(cpuTurn());
      }
      busy = false;
      render();
    };
    void open();
  };

  showStart();
}

/** 地図のマスを押したときの働き。 */
type MapMode = 'move' | 'stops' | 'inspect';

/** 起きたがまだ見せていないので、隠して描くもの。 */
const ALL_HIDDEN = ['landing', 'mischief', 'settlement', 'month', 'event', 'turn', 'destination'] as const;
type Hidden = (typeof ALL_HIDDEN)[number];

/** 抽選に混ぜる、操作した時刻。 */
const entropy = (): number => (Date.now() ^ Math.round(performance.now() * 1000)) >>> 0;

/** プラスマス・マイナスマスに止まって、所持金が増減した出来事か。 */
function isSquareMoney(event: GameEvent): event is Extract<GameEvent, { type: 'moneyChanged' }> {
  return event.type === 'moneyChanged' && (event.cause === 'plusSquare' || event.cause === 'minusSquare');
}

/** 目的地に着いたことと、その援助金の出来事か。 */
function isArrivalNews(
  event: GameEvent,
): event is Extract<GameEvent, { type: 'destinationReached' | 'arrivalStreakContinued' | 'moneyChanged' }> {
  if (event.type === 'destinationReached' || event.type === 'arrivalStreakContinued') return true;
  return (
    event.type === 'moneyChanged' && (event.cause === 'destinationReward' || event.cause === 'arrivalStreakBonus')
  );
}

/** クイズに答えたことと、その賞金の出来事か。 */
function isQuizNews(event: GameEvent): boolean {
  if (event.type === 'quizAnswered') return true;
  return event.type === 'moneyChanged' && (event.cause === 'quizPrize' || event.cause === 'destinationQuizBonus');
}

/** コボルトの悪さで増減した所持金。 */
function mischiefChange(outcome: Extract<GameEvent, { type: 'koboldMischief' }>['outcome']): number {
  switch (outcome.kind) {
    case 'propertySold':
      return outcome.price;
    case 'moneyTaken':
      return -outcome.amount;
    case 'moneyFound':
      return outcome.amount;
    default:
      return 0;
  }
}

/** 前の文章に続けて出すときに、行を改める出来事か。 */
function startsOwnLine(event: GameEvent): boolean {
  return event.type !== 'moneyChanged' || (event.cause !== 'quizPrize' && event.cause !== 'destinationQuizBonus');
}

/** 移動の途中の1歩(まだ歩数が残っている)。地図の札が残り歩数を出すので、メッセージ欄は出さない。 */
function isMidMoveStep(event: GameEvent): boolean {
  return (event.type === 'stepped' || event.type === 'stepUndone') && event.remaining > 0;
}

/**
 * 前の出来事の結果として起きる出来事か。メッセージでは、前の文章と同じ1枚に続けて出す。
 * そうでない出来事は、内容のつながりがないので、新しい1枚にする。
 */
function joinsPrevious(event: GameEvent): boolean {
  switch (event.type) {
    case 'discardRequired': // カードを手に入れて、手札が上限を超えた。
    case 'discountOffered': // 割引のカードを使った。
    case 'slowStarted': // カードを使って徐行になった。
    case 'monopolyAchieved': // 物件を買って独占した。
    case 'monopolyLost': // 物件を売って(売られて)独占が崩れた。
    case 'arrivalStreakContinued': // 目的地に続けて到着した。
      return true;
    case 'moneyChanged':
      // 到着の援助金と、クイズの賞金・上乗せは、到着とクイズの文章に続ける。
      return (
        event.cause === 'destinationReward' ||
        event.cause === 'quizPrize' ||
        event.cause === 'destinationQuizBonus' ||
        event.cause === 'arrivalStreakBonus'
      );
    default:
      return false;
  }
}

function calendarLabel({ year, month }: { year: number; month: number }): string {
  return `${year}年目 ${month}月`;
}

function turnMessage(president: President): string {
  if (president.cpu !== null) return `${president.name}社長(CPU)の番です。`;
  const action =
    president.hand.length > 0 ? 'サイコロを振るか、カードを使ってください。' : 'サイコロを振ってください。';
  // 徐行の間は、サイコロの目の上限を知らせる。
  const slow = president.slow ? `\n徐行中: サイコロの目は最大${president.slow.maxFace}です。` : '';
  return `${president.name}社長の番です。${action}${slow}`;
}

function endingMessage(state: GameState): string {
  return `${calendarLabel(calendar(state))}が終わりました。ゲーム終了です。`;
}

/** 出来事を文章にするときに使う、マス・物件・カードの名前。 */
type Names = {
  square(id: SquareId): string;
  property(id: PropertyId): string;
  card(id: CardId): string;
  /** 何回か使えるカード(定期券)か。 */
  isPass(id: CardId): boolean;
  /** ランダムイベントの名前。 */
  event(id: string): string;
};

function describe(event: GameEvent, state: GameState, names: Names): Message | null {
  const squareName = names.square;
  // CPU の番は、操作の案内を省いて、行動と結果だけを出す。
  const byCpu = currentPresident(state).cpu !== null;
  switch (event.type) {
    case 'diceRolled': {
      const rolled =
        event.faces.length > 1
          ? `${event.faces.join('・')} で、合計 ${event.value} が出ました。`
          : `${event.value} が出ました。`;
      return [byCpu ? rolled : `${rolled}進む方向を選んでください。矢印は、目的地への最短の方向です。`];
    }
    case 'cardGained': {
      const name = `${state.presidents[event.president]!.name}社長`;
      return [`カードマス！ ${name}は「${names.card(event.card)}」を手に入れた。`];
    }
    case 'discardRequired':
      return [
        `手札が${HAND_LIMIT}枚を超えました。${byCpu ? '' : '捨てるカードを1枚選んでください。'}`,
      ];
    case 'cardDiscarded': {
      const name = `${state.presidents[event.president]!.name}社長`;
      return [`${name}は「${names.card(event.card)}」を捨てた。`];
    }
    case 'cardShopOpened':
      return [
        `「${squareName(event.station)}」にはカード売り場がある。${byCpu ? '' : 'カードを買ったり、手札を売ったりできます。'}`,
      ];
    case 'cardBought': {
      const name = `${state.presidents[event.president]!.name}社長`;
      return [
        `${name}は「${names.card(event.card)}」を ${formatMoney(event.price)} で買った。\n所持金は `,
        balancePart(event.money),
      ];
    }
    case 'cardSold': {
      const name = `${state.presidents[event.president]!.name}社長`;
      return [
        `${name}は「${names.card(event.card)}」を ${formatMoney(event.price)} で売った。\n所持金は `,
        balancePart(event.money),
      ];
    }
    case 'cardFailed': {
      const name = `${state.presidents[event.president]!.name}社長`;
      return [`しかし「${names.card(event.card)}」は失敗！ ${name}には何も起きなかった。`];
    }
    case 'timetableRevised':
      return [
        `📢 ダイヤ改正！ カード売り場の価格が、これまでの2倍(1年目の${event.factor}倍)になった。`,
      ];
    case 'discountOffered': {
      const count = event.limit === null ? '何件でも' : `${event.limit}件だけ`;
      return [`「${squareName(event.station)}」の物件を、${count} ${event.percentOff}%引きで買えます。`];
    }
    case 'cardUsed': {
      const name = `${state.presidents[event.president]!.name}社長`;
      // 定期券は残り回数を見せないので、使い切ってなくなったときに知らせる。
      const usedUp =
        event.usedUp && names.isPass(event.card)
          ? `「${names.card(event.card)}」は使い切って、なくなった。`
          : '';
      const used = `${name}は「${names.card(event.card)}」を使った。${usedUp}`;
      // サイコロを振らないカードは、ここで進める歩数を案内する(振るカードは、出目の案内が続く)。
      return [
        state.turn.phase === 'moving' && state.turn.faces.length === 0
          ? `${used}\n${state.turn.roll}マス進めます。進む方向を選んでください。`
          : used,
      ];
    }
    case 'presidentMoved':
    case 'restStarted':
    case 'turnSkipped':
      // 何人かにまとめて起きるので、dispatch が1つの文章にまとめて出す。
      return null;
    case 'turnBlocked':
      return [`${state.presidents[event.president]!.name}社長は 通れない区間に阻まれて、今月は休みです。`];
    case 'slowStarted': {
      const name = `${state.presidents[event.president]!.name}社長`;
      return [
        `${name}は徐行になった。${event.months}か月の間、サイコロの目が最大${event.maxFace}になる。`,
      ];
    }
    case 'stepped':
      return [
        event.remaining > 0
          ? `あと ${event.remaining} 歩。`
          : `「${squareName(event.to)}」に止まれます。${byCpu ? '' : '確定してください。'}`,
      ];
    case 'stepUndone':
      return [`1歩戻しました。あと ${event.remaining} 歩。`];
    case 'moveConfirmed':
      // 止まったことは地図で分かるので、案内しない。次の番の案内が続く。
      return null;
    case 'moneyChanged': {
      const name = `${state.presidents[event.president]!.name}社長`;
      // 増えた金額は青、減った金額とマイナスの所持金は赤で出す。
      const change = changePart(event.amount);
      const balance = balancePart(event.money);
      const texts: Record<typeof event.cause, Message> = {
        plusSquare: [`プラスマス！ ${name}は `, change, ' を手に入れた。\n所持金は ', balance],
        minusSquare: [`マイナスマス… ${name}は `, change, ' を失った。\n所持金は ', balance],
        destinationReward: ['援助金 ', change, ' を受け取りました。\n所持金は ', balance, ' です。'],
        debtCleared: [`${name}の借金 `, change, ' が帳消しになった。\n所持金は ', balance],
        quizPrize: [`${name}はクイズの賞金 `, change, ' を受け取った。\n所持金は ', balance],
        destinationQuizBonus: [`${name}の援助金に `, change, ' が上乗せされた。\n所持金は ', balance],
        arrivalStreakBonus: [`${name}は連続到着ボーナス `, change, ' を受け取った。\n所持金は ', balance],
      };
      return texts[event.cause];
    }
    case 'propertiesOffered':
      return [`「${squareName(event.station)}」に止まった。${byCpu ? '' : '物件を買えます。'}`];
    case 'stationIntroduced':
      // 人間の社長には解説の窓を出し、CPU の番では出さないので、メッセージにはしない。
      return null;
    case 'quizAsked':
      return [
        `❓ 「${squareName(event.station)}」のクイズ！${event.atDestination ? `(正解すると援助金が${DESTINATION_QUIZ_BONUS_RATE * 100}%上乗せ)` : ''}答えを選んでください。`,
      ];
    case 'quizAnswered': {
      const name = `${state.presidents[event.president]!.name}社長`;
      return [
        `❓ ${name}は「${squareName(event.station)}」のクイズに${event.correct ? '正解した！' : '答えたが、不正解だった。'}`,
      ];
    }
    case 'propertyBought': {
      const name = `${state.presidents[event.president]!.name}社長`;
      return [
        `${name}は「${names.property(event.property)}」を ${formatMoney(event.price)} で買った。\n所持金は `,
        balancePart(event.money),
      ];
    }
    case 'monopolyAchieved': {
      const name = `${state.presidents[event.president]!.name}社長`;
      return [`${name}は「${squareName(event.station)}」を独占した！ 決算の収益が2倍になります。`];
    }
    case 'saleRequired': {
      const name = `${state.presidents[event.president]!.name}社長`;
      return [`${name}の所持金がマイナスになった。${byCpu ? '' : '売る物件を選んでください。'}`];
    }
    case 'propertySold': {
      const name = `${state.presidents[event.president]!.name}社長`;
      return [
        `${name}は「${names.property(event.property)}」を ${formatMoney(event.price)} で売った。\n所持金は `,
        balancePart(event.money),
      ];
    }
    case 'monopolyLost':
      return [`「${squareName(event.station)}」の独占が崩れた。`];
    case 'debtCarried': {
      const name = `${state.presidents[event.president]!.name}社長`;
      return [`${name}は売る物件がなく、借金 `, changePart(event.money), ' を持ち越します。'];
    }
    case 'settlementHeld':
      return [`${event.year}年目の決算！ 物件の収益を受け取りました。`];
    case 'squareAmountBoosted':
      return event.kind === 'plus'
        ? [`大当たり！ ${formatMoney(event.amount)} が ${event.factor}倍 になった！`]
        : [`大はずれ… ${formatMoney(event.amount)} が ${event.factor}倍 になった…`];
    case 'arrivalStreakContinued':
      return [`${state.presidents[event.president]!.name}社長は ${event.count}回連続の到着！`];
    case 'destinationReached': {
      const name = `${state.presidents[event.president]!.name}社長`;
      return [`${name}、${squareName(event.destination)}一番乗りおめでとうございま～～～～す！`];
    }
    case 'koboldMoved': {
      const to = `${state.presidents[event.to]!.name}社長`;
      if (event.cause === 'farthest') {
        return [
          event.from === event.to
            ? `${KOBOLD_ICON} コボルトは、目的地から最も遠い【${to}】に付いたまま。`
            : `${KOBOLD_ICON} 目的地から最も遠い【${to}】に、コボルトが付いた！`,
        ];
      }
      const from = event.from === null ? '' : `${state.presidents[event.from]!.name}社長から `;
      return [`${KOBOLD_ICON} コボルトが ${from}${to}に移った！`];
    }
    case 'koboldMischief':
      return describeMischief(event, state, names);
    case 'destinationChosen':
      return [`次の目的地は「${squareName(event.destination)}」です。`];
    case 'turnStarted':
      return [turnMessage(state.presidents[event.president]!)];
    case 'monthStarted':
      return [`${calendarLabel(event)}になりました。`];
    case 'randomEvent': {
      const message: Message = [`${EVENT_ICON} ランダムイベント「${names.event(event.eventId)}」が起きた！`];
      for (const change of event.changes) {
        message.push(
          `
${state.presidents[change.president]!.name}社長は `,
          changePart(change.amount),
          ` を${change.amount < 0 ? '払った' : '受け取った'}。所持金は `,
          balancePart(change.money),
        );
      }
      return message;
    }
    case 'gameEnded':
      return [endingMessage(state)];
    case 'commandRejected':
      return [REJECTION_MESSAGES[event.reason]];
  }
}

/** コボルトの悪さの内容と結果。 */
function describeMischief(
  event: Extract<GameEvent, { type: 'koboldMischief' }>,
  state: GameState,
  names: Names,
): Message {
  const name = `${state.presidents[event.president]!.name}社長`;
  const { outcome } = event;
  const mischief = `${KOBOLD_ICON} コボルトの悪さ！ `;
  switch (outcome.kind) {
    case 'propertySold':
      // 失う物件・カードの名前は、赤文字で目立たせる(かぎかっこは赤くしない)。
      return [
        `${mischief}${name}の「`,
        { text: names.property(outcome.property), tone: 'loss' },
        `」 を ${formatMoney(outcome.price)} で勝手に売った。\n所持金は `,
        balancePart(outcome.money),
      ];
    case 'moneyTaken':
      return [
        `${mischief}${name}の所持金から `,
        changePart(-outcome.amount),
        ' を持ち出した。\n所持金は ',
        balancePart(outcome.money),
      ];
    case 'cardDiscarded':
      return [
        `${mischief}${name}の「`,
        { text: names.card(outcome.card), tone: 'loss' },
        '」 を捨ててしまった。',
      ];
    case 'nothing':
      return [`${KOBOLD_ICON} コボルトは、${name}のそばで何もしなかった。`];
    case 'moneyFound':
      return [
        `${KOBOLD_ICON} コボルトが `,
        changePart(outcome.amount),
        ` を拾ってきた！\n${name}の所持金は `,
        balancePart(outcome.money),
      ];
  }
}

/** 画面上で from から見た to の方角(8方位)。 */
function compass(from: Point, to: Point): string {
  const angle = Math.atan2(to.y - from.y, to.x - from.x);
  const index = ((Math.round(angle / (Math.PI / 4)) % 8) + 8) % 8;
  return COMPASS[index]!;
}

/**
 * 地図の操作の描き方。mode は、マスを押したときの働き。plan は、いま選べる止まれるマスと経路(出さないときは空)。
 * routed は、経路を任せて進んだところか。center は、地図の中心にしているマス。takeRoute は、止まれるマスを押したときに、
 * その経路で進む。inspect は、調べる駅を押したときに呼ぶ。
 * locked は、CPU の番や演出の途中で、操作を受け付けないか。進める先の輪と、押せる札を出さない。
 */
type StopChoice = {
  plan: RoutePlan;
  mode: MapMode;
  routed: boolean;
  center: SquareId;
  takeRoute: (route: Route) => void;
  inspect: (station: StationSquare) => void;
  locked: boolean;
};

function renderOverlay(
  map: BoardMap,
  state: GameState,
  board: Board,
  dispatch: (command: Command) => void,
  choice: StopChoice,
): void {
  const { overlay, pointOf } = map;
  overlay.replaceChildren();
  // 全体図には、社長と目的地の印だけを描く。
  map.markOverview({
    destination: state.destination,
    presidents: state.presidents.map((president, index) => ({
      square: president.position,
      color: colorCode(president.color),
      current: !isOver(state) && index === state.currentIndex,
    })),
  });

  if (state.turn.phase === 'moving' && state.turn.path.length > 1) {
    const points = state.turn.path.map((id) => {
      const { x, y } = pointOf(id);
      return `${x},${y}`;
    });
    overlay.append(svgElement('polyline', { class: 'trail', points: points.join(' ') }));
  }

  // ランダムイベントで通れない区間は、赤い破線でなぞり、まん中に通行止めの印を出す。
  for (const section of state.closedSections) {
    const squares = sectionSquares(board, section);
    if (!squares) continue;
    const path = [section.from, ...squares, section.to].map(pointOf);
    overlay.append(
      svgElement('polyline', {
        class: 'closed-section',
        points: path.map(({ x, y }) => `${x},${y}`).join(' '),
      }),
    );
    const a = path[Math.floor((path.length - 1) / 2)]!;
    const b = path[Math.ceil((path.length - 1) / 2)]!;
    const sign = svgElement('text', { class: 'closed-section-sign' });
    sign.style.transform = markTransform({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
    sign.textContent = '⛔';
    const title = svgElement('title');
    title.textContent = 'ランダムイベントで、今月は通れません';
    sign.append(title);
    overlay.append(sign);
  }

  // 目的地の目印は、進める先の輪や社長の印の下に描く。
  // 地図は番の社長を中心に動くので、目的地が画面の外にあるときは、その方向を示す。
  const destinationAt = pointOf(state.destination);
  overlay.append(destinationMarker(destinationAt));
  const pointer = destinationPointer(pointOf(choice.center), destinationAt);
  if (pointer) overlay.append(pointer);

  // 独占されている駅は、独占している社長の色の輪と星で示す。
  for (const square of board.squares) {
    const monopolist = monopolistOf(board, state, square.id);
    if (monopolist === null) continue;
    overlay.append(monopolyMarker(pointOf(square.id), state.presidents[monopolist]!));
  }

  const { mode } = choice;
  const steps = choice.locked || mode === 'inspect' ? [] : availableSteps(board, state);
  // 隣のマスは、止まれるマスと重なって押し分けられないので、どちらか片方だけを押せるようにする。
  // 行き止まりなどで止まれるマスが1つもないときは、戻れるように、隣のマスを押せるままにする。
  const stepping = mode === 'move' || choice.plan.stops.length === 0;
  for (const { to, effect } of stepping ? steps : []) {
    const target = svgElement('circle', { class: `target target-${effect}`, r: 15 });
    target.style.transform = markTransform(pointOf(to));
    target.addEventListener('click', () => dispatch({ type: 'step', to }));
    overlay.append(target);
  }

  // 残りの歩数ちょうどで止まれるマス。押すと、そこまでまとめて進む。
  // 経路を任せて着いたマスには「ここに止まる」の札が出るので、描かない。
  for (const stop of choice.plan.stops) {
    if (choice.routed && stop.square === currentSquare(state)) continue;
    overlay.append(
      stopMarker(
        pointOf(stop.square),
        stop,
        state,
        choice.plan.kobold,
        mode === 'stops' ? () => choice.takeRoute(stop.routes[0]!) : null,
      ),
    );
  }

  const over = isOver(state);
  const here = pointOf(currentSquare(state));

  // 目的地への最短の方向を、次に進むマスへの矢印で示す。
  const shortest = steps.length > 0 ? shortestSteps(board, state) : [];
  for (const to of shortest) overlay.append(shortestArrow(here, pointOf(to)));

  // 番でない社長は小さく描く。止まっているマスが見えるように上へずらし、同じマスにいる社長は横に並べる。
  // コボルトが付いている社長の印には、コボルトを添える。移動中は、いまの経路で確定したら付く社長に添える
  // (メッセージと右の一覧が変わるのは、移動を確定してから)。
  const kobold = koboldOnTheWay(state);
  const waiting = new Map<SquareId, number[]>();
  state.presidents.forEach((president, index) => {
    if (!over && index === state.currentIndex) return;
    const group = waiting.get(president.position) ?? [];
    group.push(index);
    waiting.set(president.position, group);
  });
  for (const [squareId, group] of waiting) {
    const at = pointOf(squareId);
    group.forEach((index, i) => {
      const x = (i - (group.length - 1) / 2) * WAITING_TOKEN_SPACING;
      const y = -WAITING_TOKEN_LIFT;
      overlay.append(
        presidentToken(state.presidents[index]!, at, 'waiting', kobold === index, { x, y }),
      );
    });
  }
  if (over) return;

  overlay.append(
    presidentToken(currentPresident(state), here, 'current', kobold === state.currentIndex),
  );

  // 駅を調べる間は、どの駅も押せるようにする。社長の印の下の駅も押せるよう、印より上に描く。
  if (mode === 'inspect' && !choice.locked) {
    for (const square of board.squares) {
      if (square.kind !== 'station') continue;
      const target = svgElement('circle', { class: 'inspect-target', r: 15 });
      target.style.transform = markTransform(pointOf(square.id));
      const label = svgElement('title');
      label.textContent = `${square.nameKana}を調べる`;
      target.append(label);
      target.addEventListener('click', () => choice.inspect(square));
      overlay.append(target);
    }
  }

  // 社長のいるマスに札を出す。振る前は「サイコロを振る」、移動中は残り歩数、
  // 使い切ったら「ここに止まる」。振ると止まるは、札か輪を押して実行できる。
  // 物件を買う段階では、札を出さない。
  // 最短の方向の矢印にも重ねない。
  const avoid = [...steps.map((s) => pointOf(s.to)), ...shortest.map((to) => arrowTip(here, pointOf(to)))];
  if (choice.locked || mode === 'inspect') {
    if (remainingSteps(state) > 0) {
      overlay.append(mapTag('remaining', `あと ${remainingSteps(state)}`, here, avoid));
    }
  } else if (state.turn.phase === 'awaitingRoll') {
    overlay.append(
      mapTag('roll', 'サイコロを振る', here, avoid, () => dispatch({ type: 'rollDice' })),
    );
  } else if (state.turn.phase !== 'moving') {
    return;
  } else if (remainingSteps(state) === 0) {
    overlay.append(
      mapTag('confirm', 'ここに止まる', here, avoid, () => dispatch({ type: 'confirmMove' })),
    );
  } else {
    overlay.append(mapTag('remaining', `あと ${remainingSteps(state)}`, here, avoid));
  }
}

/** 最短の方向の矢印の先のあたり。 */
function arrowTip(from: Point, to: Point): Point {
  const length = Math.hypot(to.x - from.x, to.y - from.y);
  return { x: from.x + ((to.x - from.x) / length) * 50, y: from.y + ((to.y - from.y) / length) * 50 };
}

/** 目的地への最短の方向の矢印。いまいるマス from と、次に進むマス to の間に置く。 */
function shortestArrow(from: Point, to: Point): SVGGElement {
  const angle = (Math.atan2(to.y - from.y, to.x - from.x) * 180) / Math.PI;
  const arrow = svgElement('g', { class: 'shortest-arrow' });
  arrow.style.transform = `${markTransform(from)} rotate(${angle}deg)`;
  const label = svgElement('title');
  label.textContent = '目的地への最短の方向';
  arrow.append(label, svgElement('path', { d: 'M24,-5H36V-13L54,0L36,13V5H24Z' }));
  return arrow;
}

/**
 * 止まれるマスの目印。目的地は、目的地の色で見分けられるようにする。
 * コボルトの印は、押したときに選ぶ経路(番の社長に付かない経路が優先)での見込み:
 * 番の社長に付いていて移せるマスと、ほかの社長に付いていて受け取ってしまうマスに付ける。
 * holder は、経路を計画し始める時点でコボルトが付いている社長。
 */
function stopMarker(
  at: Point,
  stop: Stop,
  state: GameState,
  holder: number | null,
  /** 押したときの処理。駅を調べる間は、印を見せるだけなので null。 */
  onClick: (() => void) | null,
): SVGGElement {
  const mover = state.currentIndex;
  const after = stop.routes[0]!.kobold;
  const marker = svgElement('g', { class: onClick ? 'stop' : 'stop is-passive' });
  marker.style.transform = markTransform(at);
  const isDestination = stop.square === state.destination;
  if (isDestination) marker.classList.add('stop-destination');
  let description = isDestination ? '目的地に止まれる' : '止まれるマス';
  const label = svgElement('title');
  marker.append(label, svgElement('circle', { class: 'stop-ring', r: 17 }));

  const kobold =
    holder === mover && after !== null && after !== mover
      ? { kind: 'pass', sign: '↗', note: `コボルトを${state.presidents[after]!.name}社長に移せる` }
      : holder !== null && holder !== mover && after === mover
        ? { kind: 'catch', sign: '!', note: 'コボルトが付いてしまう' }
        : null;
  if (kobold) {
    description += `(${kobold.note})`;
    const icon = svgElement('text', { class: 'stop-kobold-icon', x: 16, y: -12 });
    icon.textContent = KOBOLD_ICON;
    const sign = svgElement('text', { class: 'stop-kobold-sign', x: 27, y: -19.5 });
    sign.textContent = kobold.sign;
    marker.append(
      svgElement('circle', { class: `stop-kobold stop-kobold-${kobold.kind}`, cx: 16, cy: -16, r: 10 }),
      icon,
      svgElement('circle', {
        class: `stop-kobold-badge stop-kobold-${kobold.kind}`,
        cx: 27,
        cy: -23,
        r: 6,
      }),
      sign,
    );
  }
  label.textContent = description;
  if (onClick) {
    marker.setAttribute('role', 'button');
    marker.setAttribute('aria-label', `${description}。押すと、ここまで進む`);
    marker.addEventListener('click', onClick);
  }
  return marker;
}

/** 独占の目印: 駅を囲む社長の色の輪と、右上の星。 */
function monopolyMarker(at: Point, president: President): SVGGElement {
  const marker = svgElement('g', { class: 'monopoly-marker' });
  marker.style.transform = markTransform(at);
  marker.style.setProperty('--president-color', colorCode(president.color));
  const label = svgElement('title');
  label.textContent = `${president.name}社長が独占`;
  const star = svgElement('text', { class: 'monopoly-star', x: 11, y: -8 });
  star.textContent = '★';
  marker.append(label, svgElement('circle', { class: 'monopoly-ring', r: 12 }), star);
  return marker;
}

/** 目的地の目印: 駅を囲む輪と旗。広がる輪で、場所が変わっても見つけやすくする。 */
function destinationMarker(at: Point): SVGGElement {
  const marker = svgElement('g', { class: 'destination-marker' });
  marker.style.transform = markTransform(at);
  const label = svgElement('title');
  label.textContent = '目的地';
  marker.append(
    label,
    svgElement('circle', { class: 'destination-pulse', r: 15 }),
    svgElement('circle', { class: 'destination-ring', r: 15 }),
    svgElement('path', { class: 'destination-pole', d: 'M0,-15V-44' }),
    svgElement('path', { class: 'destination-flag', d: 'M0,-44L20,-37L0,-30Z' }),
  );
  return marker;
}

/** 地図の中心からこれより離れた目的地は、画面の外か、帯やメッセージ欄の下にあるとみなす。 */
const VISIBLE_HALF_WIDTH = 460;
const VISIBLE_HALF_HEIGHT = 250;
/** 目的地の方向を示す印を置く、中心からの距離の上限。 */
const POINTER_HALF_WIDTH = 430;
const POINTER_HALF_HEIGHT = 170;

/**
 * 目的地が見えていないときに出す、目的地の方向を示す印。
 * center は地図の中心(番の社長がいるマス)。目的地が見えていれば null。
 */
function destinationPointer(center: Point, destination: Point): SVGGElement | null {
  const dx = destination.x - center.x;
  const dy = destination.y - center.y;
  if (Math.abs(dx) <= VISIBLE_HALF_WIDTH && Math.abs(dy) <= VISIBLE_HALF_HEIGHT) return null;
  const scale = Math.min(
    POINTER_HALF_WIDTH / Math.max(Math.abs(dx), 1),
    POINTER_HALF_HEIGHT / Math.max(Math.abs(dy), 1),
  );
  const x = center.x + dx * scale;
  const y = center.y + dy * scale;
  const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
  const pointer = svgElement('g', { class: 'destination-pointer' });
  pointer.style.transform = markTransform({ x, y });
  const label = svgElement('title');
  label.textContent = '目的地の方向';
  pointer.append(
    label,
    svgElement('path', {
      class: 'destination-pointer-arrow',
      d: 'M20,-9L33,0L20,9Z',
      transform: `rotate(${angle})`,
    }),
    svgElement('circle', { class: 'destination-pointer-plate', r: 17 }),
    svgElement('path', { class: 'destination-pole', d: 'M-5,10V-10' }),
    svgElement('path', { class: 'destination-flag', d: 'M-5,-10L9,-5L-5,0Z' }),
  );
  return pointer;
}

/** CPU が次のコマンドを出すまでの間。1歩進むとき、それ以外の行動のとき、早送りのとき。 */
const CPU_STEP_MILLISECONDS = 280;
const CPU_ACTION_MILLISECONDS = 1100;
const CPU_FAST_MILLISECONDS = 40;
/** 早送りの間に、番の案内の前の文章を出しておく時間。 */
const NOTICE_FAST_MILLISECONDS = 300;

/** 決まった目的地を見せておく時間(旗が立つまでを含む)。 */
const DESTINATION_SPOTLIGHT_MILLISECONDS = 2600;

/** カードの効果で移動した社長1人の、着いたマスを見せておく時間。押すと先へ進める。 */
const WARP_SPOTLIGHT_MILLISECONDS = 1800;
/** 飛ばされる前の社長を見せておく時間。 */
const WARP_READY_MILLISECONDS = 600;
/** 飛ばされた社長を追って地図を動かす時間。飛ばされたことが伝わり、目で追える速さにする。 */
const warpMilliseconds = (distance: number): number => Math.min(5000, Math.max(2000, 1600 + distance * 0.35));
/** markTransform の、マスの位置の部分。印のずらしや大きさは含まない。 */
const AT_SQUARE = /^translate\([^)]*\) scale\(var\([^)]*\)\)/;

/** 遠くへ移るときに、地図を暗くする時間(明るくするのも同じ)。style.css の .map-curtain と合わせる。 */
const CURTAIN_MILLISECONDS = 250;

const WAITING_TOKEN_SPACING = 22;
const WAITING_TOKEN_LIFT = 24;

/** 社長の印。番の社長(current)は大きく、広がる輪を付ける。コボルトが付いていれば、右上にコボルトを添える。 */
function presidentToken(
  president: President,
  at: Point,
  role: 'current' | 'waiting',
  hasKobold: boolean,
  /** マスからずらす、画面の上の長さ。 */
  offset: Point = { x: 0, y: 0 },
): SVGGElement {
  const scale = role === 'current' ? 1 : 0.6;
  const token = svgElement('g', {
    class: `president president-${role}`,
    'data-color': president.color,
  });
  token.style.transform = `${markTransform(at)} translate(${offset.x}px, ${offset.y}px) scale(${scale})`;
  token.style.setProperty('--president-color', colorCode(president.color));
  const label = svgElement('title');
  label.textContent = hasKobold ? `${president.name}社長(コボルトが付いている)` : `${president.name}社長`;
  token.append(label);
  if (role === 'current') token.append(svgElement('circle', { class: 'president-pulse', r: 17 }));
  token.append(svgElement('circle', { class: 'president-body', r: 17 }));
  token.append(drawTrainIcon());
  if (hasKobold) {
    const kobold = svgElement('text', { class: 'kobold-marker', x: 15, y: -9 });
    kobold.textContent = KOBOLD_ICON;
    token.append(svgElement('circle', { class: 'kobold-plate', cx: 15, cy: -15, r: 11 }), kobold);
  }
  return token;
}

/**
 * 社長のいるマスに添える札。onClick があれば、札とマスを囲む輪を押せる。
 * 札は上・下・右・左のうち、進める先のマス(avoid)からいちばん離れた側に置く。
 */
function mapTag(
  kind: 'roll' | 'confirm' | 'remaining',
  label: string,
  at: Point,
  avoid: Point[],
  onClick?: () => void,
): SVGGElement {
  const width = label.length * 14 + 28;
  const height = 28;
  const sideways = width / 2 + 30;
  const offsets: Point[] = [
    { x: 0, y: -48 },
    { x: 0, y: 48 },
    { x: sideways, y: 0 },
    { x: -sideways, y: 0 },
  ];
  const clearance = (offset: Point): number =>
    Math.min(
      ...avoid.map((p) => Math.hypot(at.x + offset.x - p.x, at.y + offset.y - p.y)),
      Infinity,
    );
  let offset = offsets[0]!;
  for (const candidate of offsets) {
    if (clearance(candidate) > clearance(offset)) offset = candidate;
  }

  const tag = svgElement('g', {
    class: `map-tag map-tag-${kind}`,
  });
  tag.style.transform = markTransform(at);
  if (onClick) {
    tag.setAttribute('role', 'button');
    tag.setAttribute('aria-label', label);
    tag.classList.add('map-tag-action');
    tag.append(svgElement('circle', { class: 'map-tag-ring', r: 24 }));
    tag.addEventListener('click', onClick);
  }
  const caption = svgElement('text', { class: 'map-tag-caption', x: offset.x, y: offset.y + 5 });
  caption.textContent = label;
  tag.append(
    svgElement('rect', {
      class: 'map-tag-plate',
      x: offset.x - width / 2,
      y: offset.y - height / 2,
      width,
      height,
      rx: height / 2,
    }),
    caption,
  );
  return tag;
}

/** 番の社長が操作できない間(CPU の番や、演出・案内の途中)に、押せないボタンに出す理由。 */
const LOCKED_REASON = 'いまは操作できません(CPU の番か、案内の途中です)';

/** 押せないボタンには、押せない理由を、指を乗せたときに出す。 */
function explainDisabled(element: HTMLButtonElement, reason: string): HTMLButtonElement {
  if (element.disabled) element.title = reason;
  return element;
}

function button(label: string, enabled: boolean, onClick: () => void): HTMLButtonElement {
  const element = document.createElement('button');
  element.type = 'button';
  element.textContent = label;
  element.disabled = !enabled;
  element.addEventListener('click', onClick);
  return element;
}

function renderPanel(
  panel: HTMLElement,
  state: GameState,
  board: Board,
  message: Message,
  squareName: (id: SquareId) => string,
  map: BoardMap,
  dispatch: (command: Command) => void,
  openAssets: () => void,
  openHand: () => void,
  openHowTo: () => void,
  locked: boolean,
  infoStation: StationSquare | null,
  openInfo: (station: StationSquare) => void,
): void {
  const moving = state.turn.phase === 'moving';
  const over = isOver(state);
  const remaining = remainingSteps(state);
  const here = currentSquare(state);

  const title = document.createElement('h1');
  title.textContent = 'ヨーロッパ鉄道すごろく';

  // いまが何年目の何月で、誰の番か。
  const turn = document.createElement('p');
  turn.className = 'turn';
  const date = document.createElement('span');
  date.className = 'turn-date';
  date.textContent = calendarLabel(calendar(state));
  const who = document.createElement('span');
  who.className = 'turn-who';
  if (over) {
    who.textContent = 'ゲーム終了';
    panel.style.removeProperty('--president-color');
  } else {
    const president = currentPresident(state);
    who.append(colorChip(president), `${president.name}社長の番`);
    // 番の案内と、一覧で番の社長を囲む枠は、番の社長の色。
    panel.style.setProperty('--president-color', colorCode(president.color));
  }
  turn.append(date, who);

  const status = document.createElement('dl');
  status.className = 'status';
  const rows: [string, string][] = [
    ['目的地', squareName(state.destination)],
    ['いまいるマス', squareName(here)],
    ['出目', state.turn.phase === 'moving' ? rollLabel(state.turn) : '—'],
    ['残り歩数', moving ? `${remaining} 歩` : '—'],
  ];
  for (const [term, value] of rows) {
    const dt = document.createElement('dt');
    dt.textContent = term;
    const dd = document.createElement('dd');
    dd.textContent = value;
    status.append(dt, dd);
  }

  const note = document.createElement('p');
  note.className = 'message';
  note.setAttribute('aria-live', 'polite');
  // CPU の番は、進む方向を選ぶボタンを出さず、行動のボタンも押せなくする。
  const steps = locked ? [] : availableSteps(board, state);
  const stuck = !locked && remaining > 0 && steps.every((s) => s.effect === 'undo');
  renderMessage(
    note,
    stuck
      ? [
          `行き止まりです。あと ${remaining} 歩残っているので、ここには止まれません。来た道を戻ってやり直してください。`,
        ]
      : message,
  );

  const actions = document.createElement('div');
  actions.className = 'actions';
  actions.append(
    explainDisabled(
      button('🎲 サイコロを振る', state.turn.phase === 'awaitingRoll' && !locked, () =>
        dispatch({ type: 'rollDice' }),
      ),
      locked ? LOCKED_REASON : moving ? 'サイコロは、移動を始める前に振ります' : 'いまはサイコロを振れません',
    ),
    explainDisabled(
      button('このマスに止まる(確定)', moving && remaining === 0 && !locked, () =>
        dispatch({ type: 'confirmMove' }),
      ),
      locked
        ? LOCKED_REASON
        : moving
          ? `あと ${remaining} 歩進んでから止まれます`
          : 'サイコロを振って進んでから止まれます',
    ),
  );

  const directions = document.createElement('div');
  directions.className = 'directions';
  if (steps.length > 0) {
    const heading = document.createElement('h2');
    heading.textContent = '進む方向(地図のマスも押せます)';
    directions.append(heading);
    const shortest = shortestSteps(board, state);
    const from = map.pointOf(here);
    for (const { to, effect } of steps) {
      const direction = compass(from, map.pointOf(to));
      const label =
        effect === 'advance'
          ? `${direction}へ進む: ${squareName(to)}`
          : `${direction}へ戻る(やり直し): ${squareName(to)}`;
      const element = button(shortest.includes(to) ? `${label} 【最短】` : label, true, () => dispatch({ type: 'step', to }));
      element.classList.add(`step-${effect}`);
      directions.append(element);
    }
  }

  const legend = document.createElement('ul');
  legend.className = 'legend';
  for (const kind of ['station', 'plus', 'minus', 'card'] as const) {
    const item = document.createElement('li');
    const swatch = document.createElement('span');
    swatch.className = `swatch swatch-${kind}`;
    item.append(swatch, KIND_NAMES[kind]);
    legend.append(item);
    if (kind !== 'station') continue;
    // 駅のうち、カード売り場のある駅は、カードの印で見分ける。
    const shopItem = document.createElement('li');
    const shopSwatch = document.createElement('span');
    shopSwatch.className = 'swatch swatch-shop';
    shopItem.append(shopSwatch, 'カード売り場のある駅');
    legend.append(shopItem);
  }
  const destinationItem = document.createElement('li');
  const destinationSwatch = document.createElement('span');
  destinationSwatch.className = 'swatch swatch-destination';
  destinationItem.append(destinationSwatch, '目的地');
  const stopItem = document.createElement('li');
  const stopSwatch = document.createElement('span');
  stopSwatch.className = 'swatch swatch-stop';
  stopItem.append(stopSwatch, '止まれるマス');
  const koboldItem = document.createElement('li');
  koboldItem.textContent = `${KOBOLD_ICON} コボルト`;
  legend.append(destinationItem, stopItem, koboldItem);

  panel.replaceChildren(
    title,
    turn,
    // 番の社長は、帯や左下の表示と同じく、移動中のいまいるマスから数える。
    presidentList(state, squareName, standings(board, state), (president, index) =>
      distanceToDestination(
        board,
        state,
        index === state.currentIndex ? here : president.position,
      ),
    ),
    button('❓ 遊び方', true, openHowTo),
    button('資産と物件を見る', true, openAssets),
    explainDisabled(
      button('手札を見る', !over && !locked, openHand),
      over ? 'ゲームは終わりました' : LOCKED_REASON,
    ),
    button(
      infoStation ? `📖 ${infoStation.nameKana}の解説を見る` : '📖 駅の解説を見る',
      infoStation !== null,
      () => {
        if (infoStation) openInfo(infoStation);
      },
    ),
    status,
    note,
    actions,
    directions,
    legend,
  );
}

/** 移動中の出目。サイコロが2個以上なら1個ずつの目と合計、マスきっぷなら進める歩数を出す。 */
function rollLabel(turn: MovingTurn): string {
  if (turn.faces.length === 0) return `🎫 ${turn.roll}`;
  if (turn.faces.length === 1) return `🎲 ${turn.roll}`;
  return `🎲 ${turn.faces.join('+')} = ${turn.roll}`;
}

function colorChip(president: President): HTMLSpanElement {
  const chip = document.createElement('span');
  chip.className = 'color-chip';
  chip.style.setProperty('--president-color', colorCode(president.color));
  return chip;
}

/**
 * 全社長を行動順に並べた一覧。番の社長に印を付ける。
 * 各社長の所持金、いるマスと目的地までのマス数、総資産と順位、コボルトが付いているかを出す。
 */
function presidentList(
  state: GameState,
  squareName: (id: SquareId) => string,
  ranking: Standing[],
  distanceOf: (president: President, index: number) => number,
): HTMLOListElement {
  const list = document.createElement('ol');
  list.className = 'presidents';
  state.presidents.forEach((president, index) => {
    const item = document.createElement('li');
    if (!isOver(state) && index === state.currentIndex) {
      item.className = 'is-current';
      item.setAttribute('aria-current', 'true');
    }
    const name = document.createElement('span');
    name.className = 'president-name';
    name.append(colorChip(president), `${president.name}社長${president.cpu === null ? '' : '(CPU)'}`);
    const money = moneyElement('president-money', president.money);
    const place = document.createElement('span');
    place.className = 'president-place';
    place.textContent = squareName(president.position);
    const distance = document.createElement('span');
    distance.className = 'president-distance';
    distance.textContent = `目的地まで ${distanceOf(president, index)} マス`;
    const standing = ranking[index]!;
    const assets = document.createElement('span');
    assets.className = 'president-assets';
    assets.append('総資産 ', moneyElement('president-money', standing.totalAssets));
    const rank = document.createElement('span');
    rank.className = 'president-rank';
    rank.textContent = `${standing.rank}位`;
    item.append(name, money, place, distance, assets, rank);
    // コボルトが付いている社長と、休み・徐行の社長(あと何か月か)が分かるようにする。
    const conditions = conditionLabels(state, index);
    if (conditions.length > 0) {
      const condition = document.createElement('span');
      condition.className = 'president-conditions';
      for (const label of conditions) {
        const badge = document.createElement('span');
        badge.className = 'president-condition';
        badge.textContent = label;
        condition.append(badge);
      }
      item.append(condition);
    }
    list.append(item);
  });
  return list;
}

/**
 * 開始画面に戻るかを、ゲームの画面の上の窓で確かめる。戻るを押すと quit を呼び、続けるを押すか窓の外を押すか Esc で閉じる。
 */
function confirmQuit(quit: () => void): void {
  const close = (): void => {
    document.removeEventListener('keydown', onKey);
    layer.remove();
  };
  const onKey = (event: KeyboardEvent): void => {
    if (event.key === 'Escape') close();
  };
  const stay = actionButton('ゲームを続ける', 'cancel', close);
  const leave = actionButton('開始画面に戻る', 'primary', () => {
    close();
    quit();
  });
  const layer = dialog(
    '開始画面に戻る',
    element('h2', '', '開始画面に戻りますか？'),
    element('p', '', 'いまのゲームを中断して、開始画面に戻ります。'),
    element('p', '', '続きから再開できるのは、最後に自動保存されたところからです。'),
    element('div', 'buying-confirm-actions confirm-quit-actions', stay, leave),
  );
  layer.addEventListener('click', (event) => {
    if (event.target === layer) close();
  });
  document.addEventListener('keydown', onKey);
  document.body.append(layer);
  stay.focus();
}

/** ゲーム終了画面。総資産による最終順位と、各社長の所持金・所有物件・総資産、クイズの正答率と訪れた駅の数を出す。 */
function createEnding(state: GameState, board: Board, restart: () => void): HTMLElement {
  const ending = document.createElement('div');
  ending.className = 'ending';
  const card = document.createElement('section');
  card.className = 'ending-card';
  card.setAttribute('role', 'dialog');
  card.setAttribute('aria-label', 'ゲーム終了');

  const title = document.createElement('h2');
  title.textContent = 'ゲーム終了';
  const lead = document.createElement('p');
  const winners = standings(board, state)
    .filter((s) => s.rank === 1)
    .map((s) => `${state.presidents[s.president]!.name}社長`);
  lead.textContent = `${endingMessage(state)}総資産の1位は ${winners.join('、')} です。おつかれさまでした。`;

  const again = button('開始画面に戻る', true, restart);
  again.classList.add('primary');

  card.append(title, lead, ...assetsOverview(board, state), learningTable(board, state), again);
  ending.append(card);
  return ending;
}

const root = document.getElementById('app');
if (root) {
  fitToViewport(root);
  start(root, registerOffline(), browserStorage);
}
