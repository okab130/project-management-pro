# プロジェクト管理プロ

Firebase + React を使用したチーム向けプロジェクト管理システム

## セットアップ手順

### 1. Firebase プロジェクトの作成

1. [Firebase Console](https://console.firebase.google.com/) にアクセス
2. 新しいプロジェクトを作成
3. Authentication を有効化（メール/パスワード認証を有効に）
4. Firestore Database を作成（テストモードで開始）

### 2. Firebase 設定の取得

1. プロジェクト設定から Web アプリを追加
2. 表示される Firebase 設定情報をコピー
3. `.env.example` を `.env` にコピー
4. `.env` ファイルに Firebase 設定を記入

```bash
cp .env.example .env
```

または `src/config/firebase.ts` を直接編集してください。

### 3. 依存関係のインストール

```bash
npm install
```

### 4. 開発サーバーの起動

```bash
npm run dev
```

ブラウザで http://localhost:5173 を開きます。

## 初回起動時の注意

- 初めてユーザー登録すると、ステータスが「pending（承認待ち）」になります
- 管理者による承認が必要です
- 初回ユーザーを管理者にするには、Firestore Console で手動でユーザーのドキュメントを編集：
  - `role`: "admin" に変更
  - `status`: "approved" に変更

## 技術スタック

- **Frontend**: React 18 + TypeScript
- **UI Library**: Material-UI (MUI)
- **Backend**: Firebase (Authentication, Firestore)
- **Build Tool**: Vite
- **Routing**: React Router v6

## プロジェクト構造

```
src/
├── components/     # 共通コンポーネント
├── config/         # Firebase設定
├── contexts/       # React Context（認証など）
├── hooks/          # カスタムフック
├── pages/          # ページコンポーネント
├── services/       # Firestoreとのデータ連携
├── types/          # TypeScript型定義
└── utils/          # ユーティリティ関数
```

## 主な機能

- ✅ ユーザー認証（ログイン、新規登録）
- ✅ ユーザー承認フロー（管理者承認）
- ✅ プロジェクト管理
- ✅ タスク管理
- ✅ Issue管理
- ✅ カンバンボード（ドラッグ&ドロップ対応）
- ✅ ガントチャート（日付ベースのタイムライン表示）
- ✅ ダッシュボード（KPI指標、グラフ表示）
- ✅ 機能分類マスタ

✅ = 実装済み

## 開発コマンド

```bash
# 開発サーバー起動
npm run dev

# ビルド
npm run build

# プレビュー
npm run preview

# Lint
npm run lint
```

