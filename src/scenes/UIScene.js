import Phaser from "phaser";
import { FONT, COLORS, B } from "../config.js";
import { audio } from "../audio.js";

const fmt = (ms) => {
  const s = Math.floor(ms / 1000);
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
};

// HUD, level-up choices, pause, boss bar and end screens. Driven by events from GameScene.
export default class UIScene extends Phaser.Scene {
  constructor() {
    super("UI");
  }

  create() {
    const { width: W } = this.scale;
    this.game_ = this.scene.get("Game");
    this.choosing = false;
    const txt = (x, y, s, size = 16, color = COLORS.text) =>
      this.add.text(x, y, s, { fontFamily: FONT, fontSize: `${size}px`, color }).setStroke("#07060d", 4);

    // XP bar across the top
    this.add.rectangle(0, 0, W, 10, 0x1b1734).setOrigin(0);
    this.xpBar = this.add.rectangle(0, 0, 0, 10, 0x5ad8ff).setOrigin(0);
    this.lvText = txt(W - 10, 14, "Lv 1", 18, "#a8e0ff").setOrigin(1, 0);

    // HP / oil (top-left)
    txt(14, 16, "生命", 14);
    this.add.rectangle(60, 22, 184, 14, 0x1b1734).setOrigin(0).setStrokeStyle(2, 0x07060d);
    this.hpBar = this.add.rectangle(62, 24, 180, 10, 0xff3d7f).setOrigin(0);
    this.hpText = txt(250, 16, "", 14);
    txt(14, 40, "燈油", 14, COLORS.amber);
    this.add.rectangle(60, 46, 184, 14, 0x1b1734).setOrigin(0).setStrokeStyle(2, 0x07060d);
    this.oilBar = this.add.rectangle(62, 48, 180, 10, 0xffb84a).setOrigin(0);
    this.oilWarn = txt(250, 40, "", 14, "#ff9ac0");

    // timer / kills (top-center)
    this.timeText = txt(W / 2, 16, "00:00", 26, COLORS.amberLight).setOrigin(0.5, 0);
    this.subText = txt(W / 2, 48, "", 13, COLORS.dim).setOrigin(0.5, 0);
    this.killText = txt(W - 10, 40, "", 14).setOrigin(1, 0);
    this.loadout = txt(14, 66, "", 12, COLORS.dim);

    // boss bar (hidden until boss)
    this.bossGroup = this.add.container(W / 2, 506).setVisible(false);
    const bg = this.add.rectangle(0, 0, 504, 18, 0x1b1734).setStrokeStyle(2, 0x07060d);
    this.bossBar = this.add.rectangle(-250, 0, 500, 12, 0x4dffc3).setOrigin(0, 0.5);
    const bn = txt(0, -24, "墓園巨靈", 16, "#4dffc3").setOrigin(0.5);
    this.bossGroup.add([bg, this.bossBar, bn]);

    this.banner = txt(W / 2, 140, "", 34, COLORS.amber).setOrigin(0.5).setAlpha(0);
    this.hurtFlash = this.add.rectangle(0, 0, W, this.scale.height, 0xff3d7f, 0).setOrigin(0);

    const ev = this.game_.bus;
    ev.on("hud", (h) => this.onHud(h));
    ev.on("levelup", (d) => this.showLevelUp(d));
    ev.on("boss-appear", () => {
      this.bossGroup.setVisible(true);
      this.showBanner("墓園巨靈 甦醒了！");
    });
    ev.on("boss-hp", (r) => (this.bossBar.width = 500 * Math.max(0, r)));
    ev.on("banner", (s) => this.showBanner(s));
    ev.on("hurt", () => {
      this.hurtFlash.setAlpha(0.25);
      this.tweens.add({ targets: this.hurtFlash, alpha: 0, duration: 250 });
    });
    ev.on("pause", (p) => this.showPause(p));
    ev.on("end", (d) => this.showEnd(d));
    this.muteText = this.add.text(this.scale.width - 10, 60, "", { fontFamily: FONT, fontSize: "12px", color: COLORS.dim }).setOrigin(1, 0).setStroke("#07060d", 4);
    const showMute = (m) => this.muteText.setText(m ? "靜音中（M）" : "M 靜音");
    showMute(audio.muted);
    ev.on("mute", showMute);

    this.keys123 = this.input.keyboard.addKeys("ONE,TWO,THREE,R,ENTER");
  }

  onHud(h) {
    const W = this.scale.width;
    this.xpBar.width = W * Math.min(1, h.xp / h.xpNext);
    this.lvText.setText(`Lv ${h.level}`);
    this.hpBar.width = 180 * Math.max(0, h.hp / h.maxHp);
    this.hpText.setText(`${Math.ceil(h.hp)}/${h.maxHp}`);
    this.oilBar.width = 180 * (h.oil / h.maxOil);
    this.oilWarn.setText(h.oil < 20 ? "燈快熄了！" : "");
    this.timeText.setText(fmt(h.timeMs));
    this.subText.setText(h.bossSpawned ? "擊敗墓園巨靈，迎接天亮" : `巨靈將在 ${fmt(Math.max(0, h.bossAt - h.timeMs))} 後甦醒`);
    this.killText.setText(`擊殺 ${h.kills}`);
    const parts = Object.entries(h.weapons).map(([id, lv]) => `${B.weapons[id].name} Lv${lv}`);
    Object.entries(h.passives).forEach(([id, lv]) => parts.push(`${B.passives[id].name} Lv${lv}`));
    this.loadout.setText(parts.join("　"));
  }

  showBanner(s) {
    this.banner.setText(s).setAlpha(1).setScale(1.4);
    this.tweens.killTweensOf(this.banner);
    this.tweens.add({ targets: this.banner, scale: 1, duration: 300, ease: "Back.easeOut" });
    this.tweens.add({ targets: this.banner, alpha: 0, delay: 1800, duration: 600 });
  }

  showLevelUp({ level, options }) {
    this.choosing = true;
    const { width: W, height: H } = this.scale;
    const box = this.add.container(0, 0).setDepth(10);
    box.add(this.add.rectangle(0, 0, W, H, 0x07060d, 0.7).setOrigin(0));
    box.add(this.add.text(W / 2, 110, `升級！ Lv ${level}`, { fontFamily: FONT, fontSize: "34px", color: COLORS.amber, fontStyle: "bold" }).setOrigin(0.5).setStroke("#2a1408", 6));
    box.add(this.add.text(W / 2, 150, "選擇一項強化（1 / 2 / 3 或點擊）", { fontFamily: FONT, fontSize: "16px", color: COLORS.text }).setOrigin(0.5));

    const pick = (i) => {
      if (!this.choosing || !options[i]) return;
      this.choosing = false;
      this.input.keyboard.off("keydown", onKey);
      box.destroy();
      this.game_.applyUpgrade(options[i]);
    };
    const onKey = (e) => {
      const i = { Digit1: 0, Digit2: 1, Digit3: 2, Numpad1: 0, Numpad2: 1, Numpad3: 2 }[e.code];
      if (i !== undefined) pick(i);
    };
    this.input.keyboard.on("keydown", onKey);

    const cw = 250;
    const gap = 24;
    const x0 = W / 2 - (options.length * cw + (options.length - 1) * gap) / 2;
    options.forEach((o, i) => {
      const x = x0 + i * (cw + gap);
      const isWeapon = o.type === "weapon";
      const card = this.add.rectangle(x, 190, cw, 210, 0x1b1734).setOrigin(0).setStrokeStyle(3, isWeapon ? 0xffb84a : 0x5ad8ff).setInteractive({ useHandCursor: true });
      card.on("pointerover", () => card.setFillStyle(0x2f2956));
      card.on("pointerout", () => card.setFillStyle(0x1b1734));
      card.on("pointerdown", () => pick(i));
      box.add(card);
      box.add(this.add.text(x + 14, 202, `${i + 1}`, { fontFamily: FONT, fontSize: "22px", color: COLORS.dim }));
      box.add(this.add.text(x + cw / 2, 240, o.name, { fontFamily: FONT, fontSize: "24px", color: isWeapon ? COLORS.amber : "#a8e0ff", fontStyle: "bold" }).setOrigin(0.5));
      box.add(this.add.text(x + cw / 2, 274, o.lv === 1 ? (isWeapon ? "新武器" : "新能力") : `Lv ${o.lv - 1} → ${o.lv}`, { fontFamily: FONT, fontSize: "15px", color: COLORS.text }).setOrigin(0.5));
      box.add(this.add.text(x + cw / 2, 320, o.desc, { fontFamily: FONT, fontSize: "15px", color: COLORS.text, align: "center", wordWrap: { width: cw - 30, useAdvancedWrap: true } }).setOrigin(0.5, 0));
    });
  }

  showPause(p) {
    if (p) {
      const { width: W, height: H } = this.scale;
      this.pauseBox = this.add.container(0, 0);
      this.pauseBox.add(this.add.rectangle(0, 0, W, H, 0x07060d, 0.6).setOrigin(0));
      this.pauseBox.add(this.add.text(W / 2, H / 2, "暫停\nESC 繼續", { fontFamily: FONT, fontSize: "34px", color: COLORS.amberLight, align: "center" }).setOrigin(0.5));
    } else {
      this.pauseBox?.destroy();
    }
  }

  showEnd({ victory, score, kills, timeMs, level, grade }) {
    this.bossGroup.setVisible(false);
    const { width: W, height: H } = this.scale;
    const c = this.add.container(0, 0).setDepth(20);
    c.add(this.add.rectangle(0, 0, W, H, victory ? 0xffe9a8 : 0x07060d, victory ? 0.35 : 0.75).setOrigin(0));
    c.add(this.add.text(W / 2, 120, victory ? "天亮了" : "燈火熄滅", { fontFamily: FONT, fontSize: "56px", color: victory ? COLORS.amber : "#ff3d7f", fontStyle: "bold" }).setOrigin(0.5).setStroke("#07060d", 8));
    c.add(this.add.text(W / 2, 180, victory ? "你守住了墓園，晨光驅散了亡靈。" : "黑夜吞沒了守燈人……", { fontFamily: FONT, fontSize: "18px", color: COLORS.text }).setOrigin(0.5).setStroke("#07060d", 4));
    const lines = [`存活時間　${fmt(timeMs)}`, `擊殺數　${kills}`, `等級　Lv ${level}`, `分數　${score}`];
    c.add(this.add.text(W / 2, 230, lines.join("\n"), { fontFamily: FONT, fontSize: "20px", color: COLORS.text, align: "center", lineSpacing: 8 }).setOrigin(0.5, 0).setStroke("#07060d", 4));
    c.add(this.add.text(W / 2, 390, `評價 ${grade}`, { fontFamily: FONT, fontSize: "40px", color: COLORS.amberLight, fontStyle: "bold" }).setOrigin(0.5).setStroke("#07060d", 6));
    const again = this.add.text(W / 2, 460, "按 R / Enter 或點擊 重新開始", { fontFamily: FONT, fontSize: "20px", color: COLORS.amberLight }).setOrigin(0.5).setStroke("#07060d", 4).setInteractive({ useHandCursor: true });
    c.add(again);
    this.tweens.add({ targets: again, alpha: 0.4, duration: 600, yoyo: true, repeat: -1 });
    const restart = () => this.game_.restart();
    this.time.delayedCall(600, () => {
      again.on("pointerdown", restart);
      this.keys123.R.once("down", restart);
      this.keys123.ENTER.once("down", restart);
    });
  }
}
