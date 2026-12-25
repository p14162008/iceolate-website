// His eye, lit the way a real one would be. Skin, lid, the wet edge, the ball, the iris under its lens: all worked out as surfaces with light falling on them, in one shader.
// Almost all of the light comes out of the eye itself; the rest is a thin cold edge from behind. What it does not reach stays black, and that is most of the picture
(function (root) {
  const VS = `#version 300 es
in vec2 a; void main(){ gl_Position=vec4(a,0.,1.); }`, FS = `#version 300 es
precision highp float; out vec4 o; uniform vec2 uRes,uC,uLook; uniform float uK,uRot,uT,uOpen,uGlow,uWake,uRim,uPupil,uFire,uDive,uGrain;
#define PI 3.14159265
float gn(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); } float h1(float n){ return fract(sin(n*127.1+3.7)*43758.5453); } float h2(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*f*(f*(f*6.-15.)+10.); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float v=0.,a=.5; for(int i=0;i<5;i++){ v+=a*n2(p); p=mat2(1.6,1.2,-1.2,1.6)*p+7.1; a*=.5; } return v; }
float ang(float th,float n,float r,float s){ float x=th/(2.*PI)*n, i=floor(x), f=fract(x); f=f*f*(3.-2.*f); float k=floor(r), g=fract(r); g=g*g*(3.-2.*g); return mix(mix(h2(vec2(mod(i,n)+s,k)),h2(vec2(mod(i+1.,n)+s,k)),f),mix(h2(vec2(mod(i,n)+s,k+1.)),h2(vec2(mod(i+1.,n)+s,k+1.)),f),g); }
mat2 rot(float a){ float c=cos(a),s=sin(a); return mat2(c,-s,s,c); }
float gs(float x,float w){ x/=w; return exp(-x*x); }
// ---- the shape of it. x runs to his nose, y up, one unit is half the eye
const float RI=.44;
float base(float x){ return .02-.115*x-.035*x*x*x; }
float lo(float x){ float w=max(0.,1.-x*x); return base(x)-.285*pow(w,.78)*(1.-.30*x); }
float hi(float x,float op){ float w=max(0.,1.-x*x); float t=base(x)+.315*pow(w,.52)*(1.+.04*x)-.085*smoothstep(-.2,.9,x)*w; return mix(lo(x)+.012,t,op); }
// how far toward us the skin is
float skin(vec2 p){ float z=.54*gs(length(p*vec2(.74,1.0)),.90); float we=smoothstep(1.0,.25,abs(p.x));
 float x=clamp(p.x,-1.,1.), H=hi(x,1.);
 z+=.44*gs(p.y-(.84-.02*p.x-.10*p.x*p.x),.34)*smoothstep(-2.6,-.6,p.x)*(1.-.35*smoothstep(.7,1.5,p.x));             // the bone of his brow
 z-=.115*gs(p.y-(H+.20-.05*p.x),.062)*we;  z+=.05*gs(p.y-(H+.31-.05*p.x),.09)*we;    // the fold over the lid
 z+=.045*gs(p.y-(lo(x)-.115),.07)*we; z-=.055*gs(p.y-(lo(x)-.27+.10*p.x),.09)*we;       // below it
 z+=1.15*smoothstep(1.02,2.0,p.x-.10*p.y)*(1.-smoothstep(2.0,2.9,p.x)); z-=.16*gs(length(p-vec2(1.22,.18)),.32);                          // the side of his nose, the hollow beside it
 z+=.36*gs(length((p-vec2(-.35,-1.75))*vec2(.55,1.)),.85); z-=.62*smoothstep(-1.15,-2.9,p.x);                                             // cheek, temple
 return z; }
float skinf(vec2 p){ float z=skin(p); z+=.014*(fbm(p*4.)-.5)+.0030*(fbm(rot(.7)*p*31.+3.)-.5)+.0010*(fbm(rot(1.9)*p*83.)-.5); z+=.0022*(n2(vec2(p.x*7.,p.y*46.+3.*sin(p.x*2.)))-.5)*gs(p.y-lo(clamp(p.x,-1.,1.))+.17,.16); return z; }
// ---- the iris: threads of ice over a deep well. Six ways out of the centre are brighter than the rest; you feel the crystal before you see it
vec3 iris(vec2 p,out float emit){ float r=length(p)/RI, th=atan(p.y,p.x); emit=0.; if(r>1.06) return vec3(0.); float px=1.5/(uK*RI); 
 float t6=abs(mod(th+.26+PI/6.,PI/3.)-PI/6.); float hx=r*cos(PI/6.-t6)/.8660*(1.+.05*sin(t6*3.)); float rh=mix(r,hx,uWake); float pr=uPupil; float d=rh-pr;
 float wp=fbm(vec2(th*3.,r*3.)*1.3+4.)-.5; float a=th+wp*.16*(1.-r);
 float f1=ang(a,210.,r*2.6+wp,1.), f2=ang(a,96.,r*1.9+3.+wp*1.6,9.), f3=ang(a,420.,r*3.4+2.,21.), f4=ang(a,38.,r*1.3+7.,33.); float fib=pow(1.-abs(f1*2.-1.),3.)*.55+pow(1.-abs(f2*2.-1.),3.5)*.85+.30*f3;
 float six=pow(max(0.,cos(3.*(th+.26))),2.); six=pow(abs(cos(3.*(th+.26))),6.); float col=.50+.055*sin(a*7.+f4*5.)+.17*six*uWake; float coll=gs(r-col,.045+.03*f4);                      // the frayed ring half way out
 float cry=smoothstep(.62,.86,n2(vec2(a*9.,r*7.)+wp*2.))*smoothstep(.42,.6,r)*smoothstep(.95,.8,r);                                                               // small dark wells between the threads
 float inner=smoothstep(col+.10,pr,r);
 vec3 deep=vec3(.002,.012,.070), mid=vec3(.008,.085,.400), ic=vec3(.095,.46,1.02), wh=vec3(.55,.98,1.25);
 vec3 c=mix(deep,mid,.25+.75*fib); c=mix(c,ic,fib*(.30+.45*coll+.40*inner)); c+=wh*pow(fib,2.2)*(.10+.50*inner+.30*coll)*.55; c*=1.-.72*cry; c*=.62+.65*f4;
 float ray=six*smoothstep(1.,.36,r)*uWake; c+=ic*ray*fib*.85+wh*ray*pow(fib,2.)*.50;
 c*=1.-.93*smoothstep(.74,1.0,r);                                                                                     // the dark edge
 float pro=ang(th+uT*.05,64.,uT*.35,60.); float cor=exp(-max(d,0.)*mix(34.,15.,uWake))*(.30+1.2*pow(fib,1.4)+.5*pro); emit=cor*step(0.,d); c+=(vec3(.10,.50,1.15)*cor*1.6+wh*exp(-max(d,0.)*85.)*(.45+.9*pro)*1.5)*step(0.,d)*uGlow*smoothstep(0.,.3,uWake+.2);
 c*=mix(1.18,.34,smoothstep(.40,.92,r)); c*=.026+.33*uGlow; emit=smoothstep(px*1.6+.012,-px*1.6-.004,d); float in0=smoothstep(px*2.+.020,-px*2.-.012,d); c=mix(c,vec3(.0006,.0012,.004),in0); return c*smoothstep(1.05,.985,r); }
void main(){ vec2 p=rot(uRot)*(gl_FragCoord.xy-uC)/uK; vec3 c=vec3(0.); float hole=0.; vec2 I=vec2(-.035,.012)+uLook*.16; float x=clamp(p.x,-1.,1.), H=hi(x,uOpen), L=lo(x), e=1.6/uK;
 float inx=smoothstep(1.0,.985,abs(p.x)); float in0=smoothstep(-e,e,H-p.y)*smoothstep(-e,e,p.y-L)*inx; vec3 lc=vec3(.045,.30,.92), li=vec3(.30,.72,1.18);
 vec3 rimd=normalize(vec3(-.80,.50,.16)), V=vec3(0.,0.,1.);
 // ---- skin
 if(in0<1.){ float q=max(.0022,1.2/uK); float z=skinf(p); vec3 N=normalize(vec3(z-skinf(p+vec2(q,0.)),z-skinf(p+vec2(0.,q)),q*1.0)); 
  float ed=min(abs(p.y-H),abs(p.y-L)); float up=step(H,p.y); vec3 P=vec3(p,z), E=vec3(I,1.02); vec3 D=E-P; float dd=dot(D,D); vec3 Ld=D/sqrt(dd); float op=smoothstep(.02,.5,uOpen);
  float nl=max(0.,dot(N,Ld)*.72+.10); float fall=1./(.10+dd*2.3+dd*dd*1.1); float lash=1.-.55*up*gs(p.y-H-.10,.12);
  vec3 alb=vec3(.50,.54,.62)*(.86+.28*fbm(p*3.+9.)); alb=mix(alb,vec3(.42,.33,.40),.35*gs(ed,.10)); alb*=1.-.35*gs(length((p-vec2(.2,-.42))*vec2(.6,1.)),.35);
  lash*=1.-.62*up*smoothstep(.02,.16,p.y-H); c+=alb*lc*nl*fall*uGlow*op*.46*lash; { vec3 h=normalize(Ld+V); c+=li*pow(max(0.,dot(N,h)),26.)*fall*uGlow*op*.05*lash; }
  float rl=max(0.,dot(N,rimd)); float occ=smoothstep(-.35,.45,-p.x+.35*p.y+.2); c+=alb*vec3(.13,.24,.42)*pow(rl,2.2)*uRim*(.02+occ*.36)*(1.-.55*smoothstep(-.35,-1.3,p.y)); { vec3 h=normalize(rimd+V); c+=vec3(.35,.62,1.)*pow(max(0.,dot(N,h)),22.)*uRim*.030*occ; }
  c+=alb*vec3(.0020,.0042,.0095)*uRim;
  // the edge of the lid is wet, and dark where the lashes grow
  { float cw=smoothstep(1.06,.90,abs(p.x)); c*=1.-.90*cw*gs(p.y-H-.012,.030)*step(H-.01,p.y); float wl=gs(p.y-(L-.013),.010); c=mix(c,vec3(.03,.055,.09)*(.2+uGlow)*(.5+.5*n2(p*vec2(30.,8.))),wl*.34*smoothstep(1.,.7,abs(p.x))); } }
 // ---- the ball
 if(in0>0.){ float r2=dot(p,p); vec3 N=normalize(vec3(p,sqrt(max(.05,1.75-r2)))); float em; vec2 ip=(p-I); float ri=length(ip)/RI; vec2 par=ip*(1.+.05*ri*ri)+uLook*.02; vec3 ir=iris(par,em);
  float sh=smoothstep(-.02,.20,H-p.y)*.88+.12; float sl=smoothstep(-.01,.12,p.y-L); float side=smoothstep(1.05,.45,abs(p.x-.02)); vec3 sc=vec3(.42,.47,.56)*(.90+.18*fbm(p*4.)); float ve=pow(1.-abs(fbm(vec2(p.x*3.,p.y*9.)+2.)*2.-1.),14.); sc*=1.-vec3(.05,.22,.18)*ve; sc=mix(sc,vec3(.30,.20,.24),.75*gs(length((p-vec2(.93,-.15))*vec2(1.,1.3)),.10));
  float d=length(ip); vec3 sL=lc*uGlow*(.26*exp(-max(d-RI,0.)*4.6)+.010)+vec3(.09,.17,.30)*uRim*max(0.,dot(N,rimd)*.8+.25)*.10; vec3 b=sc*sL*side*sh*(.45+.55*sl); 
  float mi=smoothstep(1.045,.965,ri); vec3 irl=ir*mix(1.,sh,.80*(1.-.35*uWake)); b=mix(b*(1.-.55*gs(ri-1.05,.10)),irl,mi);
  // the lens: what it mirrors
  { vec2 q=ip-vec2(-.150,.165); q=rot(.25)*q; q.y+=1.6*q.x*q.x; float w=smoothstep(.074,.018,abs(q.x))*smoothstep(.034,.010,abs(q.y)); w*=.55+.45*smoothstep(-.05,.05,q.y+q.x*.4); b+=vec3(.55,.72,.92)*w*(.10+.12*uRim)*sh*(1.-uDive); vec2 k=ip-vec2(.17,-.19); b+=vec3(.30,.50,.75)*exp(-dot(k,k)*900.)*.05; 
    float fr=pow(smoothstep(.55,1.02,ri),3.)*mi; b+=vec3(.012,.03,.06)*fr*smoothstep(-.3,.4,-ip.x+ip.y)*uRim; }
  float wet=gs(p.y-(L+.016),.009)*side; b+=li*wet*(.012+.085*uGlow)*(.12+1.1*pow(n2(vec2(p.x*17.,2.)),1.5))*(.4+.6*gs(p.x-I.x,.55)); c=mix(c,b,in0); hole=em*in0; }
 // ---- light on the air, and the fire
 { vec2 q=p-I; float r=length(q); float op=smoothstep(.05,.5,uOpen); float k=1.-.94*hole; c+=lc*(exp(-r*2.1)*.022+exp(-r*4.5)*.050)*uGlow*op*k; c+=lc*exp(-abs(q.y)*42.)*exp(-abs(q.x)*1.0)*.050*uGlow*op*uWake*k; }
 if(uFire>.003){ vec2 k=p-I; vec2 dr=normalize(vec2(-.80,.60)); float s=dot(k,dr), n=dot(k,vec2(-dr.y,dr.x)); if(s>-.3&&s<3.2){ n+=.16*s*s*.6; vec2 w=vec2(s*.85-uT*.85,n*2.0); vec2 v=vec2(fbm(w+vec2(0.,uT*.22)),fbm(w*1.1+vec2(5.2,-uT*.18)))-.5; vec2 u=w+v*1.9; float a=fbm(u*vec2(.75,1.9)+3.), b=fbm(u*vec2(1.5,4.2)+9.); float rg=pow(1.-abs(a*2.-1.),5.)*.75+pow(1.-abs(b*2.-1.),7.)*.55; float wd=.20+.34*max(s,0.); float m=exp(-pow(abs(n+v.y*.5*s)/wd,2.))*smoothstep(.10,.62,s)*exp(-max(s-.4,0.)*.95); float den=m*(rg+.30*smoothstep(.35,.8,a)); c+=uFire*den*(vec3(.010,.085,.36)+vec3(.05,.26,.62)*rg)*.62*(1.-hole); } }
 c*=1.-.72*smoothstep(.45,1.25,length((gl_FragCoord.xy-uRes*.5)/uRes.y*vec2(uRes.x>uRes.y?.72:1.25,1.)))*(1.-uDive);
 c=c*1.9; c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14); c=pow(max(c,0.),vec3(1./2.05)); { vec2 g=gl_FragCoord.xy+vec2(47.,17.)*floor(uT*24.); c+=(fract(sin(dot(g,vec2(12.9898,78.233)))*43758.5453)-.5)*uGrain*(.35+1.2*dot(c,vec3(.33))); } o=vec4(max(c,vec3(.002,.004,.010)),1.); }`;
  let G = null; const U = ['uRes', 'uC', 'uLook', 'uK', 'uRot', 'uT', 'uOpen', 'uGlow', 'uWake', 'uRim', 'uPupil', 'uFire', 'uDive', 'uGrain'];
  function make() { const cv = document.createElement('canvas'), gl = cv.getContext('webgl2', { alpha: false, antialias: false, preserveDrawingBuffer: true }); if (!gl) return null; const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; }, p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); gl.useProgram(p); const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const l = gl.getAttribLocation(p, 'a'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0); const u = {}; for (const k of U) u[k] = gl.getUniformLocation(p, k); return { cv, gl, u }; }
  // q: x, y the middle of the eye in pixels with y down, k pixels to a unit. Gives back a canvas of w x h
  function draw(w, h, q) { if (G === null) G = make() || false; if (!G) return null; const { cv, gl, u } = G; if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } gl.viewport(0, 0, w, h); gl.uniform2f(u.uRes, w, h); gl.uniform2f(u.uC, q.x, h - q.y); gl.uniform2f(u.uLook, q.lx || 0, q.ly || 0); const f = (n, v) => gl.uniform1f(u[n], v); f('uK', q.k); f('uRot', q.rot || 0); f('uT', q.t || 0); f('uOpen', q.open); f('uGlow', q.glow); f('uWake', q.wake || 0); f('uRim', q.rim == null ? 1 : q.rim); f('uPupil', q.pupil || .34); f('uFire', q.fire || 0); f('uDive', q.dive || 0); f('uGrain', q.grain == null ? .05 : q.grain); gl.drawArrays(gl.TRIANGLES, 0, 3); return cv; }
  root.ICEGAZE = { draw };
})(typeof globalThis !== 'undefined' ? globalThis : this);
