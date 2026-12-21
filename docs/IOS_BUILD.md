# iOS 版をビルドして App Store に出す手順（Mac での作業）

「盆栽 俺の正面を見ろ」の iOS 版は、Android 版と同じ Capacitor で作っています（`ios/` フォルダ）。
構成は techgymjp/jet-fighter（JET STRIKE）の iOS 版と同じです。
コードの準備はできているので、Mac では「ビルドして App Store Connect にアップロードする」作業だけを行います。

- Bundle ID：`jp.techgym.bonsai`（Android と同じ）
- チーム：Team ID `GNM3VTX9YG`（Xcode の設定に入れてあります）。Apple Developer には**個人で登録**しています（App Store の販売元は個人名になります）
- 対応端末：iPhone（**縦画面固定**）。iPad では iPhone 用の画面で動きます
- 言語：日本語・英語・スペイン語・ポルトガル語・ドイツ語・フランス語・イタリア語・オランダ語・韓国語・中国語（繁体字）・インドネシア語・ロシア語・ベトナム語・トルコ語・タイ語・アラビア語（端末の言語に合わせる。タイトル画面で切り替え可）
- 広告：AdMob（iOS 用のアプリと広告ユニット。バナー・インタースティシャル・リワード）。起動時に「トラッキングの許可」の確認画面が出ます

---

## 0. ブラウザでの手続き（最初の1回だけ）

`docs/ANDROID_PORTING.md`（jet-fighter）の 7-2 と同じです。

1. **Apple Developer**（developer.apple.com）→「Certificates, Identifiers & Profiles」→「Identifiers」→「＋」→「App IDs」→「App」
   - Description：`Bonsai`（英数字だけ。記号は使えないことがある）
   - Bundle ID：「Explicit」で **`jp.techgym.bonsai`**
   - Capabilities：何もチェックしない
2. **App Store Connect**（appstoreconnect.apple.com）→「マイ App」→「＋」→「新規 App」
   - プラットフォーム：iOS ／ 名前：Google Play と同じ「盆栽 俺の正面を見ろ」（30 文字以内。App Store 全体で重複不可なので、使われていたら少し変える）／ プライマリ言語：日本語
   - バンドル ID：1 で登録したもの ／ SKU：`bonsai`（あとから変更不可）／ ユーザアクセス：アクセス制限なし
3. **AdMob**
   - 「アプリを追加」→ **iOS** →「ストアに掲載されていない」で登録し、**バナー・インタースティシャル・リワード**の広告ユニットを作る
   - アプリ ID と広告ユニット ID 3 つを Claude Code に渡す（`ios/App/App/Info.plist` と `ads.js` に入れます。それまではテスト用のアプリ ID が入っていて、本番広告は出ません）
   - 「プライバシーとメッセージ」→「欧州の規制」のメッセージに iOS アプリも追加する

---

## 1. Mac の準備（最初の1回だけ）

1. **Xcode** を App Store からインストールする（数十 GB あるので時間がかかります）。インストール後に一度起動し、追加コンポーネントのインストールを済ませる
2. Xcode の「Settings…」→「Accounts」→「＋」で、Apple Developer に登録している Apple ID でサインインする（チームが個人名で表示されれば OK）
3. **Node.js**（LTS 版）を https://nodejs.org/ からインストールする
4. ターミナルでリポジトリを取得する
   ```bash
   cd ~/Desktop   # 置きたい場所（どこでもよい）
   git clone https://github.com/techgymjp/bonsai.git
   cd bonsai
   npm ci
   ```
   `git` がないと言われたら、表示に従って「コマンドライン・デベロッパツール」をインストールしてから、もう一度実行します。

2回目以降は、`cd bonsai` のあと `git pull` と `npm ci` で最新にします。

---

## 2. 自分の iPhone で動作確認する（テスト広告）

```bash
npm run ios:sync    # ゲームのファイルを iOS のプロジェクトにコピー（テスト広告）
npm run ios:open    # Xcode で開く
```

1. iPhone を USB ケーブルで Mac につなぎ、iPhone で「このコンピュータを信頼」を許可する
2. iPhone の「設定」→「プライバシーとセキュリティ」→「デベロッパモード」をオンにする（再起動を求められます。項目がない場合は、Xcode で一度 iPhone を選ぶと表示されます）
3. Xcode の上部で、実行先に自分の iPhone を選ぶ
4. 左の「App」→「Signing & Capabilities」で、「Automatically manage signing」がオン、Team に自分（個人名）のチームが選ばれていることを確認する
5. ▶（Run）を押すと、iPhone にアプリが入って起動する

確認すること：

- 縦画面の全画面で、上の「盆栽」と得点・コンボ・葉がノッチ（Dynamic Island）に隠れない。下のホームバーと重ならない
- トラッキングの確認画面が出る（端末の言語で説明が出る）
- フリックで盆栽が回り、つかむと止まる。回すとゴロゴロという音と振動がある
- 音が鳴る（消音スイッチがオンだと鳴らないことがある）
- 「鑑賞開始」「もう一度」「タイトルへ」「再開」で**テスト広告**（全画面）が出る。タイトル・遊び方・一時停止・結果の画面の下にテストのバナーが出る（プレイ中は出ない）
- BAD のあと「広告を見てやり直す」が出て、テストのリワード広告を見るとその鉢をやり直せる
- 結果画面の「共有」で iOS の共有メニューが開く（X・LINE などの個別のボタンはアプリにはない）
- ほかのアプリに切り替えると一時停止する。遊び方が開いて閉じられる

---

## 3. App Store 用にビルドしてアップロードする（本番広告）

```bash
git pull && npm ci
npm run ios:release   # 本番の広告 ID でコピーする（ここが ios:sync と違う）
npm run ios:open
```

1. Xcode の左で「App」→「General」→「Identity」を開き、**Build の番号を前回より大きくする**（初回は 1。アップロードのたびに 2、3…と上げる。同じ番号は二度アップロードできない）。Version は 1.0.0
2. 上部の実行先を「**Any iOS Device (arm64)**」にする
3. メニューの「Product」→「**Archive**」（「Product」は画面最上部のメニューバー。全画面表示だと隠れるので、マウスを画面の上端に動かす）
4. 終わると Organizer が開くので、「**Distribute App**」→「**App Store Connect**」→「Upload」で進める（途中の確認は既定のまま「Next」でよい。「Xcode Cloud can automate…」は「Remind Me Later」で閉じてよい）
5. 10〜30 分ほどで、App Store Connect の「TestFlight」タブにビルドが表示される

輸出コンプライアンス（暗号化）の質問は、Info.plist で「独自の暗号化は使っていない」と設定済みなので、聞かれません。

**注意**：`ios:release` でビルドしたアプリは本番の広告が出ます。TestFlight で確認するときも、**本番の広告はタップしない**でください（AdMob のアカウント停止の対象）。Xcode から iPhone に直接入れて試すときは、`npm run ios:sync` でテスト広告に戻してから実行します。
AdMob の iOS 用の ID を入れる前に `ios:release` でビルドすると、本番広告は出ません（広告ユニットが空の種類は出さない作りです）。**審査に出すのは ID を入れたあとのビルドにしてください。**

---

## 4. TestFlight で確認する

1. App Store Connect の「TestFlight」→「内部テスト」でグループを作り、自分を追加する
2. iPhone に「TestFlight」アプリを App Store から入れ、届いた招待から「盆栽」をインストールする

---

## 5. App Store Connect で審査に出す

「配信」タブ（iOS App のバージョン）で入力します。**バージョンは 1.0.0** にそろえます（「1.0」のままだと、アップロードしたビルドが選べません）。

| 項目 | 入力内容 |
| --- | --- |
| スクリーンショット | 「Dynamic Island 搭載 iPhone（中型ディスプレイ）」の欄に、`docs/store/ios/6.3inch/` の 2622 × 1206 を入れる。日本語（ja-）と英語（en-）各 4 枚。6.9 インチ（2868 × 1320）は受け付けられない |
| ヘッダ・検索結果 | 「ヘッダと検索結果」タブに `docs/store/ios/appstore-header-3840x1646.png` と `appstore-search-3840x2560.png`（ヘッダを入れたら検索結果も入れる。片方だけだと赤枠になる） |
| 名前・サブタイトル・プロモーション用テキスト・概要・キーワード | Google Play 用の文章（`docs/store/listing.md`）を流用する。ほかの言語を足すときも Google Play 用の翻訳を使う |
| サポート URL | https://techgym.jp/ |
| プライバシーポリシー URL（App 情報・アプリのプライバシー） | https://techgym.jp/privacy-policy/ |
| カテゴリ（App 情報） | ゲーム（サブカテゴリ「ミュージック」または「カジュアル」） |
| コンテンツの配信権（App 情報） | 第三者のコンテンツは「いいえ」（絵・3D・音はこのゲームのために作ったもの。three.js とフォントは自由に使えるライセンス） |
| 著作権 | 2026 TECH GYM K.K. |
| 価格 | 無料 |
| ビルド | TestFlight で確認したビルドを選ぶ |
| 年齢制限 | 質問に答える（暴力・恐怖・成人向けの表現なし。すべて「なし」でよい） |
| App のプライバシー | AdMob が収集するデータを申告する（下記） |
| App Review に関する情報 | ログイン不要（「サインインが必要」のチェックを外す）。連絡先を入力。メモに下の「審査へのメモ」を貼る |

**App のプライバシー（AdMob を使うアプリの目安）**
Google の「Apple の App Store のデータ開示要件への準備」（AdMob のヘルプ）に、AdMob が収集するデータの一覧があります。必ずそちらを見て最終確認してください。目安は次のとおりです。

- 収集する：ID（デバイス ID）、使用状況データ（広告データ、製品の操作）、診断（クラッシュデータ、パフォーマンスデータ、その他の診断データ）、位置情報（おおよその場所）
- 目的：サードパーティ広告、アナリティクス
- ユーザーに関連付け：しない
- トラッキングに使用：デバイス ID と広告データは「する」
- ゲームの得点（自己ベスト）は端末の中にだけ保存し、どこにも送らない

**審査へのメモ（App Review に関する情報の「メモ」に貼る。`docs/ANDROID_PORTING.md` 7-6 のひな形どおり。最初の提出から入れておき、「Guideline 2.1 - Information Needed」が来たら同じ文を返信する。4,000 文字以内）**

```
1. Purpose and audience: BONSAI: Look at My Front! is a free 3D rhythm game for all ages about bonsai appreciation. Bonsai trees arrive one by one on a turntable; the player spins each tree and stops it with its "front" (the side meant to be viewed) facing the player on the last drum beat.

2. How to use: No login or account. Tap "Start viewing" (鑑賞開始) on the title screen. Flick left/right to spin the turntable, touch to grab and stop it. The angle is judged on the 4th beat (6th for boss trees); no confirm button. "How to play" on the title screen explains how to find a tree's front. 16 languages (follows the device language; switchable on the title screen).

3. External services: Google AdMob (banner, interstitial and rewarded ads) with Google's consent form (UMP) and App Tracking Transparency, and the iOS share sheet. Web fonts are loaded from Google Fonts when online. No other services or in-app purchases. The best score is stored only on the device.

4. Regional differences: None, except that the ad consent form and the "Ad settings" link appear only where required (e.g. EEA/UK).

5. Regulated content / third-party material: Not a regulated industry. All graphics and sounds are original: every bonsai is generated in code at play time, and the music and sound effects are synthesized in real time. Third-party components are only three.js (MIT License) and the fonts Shippori Mincho and Zen Kaku Gothic New (SIL Open Font License). No violence and no people.

6. Originality (Guideline 4.3): This is not spam, a re-skin or a repackaged template.
- We designed and programmed it ourselves for this app. It does not copy any other app and was not made from a template, an app generator or purchased code.
- Our other apps are different games, each with its own rules, controls and content, built separately. Even games in the same genre do not share a game template, and none can be turned into another by swapping images or text.
- Only this game has: a procedural bonsai generator (7 styles x 6 species: roots, trunk, branches, foliage and pot); judging a tree's front from its roots, trunk base and first branch, as in real bonsai appreciation; a turntable with spin physics and rumble/haptic feedback; judgment on the 4th drum beat with a tempo that rises each tree; boss trees (cascade, semi-cascade, literati) that spin in fast; trees that drop all their leaves on a BAD.
- Shared parts are only standard infrastructure used by many unrelated apps (Capacitor app shell, Google Mobile Ads SDK, build scripts).
- One app, one Bundle ID: no other versions (free/paid, regional or re-skinned) and no other accounts.
- If one of our apps seems too similar, please tell us which one; we can provide videos or source code.

7. App functionality (Guideline 4.2): Not a website wrapper. All game code, 3D generation, sounds and texts are bundled and the game is fully playable offline (offline, the system fonts are used). It uses native iOS features: the share sheet, haptics and App Tracking Transparency.

8. Conditional features (Guideline 5.6): No hidden, dormant or remotely enabled features; the app behaves the same during review and downloads no code. Parts that appear only in some situations:
- "Try this pot again?" panel: about 2.6 s after a BAD judgment, up to 5 times per game. "Watch an ad to retry" shows a rewarded ad and replays the same tree; "Continue" or waiting 6 s moves on. If no ad can be loaded, the game continues.
- Interstitial ad: when tapping Start viewing, Play again, Title, or Resume (pause menu) (only if an ad is loaded within 2.5 s).
- Banner ad: bottom of the title, how-to-play, pause and results screens only, never during play.
- "Ad settings" link: only where Google's consent form is required (e.g. EEA/UK).
- Boss trees: on fixed later rounds.
- Switching apps pauses the game. With a hardware keyboard, arrow keys spin the tree and P/Esc pause.
The app contains no debug menu, no test switches and no links to other app stores.
```

### 掲載文と画像を自動で登録する（GitHub Actions）

App Store Connect の API キーの Secrets（7 章。`ASC_KEY_ID`・`ASC_ISSUER_ID`・`ASC_KEY_P8_BASE64`）があれば、GitHub の「Actions」→「**iOS store listing**」→「Run workflow」で次をまとめて登録できます（`scripts/ios_store.py`）。

- 17 言語（日本語・英語・スペイン語（スペイン・メキシコ）・ポルトガル語・ドイツ語・フランス語・イタリア語・オランダ語・韓国語・中国語（繁体字）・インドネシア語・ロシア語・ベトナム語・トルコ語・タイ語・アラビア語）の名前・サブタイトル・プロモーション用テキスト・概要・キーワード・サポート URL・プライバシーポリシー URL。文章は `docs/store/ios/metadata/<言語>/`
- スクリーンショット（日本語は日本語の画面、ほかの言語は英語の画面。前に入れたものは入れ直す）
- 著作権、審査へのメモ（`docs/store/ios/review-notes.txt`）、バージョン番号（1.0.0 にそろえる）

先に App Store Connect で「新規 App」を作っておきます（0 章の 2）。仕組みとほかのゲームへの使い回し方は [IOS_STORE_LISTING.md](IOS_STORE_LISTING.md)。審査への提出はしません。ヘッダ・検索結果の画像、カテゴリ、価格、年齢制限、App のプライバシー、審査の連絡先は画面で入れます。

入力が終わったら「審査用に追加」→「審査へ提出」。

---

## 6. 公開後にやること

- AdMob で iOS アプリを App Store のアプリに紐づける（「アプリ」→ iOS の 盆栽 →「アプリの設定」）
- App Store からインストールして、起動・同意画面・トラッキングの確認・広告を確認する

---

## 7. 自動化の準備（2回目以降を GitHub Actions に任せる場合）

push するだけで GitHub Actions（GitHub の Mac 環境）がビルドし、App Store Connect（TestFlight）にアップロードできるようにするための準備です。
API キーと証明書は Apple Developer のチーム共通なので、**JET STRIKE などほかのゲームで作ったものをそのまま使えます**。まだ作っていなければ、jet-fighter の `docs/IOS_BUILD.md` 7 章の手順で作ります（証明書の書き出しに Mac が必要）。

### 7-1. GitHub に登録する

ターミナルで、ファイルを文字列に変換してクリップボードにコピーします（1つずつ実行して、そのつど GitHub に貼り付ける）。

```bash
base64 -i 証明書.p12 | tr -d '\n' | pbcopy
```

```bash
base64 -i AuthKey_XXXXXXXXXX.p8 | tr -d '\n' | pbcopy
```

https://github.com/techgymjp/bonsai/settings/secrets/actions （リポジトリの「Settings」→「Secrets and variables」→「Actions」→「New repository secret」）に、次の 5 つを登録します。

| 名前 | 内容 |
| --- | --- |
| `IOS_DIST_CERT_P12_BASE64` | 証明書（.p12）を変換した文字列 |
| `IOS_DIST_CERT_PASSWORD` | .p12 を書き出したときのパスワード |
| `ASC_KEY_ID` | API キーのキー ID |
| `ASC_ISSUER_ID` | Issuer ID |
| `ASC_KEY_P8_BASE64` | API キー（.p8）を変換した文字列 |

Claude Code には中身を貼らず、「登録した」とだけ伝えてください。

### 7-2. そのあと

ワークフロー `.github/workflows/ios-release.yml`（と `scripts/ios_profile.py`）を入れてあります。Secrets が 5 つそろっていれば、既定のブランチに push するたびに、本番広告の設定でビルドして App Store Connect（TestFlight）にアップロードします。Secrets がなければ何もしません。

- 手で動かすとき：GitHub の「Actions」→「iOS release (TestFlight)」→「Run workflow」
- ビルド番号は **100 + 実行回数**（Mac から手でアップロードした 1、2 と重ならない）。Version は `package.json` の version（1.0.0）
- 10〜30 分で TestFlight に出たら、バージョンのページの「ビルド」で新しい番号を選んで審査に出す。審査への提出は、これまでどおり App Store Connect で行う
- Bundle ID が Apple Developer に登録済みであること（0 章の 1）

**注意**：証明書（.p12）、そのパスワード、API キー（.p8）は、アップロード鍵と同じく、チャット・AI へのアップロード・リポジトリへのコミットで**絶対に共有しない**でください。誤って共有したら、App Store Connect で API キーを取り消し、証明書も取り消して作り直します。

---

## つまずきやすいところ

| 症状 | 対処 |
| --- | --- |
| アップロードで「同じビルド番号がすでにある」 | General の Build の番号を上げてから Archive し直す |
| Signing でエラー（チームが選べない、証明書がない） | Xcode の Accounts で Apple ID にサインインし直し、Team を選ぶ。「Automatically manage signing」をオンにする |
| 実行先に iPhone が出ない | ケーブルをつなぎ直し、iPhone で「信頼」を許可。デベロッパモードをオンにする |
| 実行先に「iOS 26.x Not Installed」と出る | 「Get」で iOS のシミュレーターと部品をダウンロードする（8 GB ほど。Archive にも必要） |
| ビルドが古いゲームのまま | `npm run ios:sync`（または `ios:release`）を実行し忘れている。`git pull` してから実行し直す |
| ビルドを選ぼうとしても出てこない | バージョンのページの「バージョン」を 1.0.0 に直して保存する |
| 「審査用に追加できません」 | 「アプリ情報」の「コンテンツの配信権」と、「アプリのプライバシー」のプライバシーポリシー URL を入れる |
| 本番広告とテスト広告の取り違え | App Store 用は必ず `npm run ios:release`。Xcode から実機で試すときは `npm run ios:sync` に戻す |
| 「Guideline 4.3(a) - Spam」で却下 | jet-fighter の `docs/ANDROID_PORTING.md` 7-5 のとおり、返信でゲームごとの違いを説明し、変わらなければ App Review Board に異議申し立て。同じ内容のまま何度も再提出しない |
| App Store の審査で「Xcode が古い」と言われる | Xcode を最新版に更新してから Archive し直す |
