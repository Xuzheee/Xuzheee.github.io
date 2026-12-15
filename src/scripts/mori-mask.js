// A faceted, articulated Mori helmet. Coordinates are in the mask's local space.
export function makeFace(canvas) {
const ctx=canvas.getContext('2d'), shapes=[];
const K='#17151a',L='#2e292d',S='#56484c',W='#fffaeb',I='#f1e6d4',G='#c6b8a9',D='#8c7e7c',R='#f7422b',B='#a51b1c',H='#ff7951';
const optics={
 halo:'eye-halo',rim:'eye-rim',lens:'eye-lens',facet:'eye-facet',
 prism:'eye-prism',core:'eye-core',flare:'eye-flare'
};
const angle = -.265;
// Keep decals on their parent plates. Sorting individual faces by average
// depth used to flip the eye trim over the brow as the pointer moved.
let layer=0;
const face=(points,fill,part=0,stroke=1)=>shapes.push({points,fill,part,stroke,layer});
// Local coordinates on a four-sided plate. Rivets, bevels and recessed
// vents then share the same perspective as the plate at every angle.
const surface=([a,b,c,d])=>(u,v)=>a.map((_,i)=>
 (a[i]*(1-u)+b[i]*u)*(1-v)+(d[i]*(1-u)+c[i]*u)*v
);
const panel=(p,c,part,depth=12,side=L)=>{
 for(let i=0;i<p.length;i++){
  const a=p[i],b=p[(i+1)%p.length];
  if(!a[0]&&!b[0])continue;
  face([a,b,[b[0],b[1],b[2]-depth],[a[0],a[1],a[2]-depth]],side,part,.68);
 }
 face(p,c,part,1.24);
};
for(let sign of [-1,1]){
 const mirror=pts=>pts.map(([x,y,z])=>[x*sign,y,z]);
 const plate=(pts,c,part=0,thick=10,side=L)=>panel(mirror(pts),c,part*sign,thick,side);
 const f=(pts,c,part=0,stroke=.8)=>face(mirror(pts),c,part*sign,stroke);
 const near=sign>0;
 const inset=(map,points,color,width=0)=>f(points.map(([u,v])=>map(u,v)),color,1,width);
 const rivet=(point,size)=>{
  const ring=(radius,shift,fill)=>f(Array.from({length:6},(_,i)=>{
   const phase=i*Math.PI/3;
   return [point[0]+radius*Math.cos(phase),point[1]+radius*Math.sin(phase)+shift,point[2]];
  }),fill,1,0);
  ring(size*1.2,.6,'#fff6e5');
  ring(size,0,'#564c4a');
  ring(size*.52,-.15,'#b6a59c');
 };
 // A rear socket, cheek hinges and a segmented dark under-mask.
 layer=0;
 plate([[0,-81,-12],[55,-93,-22],[96,-72,-36],[112,22,-25],[75,99,-24],[0,124,-6]],K,0,44);
 plate([[92,-80,-26],[125,-52,-51],[124,52,-49],[93,77,-40],[85,4,-6]],S,1,28,K);
 plate([[94,-55,-10],[125,-40,-42],[128,18,-44],[103,58,-28]],K,1,10);
 for(let j=0;j<3;j++)f([[111,4+j*9,-11],[125,-1+j*9,-32],[125,2+j*9,-32],[111,8+j*9,-11]],j===0?R:G,1,0);
 plate([[0,-44,43],[78,-59,26],[99,5,24],[53,84,26],[0,114,45]],K);
 f([[0,-32,44],[88,-45,29],[85,16,32],[0,21,61]],L);
 layer=1;
 plate([[0,9,60],[47,28,47],[45,87,36],[0,122,53]],sign===1?L:S,0,12,K);
 f([[0,30,66],[25,40,57],[22,88,52],[0,114,59]],sign===1?K:L);
 for(let j=0;j<3;j++){
  const y=44+j*10;
  f([[5,y,69],[22,y+5,60],[22,y+9,60],[5,y+4,69]],'#0d0d12',0,.35);
  f([[5,y+4,69],[22,y+9,60],[22,y+10,60],[5,y+5,69]],near?'#40343a':'#695956',0,0);
 }
 plate([[0,83,71],[16,77,67],[19,110,61],[0,123,62]],sign===1?B:R,0,8);
 f([[0,83,72],[16,77,68],[14,84,67],[0,90,72]],H,0,0);
 f([[0,118,63],[18,106,62],[19,110,61],[0,123,62]],near?'#66181c':'#c22b20',0,0);
 f([[0,83,72],[16,77,68],[14,79,68],[0,85,72]],near?'#ff784f':'#ffcd90',0,0);
 // Two offset armour blades and the swept-back tips of the M.
 layer=2;
 plate([[100,-99,-3],[132,-146,-28],[130,-98,-20],[111,-72,7]],K,2,10,S);
 f([[102,-96,0],[126,-129,-21],[125,-119,-18],[106,-91,0]],D,2,.6);
 plate([[75,-63,1],[128,-143,-29],[125,-13,-5],[97,39,2]],R,2,22,B);
 f([[128,-143,-29],[125,-13,-5],[97,39,2],[118,-16,-5]],near?'#a51d21':'#c5281f',2,0);
 f([[75,-63,1],[128,-143,-29],[123,-130,-23],[85,-67,1]],'#ff8251',2,0);
 f([[112,-95,-10],[126,-107,-22],[126,-103,-21],[112,-91,-9]],'#63151d',2,0);
 plate([[60,-68,38],[102,-122,4],[98,-63,21],[74,-32,51]],I,2,9,D);
 plate([[0,-64,58],[47,-98,28],[78,-91,17],[80,-45,43],[0,-8,78]],sign===1?B:R,0,20);
 f([[0,-64,60],[46,-98,30],[32,-68,56],[0,-42,71]],sign===1?R:H);
 f([[0,-64,60],[46,-98,30],[42,-92,36],[0,-61,61]],near?H:'#ffc381',0,0);
 f([[48,-97,28],[77,-90,17],[71,-87,20],[46,-94,30]],near?'#e2462b':'#ff9a64',0,0);
 plate([[0,-60,64],[21,-76,57],[16,-42,72],[0,-29,80]],sign===1?I:W,0,6,D);
 f([[0,-60,64],[21,-76,57],[19,-70,60],[0,-56,66]],near?G:'#eee2cb',0,0);
 f([[0,-56,66],[19,-70,60],[18,-68,61],[0,-54,67]],'#fffdf4',0,0);
 // Side cheek block, a bright bevel, slot and secondary fill.
 layer=3;
 plate([[70,-20,46],[112,-55,18],[119,66,16],[72,103,35],[57,47,54]],sign===1?G:I,1,16,S);
 const cover=[[72,55,55],[104,35,38],[110,62,35],[76,93,46]];
 const at=surface(cover);
 f(cover,near?I:W,1,.7);
 inset(at,[[0,0],[1,0],[.97,.09],[.08,.09]],'#fffdf2');
 inset(at,[[1,0],[1,1],[0,1],[.08,.88],[.92,.88]],near?'#ad9b90':'#decebc');
 inset(at,[[0,0],[.08,.09],[.08,.88],[0,1]],near?'#cdbcae':'#e4d6c2');
 f([[105,-17,33],[113,-28,23],[117,63,21],[109,57,34]],D,1,.6);
 f([[104,-13,35],[106,-16,34],[109,34,35],[107,37,37]],I,1,0);
 f([[61,33,60],[83,24,51],[73,88,48],[66,69,55]],L,1);
 plate([[31,36,62],[82,13,52],[67,85,58],[31,108,58],[48,54,68]],sign===1?I:W,1,10,G);
 f([[48,54,69],[82,13,53],[67,85,59],[31,108,59]],sign===1?G:I,1,.6);
 const jaw=surface([[48,54,69],[82,13,53],[67,85,59],[31,108,59]]);
 inset(jaw,[[0,0],[.13,.02],[.12,.76],[0,1]],near?'#f3ebdc':'#fffdf3');
 inset(jaw,[[.13,.82],[.69,.82],[.84,.68],[1,.68],[1,1],[0,1]],near?'#a3978e':'#d9cbb8');
 inset(jaw,[[.13,.82],[.69,.82],[.84,.68],[1,.68],[1,.7],[.86,.7],[.7,.846],[.13,.846]],'#fef4df');
 f([[53,61,70],[75,36,60],[71,54,64],[54,69,70]],R,1,.5);
 f([[53,61,70],[75,36,60],[74,40,61],[54,64,70]],near?B:'#ff8d57',1,0);
 // Machined intake slots and locking pins.
 for(const y of [.23,.455]){
  inset(at,[[.19,y],[.83,y],[.83,y+.135],[.19,y+.135]],'#fffaea');
  inset(at,[[.19,y],[.83,y],[.79,y+.108],[.19,y+.108]],'#15131a',.25);
  inset(at,[[.19,y],[.83,y],[.80,y+.04],[.21,y+.04]],'#625851');
 }
 for(const u of [.2,.33,.46]) inset(at,[[u,.68],[u+.076,.68],[u+.047,.765],[u-.029,.765]],u===.2?R:B);
 rivet(at(.79,.73),1.34);
 // Two narrow emitters recessed in a single dark optical housing.
 layer=4;
 f([[1,9,83],[81,-18,65],[76,13,69],[30,33,81],[16,31,82]],optics.halo,0,0);
 f([[3,12,83],[78,-14,66],[72,11,70],[30,30,81],[18,29,82]],optics.rim,0,.7);
 f([[4,13,84],[76,-11,67],[65,7,73],[30,24,83],[19,24,83]],optics.lens,0,0);
 f([[7,14,85],[71,-8,71],[57,6,77],[29,21,84],[20,20,84]],optics.prism,0,0);
 f([[7,14,85],[28,17,85],[49,7,79],[28,20,85],[17,18,85]],optics.facet,0,0);
 f([[9,14,85],[65,-5,74],[51,6,78],[28,18,85]],optics.core,0,0);
 f([[22,13,85],[41,7,81],[36,10,82],[22,14.5,85]],optics.flare,0,0);
}
// Build the glass, brow armour and return edges across the centre as single
// folded sheets. No seam, extruded bridge or separate eyebrow inserts.
const span=(half)=>[...half,...half.slice().reverse().map(([x,y,z])=>[-x,y,z])];
layer=3.5;
panel(span([[13,-12,82],[89,-37,58],[85,18,58],[28,43,74],[13,43,78]]),'#121117',0,9);
face(span([[13,39,78],[28,39,75],[85,14,59],[85,18,58],[28,43,74],[13,43,78]]),'#403942',0,0);
face(span([[7,3,83],[81,-20,66],[78,-17,67],[7,6,83]]),'#43353a',0,0);
layer=5;
const brow=[[6,-30,86],[74,-82,62],[83,-45,59],[91,-52,54],[95,-85,47],[117,-111,21],[109,-8,49],[86,7,60],[82,-22,63],[10,2,86]];
panel(span(brow),W,3,10,D);
face([[0,-30,86],...brow,[0,2,86]],I,3,0);
face(span([[6,-30,86],[74,-82,62],[71,-74,64],[6,-24,87]]),'#fffdf6',3,0);
face(span([[10,-2,86],[82,-26,63],[82,-22,63],[10,2,86]]),'#bbada5',3,0);
face(span(brow),null,3,1.2);
for(const sign of [-1,1]){
 const edge=(pts,shade,width=0)=>face(pts.map(([x,y,z])=>[sign*x,y,z]),shade,3,width);
 edge([[86,7,60],[105,-18,55],[117,-111,21],[109,-8,49]],sign===1?D:G,.5);
 edge([[95,-85,47],[117,-111,21],[114,-102,27],[95,-79,48]],'#fffef6');
 edge([[91,-39,63],[98,-50,57],[98,-34,57],[91,-26,64]],B,.4);
 edge([[91,-39,63],[97,-47,57],[97,-36,57],[91,-29,64]],R);
 edge([[91,-39,63],[97,-47,57],[97,-44,57],[91,-36,64]],H);
 edge([[99,-56,56],[101,-59,54],[104,-86,37],[102,-83,39]],sign>0?G:I);
}
shapes.sort((a,b)=>a.layer-b.layer);
const finish=new Map();
const eyeLevels=32;
const eyeColors={
 rim:['#2b1e27','#77151b','#b92223'],
 lens:['#301d27','#f63825','#ff562b'],
 prism:['#251e26','#ffad57','#ff9941'],
 facet:['#632b31','#b72d20','#ffbe61'],
 glowOuter:['#262128','#ffb573','#ff8640'],
 glowInner:['#2c222a','#fff8d7','#fffff3'],
 glowPeak:['#35272e','#fffef8','#ffffff'],
 glowTail:['#2e232a','#ffe4c6','#fffde9'],
 glowEnd:['#241d25','#ffba76','#ff9b43']
};
const palette=Object.fromEntries(Object.entries(eyeColors).map(([name,colors])=>{
 const stops=colors.map(color=>[1,3,5].map(index=>parseInt(color.slice(index,index+2),16)));
 const ramp=Array.from({length:eyeLevels*2+1},(_,index)=>{
  const high=index>=eyeLevels;
  const start=stops[high?1:0],end=stops[high?2:1],mix=(index-(high?eyeLevels:0))/eyeLevels;
  return `rgb(${start.map((value,i)=>Math.round(value+(end[i]-value)*mix)).join(' ')})`;
 });
 return [name,ramp];
}));
const lensSpill=palette.rim.map((_,index)=>{
 const light=index/eyeLevels;
 return `rgb(255 68 34 / ${(.09*Math.min(1,light)+.23*Math.max(0,light-1)).toFixed(3)})`;
});
const innerFlare=palette.rim.map((_,index)=>
 `rgb(255 255 250 / ${Math.max(0,index/eyeLevels-1).toFixed(3)})`
);
// A compact light for each optical strip, reused as the head turns.
// Draw the soft halo only at ignition and at the peaks of the two pulses.
const flare=document.createElement('canvas');
flare.width=256;flare.height=128;
const lamp=flare.getContext('2d');
lamp.translate(128,64);
const aura=lamp.createRadialGradient(0,0,0,0,0,64);
aura.addColorStop(0,'#ffb257');
aura.addColorStop(.4,'#ff401eb3');
aura.addColorStop(1,'#ff240000');
lamp.scale(2,1);
lamp.fillStyle=aura;
lamp.fillRect(-64,-64,128,128);
lamp.scale(1,.17);
lamp.fillStyle='#fff6bc';
lamp.beginPath();
lamp.moveTo(-62,0);lamp.lineTo(-4,-38);lamp.lineTo(62,0);lamp.lineTo(4,38);
lamp.fill();
function coat(material,x,y,dx,dy,stops){
 const gradient=ctx.createLinearGradient(x,y,x+dx,y+dy);
 for(const [stop,color] of stops) gradient.addColorStop(stop,color);
 finish.set(material,gradient);
}
return (t,ax=0,ay=0,light=1,power=0)=>{
 const w=canvas.width,h=canvas.height;
 ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,w,h);
 // Centre the projected silhouette over the disk despite the three-quarter view.
 ctx.translate(w*.488,h*.532+Math.sin(t*1.3)*w*.006);
 ctx.scale(w/341,w/341);
 const yaw=angle+ax*(.245+.055*power)+Math.sin(t*.72)*.025,tilt=.042+ay*.115+Math.sin(t*.93)*.017;
 const c=Math.cos(yaw),s=Math.sin(yaw),q=Math.cos(tilt),r=Math.sin(tilt);
 // Reflections move with the camera, independently of the panel lines.
 const glint=54-yaw*146-power*62;
 coat(W,-148,-92,138,168,[[0,'#fffdf6'],[.71,W],[1,'#f5e9d7']]);
 coat(I,glint-108,-70,216,89,[[0,'#f1e5d1'],[.42,'#ecdfcd'],[.43,'#fff6e7'],[.53,'#fcf1dd'],[.54,I],[1,'#e2d3c5']]);
 coat(R,-24,-145,42,260,[[0,'#ff5b34'],[.36,R],[.74,'#ef2f1c'],[1,'#ff5830']]);
 coat('#121117',glint-144,-38,215,85,[[0,'#121118'],[.39,'#18151d'],[.4,'#302732'],[.51,'#231f29'],[.52,'#121117'],[1,'#100f15']]);
 const brightness=Number.isFinite(light)?light:1;
 const eyeIndex=Math.round(Math.max(0,Math.min(2,brightness))*eyeLevels);
 finish.set(optics.halo,lensSpill[eyeIndex]);
 finish.set(optics.rim,palette.rim[eyeIndex]);
 finish.set(optics.lens,palette.lens[eyeIndex]);
 finish.set(optics.prism,palette.prism[eyeIndex]);
 finish.set(optics.facet,palette.facet[eyeIndex]);
 finish.set(optics.flare,innerFlare[eyeIndex]);
 coat(optics.core,0,-7,0,33,[[0,palette.glowOuter[eyeIndex]],[.32,palette.glowInner[eyeIndex]],
  [.69,palette.glowPeak[eyeIndex]],[.81,palette.glowTail[eyeIndex]],[1,palette.glowEnd[eyeIndex]]]);
 ctx.lineJoin='round';
 for(const {points,fill,stroke,part} of shapes){
  // Both fin assemblies open slightly around the same hinge.
  const spread=Math.abs(part)===2?part*power*.016:0;
  ctx.beginPath();
  for(const [px,y,z] of points){
   const x=px-spread*(y+8);
   const X=x*c+z*s,Z=z*c-x*s,Y=y*q-Z*r,F=y*r+Z*q,k=850/(850-F);
   ctx.lineTo(X*k,Y*k);
  }
  ctx.closePath();
  const paint=finish.get(fill)||fill;
  if(fill){ctx.fillStyle=paint;ctx.fill()}
  ctx.strokeStyle=stroke?'#201b20':paint;ctx.lineWidth=stroke||.4;ctx.stroke();
 }
 if(brightness>1.1){
  ctx.save();
  ctx.globalCompositeOperation='lighter';
  ctx.globalAlpha=Math.min(1,(brightness-1.1)/.9);
  for(const sign of [-1,1]){
   const point=(x,y,z)=>{
    x*=sign;
    const depth=z*c-x*s, k=850/(850-y*r-depth*q);
    return [(x*c+z*s)*k,(y*q-depth*r)*k];
   };
   const [ax,ay]=point(9,14,85),[bx,by]=point(65,-5,74);
   const length=Math.hypot(bx-ax,by-ay);
   ctx.save();
   ctx.translate(ax*.46+bx*.54,ay*.46+by*.54+3);
   ctx.rotate(Math.atan2(by-ay,bx-ax));
   ctx.drawImage(flare,-length*.65,-24,length*1.3,48);
   ctx.restore();
  }
  ctx.restore();
 }
 if(power>.005){
  const bounce=ctx.createLinearGradient(0,62,0,131);
  bounce.addColorStop(0,'#ff8b4600');
  bounce.addColorStop(.8,'#ff875828');
  bounce.addColorStop(1,'#ffd88e88');
  ctx.globalCompositeOperation='source-atop';
  ctx.globalAlpha=power;
  ctx.fillStyle=bounce;ctx.fillRect(-160,62,320,86);
  ctx.globalAlpha=1;
  ctx.globalCompositeOperation='source-over';
 }
}
}
