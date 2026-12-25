// The one on the peak. He is a painting (hero.webp); this moves it without losing a line: cloth and hair travel in waves over a fine mesh,
// light runs through the cracks in his coat, and nothing that comes for him arrives. It stops, and then it breaks.
(function (root) {
  // the mesh over the painting: where (2), and how much this spot belongs to the scarf, the coat, the hair, the loose ice (4), 0 to 1
  function build() { const M = root.HEROMAP, B = Uint8Array.from(atob(M.d), c => c.charCodeAt(0)), V = [], X = []; for (let y = 0; y <= M.ny; y++) for (let x = 0; x <= M.nx; x++) { const i = (y * (M.nx + 1) + x) * 4; V.push(x / M.nx * M.w, y / M.ny * M.h, B[i] / 255, B[i + 1] / 255, B[i + 2] / 255, B[i + 3] / 255); } for (let y = 0; y < M.ny; y++) for (let x = 0; x < M.nx; x++) { const a = y * (M.nx + 1) + x, b = a + M.nx + 1; X.push(a, b, a + 1, a + 1, b, b + 1); } return { V: new Float32Array(V), X: new Uint16Array(X), n: X.length }; }
  // from paint to picture: everything is in the painting's own pixels, y down; his spine is at x 600, his soles at y 2028, his hair at y 16
  const VSM = `#version 300 es
precision highp float; layout(location=0) in vec2 a; layout(location=1) in vec4 m; uniform mat4 uVP; uniform vec3 uAt,uRt; uniform float uH,uTm,uGust,uUp; out vec2 uv; out vec2 px; out float cloth;
void main(){ vec2 p=a; float t=uTm, g=uGust; float hi=step(.5,m.x), s=hi>.5?m.x*2.-1.:m.x*2.; float rt=step(.5,m.y), c=rt>.5?m.y*2.-1.:m.y*2.;
 // the scarf: a slow wave that grows as it leaves him, with a quicker one riding on it
 float am=(9.+62.*g)*pow(s,1.25), ph=s*6.6-t*(2.0+2.5*g)+(1.-hi)*2.2; p.y+=am*(sin(ph)+.34*sin(ph*2.13+1.)+.12*sin(ph*4.7+a.y*.02))-(70.*uUp+16.*g)*s*s; p.x+=am*.30*cos(ph)-am*am*.0011; 
 // the coat: heavier, later, the right side freer than the left
 float ac=(rt>.5?5.+26.*g:3.+15.*g)*pow(c,1.15), pc=c*4.2-t*(1.8+1.9*g)+a.x*.0022+(1.-rt)*1.4; p.y+=ac*sin(pc)*.85-26.*uUp*c*c*rt; p.x+=ac*(.62*sin(pc+1.25)+.25*sin(pc*2.3))+uUp*c*c*(rt>.5?18.:-14.);
 p+=m.z*(1.6+5.6*g)*vec2(sin(t*4.6+a.y*.045)+.5*sin(t*8.1+a.x*.05),.6*sin(t*5.3+a.x*.06)-1.6*uUp);
 // chips of ice drift where they are
 vec2 cell=floor(a/92.); float r=fract(sin(dot(cell,vec2(12.99,78.23)))*43758.5); p+=m.w*vec2(9.*sin(t*.9+r*20.),12.*cos(t*.7+r*31.))*(.5+g);
 // he breathes
 float br=sin(t*1.25); p.x+=(a.x-600.)*.0042*br*exp(-pow((a.y-430.)/230.,2.)); p.y-=2.6*br*smoothstep(900.,260.,a.y);
 uv=vec2(a.x/1664.,a.y/2080.); px=a; cloth=max(s,c); float k=uH/2010.; vec3 P=uAt+uRt*(p.x-600.)*k+vec3(0.,1.,0.)*(2028.-p.y)*k; gl_Position=uVP*vec4(P,1.); }`;
  const FSM = (NOISE, ENV, live) => `#version 300 es
precision highp float; in vec2 uv,px; in float cloth; out vec4 o; uniform sampler2D uImg; uniform float uTm,uAura,uFig,uGlow,uEye,uFlick;` + ENV + (live ? `
uniform sampler2D uImg2,uHead,uHead2; uniform float uMix,uHk,uHm;
vec4 plate(sampler2D s,vec2 p){ if(p.x<.004||p.x>.996||p.y<.004||p.y>.996) return vec4(0.); vec2 q=vec2(p.x*.5,p.y); float a=smoothstep(.10,.97,texture(s,q+vec2(.5,0.)).r); return vec4(texture(s,q).rgb*a,a); }
// his head alone, from the clips in which he turns it (art/head.py). It is laid over one unbroken film of the rest of him and joined where the scarf wraps his neck, which never moves
vec4 crown(sampler2D s,vec2 h){ float a=smoothstep(.10,.97,texture(s,vec2(h.x*.5+.5,h.y)).r); return vec4(texture(s,vec2(h.x*.5,h.y)).rgb*a,a); }
vec4 pic(vec2 p){ { vec2 x=p*vec2(1288.,1608.); float hw=smoothstep(232.,150.,x.y)*smoothstep(300.,345.,x.x)*smoothstep(660.,600.,x.x), out1=smoothstep(34.,78.,length((x-vec2(474.,160.))*vec2(1.,.92))); p.x+=hw*out1*(1.5*sin(x.y*.085-uTm*2.1)+.9*sin(x.y*.19+x.x*.06-uTm*3.3))/1288.; p.y+=hw*out1*(1.1*sin(x.x*.075-uTm*1.8)+.7*sin(x.x*.17+x.y*.05-uTm*2.9))/1608.; } vec4 a=plate(uImg,p); if(uMix>0.) a=mix(a,plate(uImg2,p),uMix); if(uHk>0.){ vec2 x=p*vec2(1288.,1608.), h=(x-vec2(300.,24.))/vec2(352.,256.); if(h.x>.006&&h.x<.994&&h.y>.006&&h.y<.994){ float low=mix(230.,258.,smoothstep(484.,514.,x.x)); float m=(1.-smoothstep(low,low+20.,x.y))*smoothstep(303.,322.,x.x)*(1.-smoothstep(630.,648.,x.x))*smoothstep(26.,34.,x.y)*uHk; if(m>0.){ vec4 b=crown(uHead,h); if(uHm>0.) b=mix(b,crown(uHead2,h),uHm); a=mix(a,b,m); } } } return a; }` : `
vec4 pic(vec2 p){ return texture(uImg,p); }`) + `
// the picture is graded at the very end; this undoes that beforehand, so the painting comes out as it was painted
vec3 back(vec3 y){ y=clamp(y,0.,.955); vec3 s=y; for(int i=0;i<3;i++){ vec3 f=.45*s+.55*s*s*(3.-2.*s)-y, d=.45+3.3*s*(1.-s); s-=f/d; } s=pow(clamp(s,0.,1.),vec3(2.2)); s=min(s,vec3(.90)); vec3 A=2.43*s-2.51,B=.59*s-.03,C=.14*s; vec3 x=(-B-sqrt(max(B*B-4.*A*C,0.)))/(2.*A); return (max(x,0.)+.0016)/1.18; }
void main(){ vec4 t=pic(uv); float a=t.a; if(a<.012) discard; vec3 d=t.rgb/max(a,.001); float bl=d.b-d.r, mx=d.b;
 bool body=px.x>270.&&px.x<812.&&px.y>300.&&px.y<1440.&&!(px.x>720.&&px.y>960.); float cr=body?smoothstep(.10,.34,bl)*smoothstep(.30,.72,mx):0.; bool ice=px.x>842.&&px.x<1075.&&px.y>655.&&px.y<1075.; float ih=ice?smoothstep(.10,.42,bl)*smoothstep(.25,.85,mx):0.;
 float sc=smoothstep(.02,.10,bl)*smoothstep(.30,.55,mx)*step(150.,px.y)*((px.x>820.&&px.y<900.&&!ice)||(px.y<325.&&px.x>440.)?1.:0.); d=mix(d,d*vec3(.80,1.05,1.13)+vec3(0.,.010,.022),sc);   // the scarf a touch icier
 vec3 c=back(d); c*=mix(vec3(.66,.75,.92),vec3(1.02,1.06,1.10),clamp(uRing+uAura*.35,0.,1.));
 vec2 q=vec2(1./1664.,1./2080.); float e=0.; e+=pic(uv+q*vec2(9.,0.)).a; e+=pic(uv+q*vec2(-9.,0.)).a; e+=pic(uv+q*vec2(0.,-9.)).a; e+=pic(uv+q*vec2(6.,-6.)).a; float rim=clamp(1.-e*.25,0.,1.)*a; c+=rim*(uRing*vec3(.10,.62,1.02)+uAura*uFlick*vec3(.03,.26,.70)+uEye*exp(-length(px-vec2(716.,166.))*.0050)*vec3(.10,.55,.98))*(.35+.65*smoothstep(.0,.5,mx)); { float wd=1.-(` + (live ? `smoothstep(.10,.97,textureLod(uImg,vec2(uv.x*.5+.5,uv.y),4.6).r)` : `textureLod(uImg,uv,4.6).a`) + `); c+=smoothstep(.10,.75,wd)*uAura*uFlick*vec3(.006,.060,.250)*(.25+1.5*mx); }
 // light travels out through the cracks from between his shoulder blades
 float r=length(px-vec2(598.,392.))/1150.; float w1=fract(uTm*.21), w2=fract(uTm*.21+.5); float pulse=exp(-pow((r-w1*1.35)*9.,2.))*(1.-w1)+.7*exp(-pow((r-w2*1.35)*9.,2.))*(1.-w2); float heart=exp(-r*r*90.)*(.6+.4*sin(uTm*2.6)); vec3 lc=vec3(.20,.82,1.45); c+=cr*lc*(.20+uGlow*(.55+2.6*pulse+1.3*heart)); c+=ih*lc*(.10+uGlow*(.34+.22*sin(uTm*1.9+px.y*.02)));
 c+=sc*cloth*uRing*vec3(.02,.10,.15); o=vec4(c*a,a)*uFig; if(uFig>.99&&a>.6) gl_FragDepth=gl_FragCoord.z; else gl_FragDepth=min(gl_FragCoord.z+.00002,1.); }`;
  // the filmed plates of him are a flat picture with real movement in it, so this one only has to stand in the right place
  const VSL = `#version 300 es
precision highp float; layout(location=0) in vec2 a; uniform mat4 uVP; uniform vec3 uAt,uRt; uniform float uH,uTm; out vec2 uv; out vec2 px; out float cloth; void main(){ uv=vec2(a.x*.5+.5,.5-a.y*.5); px=uv*vec2(1840.,2300.)-vec2(50.,140.); cloth=smoothstep(760.,1100.,px.x)*step(px.y,900.); float k=uH/2010.; vec3 P=uAt+uRt*(px.x-600.)*k+vec3(0.,1.,0.)*(2028.-px.y+7.*sin(uTm*1.1))*k; gl_Position=uVP*vec4(P,1.); }`;
  // you never see his eyes. When he looks at something, you see the light of them
  const VSE = `#version 300 es
precision highp float; layout(location=0) in vec2 a; uniform mat4 uVP; uniform vec3 uAt,uRt; uniform float uH,uTm; out vec2 q; void main(){ q=a; float k=uH/2010.; vec2 p=vec2(716.,166.)+a*vec2(620.,-300.); gl_Position=uVP*vec4(uAt+uRt*(p.x-600.)*k+vec3(0.,1.,0.)*(2028.-p.y+7.*sin(uTm*1.1))*k,1.); }`;
  const FSE = `#version 300 es
precision highp float; in vec2 q; out vec4 o; uniform float uEye,uTm; float h(float n){ return fract(sin(n*127.1)*43758.5453); } float n1(float x){ float i=floor(x), f=fract(x); return mix(h(i),h(i+1.),f*f*(3.-2.*f)); }
void main(){ vec2 p=q*vec2(620.,300.); p.y=-p.y;  float r=length(p), E=uEye, hot=smoothstep(.7,2.4,E); vec2 s=p; s.y-=.06*s.x; float core=exp(-pow(s.x/7.5,2.)-pow(s.y/2.5,2.))*3.2+exp(-pow(s.x/15.,2.)-pow(s.y/6.,2.))*.85; float th=atan(p.y,p.x);
 float halo=exp(-r*.060)*.42+exp(-r*.018)*.105*(.5+hot); float ray=pow(n1(th*9.+uTm*.6),4.)*pow(n1(th*23.-uTm*1.1),2.); halo+=ray*exp(-r*.017)*.85*hot;
 float ln=mix(70.,330.,min(E*.42,1.)), st=exp(-abs(p.y)*mix(1.15,.62,hot))*exp(-pow(abs(p.x)/ln,.85)*2.1)*.95+exp(-abs(p.y)*.16)*exp(-abs(p.x)/ln*2.8)*.10; st*=p.x<0.?.60:1.;
 float w1=p.y+p.x*.10-9.*(n1(p.x*.030-uTm*2.4)-.5)*smoothstep(0.,60.,p.x), w2=p.y+p.x*.19-15.*(n1(p.x*.022-uTm*1.8+9.)-.5)*smoothstep(0.,70.,p.x); float wi=(exp(-abs(w1)*.42)*.60+exp(-abs(w2)*.26)*.38)*smoothstep(4.,34.,p.x)*exp(-p.x*mix(.020,.0088,hot))*smoothstep(.25,1.1,E);   // it leaves him the way breath does
 float g=(core+halo+st+wi)*E*smoothstep(1.,.62,max(abs(q.x),abs(q.y))); vec3 col=vec3(.17,.70,1.62)*g; col+=vec3(.55,.42,.10)*min(g*g*.45,2.6); o=vec4(col,0.); }`;
  // cold is heavy: it pours off him and falls away with the wind
  const VSC = `#version 300 es
precision highp float; layout(location=0) in vec2 a; uniform mat4 uVP; uniform vec3 uAt,uRt; uniform float uH,uBack; out vec2 q; void main(){ q=vec2(a.x*1.5+.45,a.y*.95+.12); vec3 P=uAt+uRt*q.x*uH+vec3(0.,1.,0.)*q.y*uH+normalize(cross(uRt,vec3(0.,1.,0.)))*uBack; gl_Position=uVP*vec4(P,1.); }`;
  const FSC = NOISE => `#version 300 es
precision highp float; in vec2 q; out vec4 o; uniform float uTm,uCold,uRing,uBack;` + NOISE + ` void main(){ float t=uTm; vec2 p=q; float drop=.80-p.y; vec2 w=vec2(p.x-.10-drop*drop*.42,p.y); float body=exp(-pow(abs(w.x)/(.10+.44*max(drop,0.)),2.))*.85; float n=fbm(vec3(p.x*2.6-t*.55,p.y*2.2+t*.62,t*.10+uBack*7.)); float m=fbm(vec3(p.x*6.5-t*1.0+n*1.4,p.y*4.6+t*1.05,t*.2+3.)); float a=smoothstep(.26,1.02,n*.62+m*.50)*body*smoothstep(.86,.45,p.y)*smoothstep(-.83,-.35,p.y)*smoothstep(1.95,1.2,p.x)*smoothstep(-1.05,-.5,p.x); a*=uCold*(uBack>0.?smoothstep(.34,.02,p.y+.25*(n-.5)):1.); vec3 c=mix(vec3(.13,.24,.40),vec3(.20,.62,.95),uRing*.7)*(.55+.9*m); o=vec4(c*a*.50,a*.34); }`;
  // the energy that burns off him. It is a fire that lives from one frame to the next (FSQ): it catches on his real outline, on the film of him as it is at that moment,
  // is pulled up and off him, folds, and goes out. So it comes from him: when his coat swings, it swings. FSA then draws that fire: tongues with a hard bright edge, dark between them
  const DOM = 'const vec4 DOM=vec4(-900.,-1300.,3000.,3600.);';      // where it lives, in the painting's own pixels: left, top, width, height
  const FSQ = NOISE => `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D uPrev,uImg; uniform float uTm,uDt,uAura,uGust,uUp,uLive,uFlare,uRise,uRun; ${DOM}` + NOISE + `
float sil(vec2 w,float l){ if(uLive>.5){ vec2 p=(w+vec2(50.,140.))/vec2(1840.,2300.); if(p.x<.01||p.x>.99||p.y<.004||p.y>.996) return 0.; return smoothstep(.10,.97,textureLod(uImg,vec2(p.x*.5+.5,p.y),l).r); } vec2 p=w/vec2(1664.,2080.); if(p.x<.004||p.x>.996||p.y<.004||p.y>.996) return 0.; return textureLod(uImg,p,l).a; }
float psi(vec2 q,float t){ return n3(vec3(q,t)); }
vec2 curl(vec2 q,float t){ float e=.06; return vec2(psi(q+vec2(0.,e),t)-psi(q-vec2(0.,e),t),-(psi(q+vec2(e,0.),t)-psi(q-vec2(e,0.),t)))/(2.*e); }
void main(){ vec2 w=DOM.xy+vec2(uv.x,1.-uv.y)*DOM.zw; float t=uTm, k=clamp(uAura,0.,1.4); float s=sil(w,3.);
 // how it moves: up, in wide slow curls with small quick ones inside, drawn in toward the middle as it climbs so it ends in points, and never through him
 float up=560.+620.*k; vec2 q=vec2(w.x/430.,w.y/560.+t*up/560.*.62); vec2 v=vec2(50.+230.*uGust,-up); v+=curl(q,t*.45)*vec2(430.,250.)*(.7+.75*k); v+=curl(q*vec2(2.7,2.5)+9.,t*.8)*vec2(270.,130.)*(.7+.75*k); v+=curl(q*6.1+31.,t*1.3)*vec2(105.,60.)*(.8+.6*k);
 float hi=smoothstep(900.,-500.,w.y); v.x-=(w.x-640.)*(.55+.12*k)*hi; v.y*=mix(1.25,.72,smoothstep(100.,620.,abs(w.x-620.)));
 vec2 g=vec2(sil(w+vec2(26.,0.),4.)-sil(w-vec2(26.,0.),4.),sil(w+vec2(0.,26.),4.)-sil(w-vec2(0.,26.),4.)); v-=g*vec2(620.,260.)*(.6+k); v.y-=2300.*uUp*(.25+1.6*smoothstep(.22,.78,n3(vec3(w.x/88.,w.y/1500.,t*1.3+50.)))); v.x*=1.-.45*uUp;
 vec2 b=(w-v*uDt-DOM.xy)/DOM.zw; b.y=1.-b.y; vec4 a=(b.x<0.||b.x>1.||b.y<0.||b.y>1.)?vec4(0.):texture(uPrev,b);
 // it keeps burning in some places and gutters in others, so it comes in tongues, not as a wall. r: how much fire; g: how fresh; b,a: light and dark that ride along in it, so its streaks bend with it
 float feed=n3(vec3(w.x/105.,w.y/420.+t*1.0,t*1.25)), big=n3(vec3(w.x/330.+4.,w.y/520.+t*.6,t*.7)); feed=smoothstep(.32,.70,feed*.60+big*.46);
 float s2=max(s,sil(w,5.2+min(uFlare,1.)*.9)*(.85+.25*min(uFlare,1.))), own=.34+.66*exp(-pow((w.x-600.)/(385.+170.*min(k,1.)),2.)); own*=mix(.72,1.,smoothstep(1900.,1200.,w.y)); float fr=mix(2200.,-420.,uRise); own*=smoothstep(-40.,190.,w.y-fr)*(1.+1.1*exp(-pow((w.y-fr-170.)/150.,2.))*step(uRise,.98));
 float cool=mix(.78,.54,smoothstep(.15,1.,k))*(1.12-.62*min(uFlare,1.2))*(1.-.45*uUp); float d=max(0.,a.r*exp(-uDt*.50)-uDt*(cool+2.6*smoothstep(150.,-1150.,w.y+(n3(vec3(w.x/150.,w.y/900.,t*1.7+20.))-.5)*1700.))), h=a.g*exp(-uDt*(3.6-1.5*min(k,1.)));
 float src=s2*own*(.34+.86*feed)*smoothstep(0.,.18,k)*(.76+.42*k+.35*uFlare), in1=clamp((src-d)*3.,0.,1.); float ry=w.y+uRun; vec2 ink=vec2(n3(vec3(w.x/27.,ry/260.,t*.9)),n3(vec3(w.x/14.+9.,ry/190.,t*1.2))); ink=smoothstep(.22,.78,ink);
 vec2 m=mix(a.ba,ink,max(in1,uDt*7.*s2)); d=max(d,src); m=clamp(m+(m-.5)*uDt*2.6,0.,1.); h=max(h,s2*own*(.30+.70*feed)); o=vec4(d,h,m); }`;
  const VSA = `#version 300 es
precision highp float; in vec2 a; uniform mat4 uVP; uniform vec3 uAt,uRt; uniform float uH,uFront,uTm; out vec2 uv,w; ${DOM} void main(){ uv=a*.5+.5; w=DOM.xy+vec2(uv.x,1.-uv.y)*DOM.zw; float k=uH/2010.; gl_Position=uVP*vec4(uAt+uRt*(w.x-600.)*k+vec3(0.,1.,0.)*(2028.-w.y+7.*sin(uTm*1.1))*k+normalize(cross(uRt,vec3(0.,1.,0.)))*(uFront>.5?-.03:.02),1.); }`;
  const FSA = NOISE => `#version 300 es
precision highp float; in vec2 uv,w; out vec4 o; uniform sampler2D uFire; uniform float uTm,uAura,uBurst,uFront,uGust; ` + NOISE + `
vec4 fire(vec2 u){ vec2 n=vec2(textureSize(uFire,0)), p=u*n-.5, f=fract(p); p=floor(p)+.5; f=f*f*(3.-2.*f); return texture(uFire,(p+f)/n); }
void main(){ vec4 F=fire(uv); if(F.x<.004) discard; float k=clamp(uAura,0.,1.4), t=uTm, up=(520.+640.*k)*.92; vec2 q=vec2(w.x-w.y*.05*uGust,w.y+t*up);
 // the edge is eaten into, less near him and more far out, so what is left ends in points
 float a=n3(vec3(q.x/120.,q.y/420.,t*.6)), b=n3(vec3(q.x/44.+a*2.2,q.y/230.,t*1.0+4.)), c=n3(vec3(q.x/16.+b*1.6,q.y/120.,t*1.4+8.)); float gr=a*.42+b*.36+c*.12+(1.-F.z)*.20;
 float far=1.-min(F.y*1.2,1.), x=F.x-(gr-.26)*(.24+(.80+.30*k)*far);
 float body=smoothstep(.0,.16,x), core=smoothstep(.10,.75,x); float hot=F.y*F.y;
 // light only runs along the edges and in the streaks that ride in it; the rest of it is deep and dark
 float ln=1.-abs(F.z*2.-1.), l2=1.-abs(F.w*2.-1.), fil=smoothstep(.55,1.,F.z)*smoothstep(.55,1.,F.w); float sk=pow(ln,2.6)*.95+fil*.30, sk2=pow(l2,3.4)*.8, rim=smoothstep(.0,.07,x)*(1.-smoothstep(.07,.34,x))*(.25+.35*k+.75*smoothstep(.35,.70,b*.6+F.z*.4)), th=(sk*.75+sk2*.45)*body;
 vec3 deep=vec3(.001,.007,.060), blue=vec3(.003,.070,.520), cy=vec3(.045,.500,1.320), wh=vec3(.55,1.15,1.65);
 vec3 col=mix(deep,blue,core*.16+.44*F.z)*body; col+=rim*mix(blue*1.7,cy,.35+.60*k)*(.55+.75*hot); col+=th*th*mix(blue*1.4,cy,.25+.35*k+.4*hot)*(.45+.95*k); col+=pow(F.y,3.)*(.05*k+sk)*mix(cy,wh,.55*k*k)*(.22+.62*k); col+=uBurst*(rim*wh*.55+th*cy*.45);
 float lev=smoothstep(.02,.30,k)*(.62+.52*k); float edge=smoothstep(0.,.03,uv.x)*smoothstep(1.,.97,uv.x)*smoothstep(1.,.93,uv.y)*smoothstep(0.,.02,uv.y);
 if(uFront>.5){ o=vec4((rim*.40+th*.60)*cy*hot*lev*edge*(.22+.55*k),0.); return; }      // a little of it also passes in front of him
 float dark=smoothstep(.02,.50,F.x-gr*.25)*(.44+.22*k); o=vec4(col*lev*edge,clamp(max(dark,body*.90)*min(lev*1.3,1.)*edge,0.,.94)); }`;
  // the weight of it. Behind the fire stands something much larger than he is, almost black, with only a breath of light along its folds. It is soft, so it is drawn small (FSW) and laid in large (FSY)
  const BIG = 'const vec4 BIG=vec4(-1700.,-4700.,4600.,7200.);';
  const FSW = NOISE => `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform float uTm,uPow,uGust; ${BIG}` + NOISE + `
void main(){ vec2 w=BIG.xy+vec2(uv.x,1.-uv.y)*BIG.zw; float t=uTm, h=(2050.-w.y)/2050.; float lean=70.*uGust*h*h; float wd=mix(300.,820.,smoothstep(-.05,.85,h))*(1.-.62*smoothstep(.95,2.35,h))*(.72+.34*uPow);
 vec2 q=vec2((w.x-620.-lean)/620.,h*1.55-t*.62); vec2 k=vec2(fbm(vec3(q*vec2(1.1,.9),t*.16)),fbm(vec3(q*vec2(1.1,.9)+7.3,t*.16+3.)))-.47; q+=k*vec2(1.15,.75); float n=fbm(vec3(q*vec2(1.5,1.05),t*.22+9.));
 float x=abs(w.x-620.-lean+k.x*420.)/wd; float top=mix(1.25,2.30,clamp(uPow,0.,1.2)/1.2); float d=smoothstep(1.0,.25,x+(.5-n)*1.5)*smoothstep(-.02,.62,h+(n-.5)*.5)*smoothstep(top,top*.42,h+(.5-n)*.9);
 float r1=1.-abs(n3(vec3(q*vec2(2.6,1.5),t*.3))*2.-1.), r2=1.-abs(n3(vec3(q*vec2(5.6,2.6)+3.,t*.4))*2.-1.); float fold=pow(r1,5.5)*.62*smoothstep(.30,.70,n)+pow(r2,8.)*.30; float edge=pow(d*(1.-d)*4.,2.5);
 o=vec4(d,(edge*.34*smoothstep(.35,.7,n)+fold*d)*smoothstep(0.,.5,h),0.,1.); }`;
  const VSY = `#version 300 es
precision highp float; in vec2 a; uniform mat4 uVP; uniform vec3 uAt,uRt; uniform float uH,uFront; uniform vec4 uRect; out vec2 uv,w; ${BIG} void main(){ vec2 c=a*.5+.5; w=mix(uRect.xy,uRect.zw,vec2(c.x,1.-c.y)); uv=(w-BIG.xy)/BIG.zw; uv.y=1.-uv.y; float k=uH/2010.; gl_Position=uVP*vec4(uAt+uRt*(w.x-600.)*k+vec3(0.,1.,0.)*(2028.-w.y)*k+normalize(cross(uRt,vec3(0.,1.,0.)))*(uFront>.5?-.06:.05),1.); }`;
  const FSY = `#version 300 es
precision highp float; in vec2 uv,w; out vec4 o; uniform sampler2D uBig; uniform float uTm,uPow,uFront,uGust,uHot,uCol; uniform vec2 uArc[4];
float h1(float n){ return fract(sin(n*127.1+3.7)*43758.5453); } vec4 h4(float n){ return fract(sin(vec4(n*12.9898,n*78.233,n*37.719,n*93.17)+2.3)*43758.5453); } float n1(float x){ float i=floor(x); return mix(h1(i),h1(i+1.),x-i)-.5; }
// one stroke of lightning. It lives for an eighth of a second, jumps to a new shape while it lives, and has a branch
float arc(float i,vec2 A0){ float n=A0.x, f=A0.y; if(f<0.) return 0.; vec4 h=h4(n*7.+i*31.+1.); float re=floor(f*38.); vec4 g=h4(n*11.+i*17.+5.); float sd=h.y<.5?-1.:1.; vec2 A=vec2(600.+sd*(130.+190.*h.z),1650.-1450.*h.w); float an=-1.57+sd*(.15+1.05*g.x), L=420.+820.*g.y; vec2 u=vec2(cos(an),sin(an)), r=w-A; float s=dot(r,u)/L, d=dot(r,vec2(-u.y,u.x)); if(s<-.05||s>1.05||abs(d)>420.) return 0.; float z=n*3.1+i*9.+re*1.7;
 float win=sqrt(max(s*(1.-s)*4.,0.)), pa=(n1(s*5.+z)*230.+n1(s*13.+z*2.)*95.+n1(s*34.+z)*34.)*min(win,1.); float D=abs(d-pa); float v=(exp(-D*.30)*1.9+exp(-D*.035)*.20)*smoothstep(1.02,.75,s)*smoothstep(-.02,.05,s);
 float b0=.25+.3*g.z, bs=(s-b0)/.38; if(bs>0.&&bs<1.){ float p0=(n1(b0*5.+z)*230.+n1(b0*13.+z*2.)*95.)*min(sqrt(b0*(1.-b0)*4.),1.); float pb=p0+(g.w<.5?-1.:1.)*bs*210.+n1(bs*9.+z)*70.*bs; float E=abs(d-pb); v+=(exp(-E*.42)*1.1+exp(-E*.05)*.08)*(1.-bs); }
 return v*exp(-f*9.)*(re==1.||re==3.?.45:1.); }
// what it sheds: sparks that are pulled up with it and go out
float spark(vec2 c,float sp,float i){ vec2 q=vec2(w.x+42.*sin(w.y*.004+uTm*1.3+i),w.y+uTm*sp); vec2 id=floor(q/c), f=fract(q/c); vec4 h=h4(id.x*3.17+id.y*57.3+i*11.); if(h.x>.30) return 0.; vec2 d=(f-vec2(.25+.5*h.y,.25+.5*h.z))*c; float z=mix(3.2,7.5,h.w*h.w); d.y/=2.6; return smoothstep(z,z*.15,length(d))*(.45+.55*sin(uTm*(9.+9.*h.y)+h.z*40.)); }
void main(){ float h=(2050.-w.y)/2050.; float x=abs(w.x-620.-60.*uGust*h); vec3 c=vec3(0.); float al=0.;
 if(uFront<.5){ vec2 b=texture(uBig,uv).rg; float p=clamp(uPow,0.,1.3); al=b.x*(.50+.40*min(p,1.))*min(p*2.6,1.); c+=b.y*mix(vec3(.004,.022,.120),vec3(.008,.085,.420),min(p,1.))*min(p*2.,1.3); }
 float sp=0., zone=smoothstep(760.,140.,x)*smoothstep(-.02,.15,h)*smoothstep(uFront<.5?1.95:1.05,.35,h); if(zone*uHot>.01) sp=zone*uHot*(uFront<.5?spark(vec2(78.,150.),620.,1.)+spark(vec2(130.,230.),930.,2.):spark(vec2(190.,330.),760.,3.)*.8); c+=sp*vec3(.45,1.25,2.1);
 if(uArc[0].y>=0.||uArc[1].y>=0.||uArc[2].y>=0.||uArc[3].y>=0.){ float a=uFront<.5?arc(1.,uArc[0])+arc(2.,uArc[1])+arc(3.,uArc[2]):arc(4.,uArc[3]); c+=min(a,2.2)*vec3(.30,.95,1.75); }

 // and for a third of a second, when it breaks loose, all of it goes straight up
 if(uFront<.5&&uCol>.004){ float wob=n1(w.y*.006+uTm*21.)*60.+n1(w.y*.021+uTm*33.)*26., X=abs(w.x-612.+wob), wd=mix(330.,95.,uCol)*(.55+.45*smoothstep(-.1,.5,h)); float st=.55+.9*(n1(w.x*.045+floor(uTm*24.)*7.)+.5)*(n1(w.x*.012+w.y*.0016+uTm*9.)+.5)*1.6; float pl=exp(-pow(X/wd,1.6))*st, co=exp(-X/(26.+40.*uCol)); float top=smoothstep(3.25,1.7,h)*smoothstep(-.12,.10,h); c+=uCol*top*(pl*vec3(.02,.24,.95)+co*vec3(.42,1.05,1.7)*.75); }
 if(al<.003&&dot(c,vec3(1.))<.002) discard; o=vec4(c,min(al,.92)); }`;
  // what comes for him. Forty shards of ice, and any a visitor throws. Each flies in, stops dead at arm's length, hangs there without weight, and later bursts.
  const SPEAR = `uniform vec3 uCen; uniform float uIn,uBreak,uTm,uRush; uniform vec4 uU[6];
vec4 h4(float i){ return fract(sin(vec4(i*12.9898,i*78.233,i*37.719,i*93.17)+2.3)*43758.5453); }
// where shard i is, which way it points, how big it is, how long since it stopped (x), since it broke (y), and how fast it is going (z)
void spear(int id,out vec3 pos,out vec3 ax,out float L,out vec3 age){ float i=float(id); vec4 h=h4(i+1.); if(id<40){ float z=mix(-.88,.02,fract(i*.7548777+.13)), a=i*2.39996+h.x*.5; float q=sqrt(max(0.,1.-z*z)); vec3 d=normalize(vec3(cos(a)*q,sin(a)*q*.92+.06,z)); if(d.y>-.15){ float m=.52*smoothstep(-.15,.35,d.y); if(abs(d.x)<m) d.x=(fract(i*.5)<.25?-1.:1.)*(m+.35*abs(d.x)); if(d.x>0.&&d.y>.12&&d.y<.62) d.y+=.34; d=normalize(d); } float R=.33+.50*h.y*h.y+.05*h.x+((d.x>0.&&d.y>0.)?.13:0.); vec3 tg=uCen+vec3(0.,d.y>-.05?.10+.22*h4(i+77.).x:mix(-.26,.22,h4(i+77.).x),0.); float t0=h.z*.16, s=clamp((uIn-t0)/.84,0.,1.); float e=s*(.30+.70*s*s); float u=1.-e; vec3 far=vec3((h.x-.5)*5.,1.6+3.4*h.w,-19.); pos=tg+d*(R+3.6*u)+far*u*u*u; vec3 off=(h4(i+50.).xyz-.5)*.16; ax=normalize(-d*3.6+off*3.6-far*3.*u*u); L=(uIn<=.001)?0.:.26+.36*h.w*h.w; age=vec3(s>=1.?(uIn-(t0+.84))*1.6+.02:-1.,uBreak<0.?-1.:uBreak-.34*h.y*h.y-.07*h.x,s<1.?s:0.); }
 else { vec4 u=uU[id-40]; vec3 d=normalize(u.xyz); float s=clamp(u.w/.40,0.,1.); pos=uCen+d*(.66+9.*(1.-s*s)); ax=-d; L=u.w<0.?0.:.27; age=vec3(u.w-.40,u.w-1.35,s<1.?s:0.); }
 float held=max(age.x,0.); if(held>0.){ float fr=age.y>0.?exp(-age.y*3.):1.; pos+=.006*sin(vec3(1.1,.9,1.3)*uTm+i*2.)*smoothstep(0.,.5,held)-ax*.018*exp(-held*16.)*sin(held*60.)+ax*.055*(1.-exp(-held*1.1))*fr+.0035*fr*smoothstep(.05,.5,held)*sin(vec3(83.,97.,71.)*uTm+i*5.); } }
mat3 frame(vec3 x,float a){ vec3 u=normalize(cross(x,abs(x.y)>.9?vec3(1.,0.,0.):vec3(0.,1.,0.))), v=cross(x,u); float c=cos(a), s=sin(a); return mat3(u*c+v*s,x,v*c-u*s); }`;
  // the shards: grown, not cut. Three shapes, each a long uneven crystal with smaller ones on its shoulders and a snapped-off back
  function shards() { let z = 41; const r = () => (z = (z * 16807) % 2147483647) / 2147483647, V = [], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], nrm = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); }, cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const face = (kind, a, b, c) => { const n = nrm(cr(sub(b, a), sub(c, a))), sd = r(), m = [0, 1, 2].map(i => (a[i] + b[i] + c[i]) / 3); [a, b, c].forEach((p, i) => V.push(...p, ...n, ...m, i === 0 ? 1 : 0, i === 1 ? 1 : 0, sd, kind)); };
    const crystal = (kind, base, dir, len, rad, N) => { const y = nrm(dir), u = nrm(cr(y, Math.abs(y[1]) > .9 ? [1, 0, 0] : [0, 1, 0])), w = cr(y, u), sides = Array.from({ length: N }, (_, j) => [(j + (r() - .5) * .75) / N * 6.283, .62 + r() * .6]), prof = [[1, 0], [.72, .30], [.30, .66], [-.12, .92], [-.52, 1], [-.86, .84]], rings = prof.map(([t, q], i) => sides.map(([a, k]) => { const a2 = a + t * .22 + (r() - .5) * .16, q2 = q * k * rad * (1 + (r() - .5) * (i > 3 ? .34 : .16)), t2 = i === 0 ? 1 : t + (r() - .5) * (i === 5 ? .42 : .15), cx = .10 * rad * Math.sin(t * 3 + kind), P = Math.cos(a2) * q2 + cx, Q = Math.sin(a2) * q2; return base.map((b, m) => b + y[m] * t2 * len + u[m] * P + w[m] * Q); })), back = base.map((b, m) => b - y[m] * len * .70); for (let i = 1; i < rings.length; i++) for (let j = 0; j < N; j++) { const k = (j + 1) % N, a = rings[i - 1][j], b = rings[i - 1][k], c = rings[i][j], d = rings[i][k]; if (i === 1) face(kind, a, d, c); else if (r() < .5) { face(kind, a, d, c); face(kind, a, b, d); } else { face(kind, a, b, c); face(kind, b, d, c); } } for (let j = 0; j < N; j++) face(kind, back, rings[5][j], rings[5][(j + 1) % N]); };
    for (let k = 0; k < 3; k++) { crystal(k, [0, 0, 0], [0, 1, 0], 1, 1, 6 + k); const n = 2 + k; for (let i = 0; i < n; i++) { const a = (i + r() * .6) / n * 6.283, q = .55 + r() * .25; crystal(k, [Math.cos(a) * q, -.30 - r() * .42, Math.sin(a) * q], [Math.cos(a) * (1.6 + r() * 1.6), 1, Math.sin(a) * (1.6 + r() * 1.6)], .20 + r() * .26, .30 + r() * .26, 5); } }
    return new Float32Array(V); }
  const VSP = `#version 300 es
precision highp float; layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec3 m; layout(location=3) in vec4 s; uniform mat4 uVP; ${SPEAR} out vec3 P,N,Q; out vec3 B; out float Y; flat out vec4 I; flat out vec3 J;
void main(){ vec3 c,x; float L; vec3 g; spear(gl_InstanceID,c,x,L,g); vec4 h=h4(float(gl_InstanceID)+9.); if(abs(float(gl_InstanceID%3)-s.w)>.5||L<=0.||g.y>1.05){ gl_Position=vec4(2.,2.,2.,1.); return; }
 float thin=mix(.078,.120,h.x), brk=0.; Y=p.y; mat3 F=frame(x,h.y*6.283+(max(g.x,0.)*.22+g.z*5.)*(h.z>.5?1.:-1.)); vec3 q=p, nn=n; if(brk>0.){ vec4 f=fract(sin(s.z*vec4(912.7,411.3,177.9,683.1))*43758.5); float k=1.-smoothstep(0.,.85,brk); q=m+(p-m)*k; float a=brk*(f.x-.5)*16.; vec3 ax2=normalize(f.yzw-.5+1e-3); q=m+(q-m)*cos(a)+cross(ax2,q-m)*sin(a)+ax2*dot(ax2,q-m)*(1.-cos(a)); nn=n*cos(a)+cross(ax2,n)*sin(a)+ax2*dot(ax2,n)*(1.-cos(a)); vec3 v=vec3(m.x*5.+(f.y-.5)*9.,-6.-9.*f.z,m.z*5.+(f.w-.5)*9.); q+=v*(1.-exp(-brk*2.6))/2.6; }
 float st=1.+step(.001,g.z)*(1.05+1.5*g.z*g.z*uRush); vec3 w=c+F*(vec3(q.x*thin,(q.y-1.)*(q.y<1.&&g.z>0.?st:1.),q.z*thin)*L*1.25); P=w; N=normalize(F*vec3(nn.x/thin,nn.y,nn.z/thin)); Q=vec3(p.x*thin*4.,p.y,p.z*thin*4.)+float(gl_InstanceID)*3.7; B=vec3(s.xy,1.-s.x-s.y); I=vec4(s.z,p.y,g.z,h.w); J=vec3(g.x,g.y,L); gl_Position=uVP*vec4(w,1.); }`;
  // ice you can see through: it bends what is behind it, holds cracks and cloudy white inside, and is rough and frosted where it snapped
  const FSP = (NOISE, ENV, lite) => (lite ? x => x.replace('i<3;i++){ vec3 q=Q+T', 'i<2;i++){ vec3 q=Q+T').replace('vec3(n3(Q*23.),n3(Q*23.+5.),n3(Q*23.+11.))-.5', 'g1.zxy*.8').replace('smoothstep(.80,.86,n3((Q+T*.06)*46.))*.5', '0.').replace('env(P,T)*vec3(.10,.17,.24)', 'vec3(.004,.010,.022)').replace('vec3(texture(uScn,uv+of*.94).r,texture(uScn,uv+of).g,texture(uScn,uv+of*1.07).b)', 'texture(uScn,uv+of).rgb').replace('fbm((Q+T*.10)*vec3(3.2,1.5,3.2))', 'n3((Q+T*.10)*vec3(4.2,2.,4.2))*.62+.18') : x => x)(`#version 300 es
precision highp float; in vec3 P,N,Q,B; in float Y; flat in vec4 I; flat in vec3 J; out vec4 o; uniform sampler2D uScn; uniform vec2 uRes; uniform mat4 uVP; uniform vec3 uCen; uniform float uStrain;` + NOISE + ENV + `
void main(){ float eat=-9., fz=0.; if(J.y>0.){ float nz=(n3(Q*6.)-.5)*.42+(n3(Q*21.+3.)-.5)*.24+(n3(Q*64.+7.)-.5)*.16; eat=Y+nz-(1.12-2.36*J.y/.80); if(eat>0.) discard; fz=smoothstep(-1.15,-.05,eat)*smoothstep(0.,.10,J.y); } vec3 V=normalize(uCam-P), n=normalize(N); if(dot(n,V)<0.) n=-n; vec3 g1=vec3(n3(Q*5.),n3(Q*5.+9.),n3(Q*5.+17.))-.5, g2=vec3(n3(Q*23.),n3(Q*23.+5.),n3(Q*23.+11.))-.5; float back=smoothstep(-.15,-.95,I.y); vec3 ns=normalize(n+g1*.30+g2*(.07+.35*back));
 float nv=max(dot(ns,V),0.), F=.035+.965*pow(1.-nv,5.); vec2 uv=gl_FragCoord.xy/uRes; vec4 c0=uVP*vec4(P,1.), c1=uVP*vec4(P-ns*.16*(1.-.4*nv),1.); vec2 of=(c1.xy/c1.w-c0.xy/c0.w)*.5; vec3 bg=vec3(texture(uScn,uv+of*.94).r,texture(uScn,uv+of).g,texture(uScn,uv+of*1.07).b);
 vec3 T=refract(-V,ns,.763); float body=.5+.5*nv; vec3 c=bg*mix(vec3(.80,.92,1.),vec3(.30,.60,.86),body)*1.15+env(P,T)*vec3(.10,.17,.24);
 // inside: sheets of old fracture, a cloudy heart, bubbles
 float sh=0.; for(int i=0;i<3;i++){ vec3 q=Q+T*(.05+.09*float(i)); float v=n3(q*vec3(7.,2.6,7.)+float(i)*13.); sh+=pow(1.-abs(v*2.-1.),22.)*(1.-.22*float(i)); } float milk=smoothstep(.46,.80,fbm((Q+T*.10)*vec3(3.2,1.5,3.2)))*(.35+.65*back); float bub=smoothstep(.80,.86,n3((Q+T*.06)*46.))*.5;
 vec3 key=normalize(vec3(-.55,.72,.42)), H=normalize(key+V); vec3 Lh=uCen-P; float dh=length(Lh); Lh/=dh; float kd=max(dot(ns,key),0.), self=max(dot(n,Lh),0.)*.6+.4*pow(max(dot(-V,Lh)*.5+.5,0.),2.);
 vec3 lit=vec3(.10,.17,.25)*(.25+kd)+vec3(.02,.13,.26)*self*exp(-dh*.7)*(1.+3.*uRing); c+=lit*(sh*2.1+milk*.75+bub); c=mix(c,lit*1.9+vec3(.012,.022,.034),clamp(back*(.42+.5*n3(Q*15.)),0.,.86));
 // outside: the sky and the ring on its skin, hard points of light
 vec3 R=reflect(-V,ns); c+=env(P,R)*F*1.7+vec3(.55,.80,1.)*F*.075; float sp=pow(max(dot(ns,H),0.),260.)*3.2+pow(max(dot(normalize(n+g2*.5),H),0.),60.)*.20; c+=sp*vec3(.80,.94,1.1)*(1.-back*.7);
 vec3 L2=uHalo-P; float d2=length(L2); L2/=d2; c+=uRing*exp(-max(d2-1.,0.)*.5)*(pow(max(dot(ns,normalize(L2+V)),0.),40.)*vec3(.5,1.1,1.5)+vec3(.02,.13,.24)*(sh+milk*.6+.25));
 // worn edges, brighter where they are sharp, broken up so they never read as a drawn line
 float w=min(min(B.x,B.y),B.z), fw=fwidth(w); float e=(1.-smoothstep(fw*.3,fw*1.7,w))*smoothstep(.36,.72,n3(Q*9.+3.)); c+=e*vec3(.26,.42,.56)*(.10+.65*kd+.4*uRing);
 // about to give way: the cracks inside fill with light
 float cr=pow(1.-abs(n3(Q*vec3(9.,5.,9.)+31.)*2.-1.),16.)+sh; c+=uStrain*vec3(.16,.72,1.30)*(cr*.55+.02); if(J.y>0.){ vec3 pw=vec3(.16,.27,.42)*(.30+.9*kd+.5*self)+vec3(.03,.16,.32)*exp(-dh*1.1); pw*=.55+.9*n3(Q*52.); c=mix(c,pw,fz*.92); float ed=exp(eat*30.); c+=vec3(.12,.60,1.30)*ed*.9+vec3(.7,1.,1.2)*exp(eat*95.)*.9; c+=vec3(.05,.30,.62)*exp(-J.y*9.)*.35; }
 o=vec4(c,1.); }`);
  // the cold it drags behind it, still hanging there after it has stopped
  const VST = `#version 300 es
precision highp float; layout(location=0) in vec2 a; uniform mat4 uVP; uniform vec3 uCam; ${SPEAR} out vec2 q; out float k,sd; void main(){ vec3 c,x; float L; vec3 g; spear(gl_InstanceID,c,x,L,g); float t=a.x*.5+.5, len=L*(3.2+5.5*g.z*uRush), hold=g.x>0.?exp(-g.x*1.15):1.; if(g.y>0.) hold*=exp(-g.y*7.); k=L<=0.?0.:hold*(g.z>0.?.35+.65*g.z*uRush:1.); vec3 p=c-x*(L*.35+t*len*1.3); vec3 sd3=normalize(cross(x,uCam-p)); float w=L*(.10+.34*t)*(1.+max(g.x,0.)*.7); q=vec2(t,a.y); sd=float(gl_InstanceID)*7.3; gl_Position=k<=.004?vec4(2.,2.,2.,1.):uVP*vec4(p+sd3*a.y*w,1.); }`;
  const FST = NOISE => `#version 300 es
precision highp float; in vec2 q; in float k,sd; out vec4 o; uniform float uTm;` + NOISE + ` void main(){ float n=fbm(vec3(q.x*5.+sd,q.y*1.6,uTm*.35+sd)), m=fbm(vec3(q.x*13.+sd,q.y*3.,uTm*.5)); float a=smoothstep(1.,.1,abs(q.y))*smoothstep(0.,.10,q.x)*pow(1.-q.x,1.6)*smoothstep(.34,.78,n*.7+m*.45); o=vec4(vec3(.22,.36,.50)*a*k*.55,a*k*.30); }`;
  // where it stopped, the air itself has cracked
  const VSK = `#version 300 es
precision highp float; layout(location=0) in vec2 a; uniform mat4 uVP; ${SPEAR} out vec2 q; out vec2 k; out float sd; void main(){ vec3 c,x; float L; vec3 g; spear(gl_InstanceID,c,x,L,g); mat3 F=frame(normalize(uCen-c),float(gl_InstanceID)*1.7); float hs=fract(float(gl_InstanceID)*.37), z=(L<=0.||g.x<0.)?0.:(.15+.13*hs)*(1.+max(g.y,0.)*2.6); q=a; float n=max(g.x,0.); k=vec2(1.-exp(-n*14.),(.34+1.3*exp(-n*5.)+1.6*uStr*0.+2.2*exp(-abs(g.y)*9.)*step(0.,g.y))*exp(-max(g.y,0.)*4.2)); sd=float(gl_InstanceID); gl_Position=z<=0.?vec4(2.,2.,2.,1.):uVP*vec4(c+F[0]*a.x*z+F[2]*a.y*z,1.); }`.replace('+1.6*uStr*0.', '');
  // drawn once when the page starts, four different ones on one sheet, then only looked up
  const FSB = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; void main(){ vec2 cell=floor(uv*2.), q=(fract(uv*2.)*2.-1.)*1.02; float sd=1.+cell.x*5.3+cell.y*11.9, r=length(q);
#define h2(p) fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3)))+sd*3.1)*43758.5)
 vec2 d0=q/max(r,1e-3); vec2 u=d0*pow(r,.62)*3.6; vec2 n=floor(u), f=fract(u), mg=vec2(0.), mr=vec2(0.); float md=8.; for(int j=-1;j<2;j++) for(int i=-1;i<2;i++){ vec2 g=vec2(float(i),float(j)), v=g+h2((n+g))-f; float d=dot(v,v); if(d<md){ md=d; mr=v; mg=g; } } md=8.; vec2 nr=vec2(1.,0.); for(int j=-2;j<3;j++) for(int i=-2;i<3;i++){ vec2 g=mg+vec2(float(i),float(j)), v=g+h2((n+g))-f; if(dot(mr-v,mr-v)>1e-4){ float d=dot(.5*(mr+v),normalize(v-mr)); if(d<md){ md=d; nr=normalize(v-mr); } } }
 float radial=abs(dot(vec2(-nr.y,nr.x),d0)); float keep=smoothstep(.45,.85,radial)+.45*step(.62,h2((n+mg+7.)).x); float w=mix(.055,.020,r); float m=smoothstep(w,0.,md)*keep; float fc=.05*step(.55,h2((n+mg)).y)*smoothstep(.9,.2,r); float edge=smoothstep(1.,.30,r+.35*(h2((n+mg)).x-.5)); o=vec4(clamp((m*.95+fc)*edge,0.,1.)); }`;
  const FSK = `#version 300 es
precision highp float; in vec2 q; in vec2 k; in float sd; out vec4 o; uniform sampler2D uCrk; void main(){ float r=length(q); if(r>1.) discard; float n=floor(sd+.5); vec2 c=vec2(mod(n,2.),mod(floor(n*.5),2.)); float m=texture(uCrk,(c+.5+q*.49)*.5).r; float open=smoothstep(k.x*1.02,k.x*.7,r); float g=(m*open+exp(-r*15.)*.9+exp(-r*3.)*.055)*k.y; o=vec4(vec3(.24,.52,.74)*g,clamp(g*.6,0.,1.)); }`;
  // what is left of them: powder. It leaves each shard exactly where the edge that eats it has got to, hangs for a moment, is pushed away from him, and the wind takes it
  const FLOW = `vec3 flow(vec3 p,float t){ vec3 w=p*2.7+vec3(0.,t*.35,t*.22), a=vec3(sin(w.y*1.7+w.z*1.1)+cos(w.z*2.3-w.x*.7),sin(w.z*1.5+w.x*1.3)+cos(w.x*2.1-w.y*.9),sin(w.x*1.6+w.y*1.2)+cos(w.y*2.2-w.z*.8)); w=p*8.1+a*.8+vec3(t*.7,0.,-t*.5); return a*.62+.38*vec3(sin(w.y+w.z*1.4)+cos(w.z*1.9-w.x),sin(w.z+w.x*1.3)+cos(w.x*1.8-w.y),sin(w.x+w.y*1.5)+cos(w.y*1.7-w.z)); }
vec3 born(vec3 p,vec3 x,float L,float id,vec4 a,out float t0){ vec4 h=h4(id+9.); float thin=mix(.078,.120,h.x), y0=1.-1.86*a.y; t0=.80*(1.12-y0)/2.36+(a.z-.5)*.07; float pr=y0>-.12?.92*pow(max(0.,(1.-y0)/1.12),.85):.96-.10*(-.12-y0); float an=a.x*6.2832; mat3 F=frame(x,h.y*6.283); return p+F*vec3(cos(an)*pr*thin*(.55+.5*a.w),y0-1.,sin(an)*pr*thin*(.55+.5*a.w))*L*1.25; }
vec3 drift(vec3 b,vec3 p,float t,vec4 a,float sp){ vec3 od=normalize(b-uCen+1e-3); float w=1.-exp(-t*1.9); vec3 q=b+od*sp*(w*.40+t*.06)+vec3(.19,.045,.03)*pow(t,1.45)*(.55+1.1*a.z)-vec3(0.,.030,0.)*t*t*(.3+a.w); return q+flow(b*1.15+a.xyz*.10,t)*(.022*min(t*3.,1.)+.170*t*exp(-t*.16)); }`;
  const VSD = `#version 300 es
precision highp float; layout(location=0) in vec2 c; layout(location=1) in vec4 a; uniform mat4 uVP; uniform vec3 uCam; uniform vec2 uRes; uniform float uDen; ${SPEAR} ${FLOW} out vec2 q; out float k; out vec3 cl; flat out float rr;
void main(){ int id=gl_InstanceID%46; vec3 p,x; float L; vec3 g; spear(id,p,x,L,g); q=c; k=0.; cl=vec3(0.); rr=0.; vec4 b=fract(a*vec4(57.31,91.7,33.13,71.9)+a.yzwx*13.7); float t0; vec3 s=born(p,x,L,float(id),a,t0); float t=g.y-t0, life=2.3+2.6*b.x; if(L<=0.||g.y<=0.||t<=0.||t>life){ gl_Position=vec4(2.,2.,2.,1.); return; }
 float big=b.y*b.y*b.y*b.y; rr=big; vec3 w=drift(s,p,t,b,.18+1.05*b.z*b.z); vec4 e=uVP*vec4(w,1.); float z=(.00055+.0012*b.w*b.w+.0030*big)*(1.-.35*t/life), px=z*uRes.y/max(e.w,.08); float n=min(px/1.05,1.); e.xy+=c*max(px,1.05)/uRes*2.*e.w; gl_Position=e; float f=1.-t/life; f*=f*(3.-2.*f); float near=smoothstep(.10,.34,e.w), d=length(w-uCen);
 float tw=.45+.55*pow(.5+.5*sin(uTm*(5.+13.*b.x)+b.y*40.),4.); k=pow(n,1.35)*f*near*mix(.60,1.25*tw,big*.8+.2)*uDen; cl=mix(vec3(.17,.34,.56),vec3(.44,.66,.88),b.w)*(.55+.75*exp(-d*1.0))+vec3(.22,.75,1.35)*exp(-t*9.)*.9+vec3(.02,.10,.20)*exp(-t*1.6); }`;
  const FSD = `#version 300 es
precision highp float; in vec2 q; in float k; in vec3 cl; flat in float rr; out vec4 o; void main(){ float r=dot(q,q); if(r>1.) discard; float a=mix(1.-r,exp(-r*3.2),.6); vec2 p=abs(q); a+=rr*.9*(smoothstep(.16,0.,p.x)*(1.-p.y)+smoothstep(.16,0.,p.y)*(1.-p.x))*.6; o=vec4(cl*a*k,0.); }`;
  // and the body of it: soft clouds the powder makes while it is still together
  const VSU = `#version 300 es
precision highp float; layout(location=0) in vec2 c; layout(location=1) in vec4 a; uniform mat4 uVP; uniform vec3 uCam; uniform vec2 uRes; ${SPEAR} ${FLOW} out vec2 q; out vec3 sd; out float k; out vec3 cl;
void main(){ int id=gl_InstanceID%46; vec3 p,x; float L; vec3 g; spear(id,p,x,L,g); q=c; k=0.; cl=vec3(0.); vec4 b=fract(a*vec4(57.31,91.7,33.13,71.9)+a.yzwx*13.7); sd=b.xyz*19.; float t0; vec3 s=born(p,x,L,float(id),a,t0); float t=g.y-t0, life=1.5+1.9*b.x; if(L<=0.||g.y<=0.||t<=0.||t>life){ gl_Position=vec4(2.,2.,2.,1.); return; } vec3 w=drift(s,p,t,b,.16+.60*b.z*b.z); vec4 e=uVP*vec4(w,1.); float z=L*(.12+.70*(1.-exp(-t*1.3))+.26*t)*(.7+.7*b.y); float an=b.w*6.28+t*(b.x-.5)*.7; vec2 r=mat2(cos(an),sin(an),-sin(an),cos(an))*c; e.xy+=r*z*vec2(uRes.y/uRes.x,1.)*2.*1.35; gl_Position=e; sd.z+=t*.35; float f=1.-t/life; k=min(t*9.,1.)*f*f*smoothstep(.16,.50,e.w)*.20/(1.+t*1.1); float d=length(w-uCen); cl=vec3(.20,.36,.56)*(.35+.95*exp(-d*1.1))+vec3(.06,.36,.78)*exp(-t*4.5); }`;
  const FSU = NOISE => `#version 300 es
precision highp float; in vec2 q; in vec3 sd; in float k; in vec3 cl; out vec4 o;` + NOISE + ` void main(){ float r=length(q); if(r>1.) discard; float n=n3(vec3(q*1.7,0.)+sd)*.55+n3(vec3(q*3.9,1.)+sd*1.3)*.30+n3(vec3(q*8.7,2.)+sd*1.7)*.15; float a=smoothstep(.34,.78,n+.30*(1.-r)-.12)*smoothstep(1.,.25,r); o=vec4(cl*a*k,a*k*.45); }`;
  root.MAN = { VSL, VSE, FSE, VSC, FSC, build, VSM, FSM, VSA, FSA, FSQ, FSW, VSY, FSY, shards, VSP, FSP, VST, FST, VSK, FSK, FSB, VSD, FSD, VSU, FSU };
})(typeof globalThis !== 'undefined' ? globalThis : this);
