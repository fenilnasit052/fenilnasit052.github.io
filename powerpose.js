/* Shared analytic two-bone arm animation used for model and effect positions. */
(()=>{
const sub=(a,b)=>a.map((x,i)=>x-b[i]),add=(a,b)=>a.map((x,i)=>x+b[i]),mul=(a,s)=>a.map(x=>x*s),dot=(a,b)=>a.reduce((t,x,i)=>t+x*b[i],0),unit=a=>mul(a,1/(Math.hypot(...a)||1)),mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t),smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};
const frames=[0,.14,.28,.42,.56,.70,.84,.94,1];
function sample(kind,p=0){
 const arms=[-1,1].map(s=>{
 let S=[s*.25,1.49,-.013],E=[s*.317,1.20,-.006],H=[s*.362,.935,-.007],spread=[s*.46,1.26,.30],cup=[s*.19,1.36,.43],launch=[s*(s===1?.10:.34),1.42,s===1?.54:.26];
 let T=kind==="solar"?[s*.37,1.40,.32]:p<.25?mix(H,spread,smooth(p/.25)):p<.55?mix(spread,cup,smooth((p-.25)/.30)):p<.79?cup:p<.91?mix(cup,launch,smooth((p-.79)/.12)):mix(launch,H,smooth((p-.91)/.09));
 let L1=Math.hypot(...sub(E,S)),L2=Math.hypot(...sub(H,E)),u=unit(sub(T,S)),D=Math.max(.10,Math.min(L1+L2-.008,Math.hypot(...sub(T,S))));T=add(S,mul(u,D));let a=(L1*L1-L2*L2+D*D)/(2*D),b=Math.sqrt(Math.max(0,L1*L1-a*a)),pole=[s,-.5,.18],perp=unit(sub(pole,mul(u,dot(pole,u)))),elbow=add(add(S,mul(u,a)),mul(perp,b));
 return {s,S,E,H,elbow,hand:T};
 });
 return {arms,center:mul(add(arms[0].hand,arms[1].hand),.5),radius:.17+.035*Math.sin(p*Math.PI)};
}
window.HelionPowerPose={sample,frames,frame:p=>frames.reduce((b,x,i)=>Math.abs(x-p)<Math.abs(frames[b]-p)?i:b,0)};
})();
