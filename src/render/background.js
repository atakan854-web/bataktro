// @ts-check
/**
 * Kahvehane table: green felt with slow drifting smoke, a warm lamp from above and a vignette.
 * One full-screen shader plane behind everything.
 */
import * as THREE from 'three';
import { CAMERA_Z, FOV } from './scene.js';

const Z = -10;

const vertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  uniform float uTime;
  uniform vec2 uRes;
  varying vec2 vUv;

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
  }
  float fbm(vec2 p) {
    float v = 0.0, a = 0.5;
    for (int i = 0; i < 5; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; }
    return v;
  }

  void main() {
    vec2 p = (vUv - 0.5) * vec2(uRes.x / uRes.y, 1.0);
    float t = uTime * 0.035;

    vec2 q = vec2(fbm(p * 1.6 + t), fbm(p * 1.6 - t + 3.1));
    float smoke = fbm(p * 2.2 + q * 1.4 + vec2(0.0, t * 2.0));

    vec3 felt = vec3(0.10, 0.29, 0.21);
    vec3 feltDark = vec3(0.03, 0.10, 0.07);
    vec3 col = mix(feltDark, felt, smoothstep(0.15, 0.85, smoke));

    float lamp = smoothstep(1.1, 0.0, length(p - vec2(0.0, 0.48)));
    col += vec3(0.24, 0.16, 0.06) * lamp * 0.5;

    col *= smoothstep(1.3, 0.3, length(p * vec2(0.9, 1.0)));
    col += (hash(vUv * uRes) - 0.5) * 0.025; // felt grain

    gl_FragColor = vec4(col, 1.0);
  }
`;

/** @param {import('./scene.js').SceneContext} ctx */
export function createBackground(ctx) {
  const material = new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: { uTime: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) } },
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), material);
  mesh.position.z = Z;
  mesh.renderOrder = -1;
  ctx.scene.add(mesh);

  const fit = () => {
    const h = 2 * (CAMERA_Z - Z) * Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    mesh.scale.set(h * (ctx.width / ctx.height), h, 1);
    material.uniforms.uRes.value.set(ctx.width, ctx.height);
  };
  ctx.onResize.push(fit);
  fit();
  ctx.onFrame.push((t) => (material.uniforms.uTime.value = t));
}
