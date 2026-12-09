# VFX DESIGN — 守燈人：長夜

工具：**PixelFX**（已驗證可用，課堂主線）＋ Phaser Tween / 圖形 ＋ game-feel 技能的回饋分級。

| 事件 | 特效 | 來源 | 調整 |
|---|---|---|---|
| 燈火彈命中 | hit-spark（依子彈方向旋轉） | PixelFX impacts/hit-spark，24 fps | ×0.5 大小、1.5 倍速 |
| 敵人死亡 | poof（冷色煙） | PixelFX spawn/poof，調色盤改為冷藍 | ×0.6、1.6 倍速 |
| 撿燈油 / 升級 | collect-burst | PixelFX pickups/collect-burst | 燈油 ×0.6、升級 ×1.2 |
| 聖光脈衝 | mana-burst（金色）＋ 擴散圓環 Tween | PixelFX arcane/mana-burst，調色盤改為琥珀金 | 依攻擊範圍縮放 |
| Boss 死亡 | plasma-explosion ＋ 閃光 ＋ 大震動 | PixelFX explosions/plasma-explosion | ×1.6 |
| 敵人受擊 | 白色閃爍 60 ms ＋ 擊退 | Phaser setTintFill | — |
| 玩家受傷 | 洋紅閃爍、半透明閃爍無敵、畫面紅閃、小震動 | Phaser | game-feel medium |
| Boss 二階段 | 粉紅閃爍、震動、橫幅「巨靈暴怒了！」 | Phaser | — |
| Boss 衝刺預警 | 洋紅填色 250 ms 後衝刺 | Phaser | — |
| 勝利天亮 | 黑暗遮罩 1.5 秒淡出 | Phaser Tween | — |

## 限制
- 同時存在的 PixelFX 精靈上限 40（Boss 爆炸不受限），避免敵潮時效能下降。
- PixelFX 光暈已烘焙為帶 alpha 的顏色，因此特效疊在黑暗遮罩之上（深度 5005）才看得到。

設定見 `config/vfx-generation.json`；原始輸出在 `art/raw/pixelfx/`（含 contact sheet）。
