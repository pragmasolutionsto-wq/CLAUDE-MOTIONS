// Globo WebGL senza librerie: una sfera calcolata pixel per pixel, con luce, atmosfera, anelli e ombre.
import { RING, sizeNorm } from "./planets.js";

const FRAG = `precision highp float;
uniform sampler2D uT,uR;uniform vec2 uC;uniform float uRad,uRing,uLit,uOn;uniform mat3 uM;uniform vec3 uL,uA,uAx,uF;
const float PI=3.14159265;
vec4 ring(float r){float u=(r-1.24)/1.03;if(u<0.||u>1.)return vec4(0.);return texture2D(uR,vec2(u,.5));}
void main(){
  vec2 p=(gl_FragCoord.xy-uC)/uRad;float r2=dot(p,p),r=sqrt(r2);
  if(r>2.6)discard;
  vec3 Lp=uM*uL;vec4 o=vec4(0.);
  if(r>.95){
    float side=mix(smoothstep(-.7,.9,dot(vec3(p/r,0.),uL)),1.,uLit),e=max(r-1.,0.);
    o=vec4(uA*(exp(-e*14.)*.55+exp(-e*4.)*.1)*side,0.);
  }
  float s=1.-smoothstep(1.-1.6/uRad,1.,r);
  if(r<1.){
    float z=sqrt(1.-r2);vec3 n=vec3(p,z),q=uM*n;
    vec2 uv=vec2(atan(q.x,q.z)/(2.*PI)+.5,.5-asin(clamp(q.y,-1.,1.))/PI);
    vec3 c=mix(uF,texture2D(uT,uv).rgb,uOn);
    float d=dot(n,uL),lit=mix(.025+.98*smoothstep(-.12,1.,d),1.05,uLit);
    if(uRing>.5&&abs(Lp.y)>.001){float k=-q.y/Lp.y;if(k>0.)lit*=1.-.75*ring(length((q+Lp*k).xz)).a;}
    c=c*lit*(.8+.2*z)+uA*pow(1.-z,3.)*.32*mix(smoothstep(-.25,.6,d),1.,uLit);
    o=mix(o,vec4(c,1.),s);
  }
  if(uRing>.5){
    vec3 O=uM*vec3(p,0.),D=uM*vec3(0.,0.,-1.);
    if(abs(D.y)>.002){
      float t=-O.y/D.y;vec3 H=O+t*D;vec4 g=ring(length(H.xz));
      if(g.a>0.&&(r>1.||-t>sqrt(max(0.,1.-r2)))){
        float b=dot(H,Lp),q=dot(H,H)-b*b;
        float sh=b<0.?mix(.05,1.,smoothstep(.97,1.03,sqrt(q))):1.;
        o=vec4(g.rgb*sh*g.a+o.rgb*(1.-g.a),g.a+o.a*(1.-g.a));
      }
    }
  }
  for(int i=0;i<2;i++){
    vec3 a=i==0?uAx:-uAx;vec2 A=a.xy,B=a.xy*1.24;vec2 pa=p-A,ba=B-A;
    float h=clamp(dot(pa,ba)/max(dot(ba,ba),1e-5),0.,1.);
    float w=1.-smoothstep(.6,1.6,length(pa-ba*h)*uRad);
    if(r<1.&&a.z<0.)w=0.;
    o=mix(o,vec4(uA*.5+.5,1.),w*.8*step(.5,length(uAx)));
  }
  gl_FragColor=o;
}`;

const cache = new Map();
function loadImage(url) {
  if (!cache.has(url)) {
    cache.set(url, new Promise((ok, ko) => {
      const im = new Image();
      im.crossOrigin = "anonymous";
      im.onload = () => ok(im);
      im.onerror = ko;
      im.src = url;
    }));
  }
  return cache.get(url);
}
const sized = (url, w) => `${url}/v1/fill/w_${w},h_${w / 2},al_c,q_85/m.jpg`;
const mul = (a, b) => [0, 1, 2].flatMap((i) => [0, 1, 2].map((j) => a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j]));
const rx = (t) => [1, 0, 0, 0, Math.cos(t), -Math.sin(t), 0, Math.sin(t), Math.cos(t)];
const ry = (t) => [Math.cos(t), 0, Math.sin(t), 0, 1, 0, -Math.sin(t), 0, Math.cos(t)];
const rz = (t) => [Math.cos(t), -Math.sin(t), 0, Math.sin(t), Math.cos(t), 0, 0, 0, 1];
export const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

export class Globe {
  // layout(w, h) => { x, y, r } in pixel CSS; axis: mostra l'asse; tex: larghezza della mappa
  constructor(canvas, { planet, layout, axis = false, tex = 2048, drag = true, zoom = 1 }) {
    Object.assign(this, { canvas, planet, layout, axis, texSize: tex, zoom, zoomTo: zoom });
    this.spin = 0; this.yaw = 0; this.vx = 0; this.vy = 0; this.k = 1; this.shift = 0; this.textures = new Map(); this.visible = true;
    this.pitch = this.restPitch(planet);
    const gl = (this.gl = canvas.getContext("webgl", { premultipliedAlpha: true, antialias: false }));
    if (!gl) { this.fallback(); return; }
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, "attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}"));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { this.gl = null; this.fallback(); return; }
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.bindAttribLocation(pr, 0, "a");
    gl.vertexAttribPointer(gl.getAttribLocation(pr, "a"), 2, gl.FLOAT, false, 0, 0);
    this.u = {};
    for (const n of ["uT", "uR", "uC", "uRad", "uRing", "uLit", "uOn", "uM", "uL", "uA", "uAx", "uF"]) this.u[n] = gl.getUniformLocation(pr, n);
    gl.uniform1i(this.u.uT, 0); gl.uniform1i(this.u.uR, 1);
    const L = [-0.58, 0.36, 0.73];
    gl.uniform3fv(this.u.uL, L.map((v) => v / Math.hypot(...L)));
    this.load(planet);
    if (drag) this.bindDrag();
    new ResizeObserver(() => this.resize()).observe(canvas);
    new IntersectionObserver((e) => { this.visible = e[0].isIntersecting; this.wake(); }).observe(canvas);
    this.resize();
  }
  restPitch(p) { return p.ring ? 0.1 : 0.16; }
  fallback() {
    const c = this.canvas;
    c.classList.add("globe-flat");
    c.style.backgroundImage = `url(${sized(this.planet.tex, 512)})`;
  }
  texture(url, unit) {
    const gl = this.gl;
    if (!this.textures.has(url)) {
      const e = { ready: false, t: gl.createTexture(), at: 0 };
      this.textures.set(url, e);
      loadImage(url).then((im) => {
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, e.t);
        let src = im;
        if (unit) { src = document.createElement("canvas"); src.width = 1024; src.height = 4; src.getContext("2d").drawImage(im, 0, 0, 1024, 4); }
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
        if (unit) gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, unit ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        const pot = !unit && (im.width & (im.width - 1)) === 0 && (im.height & (im.height - 1)) === 0;
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, pot ? gl.REPEAT : gl.CLAMP_TO_EDGE);
        e.ready = true; e.at = performance.now(); this.wake();
      }).catch(() => {});
    }
    return this.textures.get(url);
  }
  load(p) {
    this.texture(sized(p.tex, this.texSize), 0);
    if (p.ring) this.texture(RING, 1);
  }
  resize() {
    const c = this.canvas, dpr = Math.min(devicePixelRatio || 1, 2), w = c.clientWidth, h = c.clientHeight;
    if (!w || !h) return;
    c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
    this.dpr = dpr; this.box = this.layout(w, h); this.wake();
  }
  bindDrag() {
    const c = this.canvas;
    let last = null;
    c.style.cursor = "grab";
    c.style.touchAction = "pan-y";
    c.addEventListener("pointerdown", (e) => { last = [e.clientX, e.clientY]; c.setPointerCapture(e.pointerId); c.style.cursor = "grabbing"; });
    c.addEventListener("pointermove", (e) => {
      if (!last) return;
      const f = 1.1 / ((this.box?.r || 200) * this.zoom);
      this.vx = (e.clientX - last[0]) * f; this.vy = (e.clientY - last[1]) * f;
      this.yaw += this.vx; this.pitch = Math.max(-1.4, Math.min(1.4, this.pitch + this.vy));
      last = [e.clientX, e.clientY]; this.wake();
    });
    const up = () => { last = null; c.style.cursor = "grab"; };
    c.addEventListener("pointerup", up); c.addEventListener("pointercancel", up);
    this.dragging = () => !!last;
  }
  setPlanet(p, dir = 1) {
    if (!this.gl) { this.planet = p; this.fallback(); return; }
    this.load(p);
    if (calm) { this.planet = p; this.yaw = 0; this.pitch = this.restPitch(p); this.wake(); return; }
    this.swap = { p, dir, from: performance.now(), done: false }; this.wake();
  }
  wake() { if (!this.raf && this.gl) this.raf = requestAnimationFrame((t) => this.frame(t)); }
  frame(t) {
    this.raf = 0;
    const dt = Math.min(50, t - (this.t || t)); this.t = t;
    if (!this.visible || !this.box) return;
    if (this.swap) {
      const s = this.swap, x = (t - s.from) / 950;
      if (x >= 0.42 && !s.done) { s.done = true; this.planet = s.p; this.yaw = 0; this.vx = this.vy = 0; this.pitch = this.restPitch(s.p); }
      if (x < 0.42) { const e = Math.pow(Math.max(0, x) / 0.42, 2.4); this.k = 1 - 0.92 * e; this.shift = -s.dir * e * 0.55; }
      else { const e = 1 - Math.pow(1 - Math.min(1, (x - 0.42) / 0.58), 4); this.k = 0.08 + 0.92 * e; this.shift = s.dir * (1 - e) * 0.55; }
      if (x >= 1) { this.swap = null; this.k = 1; this.shift = 0; }
    }
    if (!this.dragging || !this.dragging()) { this.yaw += this.vx; this.pitch += this.vy; this.pitch = Math.max(-1.4, Math.min(1.4, this.pitch)); this.vx *= 0.94; this.vy *= 0.9; }
    if (!calm && !this.still) this.spin += dt * 0.00011 * this.planet.spin;
    this.zoom += (this.zoomTo - this.zoom) * (calm ? 1 : 1 - Math.exp(-dt / 220));
    this.draw(t);
    const busy = this.swap || Math.abs(this.vx) > 1e-4 || Math.abs(this.zoomTo - this.zoom) > 0.002 || (this.dragging && this.dragging());
    if (!calm || busy) this.wake();
  }
  draw(t) {
    const { gl, u, planet: p, dpr, box } = this, W = this.canvas.width, H = this.canvas.height;
    const r = box.r * (this.fixed ? 1 : (0.7 + 0.3 * sizeNorm(p)) * (p.ring ? 0.66 : 1)) * this.k * this.zoom * dpr;
    const tex = this.texture(sized(p.tex, this.texSize), 0), ring = p.ring ? this.texture(RING, 1) : null;
    gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex.ready ? tex.t : null);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, ring && ring.ready ? ring.t : null);
    const V = mul(mul(rx(this.pitch), ry(this.yaw)), mul(rz((-p.tilt * Math.PI) / 180), ry(this.spin)));
    gl.uniform2f(u.uC, box.x * dpr + this.shift * W, H - box.y * dpr);
    gl.uniform1f(u.uRad, Math.max(1, r));
    gl.uniform1f(u.uRing, ring && ring.ready ? 1 : 0);
    gl.uniform1f(u.uLit, p.lit ? 1 : 0);
    gl.uniform1f(u.uOn, tex.ready ? (calm ? 1 : Math.min(1, (t - tex.at) / 500)) : 0);
    gl.uniform3fv(u.uF, p.glow.map((v) => v * 0.5));
    gl.uniformMatrix3fv(u.uM, false, V); // righe lette come colonne: è già la trasposta
    gl.uniform3fv(u.uA, p.glow);
    gl.uniform3fv(u.uAx, this.axis ? [V[1], V[4], V[7]] : [0, 0, 0]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}
