# SKILLS REGISTRY

開發工具：Claude Code（代替 Codex）。Skills 依 game-skills.txt 安裝。

## 安裝方式與阻礙
`npx skills@latest add ...` 需要 Node ≥ 22.20，本機為 Node 20.19.2，安裝器啟動即失敗（`fs/promises` 無 `glob`）。
替代作法：從 game-skills.txt 列出的同一官方 GitHub 來源 `git clone --depth 1`，將技能資料夾複製到 `.claude/skills/`（Claude Code 的技能位置）。

| Skill | 來源（commit） | 位置 | 驗證結果 | 用於 | 費用 |
|---|---|---|---|---|---|
| game-feel | gamedev-skills/awesome-gamedev-agent-skills (38c4a02) | .claude/skills/game-feel | 已讀 SKILL.md；回饋分級用於受擊/受傷/Boss | STEP 09、12 | 無 |
| game-ui-ux | 同上 | .claude/skills/game-ui-ux | 已安裝；HUD 以事件驅動（GameScene → bus → UIScene） | STEP 12 | 無 |
| level-design | 同上 | .claude/skills/level-design | 已安裝；本作為單一開放地圖，僅參考節奏 | STEP 04 | 無 |
| procedural-gen | 同上 | .claude/skills/procedural-gen | 已讀；墓碑擺放採固定種子 RNG | STEP 12 | 無 |
| shader-programming | 同上 | .claude/skills/shader-programming | 已安裝；未使用（光圈改用 RenderTexture erase） | — | 無 |
| pixelfx | patch-gg/pixelfx (5294518) | .claude/skills/pixelfx；checkout 在 scratchpad | **已驗證**：`node tools/render.mjs fire/torch` 成功；匯出 5 張 sprite sheet | STEP 09、10 | 無 |
| agent-sprite-forge（generate2dsprite / generate2dmap / generate2dmedia / video2dsprite / codeart2d） | 0x0funky/agent-sprite-forge (7c9266a) | .claude/skills/* | forge_doctor：**無圖片/影片路線**（無 API 金鑰、無 Codex/agy/grok CLI）→ 只有 codeart2d 可用；**已驗證** render_pixelspec.py 產出 9 組素材 | STEP 07、10 | 無（未使用付費 API） |
| mattpocock/skills（setup-matt-pocock-skills、grill-with-docs、improve-codebase-architecture） | mattpocock/skills (1fffdf0) | .claude/skills/* | 已安裝；本次未執行 | — | 無 |

## 替代方案（開發者已確認）
ImageGen 不可用 → 角色/敵人/道具改為 codeart2d 程式繪製像素美術；特效使用 PixelFX。
