import { useEffect, useState } from 'react';

interface LetterSceneProps {
  isExiting: boolean;
  onContinue: () => void;
}

const MESSAGE_SEGMENTS = [
  'كل عام وأنتِ بألف خير، الله يحفظك ليا ويطوّل في عمرك،',
  'ويجعل أيامك كلها فرح وسعادة وراحة البال.',
  'نتمنى ليك سنة جديدة مليئة بالنجاح وتحقيق الأمنيات،',
  'وتبقي ديما منوّرة حياتنا بضحكتك ووجودك.',
  'الله لا يحرمني منك، ويخليك ليا ديما.',
  'أحبك بزاف ❤️🥹',
];

const FLOATING_HEARTS = [
  { left: '8%', bottom: '18%', delay: '0s', dur: '7.5s', size: 14, drift: '18px' },
  { left: '16%', bottom: '45%', delay: '1.8s', dur: '8.4s', size: 11, drift: '-14px' },
  { left: '86%', bottom: '22%', delay: '0.7s', dur: '7.8s', size: 15, drift: '-20px' },
  { left: '91%', bottom: '52%', delay: '2.6s', dur: '9.1s', size: 12, drift: '16px' },
  { left: '24%', bottom: '8%', delay: '3.2s', dur: '8.8s', size: 13, drift: '22px' },
  { left: '74%', bottom: '10%', delay: '1.2s', dur: '8.0s', size: 12, drift: '-18px' },
  { left: '50%', bottom: '6%', delay: '4.1s', dur: '9.4s', size: 11, drift: '10px' },
];

export default function LetterScene({
  isExiting,
  onContinue,
}: LetterSceneProps) {
  const [entered, setEntered] = useState(false);

  useEffect(() => {
    const id = window.requestAnimationFrame(() => setEntered(true));
    return () => window.cancelAnimationFrame(id);
  }, []);

  return (
    <section
      aria-label="Birthday Letter"
      className="fixed inset-0 flex flex-col items-center justify-center px-safe pt-safe pb-safe overflow-hidden"
      style={{
        zIndex: 10,
        opacity: isExiting ? 0 : entered ? 1 : 0,
        transform: isExiting
          ? 'scale(1.18) translate3d(0, -10px, 0)'
          : entered
            ? 'scale(1) translate3d(0, 0, 0)'
            : 'scale(0.92) translate3d(0, 18px, 0)',
        filter: isExiting ? 'blur(14px)' : entered ? 'blur(0px)' : 'blur(6px)',
        transition: isExiting
          ? 'opacity 1.3s cubic-bezier(0.22, 1, 0.36, 1), transform 1.6s cubic-bezier(0.22, 1, 0.36, 1), filter 1.3s ease'
          : 'opacity 1.25s cubic-bezier(0.22, 1, 0.36, 1), transform 1.35s cubic-bezier(0.16, 1, 0.3, 1), filter 1.1s ease',
      }}
    >
      {/* Floating luminous hearts around the letter */}
      <div
        aria-hidden="true"
        className="fixed inset-0 pointer-events-none overflow-hidden"
      >
        {FLOATING_HEARTS.map((h, idx) => (
          <svg
            key={idx}
            viewBox="0 0 24 24"
            className="absolute"
            style={
              {
                left: h.left,
                bottom: h.bottom,
                width: `${h.size}px`,
                height: `${h.size}px`,
                '--drift-x': h.drift,
                animation: `floatHeart ${h.dur} ease-in-out ${h.delay} infinite`,
                filter: 'drop-shadow(0 0 8px rgba(244,114,182,0.85))',
              } as React.CSSProperties
            }
          >
            <path
              d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
              fill="#f9a8d4"
              fillOpacity="0.82"
            />
          </svg>
        ))}
      </div>

      {/* Main Letter Frame */}
      <div className="relative w-full max-w-[600px] max-h-[84dvh] flex flex-col items-center">
        {/* Soft pink outer glow halo */}
        <div
          aria-hidden="true"
          className="absolute -inset-6 sm:-inset-10 rounded-[36px] pointer-events-none"
          style={{
            background:
              'radial-gradient(ellipse at center, rgba(236,72,153,0.22) 0%, rgba(147,51,234,0.12) 48%, transparent 78%)',
            filter: 'blur(28px)',
          }}
        />

        <article
          dir="rtl"
          className="letter-scroll relative w-full rounded-[26px] px-6 py-8 sm:px-11 sm:py-11 text-center"
          style={{
            background:
              'linear-gradient(165deg, rgba(36, 12, 48, 0.78) 0%, rgba(18, 6, 28, 0.84) 55%, rgba(28, 9, 38, 0.82) 100%)',
            backdropFilter: 'blur(20px)',
            WebkitBackdropFilter: 'blur(20px)',
            border: '1px solid rgba(249, 168, 212, 0.28)',
            boxShadow:
              '0 32px 80px -16px rgba(0,0,0,0.85), 0 0 56px -12px rgba(236,72,153,0.3), inset 0 1px 0 rgba(255,240,248,0.2)',
          }}
        >
          {/* Delicate top wax-heart ornament */}
          <div
            aria-hidden="true"
            className="flex items-center justify-center gap-3 mb-5"
            style={{
              opacity: 0,
              animation: 'letterLineReveal 0.9s cubic-bezier(0.16, 1, 0.3, 1) 0.15s forwards',
            }}
          >
            <span className="h-[1px] w-12 sm:w-16 bg-gradient-to-l from-pink-300/60 to-transparent" />
            <svg
              viewBox="0 0 24 24"
              className="w-5 h-5 text-pink-300 drop-shadow-[0_0_10px_rgba(244,114,182,0.85)]"
            >
              <path
                d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
                fill="currentColor"
              />
            </svg>
            <span className="h-[1px] w-12 sm:w-16 bg-gradient-to-r from-pink-300/60 to-transparent" />
          </div>

          {/* Exact Heading */}
          <h2
            className="font-arabic-poetic text-[25px] sm:text-[34px] font-bold leading-snug text-pink-50 glow-text-soft mb-6"
            style={{
              textWrap: 'balance',
              opacity: 0,
              animation:
                'letterLineReveal 1.05s cubic-bezier(0.16, 1, 0.3, 1) 0.4s forwards',
            }}
          >
            عيد ميلاد سعيد لأجمل أخت ❤️🎂
          </h2>

          {/* Exact Arabic Message revealed line by line */}
          <div className="font-arabic-poetic text-[19px] sm:text-[23px] leading-[1.95] sm:leading-[2.05] text-pink-50/95 space-y-2.5 sm:space-y-3 font-normal max-w-[46ch] mx-auto">
            {MESSAGE_SEGMENTS.map((line, index) => {
              const isLast = index === MESSAGE_SEGMENTS.length - 1;
              return (
                <p
                  key={index}
                  className={
                    isLast
                      ? 'pt-2 text-[22px] sm:text-[27px] font-bold text-pink-200 glow-text-soft'
                      : ''
                  }
                  style={{
                    opacity: 0,
                    animation: `letterLineReveal 1.05s cubic-bezier(0.16, 1, 0.3, 1) ${
                      0.95 + index * 0.72
                    }s forwards`,
                  }}
                >
                  {line}
                </p>
              );
            })}
          </div>

          {/* Subtle bottom ornament */}
          <div
            aria-hidden="true"
            className="flex items-center justify-center gap-2.5 mt-7 mb-6"
            style={{
              opacity: 0,
              animation: `letterLineReveal 0.9s cubic-bezier(0.16, 1, 0.3, 1) ${
                0.95 + MESSAGE_SEGMENTS.length * 0.72
              }s forwards`,
            }}
          >
            <span className="h-[1px] w-14 sm:w-20 bg-gradient-to-l from-pink-300/45 to-transparent" />
            <span className="text-pink-300/80 text-xs">✦</span>
            <span className="h-[1px] w-14 sm:w-20 bg-gradient-to-r from-pink-300/45 to-transparent" />
          </div>

          {/* Animated Surprise Button */}
          <div
            style={{
              opacity: 0,
              animation: `letterLineReveal 1.0s cubic-bezier(0.16, 1, 0.3, 1) ${
                1.35 + MESSAGE_SEGMENTS.length * 0.72
              }s forwards`,
            }}
          >
            <button
              type="button"
              onClick={onContinue}
              disabled={isExiting}
              className="btn-shimmer cta-glow relative overflow-hidden inline-flex items-center justify-center gap-2 min-h-[52px] px-9 py-3 rounded-full font-arabic-ui text-[17px] sm:text-[18px] font-bold text-white whitespace-nowrap cursor-pointer transition-transform duration-200 active:scale-[0.96] hover:scale-[1.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-200"
              style={{
                background:
                  'linear-gradient(135deg, #ec4899 0%, #c026d3 52%, #9333ea 100%)',
                border: '1px solid rgba(255, 228, 240, 0.42)',
              }}
            >
              <span>شوفي المفاجأة ✨</span>
            </button>
          </div>
        </article>
      </div>
    </section>
  );
}
