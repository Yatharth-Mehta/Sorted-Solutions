// Opening: the street's own pixels start as a mess, sort themselves into the logo while the site loads, then fly home and become the street.
// It runs in a worker where the browser allows, so it stays smooth while the page is busy loading.
function engine(post) {
  let gl, U, N = 0, W, H, cell, bmp = null, want = 0, p = 0, e = 0, ending = false, hold = 0, t = 0, last = 0, pct = -1, over = false, quick = false, mx = -9999, my = -9999, ms = 0, mw = 0;
  const VS = `#version 300 es
  precision highp float; in vec2 L; uniform vec2 R,C; uniform vec3 G; uniform vec3 M; uniform float t,p,e,S,Z; uniform sampler2D T;
  out vec3 tint; out vec2 home; out float size,sq,white,flash,solid,fade,sh;
  float h(float n){ return fract(sin(n*12.9898+4.1)*43758.5453); }
  void main(){
    float i=float(gl_VertexID); vec2 g=vec2(mod(i,G.x),floor(i/G.x)); home=(g+.5)*G.z;
    float a=h(i*.618),b=h(i*.317+9.),c=h(i*.713+31.),D=length(R)*.5;
    // the mess: a tilted, turning storm
    float rad=(.06+1.05*pow(b,.8))*D, an=floor(a*3.)*2.0944+pow(fract(a*3.),2.2)*1.9*(c>.5?1.:-.5)+b*5.6+t*(.14+.36/(.3+rad/D));
    vec3 q=vec3(cos(an)*rad,(c-.5)*(D*.10+rad*.34)+sin(t*.7+a*20.)*D*.018,sin(an)*rad);
    float ct=.5,st=.866; q=vec3(q.x*.97-q.y*.24,q.x*.24+q.y*.97,q.z); q=vec3(q.x,q.y*st-q.z*ct*.72,q.z*st+q.y*ct);
    float f=1./(1.55+q.z/D); vec2 mess=C+q.xy*f*1.5;
    // sorting: each piece finds its place in the logo as loading moves on
    vec2 logo=C+L*Z; float k=smoothstep(0.,1.,clamp((p*1.22-h(i*.523+17.))/.22,0.,1.)); vec2 v=logo-mess;
    vec2 pos=mix(mess,logo,k)+vec2(-v.y,v.x)*sin(k*3.1416)*.42;
    // a finger or cursor parts the dust
    vec2 dm=pos-M.xy; float mr=S*46.; pos+=dm*M.z*exp(-dot(dm,dm)/(mr*mr))*1.1;
    // flying home
    vec2 out1=home-C; float dist=length(out1)/length(C); float s0=.14+dist*.235+c*.12, u=clamp((e-s0)/.44,0.,1.), m=u*u*u*(u*(u*6.-15.)+10.), pop=sin(m*3.1416);
    float pull=smoothstep(0.,.15,e); pos=C+(pos-C)*(1.-.24*pull*(1.-m));
    vec2 w=home-pos; float side=c>.5?1.:-.55; pos=mix(pos,home,m)+vec2(-w.y,w.x)*pop*.30*side; pos=C+(pos-C)*(1.+pop*.38*b);
    sq=smoothstep(.72,1.,m); float shard=step(.90,h(i*.911+3.))*(1.-k); float tw=.5+.5*abs(cos(t*(1.+b*2.)+a*40.)); float dust=mix(S*(1.5+5.*pow(c,12.)),S*(5.+20.*c*c)*tw,shard)*f*1.75;
    size=mix(mix(dust,S*2.,k),G.z*(1.+pop*(1.2+3.2*b*b)),smoothstep(0.,.5,m)); size=mix(size,G.z+.02,sq*step(.9999,m));
    vec3 tx=texture(T,home/R).rgb; float lum=dot(tx,vec3(.3,.6,.1)); vec3 warm=mix(vec3(1.,.66,.34),vec3(.45,.6,1.),step(.62,a)*.8);
    tint=mix(warm*(.35+.5*b),tx*1.5,.55+.45*smoothstep(.1,.35,lum)); tint*=.9+1.1*clamp(f-.3,0.,1.5); tint=mix(tint,tint*.62,smoothstep(0.,.3,m)); tint+=warm*pow(.5+.5*sin(t*2.+a*90.),12.)*.6;
    white=k*(1.-smoothstep(.1,.6,m)); flash=smoothstep(.8,1.,u)*(1.-smoothstep(0.,.13,e-s0-.44))*(1.-smoothstep(.93,1.,e)); solid=smoothstep(.12,.7,m); sh=shard;
    fade=min(1.,t*.9+.02)*mix(1.,.8,k);
    gl_Position=vec4(pos.x/R.x*2.-1.,1.-pos.y/R.y*2.,0.,1.); gl_PointSize=size;
  }`, FS = `#version 300 es
  precision highp float; in vec3 tint; in vec2 home; in float size,sq,white,flash,solid,fade,sh; uniform vec2 R; uniform sampler2D T; out vec4 o;
  void main(){ vec2 pc=gl_PointCoord-.5; float d=length(pc)*2.; float a=mix(smoothstep(1.,.15,d),1.,max(sq,sh)); vec3 tile=texture(T,(home+pc*size)/R).rgb;
    vec3 c=mix(tint,vec3(1.,.975,.94),white); c=mix(c,mix(vec3(dot(tile,vec3(.33))),tile,1.35)*1.12+.02,sh*.9); c=mix(c,tile,solid); c+=vec3(1.,.62,.3)*flash*.55; a*=mix(fade,1.,solid); o=vec4(c*a,a*mix(.12,1.,max(max(solid,white*.6),sh))); }`;
  const sh = (k, s) => { const x = gl.createShader(k); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(x)); return x; };
  const upload = () => { if (!bmp) return; gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bmp); bmp = null; };
  const raf = self.requestAnimationFrame ? f => self.requestAnimationFrame(f) : f => setTimeout(() => f(performance.now()), 16);
  function frame(now) {
    if (over) return; const dt = Math.min(.05, last ? (now-last)/1000 : .016); last = now; t += dt; upload();
    const speed = quick ? 3 : .5; p = Math.min(want, p + dt*speed*(want >= 1 ? 1 : .5 + (want-p)*3)); // never rushes past the story, never runs ahead of the real loading
    if (p >= 1) { hold += dt; if (ending && hold > (quick ? 0 : .38)) { if (!e) post({ burst:1 }); e = Math.min(1, e + dt/(quick ? 1.1 : 2.5)); } }
    mw += (ms-mw)*(1-Math.exp(-dt*6)); ms *= Math.exp(-dt*1.2);
    gl.uniform1f(U.t, t); gl.uniform1f(U.p, p); gl.uniform1f(U.e, e); gl.uniform3f(U.M, mx, my, mw);
    gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.POINTS, 0, N);
    const n = Math.floor(p*100); if (n !== pct) post({ pct: pct = n });
    if (e >= 1) { over = true; post({ done:1 }); return; } raf(frame);
  }
  return m => {
    if (m.canvas) {
      const c = m.canvas; W = c.width = m.w; H = c.height = m.h; gl = c.getContext('webgl2', { alpha:false, antialias:false, powerPreference:'high-performance' }); if (!gl) throw Error('no webgl2');
      cell = Math.max(3, Math.round(Math.sqrt(W*H/m.count))); const cols = Math.ceil(W/cell), rows = Math.ceil(H/cell); N = cols*rows;
      const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw Error('link'); gl.useProgram(pr);
      const L = new Float32Array(N*2), pts = m.pts, np = pts.length/2; for (let i = 0; i < N; i++) { const j = Math.floor(Math.random()*np)*2; L[i*2] = pts[j] + (Math.random()-.5)*.006; L[i*2+1] = pts[j+1] + (Math.random()-.5)*.006; }
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, L, gl.STATIC_DRAW); const l = gl.getAttribLocation(pr, 'L'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
      U = {}; for (const k of ['R','C','G','M','t','p','e','S','Z']) U[k] = gl.getUniformLocation(pr, k);
      gl.uniform2f(U.R, W, H); gl.uniform2f(U.C, W/2, H*m.cy); gl.uniform3f(U.G, cols, rows, cell); gl.uniform1f(U.S, m.dpr); gl.uniform1f(U.Z, m.size);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([40,44,70,255]));
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR],[gl.TEXTURE_MAG_FILTER, gl.LINEAR],[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      gl.viewport(0, 0, W, H); gl.clearColor(14/255, 21/255, 44/255, 1); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); raf(frame);
    }
    if (m.bmp) bmp = m.bmp; if (m.want !== undefined) want = Math.max(want, m.want); if (m.end) { want = 1; ending = true; } if (m.quick) quick = true;
    if (m.move) { mx = m.move[0]; my = m.move[1]; ms = 1; } if (m.stop) over = true;
  };
}

// where the white of the logo is, as points from its centre
function logoPoints(d) {
  const c = document.createElement('canvas'); c.width = c.height = 288; const x = c.getContext('2d', { willReadFrequently:true }); x.scale(2, 2); x.fillStyle = '#fff'; x.fill(new Path2D(d), 'evenodd');
  const px = x.getImageData(0, 0, 288, 288).data, out = []; for (let i = 0; i < 288*288; i++) if (px[i*4+3] > 128) out.push((i%288)/288-.5, Math.floor(i/288)/288-.5);
  const edge = Math.floor(out.length*.09); for (let i = 0; i < edge; i++) { const a = Math.random()*6.2832, n = 5, q = Math.pow(Math.pow(Math.abs(Math.cos(a)), n) + Math.pow(Math.abs(Math.sin(a)), n), -1/n); out.push(Math.cos(a)*q*.5, Math.sin(a)*q*.5); }
  return new Float32Array(out);
}

export async function startIntro(logoPath) {
  const root = document.documentElement, box = document.createElement('div'); box.id = 'intro'; box.innerHTML = '<p aria-hidden="true"><b>0%</b> sorted</p><button type="button">Skip</button>'; document.body.append(box);
  const dpr = Math.min(devicePixelRatio || 1, 1.5), small = Math.min(innerWidth, innerHeight) < 700, w = Math.round(innerWidth*dpr), h = Math.round((box.offsetHeight || innerHeight)*dpr), cy = .44, size = Math.min(innerWidth*.46, innerHeight*.34, 300)*dpr;
  let send, finish; const done = new Promise(r => finish = r), pc = box.querySelector('b'), line = box.querySelector('p');
  line.style.top = `calc(${cy*100}% + ${size/dpr/2 + 30}px)`;
  const heard = m => { if (m.pct !== undefined) pc.textContent = m.pct + '%'; if (m.burst) box.classList.add('burst'); if (m.done) finish(); };
  const canvas = () => { const c = document.createElement('canvas'); box.prepend(c); return c; };
  const first = { w, h, dpr, cy, size, count: small ? 26000 : 46000, pts: logoPoints(logoPath) };
  try { // worker first; if it isn't allowed here, run on the page
    const wk = new Worker(URL.createObjectURL(new Blob([`const post=m=>postMessage(m);const run=(${engine})(post);onmessage=e=>{try{run(e.data)}catch(x){post({fail:String(x)})}};post({hi:1});`], { type:'text/javascript' })));
    await new Promise((ok, no) => { wk.onmessage = ok; wk.onerror = no; setTimeout(no, 700); });
    const c = canvas(), off = c.transferControlToOffscreen(); wk.onmessage = e => e.data.fail ? (console.warn('intro', e.data.fail), finish()) : heard(e.data); wk.postMessage({ ...first, canvas:off }, [off]); send = (m, tr) => wk.postMessage(m, tr || []); done.then(() => setTimeout(() => wk.terminate(), 400));
  } catch { box.querySelector('canvas')?.remove(); try { const run = engine(heard); run({ ...first, canvas:canvas() }); send = m => run(m); } catch { send = () => {}; finish(); } }
  const move = e => send({ move:[e.clientX*dpr, e.clientY*dpr] }); addEventListener('pointermove', move, { passive:true }); addEventListener('pointerdown', move, { passive:true });
  const hurry = () => send({ quick:1 }); let skipped; const skip = new Promise(r => skipped = r); box.querySelector('button').addEventListener('click', () => { hurry(); skipped(); });
  const esc = e => { if (e.key === 'Escape') { hurry(); skipped(); } }; addEventListener('keydown', esc); addEventListener('resize', finish);
  done.then(() => { removeEventListener('pointermove', move); removeEventListener('pointerdown', move); removeEventListener('keydown', esc); removeEventListener('resize', finish); });
  return { done, skip, progress: v => send({ want:v }), picture: b => send({ bmp:b }, [b]), end: () => send({ end:1 }),
    async leave() { root.classList.add('enter'); root.classList.remove('intro'); await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); box.classList.add('gone'); setTimeout(() => box.remove(), 700); setTimeout(() => root.classList.remove('enter'), 2600); } };
}
