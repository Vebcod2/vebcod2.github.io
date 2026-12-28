import * as T from './three.module.min.js';

const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
const rnd = (s => () => (s = (s*16807) % 2147483647) / 2147483647)(7);

/* ---------- спільне ---------- */
function canvasTex(w, h, draw){
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
}
// оточення для відблисків: біла кімната з вікнами
function envMap(renderer){
  const s = new T.Scene(); s.background = new T.Color('#b9b2aa');
  const add = (c, k, x, y, z, w, h, d) => { const m = new T.Mesh(new T.BoxGeometry(w,h,d), new T.MeshBasicMaterial({color: new T.Color(c).multiplyScalar(k)})); m.position.set(x,y,z); s.add(m); };
  add('#ffffff', 7, -6, 3, 2, .2, 5, 4); add('#fff1dc', 4, 6, 2, 3, .2, 4, 3); add('#ffffff', 5, 0, 7, 0, 7, .2, 7);
  add('#5a4a40', 1, 0, -5, 0, 14, .2, 14); add('#3a3330', 1, 2, 1, -7, 5, 5, .2);
  const p = new T.PMREMGenerator(renderer), t = p.fromScene(s, .03).texture; p.dispose(); return t;
}
// сцена з власним canvas: малюється, лише коли її видно; тягнути можна мишкою й пальцем
function stage(el, {fov, build, frame, fit}){
  const r = new T.WebGLRenderer({antialias: true, alpha: true});
  r.setPixelRatio(Math.min(devicePixelRatio, 2));
  r.toneMapping = T.ACESFilmicToneMapping;
  r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap;
  el.append(r.domElement);
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(fov, 1, .1, 100);
  scene.environment = envMap(r);
  const S = {scene, cam, r, yaw: 0, tx: 0, t: 0, seen: false, drag: null, scroll: 0, w: 1, h: 1};
  Object.assign(S, build(S));
  const draw = dt => { S.t += dt; S.yaw += (S.tx - S.yaw) * (still ? 1 : Math.min(1, dt*7)); frame(S, dt); r.render(scene, cam); };
  let last = 0, id = 0;
  const loop = n => { draw(Math.min(.05, (n-last)/1000)); last = n; id = S.seen ? requestAnimationFrame(loop) : 0; };
  S.kick = () => { if (still) requestAnimationFrame(() => draw(.016)); };
  const visObserver = new IntersectionObserver(([e]) => { S.seen = e.isIntersecting && !still; if (e.isIntersecting) S.kick(); if (S.seen && !id){ last = performance.now(); id = requestAnimationFrame(loop); } });
  visObserver.observe(el);
  const sizeObserver = new ResizeObserver(() => {
    S.w = el.clientWidth; S.h = el.clientHeight; if (!S.w || !S.h) return;
    r.setSize(S.w, S.h, false); cam.aspect = S.w/S.h; fit(S); cam.updateProjectionMatrix(); draw(.016);
  });
  sizeObserver.observe(el);
  const onScroll = () => { const b = el.getBoundingClientRect(); S.scroll = Math.max(-1, Math.min(1, (b.top + b.height/2 - innerHeight/2) / innerHeight)); S.kick(); };
  addEventListener('scroll', onScroll, {passive: true}); onScroll();
  el.addEventListener('pointerdown', e => { S.drag = {x: e.clientX, y0: S.tx}; el.setPointerCapture(e.pointerId); });
  el.addEventListener('pointermove', e => { if (!S.drag) return; const v = S.drag.y0 + (e.clientX - S.drag.x)*.009; S.tx = v; S.kick(); });
  for (const n of ['pointerup','pointercancel']) el.addEventListener(n, () => S.drag = null);
  return S;
}
const mat = (c, o = {}) => new T.MeshStandardMaterial({color: c, roughness: .8, envMapIntensity: .5, ...o});
function mesh(g, m, x = 0, y = 0, z = 0, p, cast = true){ const o = new T.Mesh(g, m); o.position.set(x,y,z); o.castShadow = cast; o.receiveShadow = true; p?.add(o); return o; }
const lathe = (pts, seg = 96) => new T.LatheGeometry(pts.map(p => new T.Vector2(...p)), seg);

/* ---------- напій ---------- */
function rosetta(g, w, h){
  const c = w/2, R = w/2;
  const bg = g.createRadialGradient(c, c, 0, c, c, R);
  bg.addColorStop(0, '#b8742f'); bg.addColorStop(.7, '#9c5722'); bg.addColorStop(.93, '#743a14'); bg.addColorStop(1, '#5f3014');
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 900; i++){ const a = rnd()*6.28, d = Math.sqrt(rnd())*R; g.fillStyle = `rgba(${rnd()<.5?'80,38,12':'236,178,112'},${rnd()*.12})`; g.beginPath(); g.ellipse(c+Math.cos(a)*d, c+Math.sin(a)*d, 3+rnd()*16, 2+rnd()*5, a+1.57, 0, 7); g.fill(); }
  // листки розети: пари вигнутих пелюсток від низу до верху
  g.save(); g.translate(c, c); g.scale(w/1024, w/1024); g.lineCap = 'round'; g.filter = 'blur(1.4px)';
  const leaf = (y, s, side) => {
    g.beginPath(); g.moveTo(side*5, y+46*s);
    g.bezierCurveTo(side*110*s, y+34*s, side*232*s, y-46*s, side*216*s, y-142*s);
    g.bezierCurveTo(side*176*s, y-74*s, side*92*s, y-26*s, side*5, y+8*s); g.closePath(); g.fill();
  };
  g.fillStyle = '#fbeeda';
  for (let i = 0; i < 6; i++){ const y = 246 - i*78, s = 1.22 - i*.135; leaf(y, s, 1); leaf(y, s, -1); }
  g.beginPath(); g.moveTo(0, -190); g.bezierCurveTo(-92, -262, -76, -352, 0, -306); g.bezierCurveTo(76, -352, 92, -262, 0, -190); g.fill();
  g.strokeStyle = '#fbeeda'; g.lineWidth = 11; g.beginPath(); g.moveTo(0, 376); g.quadraticCurveTo(7, 80, 0, -210); g.stroke();
  g.restore();
}
function speckle(g, w, h){
  g.fillStyle = '#f8f5ef'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 620; i++){ g.fillStyle = `rgba(${rnd()<.6?'92,70,52':'150,120,92'},${.25+rnd()*.6})`; g.beginPath(); g.ellipse(rnd()*w, rnd()*h, .7+rnd()*2.4, .7+rnd()*1.7, rnd()*3, 0, 7); g.fill(); }
}
function capuccino(){
  const G = new T.Group(), cer = new T.MeshPhysicalMaterial({map: canvasTex(1024, 512, speckle), roughness: .34, clearcoat: .6, clearcoatRoughness: .25, envMapIntensity: .75});
  mesh(lathe([[0,0],[.42,0],[.46,.03],[.45,.09],[.62,.16],[.86,.38],[1,.68],[1.05,1.02],[1.045,1.075],[1.01,1.09],[.975,1.07],[.965,1.0],[.92,.7],[.78,.42],[.5,.2],[0,.16]]), cer, 0, .12, 0, G);
  const curve = new T.CatmullRomCurve3([[.93,.93],[1.24,1.02],[1.52,.86],[1.5,.56],[1.2,.36],[.8,.4]].map(([x,y]) => new T.Vector3(x, y+.12, 0)));
  const hg = new T.TubeGeometry(curve, 60, .088, 18); mesh(hg, cer, 0, 0, 0, G);
  mesh(lathe([[0,.02],[.55,.02],[.6,0],[.68,.02],[1.1,.09],[1.55,.23],[1.6,.27],[1.56,.29],[1.1,.16],[.62,.09],[.55,.06],[0,.06]]), cer, 0, .02, 0, G);
  const top = mesh(new T.CircleGeometry(.968, 80), new T.MeshPhysicalMaterial({map: canvasTex(1024, 1024, rosetta), roughness: .42, clearcoat: .3, clearcoatRoughness: .4, envMapIntensity: .45}), 0, 1.095, 0, G, false);
  top.rotation.set(-Math.PI/2, 0, -.5);
  // пара
  const tex = canvasTex(128, 256, (g,w,h) => { g.filter = 'blur(9px)'; g.strokeStyle = '#ffffff'; g.lineWidth = 17; g.lineCap = 'round'; g.beginPath(); g.moveTo(60,225); g.bezierCurveTo(12,170,112,120,64,32); g.stroke(); });
  const steam = [-.32, .05, .36].map((x,i) => { const s = new T.Sprite(new T.SpriteMaterial({map: tex, color: '#b9aea6', transparent: true, opacity: 0, depthWrite: false})); s.position.set(x, 1.8, .1*i); s.scale.set(.6, 1.2, 1); s.userData.o = i/3; G.add(s); return s; });
  G.userData.tick = t => steam.forEach(s => { const k = still ? .45 : (t*.2 + s.userData.o) % 1; s.position.y = 1.5 + k*1.0; s.material.opacity = Math.sin(k*Math.PI)*.42; });
  G.userData.y = -.45;
  return G;
}
function matcha(){
  const G = new T.Group(), H = 2.35;
  const R = y => .7 + .13*y/H;
  const cyl = (r0, r1, y0, y1, m) => mesh(new T.CylinderGeometry(r1, r0, y1-y0, 80, 1), m, 0, (y0+y1)/2, 0, G, false);
  // напій одним тілом із градієнтом: полуниця, молоко, матча
  const drink = canvasTex(1024, 512, (g,w,h) => {
    const l = g.createLinearGradient(0, h, 0, 0);
    [[0,'#c8321f'],[.14,'#e4553a'],[.2,'#f6c4ae'],[.27,'#fbf6ec'],[.48,'#f7f4e4'],[.6,'#c9d49c'],[.72,'#86a53d'],[1,'#64862a']].forEach(([p,c]) => l.addColorStop(p,c));
    g.fillStyle = l; g.fillRect(0,0,w,h); g.filter = 'blur(7px)';
    for (let i = 0; i < 46; i++){ const x = rnd()*w, y = h*(.3+rnd()*.12), n = 40+rnd()*120; g.fillStyle = `rgba(116,148,50,${.18+rnd()*.35})`; g.beginPath(); g.moveTo(x-12-rnd()*26, y-40); g.quadraticCurveTo(x, y+n*.6, x+rnd()*20-10, y+n); g.quadraticCurveTo(x+16, y+n*.4, x+18+rnd()*26, y-40); g.fill(); }
  });
  const liq = new T.MeshPhysicalMaterial({map: drink, roughness: .35, clearcoat: .4, envMapIntensity: .5});
  const topM = mat('#7c9d36', {roughness: .35});
  const body = mesh(new T.CylinderGeometry(R(1.95)-.03, R(.14)-.03, 1.81, 80, 1), [liq, topM, topM], 0, 1.045, 0, G);
  body.receiveShadow = false;
  // ребристе скло
  const g = lathe([[0,0],[.66,0],[.7,.05],[.72,.16],[.83,H-.03],[.815,H],[.795,H-.03]], 200), p = g.attributes.position;
  for (let i = 0; i < p.count; i++){ const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x,z); if (r < .6) continue; const k = 1 + .014*Math.cos(Math.atan2(z,x)*40); p.setX(i, x*k); p.setZ(i, z*k); }
  g.computeVertexNormals();
  const glass = mesh(g, new T.MeshPhysicalMaterial({color: '#eef6f6', transparent: true, opacity: .26, roughness: .04, envMapIntensity: 2.2, side: T.DoubleSide, depthWrite: false}), 0, 0, 0, G, false); glass.renderOrder = 3;
  mesh(new T.TorusGeometry(.815, .017, 12, 100), new T.MeshPhysicalMaterial({color: '#fff', transparent: true, opacity: .7, roughness: .05, envMapIntensity: 2}), 0, H, 0, G, false).rotation.x = Math.PI/2;
  const ice = new T.MeshPhysicalMaterial({color: '#e6efcf', transparent: true, opacity: .62, roughness: .12, envMapIntensity: 1.6, flatShading: true});
  [[-.3,.2,.5],[.3,.1,-.4],[.02,-.4,1.1],[-.15,-.1,.2],[.36,.42,.9]].forEach(([x,z,r],i) => { const c = mesh(new T.BoxGeometry(.4,.36,.4), ice, x, 1.98 + (i%2)*.07, z, G, false); c.rotation.set(r*.6, r, r*.5); });
  const straw = mesh(new T.CylinderGeometry(.045, .045, 2.5, 20), mat('#111', {roughness: .35}), .3, 2.05, -.1, G); straw.rotation.z = -.3;
  G.userData.tick = () => {}; G.userData.y = -1.02; G.scale.setScalar(.92);
  return G;
}
const cupEl = document.querySelector('#cupStage');
const cup = cupEl && stage(cupEl, {
  fov: 30,
  build(S){
    S.r.toneMappingExposure = .9;
    const L = new T.DirectionalLight('#fff', 2.1); L.position.set(-3, 5, 2.5); L.castShadow = true; L.shadow.mapSize.set(1024,1024); L.shadow.radius = 6; L.shadow.bias = -.0005; L.shadow.normalBias = .03;
    Object.assign(L.shadow.camera, {left:-3,right:3,top:3,bottom:-3});
    const warm = new T.PointLight('#ffb45e', 9, 9); warm.position.set(2.6, 1.2, -1.4);
    S.scene.add(L, warm);
    const pivot = new T.Group(); S.scene.add(pivot);
    const drinks = {cap: capuccino(), matcha: matcha()};
    for (const d of Object.values(drinks)) pivot.add(d);
    drinks.matcha.visible = false;
    // м'яка тінь під напоєм
    const sh = new T.Mesh(new T.PlaneGeometry(3.9, 3.9), new T.MeshBasicMaterial({transparent: true, depthWrite: false, map: canvasTex(256,256,(g)=>{ const q = g.createRadialGradient(128,128,10,128,128,126); q.addColorStop(0,'rgba(74,44,22,.42)'); q.addColorStop(.5,'rgba(74,44,22,.2)'); q.addColorStop(1,'rgba(74,44,22,0)'); g.fillStyle=q; g.fillRect(0,0,256,256); })}));
    sh.rotation.x = -Math.PI/2; pivot.add(sh);
    return {pivot, drinks, sh, now: 'cap', swap: 1};
  },
  fit(S){ S.dist = Math.max(7.4, 7/S.cam.aspect); },
  frame(S, dt){
    const d = S.drinks[S.now], cap = S.now === 'cap';
    S.swap = still ? 1 : Math.min(1, S.swap + dt*2.2);
    const e = 1 - (1-S.swap)**3, k = cap ? 1 : .92;
    d.position.y = d.userData.y + (1-e)*.9; d.scale.setScalar(k*(.7 + .3*e));
    S.sh.position.y = d.userData.y; S.sh.scale.setScalar(cap ? 1 : .62);
    d.userData.tick(S.t);
    S.pivot.rotation.y = S.yaw + S.scroll*1.6 + (1-e)*2.2 + (still ? 0 : Math.sin(S.t*.45)*.22) - .35;
    const a = cap ? .72 - S.scroll*.3 : .3 - S.scroll*.15;
    S.cam.position.set(0, Math.sin(a)*S.dist, Math.cos(a)*S.dist); S.cam.lookAt(0, cap ? .1 : .16, 0);
  }
});
const press = (b, on) => b.setAttribute('aria-pressed', on);
document.querySelectorAll('[data-drink]').forEach((b,_,all) => b.addEventListener('click', () => {
  if (cup.now === b.dataset.drink) return;
  cup.now = b.dataset.drink; cup.swap = 0;
  for (const k in cup.drinks) cup.drinks[k].visible = k === cup.now;
  all.forEach(x => press(x, x === b)); cup.kick();
}));

/* ---------- фото з глибиною: чашка на першому екрані та вхід ---------- */
// Кадр (або два: день і вечір) і карта глибини. Шейдер зсуває ближнє й дальнє по-різному, тож сцена повертається за мишкою, пальцем і прокруткою.
const shopEl = document.querySelector('#shop'), shopStage = document.querySelector('#shopStage');
async function photo(url, srgb){
  const b = await createImageBitmap(await (await fetch(url)).blob());
  const t = new T.Texture(b); t.flipY = false; t.generateMipmaps = false; t.minFilter = T.LinearFilter;
  if (srgb) t.anisotropy = 4;
  t.needsUpdate = true; return t;
}
// aspect: пропорції кадру; focus: глибина, що стоїть на місці; vx, vy: сила повороту;
// zoom < 1 ховає краї, whole показує кадр цілим на білому; area: де стежити за мишкою
function depthScene(el, {day, eve = day, depth, aspect, focus, vx, vy, zoom, whole = false, steam = false, area = el}){
  const r = new T.WebGLRenderer({antialias: false, alpha: whole}); r.outputColorSpace = T.LinearSRGBColorSpace;
  r.setPixelRatio(Math.min(devicePixelRatio, 2)); el.append(r.domElement);
  const u = {day: {value: day}, eve: {value: eve}, depth: {value: depth}, k: {value: 1}, v: {value: new T.Vector2()}, fit: {value: new T.Vector2(1,1)}, F: {value: focus}, t: {value: 0}};
  const scene = new T.Scene(), cam = new T.Camera();
  scene.add(new T.Mesh(new T.PlaneGeometry(2,2), new T.ShaderMaterial({uniforms: u, depthTest: false, blending: T.NoBlending,
    vertexShader: 'varying vec2 p; void main(){ p = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `
      varying vec2 p; uniform sampler2D day, eve, depth; uniform float k; uniform vec2 v, fit; uniform float F, t;
      ${steam ? '#define STEAM' : ''}
      ${whole ? '#define WHOLE' : ''}
      float h(vec2 a){ return fract(sin(dot(a, vec2(127.1,311.7)))*43758.5453); }
      float ns(vec2 a){ vec2 i = floor(a), f = fract(a); f = f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
      float D(vec2 q){ return texture2D(depth, q).r; }
      void main(){
        vec2 c = vec2(p.x, 1. - p.y); c = (c - vec2(.5,.5))*fit + vec2(.5,.5);
        float L = 1., hit = 0., prev = 1., gap = 0.; vec2 q = c; vec3 o;
        #ifdef WHOLE
          // чашка й блюдце: окремі шари, тож за чашкою видно блюдце, а не розмазаний край
          float a = 0.; vec3 cup = vec3(0.);
          for (int i = 0; i < 110; i++){
            q = c + v*(L - F); vec3 d = texture2D(depth, q).rgb; float g = L - d.r;
            if (g <= 0. && gap > 0. && d.g > .02){
              float m = mix(L, prev, gap > 0. ? -g/(gap - g) : 0.); q = c + v*(m - F);
              a = smoothstep(.3, .7, texture2D(depth, q).g); cup = texture2D(day, q).rgb;
              if (a > .5) break;
            }
            prev = L; gap = g; L -= 1./110.;
          }
          L = 1.; prev = 1.; gap = 0.;
          for (int i = 0; i < 48; i++){
            q = c + v*(L - F); float g = L - texture2D(depth, q).b;
            if (g <= 0.){ hit = mix(L, prev, gap > 0. ? -g/(gap - g) : 0.); break; }
            prev = L; gap = g; L -= 1./48.;
          }
          q = c + v*(hit - F);
          vec2 b = smoothstep(vec2(0.), vec2(.03), q)*smoothstep(vec2(0.), vec2(.03), 1. - q);
          // біле тло стає прозорим, тож за чашкою видно напис
          vec3 u = mix(vec3(1.), texture2D(eve, q).rgb, b.x*b.y); float A = 1. - min(u.r, min(u.g, u.b));
          o = mix(u - (1. - A), cup, a); A = mix(A, 1., a);
        #else
          for (int i = 0; i < 48; i++){
            q = c + v*(L - F); float g = L - D(q);
            if (g <= 0.){ hit = mix(L, prev, gap > 0. ? -g/(gap - g) : 0.); break; }
            prev = L; gap = g; L -= 1./48.;
          }
          q = c + v*(hit - F);
          o = mix(texture2D(day, q).rgb, texture2D(eve, q).rgb, k);
        #endif
        #ifdef STEAM
          float up = .36 - c.y; // висота над кавою
          float x = c.x - .5 + v.x*.4 + (ns(vec2(c.y*5. + t*.55, 3.)) - .5)*.22*smoothstep(-.05, .35, up);
          float wisp = ns(vec2(x*17., c.y*4.5 + t*.8))*ns(vec2(x*8. + 9., c.y*3. + t*.5));
          float mask = smoothstep(-.1, .05, up)*smoothstep(.48, .12, up)*smoothstep(.2, .03, abs(x));
          float st = smoothstep(.2, .75, wisp)*mask*.8; o = o*(1. - st) + vec3(.80,.775,.75)*st; A = A*(1. - st) + st;
        #endif
        #ifdef WHOLE
          gl_FragColor = vec4(o, A);
        #else
          gl_FragColor = vec4(o, 1.);
        #endif
      }`})));
  const S = {eve: 1, eveTo: 1, x: 0, y: 0, tx: 0, ty: 0, scroll: 0, t: 0};
  let last = 0, id = 0, seen = false, drag = null;
  const draw = dt => {
    S.t += dt; const e = still ? 1 : Math.min(1, dt*5);
    S.x += (S.tx - S.x)*e; S.y += (S.ty - S.y)*e; S.eve += (S.eveTo - S.eve)*(still ? 1 : Math.min(1, dt*3.5));
    u.k.value = S.eve; u.t.value = S.t;
    const sway = still ? 0 : Math.sin(S.t*.5)*.35;
    u.v.value.set(Math.max(-1, Math.min(1, S.x + sway))*vx, Math.max(-1, Math.min(1, S.y + S.scroll*.8))*vy);
    r.render(scene, cam);
  };
  const loop = n => { draw(Math.min(.05, (n-last)/1000)); last = n; id = seen ? requestAnimationFrame(loop) : 0; };
  S.kick = () => { if (still) requestAnimationFrame(() => draw(.016)); };
  const sizeWatch = new ResizeObserver(() => {
    const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return;
    r.setSize(w, h, false); const a = w/h/aspect; // запас по краях для зсуву
    if (whole) u.fit.value.set(zoom*Math.max(1, a), zoom*Math.max(1, 1/a)); else u.fit.value.set(zoom*Math.min(1, a), zoom*Math.min(1, 1/a));
    draw(.016);
  });
  sizeWatch.observe(el);
  const seenWatch = new IntersectionObserver(([e]) => { seen = e.isIntersecting && !still; if (seen && !id){ last = performance.now(); id = requestAnimationFrame(loop); } });
  seenWatch.observe(el);
  const onScroll = () => { const b = el.getBoundingClientRect(); S.scroll = Math.max(-1, Math.min(1, (b.top + b.height/2 - innerHeight/2)/innerHeight)); S.kick(); };
  addEventListener('scroll', onScroll, {passive: true}); onScroll();
  const cl = n => Math.max(-1, Math.min(1, n));
  el.addEventListener('pointerdown', e => { drag = {x: e.clientX, y: e.clientY, tx: S.tx, ty: S.ty}; el.setPointerCapture(e.pointerId); });
  area.addEventListener('pointermove', e => {
    const b = area.getBoundingClientRect(), w = el.clientWidth, h = el.clientHeight;
    if (e.pointerType === 'mouse' && !drag){ S.tx = -cl((e.clientX - b.left)/b.width*2 - 1); S.ty = -cl((e.clientY - b.top)/b.height*2 - 1); }
    else if (drag){ S.tx = cl(drag.tx - (e.clientX - drag.x)/w*2.4); S.ty = cl(drag.ty - (e.clientY - drag.y)/h*2.4); }
    else return;
    S.kick();
  });
  for (const n of ['pointerup','pointercancel']) el.addEventListener(n, () => drag = null);
  area.addEventListener('pointerleave', () => { if (!drag){ S.tx = S.ty = 0; S.kick(); } });
  return S;
}
let shop = null;
shopEl.classList.add('eve');
document.querySelectorAll('[data-light]').forEach((b,_,all) => b.addEventListener('click', () => {
  const eve = b.dataset.light === 'eve';
  shopEl.classList.toggle('eve', eve); all.forEach(x => press(x, x === b));
  if (shop){ shop.eveTo = +eve; shop.kick(); }
}));
const load = async (el, files, opt) => {
  try {
    const [depth, day, eve] = await Promise.all(files.map((f,i) => photo('img/' + f, i > 0)));
    return depthScene(el, {...opt, depth, day, eve});
  } catch (e) { console.warn('Показано звичайне фото без глибини', e); return null; } // лишається фото з CSS
};
load(document.querySelector('#heroCup'), ['cup-depth.png','cup-front.jpg','cup-saucer.jpg'], {aspect: 1, focus: .5, vx: .14, vy: .08, zoom: 1.08, whole: true, steam: true, area: document.querySelector('#top')});
shop = await load(shopStage, ['shop-depth.png','shop-day.jpg','shop-eve.jpg'], {aspect: 768/1024, focus: .36, vx: .05, vy: .028, zoom: .91});
if (shop){ shop.eveTo = +shopEl.classList.contains('eve'); shop.kick(); }
