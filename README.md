# わんナイト人狼 🐾 (Wan-Night Jinrou)

かわいいワンコたちと遊ぶ、スマートフォン・PC両対応のリアルタイム・ブラウザ人狼ゲーム！  
アプリのインストールやアカウント登録は不要。URLやQRコード、2桁の部屋コードで友達とすぐに合流して遊べます。

---

## 🌟 主な特徴

- 📱 **スマホ完全最適化**: iPhone Safari や Android、LINE内ブラウザで快適に動作するレスポンシブデザイン
- ⚡ **リアルタイム通信**: Node.js + WebSocket による超高速・低遅延な同期
- 🐕 **オリジナル犬役職**: 村人、占い師、怪盗、狩人、パン屋、赤ずきん、村長、人狼、大狼、吊人、ボマーの全11役職（3〜8人対応）を搭載
- 🔢 **かんたん2桁部屋コード**: 「42」など2桁の数字を入力するだけで直感的に合流
- 👑 **部屋主キック機能**: 誤参加や放置プレイヤーを安全に追放できる確認モーダル付きキック機能
- 🔄 **スムーズな再戦**: リセット時は参加メンバーを維持したまま「参加わんこ一覧」画面へ復帰
- 💬 **LINE OGP対応**: LINEでURLを送信した際、可愛いオリジナルキービジュアルとタイトルが綺麗にプレビュー表示

---

## 🚀 GitHubへのプッシュ手順（初回連携）

GitHubにリポジトリを同期させたい場合は、ターミナルで以下の手順を実行してください。

```bash
# 1. GitHub（https://github.com/new）で新しいリポジトリを作成します（例: wan-night-werewolf）

# 2. リモートリポジトリを登録（<YOUR_USERNAME> と <YOUR_REPO> をご自身のアカウントに置換）
git remote add origin https://github.com/<YOUR_USERNAME>/<YOUR_REPO>.git

# 3. メインブランチをプッシュ
git branch -M main
git push -u origin main
```

以降は変更を加えたら、以下のコマンドで簡単にGitHubへ同期できます：
```bash
git add .
git commit -m "update: 変更内容のメモ"
git push
```

---

## 🛠️ ローカルでの動かし方

### 前提条件
- Node.js 18以上
- npm

### 開発サーバーの起動
```bash
# 依存パッケージのインストール
npm install

# 開発サーバー起動（Vite + WebSocketサーバーが起動します）
npm run dev
```
ブラウザで `http://localhost:3000` を開きます。

### 本番ビルドと起動
```bash
# クライアントのビルド
npm run build

# 本番サーバーの起動
npm start
```

---

## 🚢 Render (render.com) でネットに無料公開する全手順

Render は無料プラン（Free Tier）があり、WebSocket 通信に標準対応しているため、このゲームを公開するのに最適です！

### 手順 1: GitHub にコードをプッシュする
まだ GitHub にコードを上げていない場合は、上記「GitHubへのプッシュ手順」を実行して GitHub にリポジトリを作成してください。

### 手順 2: Render にログイン
1. [Render (https://render.com)](https://render.com) にアクセスします。
2. **「GET STARTED」** または **「Sign In」** を押し、**「GitHub」** アカウントで連携ログインします。

### 手順 3: 新規 Web Service を作成
1. ダッシュボード右上の **「New +」** ボタンを押し、**「Web Service」** を選択します。
2. **「Build and deploy from a Git repository」** を選択し、**「Next」** を押します。
3. リポジトリ一覧から、先ほどプッシュした **わんナイト人狼のリポジトリ（例: `wan-night-werewolf`）** の横にある **「Connect」** を押します。

### 手順 4: サービスの設定項目を入力
以下の通りに入力します（同梱の `render.yaml` があるため、多くは自動入力されます）：

| 項目名 | 設定値 | 備考 |
|---|---|---|
| **Name** | `wan-night-werewolf`（お好きな名前） | URLの一部になります（例: `wan-night-werewolf.onrender.com`） |
| **Language** | `Node` | 自動選択されます |
| **Branch** | `main` | メインブランチ |
| **Region** | `Singapore (Southeast Asia)` | 日本から最もレイテンシが低く高速です（またはお好きな地域） |
| **Build Command** | `npm install --legacy-peer-deps && npm run build` | クライアントのビルドコマンド（依存関係エラー防止） |
| **Start Command** | `npm start` | サーバー起動コマンド（内部で `tsx server.ts` が起動します） |
| **Instance Type** | `Free` ($0/month) | 無料プランを選択 |

### 手順 5: 「Deploy Web Service」を押す！
画面一番下の **「Deploy Web Service」** をクリックします。
3〜5分ほど待つと、ビルドと起動が完了し、画面上部に **公開URL（例: `https://wan-night-werewolf.onrender.com`）** が表示されます！

このURLをスマホやLINEで友達に送れば、どこからでも一緒にわんナイト人狼を遊ぶことができます🐾！

---

## 🐾 役職一覧

| アイコン | 役職名 | 陣営 | 特徴 |
|:---:|:---:|:---:|:---|
| 🐶 | 村人 | 村人陣営 | 特別な能力はありませんが、議論で人狼を見つけ出します。 |
| 🔮 | 占い師 | 村人陣営 | 他のプレイヤー1人の役職、または墓地のカード2枚を覗き見できます。 |
| 🎭 | 怪盗 | 村人陣営 | 他のプレイヤー1人と役職カードを交換できます（交換相手の役職を引き継ぎます）。 |
| 🏹 | 狩人 | 村人陣営 | 処刑された時、道連れにするプレイヤーを1人指名して処刑します。 |
| 🐺 | 人狼 | 人狼陣営 | 夜に仲間を確認します。処刑を逃れると勝利となります。 |
| 🩸 | 大狼 | 人狼陣営 | 人狼の仲間を確認し、さらに墓地のカード2枚を密かに確認できます。 |
| 👻 | 吊人 | 吊人陣営 | 第三勢力。昼の議論で怪しまれ、自分が処刑されると単独勝利となります。 |
| 💣 | ボマー | ボマー陣営 | 第三勢力。夜に爆弾を仕掛けた相手を投票で処刑できれば勝利となります。 |

---

## 📜 ライセンス
Apache License 2.0
