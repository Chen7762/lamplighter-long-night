import Phaser from "phaser";
import { FONT, COLORS } from "../config.js";
import { audio } from "../audio.js";

export default class MenuScene extends Phaser.Scene {
  constructor() {
    super("Menu");
  }

  create() {
    const { width: W, height: H } = this.scale;
    this.add.tileSprite(0, 0, W, H, "ground").setOrigin(0).setTileScale(2).setAlpha(0.6);
    this.add.image(W / 2, H * 0.36, "glow").setScale(2.2).setBlendMode(Phaser.BlendModes.ADD);
    this.add.sprite(W / 2, H * 0.42, "player_idle").setScale(4).play("player-idle");
    this.add.sprite(W / 2 - 170, H * 0.44, "skeleton_a").setScale(3).play("skeleton-walk").setAlpha(0.7);
    this.add.sprite(W / 2 + 170, H * 0.42, "ghost_a").setScale(3).play("ghost-float").setAlpha(0.7).setFlipX(true);

    this.add
      .text(W / 2, H * 0.12, "守燈人：長夜", { fontFamily: FONT, fontSize: "52px", color: COLORS.amber, fontStyle: "bold" })
      .setOrigin(0.5)
      .setStroke("#2a1408", 8);
    this.add
      .text(W / 2, H * 0.22, "永夜降臨墓園。提著燈，守到天亮。", { fontFamily: FONT, fontSize: "18px", color: COLORS.text })
      .setOrigin(0.5);

    const help = [
      "WASD / 方向鍵　移動　　武器會自動攻擊",
      "燈油會慢慢燒完：撿琥珀色燈油瓶讓光圈變大",
      "敵人在光圈內會變慢　撿藍色魂晶升級，三選一強化",
      "撐到第 4 分鐘，擊敗「墓園巨靈」迎接天亮",
      "ESC 暫停　M 靜音　升級時按 1 / 2 / 3 或點擊選擇",
    ];
    this.add
      .text(W / 2, H * 0.66, help.join("\n"), { fontFamily: FONT, fontSize: "16px", color: COLORS.text, align: "center", lineSpacing: 8 })
      .setOrigin(0.5, 0);

    const btn = this.add
      .text(W / 2, H * 0.56, "▶ 按 Enter 或點擊開始", { fontFamily: FONT, fontSize: "24px", color: COLORS.amberLight, fontStyle: "bold" })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });
    this.tweens.add({ targets: btn, alpha: 0.45, duration: 700, yoyo: true, repeat: -1 });

    this.add
      .text(W - 8, H - 6, "Art: code-drawn pixel art (codeart2d) + PixelFX", { fontFamily: FONT, fontSize: "11px", color: COLORS.dim })
      .setOrigin(1, 1);

    const start = () => {
      audio.unlock();
      audio.play("start");
      this.scene.start("Game");
    };
    btn.on("pointerdown", start);
    this.input.keyboard.once("keydown-ENTER", start);
    this.input.keyboard.once("keydown-SPACE", start);
  }
}
