import Phaser from "phaser";
import { B, SPRITE_SCALE, BOSS_SCALE, xpToNext } from "../config.js";
import { audio } from "../audio.js";

const W = B.weapons;
const ENEMY_ANIM = { skeleton: "skeleton-walk", ghost: "ghost-float", bat: "bat-flap" };

export default class GameScene extends Phaser.Scene {
  constructor() {
    super("Game");
  }

  // ---------------------------------------------------------------- setup
  create() {
    const world = B.world;
    this.physics.world.setBounds(0, 0, world.width, world.height);
    this.cameras.main.setBounds(0, 0, world.width, world.height);

    this.add.tileSprite(0, 0, world.width, world.height, "ground").setOrigin(0).setTileScale(SPRITE_SCALE).setDepth(-10);

    // decorative + solid tombstones (player only collides)
    this.stones = this.physics.add.staticGroup();
    const rng = new Phaser.Math.RandomDataGenerator(["lamplighter"]);
    for (let i = 0; i < world.tombstones; i++) {
      const x = rng.between(80, world.width - 80);
      const y = rng.between(80, world.height - 80);
      if (Math.hypot(x - world.width / 2, y - world.height / 2) < 160) continue;
      const s = this.stones.create(x, y, "tombstone").setScale(SPRITE_SCALE).setDepth(y);
      // collide only with the stone's base (display size 40x44)
      s.body.setSize(26, 14, false).setOffset(7, 26);
    }

    // player
    this.player = this.physics.add.sprite(world.width / 2, world.height / 2, "player_idle").setScale(SPRITE_SCALE);
    this.player.setCollideWorldBounds(true).play("player-idle");
    this.player.body.setSize(10, 10).setOffset(4, 10);
    this.physics.add.collider(this.player, this.stones);
    this.cameras.main.startFollow(this.player, true, 0.15, 0.15);

    // warm glow under the darkness
    this.glow = this.add.image(0, 0, "glow").setBlendMode(Phaser.BlendModes.ADD).setDepth(5);

    // state
    this.stats = {
      maxHp: B.player.maxHp,
      hp: B.player.maxHp,
      speedMult: 1,
      drainMult: 1,
      radiusMult: 1,
      pickupMult: 1,
    };
    this.oil = B.light.startOil;
    this.level = 1;
    this.xp = 0;
    this.xpNext = xpToNext(1);
    this.kills = 0;
    this.score = 0;
    this.elapsed = 0; // ms of unpaused play
    this.weapons = { ember: 1 }; // weapon id -> level
    this.passives = {};
    this.invulnUntil = 0;
    this.paused = false;
    this.ended = false;
    this.boss = null;
    this.bossSpawned = false;
    this.lastSpawn = 0;
    this.lastGroundOil = 0;
    this.weaponTimers = { ember: 0, pulse: 0 };
    this.lightRadius = B.light.maxRadius;

    // groups
    this.enemies = this.physics.add.group();
    this.bolts = this.physics.add.group();
    this.enemyBullets = this.physics.add.group();
    this.gems = this.physics.add.group();
    this.oils = this.physics.add.group();
    this.candles = [];

    this.physics.add.overlap(this.bolts, this.enemies, (bolt, enemy) => this.onBoltHit(bolt, enemy));
    this.physics.add.overlap(this.player, this.enemies, (_p, enemy) => this.hurtPlayer(B.player.contactDamage[enemy.kind] ?? 10));
    this.physics.add.overlap(this.player, this.enemyBullets, (_p, b) => {
      b.destroy();
      this.hurtPlayer(B.boss.bulletDamage);
    });

    // darkness layer (screen space) with light holes cut every frame
    const { width: SW, height: SH } = this.scale;
    this.dark = this.add.renderTexture(0, 0, SW, SH).setOrigin(0).setScrollFactor(0).setDepth(5000);
    this.lightStamp = this.make.image({ key: "light", add: false });

    // input
    this.keys = this.input.keyboard.addKeys("W,A,S,D,UP,DOWN,LEFT,RIGHT,ESC,M");
    this.keys.ESC.on("down", () => this.togglePause());
    this.keys.M.on("down", () => this.bus.emit("mute", audio.toggleMute()));
    audio.unlock();
    audio.startMusic("calm");
    this.lowOilWarned = false;

    this.bus = new Phaser.Events.EventEmitter();
    this.scene.launch("UI");
    this.ui = this.scene.get("UI");
    this.events.once("shutdown", () => this.scene.stop("UI"));

    // a few oil bottles on the ground from the start
    for (let i = 0; i < 6; i++) this.spawnGroundOil();
    this.emitHud();
  }

  // ---------------------------------------------------------------- loop
  update(_t, dtRaw) {
    if (this.paused || this.ended) return;
    const dt = Math.min(dtRaw, 50);
    this.elapsed += dt;
    const now = this.elapsed;

    this.updatePlayer();
    this.updateLight(dt);
    this.updateSpawning(now);
    this.updateEnemies(now);
    this.updateWeapons(dt, now);
    this.updatePickups();
    this.updateBoss(now);
    this.drawDarkness();

    if (Math.floor(now / 250) !== Math.floor((now - dt) / 250)) this.emitHud();
  }

  updatePlayer() {
    const k = this.keys;
    let vx = (k.D.isDown || k.RIGHT.isDown ? 1 : 0) - (k.A.isDown || k.LEFT.isDown ? 1 : 0);
    let vy = (k.S.isDown || k.DOWN.isDown ? 1 : 0) - (k.W.isDown || k.UP.isDown ? 1 : 0);
    const len = Math.hypot(vx, vy) || 1;
    const sp = B.player.speed * this.stats.speedMult;
    this.player.setVelocity((vx / len) * sp, (vy / len) * sp);
    if (vx !== 0) this.player.setFlipX(vx < 0);
    const moving = vx !== 0 || vy !== 0;
    const anim = moving ? "player-walk" : "player-idle";
    if (this.player.anims.currentAnim?.key !== anim) this.player.play(anim);
    this.player.setDepth(this.player.y);
    const blink = this.elapsed < this.invulnUntil && Math.floor(this.elapsed / 80) % 2 === 0;
    this.player.setAlpha(blink ? 0.4 : 1);
  }

  updateLight(dt) {
    const L = B.light;
    this.oil = Math.max(0, this.oil - (L.drainPerSec * this.stats.drainMult * dt) / 1000);
    if (this.oil < 20 && !this.lowOilWarned) {
      this.lowOilWarned = true;
      audio.play("lowOil");
    }
    const target = (L.minRadius + (L.maxRadius - L.minRadius) * (this.oil / L.maxOil)) * this.stats.radiusMult;
    this.lightRadius += (target - this.lightRadius) * 0.1;
    this.glow.setPosition(this.player.x, this.player.y).setScale((this.lightRadius * 2.4) / 256);
  }

  drawDarkness() {
    const cam = this.cameras.main;
    this.dark.clear();
    this.dark.fill(0x07060d, 0.9);
    const flicker = 1 + Math.sin(this.elapsed / 90) * 0.015 + Math.sin(this.elapsed / 37) * 0.01;
    const cut = (wx, wy, r) => {
      this.lightStamp.setScale((r * 2) / 256);
      this.dark.erase(this.lightStamp, wx - cam.scrollX, wy - cam.scrollY);
    };
    cut(this.player.x, this.player.y - 6, this.lightRadius * 1.25 * flicker);
    this.candles.forEach((c) => cut(c.x, c.y, 34));
    this.bolts.getChildren().forEach((b) => cut(b.x, b.y, 26));
    if (this.boss?.active) cut(this.boss.x, this.boss.y, 70);
  }

  // ---------------------------------------------------------------- spawning
  currentWave() {
    const sec = this.elapsed / 1000;
    let w = B.waves[0];
    for (const wave of B.waves) if (sec >= wave.fromSec) w = wave;
    return w;
  }

  updateSpawning(now) {
    if (!this.bossSpawned && now >= B.boss.appearSec * 1000) this.spawnBoss();

    const wave = this.currentWave();
    const every = this.bossSpawned ? B.boss.trickleSpawnEveryMs : wave.spawnEveryMs;
    if (now - this.lastSpawn >= every && this.enemies.countActive() < B.maxEnemies) {
      this.lastSpawn = now;
      const n = this.bossSpawned ? 2 : wave.batch;
      for (let i = 0; i < n; i++) this.spawnEnemy(this.pickKind(wave.mix));
    }
    if (now - this.lastGroundOil >= B.light.groundOilEveryMs) {
      this.lastGroundOil = now;
      this.spawnGroundOil();
    }
  }

  pickKind(mix) {
    let r = Math.random();
    for (const [kind, p] of Object.entries(mix)) {
      if ((r -= p) <= 0) return kind;
    }
    return "skeleton";
  }

  spawnPointAround(minDist) {
    const a = Math.random() * Math.PI * 2;
    const d = minDist + Math.random() * 120;
    return {
      x: Phaser.Math.Clamp(this.player.x + Math.cos(a) * d, 20, B.world.width - 20),
      y: Phaser.Math.Clamp(this.player.y + Math.sin(a) * d, 20, B.world.height - 20),
    };
  }

  spawnEnemy(kind, at) {
    const def = B.enemies[kind];
    const p = at ?? this.spawnPointAround(560);
    const e = this.enemies.create(p.x, p.y, `${kind}_a`).setScale(SPRITE_SCALE);
    e.kind = kind;
    const minutes = this.elapsed / 60000;
    e.maxHp = e.hp = Math.round(def.hp * (1 + B.hpScalePerMinute * minutes));
    e.speed = def.speed * (0.9 + Math.random() * 0.2);
    e.phase = Math.random() * Math.PI * 2;
    e.lastCandleHit = 0;
    e.knockUntil = 0;
    e.body.setCircle(def.radius / SPRITE_SCALE + 1, e.width / 2 - def.radius / SPRITE_SCALE - 1, e.height / 2 - def.radius / SPRITE_SCALE - 1);
    e.play(ENEMY_ANIM[kind]);
    if (kind === "ghost") e.setAlpha(0.85);
    return e;
  }

  spawnGroundOil() {
    const p = this.spawnPointAround(220 + Math.random() * 300);
    this.dropOil(p.x, p.y);
  }

  dropOil(x, y) {
    const o = this.oils.create(x, y, "oil").setScale(SPRITE_SCALE).setDepth(5001);
    this.tweens.add({ targets: o, y: y - 4, duration: 600, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
  }

  // ---------------------------------------------------------------- enemies
  updateEnemies(now) {
    const px = this.player.x;
    const py = this.player.y;
    const r2 = this.lightRadius * this.lightRadius;
    this.enemies.getChildren().forEach((e) => {
      if (e === this.boss) return;
      e.setDepth(e.y);
      if (now < e.knockUntil) return;
      const dx = px - e.x;
      const dy = py - e.y;
      const d = Math.hypot(dx, dy) || 1;
      let sp = e.speed;
      if (dx * dx + dy * dy < r2) sp *= B.light.slowFactor;
      let vx = (dx / d) * sp;
      let vy = (dy / d) * sp;
      if (e.kind === "bat") {
        const def = B.enemies.bat;
        const w = Math.sin(now / 1000 * def.weaveHz * Math.PI * 2 + e.phase) * def.weaveAmp;
        vx += (-dy / d) * w;
        vy += (dx / d) * w;
      }
      e.setVelocity(vx, vy);
      e.setFlipX(dx < 0);
      // despawn stragglers that fall very far behind
      if (d > 1100) {
        const p = this.spawnPointAround(560);
        e.setPosition(p.x, p.y);
      }
    });
  }

  damageEnemy(e, dmg, fromX, fromY, knock = 120) {
    if (!e.active) return;
    e.hp -= dmg;
    e.setTintFill(0xffffff);
    this.time.delayedCall(60, () => e.active && e.clearTint());
    if (e === this.boss) {
      this.cameras.main.shake(60, 0.002);
      this.bus.emit("boss-hp", e.hp / e.maxHp);
      if (!e.phase2 && e.hp / e.maxHp <= B.boss.phase2At) this.enterBossPhase2();
    } else if (knock > 0) {
      const a = Phaser.Math.Angle.Between(fromX, fromY, e.x, e.y);
      e.setVelocity(Math.cos(a) * knock, Math.sin(a) * knock);
      e.knockUntil = this.elapsed + 90;
    }
    if (e.hp <= 0) this.killEnemy(e);
  }

  killEnemy(e) {
    if (e === this.boss) return this.killBoss();
    this.kills++;
    this.score += B.enemies[e.kind].score;
    this.playFx("poof", e.x, e.y, 0.6, 1.6);
    audio.play("death");
    const g = this.gems.create(e.x, e.y, "gem").setScale(SPRITE_SCALE).setDepth(5001);
    g.value = B.enemies[e.kind].xp;
    if (Math.random() < B.light.oilDropChance) this.dropOil(e.x + 10, e.y);
    e.destroy();
  }

  // ---------------------------------------------------------------- weapons
  updateWeapons(dt, now) {
    // 燈火彈 ember bolts
    const eLv = this.weapons.ember;
    if (eLv && now - this.weaponTimers.ember >= W.ember.cooldownMs[eLv - 1]) {
      const targets = this.nearestEnemies(W.ember.count[eLv - 1], 520);
      if (targets.length) {
        this.weaponTimers.ember = now;
        targets.forEach((t) => this.fireBolt(t, eLv));
        audio.play("shoot");
      }
    }

    // 守護燭火 orbiting candles
    const cLv = this.weapons.candles;
    if (cLv) {
      const n = W.candles.count[cLv - 1];
      while (this.candles.length < n) this.candles.push(this.add.image(0, 0, "proj_candle").setScale(SPRITE_SCALE).setDepth(5002));
      const r = W.candles.orbitRadius[cLv - 1];
      const base = (now / 1000) * W.candles.spinRadPerSec;
      this.candles.forEach((c, i) => {
        const a = base + (i / n) * Math.PI * 2;
        c.setPosition(this.player.x + Math.cos(a) * r, this.player.y + Math.sin(a) * r);
      });
      const hitR = 22;
      this.enemies.getChildren().forEach((e) => {
        if (now - e.lastCandleHit < W.candles.hitCooldownMs) return;
        const er = e === this.boss ? 40 : 12;
        for (const c of this.candles) {
          if (Phaser.Math.Distance.Between(c.x, c.y, e.x, e.y) < hitR + er) {
            e.lastCandleHit = now;
            audio.play("candle");
            this.damageEnemy(e, W.candles.damage[cLv - 1], this.player.x, this.player.y, 160);
            break;
          }
        }
      });
    }

    // 聖光脈衝 holy pulse
    const pLv = this.weapons.pulse;
    if (pLv && now - this.weaponTimers.pulse >= W.pulse.cooldownMs[pLv - 1]) {
      this.weaponTimers.pulse = now;
      const R = W.pulse.radius[pLv - 1];
      audio.play("pulse");
      this.playFx("mana-burst", this.player.x, this.player.y + 30, (R * 2) / 208, 1.4);
      const ring = this.add.circle(this.player.x, this.player.y, 10, 0xffe9a8, 0).setStrokeStyle(3, 0xffd84a, 0.9).setDepth(5003);
      this.tweens.add({ targets: ring, radius: R, alpha: 0, duration: 380, ease: "Cubic.easeOut", onComplete: () => ring.destroy() });
      this.enemies.getChildren().slice().forEach((e) => {
        if (Phaser.Math.Distance.Between(this.player.x, this.player.y, e.x, e.y) <= R + (e === this.boss ? 40 : 0)) {
          this.damageEnemy(e, W.pulse.damage[pLv - 1], this.player.x, this.player.y, 220);
        }
      });
    }

    // clean up old bolts
    this.bolts.getChildren().slice().forEach((b) => {
      if (now > b.dieAt) b.destroy();
    });
  }

  nearestEnemies(n, maxDist) {
    const px = this.player.x;
    const py = this.player.y;
    return this.enemies
      .getChildren()
      .map((e) => ({ e, d: Phaser.Math.Distance.Squared(px, py, e.x, e.y) }))
      .filter((o) => o.d < maxDist * maxDist)
      .sort((a, b) => a.d - b.d)
      .slice(0, n)
      .map((o) => o.e);
  }

  fireBolt(target, lv) {
    const b = this.bolts.create(this.player.x, this.player.y - 8, "proj_ember").setScale(SPRITE_SCALE).setDepth(5002);
    b.body.setCircle(4, 2, 4);
    b.damage = W.ember.damage[lv - 1];
    b.pierce = W.ember.pierce[lv - 1];
    b.hitSet = new Set();
    b.dieAt = this.elapsed + W.ember.lifeMs;
    this.physics.moveToObject(b, target, W.ember.speed);
  }

  onBoltHit(bolt, enemy) {
    if (!bolt.active || bolt.hitSet.has(enemy)) return;
    bolt.hitSet.add(enemy);
    this.playFx("hit-spark", enemy.x, enemy.y, 0.5, 1.5, Math.atan2(bolt.body.velocity.y, bolt.body.velocity.x));
    audio.play("hit");
    this.damageEnemy(enemy, bolt.damage, bolt.x, bolt.y);
    if (bolt.pierce-- <= 0) bolt.destroy();
  }

  // ---------------------------------------------------------------- pickups
  updatePickups() {
    const px = this.player.x;
    const py = this.player.y;
    const pr = B.player.pickupRadius * this.stats.pickupMult;
    this.gems.getChildren().slice().forEach((g) => {
      const d = Phaser.Math.Distance.Between(px, py, g.x, g.y);
      if (d < pr) this.physics.moveToObject(g, this.player, 380);
      if (d < 16) {
        audio.play("gem");
        this.addXp(g.value);
        g.destroy();
      }
    });
    this.oils.getChildren().slice().forEach((o) => {
      if (Phaser.Math.Distance.Between(px, py, o.x, o.y) < 26) {
        this.oil = Math.min(B.light.maxOil, this.oil + B.light.oilPickupAmount);
        audio.play("oil");
        this.lowOilWarned = false;
        this.playFx("collect-burst", o.x, o.y, 0.6, 1.4);
        o.destroy();
        this.emitHud();
      }
    });
  }

  addXp(v) {
    this.xp += v;
    if (this.xp >= this.xpNext) {
      this.xp -= this.xpNext;
      this.level++;
      this.xpNext = xpToNext(this.level);
      this.playFx("collect-burst", this.player.x, this.player.y, 1.2, 1);
      audio.play("levelUp");
      this.openLevelUp();
    }
  }

  // ---------------------------------------------------------------- level up
  upgradeOptions() {
    const opts = [];
    for (const [id, def] of Object.entries(W)) {
      const lv = this.weapons[id] ?? 0;
      if (lv < def.maxLevel) opts.push({ type: "weapon", id, name: def.name, lv: lv + 1, desc: this.weaponDesc(id, lv + 1) });
    }
    for (const [id, def] of Object.entries(B.passives)) {
      const lv = this.passives[id] ?? 0;
      if (lv < def.maxLevel) opts.push({ type: "passive", id, name: def.name, lv: lv + 1, desc: def.desc });
    }
    Phaser.Utils.Array.Shuffle(opts);
    return opts.slice(0, 3);
  }

  weaponDesc(id, lv) {
    const d = W[id];
    const i = lv - 1;
    if (id === "ember") return lv === 1 ? "自動射向最近的敵人" : `傷害 ${d.damage[i]}、${d.count[i]} 發、穿透 ${d.pierce[i]}`;
    if (id === "candles") return lv === 1 ? "蠟燭環繞身邊灼燒敵人" : `${d.count[i]} 根蠟燭、傷害 ${d.damage[i]}`;
    return lv === 1 ? "定時釋放聖光，擊退周圍敵人" : `傷害 ${d.damage[i]}、範圍 ${d.radius[i]}`;
  }

  openLevelUp() {
    const opts = this.upgradeOptions();
    if (!opts.length) {
      this.stats.hp = this.stats.maxHp;
      return;
    }
    this.setPaused(true);
    this.bus.emit("levelup", { level: this.level, options: opts });
  }

  applyUpgrade(opt) {
    audio.play("select");
    if (opt.type === "weapon") {
      this.weapons[opt.id] = opt.lv;
    } else {
      this.passives[opt.id] = opt.lv;
      const def = B.passives[opt.id];
      if (opt.id === "swift") this.stats.speedMult += def.speedMult;
      if (opt.id === "heart") {
        this.stats.maxHp += def.maxHp;
        this.stats.hp = Math.min(this.stats.maxHp, this.stats.hp + def.maxHp);
      }
      if (opt.id === "wick") this.stats.drainMult = Math.max(0.2, this.stats.drainMult + def.drainMult);
      if (opt.id === "lens") this.stats.radiusMult += def.radiusMult;
      if (opt.id === "magnet") this.stats.pickupMult += def.pickupMult;
    }
    this.setPaused(false);
    this.emitHud();
  }

  // ---------------------------------------------------------------- boss
  spawnBoss() {
    this.bossSpawned = true;
    const p = this.spawnPointAround(380);
    const b = this.enemies.create(p.x, p.y, "boss_a").setScale(BOSS_SCALE).setDepth(p.y);
    b.kind = "boss";
    b.maxHp = b.hp = B.boss.hp;
    b.lastCandleHit = 0;
    b.knockUntil = 0;
    b.body.setCircle(13, b.width / 2 - 13, b.height / 2 - 11);
    b.play("boss-float");
    b.nextRing = this.elapsed + 1500;
    b.nextSummon = this.elapsed + 4000;
    b.nextDash = this.elapsed + B.boss.dashEveryMs;
    b.dashUntil = 0;
    this.boss = b;
    this.cameras.main.shake(400, 0.006);
    this.bus.emit("boss-appear");
    audio.play("bossAppear");
    audio.setMusicMode("boss");
  }

  enterBossPhase2() {
    this.boss.phase2 = true;
    this.boss.setTint(0xff9ac0);
    this.time.delayedCall(200, () => this.boss?.active && this.boss.clearTint());
    this.cameras.main.shake(300, 0.008);
    this.bus.emit("banner", "巨靈暴怒了！");
    audio.play("bossRage");
  }

  updateBoss(now) {
    const b = this.boss;
    if (!b?.active) return;
    const BB = B.boss;
    b.setDepth(b.y);
    const a = Phaser.Math.Angle.Between(b.x, b.y, this.player.x, this.player.y);
    b.setFlipX(Math.cos(a) < 0);
    if (now < b.dashUntil) {
      // keep dash velocity
    } else if (b.phase2 && now >= b.nextDash) {
      b.nextDash = now + BB.dashEveryMs;
      b.dashUntil = now + BB.dashMs;
      b.setTintFill(0xff3d7f);
      audio.play("bossDash");
      this.time.delayedCall(250, () => {
        if (!b.active) return;
        b.clearTint();
        const a2 = Phaser.Math.Angle.Between(b.x, b.y, this.player.x, this.player.y);
        b.setVelocity(Math.cos(a2) * BB.dashSpeed, Math.sin(a2) * BB.dashSpeed);
      });
      b.setVelocity(0, 0);
    } else {
      const sp = b.phase2 ? BB.phase2Speed : BB.speed;
      b.setVelocity(Math.cos(a) * sp, Math.sin(a) * sp);
    }

    if (now >= b.nextRing) {
      b.nextRing = now + BB.ringEveryMs * (b.phase2 ? 0.8 : 1);
      const n = b.phase2 ? BB.phase2RingBullets : BB.ringBullets;
      audio.play("bossShot");
      const off = Math.random() * Math.PI;
      for (let i = 0; i < n; i++) {
        const ang = off + (i / n) * Math.PI * 2;
        const s = this.enemyBullets.create(b.x, b.y, "proj_soul").setScale(SPRITE_SCALE).setDepth(5004);
        s.body.setCircle(3, 3, 4);
        s.setVelocity(Math.cos(ang) * BB.bulletSpeed, Math.sin(ang) * BB.bulletSpeed);
        s.dieAt = now + 6000;
      }
    }
    if (now >= b.nextSummon) {
      b.nextSummon = now + BB.summonEveryMs;
      for (let i = 0; i < BB.summonCount; i++) {
        const ang = (i / BB.summonCount) * Math.PI * 2;
        this.spawnEnemy("skeleton", { x: b.x + Math.cos(ang) * 70, y: b.y + Math.sin(ang) * 70 });
      }
      this.playFx("poof", b.x, b.y + 40, 1.2, 1);
      audio.play("bossSummon");
    }
    this.enemyBullets.getChildren().slice().forEach((s) => now > s.dieAt && s.destroy());
  }

  killBoss() {
    const b = this.boss;
    this.score += B.boss.score;
    this.kills++;
    audio.play("bossDeath");
    this.playFx("plasma-explosion", b.x, b.y + 30, 1.6, 0.8);
    this.cameras.main.shake(700, 0.012);
    this.cameras.main.flash(500, 255, 233, 168);
    b.destroy();
    this.enemyBullets.clear(true, true);
    this.time.delayedCall(900, () => this.endGame(true));
  }

  // ---------------------------------------------------------------- player damage / end
  hurtPlayer(dmg) {
    if (this.ended || this.elapsed < this.invulnUntil) return;
    this.invulnUntil = this.elapsed + B.player.invulnMs;
    this.stats.hp -= dmg;
    this.cameras.main.shake(120, 0.006);
    this.player.setTintFill(0xff3d7f);
    this.time.delayedCall(90, () => this.player.clearTint());
    this.bus.emit("hurt");
    audio.play("hurt");
    this.emitHud();
    if (this.stats.hp <= 0) {
      this.stats.hp = 0;
      this.endGame(false);
    }
  }

  endGame(victory) {
    if (this.ended) return;
    this.ended = true;
    this.physics.pause();
    this.player.anims.stop();
    if (victory) this.tweens.add({ targets: this.dark, alpha: 0, duration: 1500 }); // dawn breaks
    audio.stopMusic();
    audio.play(victory ? "victory" : "defeat");
    const timeScore = Math.floor(this.elapsed / 1000) * 2;
    const total = this.score + timeScore;
    const g = B.grades;
    const grade = total >= g.S ? "S" : total >= g.A ? "A" : total >= g.B ? "B" : "C";
    this.emitHud();
    this.bus.emit("end", { victory, score: total, kills: this.kills, timeMs: this.elapsed, level: this.level, grade });
  }

  restart() {
    audio.stopMusic();
    this.scene.stop("UI");
    this.scene.restart();
  }

  // ---------------------------------------------------------------- helpers
  setPaused(p) {
    this.paused = p;
    if (p) {
      this.physics.pause();
      this.anims.pauseAll();
    } else {
      this.physics.resume();
      this.anims.resumeAll();
    }
  }

  togglePause() {
    if (this.ended || this.ui.choosing) return;
    this.setPaused(!this.paused);
    this.bus.emit("pause", this.paused);
  }

  playFx(id, x, y, scale = 1, speed = 1, rotation = 0) {
    if (!this.fxCount) this.fxCount = 0;
    if (this.fxCount > 40 && id !== "plasma-explosion") return; // keep particle load bounded
    const meta = this.cache.json.get(`fxmeta_${id}`).meta.pixelfx;
    const s = this.add
      .sprite(x, y, `fx_${id}`)
      .setOrigin(meta.pivot[0] / meta.frameSize[0], meta.pivot[1] / meta.frameSize[1])
      .setScale(scale)
      .setRotation(rotation)
      .setDepth(5005);
    s.anims.timeScale = speed;
    this.fxCount++;
    s.play(`fx-${id}`);
    s.once("animationcomplete", () => {
      this.fxCount--;
      s.destroy();
    });
  }

  emitHud() {
    if (!this.bus) return;
    this.bus.emit("hud", {
      hp: this.stats.hp,
      maxHp: this.stats.maxHp,
      oil: this.oil,
      maxOil: B.light.maxOil,
      xp: this.xp,
      xpNext: this.xpNext,
      level: this.level,
      kills: this.kills,
      timeMs: this.elapsed,
      bossAt: B.boss.appearSec * 1000,
      bossSpawned: this.bossSpawned,
      weapons: { ...this.weapons },
      passives: { ...this.passives },
    });
  }
}
