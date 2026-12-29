/* Perspective-correct asphalt renderer: real world UVs, mipmaps, subtle surface
   variations, tire wear, lane paint, cracks, drain covers and sunlight sheen. */
(()=>{
"use strict";
const api={ready:false,render:null};window.RoadSurface=api;
// Browser-safe perspective raster fallback: inverse camera rays intersect the
// road plane, so even clients without WebGL have correct world-space texture.
const softCanvas=document.createElement("canvas"),soft=softCanvas.getContext("2d");
let mips=[],atlasMips=[],pixels=null,sw=0,sh=0,lastSoftView="",atlasStarted=false;
function loadAtlas(){
 if(atlasStarted)return;atlasStarted=true;
 const image=new Image();image.onload=()=>{
  try{
   const levels=[];
   for(let i=0;i<6;i++){const w=Math.max(1,Math.floor(image.naturalWidth/(1<<i))),h=Math.max(1,Math.floor(image.naturalHeight/(1<<i))),layer=document.createElement("canvas");layer.width=w;layer.height=h;let c=layer.getContext("2d",{willReadFrequently:true});c.drawImage(image,0,0,w,h);levels.push({w,h,data:c.getImageData(0,0,w,h).data})}
   atlasMips=levels;lastSoftView="";api.ready=true;api.mode="software";api.atlasReady=true;
  }catch(e){console.warn("Baked road texture unavailable; using original renderer",e)}
 };image.src="asset-road-atlas.webp";
}
const source=new Image();
source.onload=()=>{
 try{
  for(let size of [512,256,128,64,32,16,8]){
   const c=document.createElement("canvas");c.width=c.height=size;let q=c.getContext("2d",{willReadFrequently:true});q.drawImage(source,0,0,size,size);mips.push({size,data:q.getImageData(0,0,size,size).data});
  }
  if(!api.ready){api.ready=true;api.mode="software"}
 }catch(e){console.warn("Software road texture unavailable",e)}
};
source.src="asset-asphalt.webp";
const mod=(x,n)=>((x%n)+n)%n;
function cpuRoad(m,w,h,eye,sunlight,maxWidth=760){
 if((!mips.length&&!atlasMips.length)||!soft)return null;
 const width=Math.max(160,Math.min(maxWidth,Math.round(w*.57))),height=Math.max(1,Math.round(h*width/w));
 if(sw!==width||sh!==height){sw=softCanvas.width=width;sh=softCanvas.height=height;pixels=soft.createImageData(sw,sh);lastSoftView=""}
 const viewKey=[...m,...eye].map(v=>Math.round(v*1250)).join(",");if(viewKey===lastSoftView)return softCanvas;lastSoftView=viewKey;
 const data=pixels.data;data.fill(0);
 const fx=Math.hypot(m[0],m[4],m[8]),fy=Math.hypot(m[1],m[5],m[9]),rx=m[0]/fx,rz=m[8]/fx,ux=m[1]/fy,uy=m[5]/fy,uz=m[9]/fy,Fx=m[3],Fy=m[7],Fz=m[11];
 const oY=.006-eye[1],sx=2/(sw*fx);
 for(let y=0;y<sh;y++){
  let v=(1-2*(y+.5)/sh)/fy,dy=Fy+uy*v;if(dy>=-.00001)continue;let t=oY/dy;if(t<=0||t>145)continue;
  const baseX=eye[0]+(Fx+ux*v-rx/fx)*t,baseZ=eye[2]+(Fz+uz*v-rz/fx)*t,dx=rx*sx*t,dz=rz*sx*t;
  const step=Math.max(.0001,Math.hypot(dx,dz)),level=Math.max(0,Math.min(6,Math.floor(Math.log2(step*256)))),tex=mips[level],size=tex?.size||1,mask=size-1,src=tex?.data,scale=size*.5;
  const fog=Math.max(0,Math.min(.58,(t-22)/108)),blend=1-fog;
  let px=baseX+dx*.5,pz=baseZ+dz*.5;
  if(atlasMips.length){
   const mip=atlasMips[Math.max(0,Math.min(atlasMips.length-1,Math.floor(Math.log2(step*48))))],tw=mip.w,th=mip.h,texels=mip.data,sx=tw/14,sz=th/112;
   const rFog=122*fog,gFog=117*fog,bFog=110*fog;
   for(let x=0;x<sw;x++,px+=dx,pz+=dz){
    if(px< -7||px>=7||pz< -70||pz>=42)continue;
    const u=Math.min(tw-1,((px+7)*sx)|0),v=Math.min(th-1,((pz+70)*sz)|0),k=(v*tw+u)*4,i=(y*sw+x)*4;
    data[i]=texels[k]*blend+rFog;data[i+1]=texels[k+1]*blend+gFog;data[i+2]=texels[k+2]*blend+bFog;data[i+3]=255;
   }
   continue;
  }

  for(let x=0;x<sw;x++,px+=dx,pz+=dz){
   if(px< -7||px>7||pz< -70||pz>42)continue;
   let u=Math.floor(px*scale)&mask,vv=Math.floor(pz*scale)&mask,k=(vv*size+u)*4,g=src[k]*.30+src[k+1]*.58+src[k+2]*.12;
   let track=Math.abs(mod(px+6,3)-1.5),dark=track<.25?6*(1-track/.25):0;
   let shade=32+g*.47+6*(src[((u*7+vv*3)&mask)*4]/255)-dark+(sunlight?5:0);
   let r=shade+.5,gc=shade+2,b=shade+3;
   // subtle worn tar seam and manhole cover.
   if(Math.abs(mod(pz+.12*Math.sin(px*2),13)-6.5)<.016){r*=.68;gc*=.68;b*=.68}
   let mx=px-2.45,mz=mod(pz+9,22)-11,rr=mx*mx+mz*mz;
   if(rr<.10){let rim=rr>.07?23:0,grid=(mod(mx*25,1)>.77||mod(mz*25,1)>.77)?9:0;r=31+rim+grid;gc=r+2;b=r+3}
   let dash=mod(pz+68,5)<2.4,aa=Math.max(.008,step*.68);
   let center=dash?Math.max(0,Math.min(1,(.078+aa-Math.abs(px))/(2*aa))):0;
   let white=dash?Math.max(0,Math.min(1,(.057+aa-Math.abs(Math.abs(px)-4.34))/(2*aa))):0;
   let zebra=px>-4.5&&px<5.1&&pz>=-44&&pz<=.1&&mod(pz+44,21)<2.1?Math.max(0,Math.min(1,(.65+aa-mod(px+4.5,1.28))/(2*aa))):0;
   let paint=Math.max(center,white,zebra);if(paint>0){let w=(.68+.25*g/255)*paint,pr=center?204:209,pg=center?181:213,pb=center?93:202;r=r*(1-w)+pr*w;gc=gc*(1-w)+pg*w;b=b*(1-w)+pb*w}
   let i=(y*sw+x)*4;data[i]=r*blend+122*fog;data[i+1]=gc*blend+117*fog;data[i+2]=b*blend+110*fog;data[i+3]=255;
  }
 }
 soft.putImageData(pixels,0,0);return softCanvas;
}
api.render=cpuRoad;api.mode="software";
const canvas=document.createElement("canvas");let gl;
try{gl=canvas.getContext("webgl",{alpha:true,antialias:true,preserveDrawingBuffer:true})}catch{}
if(!gl){loadAtlas();return;}
const vs=`
attribute vec3 aPosition;
uniform mat4 uVP;
varying vec3 vWorld;
void main(){vWorld=aPosition;gl_Position=uVP*vec4(aPosition,1.);}
`;
const fs=`
precision highp float;
varying vec3 vWorld;
uniform sampler2D uAsphalt;
uniform vec3 uEye;
uniform float uSun;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 f=fract(p),i=floor(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float lineMark(float x,float h){return 1.-smoothstep(h-.008,h+.009,abs(x));}
void main(){
 vec2 p=vWorld.xz;vec3 tex=texture2D(uAsphalt,p/2.0).rgb;
 float grain=dot(tex,vec3(.299,.587,.114));
 float cloud=noise(p*.23)*.14+noise(p*.9)*.045;
 vec3 base=mix(vec3(.135,.145,.157),vec3(.39,.405,.415),grain*.95)+cloud;
 float track=0.;
 for(int j=0;j<4;j++){float x=float(j)*3.-4.5;track+=exp(-pow((p.x-x)/.26,2.))*.10;}
 base*=1.-track;
 float seam=abs(fract((p.y+.15*sin(p.x*3.1))/13.)-.5);
 float crack=1.-smoothstep(.001,.006,seam);base*=1.-crack*.24*(.4+.6*noise(p*1.3));
 float edgeWear=smoothstep(5.8,6.95,abs(p.x));base*=1.-edgeWear*.14;
 float d=length(uEye-vWorld),fog=clamp((d-25.)/110.,0.,.59);
 vec3 sunDir=normalize(vec3(-.055,.205,-1.)),viewDir=normalize(uEye-vWorld);
 vec3 halfDir=normalize(sunDir+viewDir);
 float sheen=pow(max(halfDir.y,0.),16.)*(.04+.07*noise(p*.25));
 base+=uSun*sheen*vec3(1.,.79,.48);
 // worn raised manhole disks at repeated, plausible intervals, with ring and grid.
 vec2 q=vec2(p.x-2.45,mod(p.y+9.,22.)-11.);
 float rr=length(q),hole=1.-smoothstep(.30,.32,rr);
 float grid=(step(.72,fract(q.x*27.))+step(.72,fract(q.y*27.)))*.08;
 vec3 iron=vec3(.11,.12,.13)+grid+lineMark(rr-.275,.013)*.12;
 base=mix(base,iron,hole);
 // Road lane marking wear, rendered in perspective on the actual road surface.
 float wear=.67+.33*smoothstep(.15,.8,noise(p*11.));
 float dash=step(mod(p.y+68.,5.),2.4);
 float center=lineMark(p.x,.075)*dash;
 float white=(lineMark(abs(p.x)-4.34,.052)*dash);
 float zebra=0.;
 for(int k=0;k<3;k++){float zz=float(k)*-21.-2.;if(p.y>zz&&p.y<zz+2.1&&p.x>-4.5&&p.x<5.1)zebra=max(zebra,step(mod(p.x+4.5,1.28),.65));}
 base=mix(base,vec3(.78,.67,.33),center*wear*.88);
 base=mix(base,vec3(.83,.85,.80),(max(white,zebra))*wear*.88);
 base=mix(base,vec3(.48,.46,.43),fog);
 gl_FragColor=vec4(base,1.);
}`;
function shader(type,source){const sh=gl.createShader(type);gl.shaderSource(sh,source);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));return sh}
try{
 const program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,vs));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fs));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);
 const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-7,.006,-70,7,.006,-70,7,.006,42,-7,.006,-70,7,.006,42,-7,.006,42]),gl.STATIC_DRAW);
 const a=gl.getAttribLocation(program,"aPosition"),vp=gl.getUniformLocation(program,"uVP"),eye=gl.getUniformLocation(program,"uEye"),sun=gl.getUniformLocation(program,"uSun"),sampler=gl.getUniformLocation(program,"uAsphalt");
 const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
 let image=new Image();image.onload=()=>{try{gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.REPEAT);gl.generateMipmap(gl.TEXTURE_2D);let ext=gl.getExtension("EXT_texture_filter_anisotropic")||gl.getExtension("WEBKIT_EXT_texture_filter_anisotropic");if(ext)gl.texParameterf(gl.TEXTURE_2D,ext.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(8,gl.getParameter(ext.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));api.ready=true;api.mode="webgl"}catch(e){console.warn("Road texture unavailable",e);loadAtlas()}};image.src="asset-asphalt.webp";
 api.render=(m,w,h,cam,sunlight,maxWidth)=>{if(api.mode!=="webgl")return cpuRoad(m,w,h,cam,sunlight,maxWidth);try{
  w=Math.max(1,Math.round(w));h=Math.max(1,Math.round(h));if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.useProgram(program);gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,3,gl.FLOAT,false,12,0);gl.uniformMatrix4fv(vp,false,new Float32Array(m));gl.uniform3fv(eye,new Float32Array(cam));gl.uniform1f(sun,sunlight?1:0);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex);gl.uniform1i(sampler,0);gl.drawArrays(gl.TRIANGLES,0,6);return canvas
 }catch(e){api.mode="software";api.ready=!!mips.length;loadAtlas();return cpuRoad(m,w,h,cam,sunlight,maxWidth)}};
 canvas.addEventListener("webglcontextlost",e=>{e.preventDefault();api.mode="software";api.ready=!!mips.length;loadAtlas()})
}catch(e){console.warn("Using canvas road fallback",e);loadAtlas()}
})();
