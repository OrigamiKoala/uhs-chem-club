/** shaders.js — what the graphics card runs for the landing page (journey.js draws with these). */

const NOISE = `
uniform sampler3D uNoise;
float vn(vec3 p){vec3 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return texture(uNoise,(i+f+.5)/32.).r;}
float fbm(vec3 p,int n){float a=.5,s=0.,w=0.;for(int i=0;i<n;i++){s+=a*vn(p);w+=a;p=p*2.03+vec3(1.7,9.2,4.1);a*=.5;}return s/w;}
`;
const TONE = `vec3 tone(vec3 c){c=max(c,0.);float m=max(max(c.r,c.g),max(c.b,1e-4)),k=1.-exp(-m*1.15);return pow(mix(c/m*k,vec3(k),smoothstep(1.2,7.,m)*.55),vec3(1./2.2));}
float dith(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))))-.5;}`;

export const QUAD_VS = `in vec2 aQ;out vec2 vUv;void main(){vUv=aQ*.5+.5;gl_Position=vec4(aQ,0.,1.);}`;

/* ---- the stars, which move to the pointer's touch */

/** Where a star stands with nothing touching it. a: now, b: a frame ago (clip space). fl: how much it shows, r: its size. Stars of the far sky have aS.w 0; dust near the camera, which streams past as it flies, 1. */
const HOME = `uniform mat4 uVP,uVPl;uniform vec3 uEye,uEyel,uFly;uniform float uDust,uAsp;
void home(out vec4 a,out vec4 b,out float fl,out float r){fl=1.;r=aT.w;if(aS.w<.5){a=uVP*vec4(uEye+aS.xyz*900.,1.);b=uVPl*vec4(uEyel+aS.xyz*900.,1.);}
else{vec3 B=vec3(90.);vec3 w=mod(aS.xyz*B+uFly-uEye,B)-B*.5;a=uVP*vec4(uEye+w,1.);b=uVPl*vec4(uEye+w,1.);float l=length(w);fl=uDust*smoothstep(45.,24.,l)*smoothstep(1.5,7.,l);r*=14./max(l,3.);}}`;
/**
 * One step of every star, each on its own. aO: how far it has been drawn from its place, and how fast it is going (half-heights of the
 * screen). uTouch: where the pointer is, how strongly it holds, how fast time runs. Held stars gather to the pointer and circle it; a
 * moving pointer trails them behind it; a press (uTap: where, how long ago) sends a ring outward; let go, each returns to its own place.
 */
export const STIR_VS = `in vec4 aS;in vec4 aT;in vec4 aO;out vec4 oO;uniform vec4 uTouch;uniform vec2 uMove;uniform vec3 uTap;${HOME}
void main(){vec4 a,b;float fl,r;home(a,b,fl,r);vec2 o=aO.xy,v=aO.zw;float dt=uTouch.w;float own=fract(aS.x*57.3+aS.y*91.7),lag=(.55+.9*own)/(1.+max(aT.w-1.,0.)*.35);vec2 f=vec2(0);float held=0.;
if(a.w>.1){vec2 p=a.xy/a.w*vec2(uAsp,1.)+o,d=p-uTouch.xy;float l=length(d);float R=.42+.16*own;float g=exp(-l*l/(R*R))*uTouch.z;held=g;vec2 n=d/max(l,.001);float ring=.02+.3*own;
f+=-n*(l-ring)*g*9.*lag+vec2(-n.y,n.x)*g*1.5*smoothstep(0.,.1,l)*lag+(uMove-v)*g*2.4*lag;
if(uTap.z<2.){vec2 e=p-uTap.xy;float k=length(e),w=(k-uTap.z*1.5)/.13;f+=e/max(k,.001)*exp(-w*w)*exp(-uTap.z*2.2)*10.*lag;}}
f-=o*mix(5.5,.9,min(held*1.3,1.))*(.7+.6*own);v=(v+f*dt)*exp(-dt*mix(2.1,1.3,held));v*=min(1.,2.6/max(length(v),.001));oO=vec4(o+v*dt,v);gl_Position=vec4(9.);gl_PointSize=1.;}`;
export const NONE_FS = `void main(){}`;

/** The dark behind the stars, and the still haze of the galaxy's band with its lanes of dust. Drawn small and enlarged; looked up by direction, so turning the camera turns the sky. */
export const SKY_FS = `in vec2 vUv;out vec4 o;uniform mat3 uCam;uniform float uTan,uAsp;uniform vec3 uC0,uC1,uC2;${NOISE}
void main(){vec3 d=normalize(uCam*vec3((vUv*2.-1.)*vec2(uAsp,1.)*uTan,-1.));vec3 q=d*3.+3.;float h=dot(d,normalize(vec3(.34,.8,.5)))+(fbm(q*.8,2)-.5)*.16;
float wide=exp(-h*h/.11),core=exp(-h*h/.022),n=fbm(q*1.6,5);float lane=smoothstep(.4,.74,fbm(q*3.4+11.,5)+.12*core-.04)*core;
vec3 k=vec3(.0009,.0012,.0032)+uC0*.02+mix(uC0,vec3(.09,.15,.42),.5)*wide*(.02+.07*n*n)+mix(vec3(.2,.25,.5),uC1,.3)*core*n*n*.12;k*=1.-.45*lane;o=vec4(sqrt(k*.25),1.);}`;
export const SKY_UP_FS = `in vec2 vUv;out vec4 o;uniform sampler2D uSky;uniform float uFade;${TONE}
void main(){vec3 c=texture(uSky,vUv).rgb;c=c*c*4.;vec2 q=vUv-.5;c*=1.-dot(q,q)*.9;o=vec4(tone(c*uFade)+dith(gl_FragCoord.xy)/170.,1.);}`;

/** The stars as they are seen: twinkling, and drawn out along their motion. uHush: a box (middle, half size) where words stand over them and they are faint. */
export const STAR_VS = `in vec4 aS;in vec4 aT;in vec4 aO;out vec4 vC;out vec3 vL;uniform float uTime,uPx,uFade;uniform vec4 uHush;${HOME}
void main(){vec4 a,b;float r,fl;home(a,b,fl,r);if(a.w<.1||b.w<.1||fl<=0.){gl_Position=vec4(9.);gl_PointSize=1.;return;}
vec2 A=vec2(uAsp,1.),p=a.xy/a.w+aO.xy/A,q=b.xy/b.w+aO.xy/A;float go=length(aO.zw);
vec2 m=((p-q)*A*1.6+aO.zw*.035)*.5/uPx;float L=min(length(m),70.);vec2 dir=L>.01?normalize(m):vec2(1,0);
vec2 hq=max(abs(p*A-uHush.xy)-uHush.zw,0.);fl*=mix(.16,1.,smoothstep(0.,.07,length(hq)));
float tw=1.+.4*sin(uTime*(1.+3.*fract(aS.x*91.7))+aS.y*80.)*step(aS.w,.5);
float R=r*(1.+min(go,1.)*.3);float s=R*7.+L;gl_PointSize=s;gl_Position=vec4(p,0.,1.);vL=vec3(dir*L/s,R/s);vC=vec4(aT.rgb*(tw+min(go,1.5)*1.1)*uFade*fl*(R*3./(R*3.+L)),R);}`;
export const STAR_FS = `in vec4 vC;in vec3 vL;out vec4 o;void main(){vec2 p=vec2(gl_PointCoord.x-.5,.5-gl_PointCoord.y);float l=dot(vL.xy,vL.xy);float t=l>1e-7?clamp(dot(p,vL.xy)/l,-.5,.5):0.;
float d=length(p-vL.xy*t)/vL.z;float e=smoothstep(.5,.3,max(abs(p.x),abs(p.y)));float g=exp(-d*d*2.2)+.1*exp(-d*1.25)*smoothstep(.9,2.2,vC.w);
if(vC.w>2.1&&l<1e-4)g+=.2*exp(-min(abs(p.x),abs(p.y))/vL.z*4.)*exp(-d*.95);o=vec4(vC.rgb*g*e,0.);}`;

/* ---- things with light on them */

const LIT = `uniform vec3 uSun,uSunC,uUp,uDn,uPt,uPtC,uFogC,uEye;uniform float uFog;
vec3 lit(vec3 b,vec3 n,vec3 w,float sp){vec3 v=normalize(uEye-w);vec3 l=uPt-w;float d2=dot(l,l);l*=inversesqrt(d2);float at=1./(1.+d2*.02);
vec3 c=b*(mix(uDn,uUp,n.y*.5+.5)+uSunC*max(dot(n,uSun),0.)+uPtC*at*max(dot(n,l)*.85+.15,0.));
float s=pow(max(dot(n,normalize(uSun+v)),0.),36.);c+=sp*uSunC*s*.6;c+=sp*uPtC*at*pow(max(dot(n,normalize(l+v)),0.),30.)*.6;
float rim=pow(1.-max(dot(n,v),0.),3.);return c+uUp*rim*(.35+sp);}
vec3 fog(vec3 c,vec3 w){float d=length(w-uEye);return mix(uFogC,c,exp(-pow(d*uFog,1.5)));}`;
const HASH = `vec3 h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973)+.013);p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
mat3 rot(vec3 a,float t){float c=cos(t),s=sin(t),k=1.-c;return mat3(c+a.x*a.x*k,a.y*a.x*k+a.z*s,a.z*a.x*k-a.y*s,a.x*a.y*k-a.z*s,c+a.y*a.y*k,a.z*a.y*k+a.x*s,a.x*a.z*k+a.y*s,a.y*a.z*k-a.x*s,c+a.z*a.z*k);}`;

/** The ship and the person. Parts move by their own matrices; uShat bursts it into its triangles and back. */
export const SOLID_VS = `in vec3 aP;in vec3 aN;in vec4 aC;in float aI;in vec3 aM;uniform mat4 uVP,uM[14];uniform float uShat,uSize;uniform vec3 uTo;out vec3 vW,vN,vO,vNo;out vec4 vC;out float vS;${HASH}
void main(){mat4 m=uM[int(aI+.5)];vec3 r=h3(aM*37.+aI*7.);float t=clamp(uShat*1.7-r.x*.7,0.,1.);float e=t*t*(3.-2.*t);
vec3 l=aM+rot(normalize(r-.5),e*9.)*(aP-aM)*(1.-e);vec3 w=(m*vec4(l,1.)).xyz;w+=(r-.5)*uSize*sin(e*3.14)*1.4+(uTo-w)*e*e;
vW=w;vN=mat3(m)*(rot(normalize(r-.5),e*9.)*aN);vO=aP;vNo=aN;vC=aC;vS=e;gl_Position=uVP*vec4(w,1.);}`;
export const SOLID_FS = `in vec3 vW,vN,vO,vNo;in vec4 vC;in float vS;out vec4 o;uniform float uHull,uFade;${NOISE}${LIT}${TONE}
void main(){vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;vec3 b=pow(vC.rgb,vec3(2.2));float sp=.25;
if(uHull>.5&&vC.a<.02){vec3 a=abs(vNo);vec2 q=a.x>.6?vO.zy:a.y>.6?vO.zx:vO.xy;float w=fwidth(q.x)+fwidth(q.y);
vec2 C=vec2(3.4,2.5),c=(q+vec2(.35,.9))/C,id=floor(c),f=fract(c);float hs=fract(sin(dot(id,vec2(127.1,311.7)))*4375.5);
if(hs<.3){C.x*=.5;id.x+=.5*step(.5,f.x);f.x=fract(f.x*2.);}else if(hs<.55){C.y*=.5;id.y+=.5*step(.5,f.y);f.y=fract(f.y*2.);}hs=fract(sin(dot(id,vec2(127.1,311.7)))*4375.5);
vec2 g=min(f,1.-f)*C;float seam=smoothstep(.012+w,.006,min(g.x,g.y))*smoothstep(.3,.03,w);
vec2 rv=abs(g-vec2(.12));float riv=smoothstep(.035+w,.03,length(rv))*smoothstep(.09,.02,w);
float big=fbm(vO*.55+3.,3),str=vn(vec3(q.x*2.6,q.y*.35,4.)),fine=vn(vO*5.);
b*=.7+.38*hs;b*=.45+.95*big;b=mix(b,b*vec3(.8,.92,1.12),step(.55,fract(hs*7.3)));float rust=smoothstep(.6,.84,big*.5+str*.42+fine*.16);b=mix(b,vec3(.2,.075,.028)*(.6+.8*fine),rust*.75);
b*=1.-.55*seam;b*=1.+.35*riv;sp=.75*(1.-rust)*(.3+1.2*fine*big*2.);if(!gl_FrontFacing){b*=.5;sp=.1;}}
vec3 c=lit(b,n,vW,sp)+pow(vC.rgb,vec3(2.2))*vC.a*5.;c=mix(c,vec3(1.6,1.15,.62),smoothstep(0.,.35,vS)*.85);c=fog(c,vW);o=vec4(tone(c*uFade),1.);}`;

/** Where a shard stands in one shape, by the shape's kind: tiles turn over (5), the galaxy turns (6), the guardian is struck (4). Written once for each end of the journey, because passing matrices to a function copies them. */
const shape = (name, kind, mats) => `S ${name}(vec4 p,vec4 n,vec4 c,vec3 r){S s;float al=fract(n.w)>.25?1.:0.;int b=int(n.w);vec3 P=p.xyz,N=n.xyz;s.s=p.w;s.c=c;vec3 U=vec3(0,1,0);
if(${kind}==5&&b>=2){float id=float(b-2);vec3 q=cell(id);vec3 out_=normalize(vec3(q.x,0,q.z));vec3 sd=vec3(out_.z,0,-out_.x);
float k=fract(id*.61803+.31);float since=(uLit.x-k)*uLit.y;float fl=smoothstep(0.,.9,since);float a=fl*3.14159+.045*sin(uTime*.8+id);float cs=cos(a),sn=sin(a);
vec3 X=sd*cs+out_*sn,Z=out_*cs-sd*sn;P=q+X*p.x+vec3(0,p.y,0)+Z*p.z-out_*.5*sin(fl*3.14159)*3.;N=X*n.x+vec3(0,n.y,0)+Z*n.z;
vec3 lit=mix(vec3(.9,.61,.14),vec3(1.,.8,.45),r.x*.6);s.c.rgb=mix(c.rgb,lit,fl*(c.a>.1?1.:.55));s.c.a=mix(c.a,c.a>.1?.75:.1,fl)+exp(-max(since,0.)*1.6)*step(0.,since)*.7;b=0;}
if(${kind}==6&&b==0){float R=length(P.xz);float a=uTime*2.2/(R*.5+9.);float cs=cos(a),sn=sin(a);P.xz=mat2(cs,sn,-sn,cs)*P.xz;}
if(${kind}==4){for(int i=0;i<5;i++){vec3 d=P-uHit[i].xyz;float t=uHit[i].w;float f=exp(-dot(d,d)/7.5)*(.55+.45*r.z);if(t>0.&&t<1.6){float g=sin(min(t/.22,1.)*1.57)*(1.-smoothstep(.45,1.6,t));P+=f*g*(normalize(d+N*2.5+(r-.5)*2.)*(4.+9.*r.x)+vec3(0,-3.*t*t,0));s.c.a+=f*g*1.2;s.c.rgb=mix(s.c.rgb,vec3(1.,.62,.25),f*g);}}}
int m=b*3;vec4 q=vec4(P,1.);s.p=vec3(dot(${mats}[m],q),dot(${mats}[m+1],q),dot(${mats}[m+2],q));s.n=normalize(vec3(dot(${mats}[m].xyz,N),dot(${mats}[m+1].xyz,N),dot(${mats}[m+2].xyz,N))+1e-6);s.u=vec3(dot(${mats}[m].xyz,U),dot(${mats}[m+1].xyz,U),dot(${mats}[m+2].xyz,U));s.s*=length(s.u);s.al=al;return s;}`;

/**
 * The shards: one crowd of small pyramids that is every place in turn. Each has a home in the shape being left (A) and the shape being
 * made (B), and goes from one to the other by way of a ring round the ship, as a star.
 */
export const SWARM_VS = `in vec3 aV;in vec3 aVn;in vec4 a0;in vec4 a1;in vec4 a2;in vec4 b0;in vec4 b1;in vec4 b2;
uniform mat4 uVP;uniform vec4 uA[48],uB[48];uniform float uU,uTime,uScale,uMote;uniform int uKA,uKB;uniform vec3 uShip,uAx;uniform vec4 uHit[5];uniform vec2 uLit;uniform vec3 uEye;out vec3 vW,vN;out vec4 vC;out float vE;${HASH}
struct S{vec3 p;vec3 n;float s;vec4 c;float al;vec3 u;};
vec3 cell(float id){float c=mod(id,18.),r=floor(id/18.);float a=(c-8.5)*.118;float y=(r<7.?17.2-r*1.62:17.2-r*1.62-.7);return vec3(sin(a)*16.,y,cos(a)*16.);}
${shape('shapeA','uKA','uA')}${shape('shapeB','uKB','uB')}
void main(){vec3 r=h3(vec3(float(gl_InstanceID)*.731,float(gl_InstanceID)*1.17+3.,float(gl_InstanceID)*.37+11.));
S A=shapeA(a0,a1,a2,r),B=shapeB(b0,b1,b2,r);float t=clamp((uU-.1-r.x*.3)/.5,0.,1.);float e=t*t*t*(t*(t*6.-15.)+10.);
float ph=r.y*6.283+uTime*.35+e*3.;vec3 ax=normalize(uAx),s1=normalize(cross(vec3(0,1,0),ax)),s2=cross(ax,s1);float rr=9.+15.*r.z*r.z;
vec3 R=uShip+s1*cos(ph)*rr+s2*sin(ph)*rr+ax*(r.x-.62)*56.;
vec3 w=(1.-e)*(1.-e)*A.p+2.*e*(1.-e)*R+e*e*B.p;float mid=smoothstep(0.,.12,e)*smoothstep(1.,.88,e);
w+=mid*1.6*sin(vec3(1.3,1.7,1.1)*uTime+r*40.);
vec3 n=normalize(mix(A.n,B.n,e)+1e-5);float al=e<.5?A.al:B.al;vec3 up=e<.5?A.u:B.u;vec3 X=normalize(abs(dot(n,normalize(up)))>.95?cross(n,vec3(.3,.1,1.)):cross(up,n));vec3 Y=cross(n,X);
float sp=(1.-al)*r.y*6.283;vec3 X2=X*cos(sp)+Y*sin(sp),Y2=cross(n,X2);mat3 T=rot(normalize(r-.5),mid*(uTime*2.+r.x*20.))*mat3(X2,Y2,n);
float flat_=mix(A.al,B.al,e);float s=mix(mix(A.s,B.s,e),.035+.13*pow(r.z,5.),sqrt(mid))*uScale;if(al<.5)s*=mix(1.,smoothstep(1.5,11.,length(w-uEye)),max(sqrt(mid),smoothstep(.7,.8,mix(A.c.a,B.c.a,e))));vec3 V=normalize((1.-e)*(R-A.p)+e*(B.p-R)+1e-4),W=normalize(cross(V,n)+1e-4);T=mat3(normalize(mix(T[0],V,mid)),normalize(mix(T[1],W,mid)),normalize(mix(T[2],cross(V,W),mid)));w+=T*(aV*vec3(1.+4.5*mid,1,1.-.9*flat_)*s);
vC=mix(A.c,B.c,e);vec3 st=mix(vec3(1.,.72,.36),vec3(.8,.88,1.),step(.55,r.y));vC.rgb=mix(vC.rgb,st,mid*.9);vC.a=max(vC.a,mid*.8*uMote);vE=mid;vW=w;vN=T*normalize(aVn*vec3(1.-.86*flat_,1.-.86*flat_,1));gl_Position=uVP*vec4(w,1.);}`;
export const SWARM_FS = `in vec3 vW,vN;in vec4 vC;in float vE;out vec4 o;uniform float uFade;${LIT}${TONE}
void main(){vec3 b=pow(vC.rgb,vec3(2.2));vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;vec3 c=lit(b,n,vW,.35)+b*vC.a*3.2;c=mix(fog(c,vW),c,max(vE,min(vC.a,1.)*.6));o=vec4(tone(c*uFade),1.);}`;

/** Soft lights: a point, a line or a cone (r0 to r1), added to the picture. With uDark, a soft shadow behind words instead. */
export const GLOW_VS = `in vec2 aQ;in vec4 g0;in vec4 g1;in vec4 g2;uniform mat4 uVP;uniform vec3 uEye;out vec2 vP;out vec3 vR;out vec4 vC;
void main(){vec3 a=g0.xyz,b=g1.xyz,d=b-a;float L=length(d);vec3 v=normalize(uEye-mix(a,b,.5));vec3 x=L>1e-4?d/L:normalize(cross(vec3(0,1,0),v));vec3 y=normalize(cross(v,x)+1e-6);if(L<=1e-4)y=cross(v,x);
float R=max(g0.w,g1.w);vec3 w=mix(a,b,aQ.x*.5+.5)+x*aQ.x*R+y*aQ.y*R;vP=vec2((aQ.x*.5+.5)*L+aQ.x*R,aQ.y*R);vR=vec3(g0.w,g1.w,L);vC=g2;gl_Position=uVP*vec4(w,1.);}`;
export const GLOW_FS = `in vec2 vP;in vec3 vR;in vec4 vC;out vec4 o;uniform float uFade;void main(){float t=vR.z>1e-4?clamp(vP.x/vR.z,0.,1.):0.;float r=mix(vR.x,vR.y,t);float d=length(vec2(vP.x-t*vR.z,vP.y))/r;
if(d>1.)discard;float k=1.-d;float g=vC.a>1.5?k*k*(1.-t)*(1.-t)*smoothstep(0.,.06,t+.02):vC.a>.5?k*k*k*(1.-t*.9):k*k*k+pow(k,14.)*2.;o=vec4(vC.rgb*g*uFade,vC.a<-.5?k*k*(3.-2.*k)*(-vC.a-.5)*uFade:0.);}`;

/**
 * The words. aP is a point of a letter on a flat sheet, aM the middle of its triangle, aK where along the line it stands (0 to 1).
 * uWrap 0 holds the sheet in front of the camera; 1 has it lying on the ship's side; between, it peels off and streams across.
 */
export const WORD_VS = `in vec2 aP;in vec2 aM;in float aK;uniform mat4 uVP,uHullM;uniform vec3 uO,uX,uY,uZ,uFrom,uGo;uniform float uWrap,uIn,uOut,uTime,uSpread,uLine;uniform vec4 uSide;uniform vec2 uTilt;out vec3 vW;out vec2 vP;out float vE,vF;${HASH}
void main(){vec3 r=h3(vec3(aM*3.1+20.,7.));float K=clamp(aM.x/uLine+.5,0.,1.);float ti=clamp(uIn*1.75-K*.45-r.x*.3,0.,1.),to=clamp(uOut*1.75-(1.-K)*.35-r.x*.4,0.,1.);
float i=1.-pow(1.-ti,3.),u=to*to;float f=1.-i+u;float ex=min(1.-i+u,1.);
vec3 q=vec3(aM,0.)+rot(normalize(r-.5+1e-4),ex*11.)*vec3(aP-aM,0.)*(1.-ex*.75);
vec3 A=uO+uX*q.x+uY*q.y+uZ*(q.z+dot(q.xy,uTilt));
float e=0.;vec3 w=A;
if(uWrap>0.){float d=clamp(uWrap*1.7-(1.-aK)*.7,0.,1.);e=d*d*(3.-2.*d);vec3 B=(uHullM*vec4(uSide.x,uSide.y+aP.y*uSide.w,uSide.z+aP.x*uSide.w,1.)).xyz;
vec3 hn=normalize(mat3(uHullM)*vec3(-1,0,0));float b=4.*e*(1.-e);float curl=sin(clamp(d*1.6,0.,1.)*3.1416);
w=mix(A,B,e)+uZ*curl*(1.-e)*3.2+hn*b*6.+uY*b*(1.6*sin(aK*7.+uTime*1.3)+1.)+uX*b*1.5*cos(aK*5.-uTime);}
vec3 h=(r-.5)*uSpread;vec3 sw=uX*sin(r.y*6.28+f*4.)+uY*cos(r.y*6.28+f*4.);
w=mix(w,uFrom+h,(1.-i))+sw*4.*(1.-i)*i*1.1;w=mix(w,uGo+h,u*u)+sw*u*(1.-u)*5.;vW=w;vP=aP;vE=e;vF=min(ex,1.);gl_Position=uVP*vec4(w,1.);}`;
export const WORD_FS = `in vec3 vW;in vec2 vP;in float vE,vF;out vec4 o;uniform float uFade,uAlpha,uGrad,uSee;${LIT}${TONE}
void main(){vec3 n=normalize(cross(dFdx(vW),dFdy(vW)));vec3 v=normalize(uEye-vW);if(dot(n,v)<0.)n=-n;float g=vP.y/.7;float m=g>.32?mix(.85,1.,(g-.32)/.68):mix(.48,.85,g/.32);m=mix(1.,m,uGrad*(1.-smoothstep(0.,.25,vE)));
vec3 bone=vec3(.965,.945,.905);vec3 b=pow(bone,vec3(2.2));vec3 l=lit(b*.82,n,vW,.5)+b*.1;l+=pow(max(dot(reflect(-v,n),normalize(vec3(.3,.8,.4))),0.),12.)*vec3(1.,.8,.5)*.7*(1.-vE);
float fr=smoothstep(0.,.12,vE);vec3 c=mix(bone,tone(l),fr);c=mix(c,vec3(1.,.8,.48),smoothstep(0.,.3,vF)*.8);o=vec4(c*mix(uAlpha*m,1.,fr),1.)*uFade*uSee*(1.-smoothstep(.75,1.,vF));}`;

export const VEIL_FS = `in vec2 vUv;out vec4 o;uniform float uA;void main(){o=vec4(.012,.012,.02,1.)*uA;}`;
