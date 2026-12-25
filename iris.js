// His eye, and everything that comes out of it. One shader, two uses: 0 the iris itself, 1 the light that leaves it (fire from the corner, rays, streaks, a shock).
// The design is ours: an eclipse for a pupil, a six-armed flower of frost that grows out of it, and a well of ice behind that. Everything is worked out per pixel, so the camera can fall into it and it stays sharp
(function (root) {
  const VS = `#version 300 es
in vec2 a; void main(){ gl_Position=vec4(a,0.,1.); }`, FS = `#version 300 es
precision highp float; out vec4 o; uniform vec2 uRes,uC,uCorner; uniform float uR,uT,uGlow,uGrow,uRing,uPupil,uMode,uFlame,uRush,uShock,uRoll,uDeep; uniform vec2 uLook;
#define PI 3.14159265
float h1(float n){ return fract(sin(n*127.1+3.7)*43758.5453); } float h2(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float v=0.,a=.5; for(int i=0;i<5;i++){ v+=a*n2(p); p=mat2(1.6,1.2,-1.2,1.6)*p+7.1; a*=.5; } return v; }
float ang(float th,float n,float r,float s){ float x=th/(2.*PI)*n, i=floor(x), f=fract(x); f=f*f*(3.-2.*f); float k=floor(r), g=fract(r); g=g*g*(3.-2.*g); return mix(mix(h2(vec2(mod(i,n)+s,k)),h2(vec2(mod(i+1.,n)+s,k)),f),mix(h2(vec2(mod(i,n)+s,k+1.)),h2(vec2(mod(i+1.,n)+s,k+1.)),f),g); }
float seg(vec2 p,vec2 a,vec2 b){ vec2 d=b-a; return length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.)); }
mat2 rot(float a){ float c=cos(a),s=sin(a); return mat2(c,-s,s,c); }
const float RP=.335;
// a crown of blades: splinters of ice that hang round the eclipse, points inward, the way they hang round him when he stops them. n of them, from r0 out to r1, wide w at rm
// gives x: distance to the edge (inside is negative), y: which side of its ridge (-1..1), z: how far along it is, w: which blade
vec4 crown(vec2 p,float n,float turn,float r0,float rm,float r1,float w,float g,float jit){ p=rot(turn)*p; float th=atan(p.y,p.x), s=2.*PI/n, k=floor(th/s+.5); th-=k*s; k=mod(k,n); float r=length(p); float h=h1(k*3.7+n); r1*=1.-jit*h; r0*=1.+jit*.25*h1(k+9.); float gg=clamp(g*1.5-.5*h1(k*1.9+n),0.,1.); gg=1.-pow(1.-gg,3.); r1=mix(r0,r1,gg); rm=mix(r0,rm,gg); w*=gg;
 vec2 q=vec2(cos(th),sin(th))*r; float hw=q.x<rm?w*(q.x-r0)/max(rm-r0,.001):w*(r1-q.x)/max(r1-rm,.001); float sl=w/max(min(rm-r0,r1-rm),.02); float d=(abs(q.y)-hw)/sqrt(1.+sl*sl); d=max(d,max(r0-q.x,q.x-r1)); return vec4(gg<=.001?1.:d,q.y/max(hw,.0005),(q.x-r0)/max(r1-r0,.001),k); }
float ln(float d,float w){ return smoothstep(w,0.,d); }
vec3 iris(vec2 p){ float r=length(p), th=atan(p.y,p.x); if(r>1.02) return vec3(0.); float px=1.4/uR; vec3 c=vec3(0.);
 // ---- the well: slow light far below the surface, and it slides under the rest when he looks round
 float dep=(1.-r)*.55; vec2 q=p-uLook*(.10+.16*dep); float sw=uT*.10; vec2 w=rot(sw+1.5*(1.-r))*q; float a=fbm(w*2.4+vec2(0.,uT*.16)), b=fbm(w*4.1+a*2.6-uT*.10); float neb=smoothstep(.30,.86,a*.55+b*.55);
 vec3 abyss=vec3(.004,.012,.070), blue=vec3(.010,.120,.780), azure=vec3(.020,.430,1.350), ice=vec3(.55,1.15,1.55), vio=vec3(.16,.05,.62);
 c=mix(abyss,blue,neb*.95); c+=azure*pow(neb,2.2)*.75; c+=vio*smoothstep(.55,.9,b)*(1.-neb)*.55;
 // threads that run in to the pupil
 float f1=ang(th,150.,r*3.2,1.), f2=ang(th,64.,r*2.1+4.,9.), f3=ang(th,320.,r*4.+2.,21.); float th1=pow(1.-abs(f1*2.-1.),2.5)*.6+pow(1.-abs(f2*2.-1.),4.)*.8+.35*f3; c*=.42+1.05*th1; c+=azure*pow(max(0.,f2-.45)*1.8,3.)*smoothstep(1.,.45,r)*.55;
 // light gathers low in it, the way it does in a real one
 vec2 l=normalize(vec2(.28,-1.)); float cr=smoothstep(.10,1.,dot(p/max(r,.001),l))*smoothstep(.36,.62,r)*smoothstep(.98,.80,r); c+=(azure*1.05+ice*.38)*cr*(.45+.85*th1);
 // ---- the crown. Three rings of blades, one behind the other, each turning its own way
 float g=uGrow; if(g>.001){ vec4 A=crown(p-uLook*.09,24.,-uRoll*1.7+.13,.47,.70,.93,.017,clamp(g*1.5-.5,0.,1.),.22); float ia=smoothstep(px*1.5,-px*1.5,A.x); c=mix(c,vec3(.01,.16,.80)+c*.55,ia*.60*(1.-.6*clamp(A.z,0.,1.))); c+=azure*ln(abs(A.x),px*1.4+.0014)*.42*(1.-clamp(A.z,0.,1.));
  vec4 B=crown(p-uLook*.05,6.,uRoll*-1.+PI/6.,.375,.545,.80,.052,clamp(g*1.35-.3,0.,1.),0.); vec4 C=crown(p-uLook*.015,6.,uRoll,.350,.520,1.02,.088,g,0.);
  for(int i=0;i<2;i++){ vec4 K=i==0?B:C; float top=i==0?.72:1.; float in1=smoothstep(px,-px,K.x); c*=1.-exp(-max(K.x,0.)*22.)*.62*top*(1.-in1)*smoothstep(.02,.3,g);            // it throws a shadow on what lies below
   float z=clamp(K.z,0.,1.), side=smoothstep(-.07,.07,K.y), a=(1.-smoothstep(.55,1.,z)*.72); float run=pow(max(0.,1.-abs(fract(uT*.40+K.w*.167)*2.0-.5-z)*3.8),2.);   // a light that runs out along it
   vec3 lit=mix(vec3(.85,1.75,2.55),vec3(.04,.46,1.75),pow(z,.5)), drk=mix(vec3(.10,.62,1.70),vec3(.003,.045,.42),pow(z,.45)); vec3 b=mix(drk,lit,side)*(.55+.55*uGlow); float in2=ang(z*9.+K.y*1.3+K.w*5.,40.,K.y*2.+z*5.+9.,90.); b*=.80+.45*in2; b+=vec3(.6,1.4,2.0)*run*(.25+.75*side)*(.5+.9*uGlow);
   c=mix(c,b*top,in1*a); c+=vec3(.7,1.35,1.8)*ln(abs(K.y),.055)*in1*(1.-z)*.65*top; float rim=ln(abs(K.x),px*1.1+.0012); c+=vec3(.35,1.05,1.75)*rim*(1.15-z)*(.55+.55*uGlow)*top; c+=vec3(.03,.34,1.30)*exp(-max(K.x,0.)*24.)*(1.-in1)*(1.-z*.6)*(.10+.46*uGlow)*top; } }
 // the edge of it: a dark rim, a broken ring of ice inside that, and a hair of light outside
 float rg=abs(r-.935); float br=smoothstep(.30,.62,ang(th+uT*.05,26.,3.,40.)); c+=ice*ln(rg-.002,px+.003)*br*.75*(.25+g); c*=1.-.90*smoothstep(.80,.985,r)*(1.-.35*uGlow); c+=vec3(.06,.42,1.15)*ln(abs(r-.992),px*1.5+.006)*(.55+.9*uGlow);
 // ---- the eclipse
 float pr=uPupil; float t6=abs(mod(th+uRoll+PI/6.,PI/3.)-PI/6.); float hx=r*cos(PI/6.-t6)/.8660*(1.+.055*sin(t6*3.)); float d=mix(r,hx,smoothstep(.05,.55,uGrow))-pr; float pro=ang(th+uT*.22,34.,uT*.55,60.)*.6+ang(th-uT*.31,90.,uT*.9,80.)*.4; float ray=.9*uGrow*exp(-t6*16.)+pow(ang(th-uT*.05,120.,uT*.25,3.),3.)*.8+pow(ang(th+uT*.03,46.,uT*.18,7.),3.)*1.1; float on=uRing; float sweep=smoothstep(0.,.10,on*1.12-abs(mod(th-PI*.5+PI,2.*PI)-PI)/PI);
 float tong=pow(ang(th+uT*.12,22.,uT*.8,33.),2.)*.7+pow(ang(th-uT*.18,52.,uT*1.2,44.),2.)*.5; float cor=exp(-max(d,0.)*(17.-6.*uGlow))*(.10+1.5*ray)+smoothstep(.030+.115*tong,0.,d)*(.35+1.1*tong)+exp(-max(d,0.)*70.)*.8; c+=vec3(.12,.66,1.70)*cor*sweep*on*(.80+1.15*uGlow)*step(0.,d); c+=vec3(1.0,2.2,3.0)*ln(abs(d-.006)-.006*(1.+.8*pro),px*1.5+.004)*sweep*on*(1.+uGlow);
 { float da=2.*PI/3.-uRoll; vec2 z=p-vec2(cos(da),sin(da))*(pr+.004); float m=length(z); float dm=exp(-m*m*900.)*1.6+exp(-m*16.)*.55+(exp(-abs(z.x+z.y*.25)*120.)*exp(-abs(z.y)*9.)+exp(-abs(z.y-z.x*.25)*120.)*exp(-abs(z.x)*7.))*.8; c+=vec3(.85,1.4,1.8)*dm*smoothstep(.6,1.,on)*(.55+.9*uGlow); } float in0=smoothstep(px*1.5,-px*1.5,d)*(1.-.0*on); vec3 hole=vec3(.0,.002,.010); hole+=vec3(.01,.10,.34)*exp(d*(26.-12.*uDeep))*on*sweep*(.5+pro); c=mix(c,hole,in0);
 // glints, a few, never in the same place for long
 for(int i=0;i<7;i++){ float f=float(i), t=uT*.9+f*.37, n=floor(t), u=fract(t); float A=h1(n*3.1+f)*2.*PI, R=.42+.48*h1(n*5.7+f*2.); vec2 z=(p-vec2(cos(A),sin(A))*R); float v=sin(u*PI); v*=v*g; float st=exp(-abs(z.x)*150.)*exp(-abs(z.y)*24.)+exp(-abs(z.y)*150.)*exp(-abs(z.x)*24.)+exp(-dot(z,z)*2600.); c+=vec3(1.1,1.6,1.9)*st*v*(.5+.8*uGlow); }
 c*=.72+.75*uGlow; c.r*=.62; return c*smoothstep(1.012,.996,r); }
// ---- what leaves it
vec3 fx(vec2 f){ vec2 p=(f-uC)/uR; float r=length(p), th=atan(p.y,p.x); vec3 c=vec3(0.);
 // the glow of it on the air
 c+=vec3(.02,.20,.70)*(exp(-r*1.55)*.42)*uGlow+vec3(.05,.45,1.2)*exp(-abs(r-1.)*7.)*.06*uGlow; float ray=pow(ang(th+uT*.02,70.,uT*.2,11.),4.)+pow(ang(th-uT*.03,27.,uT*.15,17.),4.)*1.3; c+=vec3(.04,.34,1.05)*ray*exp(-max(r-.7,0.)*1.25)*smoothstep(.75,1.25,r)*uGlow*.30;
 c+=(vec3(.06,.50,1.35)*exp(-abs(p.y)*26.)+vec3(.5,1.1,1.5)*exp(-abs(p.y)*110.))*exp(-abs(p.x)*.62)*smoothstep(.9,1.5,abs(p.x)+uGlow*.4)*uGlow*.55;
 // blue fire that leaks from the corner of his eye and is pulled back and up
 if(uFlame>.003){ vec2 k=(f-uCorner)/uR; vec2 dir=normalize(vec2(-1.,.40)); float s=dot(k,dir), n=dot(k,vec2(-dir.y,dir.x)); n-=.16*s*s; float wob=(fbm(vec2(s*1.3-uT*2.6,uT*.7))-.5)*.75*smoothstep(0.,1.4,s)*1.35; n+=wob; float L=4.6*uFlame, wd=(.12+.62*smoothstep(0.,1.5,s))*(1.-smoothstep(.35*L,L,s)); float e=fbm(vec2(s*2.1-uT*4.2,n*4.2+uT*.6)), e2=fbm(vec2(s*4.6-uT*6.4,n*9.+3.)); float body=smoothstep(0.,.55,wd*(1.55*e+.75)-abs(n)+(e2-.5)*.18)*smoothstep(-.16,.10,s); float hot=smoothstep(.10,.62,wd*(.95*e+.18)-abs(n)); float vein=pow(1.-abs(e2*2.-1.),5.); c+=uFlame*body*(vec3(.010,.10,.70)+vec3(.04,.50,1.45)*(hot*1.1+vein*.7)+vec3(.9,1.5,1.8)*hot*hot*1.1);
  for(int i=0;i<3;i++){ float q=float(i); vec2 g=vec2(s*3.2-uT*(3.+q*1.3),n*(3.4+q)+q*5.); vec2 id=floor(g); float h=h2(id+q*17.); if(h>.72){ vec2 z=fract(g)-vec2(.3+.4*h1(h*91.),.3+.4*h1(h*37.)); z.x*=.45; c+=vec3(.5,1.2,1.8)*exp(-dot(z,z)*420.)*smoothstep(0.,.4,s)*smoothstep(L*1.25,.4,s)*smoothstep(.9,.2,abs(n))*uFlame*1.5; } } }
 // speed: the world drawn out into lines as we fall toward it
 if(uRush>.003){ float R=length(f-uC)/uRes.y; float v=0.; for(int i=0;i<3;i++){ float q=float(i), n=90.+70.*q; float x=ang(th,n,1.,30.+q*9.), ph=h1(floor(th/(2.*PI)*n)+q*31.); float len=fract(log(R+.02)*.9-uT*(2.6+q*.8)+x*7.); v+=pow(x,7.)*smoothstep(0.,.25,len)*smoothstep(1.,.4,len)*(1.2-q*.25); } c+=(vec3(.06,.42,1.25)+vec3(.6,1.,1.2)*smoothstep(.4,1.4,v))*v*smoothstep(.10,.55,R)*uRush*1.9; c+=vec3(.04,.30,.95)*exp(-R*7.)*uRush*.35; }
 if(uShock>0.&&uShock<1.){ float w=uShock*3.4+.6; float b=exp(-abs(r-w)*(11.-7.*uShock))*(1.-uShock); c+=vec3(.20,.80,1.6)*b*(.45+.8*ang(th,60.,1.,50.)); }
 return c; }
void main(){ vec2 f=gl_FragCoord.xy; vec3 c; if(uMode<.5){ c=iris((f-uC)/uR); } else c=fx(f); c=1.-exp(-c*1.25); c=pow(c,vec3(.92)); c+=(h2(f+fract(uT)*61.)-.5)/255.; o=vec4(max(c,0.),1.); }`;
  let G = null;
  function make() { const cv = document.createElement('canvas'), gl = cv.getContext('webgl2', { alpha: false, antialias: false, preserveDrawingBuffer: true }); if (!gl) return null; const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; }, p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); gl.useProgram(p); const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const l = gl.getAttribLocation(p, 'a'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0); const u = {}; for (const k of ['uRes', 'uC', 'uCorner', 'uR', 'uT', 'uGlow', 'uGrow', 'uRing', 'uPupil', 'uMode', 'uFlame', 'uRush', 'uShock', 'uRoll', 'uDeep', 'uLook']) u[k] = gl.getUniformLocation(p, k); return { cv, gl, u }; }
  // q: what to draw, in the picture's own pixels with y down. One canvas, kept at one size; each use draws in a corner of it (sc: how much smaller than the picture) and paints it onto c, which must be in plain pixels
  function paint(c, mode, W, H, q, sc, op) { if (G === null) G = make() || false; if (!G) return false; const { cv, gl, u } = G, cap = root.ICEEYE_N || 1920, k = Math.min(sc || 1, cap / Math.max(W, H)), mw = Math.ceil(W * Math.min(1, cap / Math.max(W, H))), mh = Math.ceil(H * Math.min(1, cap / Math.max(W, H))); if (cv.width !== mw || cv.height !== mh) { cv.width = mw; cv.height = mh; }
    const w = Math.min(mw, Math.ceil(W * k)), h = Math.min(mh, Math.ceil(H * k)); let x0 = 0, y0 = 0, x1 = w, y1 = h; if (mode === 0) { const r = q.r * 1.03 * k; x0 = Math.max(0, Math.floor(q.x * k - r)); x1 = Math.min(w, Math.ceil(q.x * k + r)); y0 = Math.max(0, Math.floor(q.y * k - r)); y1 = Math.min(h, Math.ceil(q.y * k + r)); if (x1 <= x0 || y1 <= y0) return true; }
    gl.viewport(0, 0, w, h); gl.enable(gl.SCISSOR_TEST); gl.scissor(x0, h - y1, x1 - x0, y1 - y0); gl.uniform2f(u.uRes, w, h); gl.uniform2f(u.uC, q.x * k, h - q.y * k); gl.uniform2f(u.uCorner, (q.cx || 0) * k, h - (q.cy || 0) * k); gl.uniform1f(u.uR, q.r * k); gl.uniform1f(u.uT, q.t || 0); gl.uniform1f(u.uGlow, q.glow || 0); gl.uniform1f(u.uGrow, q.grow || 0); gl.uniform1f(u.uRing, q.ring || 0); gl.uniform1f(u.uPupil, q.pupil || .3); gl.uniform1f(u.uMode, mode); gl.uniform1f(u.uFlame, q.flame || 0); gl.uniform1f(u.uRush, q.rush || 0); gl.uniform1f(u.uShock, q.shock || 0); gl.uniform1f(u.uRoll, q.roll || 0); gl.uniform1f(u.uDeep, q.deep || 0); gl.uniform2f(u.uLook, q.lx || 0, q.ly || 0); gl.drawArrays(gl.TRIANGLES, 0, 3);
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); if (op) c.globalCompositeOperation = op; c.imageSmoothingQuality = 'high'; c.drawImage(cv, x0, mh - h + y0, x1 - x0, y1 - y0, x0 / k, y0 / k, (x1 - x0) / k, (y1 - y0) / k); c.restore(); return true; }
  root.ICEIRIS = { paint };
})(typeof globalThis !== 'undefined' ? globalThis : this);
