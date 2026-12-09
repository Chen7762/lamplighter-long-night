# CONCEPT PROMPT — 守燈人：長夜

## 目的
在量產素材前確認整體構圖、光影與角色辨識度。

## 構圖
俯視墓園，玩家置中，周圍一圈暖光；光外是幾乎全黑的夜色，墓碑與亡靈若隱若現；Boss 從畫面邊緣逼近。

## 生成方式（實際）
本機無 ImageGen 路線，因此概念圖不是 AI 生成，而是用已繪製的 PixelSpec 素材以 Python（Pillow）合成：
- `references/concept.png`：完整遊戲畫面概念圖（地面＋墓碑＋敵人＋Boss＋玩家＋黑暗遮罩與光圈）。
- `references/player_master.png`：玩家標準設定圖（×10）。
- `references/sprites_overview.png`：敵人、Boss、道具、子彈總覽。

## 若之後有 ImageGen 可用的提示詞
> top-down pixel art survivors game screenshot, a lamplighter in a wide-brim hat and dark blue cloak holding an amber lantern at the center of a small circle of warm light, pitch-dark graveyard at night, tombstones, pale skeletons with teal glowing eyes, light-blue ghosts, purple bats, a huge hooded purple wraith boss at the edge, 1px dark outlines, limited palette, no text, no watermark

## 需避免
文字、浮水印、寫實質感、平滑漸層角色、他作角色。

## 確認
開發者已於 STEP 06 確認美術方向；概念圖以實際素材合成，與遊戲內一致。
