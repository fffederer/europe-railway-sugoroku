import { MONEY_UNIT } from '../board/types';
import { formatMoney } from './money';

/**
 * 地図の上に重ねる演出。目的地に着いたときのお祝いと、
 * 次の目的地、プラスマス・マイナスマスの金額、カードマスのカードを決めるルーレット。
 * どちらも見た目だけのもので、結果はエンジンが決めている。押すと先へ進める。
 * 動きを減らす設定の利用者には、動きを省いて結果だけを出す。
 */

function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function paragraph(className: string, text: string): HTMLParagraphElement {
  const element = document.createElement('p');
  element.className = className;
  element.textContent = text;
  return element;
}

const CELEBRATION_MILLISECONDS = 4800;
/** 援助金の額を 0 から数え上げる時間。 */
const COUNT_UP_MILLISECONDS = 1800;

/** 到着の演出に出す内容。reward は援助金の額(円)。 */
export type Arrival = { president: string; station: string; reward: number };

/**
 * 目的地に着いたときの演出。花火を上げて紙吹雪を降らせ、
 * 「おめでとう！」と到着した社長・駅を出し、援助金の額を 0 から数え上げる。
 */
export function playCelebration(host: HTMLElement, arrival: Arrival, onDone: () => void): void {
  const layer = document.createElement('div');
  layer.className = 'celebration';
  layer.setAttribute('role', 'status');
  const canvas = document.createElement('canvas');
  canvas.className = 'celebration-fireworks';
  canvas.setAttribute('aria-hidden', 'true');
  const amount = document.createElement('span');
  amount.className = 'celebration-amount';
  const reward = paragraph('celebration-reward', '援助金 ');
  reward.append(amount);
  const banner = document.createElement('div');
  banner.className = 'celebration-banner';
  banner.append(
    paragraph('celebration-title', '🎉 おめでとう！ 🎉'),
    paragraph('celebration-who', `${arrival.president} ${arrival.station}に一番乗り！`),
    reward,
  );
  layer.append(canvas, banner, paragraph('effect-skip', '押すと先へ進みます'));
  host.append(layer);

  const still = prefersReducedMotion();
  const stopSky = still ? () => {} : startSky(canvas);
  const stopCount = still
    ? showAmount(amount, arrival.reward)
    : countUp(amount, arrival.reward, COUNT_UP_MILLISECONDS);
  let finished = false;
  const finish = (): void => {
    if (finished) return;
    finished = true;
    window.clearTimeout(timer);
    stopSky();
    stopCount();
    layer.remove();
    onDone();
  };
  const timer = window.setTimeout(finish, CELEBRATION_MILLISECONDS);
  layer.addEventListener('click', finish);
}

/** 金額をそのまま出す。countUp と同じく、止めるための関数を返す。 */
function showAmount(target: HTMLElement, yen: number): () => void {
  target.textContent = formatMoney(yen);
  return () => {};
}

/**
 * 金額を 0 から yen まで数え上げる。はじめは速く、終わりに向けてゆっくりになる。
 * 数え終わると、金額を少し弾ませる。返した関数を呼ぶと止まる。
 */
function countUp(target: HTMLElement, yen: number, milliseconds: number): () => void {
  let frame = 0;
  let startedAt: number | null = null;
  const draw = (now: number): void => {
    startedAt ??= now;
    const progress = Math.min((now - startedAt) / milliseconds, 1);
    const eased = 1 - (1 - progress) ** 3;
    // 途中の額も、ゲームの金額と同じ10万円単位にそろえる。
    target.textContent = formatMoney(Math.round((yen * eased) / MONEY_UNIT) * MONEY_UNIT);
    if (progress < 1) {
      frame = window.requestAnimationFrame(draw);
    } else {
      target.classList.add('is-counted');
    }
  };
  target.textContent = formatMoney(0);
  frame = window.requestAnimationFrame(draw);
  return () => window.cancelAnimationFrame(frame);
}

type Spark = { x: number; y: number; vx: number; vy: number; life: number; hue: number };

/** 紙吹雪の1枚。spin は回る速さ、sway は左右に揺れる位相。 */
type Confetto = {
  x: number;
  y: number;
  fall: number;
  width: number;
  height: number;
  angle: number;
  spin: number;
  sway: number;
  color: string;
};

const BURST_INTERVAL_MILLISECONDS = 220;
const SPARKS_PER_BURST = 56;
const CONFETTI_PER_FRAME = 2;
const CONFETTI_COLORS = ['#e63946', '#ffd54a', '#1d6fd6', '#23894b', '#ff7ab8', '#ffffff', '#7c3aed'];

/** 花火と、上から降る紙吹雪を canvas に描き続ける。返した関数を呼ぶと止まる。 */
function startSky(canvas: HTMLCanvasElement): () => void {
  const context = canvas.getContext('2d');
  if (!context) return () => {};
  const width = (canvas.width = canvas.clientWidth);
  const height = (canvas.height = canvas.clientHeight);
  let sparks: Spark[] = [];
  let confetti: Confetto[] = [];
  let lastBurst = -Infinity;
  let frame = 0;

  const burst = (): void => {
    const x = width * (0.12 + Math.random() * 0.76);
    const y = height * (0.12 + Math.random() * 0.5);
    const hue = Math.random() * 360;
    for (let i = 0; i < SPARKS_PER_BURST; i++) {
      const angle = (Math.PI * 2 * i) / SPARKS_PER_BURST;
      const speed = 2 + Math.random() * 5;
      sparks.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 1,
        hue: hue + Math.random() * 40,
      });
    }
  };

  const drop = (): void => {
    confetti.push({
      x: Math.random() * width,
      y: -12,
      fall: 2.2 + Math.random() * 2.6,
      width: 7 + Math.random() * 6,
      height: 10 + Math.random() * 8,
      angle: Math.random() * Math.PI,
      spin: (Math.random() - 0.5) * 0.3,
      sway: Math.random() * Math.PI * 2,
      color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)]!,
    });
  };

  const draw = (now: number): void => {
    if (now - lastBurst > BURST_INTERVAL_MILLISECONDS) {
      burst();
      lastBurst = now;
    }
    for (let i = 0; i < CONFETTI_PER_FRAME; i++) drop();
    context.clearRect(0, 0, width, height);

    for (const spark of sparks) {
      spark.x += spark.vx;
      spark.y += spark.vy;
      // 少しずつ遅くなり、下へ落ちていく。
      spark.vx *= 0.97;
      spark.vy = spark.vy * 0.97 + 0.06;
      spark.life -= 0.014;
      context.globalAlpha = Math.max(spark.life, 0);
      context.fillStyle = `hsl(${spark.hue}, 100%, 68%)`;
      context.beginPath();
      context.arc(spark.x, spark.y, 3.6, 0, Math.PI * 2);
      context.fill();
    }
    sparks = sparks.filter((spark) => spark.life > 0);

    context.globalAlpha = 1;
    for (const piece of confetti) {
      // ひらひらと左右に揺れ、回りながら落ちる。
      piece.sway += 0.08;
      piece.x += Math.sin(piece.sway) * 1.4;
      piece.y += piece.fall;
      piece.angle += piece.spin;
      context.save();
      context.translate(piece.x, piece.y);
      context.rotate(piece.angle);
      // 回っている紙が薄く見える向きを、縦の縮みで表す。
      context.scale(1, Math.cos(piece.sway * 1.7));
      context.fillStyle = piece.color;
      context.fillRect(-piece.width / 2, -piece.height / 2, piece.width, piece.height);
      context.restore();
    }
    confetti = confetti.filter((piece) => piece.y < height + 20);

    frame = window.requestAnimationFrame(draw);
  };
  frame = window.requestAnimationFrame(draw);
  return () => window.cancelAnimationFrame(frame);
}

/**
 * 見せたいものを地図に出している間、操作を止めて待つ。押すと先へ進める。
 * 地図は隠さず、押せる透明な幕だけを重ねる。
 */
export function holdSpotlight(host: HTMLElement, milliseconds: number, onDone: () => void): void {
  const layer = document.createElement('div');
  layer.className = 'spotlight';
  host.append(layer);
  let finished = false;
  const finish = (): void => {
    if (finished) return;
    finished = true;
    window.clearTimeout(timer);
    layer.remove();
    onDone();
  };
  const timer = window.setTimeout(finish, milliseconds);
  layer.addEventListener('click', finish);
}

const REEL_FIRST_MILLISECONDS = 50;
/** 1つ進むごとに、次が入ってくるまでの時間をこの倍率で延ばす(だんだん遅くなる)。 */
const REEL_SLOWDOWN = 1.1;

/**
 * ルーレットの種類ごとの長さ。steps はリールが止まるまでに上から入ってくる候補の数、
 * decidedMilliseconds は止まったあとに結果を見せておく時間。
 * 目的地は約3秒かけて回す。プラスマス・マイナスマス・カードマスは何度も止まるので、約1.4秒で止め、結果を見せる時間も短くする。
 */
const REEL_PACES = {
  destination: { steps: 22, decidedMilliseconds: 2000 },
  plus: { steps: 14, decidedMilliseconds: 650 },
  minus: { steps: 14, decidedMilliseconds: 650 },
  card: { steps: 14, decidedMilliseconds: 900 },
} as const;

/**
 * ルーレットに出す内容。kind は何を決めるか(目的地、プラスマスの金額、マイナスマスの金額、カードマスのカード)。
 * heading は見出し、candidates は候補、chosen は決まったもの、result は止まったあとに出す文。
 */
export type Roulette = {
  kind: keyof typeof REEL_PACES;
  heading: string;
  candidates: string[];
  chosen: string;
  result: string;
};

/**
 * ルーレット。画面の中央の3段のリールを、候補が上から下へ流れ、
 * だんだん遅くなって、中段に chosen が来たところで止まる。
 */
export function playRoulette(host: HTMLElement, roulette: Roulette, onDone: () => void): void {
  const { kind, heading, candidates, chosen, result } = roulette;
  const { steps, decidedMilliseconds } = REEL_PACES[kind];
  const layer = document.createElement('div');
  layer.className = `roulette roulette-${kind}`;
  layer.setAttribute('role', 'status');
  const reel = document.createElement('div');
  reel.className = 'roulette-reel';
  const box = document.createElement('div');
  box.className = 'roulette-box';
  box.append(paragraph('roulette-heading', heading), reel, paragraph('roulette-result', result));
  layer.append(box, paragraph('effect-skip', '押すと先へ進みます'));
  host.append(layer);

  // 上下の段には、決まったものとは別の候補を出す。直前と同じ候補は続けない。
  const fillers = candidates.filter((name) => name !== chosen);
  let lastFiller = '';
  const filler = (): string => {
    const others = fillers.filter((name) => name !== lastFiller);
    lastFiller = others[Math.floor(Math.random() * others.length)] ?? fillers[0] ?? chosen;
    return lastFiller;
  };

  /**
   * リールに候補を並べる(上の段から順)。rollMilliseconds を渡すと、1段分だけ上から流れ込む。
   * 流れ込むときは、下へ出ていく段も含めた4つを渡す。
   */
  const show = (names: string[], rollMilliseconds?: number): void => {
    const strip = document.createElement('div');
    strip.className = 'roulette-strip';
    if (rollMilliseconds !== undefined) {
      strip.classList.add('is-rolling');
      strip.style.animationDuration = `${rollMilliseconds}ms`;
    }
    strip.append(...names.map((name) => paragraph('roulette-row', name)));
    reel.replaceChildren(strip);
  };

  let timer = 0;
  let decided = false;
  let finished = false;
  const finish = (): void => {
    if (finished) return;
    finished = true;
    window.clearTimeout(timer);
    layer.remove();
    onDone();
  };
  /** chosen を中段にして止める。上下の段には top と bottom を出す。 */
  const decide = (top: string, bottom: string): void => {
    decided = true;
    window.clearTimeout(timer);
    show([top, chosen, bottom]);
    layer.classList.add('is-decided');
    timer = window.setTimeout(finish, decidedMilliseconds);
  };
  // 回っている間に押すと止まり、止まったあとに押すと閉じる。
  layer.addEventListener('click', () => (decided ? finish() : decide(filler(), filler())));

  if (prefersReducedMotion()) {
    decide(filler(), filler());
    return;
  }

  // 見えている3段(上・中・下)。1つ進むごとに、上から新しい候補が入り、下の段が出ていく。
  let visible = [filler(), filler(), filler()];
  const spin = (step: number, wait: number): void => {
    if (step >= steps) {
      decide(visible[0]!, visible[2]!);
      return;
    }
    // 最後から2つ目に決まったものを入れると、最後の1つが入ったときに中段へ来る。
    const entering = step === steps - 2 ? chosen : filler();
    show([entering, ...visible], wait);
    visible = [entering, visible[0]!, visible[1]!];
    timer = window.setTimeout(() => spin(step + 1, wait * REEL_SLOWDOWN), wait);
  };
  spin(0, REEL_FIRST_MILLISECONDS);
}
