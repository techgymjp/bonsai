# 盆栽 俺の正面を見ろ / BONSAI: Look at My Front!

盆栽鑑賞で愛好家がもっともこだわる「盆栽の“正面”を見極める」という極めて地味な行為を、
ハイテンションなスポーツ・リズムゲームにした WEB ゲームです（Android・iOS アプリ版もあります）。

**3秒で正面を向け！** 回転台に乗って次々と流れてくる 3D 盆栽をフリックで回し、
「八方根張り」「幹の立ち上がり」「一の枝の位置」から正面を見極めて、4拍目の太鼓でピタリと正面に止めます。

- 判定：神正面（1°未満）/ PERFECT（6°未満）/ GOOD（15°未満）/ NOT BAD（25°未満）/ BAD
- 1拍ごとに画面上の点が灯り、最後の点が灯る瞬間（太鼓）の向きで判定します
- BAD を出すと盆栽が恥ずかしがって葉を全部落とします（ライフ 3 枚）
- ボス戦：鉢より下まで垂れ下がる「懸崖」、素人には正面が分からない「文人木」が高速スピンで登場
- 樹形 10 種（模様木・直幹・斜幹・双幹・株立ち・吹き流し・根上がり・懸崖・半懸崖・文人木）× 樹種 7 種（黒松・赤松・五葉松・真柏・もみじ・青もみじ・皐月）を毎回手続き生成。枝の高さ・長さ・本数や二股の小枝も毎回変わる
- 「じっくり鑑賞」モード：制限時間が 2 倍（8 拍、ボスは 12 拍）でテンポも上がらない。自己ベストはふつうとは別に記録
- 盆栽を回すと、重い回転台が転がるゴロゴロという音と振動（Android・iOS アプリ、Android の Chrome）。速く回すほど細かく強くなり、回っている台をつかむとズシッと手ごたえ
- BGM と効果音は Web Audio で和楽器風にその場で合成（太鼓・三味線・拍子木・篠笛・鉦・銅鑼）。BGM のテンポに合わせて制限時間が進みます
- 16 言語対応：日本語 / English / Español / Português / Deutsch / Français / Italiano / Nederlands / 한국어 / 繁體中文 / Bahasa Indonesia / Русский / Tiếng Việt / Türkçe / ไทย / العربية（`?lang=en`、`?lang=zh-TW` などで指定可。アラビア語は右から左のレイアウト）
- 結果画面から X・LINE・Facebook・端末の共有・コピーでシェア（アプリでは端末の共有メニューだけ）（共有されるのは Web 版 https://techgymjp.github.io/bonsai/ 、共有文には #techgym を付ける）

## ファイル構成

| ファイル | 内容 |
| --- | --- |
| `index.html` | ゲーム本体 |
| `howto.html` | 遊び方ページ |
| `game.js` | 進行・入力・判定・UI |
| `bonsai3d.js` | three.js による床の間シーンと盆栽の手続き生成 |
| `audio.js` | BGM シーケンサと効果音の合成 |
| `i18n.js` | 16 言語のテキスト |
| `style.css` | 共通スタイル |
| `ads.js` | 広告（Android・iOS アプリのときだけ動く） |
| `ads-config.js` / `build-info.js` | 広告のモード・バージョン表示（アプリ用のビルドで書き換える） |
| `vendor/three.module.min.js` | three.js r160（MIT, `vendor/three.LICENSE`） |
| `android/` | Android アプリ（Capacitor） |
| `ios/` | iOS アプリ（Capacitor。Mac での作業は `docs/IOS_BUILD.md`） |
| `scripts/ios_profile.py` | TestFlight への自動アップロードで、配布用のプロファイルを用意する |
| `scripts/build-web.js` | アプリ用に Web ファイルを `www/` へコピーする |
| `assets/` | アプリのアイコンと起動画面の元画像 |

ビルド不要の静的サイトです。ES Modules を使うため、ローカルで試すときは HTTP サーバー経由で開いてください。

```bash
python3 -m http.server 8000
```

## GitHub Pages

Settings → Pages → Build and deployment で「Deploy from a branch」、ブランチ `main`・フォルダ `/ (root)` を選択します。

## Android アプリ

[Capacitor](https://capacitorjs.com/) でゲームのファイルをアプリに同梱し、Android アプリにしています。
構成は techgymjp/jet-fighter の `docs/ANDROID_PORTING.md`、techgymjp/jackal と同じです。

- パッケージ名: `jp.techgym.bonsai`
- アプリ名: ストアでは「盆栽 俺の正面を見ろ」（英語「Bonsai: Look at My Front!」）、ホーム画面では「盆栽」（英語「Bonsai」）
- 縦画面固定・全画面・プレイ中は画面を消さない
- 戻るボタン: プレイ中は一時停止（一時停止中なら再開）、遊び方はタイトルへ戻る、タイトル・結果画面ではアプリを終了
- 別アプリに切り替えると自動で一時停止して音を止める（PC では Esc / P キーで一時停止）
- 遊び方はゲームの画面に重ねて開く
- シェアは Android の共有メニュー
- 振動は `@capacitor/haptics`（回すと約 15° ごとに短く振動）
- 広告（AdMob）
  - バナー: タイトル・遊び方・一時停止・結果画面の下中央（プレイ中は盆栽を回す操作と重なるので出さない）
  - 全画面広告（インタースティシャル）: 遊び始め（タイトル・遊び方から）、結果画面の「もう一度」、「タイトルへ」（結果・一時停止・遊び方から）、一時停止からの「再開」のたびに毎回
  - リワード広告（チート）: BAD を出したら「広告を見てやり直す」（1 ゲーム 5 回まで。木が葉を落とす様子を見届けられるよう約 2.6 秒後に出し、6 秒で自動的に次へ）。
    見終わるとその鉢の成績を取り消して、同じ盆栽・同じ向きでもう一度。使ったことは結果画面とシェア文に「やり直しN回」と出る
  - EU など同意が必要な地域ではタイトル画面に「広告の設定」
- タイトル画面にバージョン（ビルド番号）とプライバシーポリシーへのリンク

ビルドは GitHub Actions（`.github/workflows/android.yml`）で行います。

1. `npm ci` → `npm run build:app`（`www/` に Web ファイルをコピーし、Web 版だけの部分（開発用の `?lv=` など）を取り除き、`ads-config.js` と `build-info.js` を生成）→ `npx cap sync android` → `./gradlew assembleDebug`
2. 既定ブランチなら、Release `android-latest` の `bonsai.apk` を差し替え（動作確認用・テスト広告）
   - リリース画面: `https://github.com/techgymjp/bonsai/releases/tag/android-latest`（QR コード: `docs/apk-qr.png`）
   - APK 直接: `https://github.com/techgymjp/bonsai/releases/latest/download/bonsai.apk`
3. GitHub Secrets に署名鍵（`ANDROID_KEYSTORE_BASE64` / `ANDROID_KEYSTORE_PASSWORD` / `ANDROID_KEY_ALIAS` / `ANDROID_KEY_PASSWORD`）があれば、本番広告で署名付き AAB を作り Artifact に上げる

AdMob のアプリ ID は `android/app/src/main/res/values/strings.xml` の `admob_app_id`、本番の広告ユニット ID は `ads.js` の `UNITS.production` にあります。
本番の広告ユニット ID が空の種類は、本番ビルドでも出しません。

手元で試すとき: `npm install` → `npm run android:sync` → `npm run android:open`（Android Studio が必要）。
アイコンと起動画面は `assets/` の元画像から `npx @capacitor/assets generate --android` で生成しています。

## iOS アプリ

Android と同じ Capacitor のプロジェクトに `ios/` を足しています（Swift Package Manager の構成）。
構成は techgymjp/jet-fighter（JET STRIKE）の iOS 版と同じです。Mac でのビルドと App Store への提出の手順は [docs/IOS_BUILD.md](docs/IOS_BUILD.md) にあります。

- Bundle ID: `jp.techgym.bonsai`（Android と同じ）／ Team ID `GNM3VTX9YG`
- iPhone 専用・縦画面固定・全画面（iPad では iPhone 用の画面で動く）。ノッチとホームバーは safe-area でよける
- ホーム画面の名前は 16 言語（日本語「盆栽」、英語「Bonsai」など）。トラッキングの確認（App Tracking Transparency）の説明も 16 言語
- 広告・リワード・一時停止・遊び方・共有は Android と同じ（戻るボタンは iOS にはないので、その処理は呼ばれないだけ）
- AdMob の iOS 用アプリ ID は `ios/App/App/Info.plist` の `GADApplicationIdentifier`、広告ユニット ID は `ads.js` の `UNITS.ios.production`
- アプリ用のビルド（`npm run build:app`）では、Web 版だけの部分（X・LINE・Facebook・コピーのボタン、開発用の `?lv=`・`?debug` など）をファイルから取り除く（App Store の Guideline 5.6 対策。隠すだけにしない）

| コマンド | 内容 |
| --- | --- |
| `npm run ios:sync` | ゲームのファイルを iOS のプロジェクトにコピー（テスト広告） |
| `npm run ios:release` | 同じく本番広告（App Store 用） |
| `npm run ios:open` | Xcode で開く |

GitHub Actions:

- `.github/workflows/ios.yml`: push のたびに、署名なしでシミュレーター向けにビルドできるかを確認する
- `.github/workflows/ios-release.yml`: iOS 用の Secrets（5 つ）があれば、既定ブランチへの push のたびに本番広告でビルドして TestFlight にアップロード（ビルド番号は 100 + 実行回数）。Secrets がなければ何もしない

App Store 用の画像は `docs/store/ios/`（スクリーンショット 2622×1206 は `6.3inch/`、ヘッダ 3840×1646、検索結果 3840×2560）。

## ライセンス

Copyright (c) 2026 TECH GYM K.K. All rights reserved. 閲覧のためにのみ公開しています。詳しくは [LICENSE](LICENSE) を見てください。
同梱の three.js は MIT License です（`vendor/three.LICENSE`）。
