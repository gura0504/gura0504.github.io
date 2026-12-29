import React, { useEffect, useRef, useState } from 'react';
import { OS_EVENTS, emitOsEvent, onOsEvent, type MaruShaftPhase, type MaruShaftStats } from '../../../lib/osBus';
import { maruVoice } from '../../../lib/maruVoice';
import { synthEngine } from '../../../lib/synthEngine';
import { MaruSprite, type MaruMood } from './MaruSprite';
import {
  DEFAULT_MARU_STATS,
  MARU_PET_COMBO_TARGET,
  MARU_PET_COMBO_WINDOW_MS,
  getMaruRank,
  loadMaruStats,
  prunePetTimestamps,
  recordPetTimestamp,
} from './maruState';

const MARU_QUIPS = [
  'Purr... I’m Maru! Pet me once for luck, or fast enough to wake me up...',
  'Fun fact: Japan Bridge Coach runs real MuJoCo physics!',
  'Shh... the last project cartridge isn’t really empty. Try `ls -a`!',
  'Try ♪ SYNTH — I’ll put on my emerald headphones!',
  'Daily News Bot wakes up at 08:00 HKT while I nap.',
  'Toggle ZINE MODE for warm sketchbook paper vibes.',
  'Scratch behind my ears faster and see what happens~',
];

interface MaruDockProps {
  termOpen: boolean;
  synthOpen: boolean;
  isPlaying: boolean;
  gamePhase: MaruShaftPhase;
  externalPetTick: number;
  onToggleTerm: () => void;
  onToggleSynth: () => void;
  onStartPreloadGame: () => void;
}

export const MaruDock: React.FC<MaruDockProps> = ({
  termOpen,
  synthOpen,
  isPlaying,
  gamePhase,
  externalPetTick,
  onToggleTerm,
  onToggleSynth,
  onStartPreloadGame,
}) => {
  const [pets, setPets] = useState(0);
  const [comboCount, setComboCount] = useState(0);
  const [catMood, setCatMood] = useState<MaruMood>('idle');
  const [quip, setQuip] = useState('Meow! I’m Maru — tap me to pet, or open >_ CLI / ♪ SYNTH.');
  const [heartKey, setHeartKey] = useState(0);
  const [bubbleCollapsed, setBubbleCollapsed] = useState(false);
  const [showTopBtn, setShowTopBtn] = useState(false);
  const [isSleepingHint, setIsSleepingHint] = useState(false);
  const [stats, setStats] = useState<MaruShaftStats>(DEFAULT_MARU_STATS);

  const comboTimesRef = useRef<number[]>([]);
  const moodResetTimerRef = useRef<number | null>(null);
  const sleepTimerRef = useRef<number | null>(null);
  const prevExternalPetRef = useRef(externalPetTick);

  const resetSleepTimer = () => {
    setIsSleepingHint(false);
    if (sleepTimerRef.current !== null) window.clearTimeout(sleepTimerRef.current);
    sleepTimerRef.current = window.setTimeout(() => {
      setIsSleepingHint(true);
    }, 10500);
  };

  // Sync base mood with terminal/synth state when not in combo/happy override
  useEffect(() => {
    if (comboCount >= 5) {
      setCatMood('overcharge');
    } else if (comboCount >= 3) {
      setCatMood('curious');
    } else if (isPlaying) {
      setCatMood('vibing');
    } else if (termOpen) {
      setCatMood('coding');
    } else {
      setCatMood('idle');
    }
  }, [termOpen, isPlaying, comboCount]);

  // Collapse bubble cleanly on narrow mobile when terminal or synth opens
  useEffect(() => {
    if ((termOpen || synthOpen) && window.innerWidth <= 640) {
      setBubbleCollapsed(true);
    }
  }, [termOpen, synthOpen]);

  // Scroll-to-top button, mobile default collapse, hydrated stats, and idle Zz timer
  useEffect(() => {
    setStats(loadMaruStats());
    if (window.innerWidth <= 640) {
      setBubbleCollapsed(true);
    }
    resetSleepTimer();
    const onScroll = () => setShowTopBtn(window.scrollY > 420);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });

    const offStats = onOsEvent(OS_EVENTS.MARU_SHAFT_STATS, (next) => setStats(next));
    const offPhase = onOsEvent(OS_EVENTS.MARU_SHAFT_PHASE, ({ phase, floor, fish }) => {
      if (phase === 'idle' && typeof floor === 'number' && floor > 0) {
        setBubbleCollapsed(false);
        setQuip(
          fish && fish >= 100
            ? `Purrrr~ 100 🐟 feast cleared! (${getMaruRank(floor, true)})`
            : `Meow! B${String(floor).padStart(2, '0')}F & ${fish ?? 0} 🐟 — wanna go again?`
        );
      }
    });

    return () => {
      window.removeEventListener('scroll', onScroll);
      offStats();
      offPhase();
      if (moodResetTimerRef.current !== null) window.clearTimeout(moodResetTimerRef.current);
      if (sleepTimerRef.current !== null) window.clearTimeout(sleepTimerRef.current);
    };
  }, []);

  // Periodic decay of sliding pet combo timestamps
  useEffect(() => {
    if (comboCount === 0) return;
    const id = window.setInterval(() => {
      const pruned = prunePetTimestamps(comboTimesRef.current, performance.now(), MARU_PET_COMBO_WINDOW_MS);
      comboTimesRef.current = pruned;
      if (pruned.length !== comboCount) {
        setComboCount(pruned.length);
      }
    }, 250);
    return () => window.clearInterval(id);
  }, [comboCount]);

  const handlePet = () => {
    if (gamePhase !== 'idle') return;
    resetSleepTimer();
    maruVoice.preloadAll();

    const now = performance.now();
    const nextTimes = recordPetTimestamp(comboTimesRef.current, now, MARU_PET_COMBO_WINDOW_MS);
    comboTimesRef.current = nextTimes;
    const count = nextTimes.length;

    const nextTotalPets = pets + 1;
    setPets(nextTotalPets);
    setComboCount(count);
    setHeartKey((k) => k + 1);
    setBubbleCollapsed(false);

    if (moodResetTimerRef.current !== null) {
      window.clearTimeout(moodResetTimerRef.current);
      moodResetTimerRef.current = null;
    }

    if (count >= 3) {
      onStartPreloadGame();
    }

    if (count >= MARU_PET_COMBO_TARGET) {
      // TRIGGER HIDDEN EASTER EGG!
      comboTimesRef.current = [];
      setComboCount(0);
      setCatMood('leap');
      setQuip('MIAAO!! MARU_SHAFT.EXE AWAKENED!');
      maruVoice.playMeow(3, { gain: 0.85, jitter: false });
      emitOsEvent(OS_EVENTS.MARU_SHAFT_LAUNCH, { source: 'pet-combo' });
      return;
    }

    if (count >= 5) {
      setCatMood('overcharge');
      setQuip(`[MARU_KERNEL] Overcharging... keep going! (${count}/${MARU_PET_COMBO_TARGET})`);
      synthEngine.playSfx('charge', 1 + (count - 5) * 0.14);
      return;
    }

    if (count >= 3) {
      setCatMood('curious');
      setQuip(`Purr...? Wait—keep petting faster?! (${count}/${MARU_PET_COMBO_TARGET})`);
      maruVoice.playMeow(2, { gain: 0.65 });
      return;
    }

    // Normal friendly pets (1-2)
    setCatMood('happy');
    setQuip(MARU_QUIPS[nextTotalPets % MARU_QUIPS.length]);
    maruVoice.playMeow(1, { gain: 0.62 });
    moodResetTimerRef.current = window.setTimeout(() => {
      if (comboTimesRef.current.length < 3) {
        setCatMood(synthEngine.isPlaying() ? 'vibing' : termOpen ? 'coding' : 'idle');
      }
    }, 1350);
  };

  // Support external `maru` / `pet` CLI command
  useEffect(() => {
    if (externalPetTick !== prevExternalPetRef.current) {
      prevExternalPetRef.current = externalPetTick;
      handlePet();
    }
  }, [externalPetTick]);

  const hiddenForGame = gamePhase !== 'idle';
  const showComboMeter = comboCount >= 2;
  const chargePct = Math.min(100, Math.round((comboCount / MARU_PET_COMBO_TARGET) * 100));

  return (
    <div
      className={`maru-dock ${hiddenForGame ? 'maru-dock--hidden' : ''}`}
      aria-label="MARU-OS Companion Dock"
      aria-hidden={hiddenForGame}
    >
      <div className={`maru-widget ${comboCount >= 5 ? 'maru-widget--overcharge' : ''}`}>
        <button
          type="button"
          id="maru-mascot-btn"
          className="maru-sprite-btn"
          onClick={handlePet}
          title="Pet Maru!"
          aria-label={`Pet Maru (MARU-OS companion). Petted ${pets} times.`}
        >
          {isSleepingHint && catMood === 'idle' && comboCount === 0 && (
            <span className="maru-zz-cue" aria-hidden="true">
              Zz
            </span>
          )}
          {heartKey > 0 && (
            <span key={heartKey} className="maru-heart-pop" aria-hidden="true">
              ♥
            </span>
          )}
          <MaruSprite mood={catMood} size={76} />
        </button>

        {!bubbleCollapsed ? (
          <div className="maru-bubble">
            <div className="maru-quip">
              {quip}{' '}
              {pets > 0 && (
                <span className="maru-pet-count">[♥×{pets}]</span>
              )}
            </div>

            {showComboMeter && (
              <div className="maru-combo-meter" aria-label={`Wake combo ${comboCount} of ${MARU_PET_COMBO_TARGET}`}>
                <span className="maru-combo-label">
                  WAKE {comboCount}/{MARU_PET_COMBO_TARGET}
                </span>
                <span className="maru-combo-track">
                  <span
                    className={`maru-combo-fill ${comboCount >= 5 ? 'maru-combo-fill--hot' : ''}`}
                    style={{ width: `${chargePct}%` }}
                  />
                </span>
              </div>
            )}

            <div className="maru-controls">
              <button
                type="button"
                id="dock-cli-btn"
                className={`maru-mini-btn ${termOpen ? 'maru-mini-btn--active' : ''}`}
                onClick={onToggleTerm}
              >
                &gt;_ CLI
              </button>
              <button
                type="button"
                id="dock-synth-btn"
                className={`maru-mini-btn ${synthOpen || isPlaying ? 'maru-mini-btn--active' : ''}`}
                onClick={onToggleSynth}
              >
                ♪ {isPlaying ? 'ON AIR' : 'SYNTH'}
              </button>
              {stats.unlocked && (
                <button
                  type="button"
                  id="dock-shaft-btn"
                  className="maru-mini-btn maru-mini-btn--secret"
                  onClick={() => emitOsEvent(OS_EVENTS.MARU_SHAFT_LAUNCH, { source: 'cartridge' })}
                  title="Play MARU_SHAFT.EXE"
                >
                  ★ PLAY
                </button>
              )}
              {showTopBtn && (
                <button
                  type="button"
                  className="maru-mini-btn maru-mini-btn--ghost"
                  onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                  aria-label="Back to top"
                >
                  ↑
                </button>
              )}
              <button
                type="button"
                className="maru-mini-btn maru-mini-btn--ghost"
                onClick={() => setBubbleCollapsed(true)}
                aria-label="Minimize Maru speech bubble"
                title="Minimize"
              >
                _
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            className="maru-mini-btn"
            onClick={() => setBubbleCollapsed(false)}
            aria-label="Expand MARU-OS dock"
          >
            MARU-OS ▲
          </button>
        )}
      </div>
    </div>
  );
};
