import React, { useState, useRef, useEffect } from 'react';
import {
  Search, Music, History, Heart, Settings, Play, Pause,
  SkipForward, SkipBack, Volume2, FolderOpen, ChevronDown, X, Palette, Disc, Repeat1, Shuffle, Menu, Info, Globe, Moon, RotateCcw
} from 'lucide-react';
import { App as CapApp } from '@capacitor/app';
import { registerPlugin } from '@capacitor/core';
import { SplashScreen } from '@capacitor/splash-screen';

const YumiMediaSession = registerPlugin('YumiMediaSession');

const SECRET_YT_API_KEY = import.meta.env.VITE_YOUTUBE_API_KEY || 'AIzaSyBj0esmpxCgRnK6xQmpmQtjg09Odmt1Qbo';

const PLAYER_THEMES = [
  {
    id: 'midnight', name: 'ليلي عميق',
    bg: 'from-slate-950 via-indigo-950 to-slate-950',
    disc: 'from-indigo-500 via-purple-600 to-pink-500',
    accent: 'bg-indigo-600 hover:bg-indigo-500 text-white',
    range: 'accent-fuchsia-500', glow: 'shadow-fuchsia-500/40', preview: 'bg-indigo-600',
    viz: ['#2f6bff', '#5b5bf0', '#8b3df0', '#d629c8', '#ff2d9a'], glowHex: '#3b82f6',
    soft: 'bg-fuchsia-500/20 text-fuchsia-200', fav: 'fill-pink-400 text-pink-400'
  },
  {
    id: 'emerald', name: 'زمردي هادئ',
    bg: 'from-slate-950 via-emerald-950 to-slate-950',
    disc: 'from-emerald-400 via-teal-600 to-cyan-600',
    accent: 'bg-emerald-600 hover:bg-emerald-500 text-white',
    range: 'accent-emerald-400', glow: 'shadow-emerald-500/40', preview: 'bg-emerald-500',
    viz: ['#22d3ee', '#2dd4bf', '#34d399', '#4ade80', '#a3e635'], glowHex: '#10b981',
    soft: 'bg-emerald-500/20 text-emerald-200', fav: 'fill-emerald-300 text-emerald-300'
  },
  {
    id: 'ruby', name: 'ياقوتي دافئ',
    bg: 'from-slate-950 via-rose-950 to-slate-950',
    disc: 'from-rose-500 via-red-600 to-orange-500',
    accent: 'bg-rose-600 hover:bg-rose-500 text-white',
    range: 'accent-rose-400', glow: 'shadow-rose-500/40', preview: 'bg-rose-500',
    viz: ['#fb7185', '#f43f5e', '#ef4444', '#f97316', '#fbbf24'], glowHex: '#f43f5e',
    soft: 'bg-rose-500/20 text-rose-200', fav: 'fill-rose-300 text-rose-300'
  },
  {
    id: 'gold', name: 'ذهبي ملكي',
    bg: 'from-stone-950 via-amber-950 to-stone-950',
    disc: 'from-amber-400 via-yellow-600 to-orange-600',
    accent: 'bg-amber-600 hover:bg-amber-500 text-white',
    range: 'accent-amber-400', glow: 'shadow-amber-500/40', preview: 'bg-amber-500',
    viz: ['#fde047', '#facc15', '#f59e0b', '#f97316', '#ef4444'], glowHex: '#f59e0b',
    soft: 'bg-amber-500/20 text-amber-200', fav: 'fill-amber-300 text-amber-300'
  },
  {
    id: 'ocean', name: 'أزرق محيطي',
    bg: 'from-slate-950 via-sky-950 to-slate-950',
    disc: 'from-sky-400 via-blue-600 to-indigo-600',
    accent: 'bg-sky-600 hover:bg-sky-500 text-white',
    range: 'accent-sky-400', glow: 'shadow-sky-500/40', preview: 'bg-sky-500',
    viz: ['#22d3ee', '#38bdf8', '#3b82f6', '#6366f1', '#8b5cf6'], glowHex: '#38bdf8',
    soft: 'bg-sky-500/20 text-sky-200', fav: 'fill-sky-300 text-sky-300'
  },
  {
    id: 'amoled', name: 'أسود نقي AMOLED',
    bg: 'from-black via-zinc-950 to-black',
    disc: 'from-zinc-700 via-neutral-800 to-zinc-900',
    accent: 'bg-white text-black hover:bg-zinc-200',
    range: 'accent-white', glow: 'shadow-white/20', preview: 'bg-zinc-800 border border-zinc-600',
    viz: ['#71717a', '#a1a1aa', '#d4d4d8', '#f4f4f5', '#ffffff'], glowHex: '#ffffff',
    soft: 'bg-white/15 text-white', fav: 'fill-white text-white'
  }
];

const DISC_STYLES = [
  { id: 'classic', icon: '💿' },
  { id: 'wave', icon: '〰️' },
  { id: 'water', icon: '💧' },
  { id: 'pulse', icon: '💓' },
  { id: 'bars', icon: '📊' },
  { id: 'notes', icon: '🎵' },
  { id: 'stars', icon: '✨' },
  { id: 'fire', icon: '🔥' },
  { id: 'aurora', icon: '🌌' },
  { id: 'galaxy', icon: '🪐' },
  { id: 'neon', icon: '💡' },
  { id: 'vortex', icon: '🌀' }
];

const SILENT_WAV = 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';

const decodeHtml = (s = '') => {
  const el = document.createElement('textarea');
  el.innerHTML = s;
  return el.value;
};

/* ================== عنوان يزحف ببطء عند تجاوز المساحة (كل المحتوى) ================== */
function Marquee({ text, className = '' }) {
  const wrapRef = useRef(null);
  const innerRef = useRef(null);
  const [m, setM] = useState({ shift: 0, x: 0, dur: 12 });

  useEffect(() => {
    let alive = true;
    const measure = () => {
      const w = wrapRef.current, i = innerRef.current;
      if (!alive || !w || !i) return;
      const over = i.scrollWidth - w.clientWidth;
      if (over > 4) {
        const rtl = getComputedStyle(w).direction === 'rtl';
        setM({ shift: over, x: rtl ? over : -over, dur: Math.max(9, over / 16) });
      } else {
        setM({ shift: 0, x: 0, dur: 12 });
      }
    };
    measure();
    let ro = null;
    if (typeof ResizeObserver !== 'undefined' && wrapRef.current) {
      ro = new ResizeObserver(measure);
      ro.observe(wrapRef.current);
    }
    if (document.fonts?.ready) document.fonts.ready.then(measure).catch(() => {});
    window.addEventListener('resize', measure);
    return () => { alive = false; if (ro) ro.disconnect(); window.removeEventListener('resize', measure); };
  }, [text]);

  return (
    <div ref={wrapRef} className={`yumi-marquee ${className}`} data-overflow={m.shift ? '1' : '0'}>
      <span
        ref={innerRef}
        className={`yumi-marquee-inner ${m.shift ? 'is-scrolling' : ''}`}
        style={m.shift ? { '--marquee-x': `${m.x}px`, '--marquee-dur': `${m.dur}s` } : undefined}
      >
        {text}
      </span>
    </div>
  );
}

/* ================== المشغل البصري الاحترافي ================== */
function RadialVisualizer({ palette, glowHex, effect, isPlaying, progress, duration, artwork, graphRef, playbackMode, tuning, className = '' }) {
  const wrapRef = useRef(null);
  const canvasRef = useRef(null);
  const artRef = useRef({ cur: null, prev: null, fade: 1 });
  const stateRef = useRef({});
  stateRef.current = { palette, glowHex, effect, isPlaying, progress, duration, playbackMode, tuning };

  useEffect(() => {
    const st = artRef.current;
    st.prev = st.cur;
    st.cur = null;
    st.fade = 0;
    if (!artwork) return undefined;
    const img = new Image();
    img.onload = () => { st.cur = img; };
    img.src = artwork;
    return () => { img.onload = null; };
  }, [artwork]);

  useEffect(() => {
    const wrap = wrapRef.current, canvas = canvasRef.current;
    if (!wrap || !canvas) return undefined;
    const ctx = canvas.getContext('2d');
    let W = 0, H = 0, dpr = 1, raf = 0;
    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = wrap.clientWidth; H = wrap.clientHeight;
      canvas.width = Math.max(1, Math.round(W * dpr));
      canvas.height = Math.max(1, Math.round(H * dpr));
    };
    resize();
    let ro = null;
    if (typeof ResizeObserver !== 'undefined') { ro = new ResizeObserver(resize); ro.observe(wrap); }
    else window.addEventListener('resize', resize);

    const RING_COUNTS = [40, 52, 64, 76, 88, 100, 112];
    const TOTAL = RING_COUNTS.reduce((a, b) => a + b, 0);
    const sm = new Float32Array(TOTAL);
    const barSm = new Float32Array(128);
    const nSm = new Float32Array(84);
    const data = new Uint8Array(256);
    const scatter = Array.from({ length: 90 }, () => ({
      a: Math.random() * 6.283, r: 0.8 + Math.random() * 0.28, s: 1.6 + Math.random() * 3.4,
      ph: Math.random() * 6.283, sp: 0.4 + Math.random() * 1.2, drift: (Math.random() - 0.5) * 0.05
    }));
    const stars = Array.from({ length: 70 }, () => ({
      a: Math.random() * 6.283, r: 0.34 + Math.random() * 0.72, ph: Math.random() * 6.283,
      sp: 1.2 + Math.random() * 2.6, s: 2.5 + Math.random() * 4
    }));
    const gParts = Array.from({ length: 240 }, (_, i) => ({
      arm: i % 3, u: Math.random(), j: (Math.random() - 0.5), s: 1 + Math.random() * 2.2, ph: Math.random() * 6.283
    }));
    const vParts = Array.from({ length: 150 }, () => ({
      a: Math.random() * 6.283, r: 0, init: false, px: 0, py: 0, s: 1 + Math.random() * 2
    }));
    let ripples = [], notes = [], embers = [];
    let rot = 0, tickRot = 0, t = 0, last = performance.now();
    let bassRaw = 0, prevBassRaw = 0, lastBeat = 0, lastNote = 0, emberAcc = 0;
    let cacheKey = '', ringColors = [], barColors = [], scatterColors = [], galaxyColors = [], vortexColors = [];

    const hexRgb = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
    const rgba = (h, a) => { const c = hexRgb(h); return `rgba(${c[0]},${c[1]},${c[2]},${a})`; };
    const mixHex = (p, k) => {
      const x = Math.max(0, Math.min(1, k)) * (p.length - 1);
      const i = Math.min(p.length - 2, Math.floor(x));
      const f = x - i;
      const A = hexRgb(p[i]), B = hexRgb(p[i + 1]);
      return `rgb(${Math.round(A[0] + (B[0] - A[0]) * f)},${Math.round(A[1] + (B[1] - A[1]) * f)},${Math.round(A[2] + (B[2] - A[2]) * f)})`;
    };

    const frame = (now) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt;
      const S = stateRef.current;
      const tun = S.tuning || { intensity: 1, speed: 1, glow: 1 };
      const pal = S.palette;
      const key = pal.join(',');
      if (key !== cacheKey) {
        cacheKey = key;
        ringColors = RING_COUNTS.map((_, ri) => {
          const k = ri / (RING_COUNTS.length - 1);
          return [mixHex(pal, k - 0.07), mixHex(pal, k), mixHex(pal, k + 0.07)];
        });
        barColors = Array.from({ length: 128 }, (_, i) => mixHex(pal, i / 127));
        scatterColors = [mixHex(pal, 0.55), mixHex(pal, 0.75), mixHex(pal, 0.95), mixHex(pal, 0.35)];
        galaxyColors = Array.from({ length: 8 }, (_, i) => mixHex(pal, i / 7));
        vortexColors = Array.from({ length: 8 }, (_, i) => mixHex(pal, i / 7));
      }
      const playing = !!S.isPlaying;

      const g = graphRef.current;
      let real = false;
      if (g && S.playbackMode === 'audio') {
        try {
          g.analyser.getByteFrequencyData(data);
          let s = 0; for (let i = 0; i < 64; i++) s += data[i];
          real = s > 60;
        } catch (_) {}
      }
      if (!real) {
        const pulse = playing ? Math.pow(Math.max(0, Math.sin(t * Math.PI * 2 * (112 / 60))), 3) : 0;
        for (let i = 0; i < 256; i++) {
          const wave = playing
            ? 0.40 + 0.26 * Math.sin(t * 2.3 + i * 0.31) + 0.20 * Math.sin(t * 4.1 + i * 0.11 + 2) + 0.16 * Math.sin(t * 1.3 + i * 0.53)
            : 0.05 + 0.035 * Math.sin(t * 0.8 + i * 0.2);
          data[i] = Math.max(0, Math.min(255, (wave * 0.62 + pulse * Math.exp(-i / 24) * 0.95) * 255));
        }
      }
      let b = 0; for (let i = 2; i < 12; i++) b += data[i]; b /= 2550;
      prevBassRaw = bassRaw; bassRaw = bassRaw * 0.86 + b * 0.14;
      const bass = Math.min(1.1, bassRaw * tun.intensity);
      const beat = playing && bassRaw > 0.42 && bassRaw - prevBassRaw > 0.035 && now - lastBeat > 240;
      if (beat) lastBeat = now;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      const R = Math.min(W, H) * 0.49;
      if (R < 30) return;
      const r0 = R * 0.30;
      const eff = S.effect;
      const sc = eff === 'pulse' ? 1 + bass * 0.10 : 1 + bass * 0.02;
      ctx.translate(W / 2, H / 2);
      ctx.scale(sc, sc);
      const speeds = { classic: 0.12, wave: 0.05, water: 0.03, pulse: 0.10, bars: 0.05, notes: 0.08, stars: 0.06, fire: 0.07, aurora: 0.04, galaxy: 0.16, neon: 0.09, vortex: 0.05 };
      rot += dt * (speeds[eff] || 0.1) * tun.speed * (playing ? 1 : 0.25);
      tickRot -= dt * 0.22 * tun.speed * (playing ? 1 : 0.3);
      const inner = r0 * 1.34, outer = R * 0.80;

      /* مربعات متناثرة خارجية */
      for (let i = 0; i < scatter.length; i++) {
        const p = scatter[i];
        p.a += dt * p.drift * tun.speed * (playing ? 1 : 0.3);
        const rad = p.r * R + bass * 6;
        const tw = 0.22 + 0.5 * (0.5 + 0.5 * Math.sin(t * p.sp * 2 + p.ph)) + bass * 0.35;
        ctx.globalAlpha = Math.min(1, tw * (playing ? 1 : 0.55));
        ctx.fillStyle = scatterColors[i % 4];
        const s = p.s * (1 + bass * 0.6);
        ctx.fillRect(Math.cos(p.a) * rad - s / 2, Math.sin(p.a) * rad - s / 2, s, s);
      }

      /* موجات متمددة */
      if (eff === 'wave' && beat) ripples.push({ r: r0 * 1.3, a: 0.55 });
      ripples = ripples.filter(rp => rp.a > 0 && rp.r < R * 1.06);
      for (const rp of ripples) {
        rp.r += dt * R * 0.6; rp.a -= dt * 0.55;
        ctx.globalAlpha = Math.max(0, rp.a);
        ctx.strokeStyle = pal[3]; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(0, 0, rp.r, 0, 6.283); ctx.stroke();
      }

      const ringDim = eff === 'aurora' ? 0.45 : eff === 'galaxy' ? 0.32 : eff === 'vortex' ? 0.45 : 1;

      if (eff === 'bars') {
        const w = Math.max(2, ((6.283 * inner) / 128) * 0.5);
        for (let i = 0; i < 128; i++) {
          const bin = Math.floor((i / 128) * 140 + t * 9) % 160;
          barSm[i] = barSm[i] * 0.76 + (data[bin] / 255) * 0.24 * tun.intensity;
          const amp = Math.min(1.2, barSm[i]);
          const len = R * 0.09 + amp * R * 0.55;
          ctx.save();
          ctx.rotate((i / 128) * 6.283 + rot * 0.5);
          ctx.globalAlpha = Math.min(1, 0.32 + 0.68 * amp);
          ctx.fillStyle = barColors[i];
          ctx.fillRect(inner, -w / 2, len, w);
          ctx.restore();
        }
      } else if (eff === 'neon') {
        /* أقواس نيون متوهجة double-stroke */
        ctx.lineCap = 'round';
        const segs = 28;
        for (let k = 0; k < 3; k++) {
          const rr = inner + (outer - inner) * (k / 2);
          const cols = ringColors[k * 3];
          for (let i = 0; i < segs; i++) {
            const bin = Math.floor((i / segs) * 120 + k * 18 + t * 12) % 150;
            const ni = k * segs + i;
            nSm[ni] = nSm[ni] * 0.75 + (data[bin] / 255) * 0.25 * tun.intensity;
            const amp = Math.min(1.15, nSm[ni]);
            const a0 = (i / segs) * 6.283 + rot * (k % 2 ? -0.7 : 0.7);
            const a1 = a0 + (6.283 / segs) * 0.62;
            ctx.strokeStyle = cols[i % 3];
            ctx.globalAlpha = Math.min(1, (0.10 + 0.28 * amp) * tun.glow);
            ctx.lineWidth = 9 + bass * 4;
            ctx.beginPath(); ctx.arc(0, 0, rr, a0, a1); ctx.stroke();
            ctx.globalAlpha = Math.min(1, 0.22 + 0.78 * amp);
            ctx.lineWidth = 2.5;
            ctx.beginPath(); ctx.arc(0, 0, rr, a0, a1); ctx.stroke();
          }
        }
        ctx.lineCap = 'butt';
      } else {
        /* حلقات المربعات الأساسية */
        const prog = S.duration > 0 ? Math.min(1, S.progress / S.duration) : 0;
        let idx = 0;
        for (let ri = 0; ri < RING_COUNTS.length; ri++) {
          const count = RING_COUNTS[ri];
          const rr = inner + (outer - inner) * (ri / (RING_COUNTS.length - 1));
          const seg = ((6.283 * rr) / count) * 0.52;
          const dir = ri % 2 ? -1 : 1;
          const baseRot = rot * dir * (0.5 + ri * 0.12);
          const cols = ringColors[ri];
          for (let i = 0; i < count; i++, idx++) {
            const ang = (i / count) * 6.283 + baseRot;
            const bin = Math.floor((i / count) * 96 + ri * 14 + t * 10) % 140;
            sm[idx] = sm[idx] * 0.78 + (data[bin] / 255) * 0.22 * tun.intensity;
            const amp = Math.min(1.2, sm[idx]);
            let alpha = (0.28 + 0.72 * amp) * ringDim;
            let size = seg * (0.6 + 0.55 * amp);
            let rad = rr + amp * R * 0.035;
            let x = Math.cos(ang) * rad, y = Math.sin(ang) * rad;
            if (eff === 'water') {
              const a01 = ((((ang + Math.PI / 2) % 6.283) + 6.283) % 6.283) / 6.283;
              const lit = a01 <= prog;
              alpha = lit ? 0.35 + 0.65 * amp : 0.09;
              if (!lit) size = seg * 0.5;
              if (Math.abs(a01 - prog) < 0.02) {
                rad += Math.sin(t * 6 + ri) * 3;
                x = Math.cos(ang) * rad; y = Math.sin(ang) * rad;
              }
            } else if (eff === 'wave') {
              rad += Math.sin(ang * 3 + t * 2.2) * R * 0.02 * (0.4 + bass);
              x = Math.cos(ang) * rad; y = Math.sin(ang) * rad;
            } else if (eff === 'fire') {
              y -= amp * 7;
              alpha *= 0.7 + 0.3 * Math.sin(t * 15 + i * 2.1);
            } else if (eff === 'stars') {
              alpha *= 0.55 + 0.45 * Math.sin(t * 3 + i * 1.7 + ri);
            }
            ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
            ctx.fillStyle = cols[i % 3];
            ctx.fillRect(x - size / 2, y - size / 2, size, size);
          }
        }
      }

      /* شفق قطبي: أشرطة متدفقة */
      if (eff === 'aurora') {
        for (let k = 0; k < 3; k++) {
          const rb = R * (0.52 + 0.14 * k);
          ctx.beginPath();
          for (let s = 0; s <= 90; s++) {
            const ang = (s / 90) * 6.283;
            const wob = Math.sin(ang * (3 + k) + t * (0.7 + 0.25 * k) * tun.speed + k * 2.1) * R * 0.055 * (0.45 + bass);
            const rr = rb + wob;
            const x = Math.cos(ang) * rr, y = Math.sin(ang) * rr;
            if (s === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
          }
          ctx.closePath();
          ctx.strokeStyle = pal[k + 1];
          ctx.globalAlpha = Math.min(1, (0.10 + 0.18 * bass) * tun.glow);
          ctx.lineWidth = R * 0.075;
          ctx.stroke();
          ctx.globalAlpha = Math.min(1, 0.30 + 0.45 * bass);
          ctx.lineWidth = R * 0.026;
          ctx.stroke();
        }
      }

      /* مجرة: أذرع حلزونية */
      if (eff === 'galaxy') {
        for (let i = 0; i < gParts.length; i++) {
          const p = gParts[i];
          const a = p.arm * 2.094 + p.u * 4.6 + rot * 0.7 + p.j * 0.25;
          const rr = r0 * 1.18 + p.u * (R * 0.86 - r0 * 1.18) + Math.sin(t * 1.3 + p.ph) * 2;
          const alpha = (1 - p.u * 0.75) * (0.35 + 0.65 * bass) * (0.6 + 0.4 * Math.sin(t * 2 + p.ph));
          ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
          ctx.fillStyle = galaxyColors[Math.min(7, Math.floor(p.u * 8))];
          const s = p.s * (1 + bass * 0.5);
          ctx.fillRect(Math.cos(a) * rr - s / 2, Math.sin(a) * rr - s / 2, s, s);
        }
      }

      /* دوامة: جزيئات بذيول تنجذب للمركز */
      if (eff === 'vortex') {
        ctx.lineCap = 'round';
        for (let i = 0; i < vParts.length; i++) {
          const p = vParts[i];
          if (!p.init || p.r < r0 * 1.12 || p.r > R * 1.1) {
            p.r = R * (0.9 + Math.random() * 0.16);
            p.a = Math.random() * 6.283;
            p.init = true;
            p.px = null;
          }
          p.a += dt * (0.5 + (1 - p.r / R) * 2.4) * tun.speed * (playing ? 1 : 0.3);
          p.r -= dt * R * (0.10 + 0.22 * bass) * tun.speed * (playing ? 1 : 0.3);
          const x = Math.cos(p.a) * p.r, y = Math.sin(p.a) * p.r;
          const col = vortexColors[Math.max(0, Math.min(7, Math.floor((1 - p.r / R) * 8)))];
          if (p.px !== null) {
            ctx.globalAlpha = Math.min(1, 0.15 + 0.55 * (p.r / R));
            ctx.strokeStyle = col;
            ctx.lineWidth = p.s;
            ctx.beginPath(); ctx.moveTo(p.px, p.py); ctx.lineTo(x, y); ctx.stroke();
          }
          p.px = x; p.py = y;
        }
        ctx.lineCap = 'butt';
      }

      /* حلقة الشرطات الدقيقة */
      ctx.globalAlpha = 0.55;
      ctx.strokeStyle = pal[0]; ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let k = 0; k < 96; k++) {
        const a = (k / 96) * 6.283 + tickRot;
        const c = Math.cos(a), s = Math.sin(a);
        ctx.moveTo(c * r0 * 1.13, s * r0 * 1.13);
        ctx.lineTo(c * r0 * 1.24, s * r0 * 1.24);
      }
      ctx.stroke();

      /* توهج مركزي */
      const glow = ctx.createRadialGradient(0, 0, r0 * 0.3, 0, 0, r0 * 1.9);
      glow.addColorStop(0, rgba(S.glowHex, Math.min(1, (0.5 + bass * 0.3) * tun.glow)));
      glow.addColorStop(1, rgba(S.glowHex, 0));
      ctx.globalAlpha = 1;
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(0, 0, r0 * 1.9, 0, 6.283); ctx.fill();

      /* صورة الأغنية مع انتقال متقاطع ناعم */
      ctx.save();
      ctx.beginPath(); ctx.arc(0, 0, r0, 0, 6.283); ctx.clip();
      const dg = ctx.createLinearGradient(-r0, -r0, r0, r0);
      dg.addColorStop(0, pal[0]); dg.addColorStop(1, pal[3]);
      ctx.globalAlpha = 1;
      ctx.fillStyle = dg; ctx.fillRect(-r0, -r0, 2 * r0, 2 * r0);
      const st = artRef.current;
      if (st.cur && st.fade < 1) st.fade = Math.min(1, st.fade + dt * 1.6);
      if (!st.cur && !st.prev) st.fade = 1;
      const breathe = 1 + bass * 0.035;
      const drawCover = (img, alpha) => {
        if (!img || !img.complete || !img.naturalWidth) return;
        const s = Math.max((2 * r0) / img.naturalWidth, (2 * r0) / img.naturalHeight) * breathe;
        ctx.globalAlpha = alpha;
        ctx.drawImage(img, (-img.naturalWidth * s) / 2, (-img.naturalHeight * s) / 2, img.naturalWidth * s, img.naturalHeight * s);
      };
      if (st.prev) drawCover(st.prev, 1);
      if (st.cur) drawCover(st.cur, st.fade);
      if (st.fade >= 1) st.prev = null;
      if (!st.cur && !st.prev) {
        ctx.globalAlpha = 0.92;
        ctx.fillStyle = '#ffffff';
        ctx.font = `${Math.round(r0 * 1.05)}px serif`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('♪', 0, r0 * 0.06);
      }
      if (eff === 'water') {
        const prog = S.duration > 0 ? Math.min(1, S.progress / S.duration) : 0;
        const level = r0 - 2 * r0 * prog;
        ctx.beginPath(); ctx.moveTo(-r0, level);
        for (let x = -r0; x <= r0; x += 5) ctx.lineTo(x, level + Math.sin(x * 0.09 + t * 3.2) * 3);
        ctx.lineTo(r0, r0); ctx.lineTo(-r0, r0); ctx.closePath();
        ctx.globalAlpha = 1;
        ctx.fillStyle = rgba(pal[2], 0.34); ctx.fill();
      }
      ctx.restore();
      ctx.globalAlpha = 0.95; ctx.strokeStyle = pal[0]; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, 0, r0 + 2, 0, 6.283); ctx.stroke();
      ctx.globalAlpha = 0.35; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(0, 0, r0 + 5, 0, 6.283); ctx.stroke();

      /* نوتات متطايرة */
      if (eff === 'notes' && playing && (beat || now - lastNote > 430)) {
        lastNote = now;
        if (notes.length < 26) {
          const a = Math.random() * 6.283;
          notes.push({
            x: Math.cos(a) * r0 * 1.5, y: Math.sin(a) * r0 * 1.5,
            vx: (Math.random() - 0.5) * 16, vy: -(22 + Math.random() * 30),
            life: 1, ch: '♪♫♩♬'[Math.floor(Math.random() * 4)],
            s: 13 + Math.random() * 10, c: pal[2 + Math.floor(Math.random() * 3)]
          });
        }
      }
      notes = notes.filter(n => n.life > 0);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      for (const n of notes) {
        n.x += n.vx * dt; n.y += n.vy * dt; n.life -= dt * 0.5;
        ctx.globalAlpha = Math.max(0, n.life) * 0.9;
        ctx.fillStyle = n.c; ctx.font = `${n.s}px serif`;
        ctx.fillText(n.ch, n.x, n.y);
      }

      /* نجوم متلألئة */
      if (eff === 'stars') {
        ctx.lineWidth = 1.4;
        for (const stt of stars) {
          const a = (0.5 + 0.5 * Math.sin(t * stt.sp + stt.ph)) * (playing ? 0.9 : 0.4) * (0.45 + bass * 0.8);
          if (a < 0.05) continue;
          const x = Math.cos(stt.a) * stt.r * R, y = Math.sin(stt.a) * stt.r * R;
          const l = stt.s * (1 + bass * 0.8);
          ctx.globalAlpha = Math.min(1, a);
          ctx.strokeStyle = stt.ph > 3.14 ? '#ffffff' : pal[4];
          ctx.beginPath();
          ctx.moveTo(x - l, y); ctx.lineTo(x + l, y);
          ctx.moveTo(x, y - l); ctx.lineTo(x, y + l);
          ctx.stroke();
        }
      }

      /* جمرات نار */
      if (eff === 'fire') {
        emberAcc += (playing ? 42 + bass * 90 : 5) * dt;
        while (emberAcc >= 1 && embers.length < 140) {
          emberAcc -= 1;
          const a = Math.random() * 6.283, rr = R * (0.5 + Math.random() * 0.34);
          embers.push({
            x: Math.cos(a) * rr, y: Math.sin(a) * rr,
            vx: (Math.random() - 0.5) * 22, vy: -(28 + Math.random() * 62),
            life: 1, s: 1.6 + Math.random() * 3.6, ph: Math.random() * 6.283,
            c: Math.random() < 0.12 ? '#ffffff' : pal[2 + Math.floor(Math.random() * 3)]
          });
        }
        emberAcc = Math.min(emberAcc, 4);
        embers = embers.filter(e => e.life > 0);
        for (const e of embers) {
          e.x += (e.vx + Math.sin(t * 3 + e.ph) * 12) * dt;
          e.y += e.vy * dt; e.life -= dt * 0.7;
          ctx.globalAlpha = Math.max(0, e.life) * (0.55 + 0.45 * Math.sin(t * 18 + e.ph));
          ctx.fillStyle = e.c;
          ctx.fillRect(e.x - e.s / 2, e.y - e.s / 2, e.s, e.s);
        }
      }
      ctx.globalAlpha = 1;
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      if (ro) ro.disconnect(); else window.removeEventListener('resize', resize);
    };
  }, [graphRef]);

  return (
    <div ref={wrapRef} className={`relative ${className}`}>
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full pointer-events-none" />
    </div>
  );
}

export default function App() {
  const detectedLanguage = (() => {
    const raw = (navigator.languages?.[0] || navigator.language || 'ar').toLowerCase();
    if (raw.startsWith('fr')) return 'fr';
    if (raw.startsWith('en')) return 'en';
    return 'ar';
  })();
  const [language, setLanguage] = useState(() => localStorage.getItem('yumi-language') || 'auto');
  const lang = language === 'auto' ? detectedLanguage : language;
  const tr = (ar, en, fr) => lang === 'en' ? en : lang === 'fr' ? fr : ar;

  useEffect(() => {
    localStorage.setItem('yumi-language', language);
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }, [language, lang]);

  const [activeTab, setActiveTab] = useState('search');
  const [localTracks, setLocalTracks] = useState([]);
  const [searchResults, setSearchResults] = useState([]);
  const [searchError, setSearchError] = useState('');
  const [favorites, setFavorites] = useState(() => { try { return JSON.parse(localStorage.getItem('yumi-favorites') || '[]'); } catch (_) { return []; } });
  const [history, setHistory] = useState(() => { try { return JSON.parse(localStorage.getItem('yumi-history') || '[]'); } catch (_) { return []; } });
  const [currentTrack, setCurrentTrack] = useState(null);
  const [queue, setQueue] = useState([]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [repeatOne, setRepeatOne] = useState(() => localStorage.getItem('yumi-repeat') === '1');
  const [shuffleEnabled, setShuffleEnabled] = useState(() => localStorage.getItem('yumi-shuffle') === '1');
  const [isFullPlayerOpen, setIsFullPlayerOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isAboutOpen, setIsAboutOpen] = useState(false);
  const WEBSITE_URL = 'https://yumi-player.freedev.app';
  const [isLoadingAudio, setIsLoadingAudio] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [discStyle, setDiscStyle] = useState(() => localStorage.getItem('yumi-disc') || 'classic');
  const [playerThemeId, setPlayerThemeId] = useState(() => localStorage.getItem('yumi-theme') || 'midnight');
  const [boostEnabled, setBoostEnabled] = useState(() => localStorage.getItem('yumi-boost') === '1');
  const [vizTuning, setVizTuning] = useState(() => {
    try {
      const v = JSON.parse(localStorage.getItem('yumi-viz') || '{}');
      const cl = (x, a, b, d) => Math.min(b, Math.max(a, Number.isFinite(+x) ? +x : d));
      return { intensity: cl(v.intensity, 0.4, 2, 1), speed: cl(v.speed, 0.2, 2.5, 1), glow: cl(v.glow, 0, 2, 1) };
    } catch (_) { return { intensity: 1, speed: 1, glow: 1 }; }
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [playbackMode, setPlaybackMode] = useState('audio');
  const [dragOffset, setDragOffset] = useState(0);

  const touchStartY = useRef(null);
  const audioRef = useRef(null);
  const keepAliveAudioRef = useRef(null);
  const ytPlayerRef = useRef(null);
  const ytIntervalRef = useRef(null);
  const audioGraphRef = useRef(null);
  const fileInputRef = useRef(null);
  const searchInputRef = useRef(null);
  const corsRetryRef = useRef(false);
  const localUrlsRef = useRef([]);
  const lastPosRef = useRef(0);
  const handlersRef = useRef({});
  const isPlayingRef = useRef(false);
  const playbackModeRef = useRef(playbackMode);
  const nativeBackgroundRef = useRef(false);
  const nativeHandoffRef = useRef(false);
  const nativeRestoreRef = useRef(false);
  const currentTrackRef = useRef(null);
  const repeatOneRef = useRef(false);
  const shuffleEnabledRef = useRef(false);
  isPlayingRef.current = isPlaying;
  playbackModeRef.current = playbackMode;
  currentTrackRef.current = currentTrack;
  repeatOneRef.current = repeatOne;
  shuffleEnabledRef.current = shuffleEnabled;

  const activeTheme = PLAYER_THEMES.find(t => t.id === playerThemeId) || PLAYER_THEMES[0];

  useEffect(() => { localStorage.setItem('yumi-theme', playerThemeId); }, [playerThemeId]);
  useEffect(() => { localStorage.setItem('yumi-disc', discStyle); }, [discStyle]);
  useEffect(() => { localStorage.setItem('yumi-boost', boostEnabled ? '1' : '0'); }, [boostEnabled]);
  useEffect(() => { localStorage.setItem('yumi-repeat', repeatOne ? '1' : '0'); }, [repeatOne]);
  useEffect(() => { localStorage.setItem('yumi-shuffle', shuffleEnabled ? '1' : '0'); }, [shuffleEnabled]);
  useEffect(() => { localStorage.setItem('yumi-viz', JSON.stringify(vizTuning)); }, [vizTuning]);
  useEffect(() => { localStorage.setItem('yumi-favorites', JSON.stringify(favorites.filter(t => !t.isLocal))); }, [favorites]);
  useEffect(() => { localStorage.setItem('yumi-history', JSON.stringify(history.filter(t => !t.isLocal))); }, [history]);

  useEffect(() => {
    let listener;
    let cancelled = false;
    YumiMediaSession.addListener('mediaAction', ({ action, title, artist, streamUrl }) => {
      if (action !== 'trackChanged' || !streamUrl) return;
      const changedTrack = {
        id: streamUrl,
        name: title || 'Yumi Music',
        artist: artist || 'Yumi Music',
        nativeUri: streamUrl,
        isLocal: true
      };
      setCurrentTrack(changedTrack);
      setHistory(prev => [changedTrack, ...prev.filter(item => item.id !== changedTrack.id)].slice(0, 40));
      setPlaybackMode('audio');
      setProgress(0);
      setDuration(0);
      setIsPlaying(true);
    }).then(handle => {
      if (cancelled) handle.remove();
      else listener = handle;
    }).catch(() => {});
    return () => {
      cancelled = true;
      listener?.remove?.();
    };
  }, []);

  const themeName = (id) => ({
    midnight: tr('ليلي عميق', 'Deep night', 'Nuit profonde'),
    emerald: tr('زمردي هادئ', 'Calm emerald', 'Émeraude calme'),
    ruby: tr('ياقوتي دافئ', 'Warm ruby', 'Rubis chaleureux'),
    gold: tr('ذهبي ملكي', 'Royal gold', 'Or royal'),
    ocean: tr('أزرق محيطي', 'Ocean blue', 'Bleu océan'),
    amoled: tr('أسود نقي AMOLED', 'Pure black AMOLED', 'Noir pur AMOLED')
  }[id] || id);
  const discLabel = (id) => ({
    classic: tr('كلاسيكي', 'Classic', 'Classique'),
    wave: tr('موجات الصوت', 'Sound waves', 'Ondes sonores'),
    water: tr('ماء متدرج', 'Rising water', 'Eau progressive'),
    pulse: tr('نبضات', 'Pulse', 'Pulsations'),
    bars: tr('أعمدة متراقصة', 'Dancing bars', 'Barres animées'),
    notes: tr('نوتات', 'Music notes', 'Notes de musique'),
    stars: tr('نجوم', 'Stars', 'Étoiles'),
    fire: tr('نار', 'Fire', 'Feu'),
    aurora: tr('شفق قطبي', 'Aurora', 'Aurore'),
    galaxy: tr('مجرة', 'Galaxy', 'Galaxie'),
    neon: tr('نيون نابض', 'Neon pulse', 'Néon pulsé'),
    vortex: tr('دوامة', 'Vortex', 'Vortex')
  }[id] || id);
  const discDescription = (id) => ({
    classic: tr('دوران منتظم', 'Steady rotation', 'Rotation régulière'),
    wave: tr('حلقات نبضية', 'Pulsing rings', 'Anneaux pulsés'),
    water: tr('يمتلئ مع التقدم', 'Fills with progress', 'Se remplit avec la lecture'),
    pulse: tr('ينبض مع الموسيقى', 'Pulses with music', 'Pulse avec la musique'),
    bars: tr('مطياف صوتي', 'Audio spectrum', 'Spectre audio'),
    notes: tr('نغمات متطايرة', 'Floating notes', 'Notes flottantes'),
    stars: tr('لمعان متلألئ', 'Shimmering glow', 'Éclat scintillant'),
    fire: tr('طاقة مشتعلة', 'Burning energy', 'Énergie ardente'),
    aurora: tr('أشرطة ضوئية متدفقة', 'Flowing light ribbons', 'Rubans lumineux'),
    galaxy: tr('أذرع حلزونية نجمية', 'Spiral star arms', 'Bras spiraux étoilés'),
    neon: tr('أقواس متوهجة', 'Glowing arcs', 'Arcs lumineux'),
    vortex: tr('جزيئات تنجذب للمركز', 'Particles pulled inward', 'Particules aspirées')
  }[id] || '');

  const ensureAudioGraph = () => {
    if (audioGraphRef.current || !audioRef.current) return audioGraphRef.current;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      const ctx = new Ctx();
      const source = ctx.createMediaElementSource(audioRef.current);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 512;
      analyser.smoothingTimeConstant = 0.82;
      const gain = ctx.createGain();
      source.connect(analyser);
      analyser.connect(gain);
      gain.connect(ctx.destination);
      audioGraphRef.current = { ctx, analyser, gain };
    } catch (_) {}
    return audioGraphRef.current;
  };

  const startBackgroundService = async (track = currentTrackRef.current) => {
    const audio = audioRef.current;
    // Start Android's foreground media service while the app is still visible.
    // This avoids trying to create the service only after Android backgrounds the WebView.
    const source = track?.nativeUri || audio?.currentSrc || audio?.src || '';
    if (!track || !source || nativeBackgroundRef.current || nativeHandoffRef.current) return;
    nativeHandoffRef.current = true;
    // Android MediaPlayer cannot open WebView blob: URLs used by locally selected files.
    if (!(source.startsWith('http://') || source.startsWith('https://') || source.startsWith('content://'))) {
      // Do not leave the handoff lock set when the source cannot be opened by MediaPlayer.
      nativeHandoffRef.current = false;
      console.warn('Yumi background handoff skipped: source is not a native HTTP(S) stream.');
      return;
    }
    let readyListener = null;
    let readyTimer = null;
    try {
      await YumiMediaSession.requestNotificationsPermission();
      let resolveNativeReady, rejectNativeReady;
      const nativeReady = new Promise((resolve, reject) => {
        resolveNativeReady = resolve;
        rejectNativeReady = reject;
      });
      readyListener = await YumiMediaSession.addListener('mediaAction', ({ action }) => {
        if (action === 'prepared') resolveNativeReady(true);
        if (action === 'error') rejectNativeReady(new Error('Android MediaPlayer could not prepare this stream.'));
      });
      readyTimer = setTimeout(() => rejectNativeReady(new Error('Timed out waiting for Android audio player.')), 10000);
      const nativeSourceTracks = (localTracks.some(item => item.nativeUri) ? localTracks : [track])
        .filter(item => item.nativeUri)
        .map(item => ({
          title: item.name || 'Yumi Music',
          artist: item.artist || 'Yumi Music',
          artwork: item.thumbnail || '',
          streamUrl: item.nativeUri
        }));
      if (!nativeSourceTracks.some(item => item.streamUrl === source)) {
        nativeSourceTracks.push({ title: track.name || 'Yumi Music', artist: track.artist || 'Yumi Music', artwork: track.thumbnail || '', streamUrl: source });
      }
      const nativeQueueIndex = Math.max(0, nativeSourceTracks.findIndex(item => item.streamUrl === source));
      await YumiMediaSession.startMediaSession({
        title: track.name || 'Yumi Music',
        artist: track.artist || 'Yumi Music',
        artwork: track.thumbnail || '',
        streamUrl: source,
        queue: JSON.stringify(nativeSourceTracks),
        queueIndex: nativeQueueIndex,
        isPlaying: true,
        position: track.nativeUri ? 0 : (audio.currentTime || 0),
        duration: track.nativeUri ? 0 : (audio.duration || 0)
      });
      await nativeReady;
      nativeBackgroundRef.current = true;
      audio.pause();
    } catch (error) {
      console.warn('Yumi native background playback unavailable; keeping WebView audio:', error);
      try { await YumiMediaSession.stopMediaSession(); } catch (_) {}
    } finally {
      if (readyTimer) clearTimeout(readyTimer);
      readyListener?.remove?.();
      nativeHandoffRef.current = false;
    }
  };
  const stopBackgroundService = async () => {
    try { await YumiMediaSession.stopMediaSession(); } catch (_) {}
    nativeBackgroundRef.current = false;
  };
  const restoreWebPlayback = async () => {
    if (!nativeBackgroundRef.current || nativeRestoreRef.current) return;
    nativeRestoreRef.current = true;
    try {
      const info = await YumiMediaSession.getPlaybackInfo();
      const audio = audioRef.current;

      // Never stop the native player until WebView playback has actually resumed.
      // On Android, appStateChange can fire before the WebView is ready to play.
      if (audio && info?.isPlaying) {
        if (Number.isFinite(info.position)) {
          try { audio.currentTime = info.position; } catch (_) {}
        }
        try {
          // The media element is routed through Web Audio; Android may suspend that
          // AudioContext while the app is backgrounded. Resume it before switching back.
          const graph = audioGraphRef.current;
          if (graph?.ctx?.state === 'suspended') await graph.ctx.resume();
          await audio.play();
          if (audio.paused) throw new Error('HTML audio did not enter playback.');
          setIsPlaying(true);
          await YumiMediaSession.stopMediaSession();
          nativeBackgroundRef.current = false;
          return;
        } catch (playError) {
          console.warn('Web playback is not ready; keeping native playback alive:', playError);
          return;
        }
      }

      if (audio && Number.isFinite(info?.position)) {
        try { audio.currentTime = info.position; } catch (_) {}
      }
      await YumiMediaSession.stopMediaSession();
      nativeBackgroundRef.current = false;
      setIsPlaying(false);
    } catch (error) {
      console.warn('Could not restore foreground playback:', error);
      // Do not clear the native flag or stop its service on a transient resume error.
    } finally {
      nativeRestoreRef.current = false;
    }
  };

  useEffect(() => {
    SplashScreen.hide().catch(() => {});
    if (!document.getElementById('yt-iframe-api')) {
      const tag = document.createElement('script');
      tag.id = 'yt-iframe-api';
      tag.src = 'https://www.youtube.com/iframe_api';
      document.body.appendChild(tag);
    }
    let listener = null;
    try {
      listener = CapApp.addListener('appStateChange', ({ isActive }) => {
        if (!isActive && isPlayingRef.current) {
          if (playbackModeRef.current === 'audio') startBackgroundService(currentTrackRef.current);
          else { ytPlayerRef.current?.pauseVideo?.(); setIsPlaying(false); }
        }
      });
    } catch (_) {}
    const syncVisiblePlaybackState = async () => {
      if (playbackModeRef.current !== 'audio') return;
      try {
        const info = await YumiMediaSession.getPlaybackInfo();
        if (nativeBackgroundRef.current && typeof info?.isPlaying === 'boolean') {
          setIsPlaying(info.isPlaying);
          return;
        }
      } catch (_) {}
      const audio = audioRef.current;
      if (audio && !audio.paused && !audio.ended) setIsPlaying(true);
    };
    const handleVisibility = () => {
      if (document.hidden && isPlayingRef.current) {
        if (playbackModeRef.current === 'audio') startBackgroundService(currentTrackRef.current);
        else { ytPlayerRef.current?.pauseVideo?.(); setIsPlaying(false); }
      } else if (!document.hidden) {
        // Refresh the play/pause icon from the actual player after returning to the app.
        syncVisiblePlaybackState();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    let mediaActionListener;
    YumiMediaSession.addListener('mediaAction', ({ action }) => {
      if (action === 'play') handlersRef.current.resumePlayback?.();
      else if (action === 'pause') handlersRef.current.pausePlayback?.();
      else if (action === 'next') handlersRef.current.playNext?.();
      else if (action === 'previous') handlersRef.current.playPrev?.();
      else if (action === 'ended') handlersRef.current.handleTrackEnded?.();
    }).then(listener => { mediaActionListener = listener; }).catch(() => {});
    const nativeProgressTimer = setInterval(async () => {
      if (!nativeBackgroundRef.current) return;
      try {
        const info = await YumiMediaSession.getPlaybackInfo();
        if (Number.isFinite(info?.position)) setProgress(info.position);
        if (Number.isFinite(info?.duration) && info.duration > 0) setDuration(info.duration);
        if (typeof info?.isPlaying === 'boolean') setIsPlaying(info.isPlaying);
      } catch (_) {}
    }, 700);
    return () => {
      clearInterval(nativeProgressTimer);
      mediaActionListener?.remove?.();
      try { listener?.then?.(l => l.remove()).catch?.(() => {}); } catch (_) {}
      document.removeEventListener('visibilitychange', handleVisibility);
      clearInterval(ytIntervalRef.current);
    };
  }, []);

  useEffect(() => {
    if ('mediaSession' in navigator && currentTrack) {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: currentTrack.name,
        artist: currentTrack.artist || 'Yumi Music',
        album: 'Yumi Player',
        artwork: [{ src: currentTrack.thumbnail || 'https://via.placeholder.com/512/6366f1/ffffff?text=Yumi', sizes: '512x512', type: 'image/png' }]
      });
      navigator.mediaSession.setActionHandler('play', () => handlersRef.current.resumePlayback?.());
      navigator.mediaSession.setActionHandler('pause', () => handlersRef.current.pausePlayback?.());
      navigator.mediaSession.setActionHandler('previoustrack', () => handlersRef.current.playPrev?.());
      navigator.mediaSession.setActionHandler('nexttrack', () => handlersRef.current.playNext?.());
    }
  }, [currentTrack, queue, playbackMode]);

  useEffect(() => {
    if ('mediaSession' in navigator) {
      try { navigator.mediaSession.playbackState = isPlaying ? 'playing' : 'paused'; } catch (_) {}
    }
    if (playbackMode === 'youtube') YumiMediaSession.stopMediaSession().catch(() => {});
  }, [isPlaying, currentTrack, duration, playbackMode]);

  useEffect(() => {
    const g = audioGraphRef.current;
    if (g) g.gain.gain.value = (boostEnabled && playbackMode === 'audio' && currentTrack?.isLocal) ? 2.0 : 1.0;
  }, [boostEnabled, playbackMode, currentTrack]);

  const handleSearch = async (e) => {
    e?.preventDefault();
    if (!searchQuery.trim()) { searchInputRef.current?.focus(); return; }
    setIsSearching(true);
    setSearchError('');
    try {
      const res = await fetch(
        `https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&videoCategoryId=10&maxResults=20&q=${encodeURIComponent(searchQuery)}&key=${SECRET_YT_API_KEY}`
      );
      const data = await res.json();
      if (!res.ok || data.error) throw new Error('search failed');
      const items = (data.items || []).map(item => ({
        id: item.id.videoId,
        videoId: item.id.videoId,
        name: decodeHtml(item.snippet.title),
        artist: decodeHtml(item.snippet.channelTitle),
        thumbnail: item.snippet.thumbnails?.high?.url || item.snippet.thumbnails?.default?.url,
        isLocal: false
      }));
      setSearchResults(items);
      if (!items.length) setSearchError(tr('لا توجد نتائج، جرّب كلمات أخرى', 'No results, try different keywords', 'Aucun résultat, essayez d’autres mots'));
    } catch (_) {
      setSearchError(tr('تعذّر البحث الآن، تحقق من الاتصال وحاول مجددًا', 'Search failed, check your connection and retry', 'Recherche impossible, vérifiez la connexion'));
    }
    setIsSearching(false);
  };

  const startYtFallback = (videoId) => {
    setPlaybackMode('youtube');
    audioRef.current?.pause();
    keepAliveAudioRef.current?.pause();
    clearInterval(ytIntervalRef.current);
    let mountAttempts = 0;
    const initPlayer = () => {
      const mount = document.getElementById('yt-visible-player');
      if (!mount) {
        if (mountAttempts++ < 30) setTimeout(initPlayer, 100);
        return;
      }
      if (ytPlayerRef.current && ytPlayerRef.current.loadVideoById) {
        ytPlayerRef.current.loadVideoById(videoId);
        ytPlayerRef.current.playVideo();
      } else if (window.YT && window.YT.Player) {
        ytPlayerRef.current = new window.YT.Player('yt-visible-player', {
          height: '100%', width: '100%', videoId,
          playerVars: { autoplay: 1, controls: 1, playsinline: 1, rel: 0 },
          events: {
            onReady: (e) => e.target.playVideo(),
            onStateChange: (e) => {
              const YTP = window.YT?.PlayerState;
              if (e.data === YTP?.ENDED) handlersRef.current.handleTrackEnded?.();
              else if (e.data === YTP?.PLAYING) {
                setIsPlaying(true);
                try { setDuration(ytPlayerRef.current.getDuration() || 0); } catch (_) {}
              } else if (e.data === YTP?.PAUSED) setIsPlaying(false);
            }
          }
        });
      }
      ytIntervalRef.current = setInterval(() => {
        if (ytPlayerRef.current?.getCurrentTime) {
          try {
            setProgress(ytPlayerRef.current.getCurrentTime() || 0);
            setDuration(ytPlayerRef.current.getDuration() || 0);
          } catch (_) {}
        }
      }, 500);
    };
    if (window.YT && window.YT.Player) initPlayer();
    else window.onYouTubeIframeAPIReady = initPlayer;
  };

  const playTrack = async (track, trackList = []) => {
    if (nativeBackgroundRef.current || nativeHandoffRef.current) await stopBackgroundService();
    if (trackList.length) setQueue(trackList);
    setCurrentTrack(track);
    setIsFullPlayerOpen(true);
    setIsPlaying(true);
    setProgress(0);
    setDuration(0);
    setHistory(prev => [track, ...prev.filter(t => t.id !== track.id)].slice(0, 40));
    clearInterval(ytIntervalRef.current);
    if (ytPlayerRef.current?.stopVideo) { try { ytPlayerRef.current.stopVideo(); } catch (_) {} }
    const g = ensureAudioGraph();
    if (g?.ctx.state === 'suspended') g.ctx.resume().catch(() => {});
    const a = audioRef.current;
    if (track.nativeUri) {
      setPlaybackMode('audio');
      keepAliveAudioRef.current?.pause();
      setIsLoadingAudio(true);
      await startBackgroundService(track);
      setIsLoadingAudio(false);
      if (!nativeBackgroundRef.current) setIsPlaying(false);
      return;
    }
    if (track.isLocal) {
      setPlaybackMode('audio');
      keepAliveAudioRef.current?.pause();
      a.removeAttribute('crossorigin');
      a.src = track.url;
      a.play().catch(() => setIsPlaying(false));
      return;
    }
    // YouTube videos stay in the official embedded player; no audio extraction.
    startYtFallback(track.videoId);
  };

  const handleAudioError = () => {
    const track = currentTrackRef.current;
    if (!track || track.isLocal) return;
    const a = audioRef.current;
    if (playbackMode === 'audio' && a?.src && !corsRetryRef.current) {
      corsRetryRef.current = true;
      const src = a.src;
      a.removeAttribute('crossorigin');
      a.src = src;
      a.load();
      a.play().catch(() => startYtFallback(track.videoId));
    } else if (playbackMode === 'audio') {
      startYtFallback(track.videoId);
    }
  };

  const pausePlayback = () => {
    setIsPlaying(false);
    if (playbackMode === 'audio' && nativeBackgroundRef.current) {
      YumiMediaSession.controlPlayback({ action: 'pause' }).catch(() => {});
    } else if (playbackMode === 'audio') audioRef.current?.pause();
    else ytPlayerRef.current?.pauseVideo?.();
  };
  const resumePlayback = () => {
    setIsPlaying(true);
    const g = ensureAudioGraph();
    if (g?.ctx.state === 'suspended') g.ctx.resume().catch(() => {});
    if (playbackMode === 'audio' && nativeBackgroundRef.current) {
      YumiMediaSession.controlPlayback({ action: 'play' }).catch(() => setIsPlaying(false));
    } else if (playbackMode === 'audio') audioRef.current?.play().catch(() => setIsPlaying(false));
    else {
      ytPlayerRef.current?.playVideo?.();
    }
  };
  const togglePlay = () => {
    if (!currentTrack) return;
    if (isPlaying) pausePlayback(); else resumePlayback();
  };

  const playNext = () => {
    const q = queue, cur = currentTrackRef.current;
    if (!q.length || !cur) return;
    const idx = q.findIndex(t => t.id === cur.id);
    let nextIndex;
    if (shuffleEnabledRef.current && q.length > 1) {
      const choices = q.map((_, i) => i).filter(i => i !== idx);
      nextIndex = choices[Math.floor(Math.random() * choices.length)];
    } else {
      nextIndex = (idx + 1 + q.length) % q.length;
    }
    playTrack(q[nextIndex], q);
  };
  const playPrev = () => {
    const q = queue, cur = currentTrackRef.current;
    if (!q.length || !cur) return;
    const idx = q.findIndex(t => t.id === cur.id);
    playTrack(q[(idx - 1 + q.length) % q.length], q);
  };
  const handleTrackEnded = () => {
    if (repeatOneRef.current) {
      if (playbackMode === 'audio' && nativeBackgroundRef.current) {
        YumiMediaSession.controlPlayback({ action: 'seek', position: 0 }).then(() => YumiMediaSession.controlPlayback({ action: 'play' })).catch(() => {});
      } else if (playbackMode === 'audio' && audioRef.current) {
        audioRef.current.currentTime = 0;
        audioRef.current.play().catch(() => {});
      } else if (ytPlayerRef.current?.seekTo) {
        ytPlayerRef.current.seekTo(0, true);
        ytPlayerRef.current.playVideo?.();
      }
      setProgress(0);
      setIsPlaying(true);
      return;
    }
    playNext();
  };
  handlersRef.current = { handleTrackEnded, playNext, playPrev, pausePlayback, resumePlayback };

  const closeMiniPlayer = (e) => {
    e?.stopPropagation?.();
    pausePlayback();
    stopBackgroundService();
    setCurrentTrack(null);
    setIsFullPlayerOpen(false);
  };

  const handleSeek = (val) => {
    const num = Number(val);
    setProgress(num);
    if (playbackMode === 'audio' && nativeBackgroundRef.current) {
      YumiMediaSession.controlPlayback({ action: 'seek', position: num }).catch(() => {});
    } else if (playbackMode === 'audio' && audioRef.current) audioRef.current.currentTime = num;
    else if (ytPlayerRef.current?.seekTo) ytPlayerRef.current.seekTo(num, true);
  };

  const pickNativeAudio = async () => {
    try {
      const result = await YumiMediaSession.pickAudioFiles();
      const tracks = (result?.tracks || []).map((item, i) => ({
        id: item.uri,
        name: item.name || `Audio ${i + 1}`,
        artist: tr('ملف محلي', 'Local file', 'Fichier local'),
        nativeUri: item.uri,
        isLocal: true
      }));
      if (tracks.length) setLocalTracks(prev => [...prev.filter(t => !t.nativeUri), ...tracks]);
    } catch (error) {
      console.warn('Native audio picker failed:', error);
      setSearchError(tr('تعذّر فتح ملفات الصوت على الجهاز', 'Could not open device audio files', 'Impossible d’ouvrir les fichiers audio'));
    }
  };

  const handleFolderSelect = (e) => {
    const files = Array.from(e.target.files).filter(f => f.type.startsWith('audio/'));
    localUrlsRef.current.forEach(u => { try { URL.revokeObjectURL(u); } catch (_) {} });
    const loaded = files.map((file, i) => ({
      id: `local-${Date.now()}-${i}`,
      name: file.name.replace(/\.[^/.]+$/, ''),
      artist: tr('ملف محلي', 'Local file', 'Fichier local'),
      url: URL.createObjectURL(file),
      isLocal: true
    }));
    localUrlsRef.current = loaded.map(t => t.url);
    setLocalTracks(loaded);
  };

  const toggleFavorite = (track) => {
    setFavorites(prev => prev.some(f => f.id === track.id) ? prev.filter(f => f.id !== track.id) : [...prev, track]);
  };

  const formatTime = (sec) => {
    if (!sec || isNaN(sec)) return '0:00';
    const s = Math.floor(sec);
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
    return h ? `${h}:${m < 10 ? '0' : ''}${m}:${r < 10 ? '0' : ''}${r}` : `${m}:${r < 10 ? '0' : ''}${r}`;
  };

  const handleTouchStart = (e) => {
    if (e.target.closest?.('input,button,a,select,textarea')) { touchStartY.current = null; return; }
    touchStartY.current = e.touches[0].clientY;
  };
  const handleTouchMove = (e) => {
    if (touchStartY.current === null) return;
    const diff = e.touches[0].clientY - touchStartY.current;
    if (diff > 0) setDragOffset(diff);
  };
  const handleTouchEnd = () => {
    if (dragOffset > 110) setIsFullPlayerOpen(false);
    setDragOffset(0);
    touchStartY.current = null;
  };

  /* أي لمسة داخل إطار البحث تفتح لوحة المفاتيح فورًا */
  const focusSearch = (e) => {
    if (e.target.closest?.('button')) return;
    searchInputRef.current?.focus();
  };

  const queueIndex = currentTrack ? queue.findIndex(t => t.id === currentTrack.id) : -1;
  const progressPct = duration > 0 ? Math.min(100, (progress / duration) * 100) : 0;
  const vizProps = {
    palette: activeTheme.viz, glowHex: activeTheme.glowHex, effect: discStyle,
    isPlaying, progress, duration, artwork: currentTrack?.thumbnail,
    graphRef: audioGraphRef, playbackMode, tuning: vizTuning
  };
  const tuningSlider = (keyName, label, min, max) => (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="font-bold text-slate-300">{label}</span>
        <span className="rounded-md bg-white/10 px-2 py-0.5 font-mono text-[11px]" style={{ color: activeTheme.viz[3] }}>×{vizTuning[keyName].toFixed(2)}</span>
      </div>
      <input
        dir="ltr" type="range" min={min} max={max} step="0.05" value={vizTuning[keyName]}
        onChange={(e) => setVizTuning(v => ({ ...v, [keyName]: Number(e.target.value) }))}
        className="yumi-range w-full"
        style={{ '--range-color': activeTheme.viz[3], '--range-progress': `${((vizTuning[keyName] - min) / (max - min)) * 100}%` }}
        aria-label={label}
      />
    </div>
  );

  return (
    <div className={`min-h-screen bg-gradient-to-b ${activeTheme.bg} text-white flex flex-col justify-between p-4 pb-28 transition-colors duration-500`}>
      <audio
        ref={audioRef}
        onPlay={() => setIsPlaying(true)}
        onPause={() => {
          // The WebView element is intentionally paused after audio is handed to
          // Android's native player. Do not let that pause event overwrite the
          // native player's real playing state in the UI.
          if (!nativeBackgroundRef.current && !nativeHandoffRef.current) setIsPlaying(false);
        }}
        onTimeUpdate={(e) => {
          const cur = e.target.currentTime;
          setProgress(cur);
          const now = Date.now();
          if ('mediaSession' in navigator && navigator.mediaSession.setPositionState && duration > 0 && now - lastPosRef.current > 1000) {
            lastPosRef.current = now;
            try { navigator.mediaSession.setPositionState({ duration, playbackRate: 1, position: Math.min(cur, duration) }); } catch (_) {}
          }
        }}
        onLoadedMetadata={(e) => setDuration(e.target.duration)}
        onEnded={handleTrackEnded}
        onError={handleAudioError}
      />
      <audio ref={keepAliveAudioRef} src={SILENT_WAV} loop />


      <div>
        <header className="flex items-center justify-between gap-3 mb-5">
          <button onClick={() => setIsMenuOpen(true)} className="w-11 h-11 rounded-2xl bg-white/10 border border-white/10 flex items-center justify-center hover:bg-white/15" aria-label={tr('فتح القائمة', 'Open menu', 'Ouvrir le menu')}>
            <Menu className="w-5 h-5" />
          </button>
          <span className={`text-2xl font-extrabold bg-gradient-to-r ${activeTheme.disc} bg-clip-text text-transparent whitespace-nowrap`}>Yumi Music</span>
          <div className="w-11 h-11" />
        </header>

        <nav className="grid grid-cols-4 gap-1 bg-slate-900 p-1 rounded-xl mb-6 text-xs sm:text-sm">
          {[
            { id: 'search', icon: Search, label: tr('بحث', 'Search', 'Rechercher') },
            { id: 'local', icon: Music, label: tr('موسيقاي', 'My music', 'Ma musique') },
            { id: 'history', icon: History, label: tr('السجل', 'History', 'Historique') },
            { id: 'favorites', icon: Heart, label: `${tr('المفضلة', 'Favorites', 'Favoris')} (${favorites.length})` }
          ].map(tab => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)} className={`py-2.5 rounded-lg flex items-center justify-center gap-1.5 transition ${activeTab === tab.id ? `${activeTheme.accent} font-bold` : 'text-slate-400 hover:text-white'}`}>
              <tab.icon className="w-4 h-4" /> {tab.label}
            </button>
          ))}
        </nav>

        {activeTab === 'search' && (
          <div className="space-y-4">
            {/* إطار البحث: كامل المنطقة قابل للمس ويركّز الحقل */}
            <form onSubmit={handleSearch} className="relative z-20">
              <div
                className="yumi-search flex items-center gap-2 rounded-2xl border border-slate-700 bg-slate-900/95 px-3 shadow-lg shadow-black/20 transition focus-within:border-indigo-400 focus-within:ring-2 focus-within:ring-indigo-500/25"
                onPointerDown={focusSearch}
                onClick={focusSearch}
              >
                <Search className="w-5 h-5 shrink-0 text-slate-400 pointer-events-none" />
                <input
                  ref={searchInputRef}
                  type="search"
                  inputMode="search"
                  enterKeyHint="search"
                  autoComplete="off"
                  autoCorrect="off"
                  spellCheck="false"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={tr('ابحث عن أغنية أو فنان...', 'Search for a song or artist...', 'Rechercher une chanson ou un artiste...')}
                  className="min-w-0 flex-1 bg-transparent py-3.5 text-base text-white placeholder:text-slate-500 outline-none border-0"
                  aria-label={tr('حقل البحث', 'Search field', 'Champ de recherche')}
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => { setSearchQuery(''); searchInputRef.current?.focus(); }}
                    className="shrink-0 rounded-full bg-white/10 p-1.5 text-slate-300 hover:bg-white/20"
                    aria-label={tr('مسح البحث', 'Clear search', 'Effacer')}
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
                <button
                  type="submit"
                  className={`shrink-0 rounded-xl ${activeTheme.accent} p-2.5 shadow-md ${activeTheme.glow} transition active:scale-95`}
                  aria-label={tr('بحث', 'Search', 'Rechercher')}
                >
                  <Search className="w-4 h-4" />
                </button>
              </div>
            </form>
            {isSearching && (
              <div className="flex items-center justify-center gap-3 text-slate-400 py-10 text-sm">
                <span className="w-5 h-5 rounded-full border-2 border-indigo-400 border-t-transparent animate-spin" />
                {tr('جاري البحث...', 'Searching...', 'Recherche...')}
              </div>
            )}
            {!isSearching && searchError && (
              <div className="text-center text-rose-300/90 bg-rose-500/10 border border-rose-500/20 rounded-2xl py-4 px-3 text-sm">{searchError}</div>
            )}
            {!isSearching && !searchResults.length && !searchError && (
              <div className="rounded-3xl border border-white/10 bg-white/5 p-4">
                <RadialVisualizer {...vizProps} className="h-56 w-full pointer-events-none" />
                <div className="text-center text-sm font-bold mt-2">{tr('ابحث وشاهد الموسيقى تنبض', 'Search and watch the music come alive', 'Cherchez et regardez la musique vibrer')}</div>
                <div className="text-center text-xs text-slate-500 mt-1">{tr('اكتب اسم أغنية أو فنان في الأعلى للبدء', 'Type a song or artist above to start', 'Tapez un titre ou un artiste ci-dessus')}</div>
              </div>
            )}
            <div className="space-y-2.5">
              {searchResults.map((item) => (
                <div key={item.id} className="flex items-center justify-between gap-2 bg-slate-900/90 p-2.5 rounded-2xl hover:bg-slate-800/80 transition">
                  <button onClick={() => playTrack(item, searchResults)} className="flex items-center gap-3 flex-1 min-w-0 text-start overflow-hidden">
                    <img src={item.thumbnail} alt="" className="w-12 h-12 rounded-xl object-cover shrink-0 bg-slate-800" />
                    <div className="min-w-0 flex-1">
                      <Marquee text={item.name} className="text-sm font-bold" />
                      <div className="text-xs text-slate-400 truncate mt-0.5">{item.artist}</div>
                    </div>
                  </button>
                  <button onClick={() => toggleFavorite(item)} className="p-2 shrink-0" aria-label={tr('إضافة إلى المفضلة', 'Add to favorites', 'Ajouter aux favoris')}>
                    <Heart className={`w-5 h-5 ${favorites.some(f => f.id === item.id) ? 'fill-amber-400 text-amber-400' : 'text-slate-500'}`} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'local' && (
          <div className="space-y-4">
            <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 text-center space-y-3">
              <h3 className="font-bold text-base">{tr('مكتبة الموسيقى على جهازك', 'Your on-device music library', 'Votre bibliothèque locale')}</h3>
              <p className="text-xs text-slate-400">{tr('اختر مجلد الصوتيات لتشغيلها بدون إنترنت', 'Pick an audio folder to play offline', 'Choisissez un dossier audio pour écouter hors ligne')}</p>
              <input type="file" ref={fileInputRef} onChange={handleFolderSelect} webkitdirectory="true" directory="true" multiple accept="audio/*" className="hidden" />
              <button onClick={() => fileInputRef.current?.click()} className={`inline-flex items-center gap-2 ${activeTheme.accent} px-5 py-2.5 rounded-xl text-sm font-medium transition`}>
                <FolderOpen className="w-4 h-4" /> {tr('اختيار مجلد الموسيقى', 'Choose music folder', 'Choisir le dossier de musique')}
              </button>
              <button onClick={pickNativeAudio} className="inline-flex items-center gap-2 border border-white/15 bg-white/10 px-5 py-2.5 rounded-xl text-sm font-medium transition">
                <Music className="w-4 h-4" /> {tr('اختيار ملفات للتشغيل بالخلفية', 'Choose files for background playback', 'Choisir des fichiers pour la lecture en arrière-plan')}
              </button>
            </div>
            <div className="space-y-2">
              {localTracks.map((track) => (
                <div key={track.id} className="flex items-center gap-3 bg-slate-900 p-3 rounded-xl">
                  <div className={`w-9 h-9 rounded-lg bg-gradient-to-br ${activeTheme.disc} flex items-center justify-center shrink-0`}>
                    <Music className="w-4 h-4 text-white" />
                  </div>
                  <button onClick={() => playTrack(track, localTracks)} className="flex-1 min-w-0 text-start">
                    <Marquee text={track.name} className="text-sm font-medium" />
                  </button>
                  <button onClick={() => toggleFavorite(track)} className="p-1.5 shrink-0" aria-label={tr('إضافة إلى المفضلة', 'Add to favorites', 'Ajouter aux favoris')}>
                    <Heart className={`w-4 h-4 ${favorites.some(f => f.id === track.id) ? 'fill-amber-400 text-amber-400' : 'text-slate-500'}`} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'history' && (
          <div className="space-y-2">
            {history.length === 0 ? (
              <div className="text-center text-slate-500 py-14 text-sm">{tr('لا يوجد سجل استماع بعد', 'No listening history yet', 'Aucun historique pour le moment')}</div>
            ) : history.map((track) => (
              <div key={track.id} onClick={() => playTrack(track, history)} className="flex items-center gap-3 bg-slate-900 p-2.5 rounded-xl cursor-pointer hover:bg-slate-800 transition">
                {track.thumbnail
                  ? <img src={track.thumbnail} alt="" className="w-11 h-11 rounded-lg object-cover shrink-0" />
                  : <div className={`w-11 h-11 rounded-lg bg-gradient-to-br ${activeTheme.disc} flex items-center justify-center shrink-0`}><Music className="w-5 h-5 text-white" /></div>}
                <div className="min-w-0 flex-1">
                  <Marquee text={track.name} className="text-sm font-semibold" />
                  <div className="text-xs text-slate-500 truncate mt-0.5">{track.artist}</div>
                </div>
                <Play className="w-4 h-4 text-slate-500 shrink-0" />
              </div>
            ))}
          </div>
        )}

        {activeTab === 'favorites' && (
          <div className="space-y-2.5">
            {favorites.length === 0 ? (
              <div className="text-center text-slate-500 py-14 text-sm">{tr('لا توجد مقاطع مفضلة بعد', 'No favorite tracks yet', 'Aucun favori pour le moment')}</div>
            ) : favorites.map((track) => (
              <div key={track.id} onClick={() => playTrack(track, favorites)} className="flex items-center gap-3 bg-slate-900 p-2.5 rounded-xl cursor-pointer hover:bg-slate-800 transition">
                {track.thumbnail
                  ? <img src={track.thumbnail} alt="" className="w-11 h-11 rounded-lg object-cover shrink-0 bg-slate-800" />
                  : <div className={`w-11 h-11 rounded-lg bg-gradient-to-br ${activeTheme.disc} flex items-center justify-center shrink-0`}><Music className="w-5 h-5 text-white" /></div>}
                <div className="min-w-0 flex-1">
                  <Marquee text={track.name} className="text-sm font-semibold" />
                  <div className="text-xs text-slate-500 truncate mt-0.5">{track.artist}</div>
                </div>
                <button
                  onClick={(e) => { e.stopPropagation(); toggleFavorite(track); }}
                  className="p-1.5 shrink-0"
                  aria-label={tr('إزالة من المفضلة', 'Remove from favorites', 'Retirer des favoris')}
                >
                  <Heart className={`w-4 h-4 ${activeTheme.fav}`} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* الشريط السفلي المصغر */}
      {currentTrack && !isFullPlayerOpen && (
        <div onClick={() => setIsFullPlayerOpen(true)} className="fixed bottom-4 left-3 right-3 bg-slate-900/95 backdrop-blur-lg border border-slate-800 rounded-2xl p-3 shadow-2xl z-30 cursor-pointer">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 overflow-hidden flex-1 min-w-0">
              <div className="w-12 h-12 rounded-full p-[2px] shrink-0" style={{ background: `conic-gradient(${activeTheme.viz[3]} ${progressPct}%, rgba(255,255,255,0.12) 0)` }}>
                <div className="w-full h-full rounded-full overflow-hidden bg-slate-800 flex items-center justify-center">
                  {currentTrack.thumbnail ? <img src={currentTrack.thumbnail} alt="" className="w-full h-full object-cover" /> : <Music className="w-5 h-5 text-white" />}
                </div>
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <Marquee text={currentTrack.name} className="text-sm font-bold flex-1" />
                  <div className={`yumi-eq shrink-0 ${isPlaying ? '' : 'paused'}`} style={{ '--eq-color': activeTheme.viz[3] }} aria-hidden="true">
                    <span /><span /><span />
                  </div>
                </div>
                <div className="text-xs text-slate-400 truncate mt-0.5">{currentTrack.artist}</div>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0" onClick={(e) => e.stopPropagation()}>
              <button onClick={togglePlay} className={`w-10 h-10 rounded-full ${activeTheme.accent} flex items-center justify-center shadow-lg ${activeTheme.glow}`} aria-label={isPlaying ? tr('إيقاف مؤقت', 'Pause', 'Pause') : tr('تشغيل', 'Play', 'Lecture')}>
                {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
              </button>
              <button onClick={playNext} className="p-2 text-slate-300" aria-label={tr('الأغنية التالية', 'Next track', 'Piste suivante')}>
                <SkipForward className="w-5 h-5" />
              </button>
              <button onClick={closeMiniPlayer} className="p-2 text-slate-400 hover:text-rose-400" aria-label={tr('إغلاق المشغل', 'Close player', 'Fermer le lecteur')}>
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* المشغل الاحترافي بملء الشاشة */}
      {currentTrack && isFullPlayerOpen && (
        <div
          onTouchStart={handleTouchStart} onTouchMove={handleTouchMove} onTouchEnd={handleTouchEnd}
          style={{ transform: `translateY(${dragOffset}px)`, transition: dragOffset === 0 ? 'transform 0.25s ease-out' : 'none', '--range-color': activeTheme.viz[3] }}
          className={`yumi-player fixed inset-0 z-40 flex flex-col overflow-hidden bg-gradient-to-b ${activeTheme.bg} text-white transition-colors duration-500`}
        >
          <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
            {currentTrack.thumbnail && <img src={currentTrack.thumbnail} alt="" className="h-full w-full object-cover opacity-25 blur-2xl scale-125" />}
            <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-transparent to-black/70" />
          </div>

          <div className="relative z-10 flex items-center justify-between px-5 pt-[max(env(safe-area-inset-top),18px)]">
            <button onClick={() => setIsFullPlayerOpen(false)} className="rounded-full bg-black/25 p-2.5 backdrop-blur-md hover:bg-black/40" aria-label={tr('تصغير المشغل', 'Minimize player', 'Réduire le lecteur')}>
              <ChevronDown className="h-6 w-6" />
            </button>
            <div className="text-center">
              <div className="text-sm font-semibold tracking-wide">{tr('يعمل الآن', 'Playing', 'Lecture en cours')}</div>
              <div className="mx-auto mt-1 h-1 w-10 rounded-full" style={{ backgroundColor: activeTheme.viz[3] }} />
              {queue.length > 1 && queueIndex >= 0 && <div className="mt-1 text-[10px] font-medium text-white/60">{queueIndex + 1} / {queue.length}</div>}
            </div>
            <button onClick={() => setIsSettingsOpen(true)} className="rounded-full bg-black/25 p-2.5 backdrop-blur-md hover:bg-black/40" aria-label={tr('إعدادات المشغل', 'Player settings', 'Paramètres du lecteur')}>
              <Settings className="h-5 h-5" />
            </button>
          </div>

          <div className="relative z-10 min-h-0 flex-1 px-1">
            {playbackMode === 'youtube'
              ? <div className="mx-auto w-full max-w-xl aspect-video min-h-[200px] overflow-hidden rounded-2xl bg-black shadow-2xl"><div id="yt-visible-player" className="h-full w-full" /></div>
              : <RadialVisualizer {...vizProps} className="h-full w-full" />}
          </div>

          <div className="relative z-10 px-5 pb-[calc(env(safe-area-inset-bottom)+42px)]">
            <div className="mb-4 flex items-end justify-between gap-3">
              <div className="min-w-0 flex-1">
                <h2 className="text-[23px] font-extrabold leading-tight drop-shadow-lg">
                  <Marquee text={currentTrack.name} />
                </h2>
                <p className="mt-1.5 truncate text-sm font-medium text-white/75">
                  {isLoadingAudio ? tr('جارٍ تحضير الصوت...', 'Preparing audio...', 'Préparation audio...') : (currentTrack.artist || 'Yumi Music')}
                </p>
              </div>
              <button onClick={() => toggleFavorite(currentTrack)} className="mb-1 shrink-0 rounded-full bg-white/10 p-3 backdrop-blur-md hover:bg-white/20 transition" aria-label={tr('إضافة إلى المفضلة', 'Add to favorites', 'Ajouter aux favoris')}>
                <Heart className={`h-5 w-5 ${favorites.some(f => f.id === currentTrack.id) ? activeTheme.fav : 'text-white'}`} />
              </button>
            </div>

            <div dir="ltr" className="space-y-2">
              <input
                type="range" min="0" max={duration || 0} step="0.1"
                value={Math.min(progress, duration || 0)}
                onChange={(e) => handleSeek(e.target.value)}
                className="yumi-range w-full"
                style={{ '--range-color': activeTheme.viz[3], '--range-progress': `${progressPct}%` }}
                aria-label={tr('تقدم الأغنية', 'Track progress', 'Progression du morceau')}
              />
              <div className="flex justify-between text-[11px] font-medium text-white/65">
                <span>{formatTime(progress)}</span><span>{formatTime(duration)}</span>
              </div>
            </div>

            <div dir="ltr" className="mt-6 grid grid-cols-[1fr_auto_1fr] items-center gap-2">
              <button onClick={() => setShuffleEnabled(v => !v)} className={`relative justify-self-start rounded-full p-3 transition ${shuffleEnabled ? activeTheme.soft : 'text-white/60 hover:text-white'}`} aria-label={tr('خلط الأغاني', 'Shuffle songs', 'Lecture aléatoire')} aria-pressed={shuffleEnabled}>
                <Shuffle className="h-5 w-5" />
                {shuffleEnabled && <span className="absolute bottom-1 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-current" />}
              </button>
              <div className="flex items-center justify-center gap-5">
                <button onClick={playPrev} className="p-2 text-white/90 hover:text-white transition active:scale-90" aria-label={tr('السابق', 'Previous', 'Précédent')}><SkipBack className="h-7 w-7" /></button>
                <button onClick={togglePlay} className={`relative flex h-[68px] w-[68px] shrink-0 items-center justify-center rounded-full ${activeTheme.accent} shadow-xl ${activeTheme.glow} transition active:scale-95`} aria-label={isPlaying ? tr('إيقاف مؤقت', 'Pause', 'Pause') : tr('تشغيل', 'Play', 'Lecture')}>
                  {isPlaying && !isLoadingAudio && <span className="yumi-halo absolute -inset-1.5 rounded-full border-2 pointer-events-none" style={{ borderColor: activeTheme.viz[3] }} aria-hidden="true" />}
                  {isLoadingAudio
                    ? <span className="h-7 w-7 rounded-full border-[3px] border-current border-t-transparent animate-spin" />
                    : isPlaying ? <Pause className="h-8 w-8 fill-current" /> : <Play className="ml-1 h-8 w-8 fill-current" />}
                </button>
                <button onClick={playNext} className="p-2 text-white/90 hover:text-white transition active:scale-90" aria-label={tr('التالي', 'Next', 'Suivant')}><SkipForward className="h-7 w-7" /></button>
              </div>
              <button onClick={() => setRepeatOne(v => !v)} className={`relative justify-self-end rounded-full p-3 transition ${repeatOne ? activeTheme.soft : 'text-white/60 hover:text-white'}`} aria-label={tr('إعادة الأغنية', 'Repeat song', 'Répéter le morceau')} aria-pressed={repeatOne}>
                <Repeat1 className="h-5 w-5" />
                {repeatOne && <span className="absolute bottom-1 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-current" />}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* القائمة الجانبية */}
      {isMenuOpen && (
        <div className="yumi-fade fixed inset-0 z-[60] bg-black/65 backdrop-blur-sm" onClick={() => setIsMenuOpen(false)}>
          <aside dir={lang === 'ar' ? 'rtl' : 'ltr'} onClick={e => e.stopPropagation()} className={`yumi-scroll absolute top-0 bottom-0 ${lang === 'ar' ? 'right-0 border-l yumi-drawer-rtl' : 'left-0 border-r yumi-drawer-ltr'} w-[min(86vw,340px)] overflow-y-auto bg-slate-950/95 border-white/10 shadow-2xl p-5 space-y-6`}>
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div>
                <div className={`text-xl font-black bg-gradient-to-r ${activeTheme.disc} bg-clip-text text-transparent`}>Yumi Music</div>
                <div className="text-xs text-slate-500 mt-1">{tr('مشغل الموسيقى', 'Music player', 'Lecteur de musique')}</div>
              </div>
              <button onClick={() => setIsMenuOpen(false)} className="p-2 rounded-xl bg-white/10" aria-label={tr('إغلاق', 'Close', 'Fermer')}><X className="w-5 h-5" /></button>
            </div>
            <section className="space-y-3">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-2"><Moon className="w-4 h-4" />{tr('مظهر التطبيق', 'App appearance', 'Apparence')}</div>
              <div className="grid grid-cols-2 gap-2">
                {PLAYER_THEMES.map(t => (
                  <button key={t.id} onClick={() => setPlayerThemeId(t.id)} style={playerThemeId === t.id ? { borderColor: t.viz[3] } : undefined} className={`flex items-center gap-2 p-2.5 rounded-xl border text-xs transition ${playerThemeId === t.id ? 'bg-white/10' : 'border-white/10 bg-white/5 hover:bg-white/10'}`}>
                    <span className={`w-5 h-5 rounded-full shrink-0 ${t.preview}`} />{themeName(t.id)}
                  </button>
                ))}
              </div>
            </section>
            <section className="space-y-2">
              <label className="text-xs font-bold text-slate-500 flex items-center gap-2"><Globe className="w-4 h-4" />{tr('لغة التطبيق', 'App language', 'Langue')}</label>
              <select value={language} onChange={e => setLanguage(e.target.value)} className="w-full rounded-xl bg-slate-900 border border-white/10 p-3 text-sm text-white">
                <option value="auto">{tr('تلقائي حسب الهاتف', 'Automatic', 'Automatique')}</option>
                <option value="ar">العربية</option><option value="en">English</option><option value="fr">Français</option>
              </select>
            </section>
            <button onClick={() => { setIsMenuOpen(false); setIsAboutOpen(true); }} className="w-full flex items-center gap-3 p-3 rounded-xl bg-white/5 border border-white/10 text-sm hover:bg-white/10"><Info className="w-5 h-5 text-indigo-300" />{tr('حول التطبيق والمصدر', 'About app & source', 'À propos et source')}</button>
            <a href={WEBSITE_URL} target="_blank" rel="noopener noreferrer" className="w-full flex items-center gap-3 p-3 rounded-xl bg-white/5 border border-white/10 text-sm hover:bg-white/10"><Globe className="w-5 h-5 text-emerald-300" />{tr('زيارة موقعي', 'Visit my website', 'Visiter mon site')}</a>
            <div className="pt-4 border-t border-white/10 text-[11px] text-slate-600">Yumi Music · Version 1.0</div>
          </aside>
        </div>
      )}

      {/* حول التطبيق */}
      {isAboutOpen && (
        <div className="yumi-fade fixed inset-0 z-[70] bg-black/75 backdrop-blur-sm flex items-center justify-center p-5" onClick={() => setIsAboutOpen(false)}>
          <div onClick={e => e.stopPropagation()} className="w-full max-w-sm rounded-3xl bg-slate-900 border border-white/10 p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="font-extrabold text-lg">{tr('حول Yumi Music', 'About Yumi Music', 'À propos de Yumi Music')}</h2>
              <button onClick={() => setIsAboutOpen(false)} className="p-2 rounded-xl bg-white/10" aria-label={tr('إغلاق', 'Close', 'Fermer')}><X className="w-5 h-5" /></button>
            </div>
            <div className="text-center py-3">
              <div className={`w-16 h-16 rounded-2xl mx-auto bg-gradient-to-br ${activeTheme.disc} flex items-center justify-center`}><Music className="w-8 h-8" /></div>
              <div className="font-black text-xl mt-3">Yumi Music</div>
              <div className="text-xs text-slate-500">{tr('مشغل موسيقى', 'Music player', 'Lecteur musical')} · v1.0</div>
            </div>
            <div className="rounded-xl bg-black/20 p-3 text-sm">
              <div className="text-slate-400 text-xs mb-1">{tr('المصدر والتقنيات', 'Source & technology', 'Source et technologie')}</div>
              <p>React · Vite · Capacitor · Lucide · Web Audio</p>
              <p className="text-xs text-slate-500 mt-2">{tr('واجهة مفتوحة للتخصيص؛ خدمات البحث والتشغيل تعتمد على المصادر المتصلة داخل التطبيق.', 'Customizable interface; search and playback use connected services in the app.', 'Interface personnalisable ; recherche et lecture via les services intégrés.')}</p>
            </div>
          </div>
        </div>
      )}

      {/* إعدادات المشغل: معاينة حية + مؤثرات + تحكم Pro */}
      {isSettingsOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center" onClick={() => setIsSettingsOpen(false)}>
          <div className="yumi-fade absolute inset-0 bg-black/60" />
          <div dir={lang === 'ar' ? 'rtl' : 'ltr'} onClick={e => e.stopPropagation()} className="yumi-sheet relative flex w-full max-w-lg max-h-[84vh] flex-col rounded-t-3xl border-t border-white/10 bg-slate-950/95 backdrop-blur-xl shadow-2xl">
            <div className="p-5 pb-3 border-b border-white/10">
              <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/20" />
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-extrabold flex items-center gap-2"><Settings className="w-5 h-5 text-indigo-400" /> {tr('إعدادات المشغل', 'Player settings', 'Paramètres du lecteur')}</h2>
                <button onClick={() => setIsSettingsOpen(false)} className="p-2 bg-white/10 rounded-full hover:bg-white/20" aria-label={tr('إغلاق', 'Close', 'Fermer')}><X className="w-5 h-5" /></button>
              </div>
              <RadialVisualizer {...vizProps} className="mt-2 h-48 w-full pointer-events-none" />
              <p className="text-center text-[11px] text-slate-500">{tr('معاينة حية — تتغير فورًا مع الثيم والمؤثر', 'Live preview — updates instantly with theme & effect', 'Aperçu en direct — change instantanément')}</p>
            </div>
            <div className="yumi-scroll min-h-0 flex-1 overflow-y-auto p-5 space-y-6">
              <div className="space-y-2">
                <h3 className="text-sm font-bold text-slate-200">{tr('لغة التطبيق', 'App language', 'Langue de l’application')}</h3>
                <select value={language} onChange={(e) => setLanguage(e.target.value)} className="w-full rounded-xl bg-slate-900 border border-slate-700 p-3 text-sm text-white">
                  <option value="auto">{tr('تلقائي حسب لغة الهاتف', 'Automatic (phone language)', 'Automatique (langue du téléphone)')}</option>
                  <option value="ar">العربية</option><option value="en">English</option><option value="fr">Français</option>
                </select>
              </div>

              <div className="space-y-3">
                <h3 className="text-sm font-bold flex items-center gap-2 text-slate-200"><Palette className="w-4 h-4 text-indigo-400" /> {tr('ثيمات المشغل والأزرار', 'Player & buttons themes', 'Thèmes du lecteur et des boutons')}</h3>
                <div className="grid grid-cols-2 gap-2.5">
                  {PLAYER_THEMES.map((t) => (
                    <button key={t.id} onClick={() => setPlayerThemeId(t.id)} style={playerThemeId === t.id ? { borderColor: t.viz[3], boxShadow: `0 0 18px ${t.viz[3]}33` } : undefined} className={`flex items-center gap-3 p-3 rounded-2xl border text-start transition ${playerThemeId === t.id ? 'bg-white/10' : 'border-slate-800 bg-slate-900 hover:bg-slate-800'}`}>
                      <span className={`w-6 h-6 rounded-full shrink-0 ${t.preview}`} />
                      <span className="text-xs font-bold">{themeName(t.id)}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold flex items-center gap-2 text-slate-200"><Disc className="w-4 h-4 text-indigo-400" /> {tr('مؤثرات المشغل المتحركة', 'Animated player effects', 'Effets animés du lecteur')}</h3>
                  <button
                    onClick={() => setDiscStyle(DISC_STYLES[Math.floor(Math.random() * DISC_STYLES.length)].id)}
                    className="flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-[11px] font-bold hover:bg-white/20 transition"
                    aria-label={tr('مؤثر عشوائي', 'Random effect', 'Effet aléatoire')}
                  >
                    <Shuffle className="w-3.5 h-3.5" /> {tr('عشوائي', 'Random', 'Aléatoire')}
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  {DISC_STYLES.map((style) => (
                    <button key={style.id} onClick={() => setDiscStyle(style.id)} style={discStyle === style.id ? { borderColor: activeTheme.viz[3], boxShadow: `0 0 18px ${activeTheme.viz[3]}33` } : undefined} className={`p-3 rounded-2xl border text-start transition ${discStyle === style.id ? 'bg-white/10' : 'border-slate-800 bg-slate-900 hover:bg-slate-800'}`}>
                      <div className="text-sm font-bold">{style.icon} {discLabel(style.id)}</div>
                      <div className="text-xs text-slate-400 mt-0.5">{discDescription(style.id)}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* تحكم Pro حي في المؤثر */}
              <div className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900 p-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-200">{tr('ضبط المؤثر (Pro)', 'Effect tuning (Pro)', 'Réglage de l’effet (Pro)')}</h3>
                  <button
                    onClick={() => setVizTuning({ intensity: 1, speed: 1, glow: 1 })}
                    className="flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-[11px] font-bold hover:bg-white/20 transition"
                    aria-label={tr('إعادة الضبط', 'Reset', 'Réinitialiser')}
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> {tr('إعادة الضبط', 'Reset', 'Réinitialiser')}
                  </button>
                </div>
                {tuningSlider('intensity', tr('شدة التفاعل مع الصوت', 'Audio reactivity', 'Réactivité audio'), 0.4, 2)}
                {tuningSlider('speed', tr('سرعة الحركة', 'Motion speed', 'Vitesse du mouvement'), 0.2, 2.5)}
                {tuningSlider('glow', tr('قوة التوهج', 'Glow strength', 'Intensité de lueur'), 0, 2)}
              </div>

              <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl flex items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-bold flex items-center gap-2"><Volume2 className="w-4 h-4 text-indigo-400" /> {tr('مضخم الصوت (200%)', 'Volume boost (200%)', 'Amplification (200%)')}</div>
                  <p className="text-xs text-slate-400 mt-1">{tr('يعمل مع الملفات الصوتية المحلية', 'Works with local audio files', 'Fonctionne avec les fichiers locaux')}</p>
                </div>
                <button dir="ltr" role="switch" aria-checked={boostEnabled} onClick={() => setBoostEnabled(v => !v)} className="relative h-7 w-12 shrink-0 rounded-full bg-white/15 transition" style={boostEnabled ? { backgroundColor: activeTheme.viz[3] } : undefined} aria-label={tr('مضخم الصوت', 'Volume boost', 'Amplification')}>
                  <span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${boostEnabled ? 'left-6' : 'left-1'}`} />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
