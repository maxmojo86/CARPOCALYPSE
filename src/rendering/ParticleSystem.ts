export type ParticleKind =
  | 'bubble'
  | 'bite'
  | 'excrete'
  | 'reproduce'
  | 'glow'
  | 'dig'
  | 'ambient_bubble';

interface Particle {
  active: boolean;
  kind: ParticleKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  life: number;
  maxLife: number;
  color: string;
  phase: number;
}

/**
 * Object-pooled particle engine preventing garbage collection spikes during 60 FPS rendering.
 */
export class ParticleSystem {
  private pool: Particle[] = [];
  private maxParticles: number;
  private activeCount: number = 0;

  constructor(maxParticles: number = 280) {
    this.maxParticles = maxParticles;
    for (let i = 0; i < maxParticles; i++) {
      this.pool.push(this.createEmpty());
    }
  }

  private createEmpty(): Particle {
    return {
      active: false,
      kind: 'bubble',
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      size: 3,
      alpha: 1,
      life: 0,
      maxLife: 1,
      color: '#ffffff',
      phase: 0,
    };
  }

  public setLimit(limit: number): void {
    const clamped = Math.max(60, Math.min(500, Math.floor(limit)));
    this.maxParticles = clamped;
    while (this.pool.length < clamped) {
      this.pool.push(this.createEmpty());
    }
  }

  public getActiveCount(): number {
    return this.activeCount;
  }

  public spawnBurst(
    kind: ParticleKind,
    x: number,
    y: number,
    color: string,
    count: number = 4
  ): void {
    for (let n = 0; n < count; n++) {
      this.spawnOne(kind, x, y, color);
    }
  }

  public spawnOne(kind: ParticleKind, x: number, y: number, color: string): void {
    let slot: Particle | null = null;
    for (let i = 0; i < this.maxParticles; i++) {
      if (!this.pool[i].active) {
        slot = this.pool[i];
        break;
      }
    }
    if (!slot) return;

    slot.active = true;
    slot.kind = kind;
    slot.x = x + (Math.random() - 0.5) * 10;
    slot.y = y + (Math.random() - 0.5) * 8;
    slot.color = color;
    slot.phase = Math.random() * Math.PI * 2;
    slot.life = 0;

    if (kind === 'bubble' || kind === 'ambient_bubble') {
      slot.vx = (Math.random() - 0.5) * 8;
      slot.vy = -22 - Math.random() * 28;
      slot.size = kind === 'ambient_bubble' ? 2 + Math.random() * 3.5 : 2 + Math.random() * 2.5;
      slot.maxLife = 2.4 + Math.random() * 2.4;
      slot.alpha = 0.65;
    } else if (kind === 'dig') {
      slot.vx = (Math.random() - 0.5) * 42;
      slot.vy = -14 - Math.random() * 24;
      slot.size = 5 + Math.random() * 6;
      slot.maxLife = 1.4 + Math.random() * 0.8;
      slot.alpha = 0.55;
    } else if (kind === 'excrete') {
      slot.vx = (Math.random() - 0.5) * 18;
      slot.vy = 10 + Math.random() * 14;
      slot.size = 3 + Math.random() * 2.5;
      slot.maxLife = 1.2 + Math.random() * 0.8;
      slot.alpha = 0.85;
    } else if (kind === 'reproduce') {
      const a = Math.random() * Math.PI * 2;
      const sp = 24 + Math.random() * 30;
      slot.vx = Math.cos(a) * sp;
      slot.vy = Math.sin(a) * sp;
      slot.size = 3.5 + Math.random() * 3;
      slot.maxLife = 1.1 + Math.random() * 0.5;
      slot.alpha = 0.95;
    } else if (kind === 'glow') {
      const a = Math.random() * Math.PI * 2;
      const sp = 18 + Math.random() * 26;
      slot.vx = Math.cos(a) * sp;
      slot.vy = Math.sin(a) * sp;
      slot.size = 6 + Math.random() * 6;
      slot.maxLife = 1.0 + Math.random() * 0.6;
      slot.alpha = 0.75;
    } else {
      // bite
      const a = Math.random() * Math.PI * 2;
      const sp = 16 + Math.random() * 22;
      slot.vx = Math.cos(a) * sp;
      slot.vy = Math.sin(a) * sp;
      slot.size = 2.5 + Math.random() * 2.2;
      slot.maxLife = 0.55 + Math.random() * 0.35;
      slot.alpha = 0.9;
    }
  }

  public update(dt: number, waterTop: number): void {
    let active = 0;
    for (let i = 0; i < this.maxParticles; i++) {
      const p = this.pool[i];
      if (!p.active) continue;

      p.life += dt;
      if (p.life >= p.maxLife || p.y < waterTop + 2) {
        p.active = false;
        continue;
      }

      p.phase += dt * 4;
      if (p.kind === 'bubble' || p.kind === 'ambient_bubble') {
        p.x += (p.vx + Math.sin(p.phase) * 9) * dt;
        p.y += p.vy * dt;
      } else if (p.kind === 'dig') {
        p.vx *= 0.94;
        p.vy *= 0.95;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.size += dt * 4;
      } else {
        p.vx *= 0.96;
        p.vy *= 0.96;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }
      active++;
    }
    this.activeCount = active;
  }

  public render(ctx: CanvasRenderingContext2D): void {
    for (let i = 0; i < this.maxParticles; i++) {
      const p = this.pool[i];
      if (!p.active) continue;

      const t = p.life / p.maxLife;
      const alpha = p.alpha * (1 - t);
      if (alpha <= 0.02) continue;

      ctx.save();
      ctx.globalAlpha = alpha;

      if (p.kind === 'bubble' || p.kind === 'ambient_bubble') {
        ctx.strokeStyle = 'rgba(224, 242, 254, 0.9)';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.65)';
        ctx.beginPath();
        ctx.arc(p.x - p.size * 0.32, p.y - p.size * 0.32, Math.max(0.7, p.size * 0.28), 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'glow' || p.kind === 'dig') {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (1 - t * 0.4), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }
}
