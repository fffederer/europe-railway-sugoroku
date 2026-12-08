import type { RandomEventDefinition } from './types';

/**
 * 同梱のランダムイベント(チケット16で承認された8種)。効果の処理は、エンジンのイベントの表(engine/events.ts)にある。
 * 通れない駅間と対象の駅・物件は、格子の盤面に切り替えたとき(europe-map-grid 課題17)に、対象の地域と理由を変えずに付け直した。
 * 毎月の初めに、その月が条件に合うイベントを表の上から順に抽選し、最初に当たった1つだけが起きる。
 * chance(条件に合う月ごとの発生確率)と percent(物件の定価に対する割合)は、遊びながら調整する数値。
 * 金額には年数の補正値を掛けない(物件の価格が年数とともに上がらないので、割合で釣り合いを取る)。
 */
export const BUNDLED_EVENTS: RandomEventDefinition[] = [
  {
    id: 'alpine-snow',
    name: 'アルプスの大雪',
    description: 'アルプスに大雪が降り、峠を越える駅間(ルツェルン–ルガーノ、グルノーブル–トリノ、ファドゥーツ–インスブルック、クラーゲンフルト–ブレッド)が今月は通れません。',
    lesson: 'アルプス山脈は冬に雪が深く、高い峠の多くは10月から4月まで閉ざされる。そのため峠の下に長い鉄道トンネルが掘られた。',
    months: [12, 1, 2],
    chance: 0.3,
    effect: {
      kind: 'closeSections',
      // ゴッタルド、モン・スニ(フレジュス)、アールベルク、カラヴァンケン。
      sections: [
        { from: 'lucerne', to: 'lugano' },
        { from: 'grenoble', to: 'turin' },
        { from: 'vaduz', to: 'innsbruck' },
        { from: 'klagenfurt', to: 'bled' },
      ],
    },
  },
  {
    id: 'baltic-ice',
    name: 'バルト海の結氷',
    description: 'バルト海の北部が凍り、航路(ストックホルム–ヘルシンキ、ストックホルム–タリン、ヘルシンキ–タリン)が今月は通れません。',
    lesson: 'バルト海北部(ボスニア湾・フィンランド湾)は冬に凍り、2〜3月に氷が最も広がる。フィンランドは砕氷船で航路を保つ。',
    months: [1, 2, 3],
    chance: 0.3,
    effect: {
      kind: 'closeSections',
      sections: [
        { from: 'stockholm', to: 'helsinki' },
        { from: 'stockholm', to: 'tallinn' },
        { from: 'helsinki', to: 'tallinn' },
      ],
    },
  },
  {
    id: 'atlantic-storm',
    name: '北大西洋の冬の嵐',
    description: '大西洋から嵐がやって来て、航路(ホーリーヘッド–ダブリン、リバプール–ベルファスト、オールボー–トースハウン、トースハウン–セイジスフィヨルズル、コペンハーゲン–オスロ)が今月は通れません。',
    lesson: '北大西洋で発達した低気圧が、10月から3月を中心に北西ヨーロッパへ強い風をもたらす。嵐は真冬に最も強くなる。',
    months: [11, 12, 1, 2],
    chance: 0.2,
    effect: {
      kind: 'closeSections',
      sections: [
        { from: 'holyhead', to: 'dublin' },
        { from: 'liverpool', to: 'belfast' },
        { from: 'aalborg', to: 'torshavn' },
        { from: 'torshavn', to: 'seydisfjordur' },
        { from: 'copenhagen', to: 'oslo' },
      ],
    },
  },
  {
    id: 'danube-flood',
    name: 'ドナウ川の増水',
    description: 'ドナウ川が増水しました。ウィーン・ブラチスラバ・ブダペスト・ベオグラードの物件の持ち主は、持っている物件の価格の5%を修理費として払います。',
    lesson: 'ドナウ川はウィーン・ブラチスラバ・ブダペスト・ベオグラードの4つの首都を流れる国際河川。大雨が続くと、2002年や2013年のように流域で大きな洪水になる。',
    months: [5, 6, 7, 8],
    chance: 0.1,
    effect: {
      kind: 'ownersPay',
      target: { stations: ['vienna', 'bratislava', 'budapest', 'belgrade'] },
      percent: 5,
    },
  },
  {
    id: 'rose-harvest',
    name: 'バラの谷の花摘み',
    description: 'バラの谷で花摘みの季節です。カザンラクの「バラの谷のバラ畑」の持ち主は、物件の価格の30%を臨時収入として受け取ります。',
    lesson: 'ブルガリアのバルカン山脈の南にある「バラの谷」はバラ油の世界的な産地で、花摘みは5〜6月。',
    months: [5, 6],
    chance: 0.4,
    // カザンラクの農林の物件は「バラの谷のバラ畑」だけ。
    effect: { kind: 'ownersEarn', target: { stations: ['kazanlak'], industry: 'agriculture' }, percent: 30 },
  },
  {
    id: 'chernozem-harvest',
    name: '黒土地帯の豊作',
    description: '黒土地帯で小麦が豊作です。ザポリージャの「小麦畑」の持ち主は、物件の価格の30%を臨時収入として受け取ります。',
    lesson: 'ウクライナの農地の約6割は肥えた黒土(チェルノーゼム)で、主な穀物は冬小麦。秋にまいた冬小麦は、次の年の夏に収穫する。',
    // 冬小麦の収穫が始まる7月だけ(docs/data-review/17-random-events.md で人が決めた)。
    months: [7],
    chance: 0.4,
    // ザポリージャの農林の物件は「小麦畑」だけ。
    effect: { kind: 'ownersEarn', target: { stations: ['zaporizhzhia'], industry: 'agriculture' }, percent: 30 },
  },
  {
    id: 'mediterranean-vacation',
    name: '地中海の夏のバカンス',
    description: '地中海の海辺に観光客が集まっています。地中海沿岸の駅の観光の物件の持ち主は、物件の価格の10%を臨時収入として受け取ります。',
    lesson: '地中海性気候は、夏に雨が少なく乾いて晴れが続き、冬に雨が多い。',
    months: [7, 8],
    chance: 0.4,
    effect: {
      kind: 'ownersEarn',
      target: {
        stations: ['marseille', 'nice', 'barcelona', 'naples', 'valletta', 'athens'],
        industry: 'tourism',
      },
      percent: 10,
    },
  },
  {
    id: 'white-nights',
    name: '北欧の白夜',
    description: '夏至のころ、北の街は夜も明るく、夏至祭でにぎわっています。北緯55度より北の駅の観光の物件の持ち主は、物件の価格の10%を臨時収入として受け取ります。',
    lesson: '高緯度の地域は夏至のころ日が沈まない、または夜も薄明るい(白夜)。夏至祭がある。',
    months: [6],
    chance: 0.5,
    effect: {
      kind: 'ownersEarn',
      target: {
        // 北欧・バルト三国の北緯55度より北の駅と、サンクトペテルブルク(人の判断、2026-11-21 の範囲のまま)。
        // 観光の物件のない駅(オーフス、カルンボー、エルムフルト、セイジスフィヨルズル)は除く。
        stations: [
          'reykjavik', 'torshavn', 'copenhagen', 'odense', 'aalborg', 'esbjerg', 'vejle',
          'oslo', 'bergen', 'trondheim', 'stavanger', 'alesund', 'lillehammer', 'roros', 'bodo', 'narvik', 'tromso',
          'stockholm', 'gothenburg', 'uppsala', 'kiruna', 'malmo', 'linkoping', 'jonkoping', 'gavle', 'mora',
          'sundsvall', 'ostersund', 'lulea',
          'helsinki', 'turku', 'tampere', 'rovaniemi', 'oulu', 'kuopio', 'jyvaskyla', 'vaasa', 'joensuu', 'tornio',
          'tallinn', 'tartu', 'narva', 'riga', 'daugavpils', 'liepaja', 'klaipeda', 'siauliai',
          'saint-petersburg',
        ],
        industry: 'tourism',
      },
      percent: 10,
    },
  },
];
