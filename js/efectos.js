/* Efectos compartidos: puntero y conexiones de fondo (copiado de la portada) */
(function(){
  if (!document.getElementById("conexiones")) { const cv = document.createElement("canvas"); cv.id = "conexiones"; cv.setAttribute("aria-hidden","true"); document.body.prepend(cv); }
  if (!document.getElementById("cursor-luz")) { ["cursor-luz","cursor-anillo"].forEach(id => { const d = document.createElement("div"); d.id = id; d.className = id; d.setAttribute("aria-hidden","true"); document.body.appendChild(d); }); }
})();
/* ===== Puntero ===== */
(function(){
  if (!matchMedia("(pointer:fine)").matches || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const luz = document.getElementById("cursor-luz"), anillo = document.getElementById("cursor-anillo");
  let x = -999, y = -999, lx = -999, ly = -999, ax = -999, ay = -999;
  addEventListener("pointermove", e => { x = e.clientX; y = e.clientY; }, {passive:true});
  document.addEventListener("pointerover", e => { anillo.classList.toggle("encima", !!e.target.closest("a,button,select,input,label,summary")); });
  document.addEventListener("pointerleave", () => { x = y = -999; });
  (function mover(){
    lx += (x-lx)*.08; ly += (y-ly)*.08; ax += (x-ax)*.35; ay += (y-ay)*.35;
    luz.style.transform = "translate(" + lx + "px," + ly + "px)";
    anillo.style.transform = "translate(" + ax + "px," + ay + "px)";
    requestAnimationFrame(mover);
  })();
})();

/* ===== Conexiones de fondo ===== */
(function(){
  const c = document.getElementById("conexiones"); if (!c) return;
  const ctx = c.getContext("2d"); const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const COLORES = ["#b44ef8","#4f8dff","#00e0cc"];
  let w, h, lineas = [], proxima = 600, ultimo = performance.now();
  function medir(){ const d = Math.min(devicePixelRatio, 2); w = innerWidth; h = innerHeight; c.width = w*d; c.height = h*d; ctx.setTransform(d,0,0,d,0,0); }
  addEventListener("resize", medir); medir();
  function nueva(){
    const col = COLORES[Math.floor(Math.random()*COLORES.length)], pts = [];
    if (Math.random() < .65){
      let x = -30, y = h*(.08 + Math.random()*.84); pts.push([x,y]);
      while (x < w + 30){ x += 90 + Math.random()*240; if (Math.random() < .55) y += (Math.random() < .5 ? -1 : 1)*(40 + Math.random()*120); pts.push([x, Math.max(10, Math.min(h-10, y))]); }
      if (Math.random() < .5) pts.forEach(p => p[0] = w - p[0]);
    } else {
      let y = -30, x = w*(.05 + Math.random()*.9); pts.push([x,y]);
      while (y < h + 30){ y += 90 + Math.random()*200; if (Math.random() < .55) x += (Math.random() < .5 ? -1 : 1)*(40 + Math.random()*120); pts.push([Math.max(10, Math.min(w-10, x)), y]); }
    }
    const seg = []; let L = 0;
    for (let i=1;i<pts.length;i++){ const d = Math.hypot(pts[i][0]-pts[i-1][0], pts[i][1]-pts[i-1][1]); seg.push(d); L += d; }
    lineas.push({pts, seg, L, col, cabeza: quieto ? L : 0, vel: L/(2.4 + Math.random()*1.6), alfa: 1});
  }
  function trazar(l){
    let resto = Math.min(l.cabeza, l.L), cx = l.pts[0][0], cy = l.pts[0][1];
    ctx.globalAlpha = .32*l.alfa; ctx.strokeStyle = l.col; ctx.lineWidth = 1.2; ctx.shadowBlur = 0;
    ctx.beginPath(); ctx.moveTo(cx, cy);
    const nodos = [];
    for (let i=0;i<l.seg.length && resto > 0;i++){
      const t = Math.min(1, resto/l.seg[i]);
      cx = l.pts[i][0] + (l.pts[i+1][0]-l.pts[i][0])*t; cy = l.pts[i][1] + (l.pts[i+1][1]-l.pts[i][1])*t;
      ctx.lineTo(cx, cy); if (t === 1) nodos.push(l.pts[i+1]); resto -= l.seg[i];
    }
    ctx.stroke();
    ctx.fillStyle = l.col; ctx.globalAlpha = .55*l.alfa;
    nodos.forEach(n => { ctx.beginPath(); ctx.arc(n[0], n[1], 2.4, 0, Math.PI*2); ctx.fill(); });
    if (l.cabeza < l.L){ ctx.globalAlpha = .95; ctx.shadowColor = l.col; ctx.shadowBlur = 14; ctx.beginPath(); ctx.arc(cx, cy, 2.8, 0, Math.PI*2); ctx.fill(); ctx.shadowBlur = 0; }
  }
  if (quieto){ nueva(); nueva(); lineas.forEach(l => l.alfa = .6); lineas.forEach(trazar); return; }
  (function cuadro(ahora){
    const dt = Math.min(.05, (ahora - ultimo)/1000); ultimo = ahora;
    proxima -= dt*1000;
    if (proxima <= 0 && lineas.length < 4){ nueva(); proxima = 1800 + Math.random()*2600; }
    ctx.clearRect(0, 0, w, h);
    lineas.forEach(l => { if (l.cabeza < l.L) l.cabeza += l.vel*dt; else l.alfa -= dt*.45; trazar(l); });
    ctx.globalAlpha = 1;
    lineas = lineas.filter(l => l.alfa > 0);
    requestAnimationFrame(cuadro);
  })(performance.now());
})();
