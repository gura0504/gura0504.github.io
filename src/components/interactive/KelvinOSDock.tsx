import React, { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import {
  OS_EVENTS,
  emitOsEvent,
  onOsEvent,
  type MaruShaftPhase,
  type MaruShaftTriggerSource,
  type ProjectSummary,
} from '../../lib/osBus';
import { synthEngine } from '../../lib/synthEngine';
import { MaruDock } from './maru/MaruDock';
import { SynthWindow } from './synth/SynthWindow';
import { TerminalWindow } from './terminal/TerminalWindow';

// Lazy-load the entire MARU_SHAFT.EXE game engine so casual visitors pay 0 KB on initial load
const loadMaruShaftModule = () => import('../../game/maru-shaft/MaruShaftOverlay');
const LazyMaruShaftOverlay = lazy(loadMaruShaftModule);

interface Props {
  projects: ProjectSummary[];
}

export const KelvinOSDock: React.FC<Props> = ({ projects }) => {
  const [termOpen, setTermOpen] = useState(false);
  const [synthOpen, setSynthOpen] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [trackIndex, setTrackIndex] = useState(0);
  const [externalPetTick, setExternalPetTick] = useState(0);

  const [gameActive, setGameActive] = useState(false);
  const [gameSource, setGameSource] = useState<MaruShaftTriggerSource>('pet-combo');
  const [gamePhase, setGamePhase] = useState<MaruShaftPhase>('idle');

  const preloadGame = useCallback(() => {
    void loadMaruShaftModule();
  }, []);

  const handleOpenSynth = useCallback((autoPlay: boolean) => {
    setSynthOpen(true);
    if (autoPlay && !synthEngine.isPlaying()) {
      const playing = synthEngine.toggle();
      setIsPlaying(playing);
      emitOsEvent(OS_EVENTS.SYNTH_STATE, { playing, trackIndex: synthEngine.getTrackIndex() });
    }
  }, []);

  const handlePetFromTerminal = useCallback(() => {
    setExternalPetTick((t) => t + 1);
  }, []);

  const handleGameExit = useCallback(() => {
    setGameActive(false);
    setGamePhase('idle');
  }, []);

  // Global keyboard shortcuts & typed OS event subscriptions
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (!gameActive) {
          setTermOpen((prev) => !prev);
        }
      } else if (e.key === 'Escape' && !gameActive) {
        setTermOpen(false);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    const unsubs = [
      onOsEvent(OS_EVENTS.OPEN_TERMINAL, () => setTermOpen(true)),
      onOsEvent(OS_EVENTS.TOGGLE_TERMINAL, () => setTermOpen((prev) => !prev)),
      onOsEvent(OS_EVENTS.OPEN_SYNTH, () => setSynthOpen(true)),
      onOsEvent(OS_EVENTS.TOGGLE_SYNTH, () => setSynthOpen((prev) => !prev)),
      onOsEvent(OS_EVENTS.RUN_COMMAND, () => setTermOpen(true)),
      onOsEvent(OS_EVENTS.SYNTH_STATE, (detail) => {
        if (typeof detail?.playing === 'boolean') setIsPlaying(detail.playing);
        if (typeof detail?.trackIndex === 'number') setTrackIndex(detail.trackIndex);
      }),
      onOsEvent(OS_EVENTS.MARU_SHAFT_LAUNCH, (detail) => {
        setTermOpen(false);
        setSynthOpen(false);
        setGameSource(detail?.source ?? 'pet-combo');
        setGameActive(true);
        setGamePhase('intro');
      }),
      onOsEvent(OS_EVENTS.MARU_SHAFT_PHASE, (detail) => {
        if (detail?.phase) setGamePhase(detail.phase);
      }),
    ];

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      unsubs.forEach((off) => off());
    };
  }, [gameActive]);

  return (
    <>
      <TerminalWindow
        open={termOpen}
        projects={projects}
        onClose={() => setTermOpen(false)}
        onOpenSynth={handleOpenSynth}
        onPetMaru={handlePetFromTerminal}
      />

      <SynthWindow
        open={synthOpen}
        isPlaying={isPlaying}
        trackIndex={trackIndex}
        onClose={() => setSynthOpen(false)}
        onPlayingChange={setIsPlaying}
        onTrackChange={setTrackIndex}
      />

      <MaruDock
        termOpen={termOpen}
        synthOpen={synthOpen}
        isPlaying={isPlaying}
        gamePhase={gamePhase}
        externalPetTick={externalPetTick}
        onToggleTerm={() => setTermOpen((prev) => !prev)}
        onToggleSynth={() => setSynthOpen((prev) => !prev)}
        onStartPreloadGame={preloadGame}
      />

      {gameActive && (
        <Suspense fallback={null}>
          <LazyMaruShaftOverlay
            active={gameActive}
            source={gameSource}
            projects={projects}
            onExit={handleGameExit}
          />
        </Suspense>
      )}
    </>
  );
};
