"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@sagopy/shared";

/**
 * Minimalist Sagopy brand mark used by the WebGL2 Liquid Glass reveal and fallbacks.
 */
export const SAGOPY_LOGO_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" fill="none">
  <path d="M76 28H50C36 28 28 36 28 46C28 56 36 64 50 64H78C92 64 100 72 100 82C100 92 92 100 78 100H52" stroke="currentColor" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/>
  <circle cx="100" cy="28" r="8" fill="currentColor"/>
  <circle cx="28" cy="100" r="8" fill="currentColor"/>
</svg>`;

export type GlassRevealLook = "dark" | "light";

export interface GlassIconRevealProps {
  /** Inline SVG markup to turn into a signed distance field. Defaults to SAGOPY_LOGO_SVG. */
  svg?: string;
  /** Glass lighting preset. Defaults to "dark" to match Sagopy's obsidian canvas. */
  look?: GlassRevealLook;
  /** Target glass tile size in CSS pixels. */
  size?: number;
  /** Replay continuously when true; defaults to false for splash intros. */
  loop?: boolean;
  /** Playback speed multiplier. */
  speed?: number;
  /** Override canvas backdrop hex color. */
  background?: string;
  /** Override icon plate hex color (when iconPlate is true). */
  plateColor?: string;
  /** Override monochrome logo hex color. */
  logoColor?: string;
  /** Show an opaque tinted plate inside the glass tile. */
  iconPlate?: boolean;
  /** Called once when the reveal timeline reaches rest (when loop is false). */
  onComplete?: () => void;
  /** Additional class names applied to the outer container. */
  className?: string;
}

interface RevealParams {
  logoScale: number;
  finalScale: number;
  iconPlate: boolean;
  opticalDepth: number;
  dispersion: number;
  glow: number;
  doubleBevel: number;
  bevelWidth: number;
  corner: number;
  cornerPull: number;
  cornerWidth: number;
  cornerFocus: number;
  edgeSmear: number;
  stretch: number;
  tilt: number;
  bulge: number;
  specular: number;
  halo: number;
  shadow: number;
  ripple: number;
  bounce: number;
  response: number;
  startSize: number;
  startZoom: number;
  present: number;
  drift: number;
  swell: number;
  focus: number;
  hold: number;
  background: string;
  plateColor: string;
  logoColor: string;
}

interface LogoData {
  canvas: HTMLCanvasElement;
  sdf: Float32Array;
}

interface FrameUniforms {
  uPlateScale: number;
  uShapeN: number;
  uCornerN: number;
  uOptics: number;
  uPlateAlpha: number;
  uLogoHalf: number;
  uLogoOff: [number, number];
  uBold: number;
  uBlur: number;
  uFrost: number;
  uDome: number;
  uDrop: number;
  uPinch: number;
  uTilt: number;
  uBare: number;
  uReach: number;
  uCornerPull: number;
  uStreak: number;
  uWiden: number;
  uSlab: number;
  uEtaSpread: number;
  uFocus: number;
  uFocusK: number;
  uFocusSplit: number;
  uRimLine: number;
  uCornerOn: number;
  uDissolve: number;
  uGlow: number;
  uFaceDisp: number;
  uVivid: number;
  uRim: number;
  uHalo: number;
  uShadow: number;
  uGhost: number;
  uRipR: number;
  uRipA: number;
  uDepth: number;
  uDisp: number;
  uDouble: number;
  uBevelW: number;
  uSpec: number;
  uIconPlate: number;
  uUseColor: number;
  uLightScene: number;
  uBg: [number, number, number];
  uPlateCol: [number, number, number];
  uLogoCol: [number, number, number];
}

// 512px keeps SDF generation snappy on splash mount while staying razor-sharp at 2x DPR.
const TEX = 512;
const BOX = 0.72;
const TAIL = 0.95;
const OUTRO = 0.35;

const LIGHT_LOOK: RevealParams = {
  logoScale: 0.7,
  finalScale: 0.69,
  iconPlate: false,
  opticalDepth: 1.1,
  dispersion: 1.7,
  glow: 1.25,
  doubleBevel: 1,
  bevelWidth: 0.14,
  corner: 4.8,
  cornerPull: 2.1,
  cornerWidth: 2.2,
  cornerFocus: 0.58,
  edgeSmear: 2.85,
  stretch: 0,
  tilt: 0.35,
  bulge: 1,
  specular: 1,
  halo: 0,
  shadow: 1,
  ripple: 1,
  bounce: 0,
  response: 0.34,
  startSize: 0.2,
  startZoom: 2.6,
  present: 1,
  drift: 0.12,
  swell: 0.5,
  focus: 1,
  hold: 0.8,
  background: "#e9e9eb",
  plateColor: "#ffffff",
  logoColor: "#0e1428",
};

const DARK_LOOK: RevealParams = {
  ...LIGHT_LOOK,
  logoScale: 0.72,
  finalScale: 1,
  iconPlate: true,
  halo: 1,
  shadow: 0,
  ripple: 0.55,
  startZoom: 1.6,
  drift: 0.05,
  opticalDepth: 0.8,
  bevelWidth: 0.22,
  dispersion: 1.05,
  glow: 0.55,
  corner: 5,
  cornerPull: 1.45,
  edgeSmear: 1.35,
  tilt: 0,
  cornerWidth: 1.25,
  cornerFocus: 0.42,
  present: 0.95,
  background: "#090b0f",
  plateColor: "#0f131a",
  logoColor: "#f8fafc",
};

const endOf = (p: RevealParams): number => p.present + TAIL;

const clamp01 = (x: number): number => (x < 0 ? 0 : x > 1 ? 1 : x);
const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
const smooth = (a: number, b: number, x: number): number => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "").trim();
  const normalized =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean.padEnd(6, "0").slice(0, 6);
  const v = Number.parseInt(normalized, 16);
  if (Number.isNaN(v)) return [0.035, 0.043, 0.059];
  return [((v >> 16) & 255) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255];
}

function luminance([r, g, b]: [number, number, number]): number {
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function spring(t: number, response: number, damping: number): number {
  if (t <= 0) return 0;
  const w = (2 * Math.PI) / response;
  if (damping >= 1) return 1 - Math.exp(-w * t) * (1 + w * t);
  const wd = w * Math.sqrt(1 - damping * damping);
  return (
    1 -
    Math.exp(-damping * w * t) *
      (Math.cos(wd * t) + ((damping * w) / wd) * Math.sin(wd * t))
  );
}

const reachCache = new Map<string, number>();
function timeToReach(level: number, response: number, damping: number): number {
  const key = `${level}/${response}/${damping}`;
  const cached = reachCache.get(key);
  if (cached !== undefined) return cached;
  let lo = 0;
  let hi = 3;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (spring(mid, response, damping) < level) lo = mid;
    else hi = mid;
  }
  reachCache.set(key, hi);
  return hi;
}

function frameAt(T: number, P: RevealParams, outro = 0): FrameUniforms {
  const tx = P.present;
  const damping = 1 - P.bounce;
  const grow = spring(T + 0.01, P.response, damping);
  const tl = timeToReach(0.85, P.response, damping) - 0.01;
  const tm = timeToReach(0.92, P.response, damping) - 0.01;
  const morph = spring(T - tm, 0.3, 1);
  const drop = 1 - smooth(0.05, 1, morph);
  const appear = smooth(0, 0.06, T);
  const drift = P.drift * spring(T - 0.25, 1.5, 1);
  const zoomIn = spring(T, 0.7, 1);
  const settle = spring(T - 0.4, 1.6, 1);
  const exit = spring(T - tx, 0.8, 1);
  const release = spring(T - tx - 0.05, 0.5, 1);
  const dome = 0.15 * P.bulge * (1 - smooth(0.4, 0.95, grow));
  const view =
    (1 + (P.startZoom - 1) * (1 - zoomIn)) *
    (1 - 0.045 * settle) *
    mix(1, P.finalScale, exit) *
    (1 - 0.06 * outro);
  const bandW = mix(P.bevelWidth, Math.max(P.bevelWidth, 0.4), drop);
  const plateScale = mix(P.startSize, 1, grow) * (1 + drift) * (1 + 0.14 * release);
  const bgRgb = hexToRgb(P.background);
  const light = luminance(bgRgb) > 0.5 ? 1 : 0;

  return {
    uPlateScale: plateScale,
    uShapeN: mix(2, P.corner, morph),
    uCornerN: P.corner,
    uOptics: 1 - smooth(0.55, 1, release),
    uPlateAlpha: appear * (1 - smooth(0.45, 1, release)),
    uLogoHalf: P.logoScale * view,
    uLogoOff: [0, 0],
    uBold: P.swell * 0.03 * (1 - zoomIn),
    uBlur: P.focus * 0.05 * (1 - smooth(0.3, 0.95, grow)) + 0.03 * outro,
    uFrost: P.focus * (1 - smooth(0.5, 0.95, grow)),
    uPinch:
      0.38 * P.stretch * smooth(0.1, 0.9, morph) * smooth(0.75, 0.97, zoomIn),
    uTilt: P.tilt,
    uDome: dome,
    uDrop: drop,
    uRim: 1 + 0.8 * drop,
    uHalo: P.halo * (0.5 + 0.5 * drop),
    uShadow: P.shadow * smooth(0.45, 0.8, grow) * (1 - smooth(0, 0.6, morph)),
    uGhost: smooth(0, 0.03, T) * (1 - smooth(0.04, 0.08, T)),
    uRipR: 1 + 0.9 * Math.max(0, T - tl),
    uRipA:
      P.ripple *
      smooth(tl, tl + 0.06, T) *
      Math.exp(-Math.max(0, T - tl) / 0.5),
    uBare: smooth(tx - 0.2, tx, T) * (1 - outro),
    uReach: bandW * plateScale,
    uCornerPull: P.cornerPull,
    uStreak: P.edgeSmear,
    uWiden: P.cornerWidth,
    uSlab: 0.3 * P.opticalDepth,
    uEtaSpread: 0.06,
    uFocus: P.cornerFocus,
    uFocusK: 1.0,
    uFocusSplit: 0.056 * P.glow,
    uRimLine: 0.09,
    uCornerOn: smooth(0.35, 1, morph),
    uGlow: 0.012 * P.glow,
    uFaceDisp: 0.012 * P.dispersion,
    uVivid: 0.85,
    uDissolve: release,
    uDepth: P.opticalDepth,
    uDisp: P.dispersion,
    uDouble: P.doubleBevel,
    uBevelW: bandW * (1 - release),
    uSpec: P.specular,
    uIconPlate: P.iconPlate ? 1 : 0,
    uUseColor: 0,
    uLightScene: light,
    uBg: bgRgb,
    uPlateCol: hexToRgb(P.plateColor),
    uLogoCol: hexToRgb(P.logoColor),
  };
}

function svgToDataUrl(text: string): string {
  const doc = new DOMParser().parseFromString(text, "image/svg+xml");
  const svg = doc.documentElement;
  if (!svg || svg.nodeName.toLowerCase() !== "svg") {
    throw new Error("Invalid SVG markup");
  }
  let w = Number.parseFloat(svg.getAttribute("width") ?? "");
  let h = Number.parseFloat(svg.getAttribute("height") ?? "");
  const vb = (svg.getAttribute("viewBox") ?? "").split(/[\s,]+/).map(Number);
  if (
    vb.length === 4 &&
    (vb[2] ?? 0) > 0 &&
    (vb[3] ?? 0) > 0
  ) {
    w = vb[2] ?? 128;
    h = vb[3] ?? 128;
  }
  if (!(w > 0 && h > 0)) {
    w = 128;
    h = 128;
  }
  const scale = TEX / Math.max(w, h);
  svg.setAttribute("width", String(Math.round(w * scale)));
  svg.setAttribute("height", String(Math.round(h * scale)));
  const serialized = new XMLSerializer()
    .serializeToString(svg)
    .replace(/currentColor/g, "#ffffff");
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(serialized)}`;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Logo image failed to load"));
    img.src = src;
  });
}

function fitToTexture(
  source: HTMLImageElement,
  sw: number,
  sh: number,
): HTMLCanvasElement {
  const tmp = document.createElement("canvas");
  tmp.width = TEX;
  tmp.height = TEX;
  const tc = tmp.getContext("2d", { willReadFrequently: true });
  if (!tc) throw new Error("2D canvas context unavailable");
  const s0 = Math.min(TEX / sw, TEX / sh);
  const dx0 = (TEX - sw * s0) / 2;
  const dy0 = (TEX - sh * s0) / 2;
  tc.drawImage(source, dx0, dy0, sw * s0, sh * s0);
  const d = tc.getImageData(0, 0, TEX, TEX).data;

  let x0 = TEX;
  let y0 = TEX;
  let x1 = -1;
  let y1 = -1;
  for (let y = 0; y < TEX; y++) {
    for (let x = 0; x < TEX; x++) {
      const a = d[(y * TEX + x) * 4 + 3] ?? 0;
      if (a > 8) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
  }
  if (x1 < 0) throw new Error("Logo SVG has no visible pixels");

  const bw = x1 - x0 + 1;
  const bh = y1 - y0 + 1;
  const s = (TEX * BOX) / Math.max(bw, bh);

  const out = document.createElement("canvas");
  out.width = TEX;
  out.height = TEX;
  const oc = out.getContext("2d", { willReadFrequently: true });
  if (!oc) throw new Error("2D canvas context unavailable");
  oc.imageSmoothingQuality = "high";
  const ox = TEX / 2 - (x0 + bw / 2 - dx0) * s;
  const oy = TEX / 2 - (y0 + bh / 2 - dy0) * s;
  oc.drawImage(source, ox, oy, sw * s0 * s, sh * s0 * s);
  return out;
}

// TinySDF-style exact Euclidean distance transform (+ outside, - inside).
function edt1d(
  grid: Float64Array,
  offset: number,
  stride: number,
  f: Float64Array,
  v: Uint16Array,
  z: Float64Array,
  inf: number,
): void {
  v[0] = 0;
  z[0] = -inf;
  z[1] = inf;
  f[0] = grid[offset] ?? 0;
  for (let q = 1, k = 0, s = 0; q < TEX; q++) {
    const fq = grid[offset + q * stride] ?? 0;
    f[q] = fq;
    const q2 = q * q;
    do {
      const r = v[k] ?? 0;
      const fr = f[r] ?? 0;
      s = (fq - fr + q2 - r * r) / (q - r) / 2;
    } while (s <= (z[k] ?? -inf) && --k > -1);
    k++;
    v[k] = q;
    z[k] = s;
    z[k + 1] = inf;
  }
  for (let q = 0, k = 0; q < TEX; q++) {
    while ((z[k + 1] ?? inf) < q) k++;
    const r = v[k] ?? 0;
    const qr = q - r;
    grid[offset + q * stride] = (f[r] ?? 0) + qr * qr;
  }
}

function edt(
  grid: Float64Array,
  f: Float64Array,
  v: Uint16Array,
  z: Float64Array,
  inf: number,
): void {
  for (let x = 0; x < TEX; x++) edt1d(grid, x, TEX, f, v, z, inf);
  for (let y = 0; y < TEX; y++) edt1d(grid, y * TEX, 1, f, v, z, inf);
}

function buildSdf(canvas: HTMLCanvasElement): Float32Array {
  const n = TEX * TEX;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("2D canvas context unavailable");
  const alpha = ctx.getImageData(0, 0, TEX, TEX).data;
  const INF = 1e20;
  const outer = new Float64Array(n);
  const inner = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const a = (alpha[i * 4 + 3] ?? 0) / 255;
    if (a >= 1) {
      outer[i] = 0;
      inner[i] = INF;
    } else if (a <= 0) {
      outer[i] = INF;
      inner[i] = 0;
    } else {
      const dd = 0.5 - a;
      outer[i] = dd > 0 ? dd * dd : 0;
      inner[i] = dd < 0 ? dd * dd : 0;
    }
  }
  const f = new Float64Array(TEX);
  const z = new Float64Array(TEX + 1);
  const v = new Uint16Array(TEX);
  edt(outer, f, v, z, INF);
  edt(inner, f, v, z, INF);
  const sdf = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    sdf[i] = (Math.sqrt(outer[i] ?? 0) - Math.sqrt(inner[i] ?? 0)) / TEX;
  }
  return sdf;
}

const VERT = `#version 300 es
in vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }`;

// Single-pass Liquid Glass shader adapted from zanwei/glass-icon-reveal (MIT).
const FRAG = `#version 300 es
precision highp float;
out vec4 outColor;

uniform vec2 uCenter;
uniform float uTile;
uniform sampler2D uSdf;
uniform sampler2D uCol;
uniform float uTexSize;
uniform float uBoxFrac;

uniform float uPlateScale;
uniform float uShapeN;
uniform float uCornerN;
uniform float uOptics;
uniform float uPlateAlpha;
uniform float uLogoHalf;
uniform vec2 uLogoOff;
uniform float uBold;
uniform float uBlur;
uniform float uFrost;
uniform float uDome;
uniform float uDrop;
uniform float uPinch;
uniform float uTilt;
uniform float uRim;
uniform float uHalo;
uniform float uShadow;
uniform float uGhost;
uniform float uRipR;
uniform float uRipA;
uniform float uBare;
uniform float uReach;
uniform float uCornerPull;
uniform float uStreak;
uniform float uWiden;
uniform float uSlab;
uniform float uEtaSpread;
uniform float uFocus;
uniform float uFocusK;
uniform float uFocusSplit;
uniform float uRimLine;
uniform float uCornerOn;
uniform float uDissolve;
uniform float uGlow;
uniform float uFaceDisp;
uniform float uVivid;
uniform float uDepth;
uniform float uDisp;
uniform float uDouble;
uniform float uBevelW;
uniform float uSpec;
uniform float uIconPlate;
uniform float uUseColor;
uniform float uLightScene;

uniform vec3 uBg;
uniform vec3 uPlateCol;
uniform vec3 uLogoCol;

float px;

vec4 logoAt(vec2 q, float blur, float aa) {
  float L = uLogoHalf;
  float k = 0.5 * uBoxFrac / L;
  vec2 uv = vec2(0.5 + (q.x - uLogoOff.x) * k, 0.5 - (q.y - uLogoOff.y) * k);
  float d = texture(uSdf, uv).r / k;
  float w = 0.75 * aa + blur;
  float a = 1.0 - smoothstep(-w, w, d - uBold * L);
  vec3 c = uLogoCol;
  if (uUseColor > 0.5) {
    float lod = log2(max(1.0, w * k * uTexSize));
    vec4 c0 = textureLod(uCol, uv, lod);
    c = c0.rgb / max(c0.a, 1e-4);
  }
  return vec4(c, a);
}

float shape(vec2 p, float scale, float n, out vec2 nOut, out float g, out vec2 dg) {
  vec2 pp = p / scale;
  vec2 a = max(abs(pp), vec2(1e-6));
  g = pow(pow(a.x, n) + pow(a.y, n), 1.0 / n);
  dg = sign(pp) * pow(a, vec2(n - 1.0)) * pow(max(g, 1e-6), 1.0 - n);
  float dgl = max(length(dg), 1e-6);
  nOut = dg / dgl;
  return (g - 1.0) / dgl * scale;
}

float contourRadius(vec2 p, float scale, float n) {
  vec2 a = max(abs(p / scale), vec2(1e-4));
  vec2 a1 = pow(a, vec2(n - 1.0));
  vec2 a2 = pow(a, vec2(n - 2.0));
  float k = (n - 1.0) * (a2.x * a1.y * a1.y + a2.y * a1.x * a1.x) / pow(max(dot(a1, a1), 1e-30), 1.5);
  return scale / max(k, 1e-3);
}

vec2 refractSample(float x, float bwF, float eta, float R, vec2 dirOut, vec2 p, float dome, float offMul) {
  float u = clamp(1.0 - x, 0.0, 0.995);
  float th = asin(u), thr = asin(u / eta);
  float z = uSlab + bwF * sqrt(1.0 - u * u);
  float off = offMul * z * tan(th - thr);
  off = off / (1.0 + off / (6.0 * R));
  return p - (dirOut * off + p * dome) * uOptics;
}

float gauss(float x, float c, float w) { float d = (x - c) / w; return exp(-0.5 * d * d); }
float band(float x, float a, float b, float w) { return smoothstep(a - w, a, x) * (1.0 - smoothstep(b, b + w, x)); }
float bump(float x, float c, float w) { float d = (x - c) / w; return exp(-0.5 * d * d); }
vec3 spectrum(float x) {
  return vec3(bump(x, 0.34, 0.2) + 0.08 * bump(x, 0.93, 0.05), bump(x, 0.58, 0.1), bump(x, 0.8, 0.11));
}
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }

void main() {
  px = 2.0 / uTile;
  vec2 p = (gl_FragCoord.xy - uCenter) * px;

  vec4 lg = logoAt(p, uBlur, px);
  vec3 plain = mix(uBg, lg.rgb, lg.a * uBare);

  vec2 nOut, dg; float g;
  float sd = shape(p, uPlateScale, uShapeN, nOut, g, dg);
  float s = -sd;
  float bw = max(uBevelW, 0.004) * uPlateScale;
  float x = clamp(s / bw, 0.0, 1.0);
  float R = contourRadius(p, uPlateScale, uShapeN);
  vec2 pq = p * p;
  float diag = 4.0 * pq.x * pq.y / max((pq.x + pq.y) * (pq.x + pq.y), 1e-6);
  float tilt = mix(1.0 - uTilt, 1.0, smoothstep(-0.02, 0.02, p.x * p.y));
  float pinchPart = uPinch * min(g * g, 1.0) * diag * diag * tilt;
  float dome = uDome * (1.0 - min(g * g, 1.0)) + pinchPart;
  vec2 dirOut = normalize(mix(nOut, p / max(length(p), 1e-4), 0.2));
  float cornerness = max(smoothstep(0.1, 0.9, 4.0 * nOut.x * nOut.x * nOut.y * nOut.y), smoothstep(0.15, 0.75, diag));
  float offMul = 1.0 + 0.4 * max(uCornerPull - 1.0, 0.0) * tilt * cornerness * uCornerOn;
  vec2 focus = sign(p) * (pow(0.5, 1.0 / uShapeN) - uFocus * 0.70710678) * uPlateScale;
  float focusW = tilt * cornerness * uOptics * uCornerOn;
  float bwF = max(uReach, 0.004) * (1.0 + uWiden * tilt * cornerness * uCornerOn);
  float xf = clamp(s / bwF, 0.0, 1.0);
  vec2 qc = refractSample(xf, bwF, 1.5, R, dirOut, p, dome, offMul);
  float foot = max(max(length(dFdx(qc)), length(dFdy(qc))), 0.25 * px);

  vec3 bg = uBg;
  vec3 lift = mix(uBg + vec3(0.06), mix(uBg, vec3(1.0), 0.55), uLightScene);
  if (uGhost > 0.001) {
    vec2 gn, gdg; float gg;
    float gsd = shape(p, 1.0, uCornerN, gn, gg, gdg);
    bg = mix(bg, lift, uGhost * 0.12 * (1.0 - smoothstep(-0.16, 0.14, gsd)));
    bg *= 1.0 - uGhost * 0.03 * uLightScene * exp(-max(gsd, 0.0) / 0.12) * step(0.0, gsd);
  }
  float outside = max(sd, 0.0);
  if (uRipA > 0.001) {
    float d0 = (uRipR - 1.0) * uPlateScale;
    float rx = (sd - d0) / 0.022;
    float ring = exp(-rx * rx);
    bg += uRipA * ring * (0.04 * (0.55 + 0.45 * dot(nOut, normalize(vec2(-0.5, 0.8))))) * mix(0.5, 1.0, uLightScene);
    bg -= uRipA * 0.016 * uLightScene * exp(-(rx - 1.6) * (rx - 1.6));
  }
  float shadowFall = max(sd, 0.0) / (0.9 * uPlateScale);
  bg *= 1.0 - uShadow * 0.03 * exp(-shadowFall * shadowFall) * step(0.0, sd);
  vec3 haloCol = mix(vec3(0.52, 0.78, 0.86), vec3(1.0), uLightScene);
  bg = mix(bg, haloCol, clamp(uHalo * (0.28 * exp(-outside / (0.025 * uPlateScale)) + 0.06 * exp(-outside / (0.12 * uPlateScale))), 0.0, 1.0) * step(0.0, sd));

  vec3 col = bg;
  float soft = px + uBlur * 0.8 + 0.06 * uDissolve * uPlateScale;
  if (sd < soft) {
    float y1 = 1.0 - x;
    const float K = 2.6;
    float base1 = max(1.0 - pow(y1, K), 1e-4);
    float db = min(pow(y1, K - 1.0) * pow(base1, 1.0 / K - 1.0), 25.0);
    float s1 = bw * 0.62;
    float w2 = bw * 0.22;
    float t2 = clamp((s - s1) / w2, -1.0, 1.0);
    float dh2 = uDouble * bw * 0.16;
    float dd = dh2 * 0.5 * cos(t2 * 1.5707963) * 1.5707963 / w2 * step(abs(t2), 0.999);
    vec2 gDome = -uDome * 2.0 * g * dg * step(g, 1.0);
    vec2 grad = -(db + dd) * nOut + gDome;

    vec3 back = mix(uBg, uPlateCol, uIconPlate);
    float rblur = uBlur + 0.05 * length(qc - p) + min(uGlow * uOptics * (1.0 - xf) * foot / px, 0.04);

    float cornerW = smoothstep(0.1, 0.9, 4.0 * nOut.x * nOut.x * nOut.y * nOut.y);
    float streak = 0.35 * uStreak * bw * mix(0.15, 1.0, cornerW) * pow(1.0 - xf, 1.5) * uOptics;
    vec2 tangent = vec2(-nOut.y, nOut.x);
    vec3 acc = vec3(0.0), wsum = vec3(0.0);
    for (int i = 0; i < 20; i++) {
      float lam = (float(i) + 0.5) / 20.0;
      float c = uDisp * (1.0 - 2.0 * lam);
      vec2 along = tangent * (streak * 2.0 * (fract(float(i) * 0.618034 + 0.31) - 0.5));
      float cf = uDisp * (1.0 - 2.0 * lam) * (lam > 0.5 ? 1.0 : 0.5);
      vec2 sp = refractSample(xf, bwF, 1.5 + uEtaSpread * c, R, dirOut, p + along,
                              dome + pinchPart * 0.3 * c, offMul);
      vec2 focusL = focus - sign(p) * (0.70710678 * uFocusSplit * c * uPlateScale);
      float wFocus = pow(1.0 - xf, uFocusK) * smoothstep(0.0, uRimLine * (1.0 + 0.6 * c), xf);
      sp = mix(sp, mix(p + along, focusL, wFocus), focusW);
      float faceOnly = smoothstep(0.7, 1.0, xf) * uOptics;
      sp *= 1.0 + uFaceDisp * cf * faceOnly;
      vec4 l = logoAt(sp, rblur + 0.12 * streak + uFaceDisp * 0.5 * max(c, 0.0) * faceOnly, foot);
      vec3 w = spectrum(lam);
      acc += mix(back, l.rgb, l.a) * w;
      wsum += w;
    }
    vec3 trans = acc / wsum;
    float tl = dot(trans, vec3(0.2126, 0.7152, 0.0722));
    trans = clamp(tl + (trans - tl) * (1.0 + uVivid * uOptics), 0.0, 1.0);
    float hazeLum = dot(trans, vec3(0.2126, 0.7152, 0.0722));
    float hazeGate = mix(1.0 - smoothstep(0.25, 0.75, hazeLum), smoothstep(0.25, 0.75, hazeLum), uLightScene);
    trans = mix(trans, lift, uFrost * 0.45 * hazeGate);

    float glassAmt = pow(1.0 - uDissolve, 1.5);
    float lit = uSpec * glassAmt;
    vec3 rimCol = mix(vec3(0.76, 0.90, 0.96), vec3(1.0), uLightScene);

    float sc = uPlateScale;
    float tLum = dot(trans, vec3(0.2126, 0.7152, 0.0722));
    float lightOnly = smoothstep(0.35, 0.85, tLum);
    float hw = smoothstep(-0.85, 0.5, dot(nOut, vec2(0.5, 0.866)));
    float tileBand = band(s, 0.016 * sc, 0.075 * sc, 0.022 * sc);
    float dropBand = (1.0 - smoothstep(0.06 * sc, 0.13 * sc, s)) * smoothstep(0.0, 0.004 * sc, s);
    float glow = mix(0.32 * tileBand, 0.75 * dropBand, uDrop) * lightOnly;
    float edgeLine = gauss(s, 0.005 * sc, 0.0045 * sc);
    float lip = gauss(s, 0.15 * sc, 0.007 * sc) * uDouble * (1.0 - uDrop);
    vec3 lightGlass = mix(trans, vec3(1.0), glow * glassAmt);
    lightGlass += (0.075 * hw * edgeLine + 0.06 * (0.4 + 0.6 * hw) * lip) * lit;
    lightGlass *= 1.0 - 0.05 * (1.0 - hw) * edgeLine * glassAmt * (1.0 - uDrop);
    lightGlass = mix(lightGlass, vec3(1.0), 0.55 * uDrop * glassAmt * edgeLine);

    vec3 Nl = normalize(vec3(-grad, 1.0));
    float edge = 1.0 - Nl.z;
    vec2 ldir = normalize(vec2(-0.62, 0.78));
    float side = dot(nOut, ldir);
    float fres = pow(edge, 1.5);
    vec3 rim = rimCol * fres * (0.35 + 0.65 * max(side, -side * 0.8)) * uRim * 0.65;
    vec3 Hv = normalize(normalize(vec3(-0.45, 0.6, 0.66)) + vec3(0.0, 0.0, 1.0));
    float sp = pow(max(dot(Nl, Hv), 0.0), 140.0) * 0.8 * smoothstep(0.0, 0.25, y1);
    vec3 darkGlass = trans * (1.0 - 0.25 * fres) + (rim + vec3(sp)) * lit;
    darkGlass = mix(darkGlass, rimCol, uDrop * 0.4 * uSpec * (1.0 - smoothstep(0.0, 0.1 * uPlateScale, s)));

    vec3 glass = mix(darkGlass, lightGlass, uLightScene);
    float cov = clamp(0.5 - sd / soft, 0.0, 1.0);
    col = mix(bg, glass, cov);
  }

  vec3 outc = mix(plain, col, uPlateAlpha);
  outc += (hash(gl_FragCoord.xy) - 0.5) / 255.0;
  outColor = vec4(outc, 1.0);
}`;

const SCALAR_UNIFORMS = [
  "uPlateScale",
  "uShapeN",
  "uCornerN",
  "uOptics",
  "uPlateAlpha",
  "uLogoHalf",
  "uBold",
  "uBlur",
  "uFrost",
  "uDome",
  "uDrop",
  "uPinch",
  "uTilt",
  "uBare",
  "uReach",
  "uCornerPull",
  "uStreak",
  "uWiden",
  "uSlab",
  "uEtaSpread",
  "uFocus",
  "uFocusK",
  "uFocusSplit",
  "uRimLine",
  "uCornerOn",
  "uDissolve",
  "uGlow",
  "uFaceDisp",
  "uVivid",
  "uRim",
  "uHalo",
  "uShadow",
  "uGhost",
  "uRipR",
  "uRipA",
  "uDepth",
  "uDisp",
  "uDouble",
  "uBevelW",
  "uSpec",
  "uIconPlate",
  "uUseColor",
  "uLightScene",
] as const;

interface WebGlRenderer {
  setLogo: (logo: LogoData) => void;
  render: (
    frame: FrameUniforms,
    width: number,
    height: number,
    tilePx: number,
  ) => void;
  dispose: () => void;
}

function createRenderer(canvas: HTMLCanvasElement): WebGlRenderer | null {
  const gl = canvas.getContext("webgl2", {
    antialias: false,
    premultipliedAlpha: false,
    preserveDrawingBuffer: false,
  });
  if (!gl) return null;

  const compile = (type: number, source: string): WebGLShader => {
    const shader = gl.createShader(type);
    if (!shader) throw new Error("Failed to allocate WebGL shader");
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      const info = gl.getShaderInfoLog(shader) ?? "Shader compile error";
      gl.deleteShader(shader);
      throw new Error(info);
    }
    return shader;
  };

  const program = gl.createProgram();
  if (!program) return null;
  const vert = compile(gl.VERTEX_SHADER, VERT);
  const frag = compile(gl.FRAGMENT_SHADER, FRAG);
  gl.attachShader(program, vert);
  gl.attachShader(program, frag);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(program) ?? "Shader link error");
  }
  gl.useProgram(program);

  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 3, -1, -1, 3]),
    gl.STATIC_DRAW,
  );
  const posLoc = gl.getAttribLocation(program, "aPos");
  gl.enableVertexAttribArray(posLoc);
  gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

  const uniforms = new Map<string, WebGLUniformLocation>();
  const uniformCount = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS) as number;
  for (let i = 0; i < uniformCount; i++) {
    const info = gl.getActiveUniform(program, i);
    if (!info) continue;
    const loc = gl.getUniformLocation(program, info.name);
    if (loc) uniforms.set(info.name, loc);
  }

  const sdfTex = gl.createTexture();
  const colTex = gl.createTexture();
  const uSdf = uniforms.get("uSdf");
  const uCol = uniforms.get("uCol");
  if (uSdf) gl.uniform1i(uSdf, 0);
  if (uCol) gl.uniform1i(uCol, 1);

  let hasLogo = false;

  return {
    setLogo(logo) {
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, sdfTex);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.R16F,
        TEX,
        TEX,
        0,
        gl.RED,
        gl.FLOAT,
        logo.sdf,
      );
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, colTex);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA8,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        logo.canvas,
      );
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(
        gl.TEXTURE_2D,
        gl.TEXTURE_MIN_FILTER,
        gl.LINEAR_MIPMAP_LINEAR,
      );
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      hasLogo = true;
    },

    render(frame, width, height, tilePx) {
      if (!hasLogo) return;
      gl.viewport(0, 0, width, height);
      const uCenter = uniforms.get("uCenter");
      const uTile = uniforms.get("uTile");
      const uTexSize = uniforms.get("uTexSize");
      const uBoxFrac = uniforms.get("uBoxFrac");
      if (uCenter) gl.uniform2f(uCenter, width / 2, height / 2);
      if (uTile) gl.uniform1f(uTile, tilePx);
      if (uTexSize) gl.uniform1f(uTexSize, TEX);
      if (uBoxFrac) gl.uniform1f(uBoxFrac, BOX);

      for (const key of SCALAR_UNIFORMS) {
        const loc = uniforms.get(key);
        if (loc) gl.uniform1f(loc, frame[key]);
      }

      const uBg = uniforms.get("uBg");
      const uPlateCol = uniforms.get("uPlateCol");
      const uLogoCol = uniforms.get("uLogoCol");
      const uLogoOff = uniforms.get("uLogoOff");
      if (uBg) gl.uniform3fv(uBg, frame.uBg);
      if (uPlateCol) gl.uniform3fv(uPlateCol, frame.uPlateCol);
      if (uLogoCol) gl.uniform3fv(uLogoCol, frame.uLogoCol);
      if (uLogoOff) gl.uniform2fv(uLogoOff, frame.uLogoOff);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },

    dispose() {
      const ext = gl.getExtension("WEBGL_lose_context");
      if (ext) ext.loseContext();
    },
  };
}

/**
 * Self-contained single-pass WebGL2 Liquid Glass logo reveal for Sagopy.
 * Falls back gracefully to the inline SVG logo when WebGL2 is unavailable.
 */
export function GlassIconReveal({
  svg = SAGOPY_LOGO_SVG,
  look = "dark",
  size = 220,
  loop = false,
  speed = 1,
  background,
  plateColor,
  logoColor,
  iconPlate,
  onComplete,
  className,
}: GlassIconRevealProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const [fallbackMode, setFallbackMode] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const baseLook = look === "light" ? LIGHT_LOOK : DARK_LOOK;
    const params: RevealParams = {
      ...baseLook,
      background: background ?? baseLook.background,
      plateColor: plateColor ?? baseLook.plateColor,
      logoColor: logoColor ?? baseLook.logoColor,
      iconPlate: iconPlate ?? baseLook.iconPlate,
    };

    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    let renderer: WebGlRenderer | null = null;
    try {
      renderer = createRenderer(canvas);
    } catch {
      renderer = null;
    }

    if (!renderer) {
      setFallbackMode(true);
      const timer = window.setTimeout(
        () => onCompleteRef.current?.(),
        reduceMotion ? 350 : 1200,
      );
      return () => window.clearTimeout(timer);
    }

    let cancelled = false;
    let rafId = 0;
    let completed = false;
    let logoReady = false;
    let time = reduceMotion ? 0.65 : 0;
    let pauseLeft = 0;
    let outro = 0;
    let lastNow = performance.now();
    const totalDuration = endOf(params);

    const drawCurrent = () => {
      if (!renderer || !logoReady) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cssW = Math.max(1, canvas.clientWidth);
      const cssH = Math.max(1, canvas.clientHeight);
      const w = Math.max(1, Math.round(cssW * dpr));
      const h = Math.max(1, Math.round(cssH * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      const tileCss = Math.min(size, Math.min(cssW, cssH) / 1.65);
      renderer.render(frameAt(time, params, outro), w, h, tileCss * dpr);
    };

    const finishOnce = () => {
      if (completed) return;
      completed = true;
      onCompleteRef.current?.();
    };

    const tick = (now: number) => {
      if (cancelled) return;
      const dt = Math.min(0.1, (now - lastNow) / 1000);
      lastNow = now;

      if (logoReady && !reduceMotion) {
        if (pauseLeft > 0) {
          pauseLeft -= dt;
          outro = clamp01(1 - pauseLeft / OUTRO);
          if (pauseLeft <= 0) {
            pauseLeft = 0;
            outro = 0;
            time = 0;
          }
        } else {
          time += dt * speed;
          if (time >= totalDuration) {
            time = totalDuration;
            if (loop) {
              pauseLeft = Math.max(0.05, params.hold) + OUTRO;
            } else {
              drawCurrent();
              finishOnce();
              return;
            }
          }
        }
        drawCurrent();
      } else if (logoReady && reduceMotion) {
        drawCurrent();
        if (!loop) {
          return;
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    void (async () => {
      try {
        const img = await loadImage(svgToDataUrl(svg));
        if (cancelled) return;
        const fitted = fitToTexture(
          img,
          img.naturalWidth || TEX,
          img.naturalHeight || TEX,
        );
        const sdf = buildSdf(fitted);
        if (cancelled) return;
        renderer?.setLogo({ canvas: fitted, sdf });
        logoReady = true;
        lastNow = performance.now();
        drawCurrent();

        if (reduceMotion && !loop) {
          window.setTimeout(finishOnce, 450);
          return;
        }
        rafId = window.requestAnimationFrame(tick);
      } catch {
        if (!cancelled) {
          setFallbackMode(true);
          window.setTimeout(finishOnce, 900);
        }
      }
    })();

    const onResize = () => drawCurrent();
    window.addEventListener("resize", onResize);

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", onResize);
      renderer?.dispose();
    };
  }, [background, iconPlate, logoColor, look, loop, plateColor, size, speed, svg]);

  if (fallbackMode) {
    return (
      <div
        role="img"
        aria-label="Sagopy logo reveal"
        className={cn(
          "flex h-full w-full items-center justify-center bg-canvas",
          className,
        )}
      >
        <div className="flex h-36 w-36 items-center justify-center rounded-[36px] border border-white/15 bg-white/8 text-glass-primary shadow-glass-lg backdrop-blur-2xl">
          <div
            className="h-20 w-20"
            dangerouslySetInnerHTML={{ __html: svg }}
          />
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "relative h-full w-full overflow-hidden",
        className,
      )}
      style={{
        backgroundColor:
          background ?? (look === "light" ? LIGHT_LOOK.background : DARK_LOOK.background),
      }}
    >
      <canvas
        ref={canvasRef}
        aria-label="Sagopy liquid glass logo reveal"
        className="block h-full w-full"
      />
    </div>
  );
}
