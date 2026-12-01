// 価格の換算表(src/board/price-scale.ts)で代表の物件(samples.ts)を並べた一覧を、Markdown で出す。
//
//   npx vite-node scripts/property-prices/review.ts
//
// 換算表を直したら、出力で docs/data-review/property-rework-09-price-scale.md の「換算表」〜「代表の物件」を置き換える
// (「確認の結果」は人が書いた欄なので残す)。

import { SCALE_SAMPLES } from './samples';
import { formatScaleReview } from './scale-review';

process.stdout.write(formatScaleReview(SCALE_SAMPLES));
