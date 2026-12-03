"use client";

// Renders a hologram point cloud: dots that gather into the subject, breathe,
// glint, tilt toward the pointer, and can change from one subject into another.
// Each scene supplies its own cloud.

import Link from "next/link";
import { useEffect, useRef } from "react";
import {
  BufferGeometry,
  Color,
  PerspectiveCamera,
  Points,
  Scene,
  ShaderMaterial,
  Vector3,
  WebGLRenderer,
} from "three";

const vertexShader = /* glsl */ `
  // Every dot has a state A and a state B (position, kind, shade, visibility);
  // uMorph moves between them. A scene that holds still has A == B.
  attribute vec3 aPosB;
  attribute float aKind;
  attribute float aKindB;
  attribute float aShade;
  attribute float aShadeB;
  attribute vec2 aVis;
  attribute float aSeed;

  uniform float uTime;
  uniform float uIntro;
  uniform float uMorph;
  uniform float uSize;
  uniform float uPixelRatio;
  uniform float uScan;
  uniform vec2 uFadeA;
  uniform vec2 uFadeB;
  uniform vec3 uSkin;
  uniform vec3 uGold;
  uniform vec3 uGoldLight;
  uniform vec3 uStone;

  varying vec3 vColor;
  varying float vAlpha;

  float hash(float n) { return fract(sin(n) * 43758.5453123); }

  // Colour, opacity and size of a dot of the given kind. fall is how far a
  // spill dot is through its drop (0–1).
  void look(float kind, float shade, float vis, float y, vec2 fadeRange, float fall,
            out vec3 color, out float alpha, out float size) {
    float isSkin = step(kind, 0.5);
    float isGold = step(0.5, kind) * step(kind, 1.5);
    float isStone = step(1.5, kind) * step(kind, 2.5);
    float isDust = step(2.5, kind) * step(kind, 3.5);
    float isSpill = step(3.5, kind);

    // Metal and stones catch the light in short glints.
    float glint = pow(0.5 + 0.5 * sin(uTime * (1.2 + aSeed * 2.5) + aSeed * 90.0), 18.0);
    float sparkle = glint * (isGold * 0.9 + isStone * 1.3);

    // The subject dissolves toward the bottom. Each dot has its own cut-off, so the
    // edge is ragged rather than a straight line.
    float j = (hash(aSeed * 5.7) - 0.5) * 0.55;
    float fade = mix(smoothstep(fadeRange.x + j, fadeRange.y + j, y), 1.0, isDust + isSpill);

    // Shade lights the raised side of each link, so the metal reads as round, not flat.
    vec3 gold = mix(uGold, uGoldLight, clamp(hash(aSeed * 7.1) * 0.5 + shade * 0.6, 0.0, 1.0));
    color = uSkin * (isSkin + isDust + isSpill) + gold * isGold + uStone * isStone + sparkle * 0.6;
    alpha = (isSkin * (0.15 + 0.85 * shade)
           + isGold * (0.55 + 0.45 * shade)
           + isStone * (0.15 + 0.75 * shade)
           + isDust * (0.2 + 0.35 * hash(aSeed * 3.3))
           // Spill fades in as it breaks off and out as it falls.
           + isSpill * (0.15 + 0.5 * shade) * smoothstep(0.0, 0.15, fall) * (1.0 - fall)) * fade * vis;
    size = (isSkin * (0.75 + 0.5 * shade) + isGold * 1.25 + isStone * 1.05 + isDust * (0.7 + aSeed)
          + isSpill * (0.55 + 0.4 * shade))
         * (1.0 + sparkle * 1.2);
  }

  void main() {
    // Dots leave one subject and arrive at the other at slightly different times.
    float m = clamp(uMorph * 1.5 - aSeed * 0.5, 0.0, 1.0);
    m = m * m * (3.0 - 2.0 * m);

    vec3 p = mix(position, aPosB, m);
    // Halfway through, the dots loosen into a drifting cloud.
    vec3 drift = vec3(hash(aSeed * 31.1) - 0.5, hash(aSeed * 12.7) - 0.5, hash(aSeed * 77.3) - 0.5);
    p += drift * sin(3.14159 * m) * 1.1;
    float baseY = p.y;

    // Spill drops slowly and fans out, then starts again at the edge.
    float spill = mix(step(3.5, aKind), step(3.5, aKindB), m);
    float fall = fract(uTime * (0.05 + aSeed * 0.07) + aSeed * 13.0);
    p.y -= fall * 0.6 * spill;
    p.x += (hash(aSeed * 4.1) - 0.5) * fall * 0.5 * spill;

    // Dust rises slowly and wraps around.
    float isDust = step(2.5, aKind) * step(aKind, 3.5);
    p.y = mix(p.y, mod(p.y + uTime * (0.04 + aSeed * 0.06) + 2.4, 4.8) - 2.4, isDust);

    // Each dot drifts a hair in and out.
    p.z += sin(uTime * 0.9 + aSeed * 40.0) * 0.012 * (1.0 - isDust);

    // Intro: dots gather from a loose cloud into the subject.
    float delay = aSeed * 0.55;
    float t = clamp((uIntro - delay) / 0.45, 0.0, 1.0);
    t = 1.0 - pow(1.0 - t, 3.0);
    vec3 scatter = vec3(hash(aSeed * 91.7) - 0.5, hash(aSeed * 17.3) - 0.3, hash(aSeed * 53.1) - 0.5) * 3.0;
    p = mix(p + scatter, p, t);

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;

    vec3 colorA, colorB;
    float alphaA, alphaB, sizeA, sizeB;
    look(aKind, aShade, aVis.x, position.y, uFadeA, fall, colorA, alphaA, sizeA);
    look(aKindB, aShadeB, aVis.y, aPosB.y, uFadeB, fall, colorB, alphaB, sizeB);

    // A soft band of light passes up the subject.
    float scan = exp(-pow((baseY - uScan) * 5.0, 2.0)) * (1.0 - isDust);

    // Kept faint: against the ivory skin a strong band reads as a white stripe.
    vColor = mix(colorA, colorB, m) + scan * 0.08;
    vAlpha = clamp(mix(alphaA, alphaB, m) + scan * 0.12 * mix(aVis.x, aVis.y, m), 0.0, 1.0) * t;
    gl_PointSize = uSize * mix(sizeA, sizeB, m) * uPixelRatio / -mv.z;
  }
`;

const fragmentShader = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.18, d) * vAlpha;
    if (a < 0.01) discard;
    gl_FragColor = vec4(vColor, a);
  }
`;

/** Named points on a subject (world space, before rotation), and which morph state they belong to. */
export type Anchors = Record<string, { position: [number, number, number]; state: "a" | "b" }>;

/** A link pinned to an anchor: a dot that opens into a line and a label on hover. */
export type Hotspot = {
  anchor: string;
  href: string;
  label: string;
  /** Which way the annotation line runs from the dot, and how far (px). */
  side: "left" | "right";
  reach?: number;
};

export type SceneSetup = {
  /** Builds the cloud. `density` is lower on small screens. */
  build: (density: number) => Promise<{ geometry: BufferGeometry; anchors?: Anchors }>;
  /** Camera distance and the world y it looks at. */
  camera: { z: number; y: number };
  /** Camera on tall, narrow screens (phones), where text sits over the lower half. */
  narrow?: { z: number; y: number };
  /** World y range over which the subject fades out at the bottom. */
  fade: [number, number];
  /** The same for the second subject, when the scene morphs. */
  fadeB?: [number, number];
  /** Resting rotation (x, y) and how far the pointer can turn it. */
  rest: [number, number];
  reach: [number, number];
  /** Seconds each subject holds, and the length of the change between them. */
  morph?: { hold: number; duration: number };
};

export function ParticleScene({
  setup,
  className,
  hotspots = [],
}: {
  setup: SceneSetup;
  className?: string;
  hotspots?: Hotspot[];
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const spotRefs = useRef<(HTMLAnchorElement | null)[]>([]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const small = window.matchMedia("(max-width: 640px)").matches;

    let renderer: WebGLRenderer;
    try {
      renderer = new WebGLRenderer({ antialias: false, alpha: true, powerPreference: "high-performance" });
    } catch {
      return; // No WebGL: the page still works without the hologram.
    }
    const pixelRatio = Math.min(window.devicePixelRatio, 2);
    renderer.setPixelRatio(pixelRatio);
    renderer.setClearColor(0x000000, 0);
    host.appendChild(renderer.domElement);

    const scene = new Scene();
    const camera = new PerspectiveCamera(28, 1, 0.1, 50);
    camera.position.set(0, setup.camera.y, setup.camera.z);
    camera.lookAt(new Vector3(0, setup.camera.y, 0));

    const material = new ShaderMaterial({
      vertexShader,
      fragmentShader,
      transparent: true,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uIntro: { value: reduceMotion ? 1 : 0 },
        uSize: { value: small ? 19 : 16 },
        uPixelRatio: { value: pixelRatio },
        uScan: { value: -10 },
        uMorph: { value: 0 },
        uFadeA: { value: setup.fade },
        uFadeB: { value: setup.fadeB ?? setup.fade },
        // Pale ivory with a hint of sage, for the deep green background.
        uSkin: { value: new Color("#f2f0e1") },
        // Light yellow gold: bright enough to glow against the green.
        uGold: { value: new Color("#d6b273") },
        uGoldLight: { value: new Color("#fff0c8") },
        uStone: { value: new Color("#ffffff") },
      },
    });

    let points: Points | null = null;
    let anchors: Anchors = {};
    let disposed = false;
    // While a hotspot is hovered or focused, the subject holds instead of changing.
    let held = false;
    const onHold = (e: Event) => {
      held = e.type === "pointerenter" || e.type === "focusin";
    };
    const spotEls = spotRefs.current.filter((el): el is HTMLAnchorElement => !!el);
    for (const el of spotEls) {
      for (const type of ["pointerenter", "pointerleave", "focusin", "focusout"]) el.addEventListener(type, onHold);
    }
    const projected = new Vector3();

    // Pin each hotspot to its anchor on screen; show it only while its subject is formed.
    const placeSpots = (morph: number, intro: number) => {
      if (!points || !spotEls.length) return;
      const { clientWidth: w, clientHeight: h } = host;
      spotEls.forEach((el) => {
        const anchor = anchors[el.dataset.anchor ?? ""];
        if (!anchor) return;
        const formed = anchor.state === "b" ? morph : 1 - morph;
        const vis = Math.min(1, Math.max(0, (formed - 0.92) / 0.08)) * (intro >= 1 ? 1 : 0);
        projected.set(...anchor.position).applyMatrix4(points!.matrixWorld).project(camera);
        el.style.transform = `translate3d(${((projected.x + 1) / 2) * w}px, ${((1 - projected.y) / 2) * h}px, 0)`;
        el.style.opacity = String(vis);
        el.style.visibility = vis > 0.05 ? "visible" : "hidden";
      });
    };

    const resize = () => {
      const { clientWidth: w, clientHeight: h } = host;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      // Pull back on tall, narrow screens so the subject stays in frame.
      const narrow = camera.aspect < 0.6;
      const { z, y } = narrow && setup.narrow ? setup.narrow : setup.camera;
      camera.position.set(0, y, narrow ? z * (0.6 / camera.aspect) ** 0.6 : z);
      camera.lookAt(new Vector3(0, y, 0));
      camera.updateProjectionMatrix();
      if (reduceMotion) renderer.render(scene, camera);
    };
    const ro = new ResizeObserver(resize);
    ro.observe(host);
    resize();

    const pointer = { x: 0, y: 0 };
    const onPointer = (e: PointerEvent) => {
      pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
    };

    let raf = 0;
    let visible = true;
    let start = 0;
    let last = 0;
    let morphClock = 0;
    const tick = (now: number) => {
      raf = 0;
      if (!points) return;
      if (!start) start = now;
      const t = (now - start) / 1000;
      const dt = last ? Math.min(0.1, (now - last) / 1000) : 0;
      last = now;
      const u = material.uniforms;
      u.uTime.value = t;
      u.uIntro.value = Math.min(1, t / 2.6);
      u.uScan.value = t < 2.6 ? -10 : -2.6 + ((t - 2.6) % 7) * 0.9;
      if (setup.morph) {
        // Hold the first subject, change, hold the second, change back.
        const { hold, duration } = setup.morph;
        if (t > 2.6 && !held) morphClock += dt;
        const c = morphClock % (2 * (hold + duration));
        u.uMorph.value =
          c < hold ? 0 : c < hold + duration ? (c - hold) / duration : c < 2 * hold + duration ? 1 : 1 - (c - 2 * hold - duration) / duration;
      }

      const [rx, ry] = setup.rest;
      const [kx, ky] = setup.reach;
      const targetY = ry + Math.sin(t * 0.25) * ky * 0.4 + pointer.x * ky;
      const targetX = rx + pointer.y * kx;
      points.rotation.y += (targetY - points.rotation.y) * 0.04;
      points.rotation.x += (targetX - points.rotation.x) * 0.04;

      renderer.render(scene, camera);
      placeSpots(u.uMorph.value, u.uIntro.value);
      if (visible) raf = requestAnimationFrame(tick);
    };

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !raf && points && !reduceMotion) {
        last = 0; // don't count the time spent off screen
        raf = requestAnimationFrame(tick);
      }
    });

    setup
      .build(small ? 0.55 : 1)
      .then(({ geometry, anchors: built }) => {
        anchors = built ?? {};
        if (disposed) {
          geometry.dispose();
          return;
        }
        points = new Points(geometry, material);
        points.rotation.set(setup.rest[0], setup.rest[1], 0);
        scene.add(points);
        if (reduceMotion) {
          renderer.render(scene, camera);
          return;
        }
        window.addEventListener("pointermove", onPointer, { passive: true });
        io.observe(host);
        raf = requestAnimationFrame(tick);
      })
      .catch(() => {
        // Image failed to load: leave the space empty rather than break the page.
      });

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener("pointermove", onPointer);
      for (const el of spotEls) {
        for (const type of ["pointerenter", "pointerleave", "focusin", "focusout"]) el.removeEventListener(type, onHold);
      }
      points?.geometry.dispose();
      material.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [setup]);

  return (
    <div className={className}>
      <div ref={hostRef} className="ps-canvas" aria-hidden="true" />
      {hotspots.map((spot, i) => (
        <Link
          key={spot.anchor}
          ref={(el) => {
            spotRefs.current[i] = el;
          }}
          href={spot.href}
          data-anchor={spot.anchor}
          className={`ps-spot ps-spot--${spot.side}`}
          style={{ visibility: "hidden", opacity: 0, ...(spot.reach && { "--spot-line": `${spot.reach}px` }) } as React.CSSProperties}
        >
          <span className="ps-spot-dot" aria-hidden="true" />
          <span className="ps-spot-line" aria-hidden="true" />
          <span className="ps-spot-label">
            <span className="ps-spot-name">{spot.label}</span>
            <span className="ps-spot-arrow" aria-hidden="true">→</span>
          </span>
        </Link>
      ))}
    </div>
  );
}
