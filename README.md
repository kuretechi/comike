# コミケ出展マップ (comiket-map)

購入予定のコミケサークルを登録すると、実際の会場マップ上のスペースを強調表示するWebアプリ。

- 日程（1〜3日目）ごとにマップを切り替え
- サークルの登録・編集・削除、優先度（絶対買う / 買いたい / チェック）で色分け
- マップ上のスペースをクリックするとサークル詳細を表示、リストとマップは双方向に選択が連動
- 会場を回る順（ホール → ブロック → スペース番号）に自動ソートされる巡回リスト
- 選んだサークルを入口から最短で回る**巡回ルート生成**（総移動距離・所要時間の目安つき、マップ上に順路を描画）
- 購入済みチェック、検索、優先度フィルタ、購入済みを隠す
- CSV 取込／書出（`public/sample-circles.csv` がサンプル）
- データは localStorage に保存（サーバー不要）
- iPhone / iPad ではホーム画面に追加してアプリとして使える（PWA・オフライン起動対応）

## スペース表記

入力欄は `あ-12a` / `あ12a` / `ア－０５ab` / `2日目 東 け-45b` のような表記を解釈する。
`a` / `b` を省略した場合は `a` として扱う。ブロック記号からホールを自動判定する。

## マップについて

マップは公式の[コミックマーケット108 サークルスペース地図](https://www.comiket.co.jp/info-a/C108/C108CtlgMap.html)（PDF）から
島の位置・区画・スペース数を抽出した**実配置データ**（東1〜3／東7／西1〜2／南1〜2、壁サークル含む）。

> **注意**: C109 のサークル配置図はまだ公開されていないため、暫定的に C108 の配置を使っている。
> 配置は開催回ごとに変わるので、最終確認は公式カタログ／コミケWebカタログで行うこと。

データは `src/data/venue-layout.json`（生成物）。公式PDFが更新されたら再生成する:

```bash
pip install pdfplumber pypdfium2 numpy
python3 tools/build_venue_layout.py   # 公式PDFを .cache/ に取得して JSON を再生成
```

## iOS（ホーム画面アプリ）

iOS Safari で https://kuretechi.github.io/comike/ を開き、共有メニュー → **ホーム画面に追加**。
アイコンから全画面（standalone）で起動し、Service Worker のキャッシュにより会場で電波が悪くても
一度開いたことがあれば起動できる（登録データはもともと端末内の localStorage 保存）。

狭い画面ではレイアウトが縦画面向けに切り替わる。

- 下部タブで「リスト」と「マップ」を切り替え。リストやルートからサークルを選ぶとマップに移動して該当スペースまでスクロールする
- マップは2本指のピンチで拡大縮小（0.6〜3倍。表示倍率スライダーと連動）
- 入力欄のフォントは16px以上にして、Safari の自動ズームを防いでいる
- ステータスバー／ホームバーは `env(safe-area-inset-*)` で避ける

アイコン（`public/icon-*.png`, `public/apple-touch-icon.png`）は `python3 tools/make_icons.py` で再生成する（Pillow が必要）。
Service Worker は本番ビルドでのみ登録されるので、動作確認は `npm run build && npm run preview`。

## 巡回ルート

`src/data/geometry.ts` が実配置データからメートル単位の座標を求め、`src/lib/route.ts` が
最近傍法で初期解を作ってから 2-opt で改善する。通路は縦横にしか歩けないためマンハッタン距離で評価し、
所要時間は歩行 50m/分 ＋ 1サークルあたり 3分 で見積もる。マップの描画とルート計算は同じ座標系を使う。

## 開発

Node.js 22 系が必要（`.nvmrc` 参照）。

```bash
nvm use
npm ci
npm run dev      # 開発サーバー
npm run build    # 型チェック + 本番ビルド
npm run lint     # oxlint
npm test         # vitest
```

## 公開

`main` への push で GitHub Actions が GitHub Pages へデプロイする（`.github/workflows/deploy.yml`）。
リポジトリの Settings → Pages でソースを "GitHub Actions" にしておくこと。
サブパス配信のため、ビルド時に `VITE_BASE=/<リポジトリ名>/` を渡している。
