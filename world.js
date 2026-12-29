"use strict";
const $=id=>document.getElementById(id);
const canvas=$("scene"),ctx=canvas.getContext("2d",{alpha:false}),mapCtx=$("minimap").getContext("2d"),detail=$("detail");
const allDistricts=[
 {id:"profile",name:"Origin Tower",sub:"About & Education",icon:"◇",tone:"#8be7f1",x:-9.6,z:-13,desc:"Fenil Nasit — a technology-focused BCA (IoT) profile based in Bengaluru, India.",items:[["Name","Fenil Nasit"],["Location","Bengaluru, India"],["Education","Bachelor of Computer Applications (Internet of Things) — Jain (Deemed-to-be University)"],["CGPA","7.5"],["Languages","Gujarati, Hindi and English"],["Career Focus","Software Testing, Technical Support & Database Management"]]},
 {id:"experience",name:"Experience District",sub:"Work Experience",icon:"▤",tone:"#f2c980",x:9.6,z:-13,desc:"Professional experience in customer-facing educational services, with a focus on moving into technology.",items:[["Company","Infinity Learn by Sri Chaitanya"],["Joined","December 2026"],["Location","Bengaluru, India"],["Designation","Senior Academic Counselor"]]},
 {id:"skills",name:"Skills Lab",sub:"Technical Skills",icon:"⌘",tone:"#bdb1ff",x:-9.6,z:-34,desc:"My technical skills in databases, software quality, technical support and developer tools.",items:[["SQL","Relational databases, queries, joins and data validation."],["Manual QA Testing","Test cases, defect reporting, exploratory and regression testing."],["Technical Support","Issue diagnosis, troubleshooting and technical documentation."],["GitHub, API Testing and Development Tools","Version control, API validation and development workflows."]]},
 {id:"projects",name:"Project Nexus",sub:"Projects & Portfolio",icon:"✧",tone:"#8df8d4",x:9.6,z:-34,desc:"Explore my portfolio, database project, QA project and mobile game design.",items:[["Beyond Limits — Game Portfolio","Playable browser portfolio — Helion Protocol, original character, combat, three dimensions and interactive information gates."],["SQL Database Project","Support desk analytics: relational schema, SQL joins, aggregation and data validation."],["QA Testing Project","Beyond Limits QA report with functional test cases, regression results and defect reporting."],["Android Action Game","Mobile action game design, touch controls and gameplay prototyping in the browser."]]},
 {world:"solar",id:"mission",name:"Sunforge Hall",sub:"Technology Expertise",icon:"☀",tone:"#ffe29c",x:-9.6,z:-13,desc:"Technology disciplines shaping my practical development and career focus.",items:[["Software Quality Assurance & Testing","Software behavior, test coverage, defect analysis and quality workflows."],["Database Management & SQL Analysis","Database structures, queries and data validation."],["Technical Troubleshooting & IT Support","Systematic issue investigation, resolution and support documentation."],["API Testing, GitHub & Software Development Workflows","Request validation, source control and development practices."]]},
 {world:"solar",id:"horizon",name:"Horizon Observatory",sub:"Career Opportunities",icon:"☼",tone:"#f3bd79",x:9.6,z:-34,desc:"Seeking opportunities to contribute to technology teams and expand my practical expertise.",items:[["Actively Seeking QA Tester & Technical Support Opportunities","Open to technology roles in quality assurance and technical support."],["Career Focus: Information Technology and Software Quality","Building a career around reliable applications and effective technical solutions."],["Data Analytics & Business Analytics","Areas of interest for professional growth and postgraduate study."],["Future Goals: International Technology Career & Higher Education","International technology opportunities and future higher education."]]},
 {world:"astral",id:"enterprise",name:"Enterprise Archive",sub:"Digital Business & Technology",icon:"✦",tone:"#c9a2ff",x:-9.6,z:-13,desc:"Connecting entrepreneurial experience with digital tools, data and technology.",items:[["Fenushi — E-commerce & Digital Business","Online marketplace listings and digital business operations."],["Marketplace Data Analysis & Digital Seller Operations","Marketplace research, seller workflows and data-informed decisions."],["Seller Growth Academy — Digital Education","E-commerce education concept, digital learning workflows and seller operations."],["Business Analytics, Digital Workflows & Technology-Driven Operations","Exploring structured digital processes, reporting and operational efficiency."]]},
 {world:"astral",id:"future",name:"Infinity Codex",sub:"Technical Portfolio",icon:"✧",tone:"#85dfff",x:9.6,z:-34,desc:"Technical skills and practical software project work.",items:[["Game Development & Mobile Applications","Interactive game design, browser game development and mobile user interfaces."],["GitHub, Version Control & Technical Documentation","Source repositories, version history and project documentation."],["Software Testing, Bug Reporting & Debugging","Test scenarios, issue reproduction, defect reports and debugging workflows."],["Database Queries, API Testing & System Troubleshooting","SQL queries, API validation and technical problem-solving."]]}
];
allDistricts.forEach(d=>{d.world=d.world||"city"});
const realms={
 city:{name:"Neo City",tag:"EARTH · GOLDEN HOUR",tone:"#8be7f1",sky:"sky",ground:"#46505c",theme:"city"},
 solar:{name:"Solar Sanctum",tag:"SOLAR DIMENSION · SUNLIGHT",tone:"#ffc865",sky:"solar",ground:"#be9164",theme:"solar"},
 astral:{name:"Astral Expanse",tag:"ARCANE DIMENSION · STARDUST",tone:"#c6a4ff",sky:"astral",ground:"#31304e",theme:"astral"}
};
let realm="city",districts=allDistricts.filter(d=>d.world===realm),allEnemies=[],portals=[],portalCooldown=0,transitionUntil=0,chargeHold=false,magicCooldown=0,castTimer=0,walkPhase=0,portalPulse=0,zoom=5.8,renderDt=.016,stepClock=0,footPulse=0,sunScreen=null,runStrength=0,magicCast=null,magicOrb=null,solarUntil=0,magicCamera=0,solarCamera=0,respawnRoute=null;
const activeDistricts=()=>allDistricts.filter(d=>d.world===realm);
let enemies=[],player={x:0,z:7,y:0,hp:100,energy:100,vx:0,vz:0,heading:Math.PI},yaw=0,pitch=.0,cam=[0,4.7,15],look=[0,1.2,0],selected=districts[0],travel=null,flying=false,boost=false,attackHold=false,attackCooldown=0,lastDamage=0,worldTime=0,last=0,frameIndex=0,toastUntil=0,paused=false,fx=[],seen=new Set(),respawnWait=0,drag=null,joy={x:0,y:0,pointer:null},audio=null,muted=false;
const keys=new Set(),clamp=(v,l,h)=>Math.max(l,Math.min(h,v)),dist=(x,z,a,b)=>Math.hypot(x-a,z-b);
// Adaptive render quality: physics and movement remain independent of resolution.
const qualityPresets=[{name:"Smooth",pixelCap:520000,dpr:.90,road:430},{name:"Balanced",pixelCap:900000,dpr:1.15,road:580},{name:"High",pixelCap:1650000,dpr:1.5,road:760}];
let graphicsMode="auto",qualityLevel=matchMedia("(pointer:coarse)").matches||matchMedia("(max-width:700px)").matches?1:2,renderScale=1,perfStart=0,perfFrames=0,perfCost=0,perfFPS=0,perfFrameMs=0,fastWindows=0,slowWindows=0,lastHud=-1,lastLabels=-1;
function refreshQuality(){
 const q=qualityPresets[qualityLevel],button=$("quality");button.textContent=graphicsMode==="auto"?"AUTO":graphicsMode.toUpperCase();button.title=graphicsMode==="auto"?"Auto graphics · "+q.name+" quality":"Graphics · "+q.name+" (click to change)";button.setAttribute("aria-label",button.title);if(canvas.dataset){canvas.dataset.quality=q.name.toLowerCase();canvas.dataset.graphicsMode=graphicsMode;}
 if(document.body?.dataset)document.body.dataset.quality=q.name.toLowerCase();
}
function cycleQuality(){
 graphicsMode=graphicsMode==="auto"?"high":graphicsMode==="high"?"smooth":"auto";qualityLevel=graphicsMode==="high"?2:graphicsMode==="smooth"?0:1;slowWindows=fastWindows=0;refreshQuality();notify("Graphics: "+(graphicsMode==="auto"?"Auto adaptive":qualityPresets[qualityLevel].name),2);
}
$("quality").onclick=cycleQuality;refreshQuality();
function samplePerformance(ms,cost){
 if(!perfStart)perfStart=ms;perfFrames++;perfCost+=cost;let elapsed=ms-perfStart;if(elapsed<1600)return;
 perfFPS=Math.round((perfFrames-1)*1000/elapsed);perfFrameMs=Math.round(perfCost/perfFrames*10)/10;
 if(canvas.dataset){canvas.dataset.fps=String(perfFPS);canvas.dataset.renderMs=String(perfFrameMs);canvas.dataset.roadAtlas=String(!!window.RoadSurface?.atlasReady)}
 if(graphicsMode==="auto"&&!paused){
  // Ignore heavily throttled background/remote-browser RAF timings; draw cost still counts.
  slowWindows=perfFrameMs>24||(perfFPS>=10&&perfFPS<38&&perfFrameMs>12)?slowWindows+1:0;fastWindows=perfFPS>54&&perfFrameMs<13?fastWindows+1:0;
  if(slowWindows>=2&&qualityLevel>0){qualityLevel--;slowWindows=fastWindows=0;refreshQuality()}
  else if(fastWindows>=5&&qualityLevel<2){qualityLevel++;fastWindows=slowWindows=0;refreshQuality()}
 }
 perfStart=ms;perfFrames=perfCost=0;
}
const ui={mode:$("state"),health:$("healthVal"),energy:$("energyVal"),hp:$("healthBar"),ep:$("energyBar"),mission:$("missionTitle"),missionText:$("missionText"),remaining:$("objectiveCount"),navigate:$("navigate"),toast:$("toast"),progress:$("progress"),map:$("mapPanel"),mapToggle:$("mapToggle"),flight:$("flight"),boost:$("boost"),attack:$("attack"),gate:$("gatePrompt")};
const sprites={hero:new Image(),enemy:new Image(),sky:new Image(),facade:new Image(),asphalt:new Image(),solar:new Image(),astral:new Image()};sprites.hero.src="hero-avatar.webp";sprites.enemy.src="asset-sentinel.webp";sprites.sky.src="asset-skyline.webp";sprites.facade.src="asset-facade.webp";sprites.asphalt.src="asset-asphalt.webp";function loadRealmImages(){if(!sprites.solar.src)sprites.solar.src="asset-solar-sky.webp";if(!sprites.astral.src)sprites.astral.src="asset-astral-sky.webp"}
setTimeout(loadRealmImages,900);
const heroSheets={};for(const direction of ["back","front","right","left"]){let img=new Image();img.src="hero-"+direction+".webp";heroSheets[direction]=img}
const powerSheets={};for(const direction of ["front","right","back","left"]){let img=new Image();img.src="hero-powers-"+direction+".webp";powerSheets[direction]=img}
// Start audio on the first user gesture to respect browser autoplay rules.
const score=$("score");let scoreWanted=true,scoreStarted=false;
function startScore(){if(!scoreWanted||!score)return;score.volume=.43;let promise=score.play();if(promise&&promise.then)promise.then(()=>{scoreStarted=true;$("sound").textContent="♪ ON";}).catch(()=>{scoreStarted=false;$("sound").textContent="♪ PLAY"});}
function unlockScore(event){if(event?.target?.closest?.("#sound"))return;if(!scoreStarted&&scoreWanted)startScore()}
window.addEventListener("pointerdown",unlockScore,{passive:true});window.addEventListener("keydown",unlockScore);
function isReady(img){return img.complete&&img.naturalWidth>0}
function sound(type){
 if(muted)return;
 try{
 audio=audio||new (window.AudioContext||window.webkitAudioContext)();if(audio.state==="suspended")audio.resume();
 let osc=audio.createOscillator(),g=audio.createGain(),now=audio.currentTime;
 let f={pulse:[240,95,.15,"triangle"],hit:[90,45,.11,"sawtooth"],unlock:[430,860,.24,"sine"],fly:[130,245,.26,"triangle"],damage:[80,50,.14,"sine"]}[type]||[200,110,.12,"triangle"];
 osc.type=f[3];osc.frequency.setValueAtTime(f[0],now);osc.frequency.exponentialRampToValueAtTime(f[1],now+f[2]);g.gain.setValueAtTime(.001,now);g.gain.exponentialRampToValueAtTime(.075,now+.025);g.gain.exponentialRampToValueAtTime(.001,now+f[2]);osc.connect(g);g.connect(audio.destination);osc.start(now);osc.stop(now+f[2]);}catch(e){}
}
$("sound").onclick=()=>{if(scoreWanted&&!scoreStarted){startScore();return}scoreWanted=!scoreWanted;muted=!scoreWanted;$("sound").textContent=muted?"♪ OFF":"♪ ON";$("sound").setAttribute("aria-pressed",String(!muted));if(muted){score.pause();scoreStarted=false}else startScore()};
$("restart").onclick=()=>{reset();notify("New mission started.");};
ui.mapToggle.onclick=()=>{ui.map.hidden=!ui.map.hidden;ui.mapToggle.setAttribute("aria-expanded",String(!ui.map.hidden))};$("portalsOpen").onclick=()=>{ui.map.hidden=false;ui.mapToggle.setAttribute("aria-expanded","true");$("portalButtons").scrollIntoView({block:"nearest",behavior:"smooth"})};
if(matchMedia("(max-width:700px)").matches||matchMedia("(pointer:coarse)").matches){ui.map.hidden=true;ui.mapToggle.setAttribute("aria-expanded","false")}
function createEnemies(){allEnemies=[];for(const d of allDistricts){for(let j=0;j<2;j++){let e={district:d,id:d.id+"-"+j,x:d.x+(j===0?-2.4:2.4),z:d.z+5.6+(j*.9),homeX:d.x+(j===0?-2.4:2.4),homeZ:d.z+5.6+j*.9,hp:100,cooldown:1.6+j*.5,hit:0,dying:0,phase:j*6,dead:false};allEnemies.push(e)}}enemies=allEnemies.filter(e=>e.district.world===realm)}
const enemyCount=d=>allEnemies.filter(e=>e.district===d&&!e.dead).length;
const canEnter=d=>enemyCount(d)===0;
function reset(){realm="city";districts=activeDistricts();createEnemies();seen.clear();player={x:0,z:7,y:0,hp:100,energy:100,vx:0,vz:0,heading:Math.PI};yaw=0;pitch=0;cam=[0,4.7,15];look=[0,1.2,0];worldTime=0;lastHud=lastLabels=-1;flying=false;boost=false;attackCooldown=0;magicCooldown=0;chargeHold=false;solarUntil=0;magicCast=magicOrb=null;magicCamera=solarCamera=0;respawnRoute=null;castTimer=0;portalCooldown=0;transitionUntil=0;walkPhase=0;zoom=5.8;runStrength=0;stepClock=footPulse=0;respawnWait=0;travel=null;selected=districts[0];fx=[];keys.clear();paused=false;if(detail.open)detail.close();allDistricts.forEach(d=>{d.gateAnim=0;d.notified=false;d.inside=false});rebuildWorld();buildMap();rebuildLabels();updateUI()}
createEnemies();
function notify(msg,seconds=3){ui.toast.textContent=msg;toastUntil=worldTime+seconds}
function select(d){selected=d;if(seen.has(d.id)&&player.y<1&&dist(player.x,player.z,d.x,d.z+.9)<1.8){reOpen(d);return}travel=d;if(canEnter(d)&&flying){flying=false;ui.flight.classList.remove("active")}notify(canEnter(d)?"Following route to the unlocked gate.":"Heading toward the enemy guards.");if(matchMedia("(max-width:700px)").matches){ui.map.hidden=true;ui.mapToggle.setAttribute("aria-expanded","false")}updateUI()}
function buildMap(){
 $("districts").replaceChildren();
 for(const d of districts){
 const b=document.createElement("button");b.className="districtBtn";b.style.setProperty("--tone",d.tone);b.innerHTML='<span class="icon">'+d.icon+'</span><span class="info"><b>'+d.name+'</b><small></small></span><span class="lock"></span>';b.onclick=()=>select(d);d.button=b;$("districts").appendChild(b);
 }
 $("portalButtons").replaceChildren();for(const p of portals){let b=document.createElement("button");b.className="portalBtn";b.style.setProperty("--tone",realms[p.destination].tone);b.innerHTML="<span>◉ "+realms[p.destination].name+"</span><small>Travel</small>";b.onclick=()=>navigatePortal(p);$("portalButtons").append(b)}
 $("realmName").textContent=realms[realm].name.toUpperCase();$("realmSub").textContent=realms[realm].tag;$("mapTitle").textContent=realms[realm].name;
}
allDistricts.forEach(d=>{d.gateAnim=0;d.notified=false;d.inside=false});
function makePortals(){
 const ids=Object.keys(realms).filter(id=>id!==realm);
 // Portals are actual locations in the world. No direct dimension teleport via the map.
 portals=ids.map((destination,i)=>({portal:true,destination,x:i===0?-3.5:3.5,z:-45.3,tone:realms[destination].tone}))
}
function navigatePortal(p){
 if(paused)return;travel=p;if(flying){flying=false;ui.flight.classList.remove("active")}notify("Following the path to "+realms[p.destination].name+" portal.",5);
 if(matchMedia("(max-width:700px)").matches){ui.map.hidden=true;ui.mapToggle.setAttribute("aria-expanded","false")}
}
function shiftRealm(id){
 if(!realms[id]||id===realm||portalCooldown>0)return;
 realm=id;loadRealmImages();districts=activeDistricts();enemies=allEnemies.filter(e=>e.district.world===realm);selected=districts.find(d=>!seen.has(d.id))||districts[0];
 travel=null;keys.clear();attackHold=false;chargeHold=false;solarUntil=0;magicCast=magicOrb=null;magicCamera=solarCamera=0;respawnRoute=null;flying=false;player.x=0;player.z=9;player.y=0;player.vx=player.vz=0;player.heading=Math.PI;yaw=0;pitch=0;cam=[0,4.7,17];look=[0,1.2,2];fx=[];portalCooldown=2.4;transitionUntil=worldTime+1.9;for(const d of districts)d.inside=false;
 rebuildWorld();buildMap();rebuildLabels();updateUI();lastHud=lastLabels=-1;
 $("transitionName").textContent=realms[realm].name;$("transitionText").textContent=realm==="solar"?"Direct sunlight restores your solar power.":realm==="astral"?"Magic echoes across ancient worlds.":"Return to your city missions.";
 $("realmTransition").hidden=false;sound("unlock");notify("Entered "+realms[realm].name+". The new districts are ready to explore.",5);
}
ui.navigate.onclick=()=>{if(districts.every(d=>seen.has(d.id))&&seen.size<allDistricts.length){let target=portals.find(p=>allDistricts.some(d=>d.world===p.destination&&!seen.has(d.id)))||portals[0];navigatePortal(target)}else select(selected)};
function openIntel(d){
 if(!canEnter(d)||seen.has(d.id))return;
 selected=d;seen.add(d.id);travel=null;player.vx=player.vz=0;keys.clear();attackHold=false;chargeHold=false;solarUntil=0;magicCast=magicOrb=null;paused=true;sound("unlock");
 $("detailTag").textContent=d.name.toUpperCase();$("detailTitle").textContent=d.sub;$("detailDesc").textContent=d.desc;
 const holder=$("detailItems");holder.replaceChildren();
 for(const [name,body] of d.items){const row=document.createElement("div");row.className="detailitem";const b=document.createElement("b"),p=document.createElement("small");b.textContent=name;p.textContent=body;row.append(b,p);holder.append(row)}
 updateUI();detail.showModal();
}
function reOpen(d){
 if(!canEnter(d)||!seen.has(d.id))return;
 seen.delete(d.id);openIntel(d);
}
$("close").onclick=()=>detail.close();$("back").onclick=()=>detail.close();
detail.addEventListener("close",()=>{paused=false;keys.clear();if(seen.size===allDistricts.length){notify("All eight districts cleared. Multiverse portfolio complete!",8)}else{selected=districts.find(d=>!seen.has(d.id))||districts[0];notify(districts.every(d=>seen.has(d.id))?"This world is cleared. Open the map and travel through a dimension portal.":"Intel recovered. Choose your next district.");updateUI()}});
function flight(){if(respawnWait>0||paused)return;flying=!flying;ui.flight.classList.toggle("active",flying);sound("fly");notify(flying?"Flight engaged. Space / FLY to land.":"Landing.",2)}
ui.flight.onclick=flight;ui.boost.addEventListener("pointerdown",e=>{e.preventDefault();ui.boost.setPointerCapture(e.pointerId);boost=true;ui.boost.classList.add("active");sound("fly")});
for(const ev of ["pointerup","pointercancel","lostpointercapture"])ui.boost.addEventListener(ev,()=>{boost=false;ui.boost.classList.remove("active")});
ui.attack.addEventListener("pointerdown",e=>{e.preventDefault();ui.attack.setPointerCapture(e.pointerId);attackHold=true;attack();});
for(const ev of ["pointerup","pointercancel","lostpointercapture"])ui.attack.addEventListener(ev,()=>{attackHold=false});
ui.attack.addEventListener("click",e=>{if(e.detail===0)attack()});
function normalizeKey(k){return({arrowup:"w",arrowdown:"s",arrowleft:"a",arrowright:"d"}[k]||k)}
window.addEventListener("keydown",e=>{if(paused)return;let k=normalizeKey(e.key.toLowerCase());if(!["w","a","s","d","f"," ","shift","q","e","r","c"].includes(k))return;if(/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;e.preventDefault();if(k===" "&&!e.repeat)flight();else if(k==="f"){attackHold=true;attack()}else if(k==="q"&&!e.repeat){castMagic()}else if(k==="e"&&!e.repeat){recenterCamera()}else if(k==="c"&&!e.repeat){cycleCamera()}else if(k==="r"){startCharge()}else{keys.add(k);if("wasd".includes(k))travel=null}});
window.addEventListener("keyup",e=>{let k=normalizeKey(e.key.toLowerCase());keys.delete(k);if(k==="f")attackHold=false;if(k==="r")chargeHold=false});
window.addEventListener("blur",()=>{keys.clear();boost=false;attackHold=false;chargeHold=false;joy.x=joy.y=0;updateStick()});
canvas.addEventListener("pointerdown",e=>{if(paused)return;canvas.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,y:e.clientY,dx:0,dy:0,t:performance.now()};});
canvas.addEventListener("pointermove",e=>{if(!drag||e.pointerId!==drag.id)return;let dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.dx+=Math.abs(dx);drag.dy+=Math.abs(dy);drag.x=e.clientX;drag.y=e.clientY;yaw-=dx*(e.pointerType==="touch"?.0048:.0038);pitch=clamp(pitch+dy*.003,-.45,.64);if(drag.dx+drag.dy>6)travel=null});
canvas.addEventListener("pointerup",e=>{if(drag&&drag.id===e.pointerId&&drag.dx+drag.dy<8&&performance.now()-drag.t<450)attack();drag=null});
canvas.addEventListener("pointercancel",()=>drag=null);
canvas.addEventListener("lostpointercapture",()=>drag=null);
function recenterCamera(){yaw=Math.atan2(Math.sin(player.heading),-Math.cos(player.heading));pitch=0;notify("Camera centered",1)}
function cycleCamera(){zoom=zoom<6.7?8.6:5.8;notify(zoom>7?"Wide tactical camera":"Close cinematic camera",1.4)}
$("camera").onclick=cycleCamera;$("inspect").onclick=()=>{yaw=Math.atan2(-Math.sin(player.heading),Math.cos(player.heading));pitch=0;zoom=5.8;travel=null;notify("Hero view · drag to rotate",2)};
canvas.addEventListener("wheel",e=>{e.preventDefault();zoom=clamp(zoom+e.deltaY*.008,4.9,10.2)},{passive:false});

const joystick=$("joy"),stick=$("stick");
function updateStick(){stick.style.transform="translate(calc(-50% + "+(joy.x*34)+"px),calc(-50% + "+(joy.y*34)+"px))"}
function setJoy(e){const r=joystick.getBoundingClientRect(),x=(e.clientX-r.left-r.width/2)/(r.width*.34),y=(e.clientY-r.top-r.height/2)/(r.height*.34),m=Math.hypot(x,y),strength=clamp((m-.10)/.90,0,1);joy.x=m?x/m*strength:0;joy.y=m?y/m*strength:0;travel=null;updateStick()}
joystick.addEventListener("pointerdown",e=>{e.preventDefault();joystick.setPointerCapture(e.pointerId);joy.pointer=e.pointerId;setJoy(e)});
joystick.addEventListener("pointermove",e=>{if(e.pointerId===joy.pointer)setJoy(e)});
for(const ev of ["pointerup","pointercancel","lostpointercapture"])joystick.addEventListener(ev,e=>{if(e.pointerId===joy.pointer){joy.x=joy.y=0;joy.pointer=null;updateStick()}});
function targetEnemy(){
 let candidates=enemies.filter(e=>!e.dead&&dist(player.x,player.z,e.x,e.z)<13);
 return candidates.sort((a,b)=>{let da=dist(player.x,player.z,a.x,a.z)+(a.district===selected?0:4),db=dist(player.x,player.z,b.x,b.z)+(b.district===selected?0:4);return da-db})[0]||null
}
function damageEnemy(e,amount){
 e.hp=Math.max(0,e.hp-amount);e.hit=.27;
 if(e.hp===0&&!e.dead){e.dead=true;e.dying=.78;player.energy=Math.min(100,player.energy+12);sound("hit");fx.push({type:"burst",p:[e.x,1,e.z],life:.9,max:.9,color:"#ffbf75",seed:Math.random()});
 if(canEnter(e.district)){attackHold=false;sound("unlock");notify(e.district.name+" unlocked. Walk to the gate!",5);e.district.notified=true}else notify("Sentinel defeated. One guard remains.",2);
 }else{notify("Strike • "+e.hp+" health remaining",1.2)}
}
function attack(){
 if(paused||respawnWait>0||attackCooldown>0||magicCast||transitionUntil>worldTime)return;
 if(player.energy<9){notify("Energy low. Recharge in sunlight or wait.",1.4);return}
 const e=targetEnemy();if(!e){notify("Get closer to a sentinel first.",1.6);attackCooldown=.45;return}
 player.energy-=9;attackCooldown=.42;castTimer=.40;travel=null;selected=e.district;player.heading=Math.atan2(e.x-player.x,e.z-player.z);
 const start=[player.x+.25,player.y+1.32,player.z-.4],end=[e.x,1.40,e.z];fx.push({type:"beam",start,end,life:.22,max:.22,color:"#ffe28e"});fx.push({type:"burst",p:end,life:.55,max:.55,color:"#ffd78a",seed:Math.random()});
 sound("pulse");damageEnemy(e,35);updateUI()
}
function localWorld(p){let c=Math.cos(player.heading),d=Math.sin(player.heading);return [player.x+c*p[0]+d*p[2],player.y+p[1],player.z-d*p[0]+c*p[2]]}
function castMagic(){
 if(paused||respawnWait>0||magicCooldown>0||magicCast||transitionUntil>worldTime)return;
 if(player.energy<24){notify("Magic needs 24 energy. Recharge first.",2);return}
 const targets=enemies.filter(e=>!e.dead&&dist(player.x,player.z,e.x,e.z)<11.5);
 const target=targets.sort((a,b)=>dist(player.x,player.z,a.x,a.z)-dist(player.x,player.z,b.x,b.z))[0]||null;
 if(target){selected=target.district;player.heading=Math.atan2(target.x-player.x,target.z-player.z)}
 player.energy-=24;magicCooldown=3.1;castTimer=0;travel=null;chargeHold=false;solarUntil=0;player.vx=player.vz=0;
 magicCast={elapsed:0,target,targets,launched:false};sound("unlock");notify("Forming a Void Sphere…",1.6);updateUI()
}
const magicDuration=1.85,magicRelease=.84;
function magicProgress(){return magicCast?clamp(magicCast.elapsed/magicDuration,0,1):0}
function updateMagic(dt){
 if(magicCast){
  magicCast.elapsed+=dt;let progress=magicProgress();
  if(progress>=magicRelease&&!magicCast.launched){
   magicCast.launched=true;let pose=window.HelionPowerPose.sample("magic",magicRelease),start=localWorld(pose.arms[1].hand),target=magicCast.target,end=target?[target.x,1.23,target.z]:localWorld([0,1.35,10]);
   magicOrb={start,end,p:start.slice(),elapsed:0,duration:.52,target,targets:magicCast.targets};sound("pulse");notify("Void Sphere released!",1.5);
  }
  if(progress>=1)magicCast=null;
 }
 if(magicOrb){
  let o=magicOrb;o.elapsed+=dt;let t=clamp(o.elapsed/o.duration,0,1);if(o.target&&!o.target.dead)o.end=[o.target.x,1.23,o.target.z];
  o.p=o.start.map((x,i)=>x+(o.end[i]-x)*t);o.p[1]+=.22*Math.sin(t*Math.PI);
  if(t>=1){fx.push({type:"burst",p:o.end,life:.93,max:.93,color:"#bb77ff",seed:Math.random()},{type:"spell",p:[o.end[0],.15,o.end[2]],life:.83,max:.83,color:"#c18cff",seed:Math.random()},{type:"burst",p:o.end,life:.64,max:.64,color:"#ffdc75",seed:Math.random()});
   for(const e of o.targets)if(!e.dead&&dist(e.x,e.z,player.x,player.z)<14)damageEnemy(e,65);
   magicOrb=null;
  }
 }
}
function sunlit(){return realm!=="astral"}
function solarActive(){return sunlit()&&!magicCast&&(chargeHold||worldTime<solarUntil)}
function startCharge(){
 if(paused||respawnWait>0||magicCast)return;
 if(!sunlit()){notify("No direct sunlight in the Astral Expanse. Travel to Neo City or Solar Sanctum.",3);return}
 if(!chargeHold){chargeHold=true;solarUntil=worldTime+1.25;sound("fly");notify("Absorbing solar energy. Hold SOLAR or R.",2)}
}
$("magic").onclick=castMagic;
$("charge").addEventListener("pointerdown",e=>{e.preventDefault();$("charge").setPointerCapture(e.pointerId);startCharge()});
$("charge").addEventListener("click",e=>{if(e.detail===0){startCharge();setTimeout(()=>chargeHold=false,1100)}});
for(const ev of ["pointerup","pointercancel","lostpointercapture"])$("charge").addEventListener(ev,()=>{chargeHold=false});
function hitPlayer(e){
 if(respawnWait>0||worldTime-lastDamage<.12)return;player.hp=clamp(player.hp-(flying?6:9),0,100);lastDamage=worldTime;sound("damage");$("hitFlash").style.opacity=".85";setTimeout(()=>$("hitFlash").style.opacity="0",110);
 fx.push({type:"beam",start:[e.x,1.3,e.z],end:[player.x,player.y+1.2,player.z],life:.18,max:.18,color:"#ff8764"});
 if(player.hp<=0){magicCast=magicOrb=null;chargeHold=false;solarUntil=0;respawnWait=1.4;respawnRoute=travel;travel=null;notify("Guardian down. Recharging at the last checkpoint…",3)}
}
function updateUI(){
 let c=enemyCount(selected),done=seen.has(selected.id);ui.mode.textContent=flying?"FLIGHT":"GROUND";ui.health.textContent=Math.ceil(player.hp);ui.energy.textContent=Math.ceil(player.energy);ui.hp.style.width=player.hp+"%";ui.ep.style.width=player.energy+"%";
 ui.mission.textContent=done?"Explore "+selected.name:c?"Clear "+selected.name:"Enter "+selected.name;
 ui.missionText.textContent=done?"Intel recovered. You can revisit the gate.":c?"Defeat the sentinels guarding the building.":"All guards defeated. Approach the entrance to unlock your portfolio.";
 ui.remaining.textContent=done?"Intel recovered":c?c+" "+(c===1?"enemy":"enemies")+" remaining":"Gate unlocked";
 ui.remaining.style.color=c?"#ffb48c":"#79f5d7";ui.navigate.textContent=districts.every(d=>seen.has(d.id))&&seen.size<allDistricts.length?"Guide me to a portal":done?"Return to this gate":c?"Guide me to the guards":"Guide me to the gate";ui.progress.textContent=seen.size+" / "+allDistricts.length;
 $("solarStatus").textContent=sunlit()?(solarActive()?"☀ Solar absorption active":"☀ Direct sunlight · charging"):"◉ Sunlight unavailable";$("solarStatus").classList.toggle("sunlit",sunlit());$("charge").classList.toggle("active",solarActive());$("magic").classList.toggle("active",magicCooldown>0);$("magic").querySelector("span").textContent=magicCast?"FORMING":magicCooldown>0?magicCooldown.toFixed(1)+"s":"MAGIC";
 for(const d of districts){let n=enemyCount(d);d.button.classList.toggle("active",d===selected);d.button.querySelector("small").textContent=seen.has(d.id)?"INTEL RECOVERED":n?n+" sentinels · locked":"GATE OPEN";d.button.querySelector(".lock").textContent=seen.has(d.id)?"✓":n?"▣":"◆"}
 let near=dist(player.x,player.z,selected.x,selected.z+.9)<8;ui.gate.hidden=!near||!canEnter(selected)||seen.has(selected.id);
}
const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm=a=>{let l=Math.hypot(...a)||1;return a.map(v=>v/l)};
function perspective(fov,aspect,near,far){let f=1/Math.tan(fov/2);return [f/aspect,0,0,0,0,f,0,0,0,0,(far+near)/(near-far),-1,0,0,2*far*near/(near-far),0]}
function view(eye,target){let z=norm(sub(eye,target)),x=norm(cross([0,1,0],z)),y=cross(z,x);return [x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,eye),-dot(y,eye),-dot(z,eye),1]}
function mult(a,b){let out=[];for(let c=0;c<4;c++)for(let r=0;r<4;r++){let sum=0;for(let k=0;k<4;k++)sum+=a[k*4+r]*b[c*4+k];out[c*4+r]=sum}return out}
function project(v,m){let out=[];for(let r=0;r<4;r++)out[r]=m[r]*v[0]+m[4+r]*v[1]+m[8+r]*v[2]+m[12+r];return out}
function rgb(hex){return[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16))}
const staticFaces=[],colliders=[],lamps=[],gateFaces=[];let sceneryRevision=0,staticProjectionKey="",staticProjection=[];
let seed=19;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
const CUBE=[
 [[0,0,1],[-.5,-.5,.5],[.5,-.5,.5],[.5,.5,.5],[-.5,.5,.5]],
 [[0,0,-1],[.5,-.5,-.5],[-.5,-.5,-.5],[-.5,.5,-.5],[.5,.5,-.5]],
 [[1,0,0],[.5,-.5,.5],[.5,-.5,-.5],[.5,.5,-.5],[.5,.5,.5]],
 [[-1,0,0],[-.5,-.5,-.5],[-.5,-.5,.5],[-.5,.5,.5],[-.5,.5,-.5]],
 [[0,1,0],[-.5,.5,.5],[.5,.5,.5],[.5,.5,-.5],[-.5,.5,-.5]],
 [[0,-1,0],[-.5,-.5,-.5],[.5,-.5,-.5],[.5,-.5,.5],[-.5,-.5,.5]]
];
function addFace(arr,pts,n,c,glow=0,base=false){arr.push({pts,n,c:typeof c==="string"?rgb(c):c,g:glow,base,center:pts.reduce((a,v)=>add(a,v),[0,0,0]).map(v=>v/pts.length)})}
function box(arr,x,y,z,sx,sy,sz,c,glow=0,base=false){for(const f of CUBE){let pts=f.slice(1).map(v=>[x+v[0]*sx,y+v[1]*sy,z+v[2]*sz]);addFace(arr,pts,f[0],c,glow,base)}}
function road(x1,x2,z1,z2,y,c,glow=0,base=false){addFace(staticFaces,[[x1,y,z2],[x2,y,z2],[x2,y,z1],[x1,y,z1]],[0,1,0],c,glow,base)}
function frontWindow(cx,cy,cz,w,h,color,glow=.2){addFace(staticFaces,[[cx-w/2,cy-h/2,cz],[cx+w/2,cy-h/2,cz],[cx+w/2,cy+h/2,cz],[cx-w/2,cy+h/2,cz]],[0,0,1],color,glow)}
function sideWindow(x,cy,cz,w,h,color,n,glow=.2){addFace(staticFaces,[[x,cy-h/2,cz-w/2],[x,cy-h/2,cz+w/2],[x,cy+h/2,cz+w/2],[x,cy+h/2,cz-w/2]],[n,0,0],color,glow)}
function texturedFace(pts,n,c,texture,glow=0,base=false,opacity=1){
 addFace(staticFaces,pts,n,c,glow,base);Object.assign(staticFaces[staticFaces.length-1],{texture,opacity})
}
function building(x,z,w,d,h,color,detail=true){
 box(staticFaces,x,h/2,z,w,h,d,color);box(staticFaces,x,h+.12,z,w+.15,.24,d+.15,"#59616a");
 if(h>17){box(staticFaces,x,h+.85,z,w*.52,1.45,d*.48,"#283947");box(staticFaces,x,h+2.2,z,.14,3,.14,"#8c9da9",.2)}
 if(detail){let sections=Math.ceil(h/10.5),segH=h/sections;
 for(let floor=0;floor<sections;floor++){let y1=floor*segH+.27,y2=(floor+1)*segH-.05,cz=z+d/2+.027;
 texturedFace([[x-w*.48,y1,cz],[x+w*.48,y1,cz],[x+w*.48,y2,cz],[x-w*.48,y2,cz]],[0,0,1],"#405263","facade",.1,false,.96);
 for(let sign of [-1,1]){let xx=x+sign*(w/2+.027);texturedFace([[xx,y1,z-d*.48],[xx,y1,z+d*.48],[xx,y2,z+d*.48],[xx,y2,z-d*.48]],[sign,0,0],"#374552","facade",.08,false,.9)}
 let back=z-d/2-.027;texturedFace([[x+w*.48,y1,back],[x-w*.48,y1,back],[x-w*.48,y2,back],[x+w*.48,y2,back]],[0,0,-1],"#374552","facade",.06,false,.82)
 }
 for(let sign of [-1,1])box(staticFaces,x+sign*w*.49,h*.51,z+d/2+.065,.11,h*.96,.12,"#9aabb2",.06)
 }
 colliders.push({x,z,halfX:w/2+.25,halfZ:d/2+.25,height:h})
}
function city(){
 // asphalt and broad boulevards, with depth layers and realistic lane markings.
 road(-100,100,-110,60,-.12,"#46505c",0,true);
 road(-7,7,-70,42,-.01,"#222b36",0,true);road(-19,-7,-25,-21,.008,"#26313b",0,true);road(7,19,-25,-21,.008,"#26313b",0,true);
 for(let x=-7;x<7;x+=7)for(let z=-70;z<42;z+=7){texturedFace([[x,.004,z+7],[x+7,.004,z+7],[x+7,.004,z],[x,.004,z]],[0,1,0],"#333f4a","asphalt",0,true,.87);staticFaces[staticFaces.length-1].avenue=true}
 for(let sign of [-1,1])for(let z=-65;z<27;z+=6){let x=sign===-1?-19:7.4;texturedFace([[x,.043,z+6],[x+11.6,.043,z+6],[x+11.6,.043,z],[x,.043,z]],[0,1,0],"#545f68","asphalt",0,true,.22)}

 for(let side of [-1,1]){let a=side===-1?-20:7,b=side===-1?-7:20;road(a,b,-65,27,.04,"#535e67",0,true);road(side===-1?-7.4:7,side===-1?-7:7.4,-65,27,.07,"#c2c8c4",.07,true)}
 for(let z=-68;z<42;z+=5){road(-.09,.09,z,z+2.4,.018,"#d7ca92",.17,true);staticFaces.at(-1).avenue=true;road(-4.4,-4.28,z,z+2.4,.019,"#bbc7c5",.1,true);staticFaces.at(-1).avenue=true;road(4.28,4.4,z,z+2.4,.019,"#bbc7c5",.1,true);staticFaces.at(-1).avenue=true}
 for(let z of [-2,-23,-44])for(let i=0;i<8;i++){let x=-4.5+i*1.28;road(x,x+.65,z,z+2.1,.025,"#c2cbca",.1,true);staticFaces.at(-1).avenue=true}
 // pavement tile joints, manholes and wet patches catching light
 for(let z=-62;z<29;z+=2.1){road(-19,-7.4,z,z+.025,.05,"#303a43",0,true);road(7.4,19,z,z+.025,.05,"#303a43",0,true)}
 for(let i=0;i<21;i++)for(let j=0;j<5;j++)random();
 // outer city perimeter skyscrapers
 for(let side of [-1,1])for(let row=0;row<7;row++){let x=side*(23+random()*3),z=24-row*15+(random()-.5)*3,w=7+random()*3,d=8+random()*3,h=13+random()*25;
 building(x,z,w,d,h,["#334854","#445461","#303c4b","#48545c"][Math.floor(random()*4)],true);
 let farX=side*(37+random()*6),farZ=z-8;building(farX,farZ,8+random()*5,10,17+random()*33,"#384b5c",false)}
 // portfolio towers: broad glass front and lit secured entry façades
 for(const d of districts){
 let x=d.x,z=d.z;
 box(staticFaces,x,.1,z+1,8.5,.25,10.5,"#66737b",.02);
 // tower body is behind its mission gate.
 building(x,z-4.2,7.8,6.3,12.3+(d.id==="profile"?4:0),"#3f505d",true);
 box(staticFaces,x,2.35,z-.8,7.4,4.5,.38,"#30424f"); // portal entrance structure
 box(staticFaces,x,4.72,z-.3,7.9,.48,1.65,"#56646b");
 box(staticFaces,x,4.95,z-.14,7.8,.06,1.0,d.tone,.64);
 for(let sign of [-1,1]){
  box(staticFaces,x+sign*2.57,2.32,z-.38,.70,4.6,.76,"#82929c");
  box(staticFaces,x+sign*2.06,2.2,z+.04,.16,4.2,.15,d.tone,.45);
  box(staticFaces,x+sign*3.3,.6,z+3.7,.38,1.2,.38,"#4c5960");
  box(staticFaces,x+sign*3.3,1.14,z+3.7,.4,.12,.4,d.tone,.62);
 }
 for(let j=0;j<6;j++){let xx=x-3.4+j*1.25;road(xx,xx+.64,z+3.6,z+4.2,.25,"#a0a8a5",.1,true)}
 }
 for(let side of [-1,1])for(let z=-55;z<=18;z+=12){
 let x=side*6.35;box(staticFaces,x,2.55,z,.14,5.1,.14,"#687580");box(staticFaces,x-side*.44,4.99,z,.95,.12,.22,"#7d888d");box(staticFaces,x-side*.79,4.94,z,.44,.08,.30,"#f4d1a1",.85);
 lamps.push({x:x-side*.79,z,y:4.9});
 }
}
function templeWorld(){
 const r=realms[realm],solar=realm==="solar",ground=solar?"#b69a78":"#302e49",roadC=solar?"#84745d":"#414568",edge=solar?"#e7c181":"#8e77d1",tone=r.tone;
 road(-100,100,-110,60,-.12,ground,0,true);road(-6,6,-69,32,-.01,roadC,0,true);
 for(let z=-60;z<30;z+=4){road(-5.9,-5.66,z,z+3.2,.021,edge,.3,true);road(5.66,5.9,z,z+3.2,.021,edge,.3,true);road(-.1,.1,z,z+1.1,.024,tone,.35,true)}
 for(let z=-59;z<30;z+=7){for(let sign of [-1,1]){let x=sign*(7.5+random()*2);box(staticFaces,x,.82,z,.7,1.6,.7,solar?"#9d7951":"#555272");box(staticFaces,x,1.8,z,.25,.35,.25,tone,.85)}}
 for(let sign of [-1,1])for(let row=0;row<7;row++){let x=sign*(22+random()*4),z=24-row*15,h=4+random()*12;
 box(staticFaces,x,h/2,z,5.6,h,6.8,solar?"#997757":"#413b5f");box(staticFaces,x,h+.22,z,6.2,.44,7.4,edge,.16);
 for(let side of [-1,1])box(staticFaces,x+side*2.5,h*.5,z+3.5,.3,h,.3,solar?"#e2b079":"#bc8def",.32);
 // obelisk arms and distant floating crystals
 if(!solar){box(staticFaces,x,h+1.2,z,2.6,2.4,2.6,tone,.38);box(staticFaces,x,h+4,z,.65,2,.65,"#8b77de",.78)}
 }
 for(let d of districts){let x=d.x,z=d.z;
 box(staticFaces,x,.12,z+1.2,9.7,.23,10.5,solar?"#b99a72":"#4b4c68");
 building(x,z-4.2,7.8,6.3,10.4,solar?"#9e815d":"#3f3b60",false);
 // Temple columns framing two opening gate leaves.
 box(staticFaces,x,4.84,z-.2,8.3,.65,1.8,solar?"#d3b47d":"#7768a7");
 box(staticFaces,x,5.28,z-.3,7.9,.15,1.2,tone,.68);
 for(let sign of [-1,1]){box(staticFaces,x+sign*3,2.35,z-.35,.70,4.7,.70,solar?"#d9b684":"#7771a0");box(staticFaces,x+sign*2.05,2.0,z+.05,.13,3.9,.16,tone,.62);
 for(let i=0;i<5;i++){box(staticFaces,x+sign*3, .42+i*1.0,z+.035,.86,.15,.87,edge,.24)}box(staticFaces,x+sign*3,5.4,z-.35,.82,1.2,.82,tone,.52)}
 for(let j=0;j<6;j++){let xx=x-3.4+j*1.25;road(xx,xx+.8,z+3.6,z+4.22,.25,tone,.34,true)}
 }
 // Charging dais in Solar Sanctum, arcane ritual platform in Astral Expanse.
 box(staticFaces,0,.15,-3.8,5.5,.25,5.5,solar?"#907756":"#545279");
 for(let i=0;i<28;i++){let a=i*Math.PI*2/28;box(staticFaces,Math.cos(a)*2.52,.31,-3.8+Math.sin(a)*2.52,.40,.08,.40,tone,.75)}
}
function rebuildWorld(){sceneryRevision++;staticProjectionKey="";staticFaces.length=0;colliders.length=0;lamps.length=0;makePortals();if(realm==="city"){seed=19;city()}else{seed=realm==="solar"?119:581;templeWorld()}}
rebuildWorld();buildMap();
function gateGeometry(d){
 let a=[],r=d.gateAnim||0,doorColor=canEnter(d)?"#3b8076":"#5b4241",status=canEnter(d)?"#78f9d5":"#fe8569";
 // Doors slide away from center after the last guard is defeated.
 for(let s of [-1,1]){let x=d.x+s*(.94+r*1.6);box(a,x,1.94,d.z-.39,1.86,3.78,.24,doorColor);box(a,x,1.91,d.z-.245,.1,3.25,.06,status,.82)}
 box(a,d.x,3.98,d.z-.14,3.95,.2,.22,status,.85);box(a,d.x,1.9,d.z-.95,3.7,3.8,.09,"#071a21",.05);
 if(r>.4){box(a,d.x,.19,d.z+.11,3.8,.045,.12,status,.75)}
 return a
}
let vw=0,vh=0,matrix;
function clipNear(ps){let out=[];for(let i=0;i<ps.length;i++){let a=ps[i],b=ps[(i+1)%ps.length],ai=a[3]>.42,bi=b[3]>.42;if(ai)out.push(a);if(ai!==bi){let k=(.42-a[3])/(b[3]-a[3]);out.push(a.map((v,j)=>v+(b[j]-v)*k))}}return out}
function screen(p){if(p[3]<.2)return null;return{x:(p[0]/p[3]*.5+.5)*vw,y:(.5-p[1]/p[3]*.5)*vh,depth:p[3]}}
function pt(v){return screen(project(v,matrix))}
const sun=norm([-.055,.205,-1]);
function collectFace(f,paint){
 let dx=cam[0]-f.center[0],dy=cam[1]-f.center[1],dz=cam[2]-f.center[2];
 if(f.n[0]*dx+f.n[1]*dy+f.n[2]*dz<=0)return;
 if(!f.base&&dx*dx+dz*dz>11449)return;
 const corners=[[0,1],[1,1],[1,0],[0,0]],ps=clipNear(f.pts.map((v,i)=>[...project(v,matrix),...(corners[i]||[0,0])]));if(ps.length<3)return;
 const xy=ps.map(v=>[(v[0]/v[3]*.5+.5)*vw,(.5-v[1]/v[3]*.5)*vh]);if(xy.every(q=>q[0]<0)||xy.every(q=>q[0]>vw)||xy.every(q=>q[1]<0)||xy.every(q=>q[1]>vh))return;
 const depth=ps.reduce((a,v)=>a+v[3],0)/ps.length;
 let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;for(const [x,y] of xy){if(x<minX)minX=x;if(x>maxX)maxX=x;if(y<minY)minY=y;if(y>maxY)maxY=y}const spanX=maxX-minX,spanY=maxY-minY;
 if(!f.base&&depth>16&&spanX*spanY<(qualityLevel===0?3:qualityLevel===1?.9:0))return;
 const useTexture=f.texture&&(spanX*spanY>(qualityLevel===0?380:qualityLevel===1?125:30));const light=(sunlit()?.63:.48)+(sunlit()?.49:.33)*Math.max(dot(f.n,sun),0),fog=clamp((depth-19)/92,0,.72);
 const col=f.c.map((v,i)=>Math.round(clamp((v*light*(1-f.g)+v*1.12*f.g)*(1-fog)+(realm==="astral"?[75,59,115]:[150,130,108])[i]*fog,0,255)));
 paint.push({kind:"poly",xy,tex:useTexture?f.texture:null,nearClip:f.pts.some(v=>project(v,matrix)[3]<=.42),uv:ps.map(v=>[v[4],v[5]]),opacity:f.opacity||1,depth:f.base?5000-(f.center[1]+.16)*1000+depth*.00001:depth,col:"rgb("+col.join(",")+")",glow:f.g})
}
function sky(){
 const g=ctx.createLinearGradient(0,0,0,vh);g.addColorStop(0,realm==="solar"?"#477fba":realm==="astral"?"#17112f":"#416b9d");g.addColorStop(.47,realm==="solar"?"#fff1b3":realm==="astral"?"#55458e":"#ddc8ac");g.addColorStop(1,realm==="solar"?"#9c7852":"#253340");ctx.fillStyle=g;ctx.fillRect(0,0,vw,vh);
 if(isReady(sprites[realms[realm].sky])){let image=sprites[realms[realm].sky],scale=Math.max(vw/image.naturalWidth,vh*.60/image.naturalHeight),w=image.naturalWidth*scale,h=image.naturalHeight*scale,parallax=Math.sin(yaw)*vw*.10;ctx.drawImage(image,(vw-w)/2+parallax*.45,-vh*.035,w,h);ctx.fillStyle=realm==="astral"?"rgba(8,15,30,.12)":"rgba(255,206,150,.17)";ctx.fillRect(0,0,vw,h);
 if(sunlit()){ctx.save();ctx.globalCompositeOperation="screen";let haze=ctx.createLinearGradient(0,0,0,vh*.67);haze.addColorStop(0,"#e3a36a0a");haze.addColorStop(.48,"#ffb87e24");haze.addColorStop(1,"#fcca9118");ctx.fillStyle=haze;ctx.fillRect(0,0,vw,h);ctx.restore()}}
 sunScreen=null;
 if(sunlit()){
 // A world-space star, projected by the camera (not a HUD decoration).
 let p=pt([cam[0]+sun[0]*110,cam[1]+sun[1]*110,cam[2]+sun[2]*110]);
 if(p&&p.x>-vw*.3&&p.x<vw*1.3&&p.y>-vh*.3&&p.y<vh*.65){
 let r=Math.max(18,Math.min(vw,vh)*(realm==="solar"?.065:.047));sunScreen={x:p.x,y:p.y,r};
 let glow=ctx.createRadialGradient(p.x,p.y,r*.35,p.x,p.y,r*7);glow.addColorStop(0,"#fff8cbe8");glow.addColorStop(.15,"#ffdd8b8c");glow.addColorStop(.36,"#ffd9923e");glow.addColorStop(1,"#ffb96500");ctx.save();ctx.globalCompositeOperation="screen";ctx.fillStyle=glow;ctx.fillRect(p.x-r*7,p.y-r*7,r*14,r*14);ctx.restore();
 let disc=ctx.createRadialGradient(p.x-r*.24,p.y-r*.25,1,p.x,p.y,r);disc.addColorStop(0,"#fffef5");disc.addColorStop(.72,"#fff8cc");disc.addColorStop(.95,"#ffcd64");disc.addColorStop(1,"#fff2c0");ctx.fillStyle=disc;ctx.beginPath();ctx.arc(p.x,p.y,r,0,Math.PI*2);ctx.fill();
 ctx.save();ctx.globalCompositeOperation="screen";ctx.strokeStyle="#ffe6a364";ctx.lineWidth=1.2;for(let i=0;i<2;i++){ctx.globalAlpha=.24-i*.08;ctx.beginPath();ctx.arc(p.x,p.y,r*(1.35+i*.48),0,Math.PI*2);ctx.stroke()}ctx.restore();
 }
 }
}
function atmosphericFX(){
 if(sunScreen){let {x,y,r}=sunScreen;ctx.save();ctx.globalCompositeOperation="screen";const g=ctx.createRadialGradient(x,y,0,x,y,r*4.3);g.addColorStop(0,"#fff8cb44");g.addColorStop(1,"#ffdc7600");ctx.fillStyle=g;ctx.fillRect(x-r*4.3,y-r*4.3,r*8.6,r*8.6);
 // Subtle lens artifacts travel along the optical axis.
 for(let i=1;i<5;i++){let t=i*.24,xx=x+(vw/2-x)*t*2.1,yy=y+(vh/2-y)*t*2.1,rr=r*(.13+i*.12);let halo=ctx.createRadialGradient(xx,yy,0,xx,yy,rr);halo.addColorStop(0,"#ffdcad24");halo.addColorStop(1,"#ffdcad00");ctx.fillStyle=halo;ctx.fillRect(xx-rr,yy-rr,rr*2,rr*2)}ctx.restore()}
 if(runStrength>.72&&flying){ctx.save();ctx.strokeStyle="#d8f5ff55";ctx.lineWidth=1.5;for(let i=0;i<19;i++){let angle=i*2.39996,spread=(i*17%91)/100+.55,t=(worldTime*1.3+i*.127)%1;let dx=Math.cos(angle)*vw*.58,dy=Math.sin(angle)*vh*.58;ctx.globalAlpha=t*runStrength*.45;ctx.beginPath();ctx.moveTo(vw*.5+dx*(spread+t*.3),vh*.47+dy*(spread+t*.3));ctx.lineTo(vw*.5+dx*(spread+t*.3+.12),vh*.47+dy*(spread+t*.3+.12));ctx.stroke()}ctx.restore()}
}
function pathPoly(xy){ctx.beginPath();ctx.moveTo(xy[0][0],xy[0][1]);for(let i=1;i<xy.length;i++)ctx.lineTo(xy[i][0],xy[i][1]);ctx.closePath()}
function imageTriangle(img,d,s){
 const [a,b,c]=s,[A,B,C]=d,den=(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1]);if(Math.abs(den)<.001)return;
 let m11=((B[0]-A[0])*(c[1]-a[1])-(C[0]-A[0])*(b[1]-a[1]))/den,m21=((B[1]-A[1])*(c[1]-a[1])-(C[1]-A[1])*(b[1]-a[1]))/den;
 let m12=((C[0]-A[0])*(b[0]-a[0])-(B[0]-A[0])*(c[0]-a[0]))/den,m22=((C[1]-A[1])*(b[0]-a[0])-(B[1]-A[1])*(c[0]-a[0]))/den;
 let tx=A[0]-m11*a[0]-m12*a[1],ty=A[1]-m21*a[0]-m22*a[1];if(!Number.isFinite(tx+ty+m11+m22))return;
 ctx.save();pathPoly(d);ctx.clip();ctx.transform(m11,m21,m12,m22,tx,ty);ctx.drawImage(img,0,0);ctx.restore()
}
function drawFace(p){
 ctx.fillStyle=p.col;pathPoly(p.xy);ctx.fill();ctx.strokeStyle=p.col;ctx.lineWidth=.4;ctx.stroke();
 if(p.tex&&isReady(sprites[p.tex])){
 const img=sprites[p.tex],w=img.naturalWidth,h=img.naturalHeight,xy=p.xy;ctx.save();ctx.globalAlpha=p.opacity;
 // Two affine triangles map the flat material onto the perspective-projected face.
 if(p.tex==="asphalt"&&p.nearClip){
   // Screen-space microtexture avoids stretched triangles on the near-clipped road.
   const tile=320,dx=((cam[0]*35)%tile+tile)%tile,dy=((cam[2]*30)%tile+tile)%tile;
   pathPoly(xy);ctx.clip();
   let left=Math.max(0,Math.min(...xy.map(q=>q[0]))),right=Math.min(vw,Math.max(...xy.map(q=>q[0]))),top=Math.max(0,Math.min(...xy.map(q=>q[1]))),bottom=Math.min(vh,Math.max(...xy.map(q=>q[1])));
   for(let x=Math.floor((left-dx)/tile)*tile+dx;x<right;x+=tile)for(let y=Math.floor((top-dy)/tile)*tile+dy;y<bottom;y+=tile)ctx.drawImage(img,x,y,tile,tile);
 }else{const uv=p.uv.map(q=>[q[0]*w,q[1]*h]);for(let j=1;j<xy.length-1;j++)imageTriangle(img,[xy[0],xy[j],xy[j+1]],[uv[0],uv[j],uv[j+1]])}
 ctx.restore();ctx.save();ctx.globalAlpha=p.tex==="facade"?.16:.25;ctx.fillStyle=realm==="astral"?"#2d234f":"#5d5546";pathPoly(xy);ctx.fill();ctx.restore()
 }
}
function spriteDraw(item){
 const {img,foot,head,enemy,entity,moving}=item;let height=Math.abs(foot.y-head.y),width=height*(img.naturalWidth&&img.naturalHeight?img.naturalWidth/img.naturalHeight:.62);if(height<2)return;
 let bob=enemy?(moving?Math.sin(worldTime*9+entity.phase)*height*.015:Math.sin(worldTime*3)*height*.006):0;
 let fade=enemy&&entity.dead?clamp(entity.dying/.78,0,1):1,lean=moving?Math.sin(worldTime*7)*.013:0;
 ctx.save();ctx.globalAlpha=fade;
 // soft ground contact shadow and reflected glow
 let floor=pt([entity.x,0,entity.z]);if(floor){
 if(sunlit()){let tip=pt([entity.x-sun[0]*2.7,0,entity.z-sun[2]*2.7]);if(tip){ctx.save();ctx.strokeStyle="#0c101e42";ctx.lineCap="round";ctx.lineWidth=Math.max(3,height*.12);ctx.beginPath();ctx.moveTo(floor.x,floor.y);ctx.lineTo(tip.x,tip.y);ctx.stroke();ctx.restore()}}
let shadow=ctx.createRadialGradient(floor.x,floor.y,2,floor.x,floor.y,Math.max(7,height*.29));shadow.addColorStop(0,"#070b13c4");shadow.addColorStop(1,"#0b101400");ctx.fillStyle=shadow;ctx.save();ctx.translate(floor.x,floor.y);ctx.scale(1,.38);ctx.translate(-floor.x,-floor.y);ctx.fillRect(floor.x-height*.32,floor.y-height*.32,height*.64,height*.64);ctx.restore()}
 let cx=foot.x,cy=foot.y+bob;
 ctx.translate(cx,cy);ctx.rotate(lean+(enemy&&entity.dead?(1-fade)*1.2:0));
 if(!enemy&&flying){let g=ctx.createRadialGradient(0,0,0,0,0,height*.46);g.addColorStop(0,"rgba(105,255,231,.7)");g.addColorStop(.25,"rgba(73,229,247,.3)");g.addColorStop(1,"rgba(72,193,255,0)");ctx.fillStyle=g;ctx.fillRect(-height*.5,-height*.3,height, height*.7);ctx.strokeStyle="#9bfdf5";ctx.lineWidth=Math.max(1,height*.016);ctx.shadowBlur=12;ctx.shadowColor="#61ffdf";for(let j of [-1,1]){ctx.beginPath();ctx.moveTo(j*width*.15,-2);ctx.lineTo(j*width*.18,height*.16);ctx.stroke()}ctx.shadowBlur=0}
 if(!enemy){
 let ang=(Math.atan2(cam[0]-player.x,cam[2]-player.z)-player.heading+Math.PI*4)%(2*Math.PI),direction=["front","right","back","left"][Math.round(ang/(Math.PI/2))%4],sheet=heroSheets[direction],pose=magicCast?"magic":solarActive()?"solar":castTimer>0?"cast":flying?"flight":moving?"walk":"idle",powerProgress=magicProgress();
 let frame=pose==="walk"?1+Math.floor(walkPhase*10)%10:pose==="flight"?11:pose==="cast"?12:0;
 if((pose==="magic"||pose==="solar")&&isReady(powerSheets[direction])){sheet=powerSheets[direction];frame=pose==="solar"?9:window.HelionPowerPose.frame(powerProgress)}else if(pose==="magic"||pose==="solar")frame=12;
 const model=qualityLevel>0&&window.SolarHero?.ready?window.SolarHero.render(matrix,player,pose,walkPhase,vw*renderScale,vh*renderScale,cam,sunlit(),worldTime,runStrength,solarActive(),realm,powerProgress):null;if(canvas.dataset)canvas.dataset.heroRenderer=model?"webgl":"model-sheets";
 if(model){ctx.restore();ctx.drawImage(model,0,0,vw,vh);return}
 if(isReady(sheet)){let dw=height*1.02,dh=height*1.27;ctx.drawImage(sheet,(frame%4)*320,Math.floor(frame/4)*400,320,400,-dw/2,-dh+height*.15,dw,dh)}
 else if(isReady(img))ctx.drawImage(img,-width/2,-height,width,height)
 }else if(isReady(img)){if(entity.hit>0){ctx.filter="brightness(1.65) saturate(.8)"}ctx.drawImage(img,-width/2,-height,width,height);ctx.filter="none"}
 else{ctx.fillStyle=enemy?"#6a4e4b":"#214e55";ctx.fillRect(-width*.22,-height*.76,width*.44,height*.58);ctx.beginPath();ctx.arc(0,-height*.85,height*.12,0,Math.PI*2);ctx.fill();ctx.strokeStyle=enemy?"#fe8468":"#86fff0";ctx.lineWidth=4;ctx.strokeRect(-width*.22,-height*.76,width*.44,height*.58)}
 ctx.restore();
}
function addSprite(p,paint,enemy=false){let y=enemy?0:player.y,foot=pt([p.x,y,p.z]),head=pt([p.x,y+(enemy?2.35:2.08),p.z]);if(!foot||!head||foot.x<-300||foot.x>vw+300||head.y>vh+60||foot.y<0)return;paint.push({kind:"sprite",depth:foot.depth-.06,img:enemy?sprites.enemy:sprites.hero,foot,head,enemy,entity:p,moving:enemy?(!p.dead&&dist(p.x,p.z,player.x,player.z)<13):Math.hypot(player.vx,player.vz)>.2})}
function ringAt(x,y,z,r,tone,spin=0){
 let curve=[];for(let k=0;k<=64;k++){let angle=2*Math.PI*k/64+spin,p=pt([x+Math.cos(angle)*r,y+Math.sin(angle)*r,z]);if(p)curve.push(p)}
 if(curve.length<30)return;
 ctx.save();ctx.strokeStyle=tone;ctx.lineWidth=clamp(110/curve[0].depth,2,7);ctx.shadowColor=tone;ctx.shadowBlur=18;ctx.beginPath();ctx.moveTo(curve[0].x,curve[0].y);for(const p of curve.slice(1))ctx.lineTo(p.x,p.y);ctx.closePath();ctx.stroke();ctx.shadowBlur=0;
 let center=pt([x,y,z]);if(center){let R=clamp(Math.abs(curve[0].x-center.x)+Math.abs(curve[0].y-center.y),8,260);let g=ctx.createRadialGradient(center.x,center.y,0,center.x,center.y,R*1.05);g.addColorStop(0,tone+"55");g.addColorStop(.55,tone+"33");g.addColorStop(1,tone+"00");ctx.fillStyle=g;ctx.fillRect(center.x-R*1.1,center.y-R*1.1,R*2.2,R*2.2)}
 for(let k=0;k<14;k++){let a=k*Math.PI*2/14+spin,p=pt([x+Math.cos(a)*r,y+Math.sin(a)*r,z]);if(p){ctx.fillStyle=tone;ctx.fillRect(p.x-2,p.y-2,4,4)}}
 ctx.restore()
}
function drawPortal(p){
 if(dist(player.x,player.z,p.x,p.z)>70)return;let center=pt([p.x,2.0,p.z]);if(!center)return;ringAt(p.x,2.0,p.z,1.85,p.tone,worldTime*.75);ringAt(p.x,2.0,p.z,1.54,p.tone,-worldTime*.6);
 let txt=pt([p.x,4.3,p.z]);if(txt&&txt.depth<23&&txt.x>50&&txt.x<vw-50&&txt.y>50&&txt.y<vh-40){ctx.save();ctx.font="700 12px system-ui";ctx.textAlign="center";let label=realms[p.destination].name.toUpperCase(),w=ctx.measureText(label).width+14;ctx.fillStyle="#160f2be8";ctx.fillRect(txt.x-w/2,txt.y-20,w,24);ctx.strokeStyle=p.tone;ctx.strokeRect(txt.x-w/2,txt.y-20,w,24);ctx.fillStyle=p.tone;ctx.fillText(label,txt.x,txt.y-4);ctx.restore()}
}
function drawSolarCharge(){
 if(!solarActive())return;
 let p=pt([player.x,player.y+1.45,player.z]);if(!p)return;
 let source=sunScreen||pt([cam[0]+sun[0]*110,cam[1]+sun[1]*110,cam[2]+sun[2]*110]);if(!source)return;
 const {x,y}=source,dx=p.x-x,dy=p.y-y,len=Math.hypot(dx,dy);if(len<2)return;
 ctx.save();ctx.globalCompositeOperation="screen";ctx.lineCap="round";
 // One uninterrupted solar ray, with three concentric brightness layers.
 for(const [width,color] of [[29,"#ff9a302e"],[13,"#ffbf5368"],[5,"#ffda76ee"],[1.5,"#fffce8"]]){
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(p.x,p.y);ctx.stroke();
 }
 for(let i=0;i<15;i++){let t=(worldTime*.78+i/15)%1,px=x+dx*t,py=y+dy*t;ctx.fillStyle=i%3===0?"#fffde6":"#ffc35f";ctx.beginPath();ctx.arc(px,py,1.2+2.1*t,0,Math.PI*2);ctx.fill()}
 let radius=clamp(270/p.depth,16,65),g=ctx.createRadialGradient(p.x,p.y,1,p.x,p.y,radius);g.addColorStop(0,"#ffffe8");g.addColorStop(.19,"#ffce6ca0");g.addColorStop(1,"#ffb32b00");ctx.fillStyle=g;ctx.fillRect(p.x-radius,p.y-radius,radius*2,radius*2);ctx.restore();
}
function sphereEffect(pos,r,alpha=1,hands=null){
 let p=pt(pos);if(!p)return;let rr=clamp((vh*.90/p.depth)*r,10,100);ctx.save();ctx.globalAlpha=alpha;
 const glow=ctx.createRadialGradient(p.x,p.y,rr*.12,p.x,p.y,rr*2.9);glow.addColorStop(0,"#7b2bbd88");glow.addColorStop(.38,"#a65cff77");glow.addColorStop(.65,"#652abe2a");glow.addColorStop(1,"#5c12b900");ctx.fillStyle=glow;ctx.fillRect(p.x-rr*3,p.y-rr*3,rr*6,rr*6);
 if(hands){for(const h of hands){let a=pt(h);if(!a)continue;ctx.strokeStyle="#cf84ff";ctx.shadowColor="#922dff";ctx.shadowBlur=10;ctx.lineWidth=1.7;ctx.beginPath();ctx.moveTo(a.x,a.y);for(let i=1;i<6;i++){let k=i/6;ctx.lineTo(a.x+(p.x-a.x)*k+Math.sin(i*4+worldTime*24)*rr*.15,a.y+(p.y-a.y)*k+Math.cos(i*5-worldTime*22)*rr*.13)}ctx.lineTo(p.x,p.y);ctx.stroke()}}
 ctx.translate(p.x,p.y);ctx.shadowBlur=0;
 const core=ctx.createRadialGradient(-rr*.26,-rr*.25,rr*.03,0,0,rr);
 core.addColorStop(0,"#020107");core.addColorStop(.59,"#100421");core.addColorStop(.78,"#4c086c");core.addColorStop(.93,"#ad43ff");core.addColorStop(1,"#e3b2ff");
 ctx.fillStyle=core;ctx.beginPath();ctx.arc(0,0,rr,0,Math.PI*2);ctx.fill();
 // Rotating electromagnetic arcs and a molten gold corona around the dark core.
 for(let i=0;i<4;i++){ctx.save();ctx.rotate(worldTime*(i%2?2.8:-2.1)+i*1.17);ctx.scale(1,.32+i*.15);ctx.strokeStyle=i%2?"#ffe177":"#bc70ff";ctx.lineWidth=1.3+i*.42;ctx.shadowColor=ctx.strokeStyle;ctx.shadowBlur=8;ctx.beginPath();ctx.arc(0,0,rr*(1.04+i*.12),i*.80,i*.80+Math.PI*(1.15+i*.12));ctx.stroke();ctx.restore()}
 for(let i=0;i<22;i++){let a=i*2.39996+worldTime*(i%2?2.3:-1.1),rad=rr*(1.05+((i*.173-worldTime*.79)%1+1)%1*.98),xx=Math.cos(a)*rad,yy=Math.sin(a)*rad*.79;ctx.fillStyle=i%3===0?"#ffdf65":"#bc73ff";ctx.beginPath();ctx.arc(xx,yy,1+(i%3)*.36,0,Math.PI*2);ctx.fill()}
 ctx.restore();
}
function drawMagic(){
 if(magicCast&&!magicCast.launched){let p=magicProgress(),pose=window.HelionPowerPose.sample("magic",p),growth=clamp((p-.12)/.35,0,1);if(growth>0)sphereEffect(localWorld(pose.center),pose.radius*(.32+.68*growth),Math.min(1,growth*2),pose.arms.map(a=>localWorld(a.hand)))}
 if(magicOrb){let o=magicOrb,p=o.p;for(let i=4;i>0;i--){let t=clamp(o.elapsed/o.duration-i*.075,0,1),q=o.start.map((x,k)=>x+(o.end[k]-x)*t);q[1]+=.22*Math.sin(t*Math.PI);sphereEffect(q,.22*(1-i*.12),.10+i*.025)}sphereEffect(p,.27,1)}
}
function effects(){
 for(const lamp of lamps){let p=pt([lamp.x,lamp.y,lamp.z]);if(!p||p.x<0||p.x>vw||p.y<0||p.y>vh)continue;let r=clamp(45/p.depth,2,19);let g=ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,r*2);g.addColorStop(0,"#ffe7b0a9");g.addColorStop(1,"#ffe8a900");ctx.fillStyle=g;ctx.fillRect(p.x-r*2,p.y-r*2,r*4,r*4)}
 for(const f of fx){let a=f.life/f.max;ctx.save();ctx.globalAlpha=a;
 if(f.type==="spell"){let r=1.0+5*(1-a),points=[];for(let k=0;k<=60;k++){let theta=k*Math.PI*2/60,p=pt([f.p[0]+Math.cos(theta)*r,.15,f.p[2]+Math.sin(theta)*r]);if(p)points.push(p)}if(points.length>10){ctx.strokeStyle=f.color;ctx.lineWidth=4;ctx.shadowColor=f.color;ctx.shadowBlur=18;ctx.beginPath();ctx.moveTo(points[0].x,points[0].y);for(let p of points.slice(1))ctx.lineTo(p.x,p.y);ctx.closePath();ctx.stroke();ctx.shadowBlur=0;}}else if(f.type==="beam"){let p=pt(f.start),q=pt(f.end);if(p&&q){ctx.strokeStyle=f.color;ctx.shadowColor=f.color;ctx.shadowBlur=20;ctx.lineWidth=4+7*a;ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(q.x,q.y);ctx.stroke();ctx.shadowBlur=0;ctx.strokeStyle="#ffffff";ctx.lineWidth=1.5;ctx.stroke()}}
 else{let p=pt(f.p);if(p){let radius=clamp(190/p.depth,6,42)*(1-a+.3);ctx.strokeStyle=f.color;ctx.shadowColor=f.color;ctx.shadowBlur=14;ctx.lineWidth=2;ctx.beginPath();ctx.arc(p.x,p.y,radius,0,Math.PI*2);ctx.stroke();let glow=ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,radius*1.8);glow.addColorStop(0,f.color+"aa");glow.addColorStop(1,f.color+"00");ctx.fillStyle=glow;ctx.fillRect(p.x-radius*1.8,p.y-radius*1.8,radius*3.6,radius*3.6);for(let i=0;i<10;i++){let angle=i*.628+f.seed*6;ctx.fillStyle=f.color;ctx.fillRect(p.x+Math.cos(angle)*radius*1.45,p.y+Math.sin(angle)*radius*1.45,3,3)}}}
 ctx.restore()}
}
const world=$("worldLabels");let worldLabels=[],enemyLabels=[];
function rebuildLabels(){
 world.replaceChildren();worldLabels=districts.map(d=>{let div=document.createElement("div");div.className="worldLabel";div.style.setProperty("--tone",d.tone);div.hidden=true;div.innerHTML="<span></span><small></small>";world.append(div);return div});
 enemyLabels=enemies.map(e=>{let n=document.createElement("div");n.className="enemyLabel";n.hidden=true;n.innerHTML="<span>"+(realm==="solar"?"SUN WARDEN":realm==="astral"?"RIFT WARDEN":"SENTINEL")+"</span><i><b></b></i>";world.append(n);return n})
}
rebuildLabels();
function updateLabels(){
 let selectedEnemy=targetEnemy(),used=[];
 // HUD is not part of the world; avoid drawing labels over it.
 const hudRect=$("mapPanel").hidden?null:$("mapPanel").getBoundingClientRect(), objectiveRect=document.querySelector(".objective").getBoundingClientRect();
 districts.forEach((d,i)=>{let p=pt([d.x,5.5,d.z-.3]),l=worldLabels[i];if(!p||p.x<70||p.x>vw-70||p.y<75||p.y>vh-110||dist(player.x,player.z,d.x,d.z)>49){l.hidden=true;return}let rect=[p.x-78,p.y-36,p.x+78,p.y];let overlap=used.some(q=>rect[0]<q[2]&&rect[2]>q[0]&&rect[1]<q[3]+5&&rect[3]>q[1]-5);let blocked=(hudRect&&rect[0]<hudRect.right&&rect[2]>hudRect.left&&rect[1]<hudRect.bottom&&rect[3]>hudRect.top)||(rect[0]<objectiveRect.right&&rect[2]>objectiveRect.left&&rect[1]<objectiveRect.bottom&&rect[3]>objectiveRect.top);
 l.hidden=!!(overlap||blocked);if(!l.hidden){used.push(rect);l.style.left=p.x+"px";l.style.top=p.y+"px";l.querySelector("span").textContent=d.name;l.querySelector("small").textContent=seen.has(d.id)?"INTEL RECOVERED":canEnter(d)?"GATE OPEN":"LOCKED · "+enemyCount(d)+" GUARDS"}});
 enemies.forEach((e,i)=>{let l=enemyLabels[i],p=pt([e.x,2.4,e.z]);if(!l)return;l.hidden=e.dead||!p||p.x<30||p.x>vw-30||p.y<80||p.y>vh-75||dist(e.x,e.z,player.x,player.z)>28;if(!l.hidden){l.style.left=p.x+"px";l.style.top=p.y+"px";l.querySelector("i b").style.width=e.hp+"%";l.classList.toggle("current",e===selectedEnemy)}});
}
function minimap(){
 let w=$("minimap").width,h=$("minimap").height,c=mapCtx;c.clearRect(0,0,w,h);c.fillStyle="#09151f";c.fillRect(0,0,w,h);let mx=x=>w/2+x*4.7,my=z=>h-24+(z-7)*2.15;c.strokeStyle="#263a48";c.lineWidth=.6;
 for(let x=-25;x<=25;x+=5){c.beginPath();c.moveTo(mx(x),0);c.lineTo(mx(x),h);c.stroke()}for(let z=-50;z<30;z+=8){c.beginPath();c.moveTo(0,my(z));c.lineTo(w,my(z));c.stroke()}
 c.fillStyle="#243846";c.fillRect(mx(-6),0,12*4.7,h);for(const d of districts){c.fillStyle=canEnter(d)?"#70e7c2":"#b26255";c.fillRect(mx(d.x)-12,my(d.z)-8,24,16);c.strokeStyle=d===selected?"#f5d891":"#617582";c.strokeRect(mx(d.x)-13,my(d.z)-9,26,18)}
 for(const p of portals){c.strokeStyle=p.tone;c.lineWidth=2;c.beginPath();c.arc(mx(p.x),my(p.z),5,0,Math.PI*2);c.stroke()}
 for(const e of enemies){if(e.dead)continue;c.fillStyle="#ff9a79";c.beginPath();c.arc(mx(e.x),my(e.z),2.5,0,7);c.fill()}
 c.save();c.translate(mx(player.x),my(player.z));c.rotate(yaw);c.fillStyle="#8ff9e0";c.shadowBlur=6;c.shadowColor="#70ffd7";c.beginPath();c.moveTo(0,-7);c.lineTo(-5,5);c.lineTo(5,5);c.closePath();c.fill();c.restore();
}
function avoidBuildings(nx,nz,y){for(const b of colliders){if(y<b.height+.8&&Math.abs(nx-b.x)<b.halfX+.35&&Math.abs(nz-b.z)<b.halfZ+.35)return true}return false}
function clearRoute(x,z,a,b){let len=dist(x,z,a,b);for(let i=1;i<=Math.ceil(len/.8);i++){let t=Math.min(1,i*.8/Math.max(.01,len));if(avoidBuildings(x+(a-x)*t,z+(b-z)*t,player.y))return false}return true}
function simulate(dt){
 worldTime+=dt;attackCooldown=Math.max(0,attackCooldown-dt);magicCooldown=Math.max(0,magicCooldown-dt);castTimer=Math.max(0,castTimer-dt);portalCooldown=Math.max(0,portalCooldown-dt);
 if(transitionUntil>worldTime)return;if(!$("realmTransition").hidden)$("realmTransition").hidden=true;
 updateMagic(dt);
 let regen=sunlit()?(solarActive()?(realm==="solar"?36:28):(realm==="solar"?13:10)):6;player.energy=clamp(player.energy+dt*regen,0,100);

if(player.hp<100&&worldTime-lastDamage>4)player.hp=Math.min(100,player.hp+dt*9);
 if(attackHold)attack();
 if(respawnWait>0){respawnWait-=dt;if(respawnWait<=0){player.hp=100;player.energy=100;player.x=0;player.z=selected.z+14;player.y=0;flying=false;player.vx=player.vz=0;lastDamage=worldTime;for(const e of enemies)if(!e.dead){e.x=e.homeX;e.z=e.homeZ;e.cooldown=2}travel=travel||respawnRoute||(canEnter(selected)?selected:null);respawnRoute=null;notify("Recharged. Continue your mission.")}return}
 let sx=(keys.has("d")?1:0)-(keys.has("a")?1:0)+joy.x,sy=(keys.has("w")?1:0)-(keys.has("s")?1:0)-joy.y,m=Math.hypot(sx,sy);if(m>1){sx/=m;sy/=m}
 let fx0=Math.sin(yaw),fz0=-Math.cos(yaw),rx=Math.cos(yaw),rz=Math.sin(yaw),dx=rx*sx+fx0*sy,dz=rz*sx+fz0*sy;
 let route=!!travel&&!magicCast;
 if(travel&&!magicCast){let alive=travel.portal?[]:enemies.filter(e=>e.district===travel&&!e.dead);let goal=travel.portal?{x:travel.x,z:travel.z}:alive.length?alive.reduce((a,b)=>dist(player.x,player.z,a.x,a.z)<dist(player.x,player.z,b.x,b.z)?a:b):{x:travel.x,z:travel.z+.9};let distance=dist(player.x,player.z,goal.x,goal.z);
  if(distance<(alive.length?5.7:1)){let isPortal=travel.portal;travel=null;dx=dz=0;notify(isPortal?"Entering dimension portal.":alive.length?"Sentinels in range. Hold ATTACK or press F.":"Gate reached.",3)}else{let tx=goal.x,tz=goal.z;if(!clearRoute(player.x,player.z,tx,tz)){if(Math.abs(player.x)>1.15){tx=0;tz=player.z}else{tx=0;tz=goal.z}}let dd=Math.max(.01,dist(player.x,player.z,tx,tz));dx=(tx-player.x)/dd;dz=(tz-player.z)/dd;let desired=Math.atan2(dx,-dz),diff=Math.atan2(Math.sin(desired-yaw),Math.cos(desired-yaw));yaw+=diff*Math.min(1,dt*3.5)}
 }
 if(magicCast||solarActive()){dx=dz=0;player.vx=player.vz=0}
 let boostNow=(boost||keys.has("shift"))&&player.energy>4&&Math.hypot(dx,dz)>.1;let speed=route?7.8:(flying?12:2.65)*(boostNow?(flying?1.85:2.30):1);
 runStrength+=((boostNow||route?1:0)-runStrength)*(1-Math.exp(-dt*9));
 if(boostNow)player.energy=Math.max(0,player.energy-dt*13);
 let movingInput=Math.hypot(dx,dz)>.055,a=1-Math.exp(-dt*(movingInput?15:22));player.vx+=(dx*speed-player.vx)*a;player.vz+=(dz*speed-player.vz)*a;let velocity=Math.hypot(player.vx,player.vz);if(velocity>.15){let targetHeading=Math.atan2(player.vx,player.vz),diff=Math.atan2(Math.sin(targetHeading-player.heading),Math.cos(targetHeading-player.heading));player.heading+=diff*(1-Math.exp(-dt*17));walkPhase+=dt*clamp(velocity/(1.45+runStrength*.85),.08,3.2);if(!flying){stepClock+=dt*velocity;if(stepClock>1.42){stepClock%=1.42;footPulse=1;if(boostNow&&fx.length<70)fx.push({type:"dust",p:[player.x,.04,player.z],life:.32,max:.32,color:"#d4c0a1",seed:Math.random()})}}}else{player.vx=player.vz=0}footPulse=Math.max(0,footPulse-dt*5);
 player.y+=((flying?4.6:0)-player.y)*(1-Math.exp(-dt*(flying?4.5:6.5)));
 let nx=clamp(player.x+player.vx*dt,-17.7,17.7),nz=clamp(player.z+player.vz*dt,-48,25);
 if(!avoidBuildings(nx,player.z,player.y))player.x=nx;else player.vx=0;
 if(!avoidBuildings(player.x,nz,player.y))player.z=nz;else player.vz=0;
 for(const e of enemies){
  e.hit=Math.max(0,e.hit-dt);if(e.dead){e.dying=Math.max(0,e.dying-dt);continue}
  let distance=dist(e.x,e.z,player.x,player.z);e.cooldown-=dt;
  if(distance<12.5){let k=Math.max(.01,distance);if(distance>2.6){let speed=1.75;let x=e.x+(player.x-e.x)/k*speed*dt,z=e.z+(player.z-e.z)/k*speed*dt;if(!avoidBuildings(x,z,0)){e.x=x;e.z=z}}if(distance<(flying?7.7:3.2)&&e.cooldown<=0){hitPlayer(e);e.cooldown=2.1+Math.random()*.5}}
  else if(dist(e.x,e.z,e.homeX,e.homeZ)>.25){let k=dist(e.x,e.z,e.homeX,e.homeZ);e.x+=(e.homeX-e.x)/k*dt;e.z+=(e.homeZ-e.z)/k*dt}
 }
 for(const d of districts){if(canEnter(d)){d.gateAnim=Math.min(1,(d.gateAnim||0)+dt*1.6);let inside=player.y<1&&dist(player.x,player.z,d.x,d.z+.9)<1.8;if(inside&&!d.inside){d.inside=true;if(!seen.has(d.id))openIntel(d);else reOpen(d)}else if(!inside)d.inside=false;}}
 for(let p of portals){if(portalCooldown<=0&&player.y<1.4&&dist(player.x,player.z,p.x,p.z)<1.55){shiftRealm(p.destination);break}}
 fx=fx.filter(f=>{f.life-=dt;return f.life>0});
 if(worldTime>toastUntil&&seen.size<allDistricts.length){ui.toast.textContent=districts.every(d=>seen.has(d.id))?"World cleared — open the map to visit another dimension.":canEnter(selected)?"Gate open — reach the entrance to reveal the information.":"Move toward a district and defeat its guards."}
}
function render(){
 vw=canvas.clientWidth;vh=canvas.clientHeight;if(!vw||!vh)return;
 let q=qualityPresets[qualityLevel],dpr=renderScale=Math.max(.5,Math.min(devicePixelRatio||1,q.dpr,Math.sqrt(q.pixelCap/(vw*vh))));
 let width=Math.round(vw*dpr),height=Math.round(vh*dpr);if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height}
 ctx.setTransform(dpr,0,0,dpr,0,0);
 magicCamera+=((magicCast?1:0)-magicCamera)*(1-Math.exp(-renderDt*7));
 solarCamera+=((solarActive()?1:0)-solarCamera)*(1-Math.exp(-renderDt*7));
 let cinematicYaw=-player.heading-.73,delta=Math.atan2(Math.sin(cinematicYaw-yaw),Math.cos(cinematicYaw-yaw)),viewYaw=yaw+delta*magicCamera;let sunYaw=Math.atan2(sun[0],-sun[2]);viewYaw+=Math.atan2(Math.sin(sunYaw-viewYaw),Math.cos(sunYaw-viewYaw))*solarCamera;let cameraPitch=pitch*(1-solarCamera);
 let cameraDistance=zoom+runStrength*1.0+(vw<700?1.0:0)-magicCamera*1.1,forward=[Math.sin(viewYaw),-Math.cos(viewYaw)],right=[Math.cos(viewYaw),Math.sin(viewYaw)],shoulder=.48*(1-magicCamera),desired=[player.x-forward[0]*cameraDistance+right[0]*shoulder,player.y+2.40+cameraPitch*3.4,player.z-forward[1]*cameraDistance+right[1]*shoulder],aim=[player.x+forward[0]*2.4*(1-magicCamera)+right[0]*shoulder,player.y+1.45+cameraPitch*6,player.z+forward[1]*2.4*(1-magicCamera)+right[1]*shoulder];
 // Camera moves inwards around architecture rather than through it.
 for(let t=1;t>.24;t-=.1){let cx=player.x+(desired[0]-player.x)*t,cz=player.z+(desired[2]-player.z)*t;if(!avoidBuildings(cx,cz,desired[1])){desired[0]=cx;desired[2]=cz;break}}
 let follow=1-Math.exp(-renderDt*13);for(let i=0;i<3;i++){cam[i]+=(desired[i]-cam[i])*follow;look[i]+=(aim[i]-look[i])*follow}
 matrix=mult(perspective(((vw<700?69:58)+runStrength*7)*Math.PI/180,vw/vh,.15,160),view(cam,look));
 sky();
 let roadLayer=realm==="city"&&window.RoadSurface?.ready?window.RoadSurface.render(matrix,vw*Math.min(dpr,1.35),vh*Math.min(dpr,1.35),cam,true,q.road):null;if(canvas.dataset)canvas.dataset.roadRenderer=roadLayer?window.RoadSurface.mode:"canvas";const projKey=sceneryRevision+"|"+qualityLevel+"|"+vw+"|"+vh+"|"+!!roadLayer+"|"+matrix.map(x=>Math.round(x*4000)).join(",");
 if(projKey!==staticProjectionKey){staticProjection=[];for(const f of staticFaces)if(!roadLayer||!f.avenue)collectFace(f,staticProjection);staticProjectionKey=projKey}
 let paint=staticProjection.slice();if(roadLayer)paint.push({kind:"road",depth:4833,layer:roadLayer});for(const d of districts)for(const f of gateGeometry(d))collectFace(f,paint);
 for(const e of enemies)if(!e.dead||e.dying>0)addSprite(e,paint,true);
 addSprite(player,paint,false);for(const portal of portals){let p=pt([portal.x,2,portal.z]);if(p)paint.push({kind:"portal",depth:p.depth,portal})}
 paint.sort((a,b)=>b.depth-a.depth);
 for(const item of paint){if(item.kind==="poly")drawFace(item);else if(item.kind==="road")ctx.drawImage(item.layer,0,0,vw,vh);else if(item.kind==="portal")drawPortal(item.portal);else spriteDraw(item)}
 drawSolarCharge();drawMagic();effects();if(qualityLevel>0)atmosphericFX();
 if(worldTime-lastLabels>=.05||frameIndex===0){updateLabels();lastLabels=worldTime}
 if(worldTime-lastHud>=.12||frameIndex===0){updateUI();if(!ui.map.hidden)minimap();lastHud=worldTime}
}
function loop(ms){
 if(document.hidden){last=0;perfStart=perfFrames=perfCost=0;requestAnimationFrame(loop);return}
 let started=performance.now(),dt=last?clamp((ms-last)/1000,.001,.25):.016;last=ms;renderDt=clamp(dt,.001,.06);if(!paused){while(dt>.07&&!paused){simulate(.07);dt-=.07}if(!paused&&dt>0)simulate(dt)}frameIndex++;render();samplePerformance(ms,performance.now()-started);requestAnimationFrame(loop)
}
updateUI();notify("F-HELION online. Move, fight, absorb sunlight and explore all three dimensions.",6);requestAnimationFrame(loop);
