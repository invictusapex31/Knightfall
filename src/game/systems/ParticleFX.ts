import Phaser from 'phaser';

export const PIXEL_PARTICLE_KEY = 'px_square';
export const SLASH_TEXTURE_KEY = 'knight_slash_arc';

const MAX_ACTIVE_PARTICLES = 90;
let activeCount = 0;

export function ensureProceduralPixelTextures(scene: Phaser.Scene): void {
  if (!scene.textures.exists(PIXEL_PARTICLE_KEY)) {
    const g = scene.make.graphics({ x: 0, y: 0 });
    g.fillStyle(0xffffff, 1);
    g.fillRect(0, 0, 2, 2);
    g.generateTexture(PIXEL_PARTICLE_KEY, 2, 2);
    g.destroy();
  }

  if (!scene.textures.exists(SLASH_TEXTURE_KEY)) {
    // Crisp 24x20 pixel-art sword crescent arc drawn exclusively with integer rectangles
    const g = scene.make.graphics({ x: 0, y: 0 });
    // Outer steel blue rim
    g.fillStyle(0x94a3b8, 1);
    g.fillRect(6, 1, 8, 2);
    g.fillRect(12, 3, 6, 2);
    g.fillRect(16, 5, 4, 4);
    g.fillRect(17, 9, 4, 4);
    g.fillRect(14, 13, 5, 3);
    g.fillRect(8, 16, 7, 2);

    // Bright crisp white core blade arc
    g.fillStyle(0xf8fafc, 1);
    g.fillRect(8, 2, 6, 2);
    g.fillRect(13, 4, 5, 2);
    g.fillRect(15, 6, 4, 6);
    g.fillRect(13, 12, 4, 3);
    g.fillRect(9, 15, 5, 2);

    // Highlight tip
    g.fillStyle(0xbae6fd, 1);
    g.fillRect(18, 7, 3, 5);
    g.generateTexture(SLASH_TEXTURE_KEY, 24, 20);
    g.destroy();
  }
}

export function spawnPixelBurst(
  scene: Phaser.Scene,
  x: number,
  y: number,
  options: {
    count?: number;
    color?: number;
    colors?: number[];
    speedMin?: number;
    speedMax?: number;
    gravityY?: number;
    lifespan?: number;
    scale?: number;
    spreadDeg?: number;
    angleDeg?: number;
    depth?: number;
  } = {}
): void {
  if (activeCount >= MAX_ACTIVE_PARTICLES) return;

  const count = Math.min(options.count ?? 8, MAX_ACTIVE_PARTICLES - activeCount);
  const speedMin = options.speedMin ?? 25;
  const speedMax = options.speedMax ?? 85;
  const gravityY = options.gravityY ?? 260;
  const lifespan = options.lifespan ?? 320;
  const scale = options.scale ?? 1;
  const angleCenter = options.angleDeg ?? -90;
  const spread = options.spreadDeg ?? 360;
  const palette = options.colors ?? [options.color ?? 0xffffff];

  for (let i = 0; i < count; i++) {
    const color = palette[i % palette.length];
    const p = scene.add.rectangle(x, y, 2 * scale, 2 * scale, color, 1);
    p.setDepth(options.depth ?? 25);
    activeCount++;

    const angle = Phaser.Math.DegToRad(angleCenter + (Math.random() - 0.5) * spread);
    const speed = Phaser.Math.Between(speedMin, speedMax);
    let vx = Math.cos(angle) * speed;
    let vy = Math.sin(angle) * speed;

    const startTime = scene.time.now;
    const onUpdate = (_time: number, delta: number) => {
      if (!p.scene) return;
      const dt = delta / 1000;
      vy += gravityY * dt;
      p.x = Math.round(p.x + vx * dt);
      p.y = Math.round(p.y + vy * dt);
      const age = scene.time.now - startTime;
      const t = age / lifespan;
      p.alpha = t < 0.7 ? 1 : Math.max(0, 1 - (t - 0.7) / 0.3);
      if (age >= lifespan) {
        scene.events.off('update', onUpdate);
        p.destroy();
        activeCount = Math.max(0, activeCount - 1);
      }
    };
    scene.events.on('update', onUpdate);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      scene.events.off('update', onUpdate);
      if (p.scene) p.destroy();
      activeCount = 0;
    });
  }
}

export function spawnFloatingText(
  scene: Phaser.Scene,
  x: number,
  y: number,
  text: string,
  color = '#fde047'
): void {
  const txt = scene.add
    .text(Math.round(x), Math.round(y), text, {
      fontFamily: '"PixelOperator8-Bold", "PixelOperator8", "Courier New", monospace',
      fontSize: '8px',
      color,
      stroke: '#090b10',
      strokeThickness: 2,
    })
    .setOrigin(0.5)
    .setDepth(40);

  scene.tweens.add({
    targets: txt,
    y: Math.round(y - 18),
    alpha: { from: 1, to: 0 },
    duration: 620,
    ease: 'Stepped',
    onComplete: () => txt.destroy(),
  });
}
