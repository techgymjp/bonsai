# App Store Connect に多言語の掲載文とスクリーンショットを API で登録する

盆栽（techgymjp/bonsai）の iOS 版で行った方法です。ほかのゲームでも、ファイルを 3 つコピーして文章と画像をそろえれば同じことができます。
ブラウザで App Store Connect を操作せず、**GitHub Actions から App Store Connect API を呼んで**登録します。審査への提出はしません（画面で行う）。

## 1. 何をしているか

`.github/workflows/ios-store.yml`（手動実行だけ）が `scripts/ios_store.py` を動かし、次を登録します。

| 登録するもの | API の場所 | 元のファイル |
| --- | --- | --- |
| 名前・サブタイトル・プライバシーポリシー URL（言語ごと） | `appInfoLocalizations` | `docs/store/ios/metadata/<言語>/name.txt`・`subtitle.txt` |
| 概要・キーワード・プロモーション用テキスト・サポート URL（言語ごと） | `appStoreVersionLocalizations` | `description.txt`・`keywords.txt`・`promotional_text.txt` |
| スクリーンショット（言語ごと。日本語は日本語の画面、ほかは英語の画面） | `appScreenshotSets` → `appScreenshots` | `docs/store/ios/6.3inch/ja-*.png`・`en-*.png` |
| バージョン番号（`package.json` にそろえる）・著作権 | `appStoreVersions` | スクリプトの中の定数 |
| 審査へのメモ | `appStoreReviewDetails` | `docs/store/ios/review-notes.txt` |

- 言語は `docs/store/ios/metadata/` の下のフォルダ名で決まる（今は 17 言語：`ja` `en-US` `es-ES` `es-MX` `pt-BR` `de-DE` `fr-FR` `it` `nl-NL` `ko` `zh-Hant` `id` `ru` `vi` `tr` `th` `ar-SA`）。フォルダ名は App Store の言語コード（Google Play のコードとは違う。例：`zh-Hant`、`ar-SA`、`ja`、`it`）
- まだない言語は作り、ある言語は書き換える。スクリーンショットは前のものを消して入れ直す。何度動かしてもよい
- 使う Secrets は TestFlight への自動アップロードと同じ API キー 3 つ（`ASC_KEY_ID`・`ASC_ISSUER_ID`・`ASC_KEY_P8_BASE64`）。新しく登録するものはない

## 2. ほかのゲームでやる手順

前提：App Store Connect でアプリ（「新規 App」）を作ってあり、リポジトリに API キーの Secrets 3 つが登録してあること（`docs/IOS_BUILD.md` 7 章）。

1. 盆栽のリポジトリから 2 つをコピーする
   - `scripts/ios_store.py`（定数 `SUPPORT_URL`・`PRIVACY_URL`・`COPYRIGHT` はそのままでよい。スクリーンショットのファイル名の決まり `ja-*.png` / `en-*.png` と置き場所 `SHOTS` をゲームに合わせる）
   - `.github/workflows/ios-store.yml`（`BUNDLE_ID` を書き換える）
2. 文章を言語ごとに置く：`docs/store/ios/metadata/<言語>/` に `name.txt`・`subtitle.txt`・`promotional_text.txt`・`description.txt`・`keywords.txt`
   - Google Play 用の翻訳（タイトル・簡単な説明・詳しい説明）を流用し、サブタイトルとキーワードは App Store 用に新しく書く
   - 文字数の上限：名前 30・サブタイトル 30・プロモーション用テキスト 170・概要 4000・キーワード 100（カンマ区切り、空白なし。名前に入っている語は入れなくてよい）
   - 「Google Play」「Android」など、ほかのストアや OS の名前を書かない
3. スクリーンショットを置く（`docs/store/ios/6.3inch/`。6.3 インチ：横向き 2622×1206 か縦向き 1206×2622）
4. 審査へのメモを `docs/store/ios/review-notes.txt` に置く（`docs/IOS_BUILD.md` 5 章と同じ文。4,000 文字以内）
5. push してから、GitHub の「Actions」→「iOS store listing」→「Run workflow」
6. ログの最後に `done: N languages` と出れば完了。App Store Connect の画面で確認する

画面で入れるもの（API では入れていない）：ヘッダ・検索結果の画像、カテゴリ、価格、年齢制限、コンテンツの配信権、App のプライバシー、配信する国や地域（中国本土・ベトナムなどを外す）、審査の連絡先、ビルドの選択。

## 3. つまずいたところ

| 症状 | 原因と対処 |
| --- | --- |
| `base64: invalid input`（API キーを置くところで止まる） | Secrets に base64 の文字列ではないものが入っていた。`.p8` はファイルの中身（`-----BEGIN PRIVATE KEY-----` …）をそのまま貼っても読めるようにしてある。`.p12` は必ず `base64 -i 証明書.p12 \| tr -d '\n' \| pbcopy` で変換した文字列を貼る |
| `POST /appStoreVersionLocalizations -> 409`（`already exists`） | App 情報（`appInfoLocalizations`）に言語を足すと、バージョン側の同じ言語も Apple が自動で作る。足したあとにバージョン側の一覧を読み直してから書き換える（スクリプトで対応済み） |
| 401（`NOT_AUTHORIZED`）がときどき出る | トークンを通信のたびに作り直し（有効期限 10 分）、401・429・5xx は少し待ってやり直す（スクリプトで対応済み） |
| 審査へのメモの書き換えが 409（`contactFirstName` などが必要） | 審査の連絡先がまだないと書き換えられない。連絡先は個人の情報なので API では入れない。警告だけ出して続ける。最初の 1 回（作成）はメモだけで通る |
| 日本語のアプリ名が変わった | `ja/name.txt` の名前で上書きされる。App Store Connect で付けた名前を残したいときは、その名前を `name.txt` に書く |
| スクリプトを直して push するたびに TestFlight のビルドが走る | `ios-release.yml` の `paths` に `scripts/**` が入っているため。気になるなら `scripts/ios_store.py` を除外する |
| スクリーンショットの欄 | `APP_IPHONE_61`（「Dynamic Island 搭載 iPhone（中型ディスプレイ）」）に入れる。2622×1206 はここで受け付けられた |

## アップデート（2 つ目以降のバージョン）を出すとき

1. `package.json` の `version` を上げて push する（TestFlight に同じ番号のビルドが上がる）
2. 言語ごとの「このバージョンの新機能」を `docs/store/ios/metadata/<言語>/release_notes.txt` に書く
3. ビルドの処理が終わったら（TestFlight に出たら）、Actions →「iOS store listing」を「審査に提出する」にチェックして動かす
   - 新しいバージョンがまだなければ作り、掲載文・画像・新機能を登録し、同じ番号のビルドを選んで審査に提出する
