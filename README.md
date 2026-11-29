# ITO OS

ITO 的私人生活紀錄與連續世界系統。

## 架構
- 前端：原生 HTML、CSS、JavaScript，直接在瀏覽器執行
- 資料與登入：Supabase Postgres + Auth
- 原始碼管理與靜態網站：GitHub + GitHub Pages
- 不使用 React、Vite、TypeScript、Node.js build 或自建後端

## 本機設定
1. 複製 `config.example.js` 並命名為 `config.js`。
2. 在 `config.js` 填入 Supabase Project URL 與 Publishable Key。
3. 使用 VS Code Live Server 開啟 `index.html`（建議使用 localhost，不要直接用 file://）。
4. 在 Supabase Authentication → URL Configuration 設定 Site URL 與 Redirect URLs，加入本機網址及 GitHub Pages 網址。

## GitHub Pages
Repository → Settings → Pages → Build and deployment：
1. Source 選擇 Deploy from a branch。
2. Branch 選擇 main，Folder 選 / (root)，按 Save。
3. 等待 GitHub Pages 完成部署後，使用顯示的網址開啟。

注意：Private repository 能否使用 Pages 取決於 GitHub 帳號/組織方案。若方案不支援，需將 repository 改為 Public 或升級方案。Pages 網站本身是公開可訪問的，請勿放入機密資料。

## Supabase 安全
- 瀏覽器只使用 Publishable Key，絕不可放入 Secret / service_role key。
- 所有資料表啟用 RLS，依 auth.uid() 限制資料擁有者。
- 匿名角色沒有資料表 CRUD 權限。
- 不要把使用者密碼、私鑰或其他秘密寫進前端檔案。
- Supabase Data API 必須啟用，且 public schema 必須在 exposed schemas 中。

## 目前功能
- Email / Password 註冊、登入、登出
- 登入後建立 ITO profile
- 讀取最近 50 筆時間線
- 新增生活事件，保留事件類型、紀錄狀態與來源

## 資料庫
SQL migrations 位於 `supabase/migrations`。目前核心 schema 與 API 權限強化已套用至 ITO OS Supabase 專案。新環境請依序套用 migrations。

## 產品原則
- ITO 就是 ITO，不使用其他名字代稱。
- 事件需保留來源與時間戳。
- 區分既定設定、對話確認、劇情延伸與草稿。
- 不可把虛構事件說成真實世界已執行的行動。
