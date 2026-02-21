# Firebase セットアップガイド

## 1. Firebase プロジェクトの作成

1. [Firebase Console](https://console.firebase.google.com/) にアクセス
2. 「プロジェクトを追加」をクリック
3. プロジェクト名を入力（例：project-management-pro）
4. Google アナリティクスの設定（任意）
5. プロジェクトを作成

## 2. Firebase Authentication の設定

1. 左側のメニューから「Authentication」を選択
2. 「始める」をクリック
3. 「Sign-in method」タブを選択
4. 「メール/パスワード」を有効化
5. 保存

## 3. Cloud Firestore の設定

1. 左側のメニューから「Firestore Database」を選択
2. 「データベースの作成」をクリック
3. ロケーションを選択（例：asia-northeast1 - 東京）
4. **テストモードで開始**を選択（後でセキュリティルールを設定します）
5. 有効化

## 4. Web アプリの追加と設定取得

1. プロジェクトの設定（歯車アイコン） → 「プロジェクトの設定」
2. 下部の「マイアプリ」セクションで「</> Web」を選択
3. アプリのニックネームを入力（例：project-management-pro-web）
4. 「アプリを登録」をクリック
5. 表示される Firebase SDK の設定情報をコピー

```javascript
const firebaseConfig = {
  apiKey: "AIza...",
  authDomain: "your-project.firebaseapp.com",
  projectId: "your-project",
  storageBucket: "your-project.appspot.com",
  messagingSenderId: "123456789",
  appId: "1:123456789:web:abcdef"
};
```

## 5. アプリに設定を適用

`src/config/firebase.ts` を開いて、コピーした設定情報に置き換えます：

```typescript
const firebaseConfig = {
  apiKey: "YOUR_API_KEY",           // ← 置き換え
  authDomain: "YOUR_AUTH_DOMAIN",   // ← 置き換え
  projectId: "YOUR_PROJECT_ID",     // ← 置き換え
  storageBucket: "YOUR_STORAGE_BUCKET", // ← 置き換え
  messagingSenderId: "YOUR_MESSAGING_SENDER_ID", // ← 置き換え
  appId: "YOUR_APP_ID"              // ← 置き換え
};
```

## 6. Firestore セキュリティルールの設定（重要！）

テストモードのルールは誰でもアクセスできるため、本番環境では必ず以下のルールに更新してください。

Firebase Console → Firestore Database → ルールタブ

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    
    // ユーザードキュメント
    match /users/{userId} {
      // 認証済みユーザーは自分のドキュメントを読み取り可能
      allow read: if request.auth != null && request.auth.uid == userId;
      // 新規登録時のみ作成可能（status は pending のみ）
      allow create: if request.auth != null 
                    && request.auth.uid == userId
                    && request.resource.data.status == 'pending';
      // 管理者のみ更新可能
      allow update: if request.auth != null 
                    && get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin';
    }
    
    // プロジェクトドキュメント
    match /projects/{projectId} {
      // メンバーのみ読み取り可能
      allow read: if request.auth != null 
                  && request.auth.uid in resource.data.members;
      // 承認済みユーザーのみ作成可能
      allow create: if request.auth != null 
                    && get(/databases/$(database)/documents/users/$(request.auth.uid)).data.status == 'approved';
      // オーナーのみ更新・削除可能
      allow update, delete: if request.auth != null 
                            && request.auth.uid == resource.data.ownerId;
    }
    
    // タスクドキュメント
    match /tasks/{taskId} {
      // プロジェクトメンバーのみアクセス可能
      allow read, write: if request.auth != null 
                         && request.auth.uid in get(/databases/$(database)/documents/projects/$(resource.data.projectId)).data.members;
    }
    
    // Issueドキュメント
    match /issues/{issueId} {
      // プロジェクトメンバーのみアクセス可能
      allow read, write: if request.auth != null 
                         && request.auth.uid in get(/databases/$(database)/documents/projects/$(resource.data.projectId)).data.members;
    }
    
    // 機能分類ドキュメント
    match /functionCategories/{categoryId} {
      // プロジェクトメンバーのみアクセス可能
      allow read, write: if request.auth != null 
                         && request.auth.uid in get(/databases/$(database)/documents/projects/$(resource.data.projectId)).data.members;
    }
  }
}
```

**公開」をクリックしてルールを適用してください。

## 7. 初回管理者ユーザーの作成

1. アプリケーションを起動：`npm run dev`
2. ブラウザで http://localhost:5173 を開く
3. 新規ユーザー登録画面から登録
4. Firebase Console → Firestore Database → users コレクション
5. 作成されたユーザードキュメントを選択
6. フィールドを編集：
   - `role`: "member" → **"admin"** に変更
   - `status`: "pending" → **"approved"** に変更
7. 保存

これで管理者ユーザーとしてログインできます。

## 8. 動作確認

1. 管理者ユーザーでログイン
2. ダッシュボードが表示されることを確認
3. 「ユーザー管理」メニューが表示されることを確認
4. プロジェクトの作成・編集が可能なことを確認

## トラブルシューティング

### ログインできない
- Firebase Authentication が有効化されているか確認
- メール/パスワード認証が有効になっているか確認
- ユーザーのステータスが "approved" になっているか確認

### データの読み書きができない
- Firestore のセキュリティルールが正しく設定されているか確認
- ユーザーが承認済み（status: "approved"）になっているか確認
- ブラウザのコンソールでエラーメッセージを確認

### 承認待ち画面から進めない
- Firestore Console でユーザードキュメントの status を "approved" に変更
- 一度ログアウトして再ログイン

## 本番環境へのデプロイ

Firebase Hosting を使用する場合：

```bash
# Firebase CLI のインストール
npm install -g firebase-tools

# Firebase にログイン
firebase login

# プロジェクトの初期化
firebase init hosting

# ビルド
npm run build

# デプロイ
firebase deploy --only hosting
```
