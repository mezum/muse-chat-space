# muse-chat-space
<p align="center"><img src="./docs/sample.svg" alt="伝言ボードのサンプル" width="720"></p>
自分用のメッセージアプリを Muse で。

## 作成方法

```text
https://github.com/mezum/muse-chat-space のソースを元に、
私専用の伝言ボードを私のスペースとして作ってください。
README の「スペースを作成・更新する際の注意点」を読んで、
作成前に必要なことを私に尋ねてから進めてください。
```

これを Muse にコピペすることで自分用のメッセージスペースを作成できます。

## 更新方法

```text
https://github.com/mezum/muse-chat-space の最新版を元に、
私の伝言ボードを更新してください。
修正に入る前にリポジトリの ./CHANGELOG.md を通読し、
破壊的変更と既存データへの影響を確認してから進めてください。
```

スペース名と共にこれを Muse にコピペすることでプログラムを更新できます。

## 機能一覧

- チャット投稿: 時刻・発言者・8種類の表情アイコン付き（15秒ごとの自動更新）
- ピン留め・見たよ／完了・ハート: 大事な伝言の固定と、読んだことの伝達
- スタンプ: 画像を大きく投稿でき、全員で共有（複数タグ分類・自動タグ付け・まとめて追加）
- 重要メッセージ通知: 重要な伝言だけ、発言者以外のメンバーへ1回だけ通知
- メンバー追加: 共有された人が初めて開くとプロフィールが自動作成される
- 相方の参加: それぞれの Muse も発言者として参加できる（発言可否は設定可能）
- アイコン生成依頼: 相方の Muse が8表情のアイコンを生成して差し替える
- プロフィール編集: 自分と相方の名前・アイコンを後から変更できる

## スペースを作成・更新する際の注意点

作成前にユーザーへ尋ねることと、反映先は次のとおりです。

- スペースの名前: `space.json` の `name` と `slug`、`client/index.html` のタイトル
- テーマカラー: `client/src/appearance.tsx` のライトとダークの配色
- フォントと角丸: `client/src/appearance.tsx` の `fonts` と `radius`
- 表示の翻訳実行の有無: `client/src/dict.ts` の表示文すべて
- 翻訳時の固定タブ名: `server/src/dict.ts` の照合用文字列も表示に合わせて変更
- 表情名の翻訳: `client/src/dict.ts` と `server/src/prompts.ts` の両方を変更
- 既定の表示名と相方名候補: `server/src/dict.ts`
- 初期スタンプカテゴリ: `drizzle/0001_initial.sql` のシード
- AI への依頼文や判定基準: `server/src/prompts.ts`

既存スペースのコードベースを更新するときの注意点です。

- 破壊的変更は `./CHANGELOG.md` にまとめてあります。修正に入る前に通読してください。
- 投稿、プロフィール、スタンプなどの既存データを壊さないでください。
- DB の変更は新しいマイグレーションの追加で行ってください。
- 既存マイグレーションの書き換えはしないでください。
- 表示文を変えたら `client/src/dict.ts` と `server/src/dict.ts` の一致が必要な文字列を確認してください。
- サーバーが返す文はメッセージコード形式です。コードを増やしたら `server/src/message-codes.ts` と `client/src/dict.ts` の両方へ追加してください。

## 利用者向けの注意事項

このテンプレートの利用によって不利益を被ったとしても、作者は一切の責任を負いません。

次の操作は、チャットスペース作成者のトークン消費になります。

- スペースの作成と更新の生成
- メンバー初期化時の名前や設定の生成
- アイコン生成依頼の実行
- 重要メッセージかどうかの判定
- 重要メッセージ通知の送信
- スタンプの自動タグ付け

## 開発者向け情報

このリポジトリは単体では動きません。認証、DB、画像保存、モデル呼び出し、通知は Muse のスペース基盤が提供し、`@hatch/space-sdk` は npm 未配布のため、clone してビルドする使い方は想定していません。各自の Muse に再生成させるためのソースです。

## ファイル構成

- `README.md`: このファイル
- `docs/`
  - `sample.svg`: サンプル画像
  - `sample.html`: サンプル画像の元になった静的 HTML
- `space.json`: スペースの名前と slug などのメタデータ
- `package.json`: 依存関係とビルドコマンド
- `bunfig.toml`: Bun の設定
- `tsconfig.base.json`: TypeScript の共通設定
- `client/`
  - `index.html`: ページの入口とタイトル
  - `build.mjs`: クライアントのビルド設定
  - `tsconfig.json`: クライアントの TypeScript 設定
  - `src/`
    - `main.tsx`: 起動処理
    - `App.tsx`: ボード本体
    - `Avatar.tsx`: アイコン表示
    - `ProfileSettings.tsx`: プロフィールとメンバー設定
    - `StickerPicker.tsx`: スタンプ選択と追加
    - `api.ts`: サーバーアクションの呼び出し
    - `dict.ts`: 表示文すべて
    - `appearance.tsx`: 色と見た目の設定値
    - `theme.css`: レイアウト用 CSS
    - `globals.d.ts`: 型宣言
- `server/`
  - `tsconfig.json`: サーバーの TypeScript 設定
  - `src/`
    - `actions.ts`: サーバーアクション本体
    - `schema.ts`: DB スキーマ
    - `dict.ts`: サーバーが保存と照合に使う文字列
    - `prompts.ts`: AI へ送る指示文とアクション説明
    - `message-codes.ts`: サーバーが返すメッセージコード一覧
- `drizzle/`
  - `0001_initial.sql`: 初期マイグレーションと初期カテゴリ
  - `meta/`
    - `_journal.json`: マイグレーション管理情報
- `.gitignore`: 実データやビルド成果物の除外設定
