import { readFile, writeFile } from 'node:fs/promises';
import { defineConfig, type Plugin } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { parsePropertyTable } from './src/board/property-table';
import { PROPERTY_TABLE_ENDPOINT } from './src/edit/property-sheet';

/** 物件データの表(TSV)のファイル。物件の表の編集画面が、開発用サーバーを通して読み書きする。 */
const PROPERTY_TABLE_FILE = new URL('./src/board/properties.tsv', import.meta.url);

/**
 * 開発用サーバー(npm run dev)でだけ、物件データの表を読み書きする口を開く。公開するビルドには含めない(apply: 'serve')。
 * GET で表の文字列を返し、PUT で受け取った文字列を UTF-8 のまま書き込む。読めない表は書き込まない。
 */
function propertyTableFile(): Plugin {
  return {
    name: 'property-table-file',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use(PROPERTY_TABLE_ENDPOINT, (req, res) => {
        const reply = (status: number, text: string): void => {
          res.statusCode = status;
          res.setHeader('Content-Type', 'text/plain; charset=utf-8');
          res.end(text);
        };
        if (req.method === 'GET') {
          readFile(PROPERTY_TABLE_FILE, 'utf8').then(
            (text) => reply(200, text),
            (error: unknown) => reply(500, String(error)),
          );
          return;
        }
        if (req.method !== 'PUT') return reply(405, 'GET か PUT で呼んでください。');
        const chunks: Buffer[] = [];
        req.on('data', (chunk: Buffer) => chunks.push(chunk));
        req.on('end', () => {
          const text = Buffer.concat(chunks).toString('utf8');
          const result = parsePropertyTable(text);
          if (!result.ok) {
            const list = result.problems.map((p) => `${p.line}行目の${p.column}: ${p.message}`).join('\n');
            return reply(400, `物件データの表として読めないので、書き込みませんでした。\n${list}`);
          }
          writeFile(PROPERTY_TABLE_FILE, text, 'utf8').then(
            () => reply(200, `${result.rows.length} 行を書き込みました。`),
            (error: unknown) => reply(500, String(error)),
          );
        });
      });
    },
  };
}

export default defineConfig({
  // 公開先(GitHub Pages)ではリポジトリ名の下に置かれるので、どの場所に置いても動くよう、相対パスで読み込む。
  base: './',
  // ゲームの画面(index.html)と、クイズの編集画面(editor.html)の2ページ。
  // 開発用の画面(board-dev.html・property-editor.html)は、npm run dev でだけ開き、ビルドには含めない。
  build: {
    rollupOptions: {
      input: { main: 'index.html', editor: 'editor.html' },
    },
  },
  plugins: [
    propertyTableFile(),
    VitePWA({
      // 新しい版は読み込んだあと待たせておき、画面の側で切り替える時を決める(ゲームの途中では切り替えない)。
      registerType: 'prompt',
      // アイコンなど public のファイルは、下の globPatterns で保存の対象になる。
      includeAssets: [],
      includeManifestIcons: false,
      manifest: {
        name: 'ヨーロッパ鉄道すごろく',
        short_name: '鉄道すごろく',
        description: 'ヨーロッパの地図の上をサイコロで旅して、物件を買い、総資産を競う鉄道すごろく。',
        lang: 'ja',
        start_url: '.',
        scope: '.',
        display: 'fullscreen',
        display_override: ['fullscreen', 'standalone'],
        // 縦向きでも横向きでも遊べる。
        orientation: 'any',
        background_color: '#e9eef2',
        theme_color: '#14213d',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // 地図のデータ(json)も含めて、遊ぶのに要るファイルをすべて初回に保存する。
        globPatterns: ['**/*.{js,css,html,json,svg,png}'],
        cleanupOutdatedCaches: true,
      },
    }),
  ],
});
