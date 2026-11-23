import type { Station } from './links';

/**
 * 試しに使う、ベネルクス〜ライン・ルール地方の24駅。位置は各都市の中央駅(複数あるときは代表の駅)。
 * 日本語名は CONTEXT.md の地名表記に合わせたカタカナ。
 */
export const TRIAL_STATIONS: Station[] = [
  { name: 'アムステルダム', lat: 52.3789, lon: 4.9003 }, // Amsterdam Centraal
  { name: 'ロッテルダム', lat: 51.9249, lon: 4.469 }, // Rotterdam Centraal
  { name: 'ハーグ', lat: 52.0808, lon: 4.3245 }, // Den Haag Centraal
  { name: 'ユトレヒト', lat: 52.0894, lon: 5.11 }, // Utrecht Centraal
  { name: 'アイントホーフェン', lat: 51.4433, lon: 5.4812 }, // Eindhoven Centraal
  { name: 'フローニンゲン', lat: 53.2108, lon: 6.5642 }, // Groningen
  { name: 'ブリュッセル', lat: 50.8455, lon: 4.3571 }, // Bruxelles-Central(南駅・北駅も半径3kmの中)
  { name: 'アントウェルペン', lat: 51.2172, lon: 4.4211 }, // Antwerpen-Centraal
  { name: 'ヘント', lat: 51.0357, lon: 3.7106 }, // Gent-Sint-Pieters
  { name: 'ブルッヘ', lat: 51.1972, lon: 3.2168 }, // Brugge
  { name: 'リエージュ', lat: 50.6245, lon: 5.5667 }, // Liège-Guillemins
  { name: 'ルクセンブルク', lat: 49.5999, lon: 6.1338 }, // Gare de Luxembourg
  { name: 'リール', lat: 50.6366, lon: 3.071 }, // Lille-Flandres(リール・ウロップも半径3kmの中)
  { name: 'ケルン', lat: 50.943, lon: 6.9589 }, // Köln Hbf
  { name: 'デュッセルドルフ', lat: 51.2199, lon: 6.7942 }, // Düsseldorf Hbf
  { name: 'エッセン', lat: 51.4514, lon: 7.014 }, // Essen Hbf
  { name: 'ドルトムント', lat: 51.5178, lon: 7.4593 }, // Dortmund Hbf
  { name: 'ボン', lat: 50.732, lon: 7.0973 }, // Bonn Hbf
  { name: 'アーヘン', lat: 50.7678, lon: 6.0913 }, // Aachen Hbf
  { name: 'ミュンスター', lat: 51.9566, lon: 7.6352 }, // Münster Hbf
  { name: 'ブレーメン', lat: 53.0833, lon: 8.8136 }, // Bremen Hbf
  { name: 'コブレンツ', lat: 50.3511, lon: 7.5886 }, // Koblenz Hbf
  { name: 'トリーア', lat: 49.757, lon: 6.6516 }, // Trier Hbf
  { name: 'フランクフルト', lat: 50.107, lon: 8.6633 }, // Frankfurt (Main) Hbf
];
