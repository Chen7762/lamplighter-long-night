# WORKFLOW — 守燈人：長夜

目標：依 AGENT.md 的規格驅動流程，完成可在桌面瀏覽器遊玩的倖存者類型 Demo，並以 GitHub Pages 交付。

| 階段 | 輸入 | Skills / 工具 | 輸出 | 完成條件 | 狀態 |
|---|---|---|---|---|---|
| 00 類型確認 | 開發者回答 | — | AGENT.md 12.8 | 已確認：倖存者 | ✅ |
| 01 Skills | game-skills.txt | git clone | SKILLS_REGISTRY.md、PROGRESS.json | 能力已驗證 | ✅（安裝器改 git clone） |
| 02 開發規範 | 教師固定技術 | — | AGENT.md 12.9 | 已寫入 | ✅ |
| 03 工作流程 | AGENT.md | — | WORKFLOW.md | 本文件 | ✅ |
| 04 GDD | 訪談（主題/特色/難度） | level-design | GDD.md | 開發者確認 | ✅ |
| 05 核心原型 | GDD | Phaser、Vite | src/、package.json | 可移動/攻擊/升級/勝敗 | ✅ |
| 06 Art Bible | 訪談 | — | ART_BIBLE.md | 開發者確認 | ✅ |
| 07 概念藝術 | GDD、Art Bible | codeart2d、Pillow | references/ | 與遊戲一致 | ✅（合成，非 AI 生成） |
| 08 圖片設定 | 前述文件 | — | IMAGE_GENERATION.md、config/image-generation.json | JSON 有效 | ✅ |
| 09 特效設定 | GDD、Art Bible | pixelfx、game-feel | VFX_DESIGN.md、config/vfx-generation.json | JSON 有效 | ✅ |
| 10 素材 | JSON 清單 | codeart2d、pixelfx | public/assets/、config/asset-manifest.json | 檔案存在且可載入 | ✅ |
| 11 數值 | 原型測試 | — | GAME_BALANCE.md、config/game-balance.json | 程式讀取 | ✅ |
| 12 整合 | 全部 | Phaser | 完整遊戲 | 可完整遊玩 | ✅ |
| 13 測試交付 | 遊戲 | 內建瀏覽器 | PLAYTEST.md、README.md、GitHub Pages | 真實測試紀錄 | 進行中 |

## 核心玩法可測試清單（STEP 05）
- [x] WASD/方向鍵移動、碰到墓碑會被擋
- [x] 燈火彈自動射最近敵人並造成傷害
- [x] 敵人從畫面外生成並追擊；蝙蝠擺動軌跡
- [x] 接觸傷害＋無敵時間；生命歸零 → 燈火熄滅
- [x] 魂晶掉落、吸取、升級三選一（鍵盤與滑鼠）
- [x] 燈油消耗、光圈縮放、光內減速、燈油瓶回復
- [x] 第 240 秒 Boss 出現、彈幕、召喚、二階段衝刺
- [x] 擊敗 Boss → 天亮了；R 重新開始

## 時間不足縮減方案
先刪：Boss 二階段衝刺 → 守護燭火 → 被動技能；保留 P0。
