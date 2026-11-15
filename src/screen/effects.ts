/**
 * 地図の上に重ねる演出。目的地に着いたときの花火と、次の目的地を決めるルーレット。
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

const CELEBRATION_MILLISECONDS = 4000;

/** 到着の演出に出す内容。reward は表示用に整えた援助金の額。 */
export type Arrival = { president: string; station: string; reward: string };

/** 目的地に着いたときの演出。花火を上げ、「おめでとう！」と到着した社長・駅・援助金を出す。 */
export function playCelebration(host: HTMLElement, arrival: Arrival, onDone: () => void): void {
  const layer = document.createElement('div');
  layer.className = 'celebration';
  layer.setAttribute('role', 'status');
  const canvas = document.createElement('canvas');
  canvas.className = 'celebration-fireworks';
  canvas.setAttribute('aria-hidden', 'true');
  const banner = document.createElement('div');
  banner.className = 'celebration-banner';
  banner.append(
    paragraph('celebration-title', '🎉 おめでとう！ 🎉'),
    paragraph('celebration-who', `${arrival.president} ${arrival.station}に一番乗り！`),
    paragraph('celebration-reward', `援助金 ${arrival.reward}`),
  );
  layer.append(canvas, banner, paragraph('effect-skip', '押すと先へ進みます'));
  host.append(layer);

  const stopFireworks = prefersReducedMotion() ? () => {} : startFireworks(canvas);
  let finished = false;
  const finish = (): void => {
    if (finished) return;
    finished = true;
    window.clearTimeout(timer);
    stopFireworks();
    layer.remove();
    onDone();
  };
  const timer = window.setTimeout(finish, CELEBRATION_MILLISECONDS);
  layer.addEventListener('click', finish);
}

type Spark = { x: number; y: number; vx: number; vy: number; life: number; hue: number };

const BURST_INTERVAL_MILLISECONDS = 220;
const SPARKS_PER_BURST = 56;

/** 花火を canvas に描き続ける。返した関数を呼ぶと止まる。 */
function startFireworks(canvas: HTMLCanvasElement): () => void {
  const context = canvas.getContext('2d');
  if (!context) return () => {};
  const width = (canvas.width = canvas.clientWidth);
  const height = (canvas.height = canvas.clientHeight);
  let sparks: Spark[] = [];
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

  const draw = (now: number): void => {
    if (now - lastBurst > BURST_INTERVAL_MILLISECONDS) {
      burst();
      lastBurst = now;
    }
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
    frame = window.requestAnimationFrame(draw);
  };
  frame = window.requestAnimationFrame(draw);
  return () => window.cancelAnimationFrame(frame);
}

/** リールが止まるまでに出す駅名の数。 */
const REEL_STEPS = 20;
const REEL_FIRST_MILLISECONDS = 55;
/** 1つ進むごとに、次が出るまでの時間をこの倍率で延ばす(だんだん遅くなる)。 */
const REEL_SLOWDOWN = 1.1;
const DECIDED_MILLISECONDS = 1800;

/**
 * 目的地を決めるルーレット。画面の中央のリールで候補の駅名が回り、だんだん遅くなって chosen で止まる。
 * heading は「次の目的地は…」などの見出し、candidates は候補の駅名。
 */
export function playRoulette(
  host: HTMLElement,
  heading: string,
  candidates: string[],
  chosen: string,
  onDone: () => void,
): void {
  const layer = document.createElement('div');
  layer.className = 'roulette';
  layer.setAttribute('role', 'status');
  const reel = document.createElement('div');
  reel.className = 'roulette-reel';
  const box = document.createElement('div');
  box.className = 'roulette-box';
  box.append(
    paragraph('roulette-heading', heading),
    reel,
    paragraph('roulette-result', 'に決定！'),
  );
  layer.append(box, paragraph('effect-skip', '押すと先へ進みます'));
  host.append(layer);

  /** リールの駅名を入れ替える。要素を作り直して、上から流れ込む動きをやり直す。 */
  const show = (name: string): void => {
    const element = document.createElement('span');
    element.className = 'roulette-name';
    element.textContent = name;
    reel.replaceChildren(element);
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
  const decide = (): void => {
    decided = true;
    window.clearTimeout(timer);
    show(chosen);
    layer.classList.add('is-decided');
    timer = window.setTimeout(finish, DECIDED_MILLISECONDS);
  };
  // 回っている間に押すと止まり、止まったあとに押すと閉じる。
  layer.addEventListener('click', () => (decided ? finish() : decide()));

  if (prefersReducedMotion()) {
    decide();
    return;
  }
  let previous = '';
  const spin = (step: number, wait: number): void => {
    if (step >= REEL_STEPS) {
      decide();
      return;
    }
    // 同じ駅名が続くと止まって見えるので、直前とは別の駅名を出す。
    const others = candidates.filter((name) => name !== previous);
    previous = others[Math.floor(Math.random() * others.length)] ?? chosen;
    show(previous);
    timer = window.setTimeout(() => spin(step + 1, wait * REEL_SLOWDOWN), wait);
  };
  spin(0, REEL_FIRST_MILLISECONDS);
}
