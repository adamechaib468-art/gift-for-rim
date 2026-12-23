import { useCallback, useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { birthdayAudio } from './audio/birthdayAudio';
import GalaxyBackground, {
  type CosmicSceneMode,
} from './components/GalaxyBackground';
import EnvelopeScene from './components/EnvelopeScene';
import LetterScene from './components/LetterScene';
import GalaxyPortraitScene from './components/GalaxyPortraitScene';

type Stage =
  | 'envelope'
  | 'envelope-opening'
  | 'letter'
  | 'transition-to-galaxy'
  | 'galaxy';

export default function App() {
  const [stage, setStage] = useState<Stage>('envelope');
  const [letterExiting, setLetterExiting] = useState(false);
  const [envelopeExiting, setEnvelopeExiting] = useState(false);
  const [lightWash, setLightWash] = useState(false);
  const [audioStarted, setAudioStarted] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [burstTrigger, setBurstTrigger] = useState(0);

  const timersRef = useRef<number[]>([]);

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => {
    return () => {
      clearTimers();
      birthdayAudio.dispose();
    };
  }, []);

  // Scene 1 -> Scene 2: Synchronized music + slow 3D opening + light wash zoom (~4.0s total)
  const handleEnvelopeOpen = useCallback(() => {
    if (stage !== 'envelope') return;

    // 1. Immediately unlock audio & start the birthday orchestral arrangement + SFX inside user gesture
    birthdayAudio.unlock();
    birthdayAudio.startMusic();
    birthdayAudio.playOpeningImpact();
    birthdayAudio.playEnvelopeOpen();
    setAudioStarted(true);

    setStage('envelope-opening');
    setBurstTrigger((b) => b + 1);

    // 2. Shimmering harp/celesta cascade as glowing light pours out of the envelope
    timersRef.current.push(
      window.setTimeout(() => {
        birthdayAudio.playMagicShimmer();
      }, 620)
    );

    // 3. Soft sparkle sound as hundreds of luminous stars billow outward
    timersRef.current.push(
      window.setTimeout(() => {
        birthdayAudio.playParticleSparkle();
      }, 1150)
    );

    // 4. Begin smooth camera light wash fade into Scene 2
    timersRef.current.push(
      window.setTimeout(() => {
        setLightWash(true);
        setEnvelopeExiting(true);
      }, 2850)
    );

    // 5. Reveal Scene 2 (The Birthday Letter) seamlessly through the fading glow
    timersRef.current.push(
      window.setTimeout(() => {
        setStage('letter');
        setEnvelopeExiting(false);
        setLightWash(false);
        birthdayAudio.setMusicIntensity(0.76);
      }, 3950)
    );
  }, [stage]);

  // Scene 2 -> Scene 3: Cinematic ~2.4s cosmic warp transition into the Galaxy Portrait
  const handleLetterContinue = useCallback(() => {
    if (stage !== 'letter') return;
    birthdayAudio.unlock();
    birthdayAudio.playSceneTransition();
    birthdayAudio.setMusicIntensity(0.92);

    setLetterExiting(true);
    setBurstTrigger((b) => b + 1);
    setStage('transition-to-galaxy');

    timersRef.current.push(
      window.setTimeout(() => {
        setLightWash(true);
      }, 950)
    );

    timersRef.current.push(
      window.setTimeout(() => {
        setStage('galaxy');
        setLetterExiting(false);
        setLightWash(false);
      }, 2150)
    );
  }, [stage]);

  const handleToggleMute = useCallback(() => {
    birthdayAudio.unlock();
    const muted = birthdayAudio.toggleMute();
    setIsMuted(muted);
  }, []);

  const handlePortraitComplete = useCallback(() => {
    birthdayAudio.playPortraitComplete();
  }, []);

  const handlePortraitReplay = useCallback(() => {
    birthdayAudio.playParticleSparkle();
    setBurstTrigger((b) => b + 1);
  }, []);

  const cosmicMode: CosmicSceneMode =
    stage === 'envelope'
      ? 'envelope'
      : stage === 'envelope-opening'
        ? 'opening'
        : stage === 'letter'
          ? 'letter'
          : stage === 'transition-to-galaxy'
            ? 'to-galaxy'
            : 'galaxy';

  return (
    <main className="relative w-full h-[100dvh] overflow-hidden bg-[#030108]">
      {/* Persistent animated deep-space galaxy background across all scenes & transitions */}
      <GalaxyBackground
        mode={cosmicMode}
        burstTrigger={burstTrigger}
        burstOrigin={{ x: 0.5, y: 0.49 }}
      />

      {/* Subtle cinematic radial light wash connecting major scene zooms */}
      <div
        aria-hidden="true"
        className="fixed inset-0 pointer-events-none transition-opacity duration-1000 ease-out"
        style={{
          zIndex: 25,
          opacity: lightWash ? 0.55 : 0,
          background:
            'radial-gradient(circle at 50% 48%, rgba(255,238,248,0.92) 0%, rgba(244,114,182,0.52) 32%, rgba(88,28,135,0.28) 65%, rgba(3,1,8,0.12) 100%)',
        }}
      />

      {/* Discreet persistent audio mute/unmute toggle (appears once music starts) */}
      {audioStarted && (
        <button
          type="button"
          onClick={handleToggleMute}
          aria-label={isMuted ? 'تشغيل الموسيقى' : 'كتم الموسيقى'}
          className="fixed top-4 left-4 sm:top-5 sm:left-5 flex items-center justify-center w-11 h-11 rounded-full text-pink-100/90 hover:text-white transition-all duration-200 active:scale-95 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-300/80"
          style={{
            zIndex: 40,
            marginTop: 'env(safe-area-inset-top)',
            marginLeft: 'env(safe-area-inset-left)',
            background: 'rgba(24, 9, 36, 0.52)',
            backdropFilter: 'blur(12px)',
            WebkitBackdropFilter: 'blur(12px)',
            border: '1px solid rgba(249, 168, 212, 0.28)',
            boxShadow: '0 4px 18px rgba(0, 0, 0, 0.45)',
          }}
        >
          {isMuted ? (
            <VolumeX className="w-5 h-5" aria-hidden="true" />
          ) : (
            <Volume2 className="w-5 h-5" aria-hidden="true" />
          )}
        </button>
      )}

      {/* Scene 1: 3D Floating Birthday Envelope */}
      {(stage === 'envelope' || stage === 'envelope-opening') && (
        <EnvelopeScene
          isOpening={stage === 'envelope-opening'}
          isExiting={envelopeExiting}
          onOpen={handleEnvelopeOpen}
        />
      )}

      {/* Scene 2: The Heartfelt Arabic Birthday Letter */}
      {(stage === 'letter' || stage === 'transition-to-galaxy') && (
        <LetterScene
          isExiting={letterExiting}
          onContinue={handleLetterContinue}
        />
      )}

      {/* Scene 3: The Luminous Text-Fragment Galaxy Portrait */}
      {stage === 'galaxy' && (
        <GalaxyPortraitScene
          onAssemblyComplete={handlePortraitComplete}
          onReplayStart={handlePortraitReplay}
        />
      )}
    </main>
  );
}
