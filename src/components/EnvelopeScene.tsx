import { useEffect, useRef, useState } from 'react';

interface EnvelopeSceneProps {
  isOpening: boolean;
  isExiting: boolean;
  onOpen: () => void;
}

interface SeamParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  life: number;
  maxLife: number;
  color: string;
  isStar: boolean;
  rot: number;
  vRot: number;
}

export default function EnvelopeScene({
  isOpening,
  isExiting,
  onOpen,
}: EnvelopeSceneProps) {
  const [flapOpen, setFlapOpen] = useState(false);
  const [lightEmerging, setLightEmerging] = useState(false);
  const [letterRising, setLetterRising] = useState(false);
  const [cameraZoom, setCameraZoom] = useState(false);
  const burstCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!isOpening) return;

    const timers: number[] = [];

    // t = 0.25s: Flap begins its slow dramatic 3D opening
    timers.push(window.setTimeout(() => setFlapOpen(true), 220));
    // t = 0.72s: Warm pink-white glow pours out from inside the envelope
    timers.push(window.setTimeout(() => setLightEmerging(true), 720));
    // t = 1.45s: Glowing letter sheet rises smoothly out of the pocket
    timers.push(window.setTimeout(() => setLetterRising(true), 1450));
    // t = 2.15s: Slow cinematic camera zoom into the radiant envelope
    timers.push(window.setTimeout(() => setCameraZoom(true), 2150));

    return () => {
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, [isOpening]);

  // Dedicated high-DPI burst canvas emitting hundreds of luminous stars & embers from inside the envelope
  useEffect(() => {
    if (!isOpening) return;
    const canvas = burstCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = window.innerWidth;
    const height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const originX = width * 0.5;
    const originY = height * 0.49;
    const particles: SeamParticle[] = [];

    const palette = [
      '255,255,255',
      '253,242,248',
      '249,168,212',
      '244,114,182',
      '216,180,254',
      '254,240,138',
    ];

    const emitBatch = (count: number, speedScale: number) => {
      for (let i = 0; i < count; i++) {
        // Fan predominantly upward & outward from the envelope seam
        const spreadAngle =
          -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.45;
        const speed = (60 + Math.random() * 290) * speedScale;
        const isStar = Math.random() > 0.56;
        particles.push({
          x: originX + (Math.random() - 0.5) * Math.min(width * 0.52, 220),
          y: originY + (Math.random() - 0.5) * 18,
          vx: Math.cos(spreadAngle) * speed,
          vy: Math.sin(spreadAngle) * speed - Math.random() * 50,
          size: isStar ? 2.4 + Math.random() * 5.6 : 1.2 + Math.random() * 3.0,
          alpha: 0.72 + Math.random() * 0.28,
          life: 0,
          maxLife: 1.4 + Math.random() * 2.2,
          color: palette[Math.floor(Math.random() * palette.length)],
          isStar,
          rot: Math.random() * Math.PI,
          vRot: (Math.random() - 0.5) * 4.0,
        });
      }
    };

    // Staggered waves synchronized with the flap opening
    const wave1 = window.setTimeout(() => emitBatch(85, 0.72), 450);
    const wave2 = window.setTimeout(() => emitBatch(135, 1.08), 860);
    const wave3 = window.setTimeout(() => emitBatch(90, 1.3), 1520);

    let rafId = 0;
    let last = performance.now();

    const drawStar = (x: number, y: number, r: number, rot: number) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const rad = i % 2 === 0 ? r : r * 0.25;
        const a = (i * Math.PI) / 4;
        if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
        else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      ctx.clearRect(0, 0, width, height);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          particles.splice(i, 1);
          continue;
        }
        const drag = Math.pow(0.36, dt);
        p.vx *= drag;
        p.vy = p.vy * drag - 32 * dt; // luminous buoyant lift
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.vRot * dt;

        const prog = p.life / p.maxLife;
        const fade = prog < 0.14 ? prog / 0.14 : Math.pow(1 - prog, 1.45);
        const twinkle = p.isStar ? 0.6 + 0.4 * Math.sin(p.life * 13 + p.rot) : 1;

        ctx.fillStyle = `rgba(${p.color},${(p.alpha * fade * twinkle).toFixed(3)})`;
        if (p.isStar) {
          drawStar(p.x, p.y, p.size * (1 - prog * 0.25), p.rot);
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * (1 - prog * 0.35), 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.clearTimeout(wave1);
      window.clearTimeout(wave2);
      window.clearTimeout(wave3);
      window.cancelAnimationFrame(rafId);
    };
  }, [isOpening]);

  const handleTap = () => {
    if (isOpening) return;
    onOpen();
  };

  return (
    <section
      aria-label="Birthday Envelope"
      className="fixed inset-0 flex flex-col items-center justify-center px-safe pt-safe pb-safe select-none"
      style={{
        zIndex: 10,
        opacity: isExiting ? 0 : 1,
        filter: isExiting ? 'blur(12px)' : 'blur(0px)',
        transition: 'opacity 1.1s cubic-bezier(0.22, 1, 0.36, 1), filter 1.1s ease',
      }}
    >
      {/* Opening seam particle burst overlay */}
      <canvas
        ref={burstCanvasRef}
        aria-hidden="true"
        className="fixed inset-0 w-full h-full pointer-events-none"
        style={{ zIndex: 30 }}
      />

      {/* Top poetic heading */}
      <div
        className="text-center mb-10 sm:mb-12 transition-all duration-1000 ease-out"
        style={{
          opacity: isOpening ? 0 : 1,
          transform: isOpening
            ? 'translate3d(0, -28px, 0) scale(0.96)'
            : 'translate3d(0, 0, 0) scale(1)',
        }}
      >
        <p
          dir="ltr"
          className="font-display-serif text-[13px] sm:text-[15px] tracking-[0.28em] text-pink-200/85 mb-3 font-medium"
          style={{ textShadow: '0 0 18px rgba(244,114,182,0.45)' }}
        >
          A LITTLE SURPRISE FOR YOU
        </p>
        <h1 className="font-arabic-poetic text-4xl sm:text-5xl font-bold text-pink-50 glow-text-soft tracking-wide">
          إلى <span className="font-display-serif font-semibold tracking-[0.12em]">RIM</span>{' '}
          <span aria-hidden="true">❤️</span>
        </h1>
      </div>

      {/* Camera zoom stage holding the 3D envelope */}
      <div
        className="relative flex flex-col items-center justify-center"
        style={{
          perspective: '1400px',
          transform: cameraZoom
            ? 'scale(2.35) translate3d(0, 6%, 0)'
            : isOpening
              ? 'scale(1.12) translate3d(0, 1%, 0)'
              : 'scale(1)',
          transition: cameraZoom
            ? 'transform 1.95s cubic-bezier(0.32, 0.04, 0.18, 1)'
            : 'transform 1.2s cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        {/* Ambient cosmic halo beneath/behind envelope */}
        <div
          aria-hidden="true"
          className="envelope-halo absolute rounded-full pointer-events-none"
          style={{
            width: 'clamp(280px, 85vw, 480px)',
            height: 'clamp(220px, 60vw, 340px)',
            background:
              'radial-gradient(ellipse at center, rgba(236,72,153,0.34) 0%, rgba(147,51,234,0.2) 42%, rgba(0,0,0,0) 74%)',
            filter: 'blur(26px)',
            transform: lightEmerging ? 'scale(1.55)' : 'scale(1)',
            transition: 'transform 1.8s ease, opacity 1.5s ease',
          }}
        />

        {/* Radiant light bloom bursting out of envelope during opening */}
        {lightEmerging && (
          <div
            aria-hidden="true"
            className="absolute left-1/2 top-1/2 pointer-events-none rounded-full"
            style={{
              width: 'clamp(280px, 78vw, 460px)',
              height: 'clamp(280px, 78vw, 460px)',
              background:
                'radial-gradient(circle, rgba(255,245,252,0.95) 0%, rgba(249,168,212,0.72) 26%, rgba(192,132,252,0.32) 55%, rgba(0,0,0,0) 76%)',
              filter: 'blur(16px)',
              animation: 'innerLightBurst 2.4s cubic-bezier(0.2, 0.8, 0.25, 1) forwards',
              zIndex: 25,
            }}
          />
        )}

        {/* Interactive 3D Envelope button */}
        <button
          type="button"
          onClick={handleTap}
          aria-label="اضغطي على الظرف باش تفتحي المفاجأة"
          disabled={isOpening}
          className={`relative group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-300/80 rounded-xl cursor-pointer ${
            !isOpening ? 'envelope-float active:scale-[0.985]' : ''
          }`}
          style={{
            width: 'clamp(278px, 82vw, 392px)',
            aspectRatio: '1.46 / 1',
            transformStyle: 'preserve-3d',
            transition: 'transform 220ms cubic-bezier(0.16, 1, 0.3, 1)',
          }}
        >
          {/* Ground floating shadow */}
          <div
            aria-hidden="true"
            className="absolute left-1/2 -bottom-7 sm:-bottom-9 -translate-x-1/2 pointer-events-none rounded-full"
            style={{
              width: '82%',
              height: '28px',
              background:
                'radial-gradient(ellipse at center, rgba(219,39,119,0.42) 0%, rgba(0,0,0,0.72) 48%, transparent 75%)',
              filter: 'blur(12px)',
              opacity: isOpening ? 0.25 : 0.9,
              transition: 'opacity 1.2s ease',
            }}
          />

          {/* 3D Envelope Body */}
          <div
            className="relative w-full h-full rounded-[10px] preserve-3d"
            style={{
              boxShadow:
                '0 28px 60px -12px rgba(0,0,0,0.88), 0 0 42px -4px rgba(236,72,153,0.42), 0 0 90px -18px rgba(147,51,234,0.45)',
            }}
          >
            {/* 1. Back Wall & Deep Velvet Interior */}
            <div
              className="absolute inset-0 rounded-[10px] overflow-hidden"
              style={{
                background:
                  'linear-gradient(155deg, #2a0d38 0%, #4b154c 48%, #210a2e 100%)',
                border: '1px solid rgba(249,168,212,0.28)',
              }}
            >
              {/* Soft inner light cone shining out as flap opens */}
              <div
                aria-hidden="true"
                className="absolute inset-x-4 top-0 h-full pointer-events-none transition-opacity duration-1000"
                style={{
                  opacity: lightEmerging ? 1 : 0,
                  background:
                    'radial-gradient(ellipse at 50% 20%, rgba(255,244,250,0.95) 0%, rgba(249,168,212,0.68) 38%, rgba(168,85,247,0.2) 70%, transparent 100%)',
                }}
              />
            </div>

            {/* 2. Glowing Letter Sheet rising gently out from inside */}
            <div
              aria-hidden="true"
              className="absolute left-[7%] right-[7%] top-[10%] h-[82%] rounded-[6px] pointer-events-none overflow-hidden"
              style={{
                background:
                  'linear-gradient(180deg, #fff5fa 0%, #fce7f3 58%, #e9d5ff 100%)',
                boxShadow:
                  '0 -8px 34px rgba(249,168,212,0.68), 0 4px 16px rgba(0,0,0,0.4)',
                border: '1px solid rgba(244,114,182,0.45)',
                transform: letterRising
                  ? 'translate3d(0, -56%, 0) scale(1.03)'
                  : flapOpen
                    ? 'translate3d(0, -14%, 0)'
                    : 'translate3d(0, 6%, 0)',
                opacity: flapOpen ? 1 : 0.72,
                transition:
                  'transform 1.65s cubic-bezier(0.22, 0.9, 0.3, 1), opacity 0.9s ease',
                zIndex: 2,
              }}
            >
              <div className="flex flex-col items-center justify-start pt-5 px-6 opacity-75">
                <div className="w-10 h-[1.5px] bg-pink-400/70 mb-3 rounded-full" />
                <p className="font-arabic-poetic text-sm sm:text-base text-purple-950 font-bold tracking-normal">
                  عيد ميلاد سعيد يا RIM ❤️
                </p>
                <div className="mt-3 w-3/4 h-[1px] bg-pink-300/70" />
                <div className="mt-2 w-2/3 h-[1px] bg-pink-300/55" />
                <div className="mt-2 w-1/2 h-[1px] bg-pink-300/45" />
              </div>
            </div>

            {/* 3. Front Folded Side & Bottom Pocket Flaps (crisp SVG satin geometry) */}
            <svg
              viewBox="0 0 400 274"
              preserveAspectRatio="none"
              aria-hidden="true"
              className="absolute inset-0 w-full h-full rounded-[10px] overflow-hidden pointer-events-none"
              style={{ zIndex: 4 }}
            >
              <defs>
                <linearGradient id="envLeftGrad" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#6b1f5b" />
                  <stop offset="55%" stopColor="#4c154a" />
                  <stop offset="100%" stopColor="#2e0c35" />
                </linearGradient>
                <linearGradient id="envRightGrad" x1="1" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#772364" />
                  <stop offset="55%" stopColor="#4e164c" />
                  <stop offset="100%" stopColor="#2a0a31" />
                </linearGradient>
                <linearGradient id="envBottomGrad" x1="0.5" y1="0" x2="0.5" y2="1">
                  <stop offset="0%" stopColor="#8d2969" />
                  <stop offset="35%" stopColor="#5c1a4f" />
                  <stop offset="100%" stopColor="#2b0c33" />
                </linearGradient>
                <linearGradient id="foilStroke" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="rgba(249,168,212,0.18)" />
                  <stop offset="50%" stopColor="rgba(253,242,248,0.52)" />
                  <stop offset="100%" stopColor="rgba(249,168,212,0.18)" />
                </linearGradient>
              </defs>

              {/* Left inner fold */}
              <polygon points="0,0 206,144 0,274" fill="url(#envLeftGrad)" />
              {/* Right inner fold */}
              <polygon points="400,0 194,144 400,274" fill="url(#envRightGrad)" />
              {/* Bottom triangle fold with delicate shadow */}
              <polygon
                points="0,274 200,126 400,274"
                fill="url(#envBottomGrad)"
              />
              {/* Delicate rose-gold crease highlights */}
              <polyline
                points="0,274 200,126 400,274"
                fill="none"
                stroke="url(#foilStroke)"
                strokeWidth="1.2"
              />
              <line
                x1="0"
                y1="0"
                x2="200"
                y2="126"
                stroke="rgba(249,168,212,0.16)"
                strokeWidth="0.9"
              />
              <line
                x1="400"
                y1="0"
                x2="200"
                y2="126"
                stroke="rgba(249,168,212,0.16)"
                strokeWidth="0.9"
              />
            </svg>

            {/* Inner bottom corner sheen border */}
            <div
              aria-hidden="true"
              className="absolute inset-0 rounded-[10px] pointer-events-none"
              style={{
                border: '1px solid rgba(249,168,212,0.3)',
                boxShadow: 'inset 0 0 22px rgba(244,114,182,0.14)',
                zIndex: 5,
              }}
            />

            {/* 4. Top 3D Rotating Flap */}
            <div
              aria-hidden="true"
              className="absolute left-0 top-0 w-full h-[58%] preserve-3d pointer-events-none"
              style={{
                transformOrigin: 'top center',
                transform: flapOpen ? 'rotateX(176deg)' : 'rotateX(0deg)',
                transition: 'transform 2.25s cubic-bezier(0.22, 0.88, 0.32, 1)',
                zIndex: flapOpen ? 1 : 7,
              }}
            >
              {/* Front (outer satin rose-plum face) */}
              <div className="absolute inset-0 backface-hidden">
                <svg
                  viewBox="0 0 400 158"
                  preserveAspectRatio="none"
                  className="w-full h-full overflow-visible"
                  style={{
                    filter: 'drop-shadow(0 12px 18px rgba(10,2,18,0.58))',
                  }}
                >
                  <defs>
                    <linearGradient id="topFlapOuter" x1="0.5" y1="0" x2="0.5" y2="1">
                      <stop offset="0%" stopColor="#9f3274" />
                      <stop offset="52%" stopColor="#6f215d" />
                      <stop offset="100%" stopColor="#421244" />
                    </linearGradient>
                    <linearGradient id="flapTrim" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor="rgba(249,168,212,0.22)" />
                      <stop offset="50%" stopColor="rgba(255,245,250,0.68)" />
                      <stop offset="100%" stopColor="rgba(249,168,212,0.22)" />
                    </linearGradient>
                  </defs>
                  <path
                    d="M 4,0 L 396,0 L 210,148 Q 200,156 190,148 Z"
                    fill="url(#topFlapOuter)"
                  />
                  <path
                    d="M 4,0 L 190,148 Q 200,156 210,148 L 396,0"
                    fill="none"
                    stroke="url(#flapTrim)"
                    strokeWidth="1.5"
                  />
                </svg>
              </div>

              {/* Back (luminous blush-rose inner foil lining) */}
              <div
                className="absolute inset-0 backface-hidden"
                style={{ transform: 'rotateX(180deg)' }}
              >
                <svg
                  viewBox="0 0 400 158"
                  preserveAspectRatio="none"
                  className="w-full h-full"
                >
                  <defs>
                    <linearGradient id="topFlapInner" x1="0.5" y1="0" x2="0.5" y2="1">
                      <stop offset="0%" stopColor="#3c113d" />
                      <stop offset="65%" stopColor="#832864" />
                      <stop offset="100%" stopColor="#f9a8d4" />
                    </linearGradient>
                  </defs>
                  <path
                    d="M 4,0 L 396,0 L 210,148 Q 200,156 190,148 Z"
                    fill="url(#topFlapInner)"
                  />
                  <path
                    d="M 16,6 L 384,6 L 200,142 Z"
                    fill="none"
                    stroke="rgba(255,240,248,0.45)"
                    strokeWidth="1"
                  />
                </svg>
              </div>
            </div>

            {/* 5. Sculpted 3D Wax Heart Seal */}
            <div
              aria-hidden="true"
              className="absolute left-1/2 pointer-events-none"
              style={{
                top: '54%',
                width: '66px',
                height: '66px',
                zIndex: 10,
                transform: 'translate(-50%, -50%)',
                animation: isOpening
                  ? 'sealPop 0.95s cubic-bezier(0.22, 1, 0.36, 1) forwards'
                  : 'none',
              }}
            >
              {/* Soft crimson-rose seal glow */}
              <div
                className="absolute inset-0 rounded-full"
                style={{
                  background:
                    'radial-gradient(circle, rgba(244,114,182,0.58) 0%, transparent 72%)',
                  filter: 'blur(8px)',
                  transform: 'scale(1.3)',
                }}
              />
              <svg
                viewBox="0 0 80 80"
                className="relative w-full h-full drop-shadow-[0_6px_12px_rgba(0,0,0,0.68)]"
              >
                <defs>
                  <radialGradient id="waxBody" cx="35%" cy="30%" r="72%">
                    <stop offset="0%" stopColor="#fb7185" />
                    <stop offset="38%" stopColor="#be185d" />
                    <stop offset="78%" stopColor="#831843" />
                    <stop offset="100%" stopColor="#4c0519" />
                  </radialGradient>
                  <radialGradient id="waxRim" cx="50%" cy="50%" r="50%">
                    <stop offset="70%" stopColor="rgba(253,242,248,0)" />
                    <stop offset="92%" stopColor="rgba(255,205,222,0.45)" />
                    <stop offset="100%" stopColor="rgba(0,0,0,0.35)" />
                  </radialGradient>
                </defs>
                {/* Organic hand-pressed wax disc */}
                <path
                  d="M40 5 C49 4, 58 8, 65 15 C73 23, 76 33, 75 43 C74 54, 67 64, 57 70 C47 76, 34 76, 23 71 C13 65, 5 55, 5 42 C5 30, 10 19, 19 12 C26 7, 33 5, 40 5 Z"
                  fill="url(#waxBody)"
                />
                {/* Inner pressed ring */}
                <circle
                  cx="40"
                  cy="40"
                  r="25"
                  fill="none"
                  stroke="rgba(255,228,238,0.38)"
                  strokeWidth="1.6"
                />
                <circle cx="40" cy="40" r="32" fill="url(#waxRim)" />
                {/* Embossed wax heart */}
                <path
                  d="M40 53.5 C40 53.5 24 43.2 24 33.4 C24 28.1 28.1 24.5 32.8 24.5 C35.9 24.5 38.6 26.2 40 28.7 C41.4 26.2 44.1 24.5 47.2 24.5 C51.9 24.5 56 28.1 56 33.4 C56 43.2 40 53.5 40 53.5 Z"
                  fill="#ffe4ef"
                  fillOpacity="0.92"
                  filter="drop-shadow(0 1px 2px rgba(76,5,25,0.65))"
                />
                {/* Subtle specular sheen */}
                <ellipse
                  cx="31"
                  cy="21"
                  rx="8"
                  ry="3.5"
                  transform="rotate(-24 31 21)"
                  fill="rgba(255,255,255,0.28)"
                />
              </svg>
            </div>
          </div>
        </button>
      </div>

      {/* Bottom instruction */}
      <div
        className="mt-12 sm:mt-14 text-center transition-all duration-700"
        style={{
          opacity: isOpening ? 0 : 1,
          transform: isOpening ? 'translate3d(0, 18px, 0)' : 'translate3d(0, 0, 0)',
        }}
      >
        <p className="hint-pulse font-arabic-ui text-[15px] sm:text-[16px] text-pink-100/90 font-medium tracking-wide">
          اضغطي على الظرف باش تفتحي المفاجأة <span aria-hidden="true">❤️</span>
        </p>
      </div>
    </section>
  );
}
