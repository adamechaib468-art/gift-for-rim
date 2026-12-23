import { useCallback, useEffect, useRef, useState } from 'react';
import { RotateCcw, Maximize2, Minimize2 } from 'lucide-react';

interface GalaxyPortraitSceneProps {
  onAssemblyComplete: () => void;
  onReplayStart: () => void;
}

type FramingMode = 'portrait' | 'full';

const PHOTO_SRC = '/assets/aistudio/IMG_5129_22f5ecfc.jpeg';

// Multilingual luminous love & birthday phrases used to build the dense horizontal text portrait
const TEXT_PHRASES = [
  'I love you',
  "Je t'aime",
  'أحبك',
  'RIM',
  'Happy Birthday',
  'Te amo',
  'Ti amo',
  'Ich liebe dich',
  'Seni seviyorum',
  '愛してる',
  '사랑해',
  'Forever',
  'أجمل أخت',
  'My Star',
  'Mahal kita',
  'Kocham cię',
  'Eu te amo',
  'Ek is lief vir jou',
  'Anh yêu em',
  'كل عام',
  'وأنت بخير',
  'Jag älskar dig',
  'Ik hou van jou',
  'Jeg elsker dig',
  'Te iubesc',
  'نجمتي',
];

const SHORT_FRAGMENTS = [
  'I love you',
  'RIM',
  "Je t'aime",
  'أحبك',
  'Te amo',
  'Ti amo',
  'Forever',
  'My Star',
  'Seni seviyorum',
  'Happy Bday',
  'أجمل أخت',
  '愛してる',
  '사랑해',
  'Eu te amo',
];

interface FlyingFragment {
  /** Target position normalized 0..1 inside portrait rect */
  tx: number;
  ty: number;
  /** Starting cosmic position normalized relative to canvas (can be outside 0..1) */
  sx: number;
  sy: number;
  /** Spiral swirl curvature direction & magnitude */
  swirl: number;
  /** Delay in seconds (outer contours arrive first, center faces crystallize smoothly) */
  delay: number;
  /** Individual flight duration in seconds */
  duration: number;
  /** Text fragment or star */
  text: string;
  isStar: boolean;
  fontSize: number;
  luma: number;
  r: number;
  g: number;
  b: number;
  twinklePhase: number;
  /** Subtle interactive offset when finger/cursor brushes the portrait */
  ox: number;
  oy: number;
  ovx: number;
  ovy: number;
}

interface OrbitStar {
  angle: number;
  rx: number;
  ry: number;
  speed: number;
  size: number;
  alpha: number;
  phase: number;
  color: string;
}

interface ShimmerGlint {
  nx: number;
  ny: number;
  life: number;
  maxLife: number;
  text: string;
  size: number;
  isPink: boolean;
}

interface PreparedPortrait {
  aspect: number;
  textCanvas: HTMLCanvasElement;
  glowCanvas: HTMLCanvasElement;
  particles: FlyingFragment[];
  width: number;
  height: number;
}

function clamp(v: number, lo = 0, hi = 1): number {
  return v < lo ? lo : v > hi ? hi : v;
}

function easeOutExpo(t: number): number {
  return t >= 1 ? 1 : 1 - Math.pow(2, -9.2 * t);
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

/**
 * Samples the exact original photograph, sharpens facial details, applies a
 * soft organic vignette mask (preserving both people's original identities,
 * clothing, poses, and features), and builds:
 *   1. A razor-sharp dense horizontal luminous text portrait canvas (exact IMG_6118 style)
 *   2. A subtle additive bloom layer for peak facial & highlight glow
 *   3. Thousands of animated flying text-fragment & star particles weighted by brightness & contours
 */
function buildPortraitData(
  img: HTMLImageElement,
  framing: FramingMode,
  isMobile: boolean
): PreparedPortrait {
  const natW = img.naturalWidth || 1080;
  const natH = img.naturalHeight || 1920;

  // Careful framing keeping BOTH siblings crisp, faithful, and unmistakable.
  // 'portrait': upper-body close focus (faces & torsos huge, matching reference density)
  // 'full': full-length composition from head to shoes
  const crop =
    framing === 'portrait'
      ? {
          sx: natW * 0.05,
          sy: natH * 0.08,
          sw: natW * 0.9,
          sh: natH * 0.56,
        }
      : {
          sx: natW * 0.03,
          sy: natH * 0.05,
          sw: natW * 0.94,
          sh: natH * 0.93,
        };

  const aspect = crop.sw / crop.sh;

  // Offscreen pixel sampling canvas (balanced resolution for crisp detail + instant build)
  const sampleW = 240;
  const sampleH = Math.round(sampleW / aspect);
  const sampleCanvas = document.createElement('canvas');
  sampleCanvas.width = sampleW;
  sampleCanvas.height = sampleH;
  const sCtx = sampleCanvas.getContext('2d', { willReadFrequently: true });
  if (!sCtx) {
    const empty = document.createElement('canvas');
    return {
      aspect,
      textCanvas: empty,
      glowCanvas: empty,
      particles: [],
      width: 1,
      height: 1,
    };
  }

  sCtx.drawImage(
    img,
    crop.sx,
    crop.sy,
    crop.sw,
    crop.sh,
    0,
    0,
    sampleW,
    sampleH
  );

  const imgData = sCtx.getImageData(0, 0, sampleW, sampleH);
  const px = imgData.data;
  const total = sampleW * sampleH;

  // 1. Raw luminance
  const rawLuma = new Float32Array(total);
  for (let i = 0; i < total; i++) {
    const p = i * 4;
    rawLuma[i] = (0.299 * px[p] + 0.587 * px[p + 1] + 0.114 * px[p + 2]) / 255;
  }

  // 2. Box blur 3x3 for unsharp mask sharpening (keeps eyes, nose, lips, curls crisp)
  const blurred = new Float32Array(total);
  for (let y = 0; y < sampleH; y++) {
    for (let x = 0; x < sampleW; x++) {
      let sum = 0;
      let count = 0;
      for (let dy = -1; dy <= 1; dy++) {
        const ny = y + dy;
        if (ny < 0 || ny >= sampleH) continue;
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx;
          if (nx < 0 || nx >= sampleW) continue;
          sum += rawLuma[ny * sampleW + nx];
          count++;
        }
      }
      blurred[y * sampleW + x] = sum / count;
    }
  }

  // 3. Apply soft subject-centered sharpening + face illumination lift + organic vignette mask
  // Collect subject percentiles for ideal high-contrast silver-white range
  const subjectVals: number[] = [];
  for (let y = Math.floor(sampleH * 0.1); y < Math.floor(sampleH * 0.85); y += 2) {
    for (let x = Math.floor(sampleW * 0.12); x < Math.floor(sampleW * 0.88); x += 2) {
      subjectVals.push(rawLuma[y * sampleW + x]);
    }
  }
  subjectVals.sort((a, b) => a - b);
  const lowPct = subjectVals[Math.floor(subjectVals.length * 0.04)] ?? 0.03;
  const highPct = subjectVals[Math.floor(subjectVals.length * 0.965)] ?? 0.92;
  const span = Math.max(0.25, highPct - lowPct);

  const luma = new Float32Array(total);
  const edge = new Float32Array(total);

  // Centers for gentle facial highlight lift (preserves likeness, prevents her shaded cheek from dropping to black)
  const leftFace =
    framing === 'portrait'
      ? { x: 0.36, y: 0.28, rx: 0.16, ry: 0.16, boost: 0.26 }
      : { x: 0.37, y: 0.2, rx: 0.14, ry: 0.1, boost: 0.26 };
  const rightFace =
    framing === 'portrait'
      ? { x: 0.65, y: 0.21, rx: 0.16, ry: 0.16, boost: 0.14 }
      : { x: 0.64, y: 0.16, rx: 0.14, ry: 0.1, boost: 0.14 };

  for (let y = 0; y < sampleH; y++) {
    const ny = y / (sampleH - 1);
    for (let x = 0; x < sampleW; x++) {
      const nx = x / (sampleW - 1);
      const idx = y * sampleW + x;

      // Unsharp mask for razor-sharp facial features & garment seams
      let v = rawLuma[idx] + 1.05 * (rawLuma[idx] - blurred[idx]);
      v = (v - lowPct) / span;
      v = clamp(v, 0, 1);

      // Gentle S-curve / gamma lift so dark denim & faces have rich sculptural midtones
      v = Math.pow(v, 0.84);

      // Soft facial prominence boost so both faces remain unmistakably recognizable
      const dLF = Math.hypot((nx - leftFace.x) / leftFace.rx, (ny - leftFace.y) / leftFace.ry);
      const dRF = Math.hypot((nx - rightFace.x) / rightFace.rx, (ny - rightFace.y) / rightFace.ry);
      const lfLift = dLF < 1.35 ? Math.exp(-dLF * dLF * 1.4) * leftFace.boost : 0;
      const rfLift = dRF < 1.35 ? Math.exp(-dRF * dRF * 1.4) * rightFace.boost : 0;
      // Preserve dark features (eyebrows/eyes/pupils) while lifting midtone skin
      v = clamp(v + (lfLift + rfLift) * Math.pow(v, 0.55) * (1 - v * 0.45), 0, 1);

      // Soft organic vignette fading cleanly into pure deep black cosmos (matching IMG_6118)
      const vx = (nx - 0.5) / 0.51;
      const vy = (ny - 0.48) / 0.53;
      const rEll = Math.sqrt(vx * vx + vy * vy);
      const vignette = clamp(1 - Math.pow(Math.max(0, rEll - 0.52) / 0.49, 1.85), 0, 1);

      // Suppress the top busy background slightly outside the heads while preserving full heads
      const headHaloDist = Math.min(dLF, dRF);
      const subjectKeep = headHaloDist < 1.45 ? 1 : 0.7;
      const topFade = ny < 0.045 ? clamp(ny / 0.045, 0, 1) : 1;
      const bottomFade =
        framing === 'portrait' && ny > 0.86
          ? clamp((1 - ny) / 0.14, 0, 1)
          : ny > 0.94
            ? clamp((1 - ny) / 0.06, 0, 1)
            : 1;

      // Gently darken extreme bright building pillars behind the upper outer corners
      const cornerSuppress =
        ny < 0.42 && (nx < 0.16 || nx > 0.84) ? 0.42 : 1.0;

      const finalMask =
        vignette * topFade * bottomFade * (subjectKeep === 1 ? 1 : cornerSuppress);

      // Slight contrast pop on final masked luminance
      let masked = v * finalMask;
      // Make bright highlights shine even cleaner while deep blacks stay pure black
      if (masked < 0.04) masked *= 0.25;
      luma[idx] = clamp(masked, 0, 1);
    }
  }

  // 4. Sobel edge strength (for subtle contour definition & outer-contour particle weighting)
  for (let y = 1; y < sampleH - 1; y++) {
    for (let x = 1; x < sampleW - 1; x++) {
      const i = y * sampleW + x;
      const gx =
        -luma[i - sampleW - 1] +
        luma[i - sampleW + 1] -
        2 * luma[i - 1] +
        2 * luma[i + 1] -
        luma[i + sampleW - 1] +
        luma[i + sampleW + 1];
      const gy =
        -luma[i - sampleW - 1] -
        2 * luma[i - sampleW] -
        luma[i - sampleW + 1] +
        luma[i + sampleW - 1] +
        2 * luma[i + sampleW] +
        luma[i + sampleW + 1];
      edge[i] = clamp(Math.sqrt(gx * gx + gy * gy) * 1.15, 0, 1);
    }
  }

  const sampleLumaAt = (nx: number, ny: number) => {
    const x = Math.min(sampleW - 1, Math.max(0, Math.round(nx * (sampleW - 1))));
    const y = Math.min(sampleH - 1, Math.max(0, Math.round(ny * (sampleH - 1))));
    const idx = y * sampleW + x;
    return { l: luma[idx], e: edge[idx] };
  };

  // Color ramp faithful to IMG_6118: pure silver-white highlights, delicate pale pink/lavender midtones, dark plum-silver shadows
  const colorForLuma = (v: number): [number, number, number] => {
    if (v > 0.8) {
      return [255, 252, 255]; // Crisp incandescent white
    }
    if (v > 0.56) {
      const t = (v - 0.56) / 0.24;
      return [
        Math.round(244 + 11 * t),
        Math.round(218 + 34 * t),
        Math.round(234 + 21 * t),
      ]; // Luminous silver-blush pearl
    }
    if (v > 0.3) {
      const t = (v - 0.3) / 0.26;
      return [
        Math.round(192 + 52 * t),
        Math.round(166 + 52 * t),
        Math.round(196 + 38 * t),
      ]; // Pale dusty rose-silver
    }
    const t = clamp(v / 0.3, 0, 1);
    return [
      Math.round(92 + 100 * t),
      Math.round(78 + 88 * t),
      Math.round(112 + 84 * t),
    ]; // Subtle cool shadow violet-silver
  };

  // 5. Build razor-sharp dense horizontal text portrait offscreen canvas
  const renderW = isMobile ? 860 : 1080;
  const renderH = Math.round(renderW / aspect);
  const textCanvas = document.createElement('canvas');
  textCanvas.width = renderW;
  textCanvas.height = renderH;
  const tCtx = textCanvas.getContext('2d');

  if (tCtx) {
    tCtx.clearRect(0, 0, renderW, renderH);
    tCtx.textBaseline = 'top';
    tCtx.textAlign = 'left';

    // Ultra-dense horizontal rows mimicking the exact visual rhythm of IMG_6118
    const rowHeight = isMobile ? 5.8 : 6.2;
    const fontPx = rowHeight * 0.96;
    const totalRows = Math.floor(renderH / rowHeight);

    let phraseCursor = 0;

    for (let row = 0; row < totalRows; row++) {
      const y = row * rowHeight;
      const ny = (y + rowHeight * 0.5) / renderH;

      // Build continuous seamless multilingual text line for this row
      // Keep Arabic words intact so cursive ligatures stay connected and natural
      const segments: Array<{ text: string; isArabic: boolean }> = [];
      let totalChars = (row * 17) % 13;
      while (totalChars < 245) {
        const p = TEXT_PHRASES[(phraseCursor++) % TEXT_PHRASES.length];
        const isArabic = /[\u0600-\u06FF]/.test(p);
        segments.push({ text: p, isArabic });
        totalChars += p.length + 2;
      }

      // Render crisp per-character (Latin) or per-word (Arabic) luminance sampled directly from the exact photo pixel!
      let x = -((row * 13) % 28);
      const isHighlightRow = row % 2 === 0;
      tCtx.font = `600 ${fontPx.toFixed(2)}px "Helvetica Neue", Arial, "Tajawal", sans-serif`;

      for (let s = 0; s < segments.length && x < renderW; s++) {
        const seg = segments[s];
        if (seg.isArabic) {
          const w = tCtx.measureText(seg.text).width;
          const cx = x + w * 0.5;
          const nx = cx / renderW;
          if (nx >= 0 && nx <= 1) {
            const { l, e } = sampleLumaAt(nx, ny);
            const lum = clamp(l * 0.96 + e * 0.24, 0, 1);
            if (lum > 0.045) {
              const [r, g, b] = colorForLuma(lum);
              const alpha = clamp(
                Math.pow(lum, 1.05) * (isHighlightRow ? 1.04 : 0.96),
                0.04,
                1
              );
              tCtx.save();
              tCtx.direction = 'rtl';
              tCtx.textAlign = 'center';
              tCtx.fillStyle = `rgba(${r},${g},${b},${alpha.toFixed(3)})`;
              tCtx.fillText(seg.text, cx, y);
              if (lum > 0.66) {
                tCtx.fillStyle = `rgba(255,248,252,${((lum - 0.58) * 1.15).toFixed(3)})`;
                tCtx.fillText(seg.text, cx, y);
              }
              tCtx.restore();
            }
          }
          x += w + fontPx * 0.68;
        } else {
          for (let c = 0; c < seg.text.length && x < renderW; c++) {
            const ch = seg.text[c];
            const chW = Math.max(fontPx * 0.42, tCtx.measureText(ch).width);
            if (ch === ' ') {
              x += chW * 0.62;
              continue;
            }
            const cx = x + chW * 0.5;
            const nx = cx / renderW;
            if (nx >= 0 && nx <= 1) {
              const { l, e } = sampleLumaAt(nx, ny);
              const lum = clamp(l * 0.96 + e * 0.24, 0, 1);

              if (lum > 0.045) {
                const [r, g, b] = colorForLuma(lum);
                const alpha = clamp(
                  Math.pow(lum, 1.05) * (isHighlightRow ? 1.04 : 0.96),
                  0.04,
                  1
                );
                tCtx.fillStyle = `rgba(${r},${g},${b},${alpha.toFixed(3)})`;
                tCtx.fillText(ch, x, y);

                if (lum > 0.66) {
                  tCtx.fillStyle = `rgba(255,248,252,${((lum - 0.58) * 1.15).toFixed(3)})`;
                  tCtx.fillText(ch, x, y);
                }
              }
            }
            x += chW * 0.9;
          }
          x += fontPx * 0.62;
        }
      }
    }
  }

  // 6. Soft incandescent bloom layer derived strictly from the luminous text itself
  const glowCanvas = document.createElement('canvas');
  glowCanvas.width = Math.round(renderW * 0.45);
  glowCanvas.height = Math.round(renderH * 0.45);
  const gCtx = glowCanvas.getContext('2d');
  if (gCtx) {
    gCtx.filter = 'blur(7px) brightness(1.25)';
    gCtx.drawImage(textCanvas, 0, 0, glowCanvas.width, glowCanvas.height);
    gCtx.filter = 'none';
  }

  // 7. Generate thousands of animated flying text-fragment & star particles
  //    sampled directly from the portrait's brightness + contour map
  const targetParticles = isMobile ? 3600 : 5400;
  const particles: FlyingFragment[] = [];
  const stepX = Math.max(2, Math.floor(Math.sqrt((sampleW * sampleH) / (targetParticles * 1.45))));
  const stepY = stepX;

  for (let y = 0; y < sampleH; y += stepY) {
    for (let x = 0; x < sampleW; x += stepX) {
      const idx = y * sampleW + x;
      const l = luma[idx];
      const e = edge[idx];
      const strength = clamp(l * 0.85 + e * 0.55, 0, 1);

      if (strength < 0.085) continue;
      // Probability-weighted sampling keeps faces & bright contours super dense
      if (Math.random() > clamp(strength * 1.25 + 0.12, 0.15, 0.98)) continue;

      const nx = (x + (Math.random() - 0.5) * stepX * 0.65) / (sampleW - 1);
      const ny = (y + (Math.random() - 0.5) * stepY * 0.65) / (sampleH - 1);

      // Distance from portrait center (0 = center/faces, ~1 = outer silhouette edges)
      const distFromCenter = Math.hypot((nx - 0.5) / 0.48, (ny - 0.44) / 0.48);

      // Outer contours assemble FIRST -> sweeping magically inward toward the faces!
      const outerFirst = clamp(1.0 - clamp(distFromCenter, 0, 1), 0, 1);
      const delay = 0.15 + outerFirst * 2.45 + Math.random() * 0.95;
      const duration = 1.6 + Math.random() * 1.15;

      // Cosmic scatter starting point all around 360°
      const angle = Math.atan2(ny - 0.48, nx - 0.5) + (Math.random() - 0.5) * 2.1;
      const scatterR = 0.65 + Math.random() * 0.95;
      const sx = 0.5 + Math.cos(angle) * scatterR;
      const sy = 0.5 + Math.sin(angle) * scatterR;

      const [r, g, b] = colorForLuma(strength);
      const isStar = Math.random() > 0.62 || strength < 0.22;
      const text = isStar
        ? ''
        : SHORT_FRAGMENTS[Math.floor(Math.random() * SHORT_FRAGMENTS.length)];

      particles.push({
        tx: nx,
        ty: ny,
        sx,
        sy,
        swirl: (Math.random() > 0.5 ? 1 : -1) * (0.14 + Math.random() * 0.34),
        delay,
        duration,
        text,
        isStar,
        fontSize: isStar ? 1.1 + strength * 2.0 : 5.2 + strength * 2.8,
        luma: strength,
        r,
        g,
        b,
        twinklePhase: Math.random() * Math.PI * 2,
        ox: 0,
        oy: 0,
        ovx: 0,
        ovy: 0,
      });

      if (particles.length >= targetParticles) break;
    }
    if (particles.length >= targetParticles) break;
  }

  return {
    aspect,
    textCanvas,
    glowCanvas,
    particles,
    width: renderW,
    height: renderH,
  };
}

function drawTinyStar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number
) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const rad = i % 2 === 0 ? r : r * 0.26;
    const a = (i * Math.PI) / 4;
    if (i === 0) ctx.moveTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad);
    else ctx.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad);
  }
  ctx.closePath();
  ctx.fill();
}

export default function GalaxyPortraitScene({
  onAssemblyComplete,
  onReplayStart,
}: GalaxyPortraitSceneProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const portraitRef = useRef<PreparedPortrait | null>(null);
  const animStartRef = useRef<number>(0);
  const completeFiredRef = useRef<boolean>(false);
  const pointerRef = useRef<{ x: number; y: number; active: boolean }>({
    x: -9999,
    y: -9999,
    active: false,
  });

  const [framing, setFraming] = useState<FramingMode>('portrait');
  const [imageReady, setImageReady] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [showFinalText, setShowFinalText] = useState(false);
  const [entered, setEntered] = useState(false);
  const [replayNonce, setReplayNonce] = useState(0);

  const onCompleteRef = useRef(onAssemblyComplete);
  onCompleteRef.current = onAssemblyComplete;

  useEffect(() => {
    const id = window.requestAnimationFrame(() => setEntered(true));
    return () => window.cancelAnimationFrame(id);
  }, []);

  // Load original photograph exactly as supplied
  useEffect(() => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    img.onload = () => {
      imgRef.current = img;
      setImageReady(true);
    };
    img.onerror = () => {
      setLoadError(true);
    };
    img.src = PHOTO_SRC;
  }, []);

  // Rebuild luminous text portrait whenever image loads, framing changes, or replay triggers
  useEffect(() => {
    if (!imageReady || !imgRef.current) return;
    const isMobile = window.innerWidth < 768;
    portraitRef.current = buildPortraitData(imgRef.current, framing, isMobile);
    animStartRef.current = performance.now();
    completeFiredRef.current = false;
    setShowFinalText(false);
  }, [imageReady, framing, replayNonce]);

  const handleReplay = useCallback(() => {
    onReplayStart();
    setReplayNonce((n) => n + 1);
  }, [onReplayStart]);

  const handleToggleFraming = useCallback(() => {
    setFraming((f) => (f === 'portrait' ? 'full' : 'portrait'));
  }, []);

  // Main 60fps Canvas 2D reconstruction & living galaxy portrait renderer
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let width = canvas.clientWidth || window.innerWidth;
    let height = canvas.clientHeight || window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = canvas.clientWidth || window.innerWidth;
      height = canvas.clientHeight || window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    // Small mask canvas used to reveal the crisp horizontal text portrait smoothly from outer edges inward
    const maskCanvas = document.createElement('canvas');
    const maskCtx = maskCanvas.getContext('2d');

    // Orbiting delicate stars circling the completed portrait
    const orbitStars: OrbitStar[] = Array.from({ length: 42 }, (_, i) => ({
      angle: (i / 42) * Math.PI * 2 + Math.random() * 0.2,
      rx: 0.52 + Math.random() * 0.14,
      ry: 0.49 + Math.random() * 0.11,
      speed: (Math.random() > 0.2 ? 1 : -1) * (0.08 + Math.random() * 0.14),
      size: 1.0 + Math.random() * 2.5,
      alpha: 0.35 + Math.random() * 0.58,
      phase: Math.random() * Math.PI * 2,
      color:
        Math.random() > 0.5
          ? '255,255,255'
          : Math.random() > 0.35
            ? '249,168,212'
            : '216,180,254',
    }));

    const glints: ShimmerGlint[] = [];
    let glintTimer = 0.2;

    const handlePointerMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      pointerRef.current = {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
        active: true,
      };
    };

    const handlePointerLeave = () => {
      pointerRef.current.active = false;
    };

    canvas.addEventListener('pointermove', handlePointerMove, { passive: true });
    canvas.addEventListener('pointerdown', handlePointerMove, { passive: true });
    canvas.addEventListener('pointerup', handlePointerLeave, { passive: true });
    canvas.addEventListener('pointerleave', handlePointerLeave, { passive: true });
    window.addEventListener('resize', resize, { passive: true });

    let rafId = 0;
    let lastNow = performance.now();

    const render = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;
      ctx.clearRect(0, 0, width, height);

      const portrait = portraitRef.current;
      if (!portrait) {
        rafId = window.requestAnimationFrame(render);
        return;
      }

      const elapsed = Math.max(0, (now - animStartRef.current) / 1000);
      const tAnim = prefersReducedMotion ? Math.max(elapsed, 6.0) : elapsed;

      // Trigger final text reveal & celebratory music bloom once reconstruction is nearly complete
      if (!completeFiredRef.current && tAnim >= 4.45) {
        completeFiredRef.current = true;
        setShowFinalText(true);
        onCompleteRef.current();
      }

      // Compute generous centered portrait rectangle inside the canvas stage
      const padX = width < 640 ? 10 : 28;
      const padY = width < 640 ? 6 : 14;
      const availW = Math.max(120, width - padX * 2);
      const availH = Math.max(160, height - padY * 2);

      let drawW = availW;
      let drawH = drawW / portrait.aspect;
      if (drawH > availH) {
        drawH = availH;
        drawW = drawH * portrait.aspect;
      }

      // Subtle breathing life once assembled
      const breathe =
        tAnim > 4.6 ? 1 + Math.sin((tAnim - 4.6) * 0.72) * 0.0085 : 1;
      const bw = drawW * breathe;
      const bh = drawH * breathe;
      const ox = (width - bw) * 0.5;
      const oy = (height - bh) * 0.5;

      // 1. Deep cosmic black soft backdrop directly behind the portrait so text contrast matches IMG_6118
      const backingGrad = ctx.createRadialGradient(
        width * 0.5,
        oy + bh * 0.48,
        Math.min(bw, bh) * 0.14,
        width * 0.5,
        oy + bh * 0.48,
        Math.max(bw, bh) * 0.72
      );
      const backAlpha = clamp(tAnim / 2.2, 0, 1) * 0.92;
      backingGrad.addColorStop(0, `rgba(2, 1, 5, ${backAlpha.toFixed(3)})`);
      backingGrad.addColorStop(0.58, `rgba(4, 1, 9, ${(backAlpha * 0.86).toFixed(3)})`);
      backingGrad.addColorStop(1, 'rgba(4, 1, 9, 0)');
      ctx.fillStyle = backingGrad;
      ctx.fillRect(0, 0, width, height);

      // Soft ambient rose-violet aura behind the portrait core
      const auraGrad = ctx.createRadialGradient(
        width * 0.5,
        oy + bh * 0.42,
        0,
        width * 0.5,
        oy + bh * 0.42,
        Math.max(bw, bh) * 0.62
      );
      const auraStrength = clamp((tAnim - 0.8) / 3.4, 0, 1) * (0.2 + 0.06 * Math.sin(tAnim * 1.1));
      auraGrad.addColorStop(0, `rgba(244, 114, 182, ${(auraStrength * 0.55).toFixed(3)})`);
      auraGrad.addColorStop(0.42, `rgba(147, 51, 234, ${(auraStrength * 0.32).toFixed(3)})`);
      auraGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = auraGrad;
      ctx.fillRect(0, 0, width, height);

      // 2. Smooth Outer-to-Center Solidification of the Razor-Sharp Dense Horizontal Text Portrait
      const settleProgress = clamp((tAnim - 1.35) / 3.55, 0, 1);
      if (settleProgress > 0 && maskCtx) {
        const mw = Math.max(1, Math.round(bw));
        const mh = Math.max(1, Math.round(bh));
        if (maskCanvas.width !== mw || maskCanvas.height !== mh) {
          maskCanvas.width = mw;
          maskCanvas.height = mh;
        }
        maskCtx.clearRect(0, 0, mw, mh);

        if (settleProgress >= 0.995) {
          // Fully assembled ultra-crisp text portrait!
          ctx.save();
          // Subtle glowing bloom layer beneath
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = 0.36 + 0.07 * Math.sin(tAnim * 1.35);
          ctx.drawImage(portrait.glowCanvas, ox, oy, bw, bh);
          ctx.globalCompositeOperation = 'source-over';
          ctx.globalAlpha = 1;
          ctx.drawImage(portrait.textCanvas, ox, oy, bw, bh);

          // Delicate traveling horizontal shimmer wave keeping the text portrait alive
          const waveY = ((tAnim * 0.11) % 1.35) - 0.18;
          const sheen = ctx.createLinearGradient(0, oy + waveY * bh - 45, 0, oy + waveY * bh + 45);
          sheen.addColorStop(0, 'rgba(249,168,212,0)');
          sheen.addColorStop(0.5, 'rgba(255,235,246,0.14)');
          sheen.addColorStop(1, 'rgba(249,168,212,0)');
          ctx.globalCompositeOperation = 'screen';
          ctx.fillStyle = sheen;
          ctx.fillRect(ox, oy, bw, bh);
          ctx.restore();
        } else {
          // Progressive outer-contour-toward-center reveal matching particle arrival
          maskCtx.drawImage(portrait.textCanvas, 0, 0, mw, mh);
          maskCtx.globalCompositeOperation = 'destination-in';

          const outerRadius = Math.hypot(mw * 0.5, mh * 0.5);
          const innerClear = Math.max(0, outerRadius * (1 - easeOutCubic(settleProgress) * 1.15));
          const radGrad = maskCtx.createRadialGradient(
            mw * 0.5,
            mh * 0.44,
            innerClear,
            mw * 0.5,
            mh * 0.44,
            innerClear + outerRadius * 0.38
          );
          radGrad.addColorStop(0, `rgba(255,255,255,${(settleProgress * 0.32).toFixed(3)})`);
          radGrad.addColorStop(1, `rgba(255,255,255,${easeOutCubic(settleProgress).toFixed(3)})`);
          maskCtx.fillStyle = radGrad;
          maskCtx.fillRect(0, 0, mw, mh);
          maskCtx.globalCompositeOperation = 'source-over';

          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = easeOutCubic(settleProgress) * 0.32;
          ctx.drawImage(portrait.glowCanvas, ox, oy, bw, bh);
          ctx.globalCompositeOperation = 'source-over';
          ctx.globalAlpha = Math.min(1, settleProgress * 1.18);
          ctx.drawImage(maskCanvas, ox, oy, bw, bh);
          ctx.restore();
        }
      }

      // 3. Flying Luminous Text-Fragment & Star Particles
      //    During assembly: converge along spiral arcs from all directions into exact photo pixels!
      //    After assembly: subtle shimmering star dust + responsive finger/pointer ripple!
      const ptr = pointerRef.current;
      const particles = portrait.particles;
      ctx.save();
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'center';

      let lastFontSize = -1;

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const local = (tAnim - p.delay) / p.duration;
        if (local <= 0) continue;

        const prog = clamp(local, 0, 1);
        const eased = easeOutExpo(prog);

        // Once settled & text matrix is crisp, fade flying duplicate fragments softly into sparkling highlights
        const settledFade =
          tAnim > p.delay + p.duration + 0.35
            ? clamp(1 - (tAnim - (p.delay + p.duration + 0.35)) / 1.4, 0, 1)
            : 1;

        const twinkle =
          0.62 + 0.38 * Math.sin(tAnim * 2.8 + p.twinklePhase);

        // After settling, keep only high-sparkle twinkling stars & interactive rippled words active
        const isInteractive = Math.abs(p.ox) > 0.3 || Math.abs(p.oy) > 0.3;
        if (settledFade <= 0.01 && !isInteractive && !(p.isStar && p.luma > 0.68 && twinkle > 0.92)) {
          continue;
        }

        // Compute swirling flight trajectory from cosmic edge -> exact pixel coordinate
        const targetX = ox + p.tx * bw;
        const targetY = oy + p.ty * bh;
        const startX = ox + p.sx * bw;
        const startY = oy + p.sy * bh;

        const dx = targetX - startX;
        const dy = targetY - startY;
        const swirlAmt = (1 - eased) * p.swirl;

        let px = startX + dx * eased - dy * swirlAmt;
        let py = startY + dy * eased + dx * swirlAmt;

        // Gentle spring-damped ripple when finger glides over the portrait on iPhone
        if (ptr.active && eased > 0.92) {
          const pdx = px - ptr.x;
          const pdy = py - ptr.y;
          const pd = Math.hypot(pdx, pdy);
          const radius = width < 640 ? 64 : 88;
          if (pd < radius && pd > 0.5) {
            const force = (1 - pd / radius) * 26 * dt;
            p.ovx += (pdx / pd) * force * 6;
            p.ovy += (pdy / pd) * force * 6;
          }
        }
        p.ovx += -p.ox * 7.5 * dt;
        p.ovy += -p.oy * 7.5 * dt;
        const damp = Math.pow(0.08, dt);
        p.ovx *= damp;
        p.ovy *= damp;
        p.ox += p.ovx * dt * 10;
        p.oy += p.ovy * dt * 10;
        px += p.ox;
        py += p.oy;

        const arrivalFade = prog < 0.14 ? prog / 0.14 : 1;
        let alpha =
          arrivalFade *
          (0.32 + p.luma * 0.68) *
          twinkle *
          Math.max(settledFade, isInteractive ? 0.9 : p.isStar ? 0.55 : 0);

        alpha = clamp(alpha, 0, 1);
        if (alpha < 0.03) continue;

        ctx.fillStyle = `rgba(${p.r},${p.g},${p.b},${alpha.toFixed(3)})`;

        if (p.isStar) {
          const sr = p.fontSize * (prog < 0.85 ? 1.15 : 0.85);
          if (sr > 1.75 && p.luma > 0.55) {
            drawTinyStar(ctx, px, py, sr * 1.45);
          } else {
            ctx.beginPath();
            ctx.arc(px, py, sr, 0, Math.PI * 2);
            ctx.fill();
          }
        } else {
          const fSize = Math.round(p.fontSize * (prog < 0.7 ? 1.2 : 0.9));
          if (fSize !== lastFontSize) {
            lastFontSize = fSize;
            ctx.font = `500 ${fSize}px "Helvetica Neue", Arial, "Tajawal", sans-serif`;
          }
          ctx.fillText(p.text, px, py);
        }
      }

      // 4. Tiny shimmering text glints popping softly across the completed portrait
      if (tAnim > 3.6) {
        glintTimer -= dt;
        if (glintTimer <= 0 && glints.length < 18) {
          glintTimer = 0.22 + Math.random() * 0.35;
          // Sample random bright spot on portrait
          for (let attempt = 0; attempt < 6; attempt++) {
            const candidate =
              particles[Math.floor(Math.random() * particles.length)];
            if (candidate && candidate.luma > 0.45) {
              glints.push({
                nx: candidate.tx,
                ny: candidate.ty,
                life: 0,
                maxLife: 1.1 + Math.random() * 0.9,
                text: candidate.text || '✦',
                size: candidate.text ? 7.5 : 4.2,
                isPink: Math.random() > 0.48,
              });
              break;
            }
          }
        }

        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (let i = glints.length - 1; i >= 0; i--) {
          const g = glints[i];
          g.life += dt;
          if (g.life >= g.maxLife) {
            glints.splice(i, 1);
            continue;
          }
          const t = g.life / g.maxLife;
          const fade = Math.sin(t * Math.PI);
          const gx = ox + g.nx * bw;
          const gy = oy + g.ny * bh;
          ctx.fillStyle = g.isPink
            ? `rgba(249,168,212,${(fade * 0.72).toFixed(3)})`
            : `rgba(255,255,255,${(fade * 0.85).toFixed(3)})`;
          if (g.text === '✦') {
            drawTinyStar(ctx, gx, gy, g.size * (0.7 + fade * 0.55));
          } else {
            ctx.font = `600 ${g.size}px "Helvetica Neue", Arial, "Tajawal", sans-serif`;
            ctx.fillText(g.text, gx, gy);
          }
        }
        ctx.restore();
      }

      // 5. Delicate glowing stars orbiting gracefully around the portrait halo
      const orbitFade = clamp((tAnim - 1.8) / 2.2, 0, 1);
      if (orbitFade > 0) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const ocx = ox + bw * 0.5;
        const ocy = oy + bh * 0.47;
        for (let i = 0; i < orbitStars.length; i++) {
          const s = orbitStars[i];
          const a = s.angle + tAnim * s.speed;
          const sx = ocx + Math.cos(a) * bw * s.rx;
          const sy = ocy + Math.sin(a) * bh * s.ry;
          const tw = 0.55 + 0.45 * Math.sin(tAnim * 2.4 + s.phase);
          ctx.fillStyle = `rgba(${s.color},${(s.alpha * tw * orbitFade).toFixed(3)})`;
          if (s.size > 2.2) {
            drawTinyStar(ctx, sx, sy, s.size * 1.65);
          } else {
            ctx.beginPath();
            ctx.arc(sx, sy, s.size, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.restore();
      }

      ctx.restore();

      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(rafId);
      canvas.removeEventListener('pointermove', handlePointerMove);
      canvas.removeEventListener('pointerdown', handlePointerMove);
      canvas.removeEventListener('pointerup', handlePointerLeave);
      canvas.removeEventListener('pointerleave', handlePointerLeave);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <section
      aria-label="Galaxy Text Portrait"
      className="fixed inset-0 flex flex-col items-center justify-between pt-safe pb-safe px-safe overflow-hidden"
      style={{
        zIndex: 10,
        opacity: entered ? 1 : 0,
        transition: 'opacity 1.2s cubic-bezier(0.22, 1, 0.36, 1)',
      }}
    >
      {/* Top breathing spacer so the mute button never crowds the portrait */}
      <div className="h-9 sm:h-7 shrink-0" aria-hidden="true" />

      {/* Center Stage: Full-resolution animated text-fragment galaxy portrait */}
      <div className="relative flex-1 min-h-0 w-full max-w-[820px] flex items-center justify-center">
        {loadError ? (
          <div className="text-center px-6 py-10">
            <p className="font-arabic-poetic text-xl text-pink-100">
              تعذر تحميل الصورة الأصلية، يرجى إعادة المحاولة.
            </p>
          </div>
        ) : (
          <canvas
            ref={canvasRef}
            className="w-full h-full block touch-none"
            aria-label="Portrait of RIM and her brother reconstructed from thousands of glowing text fragments and stars"
          />
        )}
      </div>

      {/* Personalized Final Reveal Beneath the Completed Galaxy Portrait */}
      <div className="shrink-0 w-full max-w-[620px] text-center pt-2 pb-1 px-3 flex flex-col items-center">
        <div
          className="transition-all duration-1000"
          style={{
            opacity: showFinalText ? 1 : 0,
            pointerEvents: showFinalText ? 'auto' : 'none',
          }}
        >
          <h2
            dir="ltr"
            className="font-display-serif text-[34px] sm:text-[46px] font-semibold leading-none text-pink-50 mb-2"
            style={{
              textShadow:
                '0 0 26px rgba(244, 114, 182, 0.85), 0 0 60px rgba(192, 132, 252, 0.5)',
              animation: showFinalText
                ? 'rimNameReveal 1.35s cubic-bezier(0.16, 1, 0.3, 1) forwards'
                : 'none',
            }}
          >
            RIM
          </h2>

          <p
            dir="rtl"
            className="font-arabic-poetic text-[19px] sm:text-[23px] font-bold text-pink-100 leading-snug glow-text-soft"
            style={{
              opacity: 0,
              animation: showFinalText
                ? 'letterLineReveal 1.0s cubic-bezier(0.16, 1, 0.3, 1) 0.45s forwards'
                : 'none',
            }}
          >
            من بين كل النجوم، هاد المفاجأة ليك وحدك <span aria-hidden="true">✨</span>
          </p>

          <p
            dir="rtl"
            className="font-arabic-ui text-[14px] sm:text-[16px] text-pink-200/88 mt-1.5 font-normal"
            style={{
              opacity: 0,
              animation: showFinalText
                ? 'letterLineReveal 1.0s cubic-bezier(0.16, 1, 0.3, 1) 0.9s forwards'
                : 'none',
            }}
          >
            صورتكم تشكلات من آلاف النجوم المضيئة <span aria-hidden="true">❤️</span>
          </p>

          {/* Subtle clean controls (replay animation + framing toggle) */}
          <div
            dir="rtl"
            className="mt-3 flex items-center justify-center gap-5 text-[12px] sm:text-[13px] text-pink-200/75"
            style={{
              opacity: 0,
              animation: showFinalText
                ? 'letterLineReveal 0.85s ease 1.45s forwards'
                : 'none',
            }}
          >
            <button
              type="button"
              onClick={handleReplay}
              className="inline-flex items-center gap-1.5 min-h-[38px] px-2 hover:text-white transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-pink-300/70 rounded-md"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>إعادة العرض</span>
            </button>
            <span className="text-pink-300/35" aria-hidden="true">
              ·
            </span>
            <button
              type="button"
              onClick={handleToggleFraming}
              className="inline-flex items-center gap-1.5 min-h-[38px] px-2 hover:text-white transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-pink-300/70 rounded-md"
            >
              {framing === 'portrait' ? (
                <>
                  <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>عرض كامل</span>
                </>
              ) : (
                <>
                  <Minimize2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>تركيز مقرب</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
