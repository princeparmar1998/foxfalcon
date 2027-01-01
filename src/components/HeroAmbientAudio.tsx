"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { Volume2, VolumeX, Volume1 } from "lucide-react";
import { cn } from "@/lib/utils";
import { resolveAssetUrl } from "@/lib/assets";

interface HeroAmbientAudioProps {
  /** Optional path to an MP3/WAV track. If omitted, runs the studio-modeled Web Audio luxury lounge groove. */
  src?: string;
  heroVolume?: number; // Default 0.65 (65%)
  scrolledVolume?: number; // Default 0.25 (25%)
  crossfadeSec?: number;
}

const MUTE_KEY = "knightos_hero_audio_muted";
const PREFS_KEY = "knightos_hero_audio_prefs";

// Shared zero-overhead clock so Hero breeze video & 3D K emblem breathe in exact sync with the music
interface KnightosAudioClock {
  playing: boolean;
  volume: number;
  bpm: number;
  anchorMs: number;
}

declare global {
  interface Window {
    __knightosAudio?: KnightosAudioClock;
  }
}

function syncAudioClock(playing: boolean, volume: number, bpm = 108, resetAnchor = false) {
  if (typeof window === "undefined") return;
  const prev = window.__knightosAudio;
  window.__knightosAudio = {
    playing,
    volume,
    bpm,
    anchorMs: resetAnchor || !prev ? performance.now() : prev.anchorMs,
  };
}

/** Generates a lush, warm stereo studio-hall impulse response for realistic 3D showroom depth. */
function createStudioReverbBuffer(ctx: AudioContext, seconds = 2.6, decay = 2.8): AudioBuffer {
  const rate = ctx.sampleRate;
  const len = Math.floor(rate * seconds);
  const impulse = ctx.createBuffer(2, len, rate);

  for (let ch = 0; ch < 2; ch++) {
    const data = impulse.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < len; i++) {
      const t = i / len;
      const env = Math.pow(1 - t, decay) * (1 - Math.exp(-i / (rate * 0.012)));
      // Smooth warm darkening over the tail (no harsh metallic fizz)
      const white = Math.random() * 2 - 1;
      lp += (white - lp) * (0.34 - t * 0.18);
      data[i] = lp * env * 0.85;
    }
  }
  return impulse;
}

/** Gentle analog tape-style soft clipper for rich harmonic warmth. */
function createTapeCurve(drive = 1.45): Float32Array<ArrayBuffer> {
  const n = 1024;
  const buf = new ArrayBuffer(n * 4);
  const curve = new Float32Array(buf);
  for (let i = 0; i < n; i++) {
    const x = (i * 2) / n - 1;
    curve[i] = Math.tanh(x * drive) / Math.tanh(drive);
  }
  return curve;
}

/**
 * Knightos Seamless Scroll-Aware Ambient Audio Engine
 * - Mode A (src provided): dual-layer equal-power crossfade loop over hero-theme.mp3
 * - Mode B (no src): 108 BPM Luxury Deep-House / Neo-Soul Showroom Groove
 *   (Am9 -> Fmaj9 -> Cmaj9 -> G6add9, real stereo hall reverb, warm tape saturation,
 *    soft heartbeat kick, crisp muted rimshot, gliding analog bass, lush electric Rhodes,
 *    hypnotic stereo kalimba/guitar pluck hook, subtle vinyl room air)
 * - Scroll-aware ducking: smoothly glides between 65% (Hero) and 25% (Scrolled down)
 */
export function HeroAmbientAudio({
  src,
  heroVolume = 0.65,
  scrolledVolume = 0.25,
  crossfadeSec = 2.6,
}: HeroAmbientAudioProps) {
  const audioARef = useRef<HTMLAudioElement | null>(null);
  const audioBRef = useRef<HTMLAudioElement | null>(null);

  const ctxRef = useRef<AudioContext | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);
  const seqTimerRef = useRef<number | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [inHero, setInHero] = useState(true);
  const [isPanelOpen, setIsPanelOpen] = useState(false);
  const [heroVol, setHeroVol] = useState(heroVolume);
  const [scrolledVol, setScrolledVol] = useState(scrolledVolume);
  const [modeOverride, setModeOverride] = useState<"auto" | "fun" | "shop">("auto");

  const panelWrapRef = useRef<HTMLDivElement | null>(null);
  const mutedRef = useRef(false);
  const playingRef = useRef(false);
  const targetVolRef = useRef(heroVolume);
  const activeLayerRef = useRef<"A" | "B">("A");
  const crossfadingRef = useRef(false);
  const crossfadeProgressRef = useRef(1);
  const masterVolRef = useRef(0);
  const rafRef = useRef(0);
  const lastTimeRef = useRef(0);

  const hasFile = Boolean(src);
  const resolvedSrc = src ? resolveAssetUrl(src) : "";
  const activeMode: "fun" | "shop" =
    modeOverride === "auto" ? (inHero ? "fun" : "shop") : modeOverride;
  const activeVol = activeMode === "fun" ? heroVol : scrolledVol;
  const effectiveVol = isMuted ? 0 : activeVol;
  const effectivePct = Math.round(effectiveVol * 100);

  // Restore saved mute & volume preferences
  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(MUTE_KEY) === "1";
      mutedRef.current = saved;
      setIsMuted(saved);

      const rawPrefs = localStorage.getItem(PREFS_KEY);
      if (rawPrefs) {
        const parsed = JSON.parse(rawPrefs);
        if (typeof parsed.heroVol === "number") {
          setHeroVol(Math.max(0, Math.min(1, parsed.heroVol)));
        }
        if (typeof parsed.scrolledVol === "number") {
          setScrolledVol(Math.max(0, Math.min(0.65, parsed.scrolledVol)));
        }
        if (parsed.modeOverride === "auto" || parsed.modeOverride === "fun" || parsed.modeOverride === "shop") {
          setModeOverride(parsed.modeOverride);
        }
      }
    } catch {}
  }, []);

  // Persist volume preferences
  useEffect(() => {
    try {
      localStorage.setItem(
        PREFS_KEY,
        JSON.stringify({ heroVol, scrolledVol, modeOverride })
      );
    } catch {}
  }, [heroVol, scrolledVol, modeOverride]);

  // Close sound panel on click-outside or Escape
  useEffect(() => {
    if (!isPanelOpen) return;
    const onDown = (e: MouseEvent) => {
      if (panelWrapRef.current && !panelWrapRef.current.contains(e.target as Node)) {
        setIsPanelOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsPanelOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [isPanelOpen]);

  useEffect(() => {
    const checkHero = () => {
      const heroEl = document.getElementById("knightos-hero");
      if (!heroEl) {
        setInHero(window.scrollY < window.innerHeight * 0.55);
        return;
      }
      const rect = heroEl.getBoundingClientRect();
      const visibleHeight = Math.min(rect.bottom, window.innerHeight) - Math.max(rect.top, 0);
      const ratio = rect.height > 0 ? visibleHeight / rect.height : 0;
      setInHero(ratio > 0.35);
    };

    checkHero();
    window.addEventListener("scroll", checkHero, { passive: true });
    window.addEventListener("resize", checkHero, { passive: true });
    return () => {
      window.removeEventListener("scroll", checkHero);
      window.removeEventListener("resize", checkHero);
    };
  }, []);

  useEffect(() => {
    targetVolRef.current = mutedRef.current ? 0 : activeVol;
    syncAudioClock(playingRef.current && !mutedRef.current, targetVolRef.current, 108);

    if (!hasFile && ctxRef.current && masterGainRef.current) {
      const now = ctxRef.current.currentTime;
      const g = masterGainRef.current.gain;
      g.cancelScheduledValues(now);
      g.setValueAtTime(g.value, now);
      // Fast smooth ramp while adjusting, gentle glide while scrolling
      g.linearRampToValueAtTime(targetVolRef.current * 0.92, now + (isPanelOpen ? 0.12 : 0.72));
    }
  }, [activeVol, isMuted, isPanelOpen, hasFile]);

  // 108 BPM Luxury Boutique Deep-House / Neo-Soul Showroom Groove
  const ensureSynthStarted = useCallback(async () => {
    if (mutedRef.current) return;

    try {
      if (!ctxRef.current) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        const ctx = new AudioCtx();
        ctxRef.current = ctx;

        const BPM = 108;
        const beat = 60 / BPM; // ~0.555s
        const sixteenth = beat / 4; // ~0.139s
        const bar = beat * 4;

        // === Master Warm Analog Bus ===
        const master = ctx.createGain();
        master.gain.value = 0.0001;
        masterGainRef.current = master;

        const saturator = ctx.createWaveShaper();
        saturator.curve = createTapeCurve(1.4);
        saturator.oversample = "2x";

        const masterLp = ctx.createBiquadFilter();
        masterLp.type = "lowpass";
        masterLp.frequency.value = 11500;

        const comp = ctx.createDynamicsCompressor();
        comp.threshold.value = -16;
        comp.knee.value = 20;
        comp.ratio.value = 3.2;
        comp.attack.value = 0.015;
        comp.release.value = 0.22;

        // === Real Stereo Hall Reverb Send ===
        const reverb = ctx.createConvolver();
        reverb.buffer = createStudioReverbBuffer(ctx, 2.7, 2.6);
        const reverbHp = ctx.createBiquadFilter();
        reverbHp.type = "highpass";
        reverbHp.frequency.value = 240; // keeps bass mud-free
        const reverbReturn = ctx.createGain();
        reverbReturn.gain.value = 0.42;

        reverb.connect(reverbHp);
        reverbHp.connect(reverbReturn);
        reverbReturn.connect(saturator);

        // === Stereo Ping-Pong Tape Delay Send ===
        const delayL = ctx.createDelay(1.0);
        const delayR = ctx.createDelay(1.0);
        delayL.delayTime.value = beat * 0.75; // dotted 8th
        delayR.delayTime.value = beat * 0.5; // 8th
        const fbL = ctx.createGain();
        const fbR = ctx.createGain();
        fbL.gain.value = 0.32;
        fbR.gain.value = 0.28;
        const dLp = ctx.createBiquadFilter();
        dLp.type = "lowpass";
        dLp.frequency.value = 2600;
        const panL = ctx.createStereoPanner();
        const panR = ctx.createStereoPanner();
        panL.pan.value = -0.58;
        panR.pan.value = 0.58;
        const delayWet = ctx.createGain();
        delayWet.gain.value = 0.32;

        delayL.connect(fbL);
        fbL.connect(delayR);
        delayR.connect(fbR);
        fbR.connect(delayL);
        delayL.connect(panL);
        delayR.connect(panR);
        panL.connect(dLp);
        panR.connect(dLp);
        dLp.connect(delayWet);
        delayWet.connect(saturator);
        delayWet.connect(reverb);

        // === Sidechain Pump Bus (gives music that modern luxury head-nod!) ===
        const pumpBus = ctx.createGain();
        pumpBus.gain.value = 1;
        pumpBus.connect(saturator);

        const drumBus = ctx.createGain();
        drumBus.gain.value = 1;
        drumBus.connect(saturator);

        saturator.connect(masterLp);
        masterLp.connect(comp);
        comp.connect(master);
        master.connect(ctx.destination);

        // Noise buffers for shaker, soft clap, and subtle vinyl air
        const makeNoise = (sec: number) => {
          const n = Math.floor(ctx.sampleRate * sec);
          const b = ctx.createBuffer(1, n, ctx.sampleRate);
          const d = b.getChannelData(0);
          for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
          return b;
        };
        const shortNoise = makeNoise(0.14);
        const vinylBuf = makeNoise(2.0);

        // Ultra-subtle warm vinyl air bed (makes silence feel alive & expensive)
        const vinyl = ctx.createBufferSource();
        vinyl.buffer = vinylBuf;
        vinyl.loop = true;
        const vinylFilter = ctx.createBiquadFilter();
        vinylFilter.type = "bandpass";
        vinylFilter.frequency.value = 1100;
        vinylFilter.Q.value = 0.6;
        const vinylGain = ctx.createGain();
        vinylGain.gain.value = 0.0045;
        vinyl.connect(vinylFilter);
        vinylFilter.connect(vinylGain);
        vinylGain.connect(saturator);
        vinyl.start();

        // Universally loved feel-good / aspirational Midnight Luxury progression
        // Am9 -> Fmaj9 -> Cmaj9 -> G6add9
        const CHORDS = [
          {
            bass: 55.0, // A1
            bassAlt: 65.41, // C2
            notes: [220.0, 261.63, 329.63, 392.0, 493.88], // Am9
            hook: [659.25, 587.33, 523.25, 392.0],
          },
          {
            bass: 43.65, // F1
            bassAlt: 55.0, // A1
            notes: [174.61, 220.0, 261.63, 329.63, 392.0], // Fmaj9
            hook: [523.25, 440.0, 523.25, 659.25],
          },
          {
            bass: 65.41, // C2
            bassAlt: 49.0, // G1
            notes: [196.0, 246.94, 293.66, 329.63, 392.0], // Cmaj9 voicing
            hook: [587.33, 523.25, 493.88, 392.0],
          },
          {
            bass: 49.0, // G1
            bassAlt: 55.0, // A1 (smooth lead-in back to Am9!)
            notes: [196.0, 246.94, 293.66, 329.63, 440.0], // G6add9
            hook: [523.25, 587.33, 659.25, 493.88],
          },
        ];

        // 1. Soft boutique heartbeat kick (deep, round, classy — never harsh!)
        const playKick = (t: number) => {
          const osc = ctx.createOscillator();
          osc.type = "sine";
          osc.frequency.setValueAtTime(118, t);
          osc.frequency.exponentialRampToValueAtTime(48, t + 0.085);
          osc.frequency.exponentialRampToValueAtTime(38, t + 0.24);

          const g = ctx.createGain();
          g.gain.setValueAtTime(0.0001, t);
          g.gain.linearRampToValueAtTime(0.46, t + 0.007);
          g.gain.exponentialRampToValueAtTime(0.0001, t + 0.29);

          const lp = ctx.createBiquadFilter();
          lp.type = "lowpass";
          lp.frequency.value = 180;

          osc.connect(lp);
          lp.connect(g);
          g.connect(drumBus);
          osc.start(t);
          osc.stop(t + 0.31);

          // Gentle rhythmic sidechain breathing on pads & bass
          pumpBus.gain.cancelScheduledValues(t);
          pumpBus.gain.setValueAtTime(0.62, t);
          pumpBus.gain.exponentialRampToValueAtTime(1.0, t + beat * 0.65);
        };

        // 2. Warm woody rimshot / velvet snap on 2 & 4
        const playRimSnap = (t: number) => {
          const srcNode = ctx.createBufferSource();
          srcNode.buffer = shortNoise;
          const bp = ctx.createBiquadFilter();
          bp.type = "bandpass";
          bp.frequency.value = 1650;
          bp.Q.value = 1.4;
          const g = ctx.createGain();
          g.gain.setValueAtTime(0.085, t);
          g.gain.exponentialRampToValueAtTime(0.0001, t + 0.095);

          srcNode.connect(bp);
          bp.connect(g);
          g.connect(drumBus);
          g.connect(reverb);
          srcNode.start(t);
          srcNode.stop(t + 0.11);

          // Tiny woody body click
          const body = ctx.createOscillator();
          body.type = "triangle";
          body.frequency.setValueAtTime(420, t);
          body.frequency.exponentialRampToValueAtTime(175, t + 0.032);
          const bg = ctx.createGain();
          bg.gain.setValueAtTime(0.065, t);
          bg.gain.exponentialRampToValueAtTime(0.0001, t + 0.04);
          body.connect(bg);
          bg.connect(drumBus);
          body.start(t);
          body.stop(t + 0.045);
        };

        // 3. Silky human-swung boutique shaker
        const playShaker = (t: number, accent: number) => {
          const srcNode = ctx.createBufferSource();
          srcNode.buffer = shortNoise;
          const hp = ctx.createBiquadFilter();
          hp.type = "bandpass";
          hp.frequency.value = accent > 0.8 ? 7200 : 5800;
          hp.Q.value = 1.3;
          const g = ctx.createGain();
          g.gain.setValueAtTime(0.0001, t);
          g.gain.linearRampToValueAtTime(0.038 * accent, t + 0.012);
          g.gain.exponentialRampToValueAtTime(0.0001, t + 0.068);
          srcNode.connect(hp);
          hp.connect(g);
          g.connect(drumBus);
          srcNode.start(t);
          srcNode.stop(t + 0.08);
        };

        // 4. Warm deep analog lounge bass (punchy + round sub warmth)
        const playBass = (freq: number, t: number, dur: number, vel = 1) => {
          const osc = ctx.createOscillator();
          osc.type = "sine";
          osc.frequency.setValueAtTime(freq, t);

          const harm = ctx.createOscillator();
          harm.type = "sawtooth";
          harm.frequency.setValueAtTime(freq * 2, t);
          const hG = ctx.createGain();
          hG.gain.value = 0.095;

          const lp = ctx.createBiquadFilter();
          lp.type = "lowpass";
          lp.frequency.setValueAtTime(340, t);
          lp.frequency.exponentialRampToValueAtTime(145, t + dur * 0.7);
          lp.Q.value = 1.4;

          const g = ctx.createGain();
          g.gain.setValueAtTime(0.0001, t);
          g.gain.linearRampToValueAtTime(0.28 * vel, t + 0.025);
          g.gain.exponentialRampToValueAtTime(0.11 * vel, t + dur * 0.55);
          g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

          osc.connect(lp);
          harm.connect(hG);
          hG.connect(lp);
          lp.connect(g);
          g.connect(pumpBus);

          osc.start(t);
          harm.start(t);
          osc.stop(t + dur + 0.04);
          harm.stop(t + dur + 0.04);
        };

        // 5. Lush Electric Rhodes Keys (bell tine attack + silky stereo body + hall reverb)
        const playRhodesChord = (notes: number[], t: number, dur: number) => {
          const filter = ctx.createBiquadFilter();
          filter.type = "lowpass";
          filter.frequency.setValueAtTime(2200, t);
          filter.frequency.exponentialRampToValueAtTime(760, t + dur * 0.85);
          filter.Q.value = 0.9;
          filter.connect(pumpBus);
          filter.connect(reverb);

          notes.forEach((f, idx) => {
            const panner = ctx.createStereoPanner();
            panner.pan.value = ((idx / (notes.length - 1)) - 0.5) * 0.82;
            panner.connect(filter);

            const body = ctx.createOscillator();
            body.type = "triangle";
            body.frequency.setValueAtTime(f, t);
            body.detune.value = (idx % 2 === 0 ? -1 : 1) * 3.5;

            const tine = ctx.createOscillator();
            tine.type = "sine";
            tine.frequency.setValueAtTime(f * 2, t);

            const bg = ctx.createGain();
            bg.gain.setValueAtTime(0.0001, t);
            bg.gain.linearRampToValueAtTime(0.068, t + 0.032);
            bg.gain.exponentialRampToValueAtTime(0.036, t + dur * 0.45);
            bg.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.35);

            const tg = ctx.createGain();
            tg.gain.setValueAtTime(0.0001, t);
            tg.gain.linearRampToValueAtTime(0.022, t + 0.008);
            tg.gain.exponentialRampToValueAtTime(0.0001, t + 0.32);

            body.connect(bg);
            tine.connect(tg);
            bg.connect(panner);
            tg.connect(panner);

            const jitter = idx * 0.016; // soft human piano roll-in!
            body.start(t + jitter);
            tine.start(t + jitter);
            body.stop(t + dur + 0.5);
            tine.stop(t + 0.4);
          });
        };

        // 6. Catchy silky kalimba/guitar pluck hook (creates curiosity & replay value!)
        const playPluck = (freq: number, t: number, panVal: number, vel = 1) => {
          const osc = ctx.createOscillator();
          osc.type = "triangle";
          osc.frequency.setValueAtTime(freq, t);

          const air = ctx.createOscillator();
          air.type = "sine";
          air.frequency.setValueAtTime(freq * 3, t);
          const airG = ctx.createGain();
          airG.gain.setValueAtTime(0.008 * vel, t);
          airG.gain.exponentialRampToValueAtTime(0.0001, t + 0.08);

          const lp = ctx.createBiquadFilter();
          lp.type = "lowpass";
          lp.frequency.setValueAtTime(3400, t);
          lp.frequency.exponentialRampToValueAtTime(820, t + 0.38);

          const panner = ctx.createStereoPanner();
          panner.pan.value = panVal;

          const g = ctx.createGain();
          g.gain.setValueAtTime(0.0001, t);
          g.gain.linearRampToValueAtTime(0.072 * vel, t + 0.009);
          g.gain.exponentialRampToValueAtTime(0.0001, t + 0.48);

          osc.connect(lp);
          air.connect(airG);
          airG.connect(lp);
          lp.connect(g);
          g.connect(panner);
          panner.connect(pumpBus);
          panner.connect(delayL);
          panner.connect(reverb);

          osc.start(t);
          air.start(t);
          osc.stop(t + 0.52);
          air.stop(t + 0.12);
        };

        let step = 0; // 16th-note step counter
        let nextTime = ctx.currentTime + 0.08;

        const scheduleAhead = () => {
          const horizon = ctx.currentTime + 0.32;
          while (nextTime < horizon) {
            const barIdx = Math.floor(step / 16) % CHORDS.length;
            const s = step % 16;
            const chord = CHORDS[barIdx];

            // Gentle human swing on odd 16th notes (makes the groove feel alive!)
            const swing = s % 2 === 1 ? sixteenth * 0.16 : 0;
            const t = nextTime + swing;

            // Four-on-the-floor soft boutique kick (beats 1, 2, 3, 4)
            if (s === 0 || s === 4 || s === 8 || s === 12) {
              playKick(t);
            }

            // Warm velvet rimshot snap on beats 2 & 4
            if (s === 4 || s === 12) {
              playRimSnap(t);
            }

            // Crisp offbeat shaker groove
            if (s === 2 || s === 6 || s === 10 || s === 14) {
              playShaker(t, 1.0);
            } else if (s === 7 || s === 15) {
              playShaker(t, 0.45);
            }

            // Lush rolled Rhodes chord (bar downbeat + gentle syncopated re-hit)
            if (s === 0) {
              playRhodesChord(chord.notes, t, beat * 2.5);
            } else if (s === 10) {
              playRhodesChord(chord.notes, t, beat * 1.45);
            }

            // Hypnotic gliding deep-house bassline
            if (s === 0) {
              playBass(chord.bass, t, beat * 0.72, 1.0);
            } else if (s === 6) {
              playBass(chord.bass, t, beat * 0.48, 0.85);
            } else if (s === 8) {
              playBass(chord.bass * 1.0, t, beat * 0.68, 0.92);
            } else if (s === 14) {
              playBass(chord.bassAlt, t, beat * 0.48, 0.88);
            }

            // Memorable stereo pluck melody (breathes with spacious silence!)
            if (s === 3) {
              playPluck(chord.hook[0], t, -0.35, 0.92);
            } else if (s === 7) {
              playPluck(chord.hook[1], t, 0.35, 0.82);
            } else if (s === 11) {
              playPluck(chord.hook[2], t, -0.22, 0.95);
            } else if (s === 14) {
              playPluck(chord.hook[3], t, 0.4, barIdx % 2 === 1 ? 0.9 : 0.7);
            }

            // Extra bar 4 subtle pickup note leading smoothly into Am9 loop!
            if (barIdx === 3 && s === 15) {
              playPluck(659.25, t, 0.12, 0.6);
            }

            nextTime += sixteenth;
            step += 1;
          }
        };

        scheduleAhead();
        seqTimerRef.current = window.setInterval(scheduleAhead, 90);
      }

      if (ctxRef.current.state === "suspended") {
        await ctxRef.current.resume();
      }

      playingRef.current = true;
      setIsPlaying(true);
      syncAudioClock(true, targetVolRef.current, 108, true);

      if (masterGainRef.current) {
        const now = ctxRef.current.currentTime;
        const g = masterGainRef.current.gain;
        g.cancelScheduledValues(now);
        g.setValueAtTime(g.value, now);
        g.linearRampToValueAtTime(targetVolRef.current * 0.92, now + 0.85);
      }
    } catch {
      // Autoplay blocked until user gesture
    }
  }, []);

  // File-mode dual-layer equal-power crossfade loop
  useEffect(() => {
    if (!hasFile) return;
    const a = audioARef.current;
    const b = audioBRef.current;
    if (!a || !b) return;

    a.volume = 0;
    b.volume = 0;

    const tick = (now: number) => {
      rafRef.current = requestAnimationFrame(tick);
      const dt = lastTimeRef.current ? Math.min(0.1, (now - lastTimeRef.current) / 1000) : 0.016;
      lastTimeRef.current = now;
      if (!playingRef.current) return;

      const smooth = 1 - Math.exp(-dt * 3.4);
      masterVolRef.current += (targetVolRef.current - masterVolRef.current) * smooth;
      const master = Math.max(0, Math.min(1, masterVolRef.current));

      const activeEl = activeLayerRef.current === "A" ? a : b;
      const nextEl = activeLayerRef.current === "A" ? b : a;

      if (activeEl.duration > crossfadeSec * 1.4 && !crossfadingRef.current) {
        const remaining = activeEl.duration - activeEl.currentTime;
        if (remaining <= crossfadeSec && remaining > 0) {
          crossfadingRef.current = true;
          crossfadeProgressRef.current = 0;
          try {
            nextEl.currentTime = 0;
          } catch {}
          nextEl.play().catch(() => {});
        }
      }

      if (crossfadingRef.current) {
        crossfadeProgressRef.current = Math.min(1, crossfadeProgressRef.current + dt / crossfadeSec);
        const p = crossfadeProgressRef.current;
        activeEl.volume = Math.max(0, Math.min(1, master * Math.cos(p * Math.PI * 0.5)));
        nextEl.volume = Math.max(0, Math.min(1, master * Math.sin(p * Math.PI * 0.5)));

        if (p >= 1) {
          activeEl.pause();
          try {
            activeEl.currentTime = 0;
          } catch {}
          activeLayerRef.current = activeLayerRef.current === "A" ? "B" : "A";
          crossfadingRef.current = false;
          crossfadeProgressRef.current = 1;
        }
      } else {
        activeEl.volume = master;
        nextEl.volume = 0;
      }
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [hasFile, crossfadeSec]);

  const startPlayback = useCallback(async () => {
    if (mutedRef.current || playingRef.current) return;
    if (!hasFile) {
      await ensureSynthStarted();
      return;
    }
    const activeEl = activeLayerRef.current === "A" ? audioARef.current : audioBRef.current;
    if (!activeEl) return;
    try {
      await activeEl.play();
      playingRef.current = true;
      setIsPlaying(true);
    } catch {}
  }, [hasFile, ensureSynthStarted]);

  useEffect(() => {
    if (mutedRef.current) return;
    startPlayback();

    const unlock = (e: Event) => {
      if (e.target instanceof Element && e.target.closest("[data-audio-toggle='true']")) {
        return;
      }
      if (!mutedRef.current && !playingRef.current) {
        startPlayback();
      }
      if (playingRef.current) {
        window.removeEventListener("pointerdown", unlock);
        window.removeEventListener("keydown", unlock);
      }
    };

    window.addEventListener("pointerdown", unlock, { passive: true });
    window.addEventListener("keydown", unlock, { passive: true });
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, [startPlayback]);

  useEffect(() => {
    return () => {
      if (seqTimerRef.current !== null) {
        window.clearInterval(seqTimerRef.current);
      }
      if (ctxRef.current) {
        ctxRef.current.close().catch(() => {});
        ctxRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState === "hidden") {
        audioARef.current?.pause();
        audioBRef.current?.pause();
        if (ctxRef.current && ctxRef.current.state === "running") {
          ctxRef.current.suspend().catch(() => {});
        }
        playingRef.current = false;
      } else if (!mutedRef.current && isPlaying) {
        startPlayback();
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);
    return () => document.removeEventListener("visibilitychange", handleVisibility);
  }, [isPlaying, startPlayback]);

  const toggleMute = useCallback(() => {
    const nextMuted = !mutedRef.current;
    mutedRef.current = nextMuted;
    setIsMuted(nextMuted);
    targetVolRef.current = nextMuted ? 0 : activeVol;
    syncAudioClock(!nextMuted && playingRef.current, targetVolRef.current, 108);

    try {
      sessionStorage.setItem(MUTE_KEY, nextMuted ? "1" : "0");
    } catch {}

    if (nextMuted) {
      if (!hasFile && ctxRef.current && masterGainRef.current) {
        const now = ctxRef.current.currentTime;
        const g = masterGainRef.current.gain;
        g.cancelScheduledValues(now);
        g.setValueAtTime(g.value, now);
        g.linearRampToValueAtTime(0.0001, now + 0.35);
        window.setTimeout(() => {
          if (mutedRef.current) {
            ctxRef.current?.suspend().catch(() => {});
            playingRef.current = false;
            setIsPlaying(false);
          }
        }, 400);
      } else {
        window.setTimeout(() => {
          if (mutedRef.current) {
            audioARef.current?.pause();
            audioBRef.current?.pause();
            playingRef.current = false;
            setIsPlaying(false);
          }
        }, 420);
      }
    } else {
      startPlayback();
    }
  }, [hasFile, activeVol, startPlayback]);

  const unmuteIfNeeded = useCallback(() => {
    if (mutedRef.current) {
      mutedRef.current = false;
      setIsMuted(false);
      try {
        sessionStorage.setItem(MUTE_KEY, "0");
      } catch {}
    }
    if (!playingRef.current) {
      startPlayback();
    }
  }, [startPlayback]);

  const handleModePick = useCallback(
    (mode: "fun" | "shop") => {
      setModeOverride(mode);
      unmuteIfNeeded();
    },
    [unmuteIfNeeded]
  );

  const handleActiveSlider = useCallback(
    (val: number) => {
      const clamped = Math.max(0, Math.min(activeMode === "shop" ? 0.65 : 1, val));
      if (activeMode === "fun") setHeroVol(clamped);
      else setScrolledVol(clamped);
      if (clamped > 0) unmuteIfNeeded();
    },
    [activeMode, unmuteIfNeeded]
  );

  const handleAutoReset = useCallback(() => {
    setHeroVol(heroVolume);
    setScrolledVol(scrolledVolume);
    setModeOverride("auto");
    unmuteIfNeeded();
  }, [heroVolume, scrolledVolume, unmuteIfNeeded]);

  const VolumeIcon = isMuted || !isPlaying || effectivePct === 0
    ? VolumeX
    : effectivePct < 45
      ? Volume1
      : Volume2;

  return (
    <>
      {hasFile && (
        <>
          <audio ref={audioARef} src={resolvedSrc} preload="auto" playsInline aria-hidden="true" />
          <audio ref={audioBRef} src={resolvedSrc} preload="auto" playsInline aria-hidden="true" />
        </>
      )}

      <div
        ref={panelWrapRef}
        data-audio-toggle="true"
        className="fixed bottom-4 left-4 sm:bottom-6 sm:left-6 z-40 flex flex-col items-start gap-2"
      >
        {/* Minimal Frosted Glass Sound Control Card */}
        {isPanelOpen && (
          <div
            role="dialog"
            aria-label="Sound Controls"
            className={cn(
              "w-[228px] rounded-2xl border p-3.5 shadow-2xl backdrop-blur-2xl animate-in fade-in slide-in-from-bottom-2 duration-150 space-y-3.5",
              "bg-white/82 text-[#111114] border-black/10",
              "dark:bg-[#16161b]/84 dark:text-white dark:border-white/15"
            )}
          >
            {/* Segmented Mode Switch: Fun Mode | Shopping Mode */}
            <div className="grid grid-cols-2 gap-1 rounded-full bg-black/5 dark:bg-white/10 p-1">
              <button
                type="button"
                onClick={() => handleModePick("fun")}
                className={cn(
                  "rounded-full py-1.5 text-[10.5px] font-bold transition-all",
                  activeMode === "fun"
                    ? "bg-[#111114] text-white dark:bg-white dark:text-[#111114] shadow-sm"
                    : "text-neutral-600 dark:text-zinc-300 hover:text-foreground"
                )}
              >
                Fun Mode
              </button>
              <button
                type="button"
                onClick={() => handleModePick("shop")}
                className={cn(
                  "rounded-full py-1.5 text-[10.5px] font-bold transition-all",
                  activeMode === "shop"
                    ? "bg-[#111114] text-white dark:bg-white dark:text-[#111114] shadow-sm"
                    : "text-neutral-600 dark:text-zinc-300 hover:text-foreground"
                )}
              >
                Shopping Mode
              </button>
            </div>

            {/* Volume Slider — only shown in Shopping Mode */}
            {activeMode === "shop" && (
              <div className="flex items-center gap-2.5 px-0.5">
                <button
                  type="button"
                  onClick={toggleMute}
                  aria-label={isMuted ? "Unmute" : "Mute"}
                  className="shrink-0 p-1 rounded-full hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
                >
                  <VolumeIcon className={cn("w-4 h-4", !isMuted && isPlaying && "text-sky-500")} />
                </button>
                <input
                  type="range"
                  min={0}
                  max={65}
                  step={1}
                  value={Math.min(65, Math.round(effectiveVol * 100))}
                  onChange={(e) => handleActiveSlider(Number(e.target.value) / 100)}
                  aria-label="Shopping Mode volume (max 65%)"
                  className="flex-1 h-1.5 rounded-full appearance-none cursor-pointer bg-black/15 dark:bg-white/20 accent-sky-500"
                />
                <span className="w-8 text-right text-[11px] font-bold tabular-nums opacity-85">
                  {effectivePct}%
                </span>
              </div>
            )}

            {/* Subtle footer: Auto-scroll status & quick Mute */}
            <div className="flex items-center justify-between pt-2 border-t border-black/10 dark:border-white/10 text-[10px]">
              <button
                type="button"
                onClick={handleAutoReset}
                className={cn(
                  "font-semibold transition-colors",
                  modeOverride === "auto"
                    ? "text-sky-600 dark:text-sky-400"
                    : "text-neutral-500 dark:text-zinc-400 hover:text-foreground"
                )}
              >
                {modeOverride === "auto" ? "Auto on scroll ✓" : "Reset Auto"}
              </button>
              <button
                type="button"
                onClick={toggleMute}
                className="font-semibold text-neutral-600 dark:text-zinc-300 hover:text-foreground transition-colors"
              >
                {isMuted || !isPlaying ? "Play" : "Mute"}
              </button>
            </div>
          </div>
        )}

        {/* Single Effortless Bottom-Left Minimal Pill */}
        <button
          type="button"
          onClick={() => setIsPanelOpen((o) => !o)}
          aria-label="Open sound controls"
          aria-expanded={isPanelOpen}
          title={
            isMuted || !isPlaying
              ? "Sound Off — tap to play"
              : `${activeMode === "fun" ? "Fun Mode" : "Shopping Mode"} · ${effectivePct}%`
          }
          className={cn(
            "inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-[10px] font-bold uppercase tracking-[0.12em] backdrop-blur-xl shadow-lg transition-all duration-300 hover:scale-105 active:scale-95",
            "bg-white/75 text-[#111114] border-black/10 hover:bg-white/90",
            "dark:bg-[#1a1a20]/75 dark:text-white dark:border-white/15 dark:hover:bg-[#24242c]/90"
          )}
        >
          {isMuted || !isPlaying ? (
            <>
              <VolumeX className="w-3.5 h-3.5 opacity-70" />
              <span>Sound</span>
            </>
          ) : (
            <>
              <VolumeIcon className="w-3.5 h-3.5 text-sky-500" />
              <span className="inline-flex items-end gap-[2px] h-2.5" aria-hidden="true">
                <span className="w-[2px] rounded-full bg-current animate-[pulse_0.9s_ease-in-out_infinite] h-1.5" />
                <span className="w-[2px] rounded-full bg-current animate-[pulse_0.7s_ease-in-out_infinite_0.15s] h-2.5" />
                <span className="w-[2px] rounded-full bg-current animate-[pulse_1.1s_ease-in-out_infinite_0.3s] h-1" />
              </span>
              <span className="tabular-nums opacity-85">{effectivePct}%</span>
            </>
          )}
        </button>
      </div>
    </>
  );
}
