/* Noform light: the medium every graphic is shown on. Taken from Noform, light II.
   A graphic only paints its picture onto a screen (an ordinary canvas, one fragment per screen pixel).
   Light does the rest, the same way for every graphic, with one camera for the whole page:
   the screen lights each pixel through R, G, B subpixels behind a dark film (never black);
   a handheld camera, 10% off the screen's pitch, photographs it, smeared and slightly turned;
   the phone sharpens it (inner rim), the lens glares (outer glow), the refresh rolls, and noise survives as soft grain.
   Nothing reaches the photo except through the pixels.

   use:  const [SW,SH]=NoformLight.size(W,H);   // screen size for a W x H photo
         ...paint the picture into a canvas of SW x SH...
         NoformLight.shoot(screen,photo,t,dt,hand,ptr,view);   // photo: the visible 2D canvas, W x H; hand: {} kept per graphic;
                                                              // view: {Z,V,flat}, the camera moved in Z times, V screen pixels off centre, flat 1: no tilt, no lens */
window.NoformLight=(()=>{
 const K0=1.1,GAP=.35,EP=.04,D=Math.min(devicePixelRatio||1,2);
 const cv=document.createElement('canvas'),gl=cv.getContext('webgl',{antialias:false,premultipliedAlpha:false,preserveDrawingBuffer:true});
 const prog=fs=>{const pr=gl.createProgram();for(const [t,s] of [[gl.VERTEX_SHADER,'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'],[gl.FRAGMENT_SHADER,fs]]){const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))console.error(gl.getShaderInfoLog(o));gl.attachShader(pr,o)}
  gl.bindAttribLocation(pr,0,'p');gl.linkProgram(pr);return pr};
 const H=`float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p),u=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),u.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),u.x),u.y);}`;
 /* the screen, photographed */
 const SHOT_FS=`precision highp float;uniform vec2 P,S,OF;uniform float TH,KS,NORM,Z,LN;uniform sampler2D PIC;
const float K0=${K0},GAP=${GAP},EP=${EP};${H}
float film(vec2 f){float sub=fract(f.x*3.);return mix(GAP,1.,smoothstep(.1,.16,sub)*(1.-smoothstep(.84,.9,sub))*smoothstep(.02,.05,f.y)*(1.-smoothstep(.95,.98,f.y)));}
vec3 ch(float k){return k<.5?vec3(1,0,0):k<1.5?vec3(0,1,0):vec3(0,0,1);}
vec3 pic(vec2 c){return texture2D(PIC,(c+.5)/S).rgb;}
void main(){vec2 u=gl_FragCoord.xy,o=u-P*.5;
 float r2=dot(o,o)/dot(P*.5,P*.5),k=K0*KS*(1.+LN*r2)/Z;mat2 RT=mat2(cos(TH),sin(TH),-sin(TH),cos(TH));
 /* zoomed in, a camera pixel covers less than a screen pixel: the smear shrinks to the pixel's own rows, then to a point */
 float sm=mix(max(1.,floor(3.*K0/Z+.5))*Z/K0,.8,smoothstep(2.5,4.,Z));
 vec3 acc=vec3(0),idl=vec3(0);
 for(int j=0;j<8;j++)for(int i=0;i<4;i++){vec2 d=o+((vec2(float(i),float(j))+.5)/vec2(4.,8.)-.5)*vec2(.8,sm);
  vec2 s=RT*(d*k)+S*.5+OF;s.x+=(.15*(h(vec2(floor(u.y/9.),3.1))-.5)+.25*(h(vec2(floor(u.x/2.),floor(u.y/23.)))-.5))*K0/Z;
  vec3 p=pic(floor(s));vec2 f=fract(s);float c=floor(f.x*3.);vec3 e=ch(c);
  acc+=dot(p,e)*NORM*film(f)*(EP+e*(1.-EP));idl+=p;}
 vec3 e=acc/32.+.015,I=idl/32.+.015;
 float g=smoothstep(1.6,8.,Z);
 e=I+(e-I)*mix(.34,.9,g);float l=dot(e,vec3(.3,.5,.2)),li=dot(I,vec3(.3,.5,.2));
 e=mix(I*(l/max(li,.02))*.92+e*.08,e,g);
 gl_FragColor=vec4(e*vec3(.905,.985,.99),li);}`;
 /* the phone: sharpening overshoot, lens glare, rolling refresh, soft grain left by noise reduction */
 const SHOW_FS=`precision highp float;uniform vec2 P,PT;uniform float t;uniform sampler2D T;${H}
vec4 g(vec2 p){return texture2D(T,clamp(p,vec2(.5),P-.5)/PT);}
vec3 lin(vec3 c){return pow(max(c,0.),vec3(2.2));}
void main(){vec2 p=gl_FragCoord.xy;vec4 c=g(p);float b=0.,w=0.;
 for(int j=-4;j<=4;j++)for(int i=-4;i<=4;i++){vec2 o=vec2(float(i),float(j));float k=exp(-dot(o,o)/(2.*2.6*2.6));b+=g(p+o).a*k;w+=k;}
 float r=c.a-b/w;vec3 col=c.rgb+(r>0.?r*3.4*vec3(1.,1.05,.75):vec3(r*.3));
 vec3 gs=vec3(0);float gw=0.;
 for(int j=0;j<40;j++){float a=float(j)*2.39996,rad=2.+float(j)*1.2;float k=exp(-rad/14.);gs+=lin(g(p+vec2(cos(a),sin(a))*rad).rgb)*k;gw+=k;}
 col=pow(lin(col)+gs/gw*.16,vec3(1./2.2));
 float y=1.-p.y/P.y,ph=fract(y*.85-t*.055);col*=1.-.13*exp(-pow((ph-.5)/.16,2.));
 vec2 m=p/(5.*${D.toFixed(2)});float tt=t*.5,fi=floor(tt),fr=smoothstep(0.,1.,fract(tt));
 float nl=mix(vn(m+fi*17.3),vn(m+(fi+1.)*17.3),fr)+.5*mix(vn(m*2.1+fi*5.1),vn(m*2.1+(fi+1.)*5.1),fr)-.75;
 vec3 nc=vec3(mix(vn(m*.7+fi*3.3+11.),vn(m*.7+(fi+1.)*3.3+11.),fr),mix(vn(m*.7+fi*3.3+23.),vn(m*.7+(fi+1.)*3.3+23.),fr),mix(vn(m*.7+fi*3.3+37.),vn(m*.7+(fi+1.)*3.3+37.),fr))-.5;
 col+=nl*.03*(.4+.6*sqrt(c.a))+nc*.018;
 gl_FragColor=vec4(clamp(col,0.,1.),1.);}`;
 /* the film's average transmission, so a lit pixel is as bright as its picture */
 const ss=(a,b,v)=>{v=Math.min(1,Math.max(0,(v-a)/(b-a)));return v*v*(3-2*v)};
 let t0=0,n=0;for(let i=0;i<300;i++)for(let j=0;j<100;j++){const x=(i+.5)/300,y=(j+.5)/100,u=(x*3)%1;t0+=GAP+(1-GAP)*ss(.1,.16,u)*(1-ss(.84,.9,u))*ss(.02,.05,y)*(1-ss(.95,.98,y));n++}
 const NORM=3/(t0/n);
 const texP=t=>{gl.bindTexture(gl.TEXTURE_2D,t);for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.NEAREST],[gl.TEXTURE_MAG_FILTER,gl.NEAREST],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v)};
 /* everything the graphics card holds: made again if Android takes it away */
 let SHOT,SHOW,scr,photo,fb,PW=0,PH=0;
 const build=()=>{SHOT=prog(SHOT_FS);SHOW=prog(SHOW_FS);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
  scr=gl.createTexture();texP(scr);photo=gl.createTexture();fb=gl.createFramebuffer();PW=PH=0};
 build();
 const U=(p,n)=>gl.getUniformLocation(p,n);
 const randn=()=>{let u=0,v=0;while(!u)u=Math.random();while(!v)v=Math.random();return Math.sqrt(-2*Math.log(u))*Math.cos(6.2832*v)};
 const HS=[.0025,.0018,.35,.35],HT=[1.6,2.2,1.1,1.3];
 cv.addEventListener('webglcontextlost',e=>e.preventDefault());
 cv.addEventListener('webglcontextrestored',()=>{build();api.onrestore?.()});
 const api={K0,ok:!!gl,
  size:(W,H)=>[Math.ceil(W*K0*1.05)+4,Math.ceil(H*K0*1.05)+4],
  /* where a point of the photo (W x H) falls on the screen (SW x SH) */
  toScreen:(p,W,H,SW,SH,v)=>p&&[(p[0]-W/2)*K0/(v?v.Z:1)+SW/2+(v?v.V[0]:0),(p[1]-H/2)*K0/(v?v.Z:1)+SH/2+(v?v.V[1]:0)],
  shoot(src,dst,t,dt,hand,ptr,v){const Z=v?v.Z:1,V=v?v.V:[0,0];const W=dst.width,Hh=dst.height;if(!W||!Hh||gl.isContextLost())return;
   /* the hand: angle, distance and position sway on a damped spring pushed by random force; the finger aims it */
   if(!hand.x){hand.x=[0,0,0,0];hand.v=[0,0,0,0]}
   for(let i=0;i<4;i++){const T=HT[i];hand.v[i]+=(-hand.x[i]/(T*T)-2*hand.v[i]/T)*dt+HS[i]*2/Math.pow(T,1.5)*Math.sqrt(dt)*randn();hand.x[i]+=hand.v[i]*dt}
   const aim=ptr?[(ptr[0]/W-.5)*.02,(ptr[1]/Hh-.5)*.02]:[0,0];
   if(W>PW||Hh>PH){PW=Math.max(PW,W);PH=Math.max(PH,Hh);cv.width=PW;cv.height=PH;gl.bindTexture(gl.TEXTURE_2D,photo);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,PW,PH,0,gl.RGBA,gl.UNSIGNED_BYTE,null);texP(photo);
    gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,photo,0)}
   gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,scr);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src);
   gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.viewport(0,0,W,Hh);gl.useProgram(SHOT);gl.uniform1i(U(SHOT,'PIC'),0);
   gl.uniform2f(U(SHOT,'P'),W,Hh);gl.uniform2f(U(SHOT,'S'),src.width,src.height);gl.uniform2f(U(SHOT,'OF'),hand.x[2]+V[0],hand.x[3]-V[1]);gl.uniform1f(U(SHOT,'Z'),Z);
   const loose=1-(v&&v.flat||0);gl.uniform1f(U(SHOT,'LN'),.02*loose);gl.uniform1f(U(SHOT,'TH'),(.004+aim[0]+hand.x[0])*loose);gl.uniform1f(U(SHOT,'KS'),1+aim[1]+hand.x[1]);gl.uniform1f(U(SHOT,'NORM'),NORM);
   gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
   gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,W,Hh);gl.useProgram(SHOW);gl.bindTexture(gl.TEXTURE_2D,photo);gl.uniform1i(U(SHOW,'T'),0);
   gl.uniform2f(U(SHOW,'P'),W,Hh);gl.uniform2f(U(SHOW,'PT'),PW,PH);gl.uniform1f(U(SHOW,'t'),t);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
   dst.getContext('2d').drawImage(cv,0,PH-Hh,W,Hh,0,0,W,Hh)}};
 return api})();
