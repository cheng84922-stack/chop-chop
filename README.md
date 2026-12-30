# ChopChop 集章地圖

PWA 版：手機開啟後「加入主畫面」即可像 App 使用。資料來自 Supabase 已發布章點。

## 版本一致（BUILD）

`index.html`、`map-lib.js`、`map.css`、`snapshot.js`、`sw.js` 共用同一
BUILD 常數（目前 `2026-12-30-v20`）。改版時五個檔一起改 BUILD，
index 以 `?v=BUILD` 載入分檔並驗證版本；不一致會提示「整包更新」，
清掉 chopchop 快取後重抓，避免新舊混用。

## 部署順序（避免新舊混用）

1. 先上傳分檔：`map-lib.js`、`map.css`、`snapshot.js`（新 BUILD）。
2. 再上傳 `index.html`（引用新 BUILD 分檔）。
3. 最後上傳 `sw.js`（新 BUILD 快取名稱），讓新 SW precache 整包。
4. 上線後確認五檔 BUILD 相同、公開連結可開、手機重開會提示更新。

## SW 升級與回滾

- 新 SW install 時 precache 全部成功才算完成；失敗刪半成品、舊版繼續。
- activate 清舊快取前先確認新 precache 完整，不完整保留舊快取。
- 操作中不強制 reload：顯示「有新版，點我更新」，點了才重整；更新旗標只放記憶體，同一 session 第二次更新照樣可用。
- snapshot.js 放獨立快取 `chopchop-snapshot`（不綁 BUILD、activate 不刪，舊快取的快照會先搬過去）；即時資料成功立即暖快取換新版，離線用快照。
- 回滾：把五個檔換回上一 BUILD 並依部署順序重新上傳；或只換回
  `sw.js`+`index.html` 舊版（分檔以 ?v= 舊 BUILD 載入，需舊分檔還在）。
  蓋章紀錄在 localStorage，升級／回滾都不受影響。
