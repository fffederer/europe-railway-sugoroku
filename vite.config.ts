import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  // 公開先(GitHub Pages)ではリポジトリ名の下に置かれるので、どの場所に置いても動くよう、相対パスで読み込む。
  base: './',
  // ゲームの画面(index.html)と、物件とクイズの編集画面(editor.html)の2ページ。
  build: {
    rollupOptions: {
      input: { main: 'index.html', editor: 'editor.html' },
    },
  },
  plugins: [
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
