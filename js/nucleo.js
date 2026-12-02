/* ===== Núcleo 3D ===== */
(function(){
  const lienzo = document.getElementById("nucleo");
  if (!window.THREE || !lienzo) return;
  let gl;
  try { gl = new THREE.WebGLRenderer({canvas:lienzo, antialias:true, alpha:true}); } catch(e) { return; }
  const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const movil = matchMedia("(max-width: 900px)").matches;
  gl.setPixelRatio(Math.min(devicePixelRatio, 2));
  const escena = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(40, 1, .1, 100);
  cam.position.z = 6.2;

  // textura circular para cada partícula
  const t = document.createElement("canvas"); t.width = t.height = 64;
  const c = t.getContext("2d"), g = c.createRadialGradient(32,32,0,32,32,32);
  g.addColorStop(0,"rgba(255,255,255,1)"); g.addColorStop(.35,"rgba(255,255,255,.55)"); g.addColorStop(1,"rgba(255,255,255,0)");
  c.fillStyle = g; c.fillRect(0,0,64,64);
  const punto = new THREE.CanvasTexture(t);

  const N = movil ? 2600 : 6000;
  const base = new Float32Array(N*3), pos = new Float32Array(N*3), col = new Float32Array(N*3), fase = new Float32Array(N);
  const cian = new THREE.Color("#00e0cc"), violeta = new THREE.Color("#b44ef8"), blanco = new THREE.Color("#f3f4fb");
  const oro = Math.PI * (3 - Math.sqrt(5));
  for (let i=0;i<N;i++){
    const y = 1 - (i/(N-1))*2, r = Math.sqrt(1-y*y), th = oro*i;
    base[i*3] = Math.cos(th)*r; base[i*3+1] = y; base[i*3+2] = Math.sin(th)*r;
    fase[i] = Math.random()*Math.PI*2;
    const m = (y+1)/2, cc = cian.clone().lerp(violeta, m);
    if (Math.random() < .06) cc.lerp(blanco, .7);
    col[i*3] = cc.r; col[i*3+1] = cc.g; col[i*3+2] = cc.b;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos,3));
  geo.setAttribute("color", new THREE.BufferAttribute(col,3));
  const mat = new THREE.PointsMaterial({size: movil ? .06 : .05, map:punto, vertexColors:true, transparent:true, depthWrite:false, blending:THREE.AdditiveBlending, opacity:.95});
  const nube = new THREE.Points(geo, mat);
  const grupo = new THREE.Group(); grupo.add(nube); escena.add(grupo);

  // órbitas
  function orbita(radio, color, rx, rz){
    const pts = []; for (let i=0;i<=160;i++){ const a = i/160*Math.PI*2; pts.push(new THREE.Vector3(Math.cos(a)*radio, 0, Math.sin(a)*radio)); }
    const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({color, transparent:true, opacity:.35, blending:THREE.AdditiveBlending}));
    l.rotation.x = rx; l.rotation.z = rz; grupo.add(l); return l;
  }
  const o1 = orbita(1.75, 0x00e0cc, 1.2, .3), o2 = orbita(1.95, 0xb44ef8, 1.9, -.5);
  // núcleo interior
  const brillo = new THREE.Sprite(new THREE.SpriteMaterial({map:punto, color:0x7fe9ff, transparent:true, opacity:.55, blending:THREE.AdditiveBlending, depthWrite:false}));
  brillo.scale.set(1.6,1.6,1); brillo.material.opacity = .3; grupo.add(brillo);
  // el logo real en el centro del núcleo, siempre de frente
  let logo = null;
  new THREE.TextureLoader().load("logo-nucleo.webp", tex => {
    logo = new THREE.Sprite(new THREE.SpriteMaterial({map:tex, transparent:true, depthTest:false, depthWrite:false}));
    logo.renderOrder = 10; logo.scale.set(1.55,1.55,1); escena.add(logo);
    if (quieto) cuadro();
  });

  let mx = 0, my = 0, tx = 0, ty = 0, pulso = 0;
  addEventListener("pointermove", e => { tx = (e.clientX/innerWidth)*2-1; ty = (e.clientY/innerHeight)*2-1; }, {passive:true});
  window.nucleoPulso = () => { pulso = 1; };
  lienzo.style.pointerEvents = "none";

  function medir(){
    const w = lienzo.clientWidth, h = lienzo.clientHeight;
    gl.setSize(w, h, false); cam.aspect = w/h; cam.updateProjectionMatrix();
    const s = movil ? 1 : Math.min(1.15, Math.max(.8, w/900));
    grupo.scale.setScalar(s);
  }
  addEventListener("resize", medir); medir();

  let visible = true;
  new IntersectionObserver(es => { visible = es[0].isIntersecting; }, {threshold:0}).observe(lienzo);

  const reloj = new THREE.Clock();
  function cuadro(){
    const tt = quieto ? 2 : reloj.getElapsedTime();
    mx += (tx-mx)*.05; my += (ty-my)*.05; pulso *= .95;
    for (let i=0;i<N;i++){
      const x = base[i*3], y = base[i*3+1], z = base[i*3+2];
      let r = 1.18 + .11*Math.sin(tt*.9 + x*3.1 + fase[i]*.15)*Math.cos(tt*.7 + y*2.7) + .05*Math.sin(tt*1.7 + z*4.0);
      const hacia = x*mx - y*my;
      if (hacia > .55) r += (hacia-.55)*.45;
      r += pulso*.35*Math.sin(fase[i] + tt*6)*.5 + pulso*.12;
      pos[i*3] = x*r; pos[i*3+1] = y*r; pos[i*3+2] = z*r;
    }
    geo.attributes.position.needsUpdate = true;
    grupo.rotation.y = tt*.12 + mx*.35;
    grupo.rotation.x = .25 + my*.2;
    o1.rotation.y = tt*.3; o2.rotation.y = -tt*.22;
    brillo.material.opacity = .25 + .08*Math.sin(tt*2) + pulso*.4;
    if (logo){ const s = grupo.scale.x*(1.55 + .04*Math.sin(tt*1.4) + pulso*.18); logo.scale.set(s, s, 1); }
    gl.render(escena, cam);
  }
  if (quieto){ cuadro(); return; }
  (function bucle(){ requestAnimationFrame(bucle); if (visible) cuadro(); })();
})();
