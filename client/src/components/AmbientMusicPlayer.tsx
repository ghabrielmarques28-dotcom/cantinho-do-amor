import React, { useEffect, useRef, useState } from 'react';
import { Music, Pause, Play, Volume2 } from 'lucide-react';

interface AmbientMusicPlayerProps {
  musicUrl?: string | null;
  musicTitle?: string | null;
}

export function AmbientMusicPlayer({ musicUrl, musicTitle }: AmbientMusicPlayerProps) {
  const [playing, setPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const timerRef = useRef<number | null>(null);

  const stopAmbientSynth = () => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (ctxRef.current) {
      void ctxRef.current.close();
      ctxRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      stopAmbientSynth();
      if (audioRef.current) {
        audioRef.current.pause();
      }
    };
  }, []);

  const togglePlay = async () => {
    if (musicUrl) {
      if (!audioRef.current) {
        audioRef.current = new Audio(musicUrl);
        audioRef.current.loop = true;
        audioRef.current.volume = 0.45;
      }
      if (playing) {
        audioRef.current.pause();
        setPlaying(false);
      } else {
        await audioRef.current.play();
        setPlaying(true);
      }
      return;
    }

    // Sintetizador romântico suave quando o casal ainda não subiu um MP3
    if (playing) {
      stopAmbientSynth();
      setPlaying(false);
      return;
    }

    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    ctxRef.current = ctx;

    const chords = [
      [261.63, 329.63, 392.0, 493.88], // Cmaj7
      [220.0, 261.63, 329.63, 392.0], // Am7
      [174.61, 220.0, 261.63, 329.63], // Fmaj7
      [196.0, 246.94, 293.66, 392.0], // G6
    ];

    let step = 0;
    const playChord = () => {
      if (!ctxRef.current) return;
      const now = ctx.currentTime;
      const notes = chords[step % chords.length];
      step += 1;

      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + i * 0.14);

        gain.gain.setValueAtTime(0.0001, now + i * 0.14);
        gain.gain.exponentialRampToValueAtTime(0.032, now + i * 0.14 + 0.4);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.14 + 3.4);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + i * 0.14);
        osc.stop(now + i * 0.14 + 3.5);
      });
    };

    playChord();
    timerRef.current = window.setInterval(playChord, 3400);
    setPlaying(true);
  };

  return (
    <button
      type="button"
      onClick={() => void togglePlay()}
      title={musicTitle || 'Melodia romântica ambiente'}
      className="inline-flex items-center gap-2 rounded-full bg-white/85 px-3.5 py-2 text-xs font-medium text-rose-900 shadow-sm border border-rose-200 hover:bg-rose-50 transition"
    >
      {playing ? <Pause className="w-3.5 h-3.5 text-rose-600" /> : <Play className="w-3.5 h-3.5 text-rose-600" />}
      <Music className="w-3.5 h-3.5 text-purple-600" />
      <span className="hidden sm:inline max-w-[140px] truncate">
        {playing ? musicTitle || 'Melodia Romântica' : 'Tocar Trilha'}
      </span>
      {playing && <Volume2 className="w-3.5 h-3.5 text-rose-500 animate-pulse" />}
    </button>
  );
}
