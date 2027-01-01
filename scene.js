// The street: real geometry, light baked in Blender Cycles, one light channel per service.
import * as THREE from './v/three.js';
import { EffectComposer } from './v/addons/postprocessing/EffectComposer.js';
import { RenderPass } from './v/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from './v/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from './v/addons/postprocessing/ShaderPass.js';
import { OutputPass } from './v/addons/postprocessing/OutputPass.js';

export const GROUPS = ['night','lamps','shop','web','work','sun','seo','gads','meta','social','content','apps','ai','data','cloud'];
const COLOR = { night:[.36,.47,.80], sun:[1,.56,.32], lamps:[1,.6,.28], shop:[1,.64,.34], web:[.85,.92,1], work:[1,.64,.34], ai:[.42,.45,.48], data:[.35,.66,1], cloud:[.72,.86,1],
  seo:[1,.24,.17], gads:[1,.95,.9], meta:[.8,.88,1], social:[1,.13,.16], content:[1,.93,.85], apps:[1,.88,.7] };
const LETTER = '"Libre Caslon Text", Georgia, serif', UI = '"Instrument Sans", system-ui, sans-serif';
const rad = Math.PI / 180, clamp = (x,a=0,b=1) => Math.min(b, Math.max(a, x));
const ease = t => t < .5 ? 4*t*t*t : 1 - Math.pow(-2*t + 2, 3) / 2;

// Camera views: centre, size to fit, angle round, angle up, and which lights lead.
export const VIEWS = {
  home:                 { c:[-.05,5.25,0],    w:10.4, h:11.5, az:-12, el:-5 },
  websites:             { c:[-2.8,1.75,-.3],  w:4.0,  h:3.0,  az:12,  el:1,   on:'web' },
  seo:                  { c:[.8,8.95,0],      w:4.2,  h:4.2,  az:17,  el:-13, on:'seo' },
  'google-ads':         { c:[-2.35,9.3,-.3],  w:4.9,  h:3.8,  az:-16, el:-11, on:'gads' },
  'meta-ads':           { c:[12,1.95,5.2],    w:11.2, h:5.2,  az:-17, el:1,   on:'meta' },
  'social-media':       { c:[0,5.65,0],       w:3.8,  h:3.0,  az:-19, el:-15, on:'social' },
  'content-design':     { c:[-4.65,1.42,1.95], w:2.1,  h:2.3,  az:12,  el:3,   on:'content' },
  'ai-automation':      { c:[2.67,5.36,-1],   w:2.3,  h:1.7,  az:-3,  el:-3,  on:'ai' },
  'apps-software':      { c:[4.8,1.55,1.8],   w:2.7,  h:3.1,  az:-9,  el:2,   on:'apps' },
  'database-management':{ c:[-2.67,5.55,-.8], w:3.2,  h:2.6,  az:13,  el:-6,  on:'data' },
  'cloud-management':   { c:[3.05,9.45,0],    w:4.6,  h:3.9,  az:15,  el:-12, on:'cloud' },
  raklaw:               { c:[13.4,2.45,0],    w:6.3,  h:5.6,  az:9,   el:-2,  on:'work' },
  sapiyo:               { c:[7.7,2.5,0],      w:6.2,  h:5.6,  az:21,  el:-2,  on:'work' },
  frunchys:             { c:[-7.6,2.5,0],     w:6.3,  h:5.6,  az:2,   el:-2,  on:'work' },
  mehta:                { c:[-13.4,2.5,0],    w:6.3,  h:5.6,  az:-9,  el:-2,  on:'work' },
  process:              { c:[2.4,4.6,0],      w:14,   h:9.8,  az:-44, el:-3 },
  about:                { c:[0,3.5,0],        w:9.8,  h:7.6,  az:17,  el:-3 },
  contact:              { c:[1.5,1.62,0],     w:3.2,  h:2.9,  az:-10, el:0,   on:'shop' },
};

// 'seo~' is the seo view from a step to the side; more ~ means a further step
const root = n => n.replace(/~+$/, ''), turned = {};
function view(n) { const k = n.length - root(n).length, v = VIEWS[root(n)]; if (root(n) === 'seo' || root(n) === 'contact') return v; return k ? turned[n] ??= { ...v, w:v.w*(1+.1*k), h:v.h*(1+.1*k), az:v.az + (v.az > 0 ? -7 : 7)*k } : v; }
const unpack = ({ gzip_base64:s }) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); };

// geometry is stored as differences with bytes apart (see squeeze.py); put it back in place
function restore(buf, mesh) {
  const u8 = new Uint8Array(buf), seg = (o,n,c,b) => {
    const src = u8.slice(o, o+n*b), rows = n/c, T = b === 1 ? Uint8Array : b === 2 ? Uint16Array : Uint32Array, out = new T(buf, o, n);
    for (let k = 0; k < c; k++) { let p = 0; for (let r = 0; r < rows; r++) { const q = k*rows + r; let d = 0; for (let y = b-1; y >= 0; y--) d = (d << 8) | src[y*n + q]; if (b > 1) d = (d >>> 1) ^ -(d & 1); p += d; out[r*c + k] = p; p = out[r*c + k]; } }
  };
  for (const m of mesh) { seg(m.p, m.v*4, 4, 2); seg(m.no, m.v*4, 4, 1); seg(m.u, m.v*2, 2, 2); seg(m.c, m.v*4, 4, 1); seg(m.x, m.i, 1, m.wide ? 4 : 2); } return buf;
}

export async function createStreet(canvas, { onProgress, reduce }) {
  const small = Math.min(innerWidth, innerHeight) < 700;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias:false, powerPreference:'high-performance' });
  let ratio = Math.min(devicePixelRatio || 1, small ? 1.75 : 1.6);
  renderer.toneMapping = THREE.AgXToneMapping; renderer.toneMappingExposure = 1.0;
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, .4, 320);

  /* ---------- load ---------- */
  const base = new URL('./a/', import.meta.url).href;
  const info = await (await fetch(base + 'street.json')).json();
  const lite = small ? 's/' : ''; // phones get half-size textures
  const imgs = ['A','B','R','T'].map(n => [n, base + lite + n + '.webp']);
  const maps = Object.keys(info.max).map(n => [n, base + lite + n + '.webp']);
  let done = 0; const total = imgs.length + maps.length + 1, tick = () => onProgress(++done / total);
  const tex = {}, loader = new THREE.TextureLoader();
  const load = async ([n, url], srgb) => { const t = await loader.loadAsync(url); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = aniso; tex[n] = t; tick(); };
  const [buf] = await Promise.all([ fetch(base + 'geometry.json').then(r => { if (!r.ok) throw Error('geometry'); return r.json(); }).then(unpack).then(b => (tick(), restore(b, info.mesh))),
    ...imgs.map(i => load(i, true)), ...maps.map(m => load(m, false)) ]);

  /* ---------- pack three light maps into each RGB texture ---------- */
  const level = {}, colorV = {}; GROUPS.forEach(g => { level[g] = 0; colorV[g] = new THREE.Vector3(); });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), qcam = new THREE.OrthographicCamera(-1,1,1,-1,0,1);
  const black = new THREE.DataTexture(new Uint8Array(4), 1, 1); black.needsUpdate = true;
  const light = {};
  for (const a of ['A','B','G','R','T']) light[a] = [0,1,2,3,4].map(k => {
    const src = [0,1,2].map(c => tex[a + '_' + GROUPS[k*3 + c]]), im = (src.find(Boolean) || black).image;
    const rt = new THREE.WebGLRenderTarget(im.width, im.height, { generateMipmaps: im.width > 1, minFilter: im.width > 1 ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter, depthBuffer:false });
    rt.texture.anisotropy = 4;
    quad.material = new THREE.ShaderMaterial({ uniforms:{ a:{value:src[0]||black}, b:{value:src[1]||black}, c:{value:src[2]||black} },
      vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', depthTest:false,
      fragmentShader:'uniform sampler2D a,b,c;varying vec2 u;void main(){gl_FragColor=vec4(texture2D(a,u).r,texture2D(b,u).r,texture2D(c,u).r,1.);}' });
    renderer.setRenderTarget(rt); renderer.render(quad, qcam); renderer.setRenderTarget(null);
    src.forEach(t => t && t.dispose()); quad.material.dispose(); return rt.texture;
  });

  /* ---------- a small painted night to reflect ---------- */
  const env = canvasTex(1024, 512, (g,w,h) => {
    let k = g.createLinearGradient(0,0,0,h); k.addColorStop(0,'#5b74a6'); k.addColorStop(.30,'#8fa0c4'); k.addColorStop(.43,'#d9b3a6'); k.addColorStop(.495,'#f0b48c'); k.addColorStop(.505,'#4a4448'); k.addColorStop(.62,'#2f2d33'); k.addColorStop(1,'#1d1c21'); g.fillStyle = k; g.fillRect(0,0,w,h);
    for (let i=0;i<34;i++) { const bw=22+((i*53)%30), x=(i*31)%w, bh=h*(.035+.075*(((i*37)%10)/10)); g.fillStyle=['#5b5564','#6a5d66','#4b4a5a'][i%3]; g.fillRect(x,h*.5-bh,bw,bh); g.fillStyle='#ffd79a'; for (let y=h*.5-bh+4;y<h*.5-3;y+=6) for (let q=3;q<bw-3;q+=6) if ((q*7+y*3+i|0)%3) g.fillRect(x+q,y,2.4,3); }
  });
  env.generateMipmaps = true; env.minFilter = THREE.LinearMipmapLinearFilter; env.wrapS = THREE.RepeatWrapping;

  const FOG = `uniform vec3 fogC; vec3 haze(vec3 c, vec3 w){ float d=length(w-cameraPosition); float f=1.-exp(-pow(max(d-9.,0.)*.021,1.6)); f=max(f*.42,smoothstep(21.,26.,abs(w.x))); return mix(c,fogC,f); }`;
  const ENV = `uniform sampler2D env; vec3 sky(vec3 d,float l){ return textureLod(env,vec2(atan(d.z,d.x)*.15915+.5,acos(clamp(d.y,-1.,1.))*.31831),l).rgb; }`;
  const fogC = { value:new THREE.Color(.20,.205,.30) }, envU = { value:env };
  const maxV = a => [0,1,2,3,4].map(k => new THREE.Vector3(...[0,1,2].map(c => info.max[a + '_' + GROUPS[k*3+c]] || 0)));
  const mats3 = [0,1,2,3,4].map(() => new THREE.Matrix3());

  const picks = info.lights.filter(l => (l.kind === 'SPOT' && ['shop','work','sun','seo'].includes(l.grp)) || ['lamps','apps','content','social'].includes(l.grp) && l.kind === 'POINT').slice(0, 16);
  const NL = picks.length, lp = picks.map(l => new THREE.Vector3(...l.pos)), lc = picks.map(() => new THREE.Vector3());
  const lit = a => ({ uniforms: { m0:{value:light[a][0]}, m1:{value:light[a][1]}, m2:{value:light[a][2]}, m3:{value:light[a][3]}, m4:{value:light[a][4]}, mx:{value:maxV(a)}, mc:{value:mats3}, env:envU, fogC, lp:{value:lp}, lc:{value:lc} } });
  const LIT = `uniform sampler2D m0,m1,m2,m3,m4; uniform vec3 mx[5]; uniform mat3 mc[5];
    vec3 irr(vec2 u){ vec3 a=texture2D(m0,u).rgb,b=texture2D(m1,u).rgb,c=texture2D(m2,u).rgb,d=texture2D(m3,u).rgb,e=texture2D(m4,u).rgb; return mc[0]*(a*a*mx[0])+mc[1]*(b*b*mx[1])+mc[2]*(c*c*mx[2])+mc[3]*(d*d*mx[3])+mc[4]*(e*e*mx[4]); }`;
  const baked = a => { const m = lit(a); m.uniforms.map = { value:tex[a] };
    return new THREE.ShaderMaterial({ ...m, vertexShader:`attribute vec2 rm; varying vec2 u,r; varying vec3 n,w; void main(){ u=uv; r=rm; n=mat3(modelMatrix)*normal; vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }`,
      fragmentShader:`${LIT}${ENV}${FOG} uniform sampler2D map; uniform vec3 lp[${NL}],lc[${NL}]; varying vec2 u,r; varying vec3 n,w;
      void main(){ vec3 A=texture2D(map,u).rgb, I=irr(u), N=normalize(n), V=normalize(cameraPosition-w); if(dot(N,V)<0.) N=-N;
        float ro=clamp(r.x,.08,1.), me=r.y; vec3 F0=mix(vec3(.04),A,me); float f=pow(1.-max(dot(N,V),0.),5.); vec3 F=F0+(max(vec3(1.-ro),F0)-F0)*f;
        float occ=clamp(dot(I,vec3(.4))*2.2+.12,0.,1.);
        vec3 S=sky(reflect(-V,N),ro*7.)*F*1.6*occ; 
        if(ro<.62){ float a2=ro*ro; a2*=a2; for(int i=0;i<${NL};i++){ vec3 L=lp[i]-w; float d2=dot(L,L); if(d2>40.) continue; L*=inversesqrt(d2); vec3 H=normalize(L+V); float nh=max(dot(N,H),0.),q=nh*nh*(a2-1.)+1.; S+=lc[i]*F*min(a2/(3.14*q*q)*.25,18.)*max(dot(N,L),0.)/(d2+.15); } }
        gl_FragColor=vec4(haze(A*(1.-me*.2)*I*(1.+me*.6)+S,w),1.); }` }); };

  /* ---------- wet ground with a true mirrored reflection ---------- */
  const mirror = new THREE.WebGLRenderTarget(4,4,{ type:THREE.HalfFloatType, generateMipmaps:true, minFilter:THREE.LinearMipmapLinearFilter });
  const mirrorCam = new THREE.PerspectiveCamera(), mirrorM = { value:new THREE.Matrix4() };
  const groundMat = (() => { const m = lit('G'); m.uniforms.mir = { value:mirror.texture }; m.uniforms.mm = mirrorM;
    return new THREE.ShaderMaterial({ ...m, vertexShader:`attribute vec2 rm; varying vec2 u; varying vec3 w,n; varying vec4 q; uniform mat4 mm; void main(){ n=normal; vec4 p=modelMatrix*vec4(position,1.); if(p.z>15.9) p.z=80.; if(abs(p.x)>25.9) p.x*=3.; u=vec2(0.); w=p.xyz; q=mm*p; gl_Position=projectionMatrix*viewMatrix*p; }`,
      fragmentShader:`${LIT}${ENV}${FOG} uniform sampler2D mir; varying vec2 u; varying vec3 w,n; varying vec4 q;
      float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
      float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      float fb(vec2 p){ float s=0.,a=.5; for(int i=0;i<5;i++){ s+=a*ns(p); p=p*2.03+7.1; a*=.5; } return s; }
      void main(){ vec2 lu=clamp(vec2((w.x+26.)/52.,1.-(16.-w.z)/16.6),.002,.998); vec2 g=w.xz; float px=length(fwidth(g)); float big=fb(g*.55), fine=mix(fb(g*7.),.5,clamp(px*3.,0.,1.)); vec3 A; float wet, bump;
        float Y=w.z;
        if(Y<3.1){ float row=floor(Y/.6); vec2 c=vec2(g.x/.9+mod(row,2.)*.5,Y/.6), k=fract(c), id=floor(c); vec2 e=min(k,1.-k)*vec2(.9,.6); float j=smoothstep(.004-px,.010+px,min(e.x,e.y)); 
          A=mix(vec3(.045),vec3(.24,.225,.21)*(.72+.45*h(id))*(.55+.8*fine),j); wet=smoothstep(.38,.66,big)*j; bump=.55; }
        else if(Y<3.265){ A=vec3(.33,.32,.30)*(.5+.9*fine); wet=.25; bump=.8; }
        else { float gr=mix(h(floor(g*190.)),.5,clamp(px*70.,0.,1.)); A=vec3(.055)*(.5+gr)*(.6+.9*big); float l=min(abs(Y-3.52),abs(Y-3.74)); float y=1.-smoothstep(.05-px*.5,.055+px*.5,l); A=mix(A,vec3(.5,.31,.03)*(.45+.9*fine),y*(.55+.45*smoothstep(.3,.5,fine))); wet=.45+.55*smoothstep(.36,.6,big); bump=1.; }
        vec3 V=normalize(cameraPosition-w); float F=.035+.965*pow(1.-max(V.y,0.),5.); vec2 uvm=q.xy/q.w;
        vec2 nn=vec2(fb(g*vec2(9.,5.))-.5,fb(g*vec2(5.,9.)+31.)-.5); float sp=mix(.045,.010,wet)*bump+.006; vec3 R=vec3(0.); float tw=0.;
        float jt=h(gl_FragCoord.xy); for(int i=0;i<9;i++){ float t=(float(i)+jt)/9.*2.-1.; float ww=1.-t*t*.8; R+=min(textureLod(mir,uvm+nn*vec2(.022,.05)*bump+vec2(t*sp*.16,t*sp*1.5),mix(3.2,1.2,wet)).rgb,vec3(5.))*ww; tw+=ww; } R/=tw;
        vec3 c=A*mix(1.,.62,wet)*irr(lu)+R*F*mix(.30,1.55,wet)+R*wet*.055;
        gl_FragColor=vec4(haze(c,w),1.); }` }); })();

  /* ---------- lettering and screens ---------- */
  const names = { biz:'' }, screens = {};
  const glow = (t, lv, k=1) => { const m = new THREE.ShaderMaterial({ uniforms:{ map:{value:t}, k:{value:k}, amb:{value:new THREE.Vector3(.17,.18,.23)}, fogC }, vertexShader:'varying vec2 u; varying vec3 w; void main(){u=uv; vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader:`${FOG} uniform sampler2D map; uniform float k; uniform vec3 amb; varying vec2 u; varying vec3 w; void main(){ vec4 t=texture2D(map,u); gl_FragColor=vec4(haze(t.rgb*(amb+k),w),t.a); }` }); m.lv = lv; return m; };
  const solid = (col, lv, k) => { const m = new THREE.ShaderMaterial({ uniforms:{ c:{value:new THREE.Vector3(...col)}, k:{value:0}, off:{value:new THREE.Vector3(...col.map(x => x*.16+.10))} }, vertexShader:'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader:'uniform vec3 c,off; uniform float k; void main(){gl_FragColor=vec4(off+c*k,1.);}' }); m.lv = lv; m.kk = k; return m; };
  const gloss = (col, grp) => { const m = new THREE.ShaderMaterial({ uniforms:{ c:{value:new THREE.Vector3(...col)}, env:envU, fogC, g:{value:0}, s:{value:0}, sp:{value:grp && col[1] > .5 ? .12 : 1} }, vertexShader:'varying vec3 n,w; void main(){ n=mat3(modelMatrix)*normal; vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }',
    fragmentShader:`${ENV}${FOG} uniform vec3 c; uniform float g,s,sp; varying vec3 n,w; void main(){ vec3 N=normalize(n),V=normalize(cameraPosition-w),R=reflect(-V,N); float f=.05+.95*pow(1.-max(dot(N,V),0.),5.);
      float key=max(dot(N,normalize(vec3(-.35,.45,.8))),0.), warm=max(dot(N,normalize(vec3(-.3,-.8,.5))),0.), rim=pow(1.-max(dot(N,V),0.),2.5);
      float sn=max(dot(N,normalize(vec3(-.36,.32,.45))),0.); vec3 d=c*(vec3(.20,.25,.40)*(.55+.45*N.y)+vec3(.85,.5,.3)*sn*.5+s*.35*warm*vec3(1.,.7,.4)+g*(.18+1.35*key*mix(1.,smoothstep(-1.,1.,N.y),step(sp,.5))+.22*rim));
      float box=smoothstep(.055,.03,abs(R.x+.38))*smoothstep(.34,.28,abs(R.y-.38))*step(0.,R.z), box2=smoothstep(.10,.05,abs(R.x-.62))*smoothstep(.5,.4,abs(R.y-.2))*step(0.,R.z);
      vec3 S=sky(R,1.5)*f*3.+(box*1.5+box2*.35)*(.25+g)*vec3(1.,.96,.9)*(.3+f);
      gl_FragColor=vec4(haze(d+S*sp,w),1.); }` }); m.lv = grp; return m; };

  function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; t.redraw = d => { g.clearRect(0,0,w,h); (d||draw)(g,w,h); t.needsUpdate = true; }; return t; }
  const fit = (g, s, max, px, font, wt='700') => { do { g.font = `${wt} ${px}px ${font}`; px -= 2; } while (g.measureText(s).width > max && px > 10); return px + 2; };
  const fascia = (get, bg, ink) => canvasTex(2048, 164, (g,w,h) => { g.fillStyle = bg; g.fillRect(0,0,w,h); const s = get().toUpperCase(); g.textAlign = 'center'; g.textBaseline = 'middle'; g.letterSpacing = '14px'; fit(g, s, w-160, 122, LETTER); g.fillStyle = '#0007'; g.fillText(s, w/2+5, h/2+11); g.fillStyle = ink; g.fillText(s, w/2, h/2+6); });
  const biz = () => names.biz || 'Your Business';
  const wrap = (g, s, x, y, max, lh) => { let l = ''; for (const wd of s.split(' ')) { if (l && g.measureText(l + ' ' + wd).width > max) { g.fillText(l, x, y); y += lh; l = wd; } else l = l ? l + ' ' + wd : wd; } g.fillText(l, x, y); return y + lh; };
  const text = (g, s, x, y, px, col, wt=600, al='left', max=0) => { g.textAlign = al; g.textBaseline = 'alphabetic'; g.fillStyle = col; if (max) fit(g, s, max, px, UI, wt); else g.font = `${wt} ${px}px ${UI}`; g.fillText(s, x, y); };
  const pill = (g, x, y, w, h, r, col) => { g.fillStyle = col; g.beginPath(); g.roundRect(x,y,w,h,r); g.fill(); };
  // a quiet architectural picture that suits any trade
  const offices = (g, x, y, w, h, r=0, sky=['#f2b27a','#c65f3f','#33405f']) => { g.save(); g.beginPath(); g.roundRect(x,y,w,h,r); g.clip(); const k = g.createLinearGradient(0,y,0,y+h); k.addColorStop(0,sky[2]); k.addColorStop(.55,sky[1]); k.addColorStop(1,sky[0]); g.fillStyle = k; g.fillRect(x,y,w,h);
    [[.0,.42,.24,'#26304a'],[.2,.62,.2,'#1b2338'],[.37,.34,.26,'#2d3a5a'],[.6,.74,.2,'#151c2f'],[.78,.5,.25,'#222c46']].forEach(([a,t,b,c],n) => { const bx=x+a*w, bw=b*w, bh=t*h, by=y+h-bh; g.fillStyle=c; g.fillRect(bx,by,bw,bh); const q=w*.022; for (let i=q; i<bw-q; i+=q*2.1) for (let m=q; m<bh-q; m+=q*2.6) { if ((i*7+m*13+n*31|0)%5<2) { g.fillStyle='#ffd9a0'; g.globalAlpha=.85; } else { g.fillStyle='#8fa5cf'; g.globalAlpha=.16; } g.fillRect(bx+i,by+m,q*1.2,q*1.5); } g.globalAlpha=1; }); g.restore(); };
  const heart = (g, x, y, s) => { g.beginPath(); g.moveTo(x,y+s*.3); g.bezierCurveTo(x,y-s*.1,x-s*.5,y-s*.1,x-s*.5,y+s*.28); g.bezierCurveTo(x-s*.5,y+s*.6,x-s*.1,y+s*.8,x,y+s); g.bezierCurveTo(x+s*.1,y+s*.8,x+s*.5,y+s*.6,x+s*.5,y+s*.28); g.bezierCurveTo(x+s*.5,y-s*.1,x,y-s*.1,x,y+s*.3); };
  const avatar = (g, x, y, r) => { const k = g.createLinearGradient(x-r,y+r,x+r,y-r); k.addColorStop(0,'#f6a53c'); k.addColorStop(.5,'#e2456b'); k.addColorStop(1,'#8a3fd1'); g.fillStyle = k; g.beginPath(); g.arc(x,y,r,0,7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x,y,r*.88,0,7); g.fill(); g.fillStyle = '#1c2740'; g.beginPath(); g.arc(x,y,r*.78,0,7); g.fill(); text(g, biz()[0].toUpperCase(), x, y+r*.3, r*.86, '#fff', 600, 'center'); };
  const T = {
    SIGN: canvasTex(2624, 160, (g,w,h) => { g.fillStyle='#0b0b0c'; g.fillRect(0,0,w,h); g.letterSpacing='6px'; g.textBaseline='middle'; g.textAlign='center'; fit(g,biz(),w*.7,112,UI,'600'); g.fillStyle='#fff6e6'; g.fillText(biz(),w/2,h/2+6); }),
    LOBBY: canvasTex(1360, 200, (g,w,h) => { g.textBaseline='middle'; g.textAlign='center'; fit(g,biz(),w-40,150,UI,'600'); g.shadowColor='#ffcf8c'; g.shadowBlur=26; g.fillStyle='#fffaf0'; g.fillText(biz(),w/2,h/2+4); g.shadowBlur=0; }),
    OPEN: canvasTex(500, 260, (g,w,h) => { text(g,'Welcome',w/2,130,96,'#fffaf0',600,'center'); text(g,'Come on in',w/2,200,50,'#fffaf0',400,'center'); }),
    S_FRUNCHYS: fascia(() => 'Frunchys', '#2c0d2a', '#e6c587'), S_MEHTA: fascia(() => 'Mehta Lawyers', '#17110c', '#f3e6cd'), S_RAKLAW: canvasTex(2048, 164, (g,w,h) => { g.fillStyle='#17181c'; g.fillRect(0,0,w,h); g.textAlign='center'; g.textBaseline='middle'; g.letterSpacing='6px'; fit(g,'RakLAW Solicitors',w-160,116,LETTER); g.fillStyle='#e0b268'; g.fillText('RakLAW Solicitors',w/2,h/2+6); }), S_SAPIYO: fascia(() => 'Sapiyo', '#0b0a0a', '#f6f2ea'),
    WEB: canvasTex(1360, 850, (g,w,h) => { g.fillStyle='#f7f5f1'; g.fillRect(0,0,w,h); text(g,biz(),64,92,40,'#141a28',700,'left',480); text(g,'Services     About     Contact',w-64,90,25,'#141a28',500,'right');
      g.fillStyle='#141a28'; g.textAlign='left'; g.font=`600 98px ${UI}`; const y=wrap(g,'Good people. Great work.',64,300,600,102); g.fillStyle='#4d5462'; g.font=`400 29px ${UI}`; wrap(g,'See how we can help you, then book a time that suits.',64,y-32,520,42); pill(g,64,y+84,236,76,14,'#1d4fd8'); text(g,'Book a call',182,y+133,30,'#fff',600,'center'); offices(g,730,160,w-730-64,h-160-64,26); }),
    BILL: canvasTex(2048, 1024, (g,w,h) => { g.fillStyle='#fbfaf7'; g.fillRect(0,0,w,h); g.fillStyle='#fff'; g.strokeStyle='#8d877c'; g.lineWidth=7; g.beginPath(); g.roundRect(110,110,w-220,170,85); g.fill(); g.stroke(); g.strokeStyle='#4a463f'; g.lineWidth=11; g.beginPath(); g.arc(215,188,32,0,7); g.moveTo(239,212); g.lineTo(266,239); g.stroke(); text(g,'best near me',320,221,76,'#2a2622',400); text(g,'Sponsored',118,410,52,'#1b1713',700); text(g,biz(),110,630,210,'#1746b0',600,'left',w-240); text(g,'The team people recommend.',118,770,74,'#45403a',400); pill(g,118,850,w*.62,28,8,'#e8e3d8'); pill(g,118,905,w*.45,28,8,'#e8e3d8'); }),
    BUSAD: canvasTex(2456, 320, (g,w,h) => { g.fillStyle='#fdfcfa'; g.fillRect(0,0,w,h); avatar(g,170,h/2,108); text(g,biz(),318,150,92,'#111522',700,'left',620); text(g,'Sponsored',320,232,56,'#30343f',500); g.fillStyle='#111522'; g.font=`600 96px ${UI}`; g.textAlign='left'; g.fillText('Right people.',1010,142); g.fillText('Right time.',1010,250); g.fillStyle='#e8344e'; heart(g,1765,98,118); g.fill(); g.strokeStyle='#111522'; g.lineWidth=13; g.lineJoin='round'; g.beginPath(); g.arc(1925,154,52,2.4,8.2); g.lineTo(1877,214); g.closePath(); g.stroke(); pill(g,2046,96,350,130,30,'#1668e3'); text(g,'Learn more',2221,180,58,'#fff',600,'center'); }),
    BUSREAR: canvasTex(1100, 486, (g,w,h) => { g.fillStyle='#fdfcfa'; g.fillRect(0,0,w,h); avatar(g,150,150,92); text(g,biz(),280,170,80,'#111522',700,'left',760); pill(g,60,300,w-120,130,28,'#1668e3'); text(g,'Learn more',w/2,386,66,'#fff',600,'center'); }),
    BUSNO: canvasTex(480, 160, (g,w,h) => { g.fillStyle='#0a0a0a'; g.fillRect(0,0,w,h); text(g,'10 City',w/2,112,96,'#ffb02e',600,'center'); }),
    REEL: canvasTex(1040, 600, (g,w,h) => { offices(g,0,0,w,h,0,['#ffcf94','#d97b4d','#3b4a70']); g.fillStyle='#0006'; g.fillRect(0,0,w,h); text(g,biz(),w/2,330,96,'#fff',600,'center',w-160); g.strokeStyle='#ffffffcc'; g.lineWidth=5; for (const [x,y,a,b] of [[50,50,1,1],[w-50,50,-1,1],[50,h-50,1,-1],[w-50,h-50,-1,-1]]) { g.beginPath(); g.moveTo(x+a*70,y); g.lineTo(x,y); g.lineTo(x,y+b*70); g.stroke(); } g.fillStyle='#ff3b30'; g.beginPath(); g.arc(98,104,14,0,7); g.fill(); text(g,'REC',126,118,38,'#fff',700); text(g,'4K  25fps',w-86,118,34,'#fff',500,'right'); }),
    APP: canvasTex(880, 1840, (g,w,h) => { g.fillStyle='#08090b'; g.beginPath(); g.roundRect(0,0,w,h,128); g.fill(); g.save(); g.beginPath(); g.roundRect(20,20,w-40,h-40,110); g.clip(); g.fillStyle='#f4f5f8'; g.fillRect(0,0,w,h); offices(g,0,0,w,620); g.fillStyle='#0b122266'; g.fillRect(0,0,w,620); pill(g,w/2-125,52,250,66,33,'#08090b'); text(g,'Good morning',76,420,46,'#fff',400); text(g,biz(),74,510,88,'#fff',600,'left',w-150);
      text(g,'Today',76,730,54,'#111522',600); [['09:30','Client call','#1668e3'],['11:00','New enquiry','#e2456b'],['14:15','Project review','#1a936f'],['16:00','Invoice sent','#e08b1d']].forEach(([a,b,c],i) => { const y=780+i*170; pill(g,60,y,w-120,146,34,'#fff'); pill(g,92,y+34,12,78,6,c); text(g,b,136,y+90,46,'#111522',600); text(g,a,w-100,y+90,42,'#3f4552',500,'right'); }); pill(g,60,1520,w-120,150,44,'#1668e3'); text(g,'Book an appointment',w/2,1613,52,'#fff',600,'center'); pill(g,w/2-150,1762,300,12,6,'#111522'); g.restore(); }),
  };
  const card = (w, h, draw) => canvasTex(w, h, (g) => { g.shadowColor='#0008'; g.shadowBlur=22; g.shadowOffsetY=10; pill(g,26,20,w-52,h-52,40,'#fff'); g.shadowColor='#0000'; draw(g,w,h); });
  const CARDS = [
    [card(760,250,(g) => { pill(g,62,62,100,100,30,'#1a936f'); g.strokeStyle='#fff'; g.lineWidth=13; g.lineCap=g.lineJoin='round'; g.beginPath(); g.moveTo(88,114); g.lineTo(107,134); g.lineTo(138,92); g.stroke(); text(g,'New booking',196,108,50,'#111522',600); text(g,'Tomorrow, 10:00',196,164,40,'#3f4552',400); }), .74, .243, -.62, .93, .30],
    [card(620,430,(g) => { text(g,'This month',70,104,44,'#111522',600); [.35,.5,.42,.62,.7,.92].forEach((v,i) => pill(g,72+i*82,350-v*200,54,v*200,14,i===5?'#1668e3':'#c9d8f6')); }), .56, .388, .62, .02, .40],
    [card(760,250,(g) => { pill(g,62,62,100,100,50,'#e2456b'); g.fillStyle='#fff'; heart(g,112,86,54); g.fill(); text(g,'New message',196,108,50,'#111522',600); text(g,'Tap to reply',196,164,40,'#3f4552',400); }), .74, .243, -.60, -.70, .24],
  ];
  const LV = { SIGN:'shop', LOBBY:'shop', OPEN:'shop', WEB:'web', BILL:'gads', BUSAD:'meta', BUSREAR:'meta', BUSNO:'meta', REEL:'content', APP:'apps', S_FRUNCHYS:'work', S_MEHTA:'work', S_SAPIYO:'work', S_RAKLAW:'work' };
  const GAIN = { SIGN:1.05, LOBBY:1.1, OPEN:.85, WEB:.55, BILL:.5, BUSAD:.46, BUSREAR:.46, BUSNO:1.4, REEL:.95, APP:.66, S_FRUNCHYS:.85, S_MEHTA:.8, S_SAPIYO:.9, S_RAKLAW:.95 };

  /* ---------- geometry ---------- */
  const M = { BAKE_A:baked('A'), BAKE_B:baked('B'), BAKE_R:baked('R'), BAKE_T:baked('T'), BAKE_G:groundMat, neon:solid([1,.05,.09],'social',4.2), neonw:solid([1,.72,.66],'social',2.0), headlamp:solid([1,.94,.82],'meta',3.2), taillamp:solid([1,.04,.03],'meta',2.2), tether:solid([.5,.55,.6],'cloud',.25), cloud:gloss([.60,.66,.74],'cloud'), lens:gloss([.02,.03,.06],'content'), bulb:solid([1,.72,.42],'shop',3.4), lampbulb:solid([1,.6,.26],'lamps',12), pin:gloss([.78,.012,.012],'seo'), pindot:gloss([.9,.88,.84],'seo') };
  const rackM = new THREE.ShaderMaterial({ uniforms:{ k:{value:0}, t:{value:0} }, vertexShader:'varying vec2 u; varying float id; void main(){u=uv; vec4 p=modelMatrix*vec4(position,1.); id=floor(p.x*1.6); gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader:`varying vec2 u; varying float id; uniform float k,t; float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
      void main(){ vec2 g=vec2(u.x,u.y*15.); float r=floor(g.y),y=fract(g.y); float s=h(vec2(r,id)); float face=smoothstep(.0,.05,y)*smoothstep(1.,.95,y); vec3 c=vec3(.017,.019,.024)*(.6+.6*y)*face; c*=mix(1.,.55+.45*step(.5,fract(u.x*46.)),step(.35,u.x)*step(.25,y)*step(y,.75));
      vec2 q=vec2(u.x*26.,y*3.); vec2 i=floor(q),f=fract(q)-.5; float on=step(i.x,7.+s*3.)*step(.5,i.x)*step(.5,i.y)*step(i.y,1.5); float bl=h(vec2(i.x+r*31.,floor(t*(1.5+4.*h(vec2(i.x,r+id)))))); vec3 L=mix(vec3(.08,.75,1.),vec3(.1,1.,.45),step(.62,h(vec2(i.x*3.,r+id)))); L=mix(L,vec3(1.,.45,.08),step(.93,h(vec2(i.x*7.,r-id)))); 
      float d=smoothstep(.46,.2,max(abs(f.x),abs(f.y)*1.15)); c+=L*d*on*(.35+2.4*step(.38,bl)); c+=vec3(.06,.5,1.)*3.*smoothstep(.012,.0,abs(u.x-.965))*face; gl_FragColor=vec4(c*(k+.03),1.); }` }); rackM.lv = 'data'; rackM.kk = 1.1; M.RACK = rackM;
  const glassM = new THREE.ShaderMaterial({ uniforms:{ env:envU }, transparent:true, depthWrite:false, blending:THREE.AdditiveBlending, vertexShader:'varying vec3 n,w; void main(){ n=mat3(modelMatrix)*normal; vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }',
    fragmentShader:`${ENV} varying vec3 n,w; void main(){ vec3 V=normalize(cameraPosition-w),N=normalize(n); float f=.05+.95*pow(1.-abs(dot(N,V)),5.); vec3 R=reflect(-V,N); float streak=smoothstep(.10,.0,abs(fract((w.x*.8+w.y*.55)*.42)-.5))*.012; gl_FragColor=vec4(sky(R,.8)*f*1.5+streak*vec3(.6,.75,1.),1.); }` });
  const bot = new THREE.Group(); scene.add(bot); const pinG = new THREE.Group(), cloudG = new THREE.Group(); scene.add(pinG, cloudG);
  for (const m of info.mesh) {
    const g = new THREE.BufferGeometry(), P = new Uint16Array(buf, m.p, m.v*4), pos = new Float32Array(m.v*3);
    for (let i=0;i<m.v;i++) for (let c=0;c<3;c++) pos[i*3+c] = P[i*4+c]/65535*m.sz[c] + m.lo[c];
    if (m.n === 'pindot') for (let i=0;i<m.v;i++) pos[i*3+2] += .085;
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(new Int8Array(buf, m.no, m.v*4), 4), 3, 0, true));
    const key = m.n.split('.')[0], uv = new Uint16Array(buf, m.u, m.v*2); if (T[key]) for (let i=1;i<uv.length;i+=2) uv[i] = 65535 - uv[i];
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2, true));
    g.setAttribute('rm', new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(new Uint8Array(buf, m.c, m.v*4), 4), 2, 0, true));
    g.setIndex(new THREE.BufferAttribute(m.wide ? new Uint32Array(buf, m.x, m.i) : new Uint16Array(buf, m.x, m.i), 1));
    let mat = M[key]; if (key === 'glass') mat = glassM; if (T[key]) { mat = glow(T[key], LV[key], 0); mat.kk = GAIN[key]; mat.transparent = ['LOBBY','OPEN','APP'].includes(key); screens[key] = mat; }
    mat.side = key === 'pin' || key === 'glass' || T[key] ? THREE.DoubleSide : THREE.DoubleSide;
    const o = new THREE.Mesh(g, mat); o.name = key; (m.bot ? bot : key.startsWith('pin') ? pinG : key === 'cloud' || key === 'tether' ? cloudG : scene).add(o); if (key === 'glass') o.renderOrder = 5; if (key === 'BAKE_G') o.userData.ground = true;
  }
  const tint = glassM.clone(); tint.uniforms.env = envU; tint.blending = THREE.NormalBlending; tint.fragmentShader = `${ENV} varying vec3 n,w; void main(){ vec3 V=normalize(cameraPosition-w),N=normalize(n); if(dot(N,V)<0.) N=-N; vec3 R=reflect(-V,N); float f=.06+.94*pow(1.-dot(N,V),5.); float a=.5; vec3 c=vec3(.006,.009,.014)+sky(R,1.2)*(f*2.2+.10)+vec3(.05,.065,.09)*smoothstep(.16,.0,abs(fract((w.x*.55+w.y*.5)*.3)-.5)); gl_FragColor=vec4(c,a); }`;
  bot.children.forEach(o => { if (o.name === 'glass') o.material = tint; });
  scene.children.forEach(o => { if (o.name === 'LOBBY') o.visible = false; });
  /* the app lifts off the phone */
  const phone = new THREE.Group(); phone.position.set(4.85, 1.42, 1.8); phone.rotation.y = -.3; scene.add(phone);
  const cards = CARDS.map(([t,w,h,x,y,z]) => { const m = glow(t, 'apps', 0); m.kk = .7; m.transparent = true; m.depthWrite = false; screens['card'+x] = m; const o = new THREE.Mesh(new THREE.PlaneGeometry(w,h), m); o.position.set(x,y,z); o.userData.p = [x,y,z]; o.renderOrder = 6; t.flipY = true; t.needsUpdate = true; phone.add(o); return o; });
  /* a shadow that travels with the bus */
  const shade = new THREE.Mesh(new THREE.PlaneGeometry(10.4, 3.5), new THREE.ShaderMaterial({ transparent:true, depthWrite:false, vertexShader:'varying vec2 u; void main(){u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader:'varying vec2 u; void main(){ vec2 d=abs(u-.5)*2.; float a=smoothstep(1.,.78,d.x)*smoothstep(1.,.5,d.y); gl_FragColor=vec4(0.,0.,0.,a*.82); }' })); shade.rotation.x = -Math.PI/2; shade.position.set(12,-.118,4.75); shade.renderOrder = 1; bot.add(shade);
  /* the sorting arm */
  const arm = new THREE.Group(); arm.position.set(2.7, 4.8, -1.25); scene.add(arm);
  const white = gloss([.74,.75,.76],'ai'), dark = gloss([.05,.052,.058],'ai'), hue = [[.85,.17,.07],[.9,.5,.06],[.04,.36,.42]].map(c => gloss(c,'ai')); const armMats = [white, dark, ...hue];
  const add = (p, geo, m, x=0, y=0, z=0) => { const o = new THREE.Mesh(geo, m); o.position.set(x,y,z); p.add(o); return o; };
  const cyl = (r, h, r2=r) => new THREE.CylinderGeometry(r2, r, h, 32), joint = (p, r, w, y=0) => { const o = add(p, cyl(r,w), dark, 0, y); o.rotation.z = Math.PI/2; const q = add(p, cyl(r*.72,w+.02), white, 0, y); q.rotation.z = Math.PI/2; };
  add(arm, cyl(.15,.06), dark, 0, .03); const yaw = new THREE.Group(); arm.add(yaw); add(yaw, cyl(.115,.2,.095), white, 0, .15); joint(yaw, .085, .2, .3);
  const L1 = .62, L2 = .58, sh = new THREE.Group(); sh.position.y = .3; yaw.add(sh); add(sh, new THREE.CapsuleGeometry(.058, L1-.12, 8, 24), white, 0, L1/2); joint(sh, .072, .17, L1);
  const el = new THREE.Group(); el.position.y = L1; sh.add(el); add(el, new THREE.CapsuleGeometry(.046, L2-.1, 8, 24), white, 0, L2/2); joint(el, .055, .13, L2);
  const wr = new THREE.Group(); wr.position.y = L2; el.add(wr); add(wr, cyl(.035,.12), dark, 0, -.07); add(wr, new THREE.BoxGeometry(.13,.02,.05), dark, 0, -.135); for (const s of [-1,1]) add(wr, new THREE.BoxGeometry(.012,.05,.04), dark, s*.06, -.16);
  const fileG = new THREE.BoxGeometry(.17,.022,.21), files = [], held = add(arm, fileG, hue[0]); const SRC = [.925,.04,.25], TRAY = [[-.98,.03,.26],[-.68,.03,.26],[-.38,.03,.26]];
  function sort(t) {
    const n = Math.floor(t/3.4), p = t/3.4-n, k = (n*2+Math.floor(n/3))%3, up = .42, T3 = TRAY[k], lay = Math.min(3, files.filter(f => f.k === k).length);
    if (sort.n !== n) { if (sort.n !== undefined && sort.k !== undefined) { const f = add(arm, fileG, hue[sort.k], ...TRAY[sort.k]); f.k = sort.k; f.position.y += .022*files.filter(q => q.k === sort.k).length; files.push(f); if (files.length > 9) files.splice(0, files.length).forEach(q => arm.remove(q)); } sort.n = n; sort.k = k; }
    const S = SRC, a = [S[0],up,S[2]], b = [T3[0],up,T3[2]], drop = [T3[0],T3[1]+.022*lay,T3[2]], key = [[0,a],[.12,S],[.2,S],[.32,a],[.58,b],[.7,drop],[.76,drop],[.86,b],[1,a]]; let i = 0; while (i < 7 && key[i+1][0] < p) i++;
    const q = ease(clamp((p-key[i][0])/(key[i+1][0]-key[i][0]))), P = key[i][1].map((x,m) => lerp(x,key[i+1][1][m],q)); if (p > .32 && p < .58 || p > .86) P[1] += Math.sin(q*Math.PI)*.12;
    held.material = hue[k]; const got = p > .16 && p < .73; held.position.set(...(got ? P : p <= .16 ? S : drop)); 
    const r = Math.hypot(P[0],P[2]), y = P[1]+.17-.3, d = Math.min(L1+L2-.002, Math.hypot(r,y)), A = Math.acos(clamp((L1*L1+d*d-L2*L2)/(2*L1*d),-1,1)), B = Math.acos(clamp((L1*L1+L2*L2-d*d)/(2*L1*L2),-1,1)); yaw.rotation.y = Math.atan2(P[0],P[2]); const s1 = Math.atan2(r,y)-A; sh.rotation.x = s1; el.rotation.x = Math.PI-B; wr.rotation.x = -(s1+Math.PI-B); held.rotation.y = got ? yaw.rotation.y*0 : 0;
  }
  const ground = scene.children.find(o => o.userData.ground);
  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(100, 32, 24), new THREE.ShaderMaterial({ side:THREE.BackSide, depthWrite:false, vertexShader:'varying vec3 w; void main(){w=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec3 w; float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);} float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);} float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<6;i++){s+=a*ns(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return s;}
      void main(){ vec3 d=normalize(w); float y=max(d.y,0.), glow=.5+.5*dot(normalize(d.xz+1e-4),normalize(vec2(.55,-.85)));
        vec3 k=mix(vec3(.27,.31,.46),vec3(.045,.095,.27),smoothstep(.08,.62,y)); k=mix(k,mix(vec3(.46,.36,.40),vec3(1.05,.56,.33),glow),exp(-y*5.2)*(.35+.65*glow)*.92);
        vec2 p=d.xz/(y+.22); float c=fb(p*vec2(.75,1.5)+vec2(3.,1.)), s=fb(p*vec2(.75,1.5)+vec2(3.1,1.14)); float m=smoothstep(.44,.68,c)*smoothstep(.02,.16,y)*.92; float edge=clamp((c-s)*5.+.45,0.,1.);
        vec3 cl=mix(vec3(.20,.21,.32),mix(vec3(.55,.42,.44),vec3(1.10,.60,.42),glow),edge*(1.-.55*smoothstep(.1,.7,y))); k=mix(k,cl,m); k+=(h(gl_FragCoord.xy)-.5)*.006; gl_FragColor=vec4(k,1.); }` })); scene.add(skyDome);
  /* the rest of London, in evening haze */
  const city = canvasTex(small ? 2048 : 4096, 640, (g,w,h) => { const S = w/4096, rnd = (() => { let s = 7; return () => (s = (s*16807)%2147483647)/2147483647; })();
    [['#8d8699','#a7949c',.93,.42,.0],['#6d6a82','#8d7f8e',.72,.5,.5],['#514f68','#6e6377',.5,.62,.9]].forEach(([top,bot,base,vary,lit],L) => { let x = -40; while (x < 4136) { const bw = (L===2?90:60)+rnd()*(L===2?150:120), tall = rnd() > .82, bh = h*(base*.45 + vary*.34*rnd() + (tall && L<2 ? .22 : 0)), y = h-bh; const k = g.createLinearGradient(0,y,0,h); k.addColorStop(0,top); k.addColorStop(1,bot); g.fillStyle = k; g.beginPath();
      const t = rnd(); if (tall && t<.3) { g.moveTo(x*S,h); g.lineTo((x+bw*.36)*S,y-30); g.lineTo((x+bw*.46)*S,y-30); g.lineTo((x+bw*.8)*S,h); } else if (t<.16) { g.rect(x*S,y+44,bw*S,bh); g.moveTo((x+bw*.35)*S,y+46); g.lineTo((x+bw*.5)*S,y-50); g.lineTo((x+bw*.65)*S,y+46); } else if (t<.4) { g.roundRect(x*S,y,bw*S,bh,[bw*.22*S,bw*.22*S,0,0]); } else { g.rect(x*S,y,bw*S,bh); g.rect((x+bw*.2)*S,y-10,bw*.25*S,12); } g.fill();
      if (lit) for (let i=9;i<bw-10;i+=11) for (let m=14;m<bh-8;m+=15) if (rnd() < .26*lit) { g.fillStyle = rnd()<.7 ? '#ffd9a2' : '#dfe6ff'; g.globalAlpha = .35+.5*rnd(); g.fillRect((x+i)*S,y+m,5.5*S,7); g.globalAlpha = 1; } x += bw+(L?rnd()*26:rnd()*70); } }); });
  city.wrapS = THREE.RepeatWrapping; const cityM = new THREE.Mesh(new THREE.CylinderGeometry(72,72,50,64,1,true), new THREE.ShaderMaterial({ side:THREE.DoubleSide, transparent:true, depthWrite:false, uniforms:{ m:{value:city} }, vertexShader:'varying vec2 u; varying vec3 w; void main(){u=uv; w=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader:'uniform sampler2D m; varying vec2 u; varying vec3 w; void main(){ vec4 t=texture2D(m,vec2(u.x*3.,u.y)); float g=.5+.5*dot(normalize(w.xz),normalize(vec2(.55,-.85))); gl_FragColor=vec4(mix(t.rgb*1.05,vec3(.86,.55,.42),.06+.20*g*(1.-u.y)),t.a); }' })); cityM.position.y = 20; cityM.renderOrder = -1; scene.add(cityM);

  /* ---------- post ---------- */
  const rt = new THREE.WebGLRenderTarget(4,4,{ type:THREE.HalfFloatType, samples:4 });
  const composer = new EffectComposer(renderer, rt), bloom = new UnrealBloomPass(new THREE.Vector2(4,4), .42, .55, 1.0);
  composer.addPass(new RenderPass(scene, camera)); composer.addPass(bloom); composer.addPass(new OutputPass()); composer.addPass(new ShaderPass({ uniforms:{ tDiffuse:{value:null} }, vertexShader:'varying vec2 u; void main(){u=uv; gl_Position=vec4(position.xy,0.,1.);}', fragmentShader:'uniform sampler2D tDiffuse; varying vec2 u; void main(){ vec3 c=texture2D(tDiffuse,u).rgb; c=mix(c,c*c*(3.-2.*c),.95); float l=dot(c,vec3(.2126,.7152,.0722)); c=mix(vec3(l),c,1.3); gl_FragColor=vec4(c,1.); }' }));

  /* ---------- camera ---------- */
  let W=1, H=1, wideL=true;
  const free = () => wideL ? { x:.68, y:.545, w:.60, h:.86 } : { x:.5, y:.27, w:.96, h:.47 };
  function pose(v) { const f = free(), tan = Math.tan(camera.fov*rad/2), d = Math.max(v.h/(2*tan*f.h), v.w/(2*tan*(W/H)*f.w)); return { c:v.c, d, az:v.az*(wideL?1:.75), el:v.el }; }
  const lerp = (a,b,t) => a+(b-a)*t, mixPose = (a,b,t) => ({ c:a.c.map((x,i) => lerp(x,b.c[i],t)), d:Math.exp(lerp(Math.log(a.d),Math.log(b.d),t)), az:lerp(a.az,b.az,t), el:lerp(a.el,b.el,t) });
  let stops = [['home',0]], at = 0, from = null, fromT = 1, dur = 1.7, cur = null, hover = null, px=0, py=0, sx=0, sy=0, off = [0,0];
  const target = () => { const i = clamp(Math.floor(at),0,stops.length-1), j = Math.min(i+1,stops.length-1), t = ease(clamp(at-i)); let p = mixPose(pose(view(stops[i])), pose(view(stops[j])), t); return p; };
  const want = {}, openAt = {}; let opened = reduce ? 9 : 0;
  function lights(dt, now) {
    const i = clamp(Math.floor(at),0,stops.length-1), j = Math.min(i+1,stops.length-1), t = clamp(at-i), sum = {};
    GROUPS.forEach(g => sum[g] = 0);
    for (const [n,wt] of [[stops[i],1-t],[stops[j],t]]) { const v = view(n); GROUPS.forEach(g => { let k = g==='night'?.82: g==='sun'?.85: g==='lamps'?1.15: g==='shop'?1.35: g==='work'?.95: g==='gads'?.9:.95; if (v.on) k = g===v.on ? 1.4 : g==='night' ? .78 : g==='sun' ? .8 : g==='lamps' ? 1.1 : g==='shop' ? 1.05 : g==='work' ? .6 : .22; if (hover && !v.on) { const o = VIEWS[hover].on; if (g===o) k = 1.3; } sum[g] += k*wt; }); }
    opened += dt; const order = ['night','lamps','shop','web','data','ai','social','content','apps','gads','seo','cloud','work','sun','meta'];
    GROUPS.forEach(g => { let k = sum[g]; const s = order.indexOf(g)*.16 - .1, o = opened - s; if (g !== 'night' && g !== 'sun' && !reduce) { if (o < 0) k = .12*k; else if (o < .34) k *= [.7,.05,.9,.2,1][Math.floor(o/.07)] ?? 1; } level[g] += (k-level[g]) * (o < .5 ? 1 : 1-Math.exp(-dt*5)); });
    GROUPS.forEach((g,n) => { const c = COLOR[g], e = mats3[n/3|0].elements, k = n%3; for (let q=0;q<3;q++) e[k*3+q] = c[q]*level[g]; });
    picks.forEach((l,n) => { const c = COLOR[l.grp], s = l.pw*.022*level[l.grp]*(l.grp==='lamps'?.5:1); lc[n].set(c[0]*s,c[1]*s,c[2]*s); });
    for (const m of [...Object.values(screens), rackM, M.neon, M.neonw, M.headlamp, M.taillamp, M.tether, M.bulb, M.lampbulb]) m.uniforms.k.value = (m.uniforms.map ? Math.min(level[m.lv],1.05) : level[m.lv])*m.kk + (m.uniforms.map ? .02 : 0);
    M.pin.uniforms.g.value = M.pindot.uniforms.g.value = level.seo; M.pin.uniforms.s.value = M.pindot.uniforms.s.value = level.social; M.cloud.uniforms.g.value = level.cloud*.5; M.cloud.uniforms.s.value = level.seo*.25; M.lens.uniforms.g.value = level.content; armMats.forEach(m => m.uniforms.g.value = level.ai*.42);
  }
  const v3 = new THREE.Vector3(), tgt = new THREE.Vector3(); let pinK = 1, busX = 45, busV = 0, last = 0, slow = 0, frames = 0, running = true, raf = 0;
  function place(p) {
    const az = (p.az + sx*1.6)*rad, el = (p.el - sy*.8)*rad; tgt.set(...p.c); camera.position.set(p.c[0]+Math.sin(az)*Math.cos(el)*p.d, p.c[1]+Math.sin(el)*p.d, p.c[2]+Math.cos(az)*Math.cos(el)*p.d);
    if (camera.position.y < .42) camera.position.y = .42; camera.lookAt(tgt); const f = free(); camera.setViewOffset(W,H,(.5-f.x)*W,(.5-f.y)*H,W,H); camera.updateMatrixWorld();
  }
  const clip = new THREE.Vector4(), plane = new THREE.Plane(), qv = new THREE.Vector4(), flip = new THREE.Matrix4().makeScale(1,-1,1);
  function reflect() {
    // mirror the camera below the pavement (y = 0)
    mirrorCam.position.copy(camera.position); mirrorCam.position.y *= -1; v3.set(0,0,-1).applyQuaternion(camera.quaternion); tgt.copy(camera.position).add(v3); tgt.y *= -1; mirrorCam.up.set(0,1,0).applyQuaternion(camera.quaternion); mirrorCam.up.y *= -1; mirrorCam.up.negate(); mirrorCam.lookAt(tgt); mirrorCam.updateMatrixWorld(); mirrorCam.projectionMatrix.copy(camera.projectionMatrix);
    mirrorM.value.set(.5,0,0,.5, 0,.5,0,.5, 0,0,.5,.5, 0,0,0,1).multiply(mirrorCam.projectionMatrix).multiply(mirrorCam.matrixWorldInverse);
    plane.setComponents(0,1,0,-.004).applyMatrix4(mirrorCam.matrixWorldInverse); clip.set(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant); const e = mirrorCam.projectionMatrix.elements;
    qv.set((Math.sign(clip.x)+e[8])/e[0],(Math.sign(clip.y)+e[9])/e[5],-1,(1+e[10])/e[14]); clip.multiplyScalar(2/clip.dot(qv)); e[2]=clip.x; e[6]=clip.y; e[10]=clip.z+1; e[14]=clip.w;
    ground.visible = false; const tm = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping; renderer.setRenderTarget(mirror); renderer.clear(); renderer.render(scene, mirrorCam); renderer.setRenderTarget(null); renderer.toneMapping = tm; ground.visible = true;
  }
  let moved = 0, paused = false, taken = null;
  function frame(now) {
    raf = 0; if (paused) return;
    if (small && fromT >= 1 && now - moved > 900 && now - last < 30) { raf = requestAnimationFrame(frame); return; } /* idle on a phone: half the frames, half the battery */ const dt = Math.min(.05, (now-last)/1000 || .016), real = now-last; last = now;
    sx += (px-sx)*(1-Math.exp(-dt*3)); sy += (py-sy)*(1-Math.exp(-dt*3));
    const goal = target(); if (fromT < 1) { fromT = Math.min(1, fromT + dt/dur); cur = mixPose(from, goal, ease(fromT)); const arc = Math.sin(fromT*Math.PI); cur.d *= 1 + arc*.16; } else cur = cur ? mixPose(cur, goal, 1-Math.exp(-dt*7)) : goal;
    lights(dt, now); place(cur);
    const t = now/1000, i = clamp(Math.floor(at),0,stops.length-1), here = root(stops[at-i > .5 ? Math.min(i+1,stops.length-1) : i]), due = here === 'meta-ads' || here === 'process';
    if (reduce) busX = due ? 0 : 45; else if (due) { if (busX > .5) busX = -34; busX = Math.min(0, busX + Math.min(15, .25 - busX*1.5)*dt); busV = 1; } else if (busX < 45) { busV = Math.min(16, busV + 9*dt); busX += busV*dt; }
    bot.position.x = busX; bot.visible = busX < 34; sort(reduce ? 1.4 : t);
    screens.BILL.uniforms.amb.value.setScalar(here === 'seo' || here === 'cloud-management' ? .05 : .18); if (!reduce) { rackM.uniforms.t.value = t % 1000; pinK += ((here === 'cloud-management' ? .001 : 1)-pinK)*(1-Math.exp(-dt*4)); pinG.scale.setScalar(pinK); pinG.position.set(.85*(1-pinK), .04+Math.sin(t*1.3)*.05+8*(1-pinK), 0); cloudG.position.y = Math.sin(t*.8)*.07; cloudG.position.x = Math.sin(t*.5)*.05; cards.forEach((o,n) => { const [x,y,z] = o.userData.p, near = level.apps; o.position.set(x + sx*.05*(n+1), y + Math.sin(t*1.1+n*2)*.018, z*(.35+.65*clamp(near)) + Math.sin(t*.9+n)*.02); }); }
    if (camera.position.y < 9 || frames < 3) reflect(); composer.render(); if (taken) { const f = taken; taken = null; f(createImageBitmap(canvas)); paused = true; }
    if (++frames > 40 && frames < 400 && real < 200) { slow = slow*.93 + real*.07; if (slow > 26 && ratio > .85) { ratio = Math.max(.85, ratio*.82); slow = 14; frames = 41; resize(); } }
    if (running) raf = requestAnimationFrame(frame);
  }
  function resize() { W = innerWidth; H = canvas.clientHeight || innerHeight; wideL = W >= 900 && W/H > 1.05; camera.aspect = W/H; camera.updateProjectionMatrix(); renderer.setPixelRatio(ratio); renderer.setSize(W,H,false); composer.setPixelRatio(ratio); composer.setSize(W,H); mirror.setSize(Math.round(W*ratio*.5), Math.round(H*ratio*.5)); }
  resize(); addEventListener('resize', resize);
  document.addEventListener('visibilitychange', () => { running = !document.hidden; if (running && !raf) { last = performance.now(); raf = requestAnimationFrame(frame); } });

  /* ---------- picking ---------- */
  const ray = new THREE.Raycaster(), hit = [['google-ads',[-2.35,9.45,-.3],[2,1.1,.4]],['seo',[.85,9.1,.02],[.65,1.2,.7]],['cloud-management',[3.1,9.75,-.4],[1.6,1,.8]],['social-media',[0,5.65,.1],[.8,.75,.3]],['database-management',[-2.67,5.65,-.6],[1.35,1.2,.8]],['ai-automation',[2.67,5.65,-.6],[1.35,1.2,.8]],['websites',[-2.9,1.67,-.4],[1.1,.8,.5]],['content-design',[-4.75,1.2,1.95],[.6,1.2,.5]],['apps-software',[4.85,1.45,1.8],[.8,1.4,.6]]].map(([n,c,s]) => [n,new THREE.Box3(new THREE.Vector3(c[0]-s[0],c[1]-s[1],c[2]-s[2]),new THREE.Vector3(c[0]+s[0],c[1]+s[1],c[2]+s[2]))]);
  await Promise.all(['400 40px '+LETTER,'700 40px '+LETTER,'500 40px '+UI].map(f => document.fonts.load(f).catch(() => {}))); Object.entries(T).forEach(([k,t]) => t.redraw());
  last = performance.now(); raf = requestAnimationFrame(frame);
  return {
    stops(list, instant) { stops = list; at = 0; if (instant || reduce || !cur) { fromT = 1; cur = null; } else { from = cur; fromT = 0; } },
    at(v) { if (v !== at) moved = performance.now(); at = v; }, grab() { return new Promise(r => { taken = r; }); }, pause(p) { paused = p; if (!p && !raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }, hover(n) { hover = n; },
    settle() { opened = 60; for (let i = 0; i < 60; i++) lights(.05, 0); fromT = 1; cur = target(); if (['meta-ads','process'].includes(root(stops[Math.round(at)]))) busX = 0; }, pointer(x,y) { px = reduce?0:x; py = reduce?0:y; },
    name(s) { names.biz = s; for (const k of ['SIGN','LOBBY','WEB','BILL','BUSAD','BUSREAR','REEL','APP']) T[k].redraw(); },
    pick(x,y) { ray.setFromCamera(new THREE.Vector2(x/W*2-1, 1-y/H*2), camera); let b=null, bd=1e9; for (const [n,bx] of hit) { const p = ray.ray.intersectBox(bx, v3); if (p) { const d = p.distanceTo(camera.position); if (d < bd) { bd = d; b = n; } } } return b; },
    screen(p) { v3.set(...p).project(camera); return [(v3.x+1)/2*W,(1-v3.y)/2*H]; },
  };
}
