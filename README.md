# 盆栽 俺の正面を見ろ / BONSAI: Look at My Front!

盆栽鑑賞で愛好家がもっともこだわる「盆栽の“正面”を見極める」という極めて地味な行為を、
ハイテンションなスポーツ・リズムゲームにした WEB ゲームです。

**3秒で正面を向け！** 回転台に乗って次々と流れてくる 3D 盆栽をフリックで回し、
「八方根張り」「幹の立ち上がり」「一の枝の位置」から正面を見極めて、4拍目の太鼓までにピタリと止めます。

- 判定：神正面（1°未満）/ PERFECT（6°未満）/ GOOD（25°未満）/ BAD
- BAD を出すと盆栽が恥ずかしがって葉を全部落とします（ライフ 3 枚）
- ボス戦：鉢より下まで垂れ下がる「懸崖」、素人には正面が分からない「文人木」が高速スピンで登場
- 樹形 7 種（模様木・直幹・斜幹・双幹・懸崖・半懸崖・文人木）× 樹種 6 種（黒松・赤松・五葉松・真柏・もみじ・皐月）を毎回手続き生成
- BGM と効果音は Web Audio で和楽器風にその場で合成（太鼓・三味線・拍子木・篠笛・鉦・銅鑼）。BGM のテンポに合わせて制限時間が進みます
- 日本語 / English / Italiano / Nederlands / Deutsch / Español 対応（`?lang=en` などで指定可）
- 結果画面から X・LINE・Facebook・端末の共有・コピーでシェア（共有されるのは紹介記事 https://techgym.jp/column/claude-code-game-bonsai/ ）

## ファイル構成

| ファイル | 内容 |
| --- | --- |
| `index.html` | ゲーム本体 |
| `howto.html` | 遊び方ページ |
| `game.js` | 進行・入力・判定・UI |
| `bonsai3d.js` | three.js による床の間シーンと盆栽の手続き生成 |
| `audio.js` | BGM シーケンサと効果音の合成 |
| `i18n.js` | 6 言語のテキスト |
| `style.css` | 共通スタイル |
| `vendor/three.module.min.js` | three.js r160（MIT, `vendor/three.LICENSE`） |

ビルド不要の静的サイトです。ES Modules を使うため、ローカルで試すときは HTTP サーバー経由で開いてください。

```bash
python3 -m http.server 8000
```

## GitHub Pages

Settings → Pages → Build and deployment で「Deploy from a branch」、ブランチ `main`・フォルダ `/ (root)` を選択します。
