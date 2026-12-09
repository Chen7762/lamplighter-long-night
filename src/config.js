// Single source of truth for tuning numbers: config/game-balance.json (see GAME_BALANCE.md).
import balance from "../config/game-balance.json";

export const B = balance;

export const SPRITE_SCALE = 2; // ART_BIBLE: source pixels are shown at 2x (boss at 3x)
export const BOSS_SCALE = 3;

export const FONT = '"Microsoft JhengHei", "Noto Sans TC", "PingFang TC", sans-serif';

export const COLORS = {
  amber: "#ffb84a",
  amberLight: "#ffe9a8",
  night: 0x07060d,
  enemyBullet: "#ff3d7f",
  text: "#f2ead8",
  dim: "#8a84a8",
};

// pixelfx sprite sheets in public/assets/vfx (see config/vfx-generation.json)
export const FX = ["hit-spark", "poof", "collect-burst", "mana-burst", "plasma-explosion"];

export function xpToNext(level) {
  const c = B.xp.levelCurve;
  return Math.round(c.base * Math.pow(c.growth, level - 1));
}
