"use client";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useTheme } from "./theme";

export type Quality = "high" | "low";

const PAL = {
  dark: { a: "#8b6cff", b: "#5ee9ff", core: "#060a18", ring: "#a590ff", blend: THREE.AdditiveBlending },
  light: { a: "#5a3fe0", b: "#0b8aa6", core: "#e6eaff", ring: "#5a3fe0", blend: THREE.NormalBlending },
};
const R = 2; // globe radius

/** Fibonacci sphere: evenly distributed "pages". Edges join each page to its nearest neighbours ("internal links"). */
function buildGraph(n: number) {
  const pts: THREE.Vector3[] = [];
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < n; i++) {
    const y = 1 - (i / (n - 1)) * 2, r = Math.sqrt(1 - y * y), t = golden * i;
    pts.push(new THREE.Vector3(Math.cos(t) * r, y, Math.sin(t) * r).multiplyScalar(R * (1 + (Math.sin(i * 12.9898) * 0.5 + 0.5) * 0.035)));
  }
  const seen = new Set<number>(), seg: number[] = [];
  for (let i = 0; i < n; i++) {
    const near = pts.map((p, j) => [j, p.distanceToSquared(pts[i])] as const).filter(([j]) => j !== i).sort((a, b) => a[1] - b[1]).slice(0, 2);
    for (const [j] of near) {
      const k = i < j ? i * n + j : j * n + i;
      if (seen.has(k)) continue;
      seen.add(k); seg.push(pts[i].x, pts[i].y, pts[i].z, pts[j].x, pts[j].y, pts[j].z);
    }
  }
  const pos = new Float32Array(n * 3), seed = new Float32Array(n);
  pts.forEach((p, i) => { pos.set([p.x, p.y, p.z], i * 3); seed[i] = Math.abs((Math.sin(i * 78.233) * 43758.5453) % 1); });
  return { pos, seed, lines: new Float32Array(seg) };
}

const beaconGlsl = /* glsl */ `
uniform vec3 uBeacon;
float found(vec3 p){ return smoothstep(.87, .99, dot(normalize(p), normalize(uBeacon))); }
`;
const pointsVert = /* glsl */ `
${beaconGlsl}
attribute float aSeed; uniform float uTime, uSize, uPx; varying float vF, vFace;
void main(){
  float f = found(position);
  vec4 mv = modelViewMatrix * vec4(position, 1.);
  vF = f; vFace = smoothstep(-.25, .55, (normalMatrix * normalize(position)).z);
  float tw = .75 + .25 * sin(uTime * 1.4 + aSeed * 40.);
  gl_PointSize = uSize * uPx * (8.8 / -mv.z) * (1. + f * 2.6) * tw;
  gl_Position = projectionMatrix * mv;
}`;
const pointsFrag = /* glsl */ `
uniform vec3 uA, uB; varying float vF, vFace;
void main(){
  float r = length(gl_PointCoord - .5); if (r > .5) discard;
  float a = smoothstep(.5, .08, r);
  gl_FragColor = vec4(mix(uA, uB, vF), a * (.3 + .7 * vFace) * (.85 + .15 * vF));
}`;
const linesVert = /* glsl */ `
${beaconGlsl}
varying float vF, vFace;
void main(){
  vF = found(position);
  vFace = smoothstep(-.3, .5, (normalMatrix * normalize(position)).z);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
}`;
const linesFrag = /* glsl */ `
uniform vec3 uA, uB; varying float vF, vFace;
void main(){ gl_FragColor = vec4(mix(uA, uB, vF), (.2 + .7 * vF) * (.3 + .7 * vFace)); }`;
const coreVert = /* glsl */ `
varying vec3 vN, vV, vP;
void main(){ vP = position; vec4 mv = modelViewMatrix * vec4(position, 1.); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`;
const coreFrag = /* glsl */ `
${beaconGlsl}
uniform vec3 uCore, uA, uB; varying vec3 vN, vV, vP;
void main(){
  float fr = pow(1. - max(dot(normalize(vN), normalize(vV)), 0.), 2.6);
  float sweep = smoothstep(.55, 1., dot(normalize(vP), normalize(uBeacon)));
  vec3 col = uCore + uA * fr * .55 + uB * sweep * .2;
  gl_FragColor = vec4(col, 1.);
  #include <colorspace_fragment>
}`;

function Scene({ quality, onReady }: { quality: Quality; onReady?: () => void }) {
  const theme = useTheme();
  const group = useRef<THREE.Group>(null!), ringA = useRef<THREE.Mesh>(null!), ringB = useRef<THREE.Mesh>(null);
  const { pointer, gl } = useThree();
  const fine = useMemo(() => typeof matchMedia !== "undefined" && matchMedia("(pointer: fine)").matches, []);
  const low = quality === "low";
  const graph = useMemo(() => buildGraph(low ? 190 : 480), [low]);
  const beacon = useMemo(() => new THREE.Vector3(1, 0, 0), []);
  const shared = useMemo(() => ({ uBeacon: { value: beacon }, uA: { value: new THREE.Color(PAL.dark.a) }, uB: { value: new THREE.Color(PAL.dark.b) } }), [beacon]);
  const uniforms = useMemo(() => ({
    pts: { ...shared, uTime: { value: 0 }, uSize: { value: low ? 4.2 : 3.6 }, uPx: { value: Math.min(gl.getPixelRatio(), 2) } },
    lines: { ...shared },
    core: { ...shared, uCore: { value: new THREE.Color(PAL.dark.core) } },
  }), [shared, gl, low]);
  const geo = useMemo(() => {
    const p = new THREE.BufferGeometry();
    p.setAttribute("position", new THREE.BufferAttribute(graph.pos, 3));
    p.setAttribute("aSeed", new THREE.BufferAttribute(graph.seed, 1));
    const l = new THREE.BufferGeometry();
    l.setAttribute("position", new THREE.BufferAttribute(graph.lines, 3));
    return { p, l };
  }, [graph]);
  const tgt = useMemo(() => [new THREE.Color(), new THREE.Color(), new THREE.Color()], []);
  const state = useRef({ ox: 0, oy: 0, t: 0, ready: false });

  useEffect(() => () => { geo.p.dispose(); geo.l.dispose(); }, [geo]);

  useFrame((_, dt) => {
    const P = PAL[theme], s = state.current, k = Math.min(1, dt * 4);
    s.t += dt;
    tgt[0].set(P.a); tgt[1].set(P.b); tgt[2].set(P.core);
    shared.uA.value.lerp(tgt[0], k); shared.uB.value.lerp(tgt[1], k); uniforms.core.uCore.value.lerp(tgt[2], k);
    uniforms.pts.uTime.value = s.t;
    // Beacon: a slow search pattern over the surface (in globe space, so it sweeps the nodes as they rotate).
    const az = s.t * 0.62, lat = Math.sin(s.t * 0.37) * 0.75;
    beacon.set(Math.cos(az) * Math.cos(lat), Math.sin(lat), Math.sin(az) * Math.cos(lat));
    // Pointer only steers on mouse devices; touch gets the slow idle rotation.
    const tx = fine ? pointer.x * 0.5 : 0, ty = fine ? -pointer.y * 0.28 : 0;
    s.oy += (tx - s.oy) * Math.min(1, dt * 2.2); s.ox += (ty - s.ox) * Math.min(1, dt * 2.2);
    const g = group.current;
    g.rotation.y = s.t * 0.07 + s.oy; g.rotation.x = 0.28 + s.ox;
    ringA.current.rotation.z += dt * 0.22;
    if (ringB.current) ringB.current.rotation.z -= dt * 0.15;
    if (!s.ready) { s.ready = true; onReady?.(); }
  });

  const P = PAL[theme];
  return (
    <group ref={group}>
      <mesh><sphereGeometry args={[R * 0.985, low ? 40 : 72, low ? 28 : 48]} /><shaderMaterial args={[{ uniforms: uniforms.core, vertexShader: coreVert, fragmentShader: coreFrag }]} /></mesh>
      <lineSegments geometry={geo.l}><shaderMaterial args={[{ uniforms: uniforms.lines, vertexShader: linesVert, fragmentShader: linesFrag, transparent: true, depthWrite: false, blending: P.blend }]} /></lineSegments>
      <points geometry={geo.p}><shaderMaterial args={[{ uniforms: uniforms.pts, vertexShader: pointsVert, fragmentShader: pointsFrag, transparent: true, depthWrite: false, blending: P.blend }]} /></points>
      {/* The satellite is a child of the ring, so it orbits in the ring's plane as the ring turns. */}
      <mesh ref={ringA} rotation={[1.32, 0.2, 0]}>
        <torusGeometry args={[R * 1.36, 0.006, 6, low ? 120 : 200]} /><meshBasicMaterial color={P.ring} transparent opacity={0.5} />
        <mesh position={[R * 1.36, 0, 0]}><sphereGeometry args={[0.05, 12, 12]} /><meshBasicMaterial color={P.b} /></mesh>
      </mesh>
      {!low && <mesh ref={ringB} rotation={[0.55, 1.1, 0]}><torusGeometry args={[R * 1.55, 0.005, 6, 200]} /><meshBasicMaterial color={P.b} transparent opacity={0.3} /></mesh>}
    </group>
  );
}

export default function HeroScene({ frameloop, quality, onReady }: { frameloop: "always" | "demand" | "never"; quality: Quality; onReady?: () => void }) {
  return (
    <Canvas className="!pointer-events-none" camera={{ position: [0, 0, 8.8], fov: 40 }} dpr={quality === "low" ? 1 : [1, 1.75]} frameloop={frameloop}
      gl={{ antialias: quality === "high", alpha: true, powerPreference: quality === "high" ? "high-performance" : "default", stencil: false }}
      eventSource={typeof document !== "undefined" ? document.body : undefined} eventPrefix="client">
      <Scene quality={quality} onReady={onReady} />
    </Canvas>
  );
}
