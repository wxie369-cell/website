// 背景：顯微鏡下的細胞組織＋玻璃心臟（WebGL2）
{
const cv = document.getElementById('scene'), fig = document.getElementById('heart');
const gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'low-power' });
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const api = window.SCENE = { paused: calm, toggle() { api.paused = !api.paused; api.kick(); return api.paused; }, kick() {} };

const FS = `#version 300 es
precision highp float;
uniform vec2 R; uniform float T,S,B,D; uniform vec4 H; uniform sampler2D X; out vec4 O;
vec2 h2(vec2 p){p=vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3)));return fract(sin(p)*43758.5453);}
vec4 vor(vec2 p){vec2 n=floor(p),f=fract(p),id=n;float a=9.,b=9.;
  for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){vec2 g=vec2(i,j),r=g+.5+.38*sin(T*.3+6.283*h2(n+g))-f;float d=dot(r,r);
    if(d<a){b=a;a=d;id=n+g;}else if(d<b)b=d;}
  return vec4(sqrt(a),sqrt(b)-sqrt(a),h2(id));}
vec3 tissue(vec2 px,float f){
  vec2 p=(px+vec2(0,S*.35))/150.; p+=.16*sin(p.yx*1.7+T*.12);
  vec4 c=vor(p);
  vec3 lo=vec3(.205,.105,.262),hi=vec3(.47,.30,.52),rose=vec3(.60,.29,.46);
  float body=smoothstep(0.,mix(.5,.16,f),c.y);
  vec3 col=mix(lo,mix(hi,rose,c.w*.7),(.25+.75*body)*(.12+.70*c.z*c.z));
  float wall=1.-smoothstep(0.,mix(.20,.085,f),c.y),rim=smoothstep(.03,.12,c.y)*(1.-smoothstep(.12,.34,c.y));
  col+=vec3(.42,.31,.44)*(wall*mix(.20,.85,f)+rim*mix(.10,.18,f));
  float nu=1.-smoothstep(mix(.02,.17,f),mix(.42,.21,f),c.x);
  vec3 nc=c.w>.62?vec3(.957,.906,.333):vec3(.28,.10,.33);
  col=mix(col,nc,nu*mix(c.w>.62?.22:.45,.92,f));
  if(f>.5){vec2 g=px/9.,k=floor(g),o=h2(k);float s=length(fract(g)-.25-.5*o);col+=(1.-smoothstep(.10,.22,s))*step(.55,o.y)*(1.-nu)*body*vec3(.55,.36,.5);}
  return col;}
vec3 scene(vec2 px,float f){
  vec2 q=(px-H.xy)/H.zw; q=(q-.5)/(1.+.022*B)+.5;
  float hero=clamp(1.-S/(R.y*.95),0.,1.);
  vec2 lc=mix(vec2(R.x*.72,R.y*.3),H.xy+H.zw*.5,hero);
  float lit=exp(-dot(px-lc,px-lc)/(R.x*R.x*.16+R.y*R.y*.10));
  bool inside=q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.;
  if(!inside) return tissue(px,f)*(.50+.72*lit);
  vec4 t=texture(X,q); float e=.022;
  vec2 g=vec2(texture(X,q+vec2(e,0)).a-texture(X,q-vec2(e,0)).a,(texture(X,q+vec2(0,e)).a-texture(X,q-vec2(0,e)).a)*H.z/H.w);
  vec3 n=normalize(vec3(-g*3.4,1.));
  vec3 bg=tissue(px-n.xy*90.*t.r,f)*(.50+.72*lit);
  float fr=pow(1.-n.z,1.4);
  vec3 flesh=bg*vec3(.95,.72,.98)+vec3(.23,.10,.24)*(.55+.45*B)+vec3(.92,.76,.92)*fr*.85;
  flesh+=vec3(1.,.96,.98)*(pow(max(dot(n,normalize(vec3(-.55,-.6,.6))),0.),26.)*.75+pow(max(dot(n,normalize(vec3(.6,.55,.6))),0.),18.)*.22);
  vec3 col=mix(bg,flesh,t.r);
  vec3 net=mix(vec3(.80,.66,.80),col*.45+vec3(.60,.40,.56),f);
  col=mix(col,net+.12*B,t.g*mix(.86,.8,f));
  col=mix(col,vec3(.98,.95,.98),t.b*.92);
  return col;}
void main(){
  vec2 px=vec2(gl_FragCoord.x,R.y*D-gl_FragCoord.y)/D;
  vec3 col=scene(px,0.);
  col+=(h2(gl_FragCoord.xy).x-.5)/160.;
  O=vec4(col,1.);}`;

function load(svg) { return new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); }); }
function alpha(img, n) { const c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0, n, n); const d = x.getImageData(0, 0, n, n).data, o = new Float32Array(n * n); for (let i = 0; i < o.length; i++) o[i] = d[i * 4 + 3] / 255; return o; }
function blur(a, n, r) { const b = new Float32Array(n * n), run = (s, t, st, ln) => { for (let l = 0; l < n; l++) { let sum = 0; const at = i => i < 0 || i >= n ? 0 : s[l * ln + i * st]; for (let i = -r; i <= r; i++) sum += at(i); for (let i = 0; i < n; i++) { t[l * ln + i * st] = sum / (2 * r + 1); sum += at(i + r + 1) - at(i - r); } } }; run(a, b, 1, n); run(b, a, n, 1); return a; }

// 從線稿推算心臟的實心輪廓與厚度，讓它看起來像玻璃
async function heartTexture() {
  const svg = window.HEART_SVG, N = 1024, M = 256;
  const [lineImg, netImg, all] = await Promise.all([load(svg.replace('#b499b3', 'none')), load(svg.replace('#b2b0b4', 'none')), load(svg)]);
  const line = alpha(lineImg, N), net = alpha(netImg, N), low = alpha(all, M);
  const fat = blur(Float32Array.from(low, v => v > .15 ? 1 : 0), M, 4), wall = fat.map(v => v > .02 ? 1 : 0);
  const out = new Uint8Array(M * M), st = [0, M - 1, M * (M - 1), M * M - 1];
  while (st.length) { const i = st.pop(); if (out[i] || wall[i]) continue; out[i] = 1; const x = i % M; if (x) st.push(i - 1); if (x < M - 1) st.push(i + 1); if (i >= M) st.push(i - M); if (i < M * M - M) st.push(i + M); }
  let solid = Float32Array.from(out, v => v ? 0 : 1);
  solid = blur(solid, M, 4).map(v => Math.min(1, Math.max(0, (v - .86) * 7)));     // 收回剛剛加粗的邊
  const deep = blur(blur(blur(solid.slice(), M, 9), M, 7), M, 5).map((v, i) => v * solid[i]); blur(deep, M, 2);
  const px = new Uint8Array(N * N * 4), s = M / N;
  const lerp = (a, x, y) => { const u = Math.max(0, Math.min(M - 1.001, x * s - .5)), v = Math.max(0, Math.min(M - 1.001, y * s - .5)), i = u | 0, j = v | 0, p = u - i, q = v - j, k = j * M + i; return (a[k] * (1 - p) + a[k + 1] * p) * (1 - q) + (a[k + M] * (1 - p) + a[k + M + 1] * p) * q; };
  for (let y = 0, k = 0; y < N; y++) for (let x = 0; x < N; x++, k++) { px[k * 4] = lerp(solid, x, y) * 255; px[k * 4 + 1] = net[k] * 255; px[k * 4 + 2] = line[k] * 255; px[k * 4 + 3] = lerp(deep, x, y) * 255; }
  return { px, N };
}

async function start() {
  if (!gl) return;
  const mk = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(o)); return o; };
  const pr = gl.createProgram();
  gl.attachShader(pr, mk(gl.VERTEX_SHADER, '#version 300 es\nvoid main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(p,0,1);}'));
  gl.attachShader(pr, mk(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
  const u = Object.fromEntries([...'RTSBDHX'].map(k => [k, gl.getUniformLocation(pr, k)]));
  const { px, N } = await heartTexture();
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, N, N, 0, gl.RGBA, gl.UNSIGNED_BYTE, px); gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  let W, HH, dpr, q = Math.min(devicePixelRatio || 1, 1.5), t = 8, last = 0, phase = 0, slow = 0, raf = 0;
  const size = () => { W = innerWidth; HH = innerHeight; dpr = Math.min(q, Math.sqrt(2.2e6 / (W * HH))); cv.width = W * dpr; cv.height = HH * dpr; gl.viewport(0, 0, cv.width, cv.height); };
  const bump = (x, a, w) => Math.exp(-(((x - a) / w) ** 2));

  function frame(now) {
    raf = 0; const dt = Math.min(.05, (now - last) / 1000 || .016); last = now;
    if (!api.paused) { t += dt; phase = (phase + dt * .8) % 1; }
    const h = fig.getBoundingClientRect();
    const beat = bump(phase, .12, .055) + .55 * bump(phase, .32, .07);
    gl.uniform2f(u.R, W, HH); gl.uniform1f(u.T, t); gl.uniform1f(u.S, scrollY); gl.uniform1f(u.B, beat); gl.uniform1f(u.D, dpr);
    gl.uniform4f(u.H, h.left, h.top, h.width, h.height);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (!api.paused && dt > .042) { if (++slow > 40 && q > .55) { q *= .75; slow = 0; size(); } } else slow = Math.max(0, slow - 1);
    if (!document.hidden && !api.paused) api.kick();
  }
  api.kick = () => { raf ||= requestAnimationFrame(frame); };
  addEventListener('scroll', () => api.kick(), { passive: true });
  addEventListener('resize', () => { size(); api.kick(); });
  document.addEventListener('visibilitychange', () => { last = performance.now(); api.kick(); });
  size(); api.kick(); document.documentElement.classList.add('gl');
}
start().catch(e => console.warn('背景動畫無法啟動，改用靜態圖', e));
}
