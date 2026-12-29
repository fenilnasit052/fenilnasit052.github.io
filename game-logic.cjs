const fs=require('fs'),vm=require('vm'),assert=require('assert');
const ctx2d=new Proxy({}, {get:(o,k)=> o[k]|| (k==='createLinearGradient'||k==='createRadialGradient'?()=>({addColorStop(){}}):k==='measureText'?s=>({width:String(s).length*7}):()=>{}),set:(o,k,v)=>(o[k]=v,true)});
class Element{
 constructor(id=''){this.id=id;this.hidden=false;this.open=false;this.children=[];this.parts={};this.style={setProperty(){}};this.classList={toggle(){},add(){},remove(){}};this.events={};this.clientWidth=1200;this.clientHeight=800;this.width=280;this.height=150;this.textContent='';}
 getContext(){return ctx2d}
 addEventListener(n,f){(this.events[n]??=[]).push(f)}
 setAttribute(){}
 append(c){this.children.push(c)}
 appendChild(c){this.children.push(c);return c}
 replaceChildren(){this.children=[];this.parts={}}
 querySelector(k){return this.parts[k]??=new Element(k)}
 remove(){}
 getBoundingClientRect(){return{left:0,right:200,top:0,bottom:180,width:100,height:100}}
 setPointerCapture(){}
 scrollIntoView(){}
 showModal(){this.open=true}
 close(){let old=this.open;this.open=false;if(old)for(let f of this.events.close||[])f()}
}
const dom={};const document={getElementById:k=>dom[k]??=new Element(k),createElement:k=>new Element(k),querySelector:k=>new Element(k)};
class Image{constructor(){this.complete=true;this.naturalWidth=1280;this.naturalHeight=1600;this.src=''}}
const sandbox={console,document,window:{addEventListener(){},SolarHero:{ready:false}},Image,matchMedia:()=>({matches:false}),devicePixelRatio:1,requestAnimationFrame(){},setTimeout(){},performance:{now:()=>0},Math};
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync("./powerpose.js","utf8"),sandbox);
const source=fs.readFileSync('./world.js','utf8');
const checks=`
function testAssert(cond,msg){if(!cond)throw Error(msg)}
function tick(n){for(let i=0;i<n;i++){if(!paused)simulate(.05)}}
function fightAndEnter(d){
 select(d);let tries=0;
 for(let attempt=0;attempt<9 && !canEnter(d);attempt++){
  tick(140);
  castMagic();
  attackHold=true;tick(105);attackHold=false;
  if(!canEnter(d))select(d);
 }
 testAssert(canEnter(d),d.name+" guards not cleared");
 select(d);for(let i=0;i<600&&!detail.open;i++)tick(1);
 testAssert(detail.open&&seen.has(d.id),d.name+" gate failed: hero at "+player.x.toFixed(2)+","+player.z.toFixed(2));
 detail.close();tick(2);console.log("PASS gate",d.name,seen.size);
}
function portalTo(id){
 let p=portals.find(p=>p.destination===id);testAssert(p,"missing portal");
 navigatePortal(p);for(let i=0;i<1000&&realm!==id;i++)tick(1);
 testAssert(realm===id,"portal failed "+id+" player "+player.x+","+player.z);
 tick(55);render();console.log("PASS portal",realm);
}
render();console.log("PASS city initial render");
cycleQuality();testAssert(graphicsMode==="high"&&qualityLevel===2,"high switch");cycleQuality();testAssert(graphicsMode==="smooth"&&qualityLevel===0,"smooth switch");
let y0=player.z;keys.add("w");tick(10);keys.clear();let lowDistance=y0-player.z;reset();cycleQuality();testAssert(graphicsMode==="auto","auto switch");y0=player.z;keys.add("w");tick(10);keys.clear();testAssert(Math.abs(y0-player.z-lowDistance)<.001,"quality changed movement speed");reset();
perfStart=0;perfFrames=perfCost=slowWindows=fastWindows=0;qualityLevel=2;for(let t=100;t<6000;t+=40)samplePerformance(t,28);testAssert(qualityLevel<2,"auto did not reduce render load");reset();console.log("PASS manual/adaptive graphics and quality-independent movement");
testAssert(allDistricts[0].items.some(p=>p[0]==="CGPA"&&p[1]==="7.5"),"CGPA mismatch");
testAssert(allDistricts[1].items.some(p=>p[1]==="Senior Academic Counselor"),"title mismatch");
testAssert(allDistricts[3].items.map(p=>p[0]).join("|")==="Beyond Limits — Game Portfolio|SQL Database Project|QA Testing Project|Android Action Game","projects differ");
castMagic();testAssert(magicCast&&!magicOrb&&player.energy===76,"conjure must spend energy and start formation");tick(15);render();testAssert(magicCast&&!magicOrb,"orb launched too early");tick(18);render();testAssert(magicOrb,"orb not released");tick(20);testAssert(!magicOrb&&!magicCast,"cast failed to finish");reset();console.log("PASS magic conjure, projectile and recovery");
startCharge();chargeHold=false;render();testAssert(solarActive(),"tap beam missing");tick(32);testAssert(!solarActive(),"solar beam persists");reset();console.log("PASS solar tap beam duration");
let startHeading=player.heading;keys.add("w");tick(25);keys.clear();testAssert(walkPhase>0,"walk phase did not advance");console.log("PASS articulated walk frame phase",walkPhase.toFixed(2));
for(const d of [...districts])fightAndEnter(d);
portalTo("solar");player.energy=10;startCharge();tick(40);chargeHold=false;testAssert(player.energy>65,"solar charging ineffective");console.log("PASS solar charge",player.energy);
for(const d of [...districts])fightAndEnter(d);
portalTo("astral");for(const d of [...districts])fightAndEnter(d);
testAssert(seen.size===8,"expected 8/8");console.log("PASS all 8 gates",seen.size);
portalTo("city");testAssert(seen.size===8,"progress lost across worlds");
console.log("PASS persistent mission progress");
reset();testAssert(seen.size===0&&realm==="city","reset failed");render();console.log("PASS reset");
`;
vm.runInContext(source+"\n"+checks,sandbox,{timeout:30000});
