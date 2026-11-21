/**
 * 自然地理ラベル: 盤面の背景に名称付きで描く山脈・河川・海・海峡。マスではなく、止まる対象にならない。
 * 位置は [緯度, 経度] で書く。label は名称を置く位置。line は河川の流れ(源流から河口へ)と山脈の尾根で、背景に線で描く。
 * 線は地図の上で形と位置関係が分かる程度に、主な都市や地点を結んで簡略化している。
 */

export type LatLon = [lat: number, lon: number];

export type NaturalFeature = {
  kind: 'mountains' | 'river' | 'sea' | 'strait';
  nameKana: string;
  nameEn: string;
  label: LatLon;
  line?: LatLon[];
};

export const BUNDLED_NATURAL_FEATURES: NaturalFeature[] = [
  // 山脈
  {
    kind: 'mountains',
    nameKana: 'アルプス山脈',
    nameEn: 'Alps',
    label: [46.9, 10.6],
    line: [[44.1, 7.0], [45.9, 7.0], [46.5, 8.5], [46.6, 10.5], [47.0, 12.5], [47.4, 14.5], [47.7, 16.0]],
  },
  {
    kind: 'mountains',
    nameKana: 'ピレネー山脈',
    nameEn: 'Pyrenees',
    label: [42.3, 0.6],
    line: [[43.3, -1.7], [42.8, 0.0], [42.5, 1.8], [42.4, 3.1]],
  },
  {
    kind: 'mountains',
    nameKana: 'カルパティア山脈',
    nameEn: 'Carpathians',
    label: [47.4, 23.4],
    line: [
      [48.2, 17.3], [49.0, 19.5], [49.2, 21.5], [48.5, 23.5], [47.6, 25.0],
      [46.5, 25.8], [45.6, 25.6], [45.4, 24.0], [45.3, 22.5], [44.7, 22.3],
    ],
  },
  {
    kind: 'mountains',
    nameKana: 'アペニン山脈',
    nameEn: 'Apennines',
    label: [42.9, 13.6],
    line: [[44.4, 8.9], [44.2, 10.5], [43.5, 12.2], [42.5, 13.3], [41.6, 14.3], [40.6, 15.8], [39.4, 16.2], [38.3, 15.9]],
  },
  {
    kind: 'mountains',
    nameKana: 'スカンディナヴィア山脈',
    nameEn: 'Scandinavian Mountains',
    label: [64.5, 14.5],
    line: [[59.5, 7.5], [61.5, 8.5], [63.0, 11.5], [65.5, 13.8], [68.0, 17.0], [69.5, 20.0]],
  },
  {
    kind: 'mountains',
    nameKana: 'バルカン山脈',
    nameEn: 'Balkan Mountains',
    label: [43.2, 25.4],
    line: [[43.6, 22.6], [42.85, 24.2], [42.75, 25.5], [42.7, 27.6]],
  },
  {
    kind: 'mountains',
    nameKana: 'ディナル・アルプス山脈',
    nameEn: 'Dinaric Alps',
    label: [43.5, 18.0],
    line: [[45.6, 14.3], [44.8, 15.8], [43.8, 17.2], [42.9, 18.8], [42.3, 19.9]],
  },
  // 河川
  {
    kind: 'river',
    nameKana: 'ライン川',
    nameEn: 'Rhine',
    label: [50.6, 7.3],
    line: [
      [46.63, 8.67], [46.85, 9.53], [47.48, 9.65], [47.66, 9.17], [47.7, 8.63], [47.56, 7.59],
      [48.58, 7.75], [49.49, 8.47], [50.0, 8.27], [50.36, 7.6], [50.73, 7.1], [50.94, 6.96],
      [51.23, 6.77], [51.83, 6.25], [51.85, 5.87], [51.92, 4.48], [51.98, 4.12],
    ],
  },
  {
    kind: 'river',
    nameKana: 'ドナウ川',
    nameEn: 'Danube',
    label: [43.9, 24.6],
    line: [
      [47.95, 8.5], [48.4, 9.99], [49.02, 12.1], [48.57, 13.46], [48.3, 14.29], [48.21, 16.37],
      [48.14, 17.11], [47.8, 18.74], [47.5, 19.04], [45.99, 18.68], [45.35, 19.0], [45.25, 19.85],
      [44.82, 20.46], [44.72, 22.4], [43.99, 22.88], [43.85, 25.97], [44.12, 27.26], [45.27, 27.96],
      [45.43, 28.0], [45.18, 28.8], [45.16, 29.65],
    ],
  },
  {
    kind: 'river',
    nameKana: 'エルベ川',
    nameEn: 'Elbe',
    label: [52.6, 11.3],
    line: [
      [50.78, 15.54], [50.21, 15.83], [50.03, 15.2], [50.35, 14.47], [50.66, 14.03], [51.05, 13.74],
      [52.13, 11.63], [53.0, 11.75], [53.55, 9.99], [53.87, 8.7],
    ],
  },
  {
    kind: 'river',
    nameKana: 'オーデル川',
    nameEn: 'Oder',
    label: [52.0, 15.3],
    line: [
      [49.61, 17.52], [49.84, 18.29], [50.67, 17.93], [51.11, 17.03], [51.66, 16.08], [52.35, 14.55],
      [53.43, 14.55], [53.75, 14.3],
    ],
  },
  {
    kind: 'river',
    nameKana: 'セーヌ川',
    nameEn: 'Seine',
    label: [49.25, 1.2],
    line: [[47.49, 4.72], [48.3, 4.08], [48.38, 2.95], [48.54, 2.66], [48.86, 2.35], [49.44, 1.1], [49.49, 0.11]],
  },
  {
    kind: 'river',
    nameKana: 'ロワール川',
    nameEn: 'Loire',
    label: [47.6, 0.2],
    line: [[44.84, 4.22], [46.04, 4.07], [46.99, 3.16], [47.9, 1.9], [47.39, 0.69], [47.4, -0.55], [47.22, -1.55], [47.27, -2.2]],
  },
  {
    kind: 'river',
    nameKana: 'ローヌ川',
    nameEn: 'Rhône',
    label: [44.9, 4.4],
    line: [[46.57, 8.38], [46.23, 7.36], [46.4, 6.93], [46.2, 6.15], [45.76, 4.83], [44.93, 4.89], [43.95, 4.81], [43.68, 4.63], [43.33, 4.84]],
  },
  {
    kind: 'river',
    nameKana: 'ガロンヌ川',
    nameEn: 'Garonne',
    label: [44.25, 1.0],
    line: [[42.8, 0.9], [43.11, 0.72], [43.6, 1.44], [44.2, 0.62], [44.5, 0.17], [44.84, -0.57], [45.03, -0.55], [45.6, -1.05]],
  },
  {
    kind: 'river',
    nameKana: 'ポー川',
    nameEn: 'Po',
    label: [44.8, 10.6],
    line: [[44.7, 7.09], [45.07, 7.69], [45.05, 9.69], [45.13, 10.02], [44.9, 11.6], [44.95, 12.5]],
  },
  {
    kind: 'river',
    nameKana: 'テムズ川',
    nameEn: 'Thames',
    label: [51.3, -1.0],
    line: [[51.69, -2.03], [51.75, -1.26], [51.46, -0.97], [51.5, -0.12], [51.5, 0.7]],
  },
  {
    kind: 'river',
    nameKana: 'ヴィスワ川',
    nameEn: 'Vistula',
    label: [53.2, 19.4],
    line: [[49.6, 19.0], [50.05, 19.94], [50.68, 21.75], [52.23, 21.01], [52.55, 19.7], [53.01, 18.6], [54.35, 18.95]],
  },
  {
    kind: 'river',
    nameKana: 'ドニプロ川',
    nameEn: 'Dnieper',
    label: [48.9, 33.9],
    line: [
      [55.9, 33.5], [54.78, 32.05], [54.51, 30.42], [53.9, 30.33], [52.36, 30.39], [50.45, 30.52],
      [49.07, 33.42], [48.46, 35.04], [47.84, 35.14], [46.64, 32.62], [46.5, 32.2],
    ],
  },
  {
    kind: 'river',
    nameKana: 'ヴォルガ川',
    nameEn: 'Volga',
    label: [57.3, 36.0],
    line: [
      [57.25, 32.47], [56.86, 35.9], [57.63, 39.87], [56.33, 44.0], [55.8, 49.1], [53.2, 50.1],
      [48.7, 44.5], [46.35, 48.04], [45.8, 47.6],
    ],
  },
  {
    kind: 'river',
    nameKana: 'テージョ川',
    nameEn: 'Tagus',
    label: [39.6, -6.0],
    line: [[40.33, -1.7], [40.03, -3.6], [39.86, -4.02], [39.96, -4.83], [39.72, -6.88], [39.24, -8.68], [38.7, -9.15]],
  },
  {
    kind: 'river',
    nameKana: 'テヴェレ川',
    nameEn: 'Tiber',
    label: [42.7, 12.0],
    line: [[43.78, 12.03], [43.1, 12.4], [42.46, 12.39], [41.9, 12.48], [41.74, 12.24]],
  },
  {
    kind: 'river',
    nameKana: 'ドウロ川',
    nameEn: 'Douro',
    label: [41.75, -5.4],
    line: [[41.95, -2.93], [41.77, -2.47], [41.67, -3.69], [41.52, -5.0], [41.5, -5.75], [41.03, -6.9], [41.14, -8.66]],
  },
  {
    kind: 'river',
    nameKana: 'グアダルキビル川',
    nameEn: 'Guadalquivir',
    label: [37.75, -4.6],
    line: [[37.95, -2.95], [38.04, -4.05], [37.88, -4.78], [37.38, -5.99], [36.79, -6.36]],
  },
  {
    kind: 'river',
    nameKana: 'アルノ川',
    nameEn: 'Arno',
    label: [43.55, 10.9],
    line: [[43.87, 11.7], [43.5, 11.8], [43.77, 11.26], [43.72, 10.4], [43.68, 10.28]],
  },
  {
    kind: 'river',
    nameKana: 'ダウガヴァ川',
    nameEn: 'Daugava',
    label: [56.35, 26.0],
    line: [[56.85, 32.6], [55.19, 30.2], [55.49, 28.78], [55.87, 26.54], [56.65, 25.2], [57.05, 24.03]],
  },
  {
    kind: 'river',
    nameKana: 'ネマン川',
    nameEn: 'Neman',
    label: [55.2, 22.7],
    line: [[53.6, 27.1], [53.68, 23.83], [54.9, 23.9], [55.08, 21.88], [55.3, 21.3]],
  },
  {
    kind: 'river',
    nameKana: 'ドニエストル川',
    nameEn: 'Dniester',
    label: [48.1, 27.6],
    line: [
      [49.25, 22.95], [49.12, 24.72], [48.64, 25.73], [48.45, 27.8], [48.16, 28.3], [47.77, 29.0],
      [46.83, 29.48], [46.35, 30.2],
    ],
  },
  {
    kind: 'river',
    nameKana: 'ヴァルダル川',
    nameEn: 'Vardar',
    label: [41.45, 22.25],
    line: [[41.8, 20.9], [42.0, 21.43], [41.72, 21.78], [41.14, 22.5], [40.6, 22.7]],
  },
  // 海
  { kind: 'sea', nameKana: '大西洋', nameEn: 'Atlantic Ocean', label: [47.0, -14.0] },
  { kind: 'sea', nameKana: '北海', nameEn: 'North Sea', label: [56.0, 3.0] },
  { kind: 'sea', nameKana: 'ノルウェー海', nameEn: 'Norwegian Sea', label: [66.5, 2.0] },
  { kind: 'sea', nameKana: 'バルト海', nameEn: 'Baltic Sea', label: [57.0, 19.3] },
  { kind: 'sea', nameKana: 'ビスケー湾', nameEn: 'Bay of Biscay', label: [45.3, -4.5] },
  { kind: 'sea', nameKana: 'アイリッシュ海', nameEn: 'Irish Sea', label: [53.9, -5.2] },
  { kind: 'sea', nameKana: '地中海', nameEn: 'Mediterranean Sea', label: [38.5, 5.5] },
  { kind: 'sea', nameKana: 'ティレニア海', nameEn: 'Tyrrhenian Sea', label: [39.8, 12.0] },
  { kind: 'sea', nameKana: 'アドリア海', nameEn: 'Adriatic Sea', label: [42.7, 15.4] },
  { kind: 'sea', nameKana: 'イオニア海', nameEn: 'Ionian Sea', label: [37.8, 18.5] },
  { kind: 'sea', nameKana: 'エーゲ海', nameEn: 'Aegean Sea', label: [38.8, 25.0] },
  { kind: 'sea', nameKana: '黒海', nameEn: 'Black Sea', label: [43.4, 34.0] },
  { kind: 'sea', nameKana: 'アゾフ海', nameEn: 'Sea of Azov', label: [46.1, 36.6] },
  { kind: 'sea', nameKana: 'ボスニア湾', nameEn: 'Gulf of Bothnia', label: [62.6, 19.8] },
  { kind: 'sea', nameKana: 'フィンランド湾', nameEn: 'Gulf of Finland', label: [59.95, 27.0] },
  { kind: 'sea', nameKana: 'リガ湾', nameEn: 'Gulf of Riga', label: [57.6, 23.4] },
  // 海峡
  { kind: 'strait', nameKana: 'ドーバー海峡', nameEn: 'Strait of Dover', label: [50.95, 1.45] },
  { kind: 'strait', nameKana: 'ジブラルタル海峡', nameEn: 'Strait of Gibraltar', label: [35.95, -5.6] },
  { kind: 'strait', nameKana: 'ボスポラス海峡', nameEn: 'Bosporus', label: [41.55, 29.1] },
  { kind: 'strait', nameKana: 'ダーダネルス海峡', nameEn: 'Dardanelles', label: [40.2, 26.4] },
  { kind: 'strait', nameKana: 'エーレスンド海峡', nameEn: 'Øresund', label: [56.35, 12.7] },
  { kind: 'strait', nameKana: 'カテガット海峡', nameEn: 'Kattegat', label: [56.9, 11.4] },
  { kind: 'strait', nameKana: 'スカゲラク海峡', nameEn: 'Skagerrak', label: [57.95, 9.0] },
];
