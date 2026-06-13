# CLAUDE.md — 名刺管理アプリ 開発ガイド

## 1. 技術スタック

| 要素 | 内容 |
|---|---|
| マークアップ | HTML5 |
| スクリプト | Vanilla JavaScript（ES2020+、フレームワークなし） |
| スタイル | Tailwind CSS（CDN 読み込み） + styles.css（カスタム） |
| データ永続化 | localStorage（サーバー・DB・外部API は使わない） |
| ビルド | なし（npm / Vite / Webpack 等は一切使わない） |

---

## 2. ディレクトリ構成

```
名刺管理アプリ/
├── index.html   # HTMLのみ。構造定義・CDN読み込み・スクリプト・スタイルの参照先
├── app.js       # ビジネスロジック全般（CRUD・状態管理・イベント）
├── styles.css   # Tailwindで表現できないカスタムスタイルのみ
├── CLAUDE.md    # このファイル
└── spec.md      # 仕様書
```

### 各ファイルの責務

- **index.html**: DOM構造のみ記述。`<script src="app.js">` と `<link rel="stylesheet" href="styles.css">` を持つ。インラインスクリプトは書かない。
- **app.js**: すべての JavaScript を即時実行関数 `(function() { ... })();` で包む。localStorage の読み書き、画面切替、イベントハンドラをすべてここに集約する。
- **styles.css**: Tailwind で表現できない固有スタイル（カスタムカラー変数、游ゴシック指定、左ペイン幅固定など）のみ記述する。

---

## 3. コーディング規約

### 画面切替方式

右ペインは3つのパネルを `id` で管理し、`hidden` クラスの付け外しで切り替える。

```
pane-empty   # 何も選択していない初期状態
pane-detail  # 選択中の名刺の詳細表示
pane-form    # 登録・編集フォーム
```

切替は必ず専用関数 `showPane(paneName)` を経由する。直接 classList を操作しない。

### ID 命名規則

- パネル: `pane-*`（例: `pane-empty`, `pane-detail`, `pane-form`）
- ボタン: `btn-*`（例: `btn-new`, `btn-save`, `btn-edit`, `btn-delete`）
- フォーム入力: `input-*`（例: `input-name`, `input-company`）
- カードリスト: `card-list`
- 検索ボックス: `search-box`

### 関数の長さ

1関数は **50行以内** を目安とする。超える場合はヘルパー関数に分割する。

### 変数宣言

- `const` を優先する。再代入が必要な場合のみ `let` を使う。`var` は使わない。

### グローバル汚染禁止

`app.js` の全コードを即時実行関数で包む。

```js
(function () {
  'use strict';
  // ここにすべてのコードを書く
})();
```

### コメント方針

コードを読めば明らかなことはコメントしない。**なぜその実装をしているか**が非自明なときのみ1行コメントを書く。関数ごとのブロックコメントは書かない。

---

## 4. データ構造

### 名刺1件のオブジェクト

```js
{
  id:        String,   // crypto.randomUUID() で自動採番
  name:      String,   // 必須: 氏名
  company:   String,   // 必須: 会社名
  title:     String,   // 任意: 役職
  email:     String,   // 任意: メールアドレス
  phone:     String,   // 任意: 電話番号
  memo:      String,   // 任意: メモ（複数行可）
  createdAt: String,   // 必須: ISO8601 文字列（new Date().toISOString()）
}
```

### localStorage

- キー: `meishi-cards`
- 値: 名刺オブジェクトの配列を `JSON.stringify` した文字列
- 並び順: `createdAt` の降順（新しい順）で表示する

---

## 5. デザイン規約

| 項目 | 値 |
|---|---|
| アクセントカラー | `#c15f3c`（Claudeオレンジ） |
| フォント | `"游ゴシック", "Yu Gothic", sans-serif` |
| 角丸 | `rounded-lg`（8px）で統一 |
| 影 | `shadow-sm` 程度の控えめな影 |
| 背景 | 白基調（`bg-white` / `bg-gray-50`） |
| 左ペイン幅 | 340px 固定 |
| レイアウト | ツーカラム、PC表示のみ（モバイル対応なし） |

### ボタンスタイル

- **プライマリ（保存・登録）**: `#c15f3c` 背景、白テキスト
- **セカンダリ（編集）**: ボーダー付き、テキストは `#c15f3c`
- **危険（削除）**: `bg-red-600` 白テキスト
- **キャンセル**: `bg-gray-100` グレーテキスト

---

## 6. やってはいけないこと

| 禁止事項 | 理由 |
|---|---|
| `npm` / `node_modules` の使用 | ビルドレスを維持するため |
| Vite / Webpack 等ビルドツールの導入 | 同上 |
| サーバーサイド処理（Node.js / Python 等） | 静的ファイルのみで完結させるため |
| 外部API 呼び出し（fetch / XHR） | オフラインでも動作するため |
| `var` の使用 | スコープ混乱を避けるため |
| グローバルスコープへの直接定義 | 即時実行関数で包む設計のため |
| 4ファイル目以上の追加 | `index.html` / `app.js` / `styles.css` の3ファイル構成を維持するため |
