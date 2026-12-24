import React, { useEffect, useRef } from 'react';

interface BiomeAtmosphereCanvasProps {
  biomeId: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  phase: number;
  color: string;
}

interface BiomeParticleConfig {
  count: number;
  colors: string[];
  vxRange: [number, number];
  vyRange: [number, number];
  sizeRange: [number, number];
  shape: 'dot' | 'snow' | 'petal' | 'spark';
  swayAmp: number;
}

const BIOME_CONFIGS: Record<number, BiomeParticleConfig> = {
  // 1: Sunlit Threshold — floating golden sun motes & emerald fireflies
  1: {
    count: 28,
    colors: ['#fde68a', '#6ee7b7', '#fef08a'],
    vxRange: [-0.18, 0.22],
    vyRange: [-0.35, -0.1],
    sizeRange: [2, 4],
    shape: 'dot',
    swayAmp: 0.4,
  },
  // 2: Frostbound Crypt — drifting crystalline snow & ice dust
  2: {
    count: 38,
    colors: ['#e0f2fe', '#7dd3fc', '#bae6fd'],
    vxRange: [-0.55, -0.12],
    vyRange: [0.35, 0.9],
    sizeRange: [2, 4],
    shape: 'snow',
    swayAmp: 0.55,
  },
  // 3: Crimson Theater of Lust — falling crimson rose petals & candle embers
  3: {
    count: 26,
    colors: ['#fb7185', '#f43f5e', '#fde047'],
    vxRange: [-0.35, 0.25],
    vyRange: [0.22, 0.58],
    sizeRange: [3, 5],
    shape: 'petal',
    swayAmp: 0.7,
  },
  // 4: Mire of Gluttony — rising toxic lime spores
  4: {
    count: 30,
    colors: ['#a3e635', '#4ade80', '#d9f99d'],
    vxRange: [-0.2, 0.2],
    vyRange: [-0.45, -0.14],
    sizeRange: [2, 5],
    shape: 'dot',
    swayAmp: 0.45,
  },
  // 5: Gilded Vault of Greed — shimmering floating gold dust & sparks
  5: {
    count: 34,
    colors: ['#fde047', '#facc15', '#fef9c3'],
    vxRange: [-0.16, 0.16],
    vyRange: [-0.38, -0.1],
    sizeRange: [2, 4],
    shape: 'spark',
    swayAmp: 0.35,
  },
  // 6: Chasm of Wrath (Floors 51-60) — rising volcanic embers
  6: {
    count: 38,
    colors: ['#fb923c', '#ef4444', '#fde047'],
    vxRange: [-0.3, 0.35],
    vyRange: [-0.85, -0.35],
    sizeRange: [2, 4],
    shape: 'spark',
    swayAmp: 0.5,
  },
  // 7: Mirror Hall of Envy (Floors 61-75) — shimmering turquoise glass shards
  7: {
    count: 28,
    colors: ['#2dd4bf', '#5eead4', '#ccfbf1'],
    vxRange: [-0.22, 0.22],
    vyRange: [-0.25, 0.25],
    sizeRange: [2, 5],
    shape: 'spark',
    swayAmp: 0.4,
  },
  // 8: Slumbering Sanctum of Sloth (Floors 76-85) — drifting violet dream motes
  8: {
    count: 24,
    colors: ['#c084fc', '#a855f7', '#e9d5ff'],
    vxRange: [-0.12, 0.12],
    vyRange: [-0.2, -0.05],
    sizeRange: [3, 5],
    shape: 'dot',
    swayAmp: 0.3,
  },
  // 9: Crown of Pride (Floors 86-100) — radiant divine golden feathers & stars
  9: {
    count: 36,
    colors: ['#fef08a', '#ffffff', '#fbbf24'],
    vxRange: [-0.25, 0.25],
    vyRange: [-0.32, 0.18],
    sizeRange: [2, 5],
    shape: 'spark',
    swayAmp: 0.5,
  },
};

function randBetween(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

/**
 * Lightweight 2D Canvas ambient particle layer for HD-2D battlefield atmosphere.
 * Automatically respects prefers-reduced-motion.
 */
export const BiomeAtmosphereCanvas: React.FC<BiomeAtmosphereCanvasProps> = ({ biomeId }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      return;
    }

    const cfg = BIOME_CONFIGS[biomeId] ?? BIOME_CONFIGS[1];
    const width = 600;
    const height = 240;
    canvas.width = width;
    canvas.height = height;

    const particles: Particle[] = Array.from({ length: cfg.count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: randBetween(cfg.vxRange[0], cfg.vxRange[1]),
      vy: randBetween(cfg.vyRange[0], cfg.vyRange[1]),
      size: randBetween(cfg.sizeRange[0], cfg.sizeRange[1]),
      alpha: randBetween(0.28, 0.82),
      phase: Math.random() * Math.PI * 2,
      color: cfg.colors[Math.floor(Math.random() * cfg.colors.length)],
    }));

    let rafId = 0;
    let tick = 0;

    const render = () => {
      tick += 0.03;
      ctx.clearRect(0, 0, width, height);

      for (const p of particles) {
        p.x += p.vx + Math.sin(tick + p.phase) * cfg.swayAmp;
        p.y += p.vy;

        if (p.x < -8) p.x = width + 6;
        if (p.x > width + 8) p.x = -6;
        if (p.y < -8) p.y = height + 6;
        if (p.y > height + 8) p.y = -6;

        const twinkle = 0.65 + 0.35 * Math.sin(tick * 2.1 + p.phase);
        ctx.globalAlpha = p.alpha * twinkle;
        ctx.fillStyle = p.color;

        const px = Math.round(p.x);
        const py = Math.round(p.y);
        const sz = Math.round(p.size);

        if (cfg.shape === 'petal') {
          ctx.fillRect(px, py, sz + 1, Math.max(2, sz - 1));
        } else if (cfg.shape === 'spark') {
          ctx.fillRect(px, py, sz, sz);
          if (sz >= 3) {
            ctx.globalAlpha = p.alpha * twinkle * 0.45;
            ctx.fillRect(px - 1, py + 1, sz + 2, 1);
            ctx.fillRect(px + 1, py - 1, 1, sz + 2);
          }
        } else {
          ctx.fillRect(px, py, sz, sz);
        }
      }

      ctx.globalAlpha = 1;
      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(rafId);
  }, [biomeId]);

  return (
    <canvas
      ref={canvasRef}
      className="biome-atmosphere-canvas"
      aria-hidden="true"
      data-testid={`biome-particles-${biomeId}`}
    />
  );
};
