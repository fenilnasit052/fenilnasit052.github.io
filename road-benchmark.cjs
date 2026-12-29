/* Isolated software-ray-render benchmark. Canvas composition/network and GPU timings are excluded. */
const fs=require("fs"),vm=require("vm"),{performance}=require("perf_hooks"),assert=require("assert");
function environment(source){
 const waiting=[];
 class Pic{constructor(){this.complete=true;}set src(s){this.naturalWidth=s.includes("atlas")?672:512;this.naturalHeight=s.includes("atlas")?5376:512;waiting.push(this)}}
 class Canvas {
  constructor(){this.width=1;this.height=1;this.pixelBuffer=null}
  getContext(kind){if(kind!=="2d")return null;return {
   drawImage(){},getImageData:(x,y,w,h)=>{let data=new Uint8ClampedArray(w*h*4);for(let i=0;i<data.length;i+=4){data[i]=52+(i/4)%64;data[i+1]=68+(i/4)%64;data[i+2]=80;data[i+3]=255}return {data}},
   createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData:im=>this.pixelBuffer=im.data
  }}
 }
 const sandbox={window:{},document:{createElement:()=>new Canvas()},Image:Pic,console,Math};vm.createContext(sandbox);vm.runInContext(fs.readFileSync(source,"utf8"),sandbox);for(const image of waiting)image.onload?.();return sandbox.window.RoadSurface;
}
function measure(api){
 let m=[1.3,0,0,0,0,1.65,-.2,-.20,0,-.34,-.98,-.98,0,0,0,1];let out;
 for(let i=0;i<5;i++)out=api.render(m,1363,936,[i*.01,2.4,12-i*.15],true);
 assert(out&&out.pixelBuffer&&out.pixelBuffer.some((v,i)=>i%4===3&&v===255),"road raster produced no opaque pixels");
 let start=performance.now();for(let i=0;i<40;i++)api.render(m,1363,936,[i*.03,2.4,12-i*.15],true);return (performance.now()-start)/40
}
const optimized=environment("./road3d.js");assert(optimized.atlasReady,"road atlas not loaded");const t=measure(optimized);
console.log("PASS software road atlas, raster coverage and moving-camera test. Optimized CPU ms/frame:",t.toFixed(2));
if(process.argv[2]){let base=environment(process.argv[2]);let old=measure(base);console.log("Baseline CPU ms/frame:",old.toFixed(2),"speedup:",(old/t).toFixed(1)+"x")}
