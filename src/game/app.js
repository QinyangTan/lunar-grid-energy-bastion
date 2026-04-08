import {
  BULLET,
  ENEMY_BULLET,
  ENEMY_TYPES,
  GAME_HEIGHT,
  GAME_WIDTH,
  PLAYER,
  POWERUPS,
  REACTOR,
  STAR_LAYERS,
  STORAGE_KEY,
} from "./config.js";
import { InputController } from "./input.js";
import { circleBurst, clamp, lerp, overlaps, randomRange } from "./utils.js";
import { WAVES } from "./waves.js";

function circleHitsRect(circle, rect) {
  const closestX = clamp(circle.x, rect.x - rect.width / 2, rect.x + rect.width / 2);
  const closestY = clamp(circle.y, rect.y - rect.height / 2, rect.y + rect.height / 2);
  const dx = circle.x - closestX;
  const dy = circle.y - closestY;
  return dx * dx + dy * dy <= circle.radius * circle.radius;
}

function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export class GameApp {
  constructor({ canvas, overlay, hud, startButton, pauseButton }) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.overlay = overlay;
    this.hud = hud;
    this.startButton = startButton;
    this.pauseButton = pauseButton;
    this.input = new InputController(canvas);

    this.mode = "title";
    this.lastFrame = 0;
    this.pauseLatch = false;
    this.confirmLatch = false;
    this.bestScore = this.readBestScore();
    this.stars = this.createStars();
    this.demoMode = this.isDemoRequested();

    this.onStartClick = this.onStartClick.bind(this);
    this.onPauseClick = this.onPauseClick.bind(this);
    this.loop = this.loop.bind(this);

    this.resetGame();
    if (this.demoMode) {
      this.applyDemoSnapshot();
    }
  }

  mount() {
    this.input.mount();
    this.startButton.addEventListener("click", this.onStartClick);
    this.pauseButton.addEventListener("click", this.onPauseClick);
    this.updateHud();
    this.renderOverlay();
    requestAnimationFrame(this.loop);
  }

  onStartClick() {
    if (this.mode !== "playing") {
      this.startRun();
    }
  }

  onPauseClick() {
    if (this.mode === "playing") {
      this.mode = "paused";
    } else if (this.mode === "paused") {
      this.mode = "playing";
    }
    this.renderOverlay();
  }

  startRun() {
    this.resetGame();
    this.mode = "playing";
    this.renderOverlay();
  }

  resetGame() {
    this.player = {
      x: GAME_WIDTH / 2,
      y: GAME_HEIGHT - 118,
      width: PLAYER.width,
      height: PLAYER.height,
      speed: PLAYER.speed,
      hull: PLAYER.maxHull,
      fireCooldown: 0,
      invulnerability: 1.15,
      overclock: 0,
    };
    this.reactor = {
      x: REACTOR.x,
      y: REACTOR.y,
      radius: REACTOR.radius,
      integrity: REACTOR.maxIntegrity,
      pulse: 0,
    };
    this.score = 0;
    this.waveIndex = 0;
    this.waveNumber = 1;
    this.waveState = this.createWaveState(this.waveIndex);
    this.waveDelay = 1.1;
    this.waveName = this.waveState.definition.label;
    this.bullets = [];
    this.enemyBullets = [];
    this.enemies = [];
    this.powerups = [];
    this.particles = [];
    this.updateHud();
  }

  applyDemoSnapshot() {
    this.mode = "demo";
    this.score = 22870;
    this.bestScore = Math.max(this.bestScore, 22870);
    this.waveIndex = 15;
    this.waveNumber = 16;
    this.waveState = this.createWaveState(this.waveIndex);
    this.waveName = "Umbra Pressure";
    this.waveDelay = 99;
    this.player.x = this.reactor.x + 2;
    this.player.y = this.reactor.y + 2;
    this.player.hull = PLAYER.maxHull;
    this.player.invulnerability = 0;
    this.reactor.integrity = 60;
    this.reactor.pulse = 0.45;
    this.bullets = [
      { x: this.reactor.x + 36, y: this.reactor.y - 176, vx: 0, vy: 0, radius: BULLET.radius, damage: 1, ttl: 99 },
    ];
    this.enemyBullets = [
      {
        x: this.reactor.x - 78,
        y: this.reactor.y + 138,
        vx: 0,
        vy: 0,
        radius: ENEMY_BULLET.radius,
        damage: 8,
        ttl: 99,
        color: "#2f3f46",
      },
      {
        x: this.reactor.x - 48,
        y: this.reactor.y + 170,
        vx: 0,
        vy: 0,
        radius: ENEMY_BULLET.radius,
        damage: 8,
        ttl: 99,
        color: "#1c2a30",
      },
    ];
    this.enemies = [];
    this.powerups = [
      {
        kind: "reactor",
        x: this.reactor.x + 88,
        y: this.reactor.y - 192,
        width: 18,
        height: 18,
        vy: 0,
        drift: 0,
        phase: 0,
        ttl: 99,
      },
      {
        kind: "hull",
        x: this.reactor.x + 148,
        y: this.reactor.y - 16,
        width: 18,
        height: 18,
        vy: 0,
        drift: 0,
        phase: 0,
        ttl: 99,
      },
      {
        kind: "overclock",
        x: this.reactor.x + 214,
        y: this.reactor.y + 8,
        width: 18,
        height: 18,
        vy: 0,
        drift: 0,
        phase: 0,
        ttl: 99,
      },
      {
        kind: "hull",
        x: this.reactor.x - 110,
        y: this.reactor.y + 148,
        width: 18,
        height: 18,
        vy: 0,
        drift: 0,
        phase: 0,
        ttl: 99,
      },
      {
        kind: "overclock",
        x: this.reactor.x + 110,
        y: this.reactor.y + 104,
        width: 18,
        height: 18,
        vy: 0,
        drift: 0,
        phase: 0,
        ttl: 99,
      },
    ];
    this.particles = [];
    this.updateHud();
  }

  createStars() {
    return STAR_LAYERS.map((layer) => ({
      ...layer,
      stars: Array.from({ length: layer.count }, () => ({
        x: randomRange(0, GAME_WIDTH),
        y: randomRange(0, GAME_HEIGHT),
        size: randomRange(layer.size[0], layer.size[1]),
      })),
    }));
  }

  createWaveState(index) {
    const definition = WAVES[index % WAVES.length];
    return {
      definition,
      spawned: 0,
      cooldown: definition.interval,
    };
  }

  isDemoRequested() {
    try {
      const params = new URLSearchParams(window.location.search);
      return params.get("demo") === "1";
    } catch {
      return false;
    }
  }

  readBestScore() {
    try {
      return Number(window.localStorage.getItem(STORAGE_KEY) || 0);
    } catch {
      return 0;
    }
  }

  writeBestScore() {
    try {
      window.localStorage.setItem(STORAGE_KEY, String(this.bestScore));
    } catch {
      // Ignore storage issues.
    }
  }

  loop(timestamp) {
    const dt = Math.min((timestamp - this.lastFrame) / 1000 || 0, 1 / 20);
    this.lastFrame = timestamp;

    if (this.mode === "demo") {
      this.render();
      requestAnimationFrame(this.loop);
      return;
    }

    this.handleOneShotKeys();
    if (this.mode === "playing") {
      this.update(dt);
    } else {
      this.updateAmbient(dt);
    }

    this.render();
    requestAnimationFrame(this.loop);
  }

  handleOneShotKeys() {
    const wantsPause = this.input.isPausePressed();
    if (wantsPause && !this.pauseLatch) {
      if (this.mode === "playing") {
        this.mode = "paused";
      } else if (this.mode === "paused") {
        this.mode = "playing";
      }
      this.renderOverlay();
    }
    this.pauseLatch = wantsPause;

    const wantsConfirm = this.input.isConfirmPressed();
    if (wantsConfirm && !this.confirmLatch && (this.mode === "title" || this.mode === "gameover")) {
      this.startRun();
    }
    this.confirmLatch = wantsConfirm;
  }

  updateAmbient(dt) {
    this.advanceStars(dt);
    this.updateParticles(dt);
  }

  update(dt) {
    this.advanceStars(dt);
    this.updatePlayer(dt);
    this.updateWave(dt);
    this.updateBullets(dt);
    this.updateEnemies(dt);
    this.updateEnemyBullets(dt);
    this.updatePowerups(dt);
    this.updateParticles(dt);
    this.reactor.pulse = Math.max(0, this.reactor.pulse - dt * 2.4);

    if (this.score > this.bestScore) {
      this.bestScore = this.score;
      this.writeBestScore();
    }

    this.updateHud();
  }

  advanceStars(dt) {
    for (const layer of this.stars) {
      for (const star of layer.stars) {
        star.y += layer.speed * dt;
        if (star.y > GAME_HEIGHT + 6) {
          star.y = -6;
          star.x = randomRange(0, GAME_WIDTH);
        }
      }
    }
  }

  updatePlayer(dt) {
    const axis = this.input.getAxis();
    if (this.input.pointerActive) {
      this.player.x = lerp(this.player.x, this.input.pointerX, 0.16);
      this.player.y = lerp(this.player.y, this.input.pointerY, 0.16);
    } else {
      this.player.x += axis.x * this.player.speed * dt;
      this.player.y += axis.y * this.player.speed * dt;
    }

    this.player.x = clamp(this.player.x, 30, GAME_WIDTH - 30);
    this.player.y = clamp(this.player.y, 86, GAME_HEIGHT - 40);

    this.player.invulnerability = Math.max(0, this.player.invulnerability - dt);
    this.player.overclock = Math.max(0, this.player.overclock - dt);
    this.player.fireCooldown = Math.max(0, this.player.fireCooldown - dt);

    if (this.input.isFiring() && this.player.fireCooldown <= 0) {
      this.spawnPlayerBullet();
    }
  }

  findNearestThreat() {
    let best = null;
    let bestScore = Number.POSITIVE_INFINITY;
    for (const enemy of this.enemies) {
      if (enemy.dead) {
        continue;
      }
      const playerDistance = distance(enemy, this.player);
      const coreDistance = distance(enemy, this.reactor);
      const threatScore = playerDistance + coreDistance * 0.4;
      if (threatScore < bestScore) {
        best = enemy;
        bestScore = threatScore;
      }
    }
    return best;
  }

  spawnPlayerBullet() {
    const fireRate = this.player.overclock > 0 ? PLAYER.overclockRate : PLAYER.fireRate;
    this.player.fireCooldown = fireRate;

    const target = this.findNearestThreat();
    const angle = target ? Math.atan2(target.y - this.player.y, target.x - this.player.x) : -Math.PI / 2;
    const spreads = this.player.overclock > 0 ? [-0.18, 0, 0.18] : [0];

    for (const spread of spreads) {
      const heading = angle + spread;
      this.bullets.push({
        x: this.player.x,
        y: this.player.y - 8,
        vx: Math.cos(heading) * BULLET.speed,
        vy: Math.sin(heading) * BULLET.speed,
        radius: BULLET.radius,
        damage: BULLET.damage,
        ttl: BULLET.ttl,
      });
    }

    this.particles.push({
      x: this.player.x,
      y: this.player.y + 10,
      vx: randomRange(-12, 12),
      vy: randomRange(28, 54),
      radius: randomRange(2, 3.8),
      life: 0.16,
      ttl: 0,
      color: "#f8dfa0",
    });
  }

  updateWave(dt) {
    if (this.waveDelay > 0) {
      this.waveDelay -= dt;
      return;
    }

    const state = this.waveState;
    state.cooldown -= dt;

    while (state.spawned < state.definition.sequence.length && state.cooldown <= 0) {
      this.spawnEnemy(state.definition.sequence[state.spawned]);
      state.spawned += 1;
      state.cooldown += state.definition.interval;
    }

    if (
      state.spawned >= state.definition.sequence.length &&
      this.enemies.length === 0 &&
      this.enemyBullets.length === 0
    ) {
      this.advanceWave();
    }
  }

  advanceWave() {
    this.waveIndex += 1;
    this.waveNumber += 1;
    this.score += 250;
    this.reactor.integrity = Math.min(REACTOR.maxIntegrity, this.reactor.integrity + 6);
    this.waveState = this.createWaveState(this.waveIndex);
    this.waveName = this.waveState.definition.label;
    this.waveDelay = 1.5;
    this.reactor.pulse = 1;
    this.particles.push(...circleBurst(this.reactor.x, this.reactor.y, 12, "#95e7e6"));
    this.updateHud();
  }

  pickSpawnPoint() {
    const edge = Math.floor(randomRange(0, 4));
    if (edge === 0) {
      return { x: randomRange(-18, GAME_WIDTH + 18), y: -24 };
    }
    if (edge === 1) {
      return { x: GAME_WIDTH + 24, y: randomRange(-18, GAME_HEIGHT + 18) };
    }
    if (edge === 2) {
      return { x: randomRange(-18, GAME_WIDTH + 18), y: GAME_HEIGHT + 24 };
    }
    return { x: -24, y: randomRange(-18, GAME_HEIGHT + 18) };
  }

  spawnEnemy(kind) {
    const base = ENEMY_TYPES[kind];
    const spawn = this.pickSpawnPoint();
    const tier = Math.floor(this.waveIndex / WAVES.length);
    const healthBonus = kind === "skimmer" ? Math.floor(tier * 0.5) : tier;
    this.enemies.push({
      kind,
      x: spawn.x,
      y: spawn.y,
      width: base.width,
      height: base.height,
      speed: base.speed * (1 + tier * 0.08),
      health: base.health + healthBonus,
      maxHealth: base.health + healthBonus,
      score: base.score + tier * 40,
      coreDamage: base.coreDamage + tier * 2,
      fireChance: base.fireChance,
      preferredRadius: base.preferredRadius || 0,
      color: base.color,
      accent: base.accent,
      orbitDir: Math.random() > 0.5 ? 1 : -1,
      phase: randomRange(0, Math.PI * 2),
      fireCooldown: randomRange(0.9, 1.9),
    });
  }

  updateBullets(dt) {
    for (const bullet of this.bullets) {
      bullet.x += bullet.vx * dt;
      bullet.y += bullet.vy * dt;
      bullet.ttl -= dt;

      if (
        bullet.ttl <= 0 ||
        bullet.x < -40 ||
        bullet.x > GAME_WIDTH + 40 ||
        bullet.y < -40 ||
        bullet.y > GAME_HEIGHT + 40
      ) {
        bullet.dead = true;
        continue;
      }

      for (const enemy of this.enemies) {
        if (enemy.dead) {
          continue;
        }
        if (!circleHitsRect(bullet, enemy)) {
          continue;
        }
        bullet.dead = true;
        enemy.health -= bullet.damage;
        this.particles.push(...circleBurst(bullet.x, bullet.y, 5, enemy.accent));
        if (enemy.health <= 0) {
          this.destroyEnemy(enemy, { dropAllowed: true, reward: true });
        }
        break;
      }
    }

    this.bullets = this.bullets.filter((bullet) => !bullet.dead);
    this.enemies = this.enemies.filter((enemy) => !enemy.dead);
  }

  updateEnemies(dt) {
    for (const enemy of this.enemies) {
      if (enemy.dead) {
        continue;
      }

      enemy.phase += dt * 1.6;
      const dx = this.reactor.x - enemy.x;
      const dy = this.reactor.y - enemy.y;
      const dist = Math.max(1, Math.hypot(dx, dy));
      const nx = dx / dist;
      const ny = dy / dist;
      const perpX = -ny * enemy.orbitDir;
      const perpY = nx * enemy.orbitDir;
      const sway = Math.sin(enemy.phase) * 18;

      if (enemy.kind === "siege" && dist < enemy.preferredRadius + 12) {
        enemy.x += perpX * 44 * dt - nx * 18 * dt;
        enemy.y += perpY * 44 * dt - ny * 18 * dt;
      } else {
        enemy.x += (nx * enemy.speed + perpX * sway * 0.18) * dt;
        enemy.y += (ny * enemy.speed + perpY * sway * 0.18) * dt;
      }

      enemy.fireCooldown -= dt;
      if (
        enemy.fireChance > 0 &&
        enemy.fireCooldown <= 0 &&
        dist < (enemy.preferredRadius || 180) + 80 &&
        Math.random() < enemy.fireChance + 0.1
      ) {
        this.spawnEnemyBullet(enemy);
        enemy.fireCooldown = randomRange(1.15, 2.15);
      }

      if (dist < this.reactor.radius + enemy.width * 0.34) {
        this.damageReactor(enemy.coreDamage, enemy.x, enemy.y);
        this.destroyEnemy(enemy, { dropAllowed: false, reward: false });
        continue;
      }

      if (overlaps(enemy, this.player)) {
        this.hitPlayer(1, enemy.x, enemy.y);
        this.destroyEnemy(enemy, { dropAllowed: false, reward: false });
      }
    }

    this.enemies = this.enemies.filter((enemy) => !enemy.dead);
  }

  destroyEnemy(enemy, { dropAllowed, reward }) {
    if (enemy.dead) {
      return;
    }

    enemy.dead = true;
    if (reward) {
      this.score += enemy.score;
    }
    if (dropAllowed && Math.random() < 0.22) {
      this.spawnPowerup(enemy.x, enemy.y);
    }
    this.particles.push(...circleBurst(enemy.x, enemy.y, 10, enemy.color));
  }

  spawnEnemyBullet(enemy) {
    const heading = Math.atan2(this.reactor.y - enemy.y, this.reactor.x - enemy.x);
    const speed = ENEMY_BULLET.speed + (enemy.kind === "siege" ? 28 : 0);
    this.enemyBullets.push({
      x: enemy.x,
      y: enemy.y,
      vx: Math.cos(heading) * speed,
      vy: Math.sin(heading) * speed,
      radius: ENEMY_BULLET.radius,
      damage: enemy.kind === "siege" ? 12 : 8,
      ttl: 3.5,
      color: enemy.kind === "siege" ? "#95e7e6" : "#e1b2ff",
    });
  }

  updateEnemyBullets(dt) {
    for (const bullet of this.enemyBullets) {
      bullet.x += bullet.vx * dt;
      bullet.y += bullet.vy * dt;
      bullet.ttl -= dt;

      if (
        bullet.ttl <= 0 ||
        bullet.x < -40 ||
        bullet.x > GAME_WIDTH + 40 ||
        bullet.y < -40 ||
        bullet.y > GAME_HEIGHT + 40
      ) {
        bullet.dead = true;
        continue;
      }

      if (distance(bullet, this.reactor) < this.reactor.radius + bullet.radius) {
        this.damageReactor(bullet.damage, bullet.x, bullet.y);
        bullet.dead = true;
        continue;
      }

      if (circleHitsRect(bullet, this.player)) {
        this.hitPlayer(1, bullet.x, bullet.y);
        bullet.dead = true;
      }
    }

    this.enemyBullets = this.enemyBullets.filter((bullet) => !bullet.dead);
  }

  damageReactor(amount, x, y) {
    this.reactor.integrity = Math.max(0, this.reactor.integrity - amount);
    this.reactor.pulse = 1;
    this.particles.push(...circleBurst(x, y, 8, "#95e7e6"));

    if (this.reactor.integrity <= 0) {
      this.mode = "gameover";
      this.renderOverlay();
    }
  }

  hitPlayer(amount, x, y) {
    if (this.player.invulnerability > 0) {
      return;
    }

    this.player.hull = Math.max(0, this.player.hull - amount);
    this.player.invulnerability = 1.05;
    this.particles.push(...circleBurst(x, y, 8, "#f5df95"));

    if (this.player.hull <= 0) {
      this.mode = "gameover";
      this.renderOverlay();
    }
  }

  spawnPowerup(x, y) {
    const roll = Math.random();
    const kind = roll < 0.36 ? "overclock" : roll < 0.7 ? "reactor" : "hull";
    this.powerups.push({
      kind,
      x,
      y,
      width: 18,
      height: 18,
      vy: 84,
      drift: randomRange(-18, 18),
      phase: randomRange(0, Math.PI * 2),
      ttl: 7.2,
    });
  }

  updatePowerups(dt) {
    for (const powerup of this.powerups) {
      powerup.phase += dt * 3.2;
      powerup.y += powerup.vy * dt;
      powerup.x += Math.sin(powerup.phase) * powerup.drift * dt;
      powerup.ttl -= dt;

      if (powerup.ttl <= 0 || powerup.y > GAME_HEIGHT + 24) {
        powerup.dead = true;
        continue;
      }

      if (overlaps(powerup, this.player)) {
        this.applyPowerup(powerup.kind);
        powerup.dead = true;
      }
    }

    this.powerups = this.powerups.filter((powerup) => !powerup.dead);
  }

  applyPowerup(kind) {
    if (kind === "overclock") {
      this.player.overclock = Math.max(this.player.overclock, PLAYER.overclockDuration);
      this.particles.push(...circleBurst(this.player.x, this.player.y, 8, POWERUPS.overclock.color));
      return;
    }

    if (kind === "reactor") {
      this.reactor.integrity = Math.min(REACTOR.maxIntegrity, this.reactor.integrity + 14);
      this.reactor.pulse = 0.9;
      this.particles.push(...circleBurst(this.reactor.x, this.reactor.y, 8, POWERUPS.reactor.color));
      return;
    }

    this.player.hull = Math.min(PLAYER.maxHull, this.player.hull + 1);
    this.particles.push(...circleBurst(this.player.x, this.player.y, 8, POWERUPS.hull.color));
  }

  updateParticles(dt) {
    for (const particle of this.particles) {
      particle.ttl += dt;
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.vx *= 0.985;
      particle.vy *= 0.985;
      if (particle.ttl >= particle.life) {
        particle.dead = true;
      }
    }

    this.particles = this.particles.filter((particle) => !particle.dead);
  }

  updateHud() {
    this.hud.score.textContent = String(this.score);
    this.hud.integrity.textContent = `${Math.max(0, Math.round(this.reactor.integrity))}%`;
    this.hud.hull.textContent = String(this.player.hull);
    this.hud.best.textContent = String(this.bestScore);
    this.hud.wave.textContent = String(this.waveNumber);
    this.hud.waveLabel.textContent = this.waveName;
  }

  render() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    this.renderBackground(ctx);
    this.renderStars(ctx);
    this.renderReactor(ctx);
    this.renderPowerups(ctx);
    this.renderEnemyBullets(ctx);
    this.renderBullets(ctx);
    this.renderEnemies(ctx);
    this.renderPlayer(ctx);
    this.renderParticles(ctx);
  }

  renderBackground(ctx) {
    const sky = ctx.createLinearGradient(0, 0, 0, GAME_HEIGHT);
    sky.addColorStop(0, "#07111b");
    sky.addColorStop(0.58, "#02070d");
    sky.addColorStop(1, "#06090d");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    ctx.fillStyle = "rgba(149, 231, 230, 0.05)";
    ctx.beginPath();
    ctx.moveTo(0, 180);
    ctx.lineTo(120, 40);
    ctx.lineTo(210, 40);
    ctx.lineTo(0, 380);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "rgba(232, 200, 107, 0.05)";
    ctx.beginPath();
    ctx.moveTo(GAME_WIDTH, 280);
    ctx.lineTo(300, 360);
    ctx.lineTo(GAME_WIDTH, 540);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = "rgba(149, 231, 230, 0.09)";
    ctx.lineWidth = 1;
    for (let ring = 1; ring <= 4; ring += 1) {
      ctx.beginPath();
      ctx.arc(this.reactor.x, this.reactor.y, 70 + ring * 48, 0, Math.PI * 2);
      ctx.stroke();
    }

    for (let index = 0; index < 12; index += 1) {
      const angle = (Math.PI * 2 * index) / 12;
      ctx.beginPath();
      ctx.moveTo(this.reactor.x + Math.cos(angle) * 64, this.reactor.y + Math.sin(angle) * 64);
      ctx.lineTo(this.reactor.x + Math.cos(angle) * 250, this.reactor.y + Math.sin(angle) * 250);
      ctx.stroke();
    }

    ctx.fillStyle = "#a7aeb7";
    ctx.beginPath();
    ctx.arc(GAME_WIDTH / 2, GAME_HEIGHT + 150, 260, Math.PI, 0);
    ctx.fill();

    ctx.fillStyle = "#c7ccd2";
    ctx.beginPath();
    ctx.arc(120, GAME_HEIGHT - 12, 34, Math.PI, 0);
    ctx.arc(186, GAME_HEIGHT - 22, 22, Math.PI, 0);
    ctx.arc(324, GAME_HEIGHT - 18, 28, Math.PI, 0);
    ctx.fill();
  }

  renderStars(ctx) {
    for (const layer of this.stars) {
      ctx.globalAlpha = layer.alpha;
      ctx.fillStyle = "#f6fbff";
      for (const star of layer.stars) {
        ctx.fillRect(star.x, star.y, star.size, star.size);
      }
    }
    ctx.globalAlpha = 1;
  }

  renderReactor(ctx) {
    const integrityRatio = this.reactor.integrity / REACTOR.maxIntegrity;
    const glowRadius = 52 + this.reactor.pulse * 22;
    const glow = ctx.createRadialGradient(
      this.reactor.x,
      this.reactor.y,
      10,
      this.reactor.x,
      this.reactor.y,
      glowRadius
    );
    glow.addColorStop(0, "rgba(149, 231, 230, 0.72)");
    glow.addColorStop(1, "rgba(149, 231, 230, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(this.reactor.x, this.reactor.y, glowRadius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = integrityRatio > 0.35 ? "#95e7e6" : "#f0a27d";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(this.reactor.x, this.reactor.y, this.reactor.radius + 10, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = "#0e1d2c";
    ctx.beginPath();
    ctx.arc(this.reactor.x, this.reactor.y, this.reactor.radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#f5df95";
    ctx.beginPath();
    ctx.moveTo(this.reactor.x, this.reactor.y - 18);
    ctx.lineTo(this.reactor.x + 16, this.reactor.y);
    ctx.lineTo(this.reactor.x, this.reactor.y + 18);
    ctx.lineTo(this.reactor.x - 16, this.reactor.y);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "rgba(241, 244, 248, 0.85)";
    ctx.font = "700 12px Avenir Next";
    ctx.textAlign = "center";
    ctx.fillText("GRID", this.reactor.x, this.reactor.y + 4);
  }

  renderPlayer(ctx) {
    if (this.player.invulnerability > 0 && Math.floor(this.player.invulnerability * 12) % 2 === 0) {
      return;
    }

    ctx.save();
    ctx.translate(this.player.x, this.player.y);

    ctx.fillStyle = "#f5df95";
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(14, -2);
    ctx.lineTo(8, 16);
    ctx.lineTo(0, 10);
    ctx.lineTo(-8, 16);
    ctx.lineTo(-14, -2);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#95e7e6";
    ctx.fillRect(-4, -6, 8, 14);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(-2, -14, 4, 8);

    ctx.restore();
  }

  renderEnemies(ctx) {
    for (const enemy of this.enemies) {
      ctx.save();
      ctx.translate(enemy.x, enemy.y);
      ctx.fillStyle = enemy.color;

      if (enemy.kind === "skimmer") {
        ctx.beginPath();
        ctx.moveTo(0, -15);
        ctx.lineTo(15, 0);
        ctx.lineTo(0, 13);
        ctx.lineTo(-15, 0);
        ctx.closePath();
        ctx.fill();
      } else if (enemy.kind === "miner") {
        ctx.beginPath();
        ctx.rect(-14, -14, 28, 28);
        ctx.fill();
        ctx.fillStyle = enemy.accent;
        ctx.fillRect(-5, -18, 10, 36);
      } else {
        ctx.beginPath();
        ctx.moveTo(0, -20);
        ctx.lineTo(19, -6);
        ctx.lineTo(13, 18);
        ctx.lineTo(-13, 18);
        ctx.lineTo(-19, -6);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = enemy.accent;
        ctx.fillRect(-6, -10, 12, 20);
      }

      if (enemy.health < enemy.maxHealth) {
        ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
        ctx.fillRect(-16, enemy.height / 2 + 6, 32, 4);
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(-16, enemy.height / 2 + 6, (32 * enemy.health) / enemy.maxHealth, 4);
      }

      ctx.restore();
    }
  }

  renderBullets(ctx) {
    ctx.fillStyle = "#f5df95";
    for (const bullet of this.bullets) {
      ctx.beginPath();
      ctx.arc(bullet.x, bullet.y, bullet.radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  renderEnemyBullets(ctx) {
    for (const bullet of this.enemyBullets) {
      ctx.fillStyle = bullet.color;
      ctx.beginPath();
      ctx.arc(bullet.x, bullet.y, bullet.radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  renderPowerups(ctx) {
    for (const powerup of this.powerups) {
      const palette = POWERUPS[powerup.kind];
      ctx.save();
      ctx.translate(powerup.x, powerup.y);
      ctx.rotate(powerup.phase * 0.25);
      ctx.fillStyle = palette.color;
      ctx.strokeStyle = palette.outline;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -12);
      ctx.lineTo(12, 0);
      ctx.lineTo(0, 12);
      ctx.lineTo(-12, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  renderParticles(ctx) {
    for (const particle of this.particles) {
      const alpha = 1 - particle.ttl / particle.life;
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.fillStyle = particle.color;
      ctx.beginPath();
      ctx.arc(particle.x, particle.y, particle.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  renderOverlay() {
    if (this.mode === "playing" || this.mode === "demo") {
      this.overlay.className = "overlay overlay-hidden";
      this.overlay.innerHTML = "";
      return;
    }

    let title = "Stand Watch";
    let copy =
      "Protect the lunar grid from incoming breach craft. Press Enter or Begin Watch to start the defense run.";

    if (this.mode === "paused") {
      title = "Defense Paused";
      copy = "Hold position, then press P or Pause again to resume the reactor watch.";
    } else if (this.mode === "gameover") {
      title = this.reactor.integrity <= 0 ? "Reactor Lost" : "Pilot Down";
      copy = `Final score ${this.score}. Press Enter or Begin Watch to restart the lunar grid defense.`;
    }

    this.overlay.className = "overlay";
    this.overlay.innerHTML = `
      <div class="overlay-card">
        <h2 class="overlay-title">${title}</h2>
        <p class="overlay-copy">${copy}</p>
      </div>
    `;
  }
}
