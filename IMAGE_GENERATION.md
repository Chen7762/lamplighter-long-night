# IMAGE GENERATION — 守燈人：長夜

## 生成路線
`generate2dmedia/forge_doctor.py` 回報 `no-route`（無 API 金鑰、無 Codex/Antigravity/Grok CLI）。依 agent-sprite-forge 規則與開發者確認，改用 **codeart2d PixelSpec**（程式繪製，`art_source: code`）。

## 流程
1. 在 `art/specs/*.pixelspec.json` 以文字描述像素（調色盤、圖層、姿勢、畫格）。
2. `python .claude/skills/codeart2d/scripts/render_pixelspec.py --spec <spec> --output-dir art/raw/codeart/<name> --preview-scale 6 --strict-qc`
3. 原始輸出保留在 `art/raw/codeart/`（含 codeart-meta.json 與預覽圖）。
4. 遊戲用 PNG 複製到 `public/assets/<分類>/`。
5. 地面貼圖以固定亂數種子的 Python 腳本產生（`art/raw/ground_tile.png`）。

## 素材清單
詳見 `config/image-generation.json`（專案自訂格式，非任何 Skill 官方格式；由 AI 讀取後執行上述指令）。

## 品質檢查（已執行）
- render_pixelspec `--strict-qc`：全部 pass（玩家有 half_cycle_duplicates 警告：idle 在走路循環中重複出現為刻意設計）。
- 以預覽圖目視檢查朝向、外框、配色。
- 遊戲內載入檢查：見 PLAYTEST.md。
