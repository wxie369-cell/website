# YCBS 生技青年創業營網站

純 HTML、CSS、JavaScript，不需要安裝或編譯。

```
public/          網站本體（部署的就是這個資料夾）
  index.html     頁面結構與固定文字
  css/style.css  樣式
  js/data.js     ★ 議程、業師、團隊、歷年資料，平常只需要改這裡
  js/main.js     頁面互動
  js/scene.js    背景與心臟動畫
  js/heart.js    心臟圖形資料（不用改）
  img/           圖片
  _redirects     舊網址轉回首頁
wrangler.jsonc   Cloudflare 部署設定
```

## 部署（GitHub＋Cloudflare）

1. 在 GitHub 建立新的 repository，把這個資料夾裡的所有檔案上傳到最上層。
2. Cloudflare 後台 → Workers & Pages → Create application → GitHub → 選這個 repository。
3. 專案名稱填 `ycbs-website`（要和 `wrangler.jsonc` 的 `name` 一樣）。
4. Build command 留空，Deploy command 用預設的 `npx wrangler deploy`，按 Save and Deploy。
5. 用產生的 `workers.dev` 網址確認沒問題後，再到專案的 Domains 分頁加上自己的網域。

之後每次更新 GitHub 上的檔案，Cloudflare 會自動重新部署。

## 修改內容（public/js/data.js）

- `dates`：倒數、報名按鈕與進度條會依日期自動切換。`regClose` 之前顯示「立即報名」，之後改成「追蹤 IG」
- `form`：報名表單網址
- `program`：議程，來賓填在 `guests`，格式是 `[單位全稱, 姓名, 職稱]`
- `mentors`：業師，照片放進 `public/img/`，再填 `photo: 'img/檔名.jpg'`
- `team`：團隊名單；`showTeam` 改成 `false` 會隱藏名單，顯示「即將公布」
- `editions`：歷年回顧，補上 `date`、`logo`、`text`、`facts` 就會顯示

報名日期、費用、名額與常見問題等固定文字在 `public/index.html`。
