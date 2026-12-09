import Phaser from "phaser";
import { FX } from "../config.js";

// Loads every asset listed in config/asset-manifest.json and builds animations.
export default class BootScene extends Phaser.Scene {
  constructor() {
    super("Boot");
  }

  preload() {
    const { width, height } = this.scale;
    const bar = this.add.rectangle(width / 2 - 150, height / 2, 0, 8, 0xffb84a).setOrigin(0, 0.5);
    this.load.on("progress", (p) => (bar.width = 300 * p));

    const a = "assets/";
    ["idle", "walk1", "walk2"].forEach((f) => this.load.image(`player_${f}`, `${a}sprites/player_${f}.png`));
    ["ember", "candle", "soul"].forEach((f) => this.load.image(`proj_${f}`, `${a}sprites/proj_${f}.png`));
    this.load.image("skeleton_a", `${a}enemies/skeleton_a.png`);
    this.load.image("skeleton_b", `${a}enemies/skeleton_b.png`);
    this.load.image("ghost_a", `${a}enemies/ghost_a.png`);
    this.load.image("ghost_b", `${a}enemies/ghost_b.png`);
    this.load.image("bat_up", `${a}enemies/bat_up.png`);
    this.load.image("bat_down", `${a}enemies/bat_down.png`);
    this.load.image("boss_a", `${a}bosses/boss_a.png`);
    this.load.image("boss_b", `${a}bosses/boss_b.png`);
    this.load.image("oil", `${a}items/oil.png`);
    this.load.image("gem", `${a}items/gem.png`);
    this.load.image("ground", `${a}backgrounds/ground.png`);
    this.load.image("tombstone", `${a}backgrounds/tombstone.png`);
    FX.forEach((id) => {
      this.load.atlas(`fx_${id}`, `${a}vfx/${id}.png`, `${a}vfx/${id}.json`);
      this.load.json(`fxmeta_${id}`, `${a}vfx/${id}.json`);
    });
  }

  create() {
    this.makeLightTexture();

    const seq = (keys, frameRate, repeat = -1) => ({ frames: keys.map((key) => ({ key })), frameRate, repeat });
    this.anims.create({ key: "player-walk", ...seq(["player_walk1", "player_idle", "player_walk2", "player_idle"], 8) });
    this.anims.create({ key: "player-idle", ...seq(["player_idle"], 1) });
    this.anims.create({ key: "skeleton-walk", ...seq(["skeleton_a", "skeleton_b"], 4) });
    this.anims.create({ key: "ghost-float", ...seq(["ghost_a", "ghost_b"], 3) });
    this.anims.create({ key: "bat-flap", ...seq(["bat_up", "bat_down"], 8) });
    this.anims.create({ key: "boss-float", ...seq(["boss_a", "boss_b"], 3) });

    FX.forEach((id) => {
      const meta = this.cache.json.get(`fxmeta_${id}`).meta.pixelfx;
      this.anims.create({
        key: `fx-${id}`,
        frames: this.anims.generateFrameNames(`fx_${id}`, { prefix: `${id} `, start: 0, end: meta.frames - 1 }),
        frameRate: meta.fps,
        repeat: 0,
      });
    });

    this.scene.start("Menu");
  }

  // Soft round light used to cut holes in the darkness layer (ART_BIBLE: lighting).
  makeLightTexture() {
    const size = 256;
    const tex = this.textures.createCanvas("light", size, size);
    const ctx = tex.getContext();
    const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.55, "rgba(255,255,255,1)");
    g.addColorStop(0.8, "rgba(255,255,255,0.55)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    tex.refresh();

    const glow = this.textures.createCanvas("glow", size, size);
    const gctx = glow.getContext();
    const gg = gctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    gg.addColorStop(0, "rgba(255,184,74,0.35)");
    gg.addColorStop(1, "rgba(255,184,74,0)");
    gctx.fillStyle = gg;
    gctx.fillRect(0, 0, size, size);
    glow.refresh();
  }
}
