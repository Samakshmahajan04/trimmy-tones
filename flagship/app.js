import * as THREE from '../vendor/three.module.min.js';
import { T1, T2 } from './monogram.js?v=4';

const WHATSAPP = '916005961356'; // salon's number from the rate card
const gsap = window.gsap, ScrollTrigger = window.ScrollTrigger;
gsap.registerPlugin(ScrollTrigger);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const isSmall = Math.min(innerWidth, innerHeight) < 700;

/* ---------- small helpers ---------- */
document.getElementById('t1').setAttribute('d', T1);
document.getElementById('t2').setAttribute('d', T2);
document.querySelectorAll('[data-wa]').forEach(a => a.href = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(a.dataset.wa)}`);
const clamp = (v, a=0, b=1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v-a)/(b-a)); return t*t*(3-2*t); };

/* ---------- smooth scroll ---------- */
const lenis = new window.Lenis({ lerp: .09, smoothWheel: true });
lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add(t => lenis.raf(t*1000));
gsap.ticker.lagSmoothing(0);
window.ttLenis = lenis;   // shared with magazine.js

/* =========================================================
   THREE: renderer, camera
   ========================================================= */
const canvas = document.getElementById('gl');
const MAX_DPR = Math.min(devicePixelRatio, isSmall ? 1.5 : 1.5);
let dpr = MAX_DPR;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: devicePixelRatio < 1.5, alpha: true, powerPreference: 'high-performance', stencil: false });
renderer.setPixelRatio(dpr);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(35, innerWidth/innerHeight, .1, 60);
camera.position.z = 10;
let visH = 2*Math.tan(THREE.MathUtils.degToRad(17.5))*10, visW = visH*camera.aspect;
const toWorld = (px, py) => [ (px - innerWidth/2) * visH/innerHeight, -(py - innerHeight/2) * visH/innerHeight ];

/* curved, tapered petal, centred on its middle; lies in XY, cupped in Z */
function petalGeometry(len, wid, segX=3, segY=5, cup=.9){
  const g = new THREE.PlaneGeometry(wid, len, segX, segY);
  const p = g.attributes.position;
  for(let i=0;i<p.count;i++){
    const x = p.getX(i), y = p.getY(i), t = Math.min(1, Math.max(0, y/len + .5));
    const w = Math.sin(Math.pow(t,.75)*Math.PI)*(1 - t*.15) + .05;   // rounded tip, narrow base
    const notch = t > .9 ? (1 - Math.abs(x/(wid*.5)))*.06*len*(t-.9)*10 : 0; // tiny heart notch at tip
    const nx = x*w;
    p.setXYZ(i, nx, y - notch, nx*nx*cup/wid + Math.sin(t*Math.PI)*.12*len);
  }
  g.computeVertexNormals();
  return g;
}

/* shared lighting for petals: soft diffuse + back-light glow + pale edges */
const petalFrag = `
  varying vec3 vN; varying vec2 vUv; varying vec3 vCol; varying float vAlpha;
  uniform vec3 uLight;
  void main(){
    if(vAlpha < .01) discard;
    vec3 n = normalize(vN); if(!gl_FrontFacing) n = -n;
    float diff = max(dot(n, uLight), 0.);
    float back = pow(max(dot(-n, uLight), 0.), 1.5);
    vec3 col = vCol;
    col *= mix(.78, 1.08, smoothstep(0., .55, vUv.y));                 // darker at the base
    col = mix(col, vec3(1., .96, .97), smoothstep(.55, 1., abs(vUv.x-.5)*2.)*.25); // paler edges
    vec3 lit = col*(.55 + diff*.55) + col*back*.45 + vec3(1.,.9,.92)*pow(diff, 12.)*.18;
    gl_FragColor = vec4(lit, vAlpha);
  }`;
const rotGLSL = `
  mat3 rot(vec3 a){
    float cx=cos(a.x), sx=sin(a.x), cy=cos(a.y), sy=sin(a.y), cz=cos(a.z), sz=sin(a.z);
    return mat3(cy*cz, cy*sz, -sy,  sx*sy*cz - cx*sz, sx*sy*sz + cx*cz, sx*cy,  cx*sy*cz + sx*sz, cx*sy*sz - sx*cz, cx*cy);
  }`;
const uLight = { value: new THREE.Vector3(.3, .6, .75).normalize() };

/* =========================================================
   PETALS: swirl -> monogram -> blown into a falling field
   ========================================================= */
const N = isSmall ? 560 : 1150;
const pGeo = new THREE.InstancedBufferGeometry().copy(petalGeometry(.26, .21));
pGeo.instanceCount = N;
const aSwirl = new Float32Array(N*3), aLogo = new Float32Array(N*3), aField = new Float32Array(N*3), aRand = new Float32Array(N*4), aCol = new Float32Array(N*3);
const PALETTE = ['#F9CBD7','#F4A9BE','#EC7FA2','#E2577F','#C8325E','#FBE3EA','#F7B6C8'].map(c => new THREE.Color(c));
const pick = () => PALETTE[Math.floor(Math.pow(Math.random(), 1.3)*PALETTE.length)];

function sampleLogo(){
  const c = document.createElement('canvas').getContext('2d');
  const p1 = new Path2D(T1), p2 = new Path2D(T2);
  const logoW = Math.min(visW*.62, 3.7), s = logoW/400, lift = isSmall ? .5 : .35;
  for(let i=0;i<N;i++){
    let x, y, tries = 0;
    do { x = 30 + Math.random()*320; y = 18 + Math.random()*272; tries++; }
    while(!(c.isPointInPath(p1, x, y) || c.isPointInPath(p2, x, y)) && tries < 200);
    aLogo[i*3] = (x - 200)*s; aLogo[i*3+1] = -(y - 150)*s + lift; aLogo[i*3+2] = (Math.random()-.5)*.25;
  }
}
for(let i=0;i<N;i++){
  aSwirl[i*3] = 2.2 + Math.random()*6;            // radius
  aSwirl[i*3+1] = Math.random()*Math.PI*2;         // angle
  aSwirl[i*3+2] = (Math.random()-.5)*7;            // height
  aField[i*3] = (Math.random()-.5);                // normalised, scaled in shader
  aField[i*3+1] = Math.random();
  aField[i*3+2] = -5 + Math.random()*5.5;
  for(let k=0;k<3;k++) aRand[i*4+k] = Math.random();
  aRand[i*4+3] = (i + .5)/N;   // ordered: lets us draw only the first K petals
  pick().toArray(aCol, i*3);
}
sampleLogo();
pGeo.setAttribute('aSwirl', new THREE.InstancedBufferAttribute(aSwirl, 3));
pGeo.setAttribute('aLogo', new THREE.InstancedBufferAttribute(aLogo, 3));
pGeo.setAttribute('aField', new THREE.InstancedBufferAttribute(aField, 3));
pGeo.setAttribute('aRand', new THREE.InstancedBufferAttribute(aRand, 4));
pGeo.setAttribute('aCol', new THREE.InstancedBufferAttribute(aCol, 3));

const pU = {
  uTime:{value:0}, uGather:{value:0}, uBlow:{value:0}, uDensity:{value:.38}, uScroll:{value:0},
  uField:{value:new THREE.Vector2(visW*1.5, visH*1.6)}, uMouse:{value:new THREE.Vector3(99,99,0)}, uGust:{value:0}, uLight
};
const pMat = new THREE.ShaderMaterial({
  uniforms: pU, side: THREE.DoubleSide, transparent: true, depthWrite: true,
  vertexShader: `
    attribute vec3 aSwirl; attribute vec3 aLogo; attribute vec3 aField; attribute vec4 aRand; attribute vec3 aCol;
    uniform float uTime, uGather, uBlow, uDensity, uScroll, uGust; uniform vec2 uField; uniform vec3 uMouse;
    varying vec3 vN; varying vec2 vUv; varying vec3 vCol; varying float vAlpha;
    ${rotGLSL}
    vec3 bez(vec3 a, vec3 b, vec3 c, float t){ return mix(mix(a,b,t), mix(b,c,t), t); }
    void main(){
      float t = uTime;
      // 1. vortex
      float r = aSwirl.x, ang = aSwirl.y + t*(.35 + aRand.x*.5)*(2.6/(r*.35+1.));
      vec3 swirl = vec3(cos(ang)*r, aSwirl.z*.7 + sin(t*.8 + aRand.y*6.)*.4, sin(ang)*r*.55 - 1.5);
      // 2. monogram (staggered arrival, gentle breathing)
      float g = smoothstep(0., 1., clamp(uGather*1.7 - aRand.w*.7, 0., 1.));
      vec3 logo = aLogo + vec3(0., sin(t*1.3 + aLogo.x*2.)*.015, 0.);
      vec3 p = mix(swirl, logo, g);
      // 3. falling field (loops forever, drifts with scroll)
      vec3 f = vec3(aField.x*uField.x, 0., aField.z);
      f.y = mod(aField.y*uField.y - t*(.22 + aRand.z*.3) - uScroll*(.0016 + aRand.w*.0012), uField.y) - uField.y*.5;
      f.x += sin(t*.45 + aRand.x*20.)*.55 + uGust*(1.5 + aRand.y*2.)*smoothstep(-6., 6., f.x+3.);
      f.z += cos(t*.35 + aRand.y*12.)*.35;
      // gust sweeps left to right across the monogram
      float b = smoothstep(0., 1., clamp(uBlow*1.6 - (aLogo.x + 2.)/4.*.6, 0., 1.));
      vec3 mid = aLogo + vec3(2.5 + aRand.x*4., 1. + aRand.y*2.5, 1. + aRand.z*3.);
      p = mix(p, bez(aLogo, mid, f, b), step(.0001, uBlow));
      // cursor wind
      vec2 d = p.xy - uMouse.xy; float dl = length(d);
      p.xy += normalize(d + 1e-4) * smoothstep(1.4, 0., dl) * .9 * b;
      p.z  += smoothstep(1.4, 0., dl) * .6 * b;
      // tumble: calm while forming the logo, free when falling
      float calm = g*(1. - b);
      vec3 a = vec3(aRand.x*6.28 + t*(.6+aRand.z), aRand.y*6.28 + t*(.4+aRand.w*.8), 0.) * (1. - calm*.88);
      a.z = aRand.z*6.28 + t*.3*(1.-calm);
      float sc = mix(.78, .82, b) * (.6 + aRand.y*.6);
      sc *= step(aRand.w, mix(1., uDensity, b));           // thin out after the hero
      mat3 R = rot(a);
      vec3 pos = p + R*(position*sc);
      vN = normalize(normalMatrix * (R*normal)); vUv = uv; vCol = aCol;
      vAlpha = sc > 0. ? 1. : 0.;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.);
    }`,
  fragmentShader: petalFrag
});
const petals = new THREE.Mesh(pGeo, pMat);
petals.frustumCulled = false;
scene.add(petals);

/* =========================================================
   Resize, pointer
   ========================================================= */
function resize(){
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth/innerHeight; camera.updateProjectionMatrix();
  visH = 2*Math.tan(THREE.MathUtils.degToRad(17.5))*10; visW = visH*camera.aspect;
  pU.uField.value.set(visW*1.5, visH*1.7);
}
addEventListener('resize', () => { resize(); ScrollTrigger.refresh(); });
resize();
addEventListener('pointermove', e => { const [wx, wy] = toWorld(e.clientX, e.clientY); pU.uMouse.value.set(wx, wy, 0); }, { passive: true });
addEventListener('pointerleave', () => pU.uMouse.value.set(99,99,0));

/* =========================================================
   Opening sequence: petals form TT, the name appears, the petals
   blow away and the magazine cover is underneath.
   ========================================================= */
const intro = document.getElementById('intro');
let glOn = true;
function introDone(){
  window.ttIntroDone = true;
  dispatchEvent(new Event('tt:intro-done'));
}
function endGL(){ glOn = false; canvas.style.visibility = 'hidden'; }
lenis.stop(); scrollTo(0,0);
const tl = gsap.timeline({ paused: true, onComplete: () => { endGL(); lenis.start(); ScrollTrigger.refresh(); } });
tl.to(pU.uGather, { value: 1, duration: 3, ease: 'power2.inOut' }, 0)
  .add(() => intro.classList.add('show-name'), 1.9)
  .to(pU.uBlow, { value: 1, duration: 2.6, ease: 'power2.inOut' }, 4.1)
  .add(() => { intro.classList.remove('show-name'); document.body.classList.remove('is-intro'); introDone(); }, 4.4)
  .fromTo(pU.uGust, { value: 0 }, { value: 1, duration: 1.2, yoyo: true, repeat: 1, ease: 'sine.inOut' }, 4.4)
  .to(canvas, { opacity: 0, duration: 1.3, ease: 'power1.in' }, 5.6);
function skip(){ tl.progress(1); intro.classList.remove('show-name'); document.body.classList.remove('is-intro'); endGL(); lenis.start(); if(!window.ttIntroDone) introDone(); }
document.getElementById('skip').addEventListener('click', skip);
addEventListener('keydown', e => { if(document.body.classList.contains('is-intro') && (e.key === 'Escape' || e.key === 'Enter')) skip(); });
if(reduce){ skip(); } else { requestAnimationFrame(() => tl.play()); }

/* =========================================================
   Render loop (only while the intro petals are on screen)
   ========================================================= */
const clock = new THREE.Clock();
let ftSum = 0, ftN = 0, good = 0, prevT = performance.now();
function adapt(now){
  const dt = now - prevT; prevT = now;
  if(dt > 200 || document.hidden) return;          // ignore tab switches
  ftSum += dt; ftN++;
  if(ftN < 45) return;
  const avg = ftSum/ftN; ftSum = 0; ftN = 0;
  if(avg > 19 && dpr > .6){ dpr = Math.max(.6, +(dpr - .2).toFixed(2)); renderer.setPixelRatio(dpr); renderer.setSize(innerWidth, innerHeight, false); good = 0; }
  else if(avg < 15.5 && dpr < MAX_DPR && ++good > 4){ dpr = Math.min(MAX_DPR, +(dpr + .1).toFixed(2)); renderer.setPixelRatio(dpr); renderer.setSize(innerWidth, innerHeight, false); good = 0; }
}
function frame(){
  if(!glOn) return;
  adapt(performance.now());
  pU.uTime.value = clock.getElapsedTime();
  pU.uScroll.value = window.scrollY;
  renderer.render(scene, camera);
}
gsap.ticker.add(frame);
