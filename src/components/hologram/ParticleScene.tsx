"use client";

// Renders a hologram point cloud: dots that gather into the subject, breathe,
// glint, and tilt toward the pointer. Each scene supplies its own cloud.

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
  attribute float aKind;
  attribute float aSeed;
  attribute float aShade;
  attribute float aSwing;

  uniform float uTime;
  uniform float uIntro;
  uniform float uSize;
  uniform float uPixelRatio;
  uniform float uScan;
  uniform vec2 uFade;
  uniform vec3 uPivot;
  uniform float uSwing;
  uniform float uTwist;
  uniform vec3 uSkin;
  uniform vec3 uGold;
  uniform vec3 uGoldLight;
  uniform vec3 uStone;

  varying vec3 vColor;
  varying float vAlpha;

  float hash(float n) { return fract(sin(n) * 43758.5453123); }

  void main() {
    vec3 p = position;
    float isSkin = step(aKind, 0.5);
    float isGold = step(0.5, aKind) * step(aKind, 1.5);
    float isStone = step(1.5, aKind) * step(aKind, 2.5);
    float isDust = step(2.5, aKind);

    // Swinging jewelry turns about its pivot: a pendulum in the picture plane
    // plus a slow twist about the vertical.
    if (aSwing > 0.5) {
      vec3 q = p - uPivot;
      float cs = cos(uSwing), sn = sin(uSwing);
      q = vec3(cs * q.x - sn * q.y, sn * q.x + cs * q.y, q.z);
      float ct = cos(uTwist), st = sin(uTwist);
      q = vec3(ct * q.x + st * q.z, q.y, -st * q.x + ct * q.z);
      p = uPivot + q;
    }

    // Dust rises slowly and wraps around.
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

    // Metal and stones catch the light in short glints; swinging pieces glint more.
    float glint = pow(0.5 + 0.5 * sin(uTime * (1.2 + aSeed * 2.5) + aSeed * 90.0 + uTwist * 6.0 * aSwing), 18.0);
    float sparkle = glint * (isGold * 0.8 + isStone * 1.6);

    // A soft band of light passes up the subject.
    float scan = exp(-pow((position.y - uScan) * 5.0, 2.0)) * (1.0 - isDust);

    // The subject dissolves toward the bottom.
    float fade = mix(smoothstep(uFade.x, uFade.y, position.y), 1.0, isDust + isGold * aSwing + isStone * aSwing);

    vec3 gold = mix(uGold, uGoldLight, hash(aSeed * 7.1));
    vColor = uSkin * (isSkin + isDust) + gold * isGold + uStone * isStone;
    vColor += sparkle * 0.6 + scan * 0.25;

    float base = isSkin * (0.15 + 0.85 * aShade)
               + isGold * (0.3 + 0.7 * aShade)
               + isStone * (0.15 + 0.75 * aShade)
               + isDust * (0.2 + 0.35 * hash(aSeed * 3.3));
    vAlpha = clamp(base * fade + scan * 0.3, 0.0, 1.0) * t;

    float size = isSkin * (0.75 + 0.5 * aShade) + isGold * 1.0 + isStone * 1.05 + isDust * (0.7 + aSeed);
    size *= 1.0 + sparkle * 1.2;
    gl_PointSize = uSize * size * uPixelRatio / -mv.z;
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

export type SceneSetup = {
  /** Builds the cloud. `density` is lower on small screens. */
  build: (density: number) => Promise<BufferGeometry>;
  /** Camera distance and the world y it looks at. */
  camera: { z: number; y: number };
  /** World y range over which the subject fades out at the bottom. */
  fade: [number, number];
  /** Resting rotation (x, y) and how far the pointer can turn it. */
  rest: [number, number];
  reach: [number, number];
  /** Pivot for swinging jewelry, if any. */
  pivot?: [number, number, number];
};

export function ParticleScene({ setup, className }: { setup: SceneSetup; className?: string }) {
  const hostRef = useRef<HTMLDivElement>(null);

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
        uFade: { value: setup.fade },
        uPivot: { value: new Vector3(...(setup.pivot ?? [0, 0, 0])) },
        uSwing: { value: 0 },
        uTwist: { value: 0 },
        uSkin: { value: new Color("#fffdf8") },
        uGold: { value: new Color("#b48a3c") },
        uGoldLight: { value: new Color("#ecd39a") },
        uStone: { value: new Color("#ffffff") },
      },
    });

    let points: Points | null = null;
    let disposed = false;

    const resize = () => {
      const { clientWidth: w, clientHeight: h } = host;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      // Pull back on tall, narrow screens so the subject stays in frame.
      const z = setup.camera.z;
      camera.position.z = camera.aspect < 0.6 ? z * (0.6 / camera.aspect) ** 0.6 : z;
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
    const tick = (now: number) => {
      raf = 0;
      if (!points) return;
      if (!start) start = now;
      const t = (now - start) / 1000;
      const u = material.uniforms;
      u.uTime.value = t;
      u.uIntro.value = Math.min(1, t / 2.6);
      u.uScan.value = t < 2.6 ? -10 : -2.6 + ((t - 2.6) % 7) * 0.9;
      // Earring: a slow pendulum that never quite repeats, and a gentle twist.
      u.uSwing.value = Math.sin(t * 1.7) * 0.14 + Math.sin(t * 0.63) * 0.06;
      u.uTwist.value = Math.sin(t * 0.8) * 0.9;

      const [rx, ry] = setup.rest;
      const [kx, ky] = setup.reach;
      const targetY = ry + Math.sin(t * 0.25) * ky * 0.4 + pointer.x * ky;
      const targetX = rx + pointer.y * kx;
      points.rotation.y += (targetY - points.rotation.y) * 0.04;
      points.rotation.x += (targetX - points.rotation.x) * 0.04;

      renderer.render(scene, camera);
      if (visible) raf = requestAnimationFrame(tick);
    };

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !raf && points && !reduceMotion) raf = requestAnimationFrame(tick);
    });

    setup
      .build(small ? 0.55 : 1)
      .then((geometry) => {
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
      points?.geometry.dispose();
      material.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [setup]);

  return <div ref={hostRef} className={className} aria-hidden="true" />;
}
