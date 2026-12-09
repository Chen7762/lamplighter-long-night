# 守燈人：長夜（Lamplighter: Long Night）

永夜降臨墓園。提著燈，守到天亮。

- **線上遊玩：** https://chen7762.github.io/lamplighter-long-night/
- **原始碼：** https://github.com/Chen7762/lamplighter-long-night

倖存者類型（Survivors-like）2D 動作遊戲 Demo，以 Phaser 3 + Vite 製作，依 `AGENT.md` 的規格驅動流程開發。

## 玩法
- 移動閃避，武器自動攻擊湧來的骷髏、幽靈與蝙蝠。
- 撿藍色魂晶升級，三選一強化（3 種武器、5 種被動）。
- **光圈機制**：燈油會燒完，光圈隨之縮小；敵人在光圈內會變慢。撿琥珀色燈油瓶讓燈火變亮。
- 第 4 分鐘「墓園巨靈」甦醒，擊敗它迎接天亮。

## 操作
| 按鍵 | 功能 |
|---|---|
| WASD / 方向鍵 | 移動 |
| 1 / 2 / 3 或滑鼠 | 升級選擇 |
| ESC | 暫停 |
| M | 靜音／取消靜音 |
| Enter / R / 點擊 | 開始、重新開始 |

## 安裝與執行
```bash
npm install      # 安裝相依套件
npm run dev      # 開發伺服器 http://localhost:5173
npm run build    # 建置到 dist/
npm run preview  # 預覽建置結果
```
推送到 `main` 後，`.github/workflows/deploy.yml` 會自動建置並部署到 GitHub Pages。

## 使用技術
Phaser 3.90.0（Arcade Physics）、JavaScript、HTML、CSS、Vite 5.4.19。

## 已完成功能
移動、自動攻擊、三種武器、五種被動、升級三選一、敵人三種與五個波次、光圈/燈油、Boss 兩階段（彈幕、召喚、衝刺）、PixelFX 特效、程式合成音效與兩段式背景音樂、畫面震動與受擊回饋、勝利/失敗結算與評價、暫停、重新開始。

## 使用的 Skills
pixelfx（特效）、agent-sprite-forge 的 codeart2d（程式繪製像素素材）、game-feel、game-ui-ux、procedural-gen 等，詳見 `SKILLS_REGISTRY.md`。

## 素材來源
- 角色、敵人、Boss、道具、墓碑：**code-drawn**，以 codeart2d PixelSpec 撰寫（`art/specs/`），原始輸出在 `art/raw/codeart/`。本機沒有圖片生成模型路線，沒有使用 AI 生圖或付費 API。
- 地面：Python 固定亂數種子產生。
- 音效與音樂：以 Web Audio API 即時合成（`src/audio.js`），無音訊檔，見 `AUDIO_DESIGN.md`。
- 特效：PixelFX（MIT）匯出的 sprite sheet，部分重新上色，原始檔在 `art/raw/pixelfx/`。

## 規格文件
| 文件 | 內容 |
|---|---|
| AGENT.md | 教師指定的開發規範（含本專案追加規範 12.8/12.9） |
| WORKFLOW.md | 階段、依賴、完成條件 |
| GDD.md | 遊戲設計 |
| ART_BIBLE.md | 美術規範 |
| CONCEPT_PROMPT.md / references/ | 概念圖 |
| IMAGE_GENERATION.md / config/image-generation.json | 素材生成清單 |
| VFX_DESIGN.md / config/vfx-generation.json | 特效 |
| GAME_BALANCE.md / config/game-balance.json | 數值（程式直接讀取） |
| config/asset-manifest.json | 實際素材 |
| AUDIO_DESIGN.md | 音效與背景音樂 |
| SKILLS_REGISTRY.md | 工具能力與限制 |
| PLAYTEST.md | 測試結果 |
| PROGRESS.json | 進度 |

## 已知限制
僅支援桌面鍵盤；Boss 階段以快轉測試，尚未由人類完整通關驗證難度。

## 後續改善
武器進化、更多地圖與敵人、觸控操作。
