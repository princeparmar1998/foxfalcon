"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { RotateCcw, ArrowLeft, Trophy } from "lucide-react";

interface KnightosRunnerGameProps {
  onBack: () => void;
  onRetryConnection: () => void;
  isChecking: boolean;
}

interface Obstacle {
  x: number;
  w: number;
  h: number;
  kind: "plinth" | "bag" | "rack";
}

interface Pickup {
  x: number;
  y: number;
  collected: boolean;
}

const CANVAS_W = 520;
const CANVAS_H = 190;
const GROUND_Y = 156;
const RUNNER_X = 64;
const RUNNER_W = 24;
const RUNNER_H = 38;
const GRAVITY = 0.72;
const JUMP_VEL = -12.2;
const DOUBLE_JUMP_VEL = -10.4;
const HI_KEY = "knightos_offline_runner_hi";

export function KnightosRunnerGame({
  onBack,
  onRetryConnection,
  isChecking,
}: KnightosRunnerGameProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number>(0);

  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [gameOver, setGameOver] = useState(false);

  // Mutable simulation state kept outside React for silky 60fps
  const stateRef = useRef({
    running: true,
    y: GROUND_Y - RUNNER_H,
    vy: 0,
    jumpsLeft: 2,
    speed: 5.2,
    dist: 0,
    bonus: 0,
    spawnTimer: 55,
    pickupTimer: 90,
    frame: 0,
    dashOffset: 0,
    obstacles: [] as Obstacle[],
    pickups: [] as Pickup[],
    trail: [] as Array<{ x: number; y: number; a: number }>,
  });

  useEffect(() => {
    try {
      const saved = Number(localStorage.getItem(HI_KEY) || "0");
      if (Number.isFinite(saved) && saved > 0) setHighScore(saved);
    } catch {}
  }, []);

  const persistHigh = useCallback((val: number) => {
    setHighScore((prev) => {
      if (val <= prev) return prev;
      try {
        localStorage.setItem(HI_KEY, String(val));
      } catch {}
      return val;
    });
  }, []);

  const jump = useCallback(() => {
    const s = stateRef.current;
    if (!s.running) return;
    if (s.jumpsLeft > 0) {
      s.vy = s.jumpsLeft === 2 ? JUMP_VEL : DOUBLE_JUMP_VEL;
      s.jumpsLeft -= 1;
    }
  }, []);

  const resetGame = useCallback(() => {
    const s = stateRef.current;
    s.running = true;
    s.y = GROUND_Y - RUNNER_H;
    s.vy = 0;
    s.jumpsLeft = 2;
    s.speed = 5.2;
    s.dist = 0;
    s.bonus = 0;
    s.spawnTimer = 50;
    s.pickupTimer = 85;
    s.frame = 0;
    s.obstacles = [];
    s.pickups = [];
    s.trail = [];
    setScore(0);
    setGameOver(false);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") {
        e.preventDefault();
        if (stateRef.current.running) {
          jump();
        } else {
          resetGame();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [jump, resetGame]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = CANVAS_W * dpr;
    canvas.height = CANVAS_H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const drawRunner = (y: number, frame: number, onGround: boolean) => {
      const s = stateRef.current;

      // Subtle electric-blue katana scarf / motion trail
      if (s.trail.length > 1) {
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(s.trail[0].x, s.trail[0].y);
        for (let i = 1; i < s.trail.length; i++) {
          ctx.lineTo(s.trail[i].x, s.trail[i].y);
        }
        ctx.strokeStyle = "rgba(56, 189, 248, 0.55)";
        ctx.lineWidth = 3;
        ctx.lineCap = "round";
        ctx.stroke();
        ctx.restore();
      }

      ctx.save();
      ctx.translate(RUNNER_X, y);

      // Flowing cape / haori
      const capeWave = onGround ? Math.sin(frame * 0.35) * 4 : -5;
      ctx.fillStyle = "rgba(255, 255, 255, 0.38)";
      ctx.beginPath();
      ctx.moveTo(8, 12);
      ctx.lineTo(-11, 20 + capeWave);
      ctx.lineTo(-7, 29 + capeWave * 0.6);
      ctx.lineTo(8, 25);
      ctx.closePath();
      ctx.fill();

      // Torso
      ctx.fillStyle = "rgba(255, 255, 255, 0.92)";
      ctx.beginPath();
      ctx.roundRect(6, 12, 13, 16, 4);
      ctx.fill();

      // Helmet / Kabuto head
      ctx.beginPath();
      ctx.arc(13, 7, 6.2, 0, Math.PI * 2);
      ctx.fill();

      // Subtle crescent crest on helmet
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(15, 3);
      ctx.quadraticCurveTo(21, -1, 24, -4);
      ctx.stroke();

      // Mini blue katana blade behind/beside runner
      ctx.strokeStyle = "#7dd3fc";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(16, 20);
      ctx.lineTo(31, 13);
      ctx.stroke();

      // Animated legs
      const stride = onGround ? Math.sin(frame * 0.42) * 6.5 : 4;
      ctx.strokeStyle = "rgba(255, 255, 255, 0.92)";
      ctx.lineWidth = 3.2;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(10, 27);
      ctx.lineTo(10 + stride, 37);
      ctx.moveTo(15, 27);
      ctx.lineTo(15 - stride, 37);
      ctx.stroke();

      ctx.restore();
    };

    const drawObstacle = (o: Obstacle) => {
      const top = GROUND_Y - o.h;
      ctx.save();
      if (o.kind === "plinth") {
        // Minimalist studio plinth block
        ctx.fillStyle = "rgba(255, 255, 255, 0.82)";
        ctx.beginPath();
        ctx.roundRect(o.x, top, o.w, o.h, [4, 4, 0, 0]);
        ctx.fill();
        ctx.fillStyle = "rgba(56, 189, 248, 0.55)";
        ctx.fillRect(o.x, top, o.w, 3);
      } else if (o.kind === "bag") {
        // Knightos shopping bag obstacle
        ctx.strokeStyle = "rgba(255, 255, 255, 0.88)";
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(o.x + o.w / 2, top + 2, 5.5, Math.PI, 0);
        ctx.stroke();
        ctx.fillStyle = "rgba(255, 255, 255, 0.78)";
        ctx.beginPath();
        ctx.roundRect(o.x, top + 2, o.w, o.h - 2, 3);
        ctx.fill();
        ctx.fillStyle = "rgba(15, 23, 42, 0.65)";
        ctx.font = "bold 9px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("K", o.x + o.w / 2, top + o.h * 0.62);
      } else {
        // Tall slim clothing rack stand
        ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(o.x + 3, GROUND_Y);
        ctx.lineTo(o.x + 3, top + 4);
        ctx.moveTo(o.x + o.w - 3, GROUND_Y);
        ctx.lineTo(o.x + o.w - 3, top + 4);
        ctx.moveTo(o.x, top + 4);
        ctx.lineTo(o.x + o.w, top + 4);
        ctx.stroke();
        // Hanging mini tee
        ctx.fillStyle = "rgba(56, 189, 248, 0.75)";
        ctx.beginPath();
        ctx.roundRect(o.x + 4, top + 8, o.w - 8, o.h * 0.48, 2);
        ctx.fill();
      }
      ctx.restore();
    };

    const drawPickup = (p: Pickup) => {
      if (p.collected) return;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(Math.sin(stateRef.current.frame * 0.1) * 0.15);
      ctx.fillStyle = "rgba(56, 189, 248, 0.95)";
      ctx.shadowColor = "rgba(56, 189, 248, 0.8)";
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.moveTo(0, -7);
      ctx.lineTo(7, 0);
      ctx.lineTo(0, 7);
      ctx.lineTo(-7, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };

    const loop = () => {
      const s = stateRef.current;
      ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

      // Soft horizon glow
      const hGrad = ctx.createLinearGradient(0, GROUND_Y - 40, 0, GROUND_Y);
      hGrad.addColorStop(0, "rgba(56, 189, 248, 0)");
      hGrad.addColorStop(1, "rgba(56, 189, 248, 0.08)");
      ctx.fillStyle = hGrad;
      ctx.fillRect(0, GROUND_Y - 40, CANVAS_W, 40);

      // Subtle scrolling ground line & dashes
      ctx.strokeStyle = "rgba(255, 255, 255, 0.35)";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(0, GROUND_Y);
      ctx.lineTo(CANVAS_W, GROUND_Y);
      ctx.stroke();

      ctx.strokeStyle = "rgba(255, 255, 255, 0.18)";
      ctx.lineWidth = 1;
      for (let x = -s.dashOffset; x < CANVAS_W; x += 28) {
        ctx.beginPath();
        ctx.moveTo(x, GROUND_Y + 9);
        ctx.lineTo(x + 12, GROUND_Y + 9);
        ctx.stroke();
      }

      if (s.running) {
        s.frame += 1;
        s.speed = Math.min(10.5, 5.2 + s.dist * 0.0022);
        s.dist += s.speed * 0.12;
        s.dashOffset = (s.dashOffset + s.speed) % 28;

        // Physics
        s.vy += GRAVITY;
        s.y += s.vy;
        const floorY = GROUND_Y - RUNNER_H;
        if (s.y >= floorY) {
          s.y = floorY;
          s.vy = 0;
          s.jumpsLeft = 2;
        }

        // Update trailing motion arc
        s.trail.push({ x: RUNNER_X + 4, y: s.y + 18, a: 1 });
        if (s.trail.length > 7) s.trail.shift();
        for (const t of s.trail) t.x -= s.speed * 0.85;

        // Spawn obstacles
        s.spawnTimer -= 1;
        if (s.spawnTimer <= 0) {
          const r = Math.random();
          const kind: Obstacle["kind"] =
            r < 0.4 ? "plinth" : r < 0.72 ? "bag" : "rack";
          const w = kind === "plinth" ? 18 : kind === "bag" ? 22 : 24;
          const h =
            kind === "plinth"
              ? 24 + Math.random() * 14
              : kind === "bag"
                ? 26
                : 34;
          s.obstacles.push({ x: CANVAS_W + 10, w, h, kind });
          s.spawnTimer = Math.max(44, 86 - s.speed * 3.5 + Math.random() * 28);
        }

        // Spawn blue diamond pickups
        s.pickupTimer -= 1;
        if (s.pickupTimer <= 0) {
          s.pickups.push({
            x: CANVAS_W + 10,
            y: GROUND_Y - (56 + Math.random() * 44),
            collected: false,
          });
          s.pickupTimer = 110 + Math.random() * 70;
        }

        // Move & check collisions
        const rx = RUNNER_X + 7;
        const ry = s.y + 5;
        const rw = RUNNER_W - 10;
        const rh = RUNNER_H - 7;

        for (const o of s.obstacles) {
          o.x -= s.speed;
          const oTop = GROUND_Y - o.h;
          if (
            rx < o.x + o.w - 3 &&
            rx + rw > o.x + 3 &&
            ry < GROUND_Y - 2 &&
            ry + rh > oTop + 3
          ) {
            s.running = false;
            const total = Math.floor(s.dist) + s.bonus;
            setScore(total);
            persistHigh(total);
            setGameOver(true);
          }
        }
        s.obstacles = s.obstacles.filter((o) => o.x + o.w > -20);

        for (const p of s.pickups) {
          p.x -= s.speed;
          if (
            !p.collected &&
            Math.abs(p.x - (rx + rw / 2)) < 18 &&
            Math.abs(p.y - (ry + rh / 2)) < 22
          ) {
            p.collected = true;
            s.bonus += 25;
          }
        }
        s.pickups = s.pickups.filter((p) => !p.collected && p.x > -20);

        if (s.frame % 4 === 0) {
          setScore(Math.floor(s.dist) + s.bonus);
        }
      }

      // Draw entities
      s.pickups.forEach(drawPickup);
      s.obstacles.forEach(drawObstacle);
      drawRunner(s.y, s.frame, s.y >= GROUND_Y - RUNNER_H - 0.5);

      rafRef.current = requestAnimationFrame(loop);
    };

    rafRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafRef.current);
  }, [persistHigh]);

  return (
    <div className="w-full space-y-3.5">
      {/* Header row with transparent typography */}
      <div className="flex items-center justify-between text-white/85">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-white/70 hover:text-white transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back
        </button>

        <div className="flex items-center gap-3 text-[11px] font-bold tabular-nums tracking-wider">
          <span className="inline-flex items-center gap-1 text-sky-300/90">
            <Trophy className="w-3 h-3" />
            HI {highScore}
          </span>
          <span className="text-white/95">{score}</span>
        </div>
      </div>

      {/* Glassy game arena */}
      <div
        onPointerDown={(e) => {
          e.preventDefault();
          if (gameOver) resetGame();
          else jump();
        }}
        role="button"
        tabIndex={0}
        aria-label="Knightos Offline Runner Game — Tap or press Space to jump"
        className="relative w-full overflow-hidden rounded-2xl border border-white/15 bg-black/25 backdrop-blur-md cursor-pointer select-none touch-none"
      >
        <canvas
          ref={canvasRef}
          className="block w-full h-auto aspect-[520/190]"
        />

        {/* Subtle transparent hint */}
        {!gameOver && score < 15 && (
          <div className="pointer-events-none absolute top-2.5 left-1/2 -translate-x-1/2 text-[10px] font-medium uppercase tracking-[0.2em] text-white/50 whitespace-nowrap">
            Tap or Space · Double Jump
          </div>
        )}

        {/* Game Over frosted overlay */}
        {gameOver && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2.5 bg-black/45 backdrop-blur-sm text-center p-4">
            <p className="text-sm font-black uppercase tracking-[0.2em] text-white/95">
              Run Ended
            </p>
            <p className="text-[11px] text-white/75 tabular-nums">
              Score {score} · Best {highScore}
            </p>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                resetGame();
              }}
              className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-white/20 hover:bg-white/30 border border-white/25 px-5 py-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-white transition"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Play Again
            </button>
          </div>
        )}
      </div>

      {/* Bottom glassy action pills */}
      <div className="flex items-center gap-2.5 pt-0.5">
        <button
          type="button"
          onClick={onRetryConnection}
          disabled={isChecking}
          className="flex-1 h-10 rounded-full bg-white/15 hover:bg-white/25 border border-white/15 text-white/90 text-xs font-semibold tracking-wide transition disabled:opacity-60"
        >
          {isChecking ? "Checking..." : "Retry Wi-Fi"}
        </button>
        <button
          type="button"
          onClick={resetGame}
          className="flex-1 h-10 rounded-full bg-white/22 hover:bg-white/32 border border-white/25 text-white text-xs font-semibold tracking-wide transition"
        >
          Restart
        </button>
      </div>
    </div>
  );
}
