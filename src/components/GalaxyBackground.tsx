import { useEffect, useRef } from 'react';

export type CosmicSceneMode =
  | 'envelope'
  | 'opening'
  | 'letter'
  | 'to-galaxy'
  | 'galaxy';

interface GalaxyBackgroundProps {
  mode: CosmicSceneMode;
  burstTrigger: number;
  burstOrigin?: { x: number; y: number };
}

interface Star {
  x: number;
  y: number;
  z: number; // 0.25 far -> 1.0 near
  size: number;
  baseAlpha: number;
  phase: number;
  speed: number;
  color: string;
}

interface SpiralParticle {
  angle: number;
  radiusNorm: number;
  spreadY: number;
  size: number;
  alpha: number;
  color: string;
  twinklePhase: number;
}

interface BurstParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  life: number;
  maxLife: number;
  color: string;
  kind: 'star' | 'dot' | 'spark';
  rot: number;
  vRot: number;
}

interface ShootingStar {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  length: number;
}

interface DustMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  phase: number;
  color: string;
}

function createNebulaSprite(
  innerColor: string,
  midColor: string,
  outerColor: string,
  size = 256
): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (!ctx) return c;
  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    0,
    size / 2,
    size / 2,
    size / 2
  );
  grad.addColorStop(0, innerColor);
  grad.addColorStop(0.38, midColor);
  grad.addColorStop(0.75, outerColor);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return c;
}

function drawFourPointStar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  rot = 0
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const rad = i % 2 === 0 ? r : r * 0.24;
    const a = (i * Math.PI) / 4;
    if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
    else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

const STAR_PALETTE = [
  '255,255,255',
  '253,242,248',
  '249,168,212',
  '233,213,255',
  '226,232,240',
  '251,207,232',
];

export default function GalaxyBackground({
  mode,
  burstTrigger,
  burstOrigin,
}: GalaxyBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const modeRef = useRef<CosmicSceneMode>(mode);
  const burstOriginRef = useRef<{ x: number; y: number }>(
    burstOrigin ?? { x: 0.5, y: 0.5 }
  );
  const burstQueueRef = useRef<number>(0);
  const lastBurstRef = useRef<number>(burstTrigger);

  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  useEffect(() => {
    if (burstOrigin) {
      burstOriginRef.current = burstOrigin;
    }
  }, [burstOrigin]);

  useEffect(() => {
    if (burstTrigger > lastBurstRef.current) {
      lastBurstRef.current = burstTrigger;
      burstQueueRef.current += 1;
    }
  }, [burstTrigger]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const isMobile = width < 768;

    // Pre-rendered nebula sprites for silky-smooth compositing
    const purpleCloud = createNebulaSprite(
      'rgba(107, 33, 168, 0.34)',
      'rgba(76, 29, 149, 0.16)',
      'rgba(30, 10, 60, 0.04)'
    );
    const pinkCloud = createNebulaSprite(
      'rgba(219, 39, 119, 0.28)',
      'rgba(190, 24, 93, 0.11)',
      'rgba(80, 12, 52, 0.03)'
    );
    const lavenderCore = createNebulaSprite(
      'rgba(249, 168, 212, 0.24)',
      'rgba(168, 85, 247, 0.12)',
      'rgba(46, 16, 101, 0.02)'
    );
    const deepIndigo = createNebulaSprite(
      'rgba(49, 16, 92, 0.42)',
      'rgba(24, 8, 52, 0.18)',
      'rgba(5, 2, 16, 0.02)'
    );

    // Multi-layer deep field stars
    const starCount = isMobile ? 520 : 880;
    const stars: Star[] = Array.from({ length: starCount }, () => {
      const z = 0.2 + Math.random() * 0.8;
      return {
        x: Math.random(),
        y: Math.random(),
        z,
        size: (0.45 + Math.random() * 1.45) * (0.55 + z * 0.75),
        baseAlpha: 0.22 + Math.random() * 0.78,
        phase: Math.random() * Math.PI * 2,
        speed: 0.8 + Math.random() * 2.4,
        color: STAR_PALETTE[Math.floor(Math.random() * STAR_PALETTE.length)],
      };
    });

    // Logarithmic spiral galaxy particles
    const spiralCount = isMobile ? 420 : 720;
    const arms = 3;
    const spiralParticles: SpiralParticle[] = Array.from(
      { length: spiralCount },
      (_, i) => {
        const arm = i % arms;
        const r = Math.pow(Math.random(), 0.78);
        const armAngle = (arm / arms) * Math.PI * 2;
        const spinAngle = r * 5.2;
        const scatter = (Math.random() - 0.5) * (0.28 + r * 0.72);
        const colorPick =
          r < 0.2
            ? '255,245,250'
            : Math.random() > 0.42
              ? '244,114,182'
              : Math.random() > 0.4
                ? '216,180,254'
                : '248,250,252';
        return {
          angle: armAngle + spinAngle + scatter,
          radiusNorm: r,
          spreadY: (Math.random() - 0.5) * 0.08 * r,
          size: (0.65 + Math.random() * 1.9) * (1.15 - r * 0.45),
          alpha: (0.18 + Math.random() * 0.65) * (1 - r * 0.35),
          color: colorPick,
          twinklePhase: Math.random() * Math.PI * 2,
        };
      }
    );

    // Gentle upward cosmic dust motes
    const dustCount = isMobile ? 38 : 65;
    const dust: DustMote[] = Array.from({ length: dustCount }, () => ({
      x: Math.random(),
      y: Math.random(),
      vx: (Math.random() - 0.5) * 0.008,
      vy: -0.004 - Math.random() * 0.012,
      size: 0.9 + Math.random() * 2.1,
      alpha: 0.14 + Math.random() * 0.34,
      phase: Math.random() * Math.PI * 2,
      color:
        Math.random() > 0.45
          ? '249,168,212'
          : Math.random() > 0.5
            ? '233,213,255'
            : '255,255,255',
    }));

    const bursts: BurstParticle[] = [];
    const shootingStars: ShootingStar[] = [];

    const spawnBurst = (count: number, originX: number, originY: number) => {
      const cx = originX * width;
      const cy = originY * height;
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 55 + Math.random() * (isMobile ? 280 : 420);
        const kindRoll = Math.random();
        const kind: BurstParticle['kind'] =
          kindRoll > 0.72 ? 'star' : kindRoll > 0.35 ? 'spark' : 'dot';
        const palette =
          Math.random() > 0.5
            ? '255,255,255'
            : Math.random() > 0.35
              ? '249,168,212'
              : Math.random() > 0.3
                ? '216,180,254'
                : '254,240,138';
        bursts.push({
          x: cx + (Math.random() - 0.5) * 28,
          y: cy + (Math.random() - 0.5) * 20,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - (Math.random() * 55),
          size: kind === 'star' ? 2.5 + Math.random() * 5.2 : 1.1 + Math.random() * 2.8,
          alpha: 0.75 + Math.random() * 0.25,
          life: 0,
          maxLife: 1.5 + Math.random() * 2.1,
          color: palette,
          kind,
          rot: Math.random() * Math.PI,
          vRot: (Math.random() - 0.5) * 3.5,
        });
      }
    };

    // Subtle pointer / parallax tilt
    let targetParallaxX = 0;
    let targetParallaxY = 0;
    let parallaxX = 0;
    let parallaxY = 0;

    const handlePointerMove = (e: PointerEvent) => {
      targetParallaxX = (e.clientX / Math.max(1, width) - 0.5) * 2;
      targetParallaxY = (e.clientY / Math.max(1, height) - 0.5) * 2;
    };

    const handleOrientation = (e: DeviceOrientationEvent) => {
      if (e.gamma !== null && e.beta !== null) {
        targetParallaxX = Math.max(-1, Math.min(1, e.gamma / 30));
        targetParallaxY = Math.max(-1, Math.min(1, (e.beta - 45) / 30));
      }
    };

    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('deviceorientation', handleOrientation, {
      passive: true,
    });

    // Smooth camera & mood state
    let galaxyRot = 0;
    let warpFactor = 0;
    let spiralOpacity = 0.55;
    let spiralScale = 0.92;
    let nebulaIntensity = 0.85;
    let nextShootTimer = 3.5;

    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    const animate = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      elapsed += prefersReducedMotion ? dt * 0.25 : dt;

      const curMode = modeRef.current;

      // Consume queued burst events
      if (burstQueueRef.current > 0) {
        burstQueueRef.current -= 1;
        const count =
          curMode === 'opening'
            ? isMobile
              ? 180
              : 260
            : isMobile
              ? 140
              : 220;
        spawnBurst(count, burstOriginRef.current.x, burstOriginRef.current.y);
      }

      // Smoothly interpolate visual targets per scene
      let targetWarp = 0;
      let targetSpiralOpacity = 0.5;
      let targetSpiralScale = 0.92;
      let targetNebula = 0.88;

      if (curMode === 'envelope') {
        targetWarp = 0;
        targetSpiralOpacity = 0.48;
        targetSpiralScale = 0.86;
        targetNebula = 0.9;
      } else if (curMode === 'opening') {
        targetWarp = 0.85;
        targetSpiralOpacity = 0.7;
        targetSpiralScale = 1.08;
        targetNebula = 1.15;
      } else if (curMode === 'letter') {
        targetWarp = 0.05;
        targetSpiralOpacity = 0.42;
        targetSpiralScale = 0.98;
        targetNebula = 0.96;
      } else if (curMode === 'to-galaxy') {
        targetWarp = 1.6;
        targetSpiralOpacity = 0.88;
        targetSpiralScale = 1.24;
        targetNebula = 1.22;
      } else if (curMode === 'galaxy') {
        targetWarp = 0.02;
        targetSpiralOpacity = 0.82;
        targetSpiralScale = 1.08;
        targetNebula = 0.94;
      }

      const lerpRate = Math.min(1, dt * 1.8);
      warpFactor += (targetWarp - warpFactor) * lerpRate;
      spiralOpacity += (targetSpiralOpacity - spiralOpacity) * lerpRate;
      spiralScale += (targetSpiralScale - spiralScale) * lerpRate;
      nebulaIntensity += (targetNebula - nebulaIntensity) * lerpRate;

      parallaxX += (targetParallaxX - parallaxX) * Math.min(1, dt * 2.5);
      parallaxY += (targetParallaxY - parallaxY) * Math.min(1, dt * 2.5);

      galaxyRot += dt * (0.042 + warpFactor * 0.14);

      // Deep cosmos base
      const bgGrad = ctx.createRadialGradient(
        width * 0.5,
        height * 0.44,
        0,
        width * 0.5,
        height * 0.5,
        Math.max(width, height) * 0.88
      );
      bgGrad.addColorStop(0, '#140621');
      bgGrad.addColorStop(0.45, '#090212');
      bgGrad.addColorStop(1, '#020106');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // Layered drifting nebula clouds
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const maxDim = Math.max(width, height);

      const drawCloud = (
        sprite: HTMLCanvasElement,
        cx: number,
        cy: number,
        radius: number,
        alpha: number
      ) => {
        ctx.globalAlpha = Math.min(1, alpha * nebulaIntensity);
        ctx.drawImage(sprite, cx - radius, cy - radius, radius * 2, radius * 2);
      };

      drawCloud(
        deepIndigo,
        width * (0.28 + Math.sin(elapsed * 0.09) * 0.06) - parallaxX * 12,
        height * (0.3 + Math.cos(elapsed * 0.08) * 0.05) - parallaxY * 10,
        maxDim * 0.62,
        0.92
      );
      drawCloud(
        purpleCloud,
        width * (0.72 + Math.cos(elapsed * 0.07) * 0.06) - parallaxX * 16,
        height * (0.28 + Math.sin(elapsed * 0.09) * 0.06) - parallaxY * 14,
        maxDim * 0.55,
        0.72
      );
      drawCloud(
        pinkCloud,
        width * (0.25 + Math.sin(elapsed * 0.11 + 1.2) * 0.07) - parallaxX * 18,
        height * (0.72 + Math.cos(elapsed * 0.085) * 0.05) - parallaxY * 15,
        maxDim * 0.5,
        0.58
      );
      drawCloud(
        pinkCloud,
        width * (0.78 + Math.cos(elapsed * 0.095 + 0.7) * 0.05) - parallaxX * 14,
        height * (0.68 + Math.sin(elapsed * 0.075) * 0.06) - parallaxY * 12,
        maxDim * 0.48,
        0.46
      );
      drawCloud(
        lavenderCore,
        width * 0.5 - parallaxX * 8,
        height * 0.46 - parallaxY * 8,
        maxDim * 0.42 * spiralScale,
        curMode === 'galaxy' ? 0.55 : 0.48
      );

      // Slowly rotating tilted spiral galaxy
      const galX = width * 0.5 - parallaxX * 14;
      const galY =
        height * (curMode === 'galaxy' ? 0.44 : 0.48) - parallaxY * 12;
      const galRadius = Math.min(width, height) * 0.62 * spiralScale;

      ctx.save();
      ctx.translate(galX, galY);
      ctx.rotate(-0.34);
      ctx.scale(1, 0.54);

      for (let i = 0; i < spiralParticles.length; i++) {
        const p = spiralParticles[i];
        const a = p.angle + galaxyRot * (1.28 - p.radiusNorm * 0.52);
        const r = p.radiusNorm * galRadius;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r + p.spreadY * galRadius;
        const twinkle =
          0.62 + 0.38 * Math.sin(elapsed * 1.9 + p.twinklePhase);
        ctx.fillStyle = `rgba(${p.color},${(p.alpha * twinkle * spiralOpacity).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(px, py, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      ctx.restore();

      // Multi-layer depth starfield
      const cx = width * 0.5;
      const cy = height * 0.5;
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        if (warpFactor > 0.04) {
          const dx = s.x - 0.5;
          const dy = s.y - 0.5;
          const dist = Math.hypot(dx, dy) + 0.001;
          const push = warpFactor * 0.38 * s.z * dt;
          s.x += (dx / dist) * push;
          s.y += (dy / dist) * push;
          if (s.x < -0.05 || s.x > 1.05 || s.y < -0.05 || s.y > 1.05) {
            const ang = Math.random() * Math.PI * 2;
            const spawnR = 0.02 + Math.random() * 0.14;
            s.x = 0.5 + Math.cos(ang) * spawnR;
            s.y = 0.5 + Math.sin(ang) * spawnR;
          }
        } else {
          // Gentle slow cosmic drift
          s.y -= dt * 0.0022 * s.z;
          s.x += Math.sin(elapsed * 0.08 + s.phase) * dt * 0.0007 * s.z;
          if (s.y < -0.02) s.y = 1.02;
          if (s.x < -0.02) s.x = 1.02;
          if (s.x > 1.02) s.x = -0.02;
        }

        const sx = s.x * width - parallaxX * (s.z * 22);
        const sy = s.y * height - parallaxY * (s.z * 18);
        const twinkle =
          0.52 + 0.48 * Math.sin(elapsed * s.speed + s.phase);
        const alpha = s.baseAlpha * twinkle;

        if (warpFactor > 0.18) {
          const dx = sx - cx;
          const dy = sy - cy;
          const streak = warpFactor * 14 * s.z;
          const d = Math.hypot(dx, dy) || 1;
          ctx.strokeStyle = `rgba(${s.color},${Math.min(0.92, alpha).toFixed(3)})`;
          ctx.lineWidth = Math.max(0.7, s.size * 0.72);
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(sx - (dx / d) * streak, sy - (dy / d) * streak);
          ctx.stroke();
        } else {
          ctx.fillStyle = `rgba(${s.color},${alpha.toFixed(3)})`;
          if (s.size > 1.65 && twinkle > 0.85) {
            drawFourPointStar(ctx, sx, sy, s.size * 1.9, 0);
          } else {
            ctx.beginPath();
            ctx.arc(sx, sy, s.size, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // Floating luminous stardust motes
      for (let i = 0; i < dust.length; i++) {
        const d = dust[i];
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        if (d.y < -0.04) {
          d.y = 1.04;
          d.x = Math.random();
        }
        if (d.x < -0.04) d.x = 1.04;
        if (d.x > 1.04) d.x = -0.04;

        const px = d.x * width - parallaxX * 26;
        const py = d.y * height - parallaxY * 22;
        const glow = 0.45 + 0.55 * Math.sin(elapsed * 1.4 + d.phase);
        ctx.fillStyle = `rgba(${d.color},${(d.alpha * glow).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(px, py, d.size, 0, Math.PI * 2);
        ctx.fill();
      }

      // Occasional graceful shooting star
      nextShootTimer -= dt;
      if (nextShootTimer <= 0 && !prefersReducedMotion) {
        nextShootTimer = 4.2 + Math.random() * 6.5;
        const fromLeft = Math.random() > 0.35;
        shootingStars.push({
          x: fromLeft ? Math.random() * width * 0.45 : width * (0.55 + Math.random() * 0.4),
          y: Math.random() * height * 0.35,
          vx: (fromLeft ? 1 : -1) * (360 + Math.random() * 240),
          vy: 170 + Math.random() * 140,
          life: 0,
          maxLife: 0.75 + Math.random() * 0.45,
          length: 90 + Math.random() * 90,
        });
      }

      for (let i = shootingStars.length - 1; i >= 0; i--) {
        const ss = shootingStars[i];
        ss.life += dt;
        ss.x += ss.vx * dt;
        ss.y += ss.vy * dt;
        if (ss.life >= ss.maxLife) {
          shootingStars.splice(i, 1);
          continue;
        }
        const t = ss.life / ss.maxLife;
        const fade = Math.sin(t * Math.PI);
        const speed = Math.hypot(ss.vx, ss.vy) || 1;
        const tx = ss.x - (ss.vx / speed) * ss.length;
        const ty = ss.y - (ss.vy / speed) * ss.length;
        const grad = ctx.createLinearGradient(ss.x, ss.y, tx, ty);
        grad.addColorStop(0, `rgba(255,245,250,${(fade * 0.92).toFixed(3)})`);
        grad.addColorStop(0.35, `rgba(249,168,212,${(fade * 0.55).toFixed(3)})`);
        grad.addColorStop(1, 'rgba(249,168,212,0)');
        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(ss.x, ss.y);
        ctx.lineTo(tx, ty);
        ctx.stroke();
      }

      // Burst particles (from envelope opening & transitions)
      if (bursts.length > 0) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (let i = bursts.length - 1; i >= 0; i--) {
          const b = bursts[i];
          b.life += dt;
          if (b.life >= b.maxLife) {
            bursts.splice(i, 1);
            continue;
          }
          const drag = Math.pow(0.28, dt);
          b.vx *= drag;
          b.vy = b.vy * drag - 12 * dt; // subtle buoyant lift
          b.x += b.vx * dt;
          b.y += b.vy * dt;
          b.rot += b.vRot * dt;
          const progress = b.life / b.maxLife;
          const fade =
            progress < 0.12 ? progress / 0.12 : Math.pow(1 - progress, 1.5);
          const twinkle =
            b.kind === 'star'
              ? 0.65 + 0.35 * Math.sin(b.life * 14 + b.rot)
              : 1;
          ctx.fillStyle = `rgba(${b.color},${(b.alpha * fade * twinkle).toFixed(3)})`;
          if (b.kind === 'star') {
            drawFourPointStar(ctx, b.x, b.y, b.size * (1 - progress * 0.35), b.rot);
          } else {
            ctx.beginPath();
            ctx.arc(b.x, b.y, b.size * (1 - progress * 0.4), 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.restore();
      }

      rafId = window.requestAnimationFrame(animate);
    };

    rafId = window.requestAnimationFrame(animate);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('deviceorientation', handleOrientation);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 h-full w-full pointer-events-none select-none"
      style={{ zIndex: 0 }}
    />
  );
}
