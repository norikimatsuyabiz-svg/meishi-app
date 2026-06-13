# CLAUDE.md — 名刺管理アプリ 開発ガイド

## 1. 技術スタック

| 要素 | 内容 |
|---|---|
| マークアップ | HTML5 |
| スクリプト | Vanilla JavaScript（ES2020+、フレームワークなし） |
| スタイル | Tailwind CSS（CDN 読み込み） + styles.css（カスタム） |
| ビルド | Vite（`npm run dev` で開発サーバー起動） |
| データ永続化 | Supabase（PostgreSQL）。`meishi_cards` テーブル |
| 環境変数 | `.env` に `VITE_SUPABASE_URL` / `VITE_SUPABASE_PUBLISHABLE_KEY` を記載 |

---

## 2. ディレクトリ構成

```
名刺管理アプリ/
├── index.html      # DOM構造のみ。Tailwind CDN・styles.css・app.jsを読み込む
├── app.js          # ビジネスロジック全般（Supabase CRUD・状態管理・イベント）
├── styles.css      # Tailwindで表現できないカスタムスタイルのみ
├── package.json    # Vite / @supabase/supabase-js の依存定義
├── .env            # Supabase接続情報（Git管理外）
├── .gitignore      # .env / node_modules / dist を除外
├── CLAUDE.md       # このファイル
└── spec.md         # 仕様書
```

### 各ファイルの責務

- **index.html**: DOM構造のみ記述。`<script type="module" src="/app.js">` と `<link rel="stylesheet" href="styles.css">` を持つ。インラインスクリプトは書かない。
- **app.js**: Supabase クライアントの初期化・全CRUD操作・画面切替・イベントハンドラを集約する。ES module として書く（IIFEは不要）。
- **styles.css**: Tailwind で表現できない固有スタイル（カスタムカラー変数、游ゴシック指定、左ペイン幅固定など）のみ記述する。

---

## 3. コーディング規約

### 画面切替方式

右ペインは3つのパネルを `id` で管理し、`active` クラスの付け外しで切り替える。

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

### 非同期処理

- Supabase 呼び出しはすべて `async/await` で書く。
- エラーは `try/catch` で捕捉し、`alert` でユーザーに通知する。

### コメント方針

コードを読めば明らかなことはコメントしない。**なぜその実装をしているか**が非自明なときのみ1行コメントを書く。

---

## 4. データ構造

### Supabase テーブル（`meishi_cards`）

| カラム | 型 | 制約 | 備考 |
|---|---|---|---|
| id | uuid | PK, default gen_random_uuid() | 自動採番 |
| name | text | NOT NULL | 氏名 |
| company | text | NOT NULL | 会社名 |
| title | text | — | 役職（任意） |
| email | text | — | メール（任意） |
| phone | text | — | 電話（任意） |
| memo | text | — | メモ（任意） |
| created_at | timestamptz | NOT NULL, default now() | 自動付与 |

### RLS（Row Level Security）

- `anon` ロール（Publishable key）に select / insert / update / delete を許可するポリシー4つを設定済み。

### 環境変数（`.env`）

```
VITE_SUPABASE_URL=https://xxxx.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_xxxx
```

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
| `var` の使用 | スコープ混乱を避けるため |
| グローバルスコープへの直接定義 | ES module スコープで管理するため |
| Supabase 以外の外部API 呼び出し | データソースを一元化するため |
| サーバーサイド処理（Node.js / Python 等） | 静的ファイル + Supabase で完結させるため |
| `.env` の Git コミット | 認証情報の漏洩を防ぐため |
| `node_modules` / `dist` の Git コミット | `.gitignore` で除外済み |
