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
   BLOSSOM ARCH around the reception wall
   ========================================================= */
function blossomGeometry(){
  const petalsN = 5, parts = [];
  for(let k=0;k<petalsN;k++){
    const g = petalGeometry(.15, .13, 2, 3, 1.2);
    g.translate(0, .075, 0);
    g.rotateX(-.45);
    g.rotateZ(k/petalsN*Math.PI*2 + (Math.random()-.5)*.2);
    parts.push(g);
  }
  // manual merge
  let total = 0, idxTotal = 0; parts.forEach(g => { total += g.attributes.position.count; idxTotal += g.index.count; });
  const pos = new Float32Array(total*3), nor = new Float32Array(total*3), uv = new Float32Array(total*2), idx = new Uint32Array(idxTotal);
  let vo = 0, io = 0;
  parts.forEach(g => {
    pos.set(g.attributes.position.array, vo*3); nor.set(g.attributes.normal.array, vo*3); uv.set(g.attributes.uv.array, vo*2);
    const gi = g.index.array; for(let i=0;i<gi.length;i++) idx[io+i] = gi[i] + vo;
    vo += g.attributes.position.count; io += gi.length;
  });
  const m = new THREE.BufferGeometry();
  m.setAttribute('position', new THREE.BufferAttribute(pos,3)); m.setAttribute('normal', new THREE.BufferAttribute(nor,3)); m.setAttribute('uv', new THREE.BufferAttribute(uv,2));
  m.setIndex(new THREE.BufferAttribute(idx,1));
  return m;
}
const B = isSmall ? 460 : 950, L = isSmall ? 70 : 150;
const aGeo = new THREE.InstancedBufferGeometry().copy(blossomGeometry());
const lGeo = new THREE.InstancedBufferGeometry().copy(petalGeometry(.24, .11, 1, 3, .4));
aGeo.instanceCount = B; lGeo.instanceCount = L;
function archAttrs(geo, n, leaf){
  geo.setAttribute('aOff', new THREE.InstancedBufferAttribute(new Float32Array(n*3), 3));
  geo.setAttribute('aOrder', new THREE.InstancedBufferAttribute(new Float32Array(n), 1));
  const r = new Float32Array(n*4), c = new Float32Array(n*3);
  const leafC = [new THREE.Color('#3F6B45'), new THREE.Color('#5E8C55'), new THREE.Color('#2F5236')];
  const blossomC = ['#FBD3DE','#F7A8BF','#EF7C9F','#E0517C','#C93261','#FFF0F4','#F48FB1'].map(x=>new THREE.Color(x));
  for(let i=0;i<n;i++){
    for(let k=0;k<4;k++) r[i*4+k] = Math.random();
    (leaf ? leafC[i%3] : blossomC[Math.floor(Math.pow(Math.random(),1.15)*blossomC.length)]).toArray(c, i*3);
  }
  geo.setAttribute('aRand', new THREE.InstancedBufferAttribute(r, 4));
  geo.setAttribute('aCol', new THREE.InstancedBufferAttribute(c, 3));
}
archAttrs(aGeo, B, false); archAttrs(lGeo, L, true);

const gauss = () => (Math.random()+Math.random()+Math.random()-1.5)/1.5;
function layoutArch(){
  const wall = document.getElementById('wall').getBoundingClientRect();
  // wall rect at scroll 0 (the hero is pinned, so its top is stable)
  const top = wall.top + (window.scrollY || 0) * 0; // sticky: rect already in viewport space
  const [xl, yt] = toWorld(wall.left, wall.top), [xr, yb] = toWorld(wall.right, wall.bottom);
  const m = isSmall ? .18 : .38;
  const cx = (xl+xr)/2, hw = (xr-xl)/2 + m;
  const ys = yt - .1;                                   // where the curve springs
  const rv = clamp(visH/2 - ys - .78, .55, hw*.85);      // vertical radius of the crown
  const yBottom = -visH/2 - .4;
  const side = ys - yBottom, arc = Math.PI*(hw+rv)/2, total = side*2 + arc;
  const place = (geo, n, thick, zr) => {
    const off = geo.attributes.aOff.array, ord = geo.attributes.aOrder.array, rr = geo.attributes.aRand.array;
    for(let i=0;i<n;i++){
      // denser near the crown and the lower corners, like the real arch
      let s = Math.random()*total;
      let px, py, nx, ny;
      if(s < side){ px = cx - hw; py = yBottom + s; nx = -1; ny = 0; }
      else if(s < side + arc){
        const a = Math.PI - (s - side)/arc*Math.PI; px = cx + Math.cos(a)*hw; py = ys + Math.sin(a)*rv;
        nx = Math.cos(a)/hw; ny = Math.sin(a)/rv; const l = Math.hypot(nx,ny); nx/=l; ny/=l;
      } else { px = cx + hw; py = yBottom + (total - s); nx = 1; ny = 0; }
      const k = gauss()*thick*(.6 + rr[i*4]*.8) + thick*.25;
      off[i*3] = px + nx*k + (Math.random()-.5)*.08;
      off[i*3+1] = py + ny*k + (Math.random()-.5)*.08;
      off[i*3+2] = zr[0] + Math.random()*(zr[1]-zr[0]);
      ord[i] = Math.min(s, total - s)/(total/2);           // grows from both feet to the crown
    }
    geo.attributes.aOff.needsUpdate = true; geo.attributes.aOrder.needsUpdate = true;
  };
  place(aGeo, B, isSmall ? .22 : .32, [-.35, .45]);
  place(lGeo, L, isSmall ? .3 : .42, [-.55, 0]);
  aU.uCenter.value.set(cx, (ys+yt)/2);
}

const aU = { uTime:{value:0}, uGrow:{value:0}, uBurst:{value:0}, uMouse:pU.uMouse, uCenter:{value:new THREE.Vector2()}, uLight };
const archVert = (size) => `
  attribute vec3 aOff; attribute float aOrder; attribute vec4 aRand; attribute vec3 aCol;
  uniform float uTime, uGrow, uBurst; uniform vec3 uMouse; uniform vec2 uCenter;
  varying vec3 vN; varying vec2 vUv; varying vec3 vCol; varying float vAlpha;
  ${rotGLSL}
  void main(){
    float grow = smoothstep(aOrder - .08, aOrder + .04, uGrow*1.12 - aRand.z*.06);
    float s = ${size} * (.7 + aRand.y*.6) * grow;
    vec3 p = aOff;
    // breeze and cursor rustle
    p.x += sin(uTime*1.3 + aRand.x*30.)*.012;
    vec2 d = p.xy - uMouse.xy; float near = smoothstep(1.1, 0., length(d));
    p.xy += normalize(d + 1e-4) * near * .16 * (.5 + aRand.w);
    p.z += near*.2;
    // walk-through: blossoms scatter outward and toward you
    vec2 dir = normalize(p.xy - uCenter + 1e-4);
    p.xy += dir * uBurst * (1.5 + aRand.x*4.) * uBurst;
    p.z  += uBurst * (2. + aRand.y*7.);
    p.y  -= uBurst*uBurst*(1. + aRand.z*2.);
    vec3 a = vec3((aRand.x-.5)*1.4 + near*sin(uTime*6.+aRand.y*9.)*.5 + uBurst*aRand.y*9., (aRand.y-.5)*1.4 + uBurst*aRand.z*7., aRand.z*6.28 + uTime*.05);
    mat3 R = rot(a);
    vec3 pos = p + R*(position*s);
    vN = normalize(normalMatrix*(R*normal)); vUv = uv; vCol = aCol; vAlpha = s > .001 ? 1. : 0.;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.);
  }`;
const archMat = new THREE.ShaderMaterial({ uniforms: aU, vertexShader: archVert('1.0'), fragmentShader: petalFrag, side: THREE.DoubleSide });
const leafMat = new THREE.ShaderMaterial({ uniforms: aU, vertexShader: archVert('1.0'), fragmentShader: petalFrag, side: THREE.DoubleSide });
const arch = new THREE.Group();
const archMesh = new THREE.Mesh(aGeo, archMat), leafMesh = new THREE.Mesh(lGeo, leafMat);
archMesh.frustumCulled = leafMesh.frustumCulled = false;
arch.add(leafMesh, archMesh);
scene.add(arch);

/* =========================================================
   Resize, pointer
   ========================================================= */
function resize(){
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth/innerHeight; camera.updateProjectionMatrix();
  visH = 2*Math.tan(THREE.MathUtils.degToRad(17.5))*10; visW = visH*camera.aspect;
  pU.uField.value.set(visW*1.5, visH*1.7);
  layoutArch();
}
addEventListener('resize', () => { resize(); sizeInside(); ScrollTrigger.refresh(); });
resize();

const wordmark = document.getElementById('wordmark');
let mx = innerWidth/2, my = innerHeight/2;
let ptrQueued = false, wmRect = null;
addEventListener('pointermove', e => {
  mx = e.clientX; my = e.clientY;
  const [wx, wy] = toWorld(mx, my); pU.uMouse.value.set(wx, wy, 0);
  if(ptrQueued || heroP > .3) return; ptrQueued = true;
  requestAnimationFrame(paintWordmark);
}, { passive: true });
function paintWordmark(){
  ptrQueued = false;
  const r = wmRect || (wmRect = wordmark.getBoundingClientRect());
  wordmark.style.setProperty('--lx', ((mx - r.left)/r.width*100).toFixed(1)+'%');
  wordmark.style.setProperty('--ly', ((my - r.top)/r.height*100).toFixed(1)+'%');
  const sx = clamp((r.left + r.width/2 - mx)/innerWidth, -.5, .5)*10, sy = clamp((r.top + r.height/2 - my)/innerHeight, -.5, .5)*10 + 3;
  wordmark.style.setProperty('--sx', sx.toFixed(1)+'px'); wordmark.style.setProperty('--sy', sy.toFixed(1)+'px');
}
addEventListener('resize', () => { wmRect = null; });
addEventListener('pointerleave', () => pU.uMouse.value.set(99,99,0));

/* =========================================================
   Opening sequence
   ========================================================= */
const intro = document.getElementById('intro');
const tagline = document.getElementById('tagline');
lenis.stop(); scrollTo(0,0);
const tl = gsap.timeline({ paused: true, onComplete: () => lenis.start() });
tl.to(pU.uGather, { value: 1, duration: 3, ease: 'power2.inOut' }, 0)
  .add(() => intro.classList.add('show-name'), 1.9)
  .to(pU.uBlow, { value: 1, duration: 2.6, ease: 'power2.inOut' }, 4.1)
  .add(() => { intro.classList.remove('show-name'); document.body.classList.remove('is-intro'); }, 4.4)
  .to(aU.uGrow, { value: 1, duration: 2.6, ease: 'power2.out' }, 4.6)
  .fromTo(tagline, { '--write': '0%' }, { '--write': '106%', duration: 2.2, ease: 'none' }, 6)
  .fromTo(pU.uGust, { value: 0 }, { value: 1, duration: 1.2, yoyo: true, repeat: 1, ease: 'sine.inOut' }, 4.4);
function skip(){ tl.progress(1); intro.classList.remove('show-name'); document.body.classList.remove('is-intro'); lenis.start(); }
document.getElementById('skip').addEventListener('click', skip);
addEventListener('keydown', e => { if(document.body.classList.contains('is-intro') && (e.key === 'Escape' || e.key === 'Enter')) skip(); });
if(reduce){ skip(); } else { requestAnimationFrame(() => tl.play()); }

/* =========================================================
   Scroll story
   ========================================================= */
const stepIn = document.getElementById('stepIn'), hero = document.getElementById('hero'), wall = document.getElementById('wall'), heroFoot = document.querySelector('.hero-foot'), hint = document.getElementById('hint'), nav = document.getElementById('nav');
let heroP = 0;
ScrollTrigger.create({ trigger: hero, start: 'top top', end: 'bottom bottom', scrub: true,
  onUpdate: s => { heroP = s.progress; } });

// horizontal walk through real photos
const inside = document.getElementById('inside'), track = document.getElementById('track');
const frames = [...track.querySelectorAll('.arch-frame')];
let frameCentres = [], trackMax = 0;
function sizeInside(){
  inside.style.height = (track.scrollWidth - innerWidth + innerHeight) + 'px';
  trackMax = track.scrollWidth - innerWidth;
  const t0 = track.getBoundingClientRect().left;
  frameCentres = frames.map(f => { const r = f.getBoundingClientRect(); return r.left - t0 + r.width/2; });
}
sizeInside(); addEventListener('load', () => { sizeInside(); ScrollTrigger.refresh(); });
ScrollTrigger.create({ trigger: inside, start: 'top top', end: 'bottom bottom', scrub: true,
  onUpdate: s => {
    const x = -s.progress*trackMax;
    track.style.transform = `translate3d(${x.toFixed(1)}px,0,0)`;
    frames.forEach((f, i) => {
      const c = (frameCentres[i] + x)/innerWidth - .5;
      if(c > -1.2 && c < 1.2) f.style.setProperty('--px', (-8 - c*14).toFixed(2) + '%');
    });
  } });

// portrait draws itself
const lines = [...document.querySelectorAll('#portrait .ln:not(.dot)')];
lines.forEach(l => { const len = l.getTotalLength(); l.style.strokeDasharray = len; l.style.strokeDashoffset = len; l.dataset.len = len; });
ScrollTrigger.create({ trigger: '#signature', start: 'top 80%', end: 'center 45%', scrub: true,
  onUpdate: s => lines.forEach((l, i) => {
    const local = clamp(s.progress*1.25 - i*.06);
    l.style.strokeDashoffset = l.dataset.len * (1 - local);
  }) });

/* =========================================================
   Menu: services only. Prices stay private and appear in booking,
   once someone picks a service (salon's request).
   ========================================================= */
const MENU = [
  { tab:'Women\'s hair', img:'../images/woman-hair.jpg', note:'The Diva Edit: cuts, spa, styling and care.', items:['Signature style cut','Princess hair cut','Style maintenance cut','Wash and hydrate therapy','Relaxation therapy','Hair spa: Enrich, Schwarzkopf, Elements','Ironing, curls, hair do and blow dry'] },
  { tab:'Colour', img:'../images/woman-hair.jpg', note:'Signature colour experience and hair treatments.', items:['Global colour','Highlights','Balayage and ombre','Root touch-up: Wella, L\'Oréal','Keratin, smoothening and kera smooth','Hair botox'] },
  { tab:'Men', img:'../images/men-fade.jpg', note:'Signature Style cuts, beards and trimming.', items:['Signature style cut','Beard or shave','Beard colour','Head massage','Body trimming: front, back, arms, legs, full body','Waxing: Royal Skin Smoothing'] },
  { tab:'Skin', img:'../images/woman-skin.jpg', note:'Cleanups, facials, bleach and D-Tan, for women and men.', items:['Cleanups: Lotus, O3+, VLCC, Nature Essence','Facials: Kanpeki, Hydra, Age Lock, O2C2, Ozone, Korean glass','Bleach and D-Tan: Oxy, O3+, Sara','Full body bleach, D-Tan and polishing','Back clean-up and arms polishing'] },
  { tab:'Wax and threading', img:'../images/facial.jpg', note:'Skin Smooth Wax Rituals in sugar or Rica wax.', items:['Face, brows and upper lip','Arms, legs, back and belly','Full body wax','Brazilian bikini wax','Threading: eyebrows, forehead, full face'] },
  { tab:'Nails', img:'../images/nails.jpg', note:'Signature Head and Foot Therapy and the Nail Lounge.', items:['Basic, advance and luxury pedicure','Basic, advance and luxury manicure','Acrylic extensions','Bridal nails','Polish change and removal'] },
  { tab:'Makeup', img:'../images/bride-red.jpg', note:'Glam Artistry for parties and weddings.', items:['Party makeup','HD makeup','Signature HD makeup'] },
];
const tabs = document.getElementById('menuTabs'), list = document.getElementById('menuList'), img = document.getElementById('menuImg');
MENU.forEach((m, i) => {
  const b = document.createElement('button'); b.className = 'menu-tab'; b.role = 'tab'; b.textContent = m.tab;
  b.addEventListener('click', () => showMenu(i)); tabs.appendChild(b);
});
function showMenu(i){
  const m = MENU[i];
  [...tabs.children].forEach((b, j) => b.setAttribute('aria-selected', i === j));
  img.classList.add('swap');
  setTimeout(() => { img.src = m.img; img.alt = m.tab + ' at Trimy Tomees'; img.onload = () => img.classList.remove('swap'); }, 250);
  list.innerHTML = `<div class="fadein"><h3>${m.tab}</h3><p class="note">${m.note}</p><ul class="names">${m.items.map(a => `<li>${a}</li>`).join('')}</ul>
    <a class="btn" href="book.html">Choose services and see prices</a></div>`;
}
showMenu(0);

/* =========================================================
   Paper rose wall: hand-drawn rose generator, light follows the cursor
   ========================================================= */
const svgNS = 'http://www.w3.org/2000/svg';
const roseWall = document.getElementById('rosewall'), roseGroup = document.getElementById('roseGroup'), sun = document.getElementById('sun');
roseWall.setAttribute('viewBox', '0 0 1600 1000');
const defs = roseWall.querySelector('defs');
const base = document.createElementNS(svgNS, 'rect'); base.setAttribute('width', 1600); base.setAttribute('height', 1000); base.setAttribute('fill', '#9a9a9a');
roseGroup.appendChild(base);
let gid = 0;
function rose(cx, cy, R, seed){
  const rings = 5;
  for(let k=0;k<rings;k++){
    const rk = R*(1 - k*.19), n = 5 + (k%2), off = seed + k*.7;
    const grad = document.createElementNS(svgNS, 'radialGradient');
    grad.id = 'rg' + (gid++); grad.setAttribute('gradientUnits','userSpaceOnUse');
    grad.setAttribute('cx', cx); grad.setAttribute('cy', cy); grad.setAttribute('r', rk*1.1);
    grad.innerHTML = `<stop offset="${.15 + k*.05}" stop-color="#6e6e6e"/><stop offset="1" stop-color="#ffffff"/>`;
    defs.appendChild(grad);
    for(let j=0;j<n;j++){
      const a = off + j/n*Math.PI*2, span = Math.PI*2/n*1.25;
      const P = (ang, r) => `${(cx + Math.cos(ang)*r).toFixed(1)} ${(cy + Math.sin(ang)*r).toFixed(1)}`;
      const d = `M${P(a, rk*.25)} C${P(a - .15, rk*.95)} ${P(a + span*.25, rk*1.12)} ${P(a + span*.5, rk*1.02)} C${P(a + span*.75, rk*1.12)} ${P(a + span + .15, rk*.95)} ${P(a + span, rk*.25)} Z`;
      const path = document.createElementNS(svgNS, 'path');
      path.setAttribute('d', d); path.setAttribute('fill', `url(#${grad.id})`); path.setAttribute('stroke', '#808080'); path.setAttribute('stroke-width', 1.6);
      roseGroup.appendChild(path);
    }
  }
  const bud = document.createElementNS(svgNS, 'path');
  const r0 = R*.2;
  bud.setAttribute('d', `M${cx - r0} ${cy} C${cx - r0} ${cy - r0*1.3} ${cx + r0*1.2} ${cy - r0*1.1} ${cx + r0*.6} ${cy + r0*.2} C${cx + r0*.2} ${cy + r0*.9} ${cx - r0*.8} ${cy + r0*.6} ${cx - r0*.2} ${cy - r0*.2}`);
  bud.setAttribute('fill', 'none'); bud.setAttribute('stroke', '#707070'); bud.setAttribute('stroke-width', 3);
  roseGroup.appendChild(bud);
}
// a stem-and-leaf line, like the embossed wall
function stem(x1, y1, x2, y2){
  const s = document.createElementNS(svgNS, 'path');
  s.setAttribute('d', `M${x1} ${y1} Q${(x1+x2)/2 + 80} ${(y1+y2)/2} ${x2} ${y2}`);
  s.setAttribute('fill', 'none'); s.setAttribute('stroke', '#c8c8c8'); s.setAttribute('stroke-width', 6); s.setAttribute('stroke-linecap','round');
  roseGroup.appendChild(s);
}
[[260,220,170,0],[520,640,230,1.3],[150,820,120,2.1],[900,180,140,.5],[1180,520,250,2.7],[1450,170,120,1.1],[1480,860,180,.2],[760,930,110,1.9],[90,470,90,2.4],[1020,820,90,.9]]
  .forEach(([x,y,r,s], i) => { if(i % 3 === 0) stem(x, y + r, x - 60, y + r + 200); rose(x, y, r, s); });
/* Pre-light the wall from four directions once (the SVG lighting filter is too heavy
   to run live), then blend the four bitmaps by cursor or scroll. Blending opacity is
   handled by the compositor, so it costs almost nothing per frame. */
const rosesSec = document.getElementById('roses');
const LIGHTS = [225, 315, 45, 135];             // from top-left, top-right, bottom-right, bottom-left
const litImgs = [];
function renderLit(az){
  return new Promise(res => {
    sun.setAttribute('azimuth', az); sun.setAttribute('elevation', 58);
    const xml = new XMLSerializer().serializeToString(roseWall)
      .replace('<svg', '<svg width="1600" height="1000"');
    const src = new Image();
    src.onload = () => {
      const w = isSmall ? 900 : 1600, h = w*1000/1600, cv = document.createElement('canvas');
      cv.width = w; cv.height = h;
      try { cv.getContext('2d').drawImage(src, 0, 0, w, h); cv.toBlob(b => res(b ? URL.createObjectURL(b) : src.src), 'image/jpeg', .86); }
      catch(e){ res(src.src); }
    };
    src.onerror = () => res(null);
    src.src = URL.createObjectURL(new Blob([xml], { type: 'image/svg+xml' }));
  });
}
const idle = cb => ('requestIdleCallback' in window) ? requestIdleCallback(cb, { timeout: 1500 }) : setTimeout(cb, 200);
async function buildLit(){
  for(let k=0;k<LIGHTS.length;k++){
    await new Promise(r => idle(r));
    const url = await renderLit(LIGHTS[k]);
    if(!url){ roseWall.style.visibility = 'visible'; return; }   // fall back to the live SVG
    const im = new Image(); im.className = 'rose-lit' + (k === 0 ? ' base' : ''); im.alt = ''; im.decoding = 'async'; im.src = url;
    await Promise.race([im.decode().catch(() => {}), new Promise(r => setTimeout(r, 1200))]);
    rosesSec.insertBefore(im, rosesSec.querySelector('.roses-copy'));
    litImgs.push(im);
  }
  roseGroup.parentNode.remove();                       // drop the live filtered SVG for good
  setLight(200);
}
// stack weights -> per-layer opacities so the four layers mix to the right blend
function setLight(deg){
  if(litImgs.length < 4) return;
  const w = LIGHTS.map(a => { const d = Math.cos((deg - a)*Math.PI/180); return d > 0 ? d*d : 0; });
  const sum = w.reduce((a,b) => a+b, 0) || 1; for(let i=0;i<4;i++) w[i] /= sum;
  let rest = 1;
  for(let i=3;i>=1;i--){ const o = rest > 1e-3 ? clamp(w[i]/rest) : 0; litImgs[i].style.opacity = o.toFixed(3); rest -= w[i]; }
}
// light follows the cursor on laptops, and turns with scroll on phones
let roseQueued = false, roseEv = null;
rosesSec.addEventListener('pointermove', e => {
  roseEv = e; if(roseQueued) return; roseQueued = true;
  requestAnimationFrame(() => {
    roseQueued = false;
    const r = rosesSec.getBoundingClientRect();
    setLight(Math.atan2(roseEv.clientY - (r.top + r.height/2), roseEv.clientX - (r.left + r.width/2))*180/Math.PI);
  });
});
if(matchMedia('(hover: none)').matches){
  ScrollTrigger.create({ trigger: rosesSec, start: 'top bottom', end: 'bottom top', onUpdate: s => setLight(180 + s.progress*180) });
}
let litStarted = false;
const startLit = () => { if(!litStarted){ litStarted = true; buildLit().catch(() => { roseWall.style.visibility = 'visible'; }); } };
addEventListener('load', () => setTimeout(startLit, 2500));
ScrollTrigger.create({ trigger: rosesSec, start: 'top 250%', once: true, onEnter: startLit });

/* =========================================================
   Render loop
   ========================================================= */
const clock = new THREE.Clock();
const last = {};
const setStyle = (el, key, prop, val) => { if(last[key] !== val){ last[key] = val; el.style[prop] = val; } };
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
  adapt(performance.now());
  const t = clock.getElapsedTime();
  pU.uTime.value = t; aU.uTime.value = t;
  pU.uScroll.value = window.scrollY;

  // walk through the arch: the arch comes toward you, the wall grows to match
  const z = smooth(0, 1, heroP) * 7.2;
  arch.position.z = z;
  const scale = 10/(10 - z);
  setStyle(wall, 'wt', 'transform', `scale(${scale.toFixed(4)})`);
  setStyle(wall, 'wo', 'opacity', (1 - smooth(.42, .72, heroP)).toFixed(3));
  const fo = (1 - smooth(.04, .2, heroP)).toFixed(3);
  setStyle(heroFoot, 'fo', 'opacity', fo); setStyle(hint, 'ho', 'opacity', fo);
  aU.uBurst.value = smooth(.45, 1, heroP);
  arch.visible = heroP < .995;
  pU.uDensity.value = .38 - smooth(.6, 1, heroP)*.31;
  // once the petals have finished blowing away, only submit the visible ones
  pGeo.instanceCount = pU.uBlow.value >= 1 ? Math.ceil(N*pU.uDensity.value) : N;
  const solid = heroP > .98; if(last.nav !== solid){ last.nav = solid; nav.classList.toggle('solid', solid); }
  const si = smooth(.66, .86, heroP) * (1 - smooth(.96, 1, heroP));
  setStyle(stepIn, 'so', 'opacity', si.toFixed(3)); setStyle(stepIn, 'st', 'transform', `translateY(-50%) scale(${(.92 + si*.08).toFixed(3)})`);

  // petals belong to the top section only: fade out as you step inside, then stop drawing
  const glOp = 1 - smooth(.8, .97, heroP);
  setStyle(canvas, 'go', 'opacity', glOp.toFixed(3));
  const show = glOp > .001;
  if(last.glv !== show){ last.glv = show; canvas.style.visibility = show ? 'visible' : 'hidden'; }
  if(show) renderer.render(scene, camera);
}
gsap.ticker.add(frame);
