/* GPU renderer for the original F-HELION model, with foot-contact locomotion.
   The game also has articulated, model-rendered animation sheets for clients
   without WebGL, so the same character and controls remain available. */
(()=>{"use strict";
const api={ready:false,render:null};window.SolarHero=api;
const canvas=document.createElement("canvas");let gl;
try{gl=canvas.getContext("webgl",{alpha:true,antialias:true,preserveDrawingBuffer:true})}catch(e){}
if(!gl)return;
const I=()=>[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
function multiply(a,b){let r=[];for(let c=0;c<4;c++)for(let row=0;row<4;row++)r[c*4+row]=a[row]*b[c*4]+a[4+row]*b[c*4+1]+a[8+row]*b[c*4+2]+a[12+row]*b[c*4+3];return r}
function translate(x,y,z){let m=I();m[12]=x;m[13]=y;m[14]=z;return m}
function rotateX(a){let c=Math.cos(a),s=Math.sin(a);return [1,0,0,0,0,c,s,0,0,-s,c,0,0,0,0,1]}
function rotateY(a){let c=Math.cos(a),s=Math.sin(a);return[c,0,-s,0,0,1,0,0,s,0,c,0,0,0,0,1]}
function rotateZ(a){let c=Math.cos(a),s=Math.sin(a);return[c,s,0,0,-s,c,0,0,0,0,1,0,0,0,0,1]}
function pivot(p,m){return multiply(multiply(translate(...p),m),translate(-p[0],-p[1],-p[2]))}
function quat(v,q){let [x,y,z,w]=q||[0,0,0,1],tx=2*(y*v[2]-z*v[1]),ty=2*(z*v[0]-x*v[2]),tz=2*(x*v[1]-y*v[0]);return[v[0]+w*tx+y*tz-z*ty,v[1]+w*ty+z*tx-x*tz,v[2]+w*tz+x*ty-y*tx]}
function transform(v,n,node){let scale=node.scale||[1,1,1],q=quat(v.map((x,i)=>x*(n?1/scale[i]:scale[i])),node.rotation);if(!n){let t=node.translation||[0,0,0];q=q.map((x,i)=>x+t[i])}else{let l=Math.hypot(...q)||1;q=q.map(x=>x/l)}return q}
const upLeg=/^(Sculpted thigh|Thigh)/,lowLeg=/^(Calf|Knee|Boot shaft|Shin)/,foot=/^(Boot foot|Boot sole|Boot toe)/,upArm=/^(Upper arm|Shoulder|Bicep armor)/,lowArm=/^(Forearm|Elbow|Arcane gauntlet|Gauntlet|Glove)/;
function group(n){let side=n.includes(" -1")?"L":"R";return upLeg.test(n)?"hip"+side:foot.test(n)?"ankle"+side:lowLeg.test(n)?"knee"+side:upArm.test(n)?"shoulder"+side:lowArm.test(n)?"elbow"+side:"body"}
let program,loc={},groups={};
function compile(type,text){let s=gl.createShader(type);gl.shaderSource(s,text);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
async function init(){
 const response=await fetch("hero-F_Helion.glb");if(!response.ok)throw Error("Model not found");
 const buffer=await response.arrayBuffer(),dv=new DataView(buffer),len=dv.getUint32(12,true),json=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,len))),binStart=20+len+8;
 const types={5126:[4,"getFloat32"],5125:[4,"getUint32"],5123:[2,"getUint16"],5121:[1,"getUint8"]};
 const dims={SCALAR:1,VEC2:2,VEC3:3,VEC4:4};
 function access(i){let a=json.accessors[i],b=json.bufferViews[a.bufferView],size=types[a.componentType][0],meth=types[a.componentType][1],nc=dims[a.type],offset=binStart+(b.byteOffset||0)+(a.byteOffset||0),stride=b.byteStride||size*nc;return{count:a.count,read:(j)=>{let r=[];for(let k=0;k<nc;k++)r.push(dv[meth](offset+j*stride+k*size,true));return nc===1?r[0]:r}}}
 let meshGroups={};
 for(const n of json.nodes){if(n.mesh===undefined||n.name.startsWith("FX"))continue;let g=group(n.name),arr=meshGroups[g]||(meshGroups[g]=[]);
  for(const p of json.meshes[n.mesh].primitives){let pos=access(p.attributes.POSITION),normal=access(p.attributes.NORMAL),ix=p.indices===undefined?null:access(p.indices),m=json.materials[p.material],c=m.pbrMetallicRoughness?.baseColorFactor||[.5,.5,.5,1],metal=m.pbrMetallicRoughness?.metallicFactor||0,rough=m.pbrMetallicRoughness?.roughnessFactor??.5,em=m.emissiveFactor||[0,0,0],count=ix?ix.count:pos.count;
   for(let j=0;j<count;j++){let k=ix?ix.read(j):j;arr.push(...transform(pos.read(k),false,n),...transform(normal.read(k),true,n),c[0],c[1],c[2],metal,...em,rough)}
  }
 }
 const vs=`
attribute vec3 aPos,aNormal,aColor,aEmission;
attribute float aMetal,aRough;
uniform mat4 uVP,uModel;
uniform float time,cloth,velocity;
varying vec3 vNormal,vColor,vEmission,vWorld;
varying float vMetal,vRough;
void main(){
 vec3 p=aPos;
 float free=clamp((1.52-p.y)*1.05,0.,1.)*cloth;
 p.z+=free*(.04*sin(time*4.6+p.y*7.)+.15*velocity+.07*velocity*sin(time*9.+p.y*9.));
 p.x+=free*.025*sin(time*5.+p.y*10.);
 vec4 wp=uModel*vec4(p,1.);
 vWorld=wp.xyz;vNormal=normalize(mat3(uModel)*aNormal);
 vColor=aColor;vEmission=aEmission;vMetal=aMetal;vRough=aRough;
 gl_Position=uVP*wp;
}`;
 const fs=`
precision highp float;
varying vec3 vNormal,vColor,vEmission,vWorld;
varying float vMetal,vRough;
uniform vec3 eye;
uniform float solar,charge,astral;
void main(){
 vec3 N=normalize(vNormal),V=normalize(eye-vWorld),L=normalize(vec3(-.055,.205,-1.)),H=normalize(V+L);
 float NoL=max(dot(N,L),0.),NoV=max(dot(N,V),.001),NoH=max(dot(N,H),0.),VoH=max(dot(V,H),0.);
 float alpha=max(.06,vRough*vRough),a2=alpha*alpha,den=NoH*NoH*(a2-1.)+1.;
 float D=a2/(3.14159*den*den);
 float k=(vRough+1.)*(vRough+1.)/8.,Gv=NoV/(NoV*(1.-k)+k),Gl=NoL/(NoL*(1.-k)+k);
 vec3 F0=mix(vec3(.04),vColor,vMetal),F=F0+(1.-F0)*pow(1.-VoH,5.);
 vec3 spec=D*Gv*Gl*F/max(.01,4.*NoV*NoL);
 vec3 R=reflect(-V,N);
 vec3 skyColor=mix(vec3(.22,.33,.47),vec3(.8,.44,.18),solar*.46);
 skyColor=mix(skyColor,vec3(.36,.17,.58),astral);
 float skyS=clamp(R.y*.5+.5,0.,1.);
 vec3 env=mix(vec3(.06,.075,.095),skyColor,skyS);
 float stripe=pow(max(dot(R,normalize(vec3(-.75,.55,.6))),0.),mix(34.,5.,vRough));
 env+=stripe*vec3(.44,.50,.57);
 vec3 sunlight=mix(vec3(.6,.7,1.),vec3(1.9,1.38,.86),solar);
 vec3 c=(vColor*(1.-vMetal)*(.42+skyS*.29)+env*mix(vec3(.028),F0+.16,vMetal))+
   ((1.-F)*(1.-vMetal)*vColor/3.14159+spec)*sunlight*NoL*2.4;
 float rim=pow(1.-NoV,2.5);
 c+=rim*mix(vec3(.12,.19,.30),vec3(.25,.18,.09),solar)*.30;
 c+=vEmission*(.96+charge*1.6);c+=vColor*.18*max(dot(N,normalize(vec3(.2,.7,.6))),0.);
 c+=charge*vec3(.12,.053,.012)*(rim+.3);
 c=c/(c+vec3(1.13));c=pow(max(c,0.),vec3(.4545));
 gl_FragColor=vec4(c,1.);
}`;
 program=gl.createProgram();gl.attachShader(program,compile(gl.VERTEX_SHADER,vs));gl.attachShader(program,compile(gl.FRAGMENT_SHADER,fs));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);
 for(let key of ["uVP","uModel","eye","solar","time","cloth","velocity","charge","astral"])loc[key]=gl.getUniformLocation(program,key);
 for(let key of ["aPos","aNormal","aColor","aMetal","aEmission","aRough"])loc[key]=gl.getAttribLocation(program,key);
 for(let [name,arr] of Object.entries(meshGroups)){let b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(arr),gl.STATIC_DRAW);groups[name]={buffer:b,count:arr.length/14}}
 gl.enable(gl.DEPTH_TEST);gl.clearColor(0,0,0,0);api.ready=true;
}
let failed=false;
let lastPoseTime=0,blendWalk=0,blendFlight=0,blendCast=0;
// Construct a rotation taking one bone direction onto another.
function boneRotation(a,b){
 let n=v=>{let l=Math.hypot(...v)||1;return v.map(x=>x/l)},u=n(a),v=n(b),c=u.reduce((s,x,i)=>s+x*v[i],0),q=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0],1+c];
 if(q[3]<1e-6){let axis=Math.abs(u[0])<.8?[1,0,0]:[0,1,0];q=[u[1]*axis[2]-u[2]*axis[1],u[2]*axis[0]-u[0]*axis[2],u[0]*axis[1]-u[1]*axis[0],0]}
 q=n(q);let [x,y,z,w]=q;return [1-2*y*y-2*z*z,2*x*y+2*w*z,2*x*z-2*w*y,0,2*x*y-2*w*z,1-2*x*x-2*z*z,2*y*z+2*w*x,0,2*x*z+2*w*y,2*y*z-2*w*x,1-2*x*x-2*y*y,0,0,0,0,1]
}
api.render=function(vp,player,pose,t,w,h,eye,solar,clock=0,sprint=0,charging=false,realm="city",powerProgress=0){
 if(!api.ready||failed)return null;
 try{
 let ww=Math.max(1,Math.round(w)),hh=Math.max(1,Math.round(h));if(canvas.width!==ww||canvas.height!==hh){canvas.width=ww;canvas.height=hh}
 gl.viewport(0,0,ww,hh);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(program);gl.uniformMatrix4fv(loc.uVP,false,new Float32Array(vp));gl.uniform3fv(loc.eye,new Float32Array(eye));gl.uniform1f(loc.solar,solar?1:0);gl.uniform1f(loc.time,clock);gl.uniform1f(loc.charge,charging?1:0);gl.uniform1f(loc.astral,realm==="astral"?1:0);
 let dt=Math.max(.012,Math.min(.10,clock-lastPoseTime||.016));lastPoseTime=clock;
 let interp=1-Math.exp(-dt*13);
 blendWalk+=((pose==="walk"?1:0)-blendWalk)*interp;blendFlight+=((pose==="flight"?1:0)-blendFlight)*interp;blendCast+=((pose==="cast"?1:0)-blendCast)*interp;
 gl.uniform1f(loc.velocity,Math.min(1,blendWalk*(.3+sprint*.7)+blendFlight));
 // Foot-contact gait. The stance foot travels backwards at ground speed; the
 // swing foot arcs forward. Analytic two-joint IK bends the actual knee and
 // compensates ankle rotation so the sole stays horizontal during stance.
 let phaseT=t%1,amp=.35+.15*sprint,rootOffset=blendWalk*(-.061-.025*sprint+.014*Math.abs(Math.sin(phaseT*2*Math.PI)));
 let root=multiply(translate(player.x,player.y+rootOffset+Math.sin(clock*2.2)*.004*(1-blendWalk)+blendFlight*Math.sin(clock*2.8)*.038,player.z),rotateY(player.heading??Math.PI));
 let upper=multiply(root,pivot([0,.97,0],multiply(rotateX(.10*blendWalk+.11*sprint*blendWalk-.18*blendFlight),rotateZ(.025*blendWalk*Math.sin(phaseT*2*Math.PI)))));
 const matrices={body:upper};const power=(pose==="magic"||pose==="solar")?window.HelionPowerPose?.sample(pose,powerProgress):null,minus=(a,b)=>a.map((x,i)=>x-b[i]);
 const sat=x=>Math.max(-1,Math.min(1,x));
 for(let [side,s] of [["L",-1],["R",1]]){
  let phase=(phaseT+(s>0?.5:0))%1,swing=phase>=.5,q=swing?(phase-.5)*2:phase*2;
  let targetZ=swing?-amp+2*amp*q*q*(3-2*q):amp-2*amp*q;
  let lift=swing?(.14+.10*sprint)*Math.sin(Math.PI*q):0;
  const L1=.45,L2=.40,D=.85+rootOffset-lift,d=Math.min(.849,Math.hypot(D,targetZ));
  const bend=Math.PI-Math.acos(sat((L1*L1+L2*L2-d*d)/(2*L1*L2)));
  const theta=Math.atan2(targetZ,D)+Math.atan2(L2*Math.sin(bend),L1+L2*Math.cos(bend));
  let hip=-theta*blendWalk+blendFlight*(.15+s*.05)+blendCast*s*.08;
  let knee=bend*blendWalk+blendFlight*.31+blendCast*.07,ankle=(-hip-knee)*.96;
  // Counter-swing with deliberate elbow follow-through.
  let arm=(.39+.18*sprint)*Math.cos(phase*2*Math.PI)*blendWalk-.30*blendFlight+blendCast*(s===1?-1.06:-.62);
  let elbow=(-.32-.17*Math.max(0,Math.sin(phase*2*Math.PI)))*blendWalk+.17*blendFlight-.33*blendCast;
  let spread=-s*(.015+.11*blendFlight+.12*blendCast);
  let u=multiply(root,pivot([s*.145,.97,0],rotateX(hip))),l=multiply(u,pivot([s*.145,.52,.008],rotateX(knee))),f=multiply(l,pivot([s*.145,.12,.018],rotateX(ankle)));
  let sh=multiply(upper,pivot([s*.25,1.49,-.013],multiply(rotateX(arm),rotateZ(spread)))),el=multiply(sh,pivot([s*.317,1.20,-.006],rotateX(elbow)));
  if(power){let P=power.arms.find(a=>a.s===s),rs=boneRotation(minus(P.E,P.S),minus(P.elbow,P.S)),rl=boneRotation(minus(P.H,P.E),minus(P.hand,P.elbow));sh=multiply(upper,pivot(P.S,rs));el=multiply(upper,multiply(translate(...P.elbow),multiply(rl,translate(...P.E.map(x=>-x)))))}
  matrices["hip"+side]=u;matrices["knee"+side]=l;matrices["ankle"+side]=f;matrices["shoulder"+side]=sh;matrices["elbow"+side]=el;
 }
 for(let [name,g] of Object.entries(groups)){gl.bindBuffer(gl.ARRAY_BUFFER,g.buffer);for(const [key,size,offset] of [["aPos",3,0],["aNormal",3,12],["aColor",3,24],["aMetal",1,36],["aEmission",3,40],["aRough",1,52]]){gl.enableVertexAttribArray(loc[key]);gl.vertexAttribPointer(loc[key],size,gl.FLOAT,false,56,offset)}gl.uniform1f(loc.cloth,name==="mantle"?1:0);gl.uniformMatrix4fv(loc.uModel,false,new Float32Array(matrices[name]||root));gl.drawArrays(gl.TRIANGLES,0,g.count)}
 return canvas
 }catch(e){failed=true;api.ready=false;console.warn("Using animated model sheets",e);return null}
}
canvas.addEventListener("webglcontextlost",e=>{e.preventDefault();api.ready=false;failed=true});
init().catch(e=>{console.warn("Using animated model sheets:",e.message);api.ready=false});
})();
