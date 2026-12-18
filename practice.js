(function(){
'use strict';
let _s=1;
function seed(n){_s=(n>>>0)||1}
function rand(){_s|=0;_s=_s+0x6D2B79F5|0;let t=Math.imul(_s^_s>>>15,1|_s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}
const rnd=(a,b)=>a+Math.floor(rand()*(b-a+1));
const pick=a=>a[Math.floor(rand()*a.length)];
const G=9.8;
const deg=r=>r*180/Math.PI;
const n3=(x,d=3)=>{let v=+Number(x).toPrecision(d);if(Object.is(v,-0)||Math.abs(v)<1e-12)v=0;return String(v).replace('-','−')};
const nx=x=>n3(x,6);
const bearing=(x,y)=>{let b=deg(Math.atan2(x,y));return (b%360+360)%360};
const MS1='m s<sup>−1</sup>',MS2='m s<sup>−2</sup>';
const I=s=>'<i>'+s+'</i>';
const fr=(n,d)=>'<span class="fr"><span>'+n+'</span><span>'+d+'</span></span>';
function vH(){const L=['<b>i</b>','<b>j</b>','<b>k</b>'];let o='';for(let i=0;i<arguments.length;i++){const v=arguments[i];if(Math.abs(v)<1e-12)continue;const a=Math.abs(v);const co=Math.abs(a-1)<1e-12?'':nx(a);o+=(o===''?(v<0?'−':''):(v<0?' − ':' + '))+co+L[i]}return o||'0'}
const sg=(v,s)=>(v<0?' − ':' + ')+nx(Math.abs(v))+(s||'');
function P(t,ans,ms,o){o=o||{};return{t:t,ans:ans,ms:ms.map(function(s){const i=s.indexOf(' ');return{c:s.slice(0,i),t:s.slice(i+1)}}),m:ms.length,u:o.u||'',ph:o.ph||''}}
function tidy(h){if(typeof h!=="string")return h;return h.replace(/ \+ (−|-)(?=[\d.(a-zA-Zπ√])/g,' − ').replace(/ − (−|-)(?=[\d.(a-zA-Zπ√])/g,' + ')}
function mk(meta,stem,parts,sol,fig){sol=sol.map(tidy);parts.forEach(function(p){if(p.ms)p.ms=p.ms.map(tidy)});parts.forEach(function(p,i){p.l=String.fromCharCode(97+i)});const marks=parts.reduce(function(s,p){return s+p.m},0);return Object.assign({},meta,{stem:stem,parts:parts,sol:sol.map(function(h,i){return '<p><b>('+String.fromCharCode(97+i)+')</b> '+h+'</p>'}).join(''),fig:fig||null,marks:marks,time:Math.ceil(marks*1.2)})}
const SELF={k:'self'};
const num=(v,o)=>Object.assign({k:'num',v:v},o||{});
const list=(v,o)=>Object.assign({k:'list',v:v},o||{});
const vec=v=>({k:'vec',v:v});

/* ---------- SVG helper: velocity-time graph ---------- */
function svgVT(pts,o){
  const W=440,H=270,ml=46,mr=18,mt=16,mb=36;
  const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]);
  const xmax=Math.max.apply(null,xs),ymax=Math.max(0,Math.max.apply(null,ys)),ymin=Math.min(0,Math.min.apply(null,ys));
  const yr=ymax-ymin;const ystep=yr>24?5:yr>12?2:1;const xstep=xmax>14?2:1;
  const X=t=>ml+(W-ml-mr)*t/xmax,Y=v=>mt+(H-mt-mb)*(ymax+0.5-v)/(ymax-ymin+1);
  let s='<svg viewBox="0 0 '+W+' '+H+'" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="velocity-time graph" style="width:100%;height:auto;font:12px Georgia,serif">';
  for(let t=0;t<=xmax;t+=xstep){s+='<line x1="'+X(t)+'" y1="'+mt+'" x2="'+X(t)+'" y2="'+(H-mb)+'" stroke="#e8e6df"/><text x="'+X(t)+'" y="'+(Y(0)+14)+'" text-anchor="middle" fill="#6e6e73">'+t+'</text>'}
  for(let v=Math.ceil(ymin/ystep)*ystep;v<=ymax;v+=ystep){s+='<line x1="'+ml+'" y1="'+Y(v)+'" x2="'+(W-mr)+'" y2="'+Y(v)+'" stroke="#e8e6df"/>';if(v!==0)s+='<text x="'+(ml-6)+'" y="'+(Y(v)+4)+'" text-anchor="end" fill="#6e6e73">'+v+'</text>'}
  s+='<line x1="'+ml+'" y1="'+Y(0)+'" x2="'+(W-mr)+'" y2="'+Y(0)+'" stroke="#1c1c1e" stroke-width="1.4"/><line x1="'+ml+'" y1="'+mt+'" x2="'+ml+'" y2="'+(H-mb)+'" stroke="#1c1c1e" stroke-width="1.4"/>';
  s+='<text x="'+(W-mr)+'" y="'+(Y(0)-6)+'" text-anchor="end" font-style="italic">t (s)</text><text x="'+(ml+6)+'" y="'+(mt+8)+'" font-style="italic">v (m s⁻¹)</text>';
  s+='<polyline fill="none" stroke="#2457c5" stroke-width="2.2" points="'+pts.map(p=>X(p[0])+','+Y(p[1])).join(' ')+'"/>';
  pts.forEach(function(p){s+='<circle cx="'+X(p[0])+'" cy="'+Y(p[1])+'" r="3.2" fill="#2457c5"/>'});
  return s+'</svg>';
}

/* ---------- 1. SUVAT ---------- */
function genSuvat(lvl){
  const a=pick([1,2,3,4]),u=rnd(3,12),t1=pick([2,3,4]),t2=pick([2,3,4,5]);
  const T=t1+t2,PQ=u*t1+0.5*a*t1*t1,PR=u*T+0.5*a*T*T,QR=PR-PQ,vR=u+a*T,PD=u*u/(2*a);
  const a2=a+pick([2,4]),tt=2*u/(a2-a),s2=0.5*a2*tt*tt;
  const parts=[
    P('Find the speed of the particle at P and its acceleration.',list([u,a]),['M1 Uses <i>s</i> = <i>ut</i> + ½<i>at</i>² for PQ with <i>t</i> = '+t1,'A1 Correct equation for PQ','M1 Uses <i>s</i> = <i>ut</i> + ½<i>at</i>² for PR with <i>t</i> = '+T,'M1 Solves the simultaneous equations','A1 Both <i>u</i> and <i>a</i> correct'],{ph:'u, a'}),
    P('Find the speed of the particle at R.',num(vR),['M1 Uses <i>v</i> = <i>u</i> + <i>at</i> with <i>t</i> = '+T,'A1 Correct value'],{u:MS1}),
    P('The particle was instantaneously at rest at a point D and moved from D to P with the same acceleration. Find the distance PD.',num(PD),['M1 Uses <i>v</i>² = <i>u</i>² + 2<i>as</i> from D to P with initial speed 0','A1 Correct value'],{u:'m'})];
  const sol=['PQ: '+nx(PQ)+' = '+t1+'u + '+nx(0.5*t1*t1)+'a. PR: '+nx(PR)+' = '+T+'u + '+nx(0.5*T*T)+'a. Solving gives <b>u = '+nx(u)+'</b>, <b>a = '+nx(a)+'</b>.','v = '+nx(u)+' + '+nx(a)+' × '+T+' = <b>'+n3(vR)+' '+MS1+'</b>.',''+nx(u)+'² = 2 × '+nx(a)+' × PD, so PD = <b>'+n3(PD)+' m</b>.'];
  if(lvl==='A*'){
    parts.push(P('At the instant the first particle passes P, a second particle starts from rest at P and moves in the same direction with constant acceleration '+a2+' '+MS2+'. Find the distance from P at which the second particle overtakes the first.',num(s2),['M1 Forms displacement expressions for both particles','M1 Equates them and solves for <i>t</i> (rejecting <i>t</i> = 0)','A1 Correct time <i>t</i> = '+n3(tt),'A1 Correct distance'],{u:'m'}));
    sol.push('First: '+nx(u)+'t + '+nx(a/2)+'t². Second: '+nx(a2/2)+'t². Equal: t(' +nx(u)+' − '+nx((a2-a)/2)+'t) = 0, so t = '+n3(tt)+' s (t = 0 rejected). Distance = '+nx(a2/2)+' × '+n3(tt)+'² = <b>'+n3(s2)+' m</b>.');
  }
  return mk({topic:'suvat',name:'Three points on a straight line',lvl:lvl,p:{a:a,u:u,t1:t1,t2:t2,a2:a2,PQ:PQ,QR:QR}},
    '<p>A particle moves along a straight line with constant acceleration and passes the points P, Q and R in that order. The particle takes '+t1+' s to move from P to Q and a further '+t2+' s to move from Q to R. PQ = '+nx(PQ)+' m and QR = '+nx(QR)+' m.</p>',parts,sol);
}

/* ---------- 2a. v-t train ---------- */
function genVtTrain(lvl){
  const pairs=[[0.4,0.8],[0.5,1],[0.25,0.5],[0.5,0.5],[0.8,1.6],[1,2],[0.2,0.4]];
  let a1,a2,T,V,s,D,B,C;
  for(let i=0;i<800;i++){
    const pr=pick(pairs);a1=pr[0];a2=pr[1];T=pick([240,300,360]);s=1/a1+1/a2;V=pick([10,12,15,16,20,24,25,30,36,40]);
    D=Math.round((V*T-0.5*V*V*s)*100)/100;B=2*T/s;C=2*D/s;
    if(V<0.6*T/s&&Number.isInteger(D)&&Number.isInteger(B)&&Number.isInteger(C)&&Number.isInteger(0.75*V))break;
  }
  const V2=B-V,v0=0.75*V,tab=T-v0*s;
  const t1=V/a1,t3=V/a2,t2=T-t1-t3;
  const parts=[P('Sketch a velocity–time graph for the journey, labelling the speed <i>V</i> and the total time.',SELF,['B1 Trapezium: straight line from the origin, horizontal section, straight line down to the <i>t</i>-axis','B1 <i>V</i> marked on the <i>v</i>-axis and '+T+' on the <i>t</i>-axis, deceleration line '+(a2>a1?'steeper':a2<a1?'shallower':'equally steep')+' than the acceleration line'])];
  const sol=['Trapezium with vertices (0, 0), ('+nx(t1)+', '+V+'), ('+nx(t1+t2)+', '+V+'), ('+T+', 0).'];
  if(lvl==='A*'){
    parts.push(P('Show that <i>V</i>² − '+B+'<i>V</i> + '+C+' = 0.',SELF,['B1 <i>t</i>₁ = <i>V</i>/'+a1+' and <i>t</i>₃ = <i>V</i>/'+a2,'M1 Constant-speed time <i>t</i>₂ = '+T+' − <i>t</i>₁ − <i>t</i>₃','M1 Area under the graph equated to '+D,'A1 (cso) Rearranges to the printed equation']));
    sol.push('t₁ = V/'+a1+', t₃ = V/'+a2+', t₂ = '+T+' − '+nx(s)+'V. Area = ½V(' +T+' + t₂) = '+T+'V − '+nx(s/2)+'V² = '+D+'. Multiply by '+nx(2/s)+': V² − '+B+'V + '+C+' = 0.');
    parts.push(P('Find the value of <i>V</i>, giving a reason for rejecting the other root.',num(V),['M1 Solves the quadratic','A1 <i>V</i> = '+V+' with a valid reason for rejecting '+nx(V2)+' (e.g. <i>t</i>₁ + <i>t</i>₃ > '+T+' s)'],{u:MS1}));
    sol.push('(V − '+V+')(V − '+nx(V2)+') = 0. Since V = '+nx(V2)+' would need t₁ + t₃ = '+nx(V2*s)+' s > '+T+' s, <b>V = '+V+'</b>.');
  } else {
    parts.push(P('Given that AB = '+D+' m, find the value of <i>V</i>, giving a reason for rejecting any other root.',num(V),['M1 Finds <i>t</i>₁, <i>t</i>₃ and the constant-speed time <i>t</i>₂ in terms of <i>V</i>','M1 Area under the graph equated to '+D+' and rearranged to a quadratic','M1 Solves the quadratic','A1 <i>V</i> = '+V+' with a valid reason for rejecting the other root'],{u:MS1}));
    sol.push('t₁ = V/'+a1+', t₃ = V/'+a2+', t₂ = '+T+' − '+nx(s)+'V. Area: '+T+'V − '+nx(s/2)+'V² = '+D+', so V² − '+B+'V + '+C+' = 0, giving V = '+V+' or '+nx(V2)+'. The root '+nx(V2)+' needs t₁ + t₃ = '+nx(V2*s)+' s > '+T+' s, so <b>V = '+V+'</b>.');
  }
  parts.push(P('Find the total length of time, in seconds, for which the train\'s speed exceeds '+nx(v0)+' '+MS1+'.',num(tab),['M1 Time above '+nx(v0)+' in one end stage, e.g. ('+V+' − '+nx(v0)+')/'+a1,'M1 Adds the constant-speed stage and both partial stages','A1 Correct value'],{u:'s'}));
  sol.push('Above '+nx(v0)+': '+nx((V-v0)/a1)+' s accelerating + '+nx(t2)+' s constant + '+nx((V-v0)/a2)+' s braking = <b>'+n3(tab)+' s</b>.');
  return mk({topic:'vt',name:'Train journey: area under a v–t graph',lvl:lvl,p:{a1:a1,a2:a2,T:T,V:V,D:D,v0:v0}},
    '<p>A train starts from rest at station A and accelerates uniformly at '+a1+' '+MS2+' until it reaches speed '+I('V')+' '+MS1+'. It then travels at constant speed '+I('V')+' before decelerating uniformly at '+a2+' '+MS2+', coming to rest at station B. The journey takes '+nx(T/60)+' minutes'+(lvl==='A*'?' and AB = '+D+' m.':'.')+'</p>',parts,sol);
}

/* ---------- 2b. v-t polyline ---------- */
function genVtGraph(lvl){
  const sets=[[8,-2,[5,10]],[6,-3,[6,9]],[9,-3,[4,8]],[12,-4,[4,8]],[10,-5,[6,9]]];
  const st=pick(sets),v0=st[0],v1=st[1],t1=pick(st[2]);
  const tr1=t1*v0/(v0-v1),c=pick([3,4,5]),t2=t1+c;
  const den=pick([2,3,4]),v3=-v1*(den-1),d=den*pick([1,2]),t3=t2+d,tr2=t2+d/den;
  const A1=0.5*v0*tr1,A2=-0.5*(-v1)*(t1-tr1),A3=v1*c,A4=-0.5*(-v1)*(tr2-t2),A5=0.5*v3*(t3-tr2);
  const dist=Math.abs(A1)+Math.abs(A2)+Math.abs(A3)+Math.abs(A4)+Math.abs(A5),disp=A1+A2+A3+A4+A5;
  const acc=(v1-v0)/t1;
  const pts=[[0,v0],[t1,v1],[t2,v1],[t3,v3]];
  const s1=A1,s2=A1+A2,s3=s2+A3,s4=s3+A4,s5=s4+A5;
  const parts=[
    P('Find the acceleration of the particle during the first '+t1+' seconds (include the sign).',num(acc),['B1 Correct acceleration with sign'],{u:MS2}),
    P('Find the two times at which the particle is instantaneously at rest.',list([tr1,tr2]),['M1 Uses <i>v</i> = 0 on a sloping section (gradient or similar triangles)','A1 First time','A1 Second time'],{u:'s',ph:'t₁, t₂'}),
    P('Find the total distance travelled by the particle in '+t3+' seconds.',num(dist),['M1 Finds the areas of at least three regions','M1 Adds the magnitudes (distance, not displacement)','A1 Correct value'],{u:'m'}),
    P('Find the displacement of the particle from O at <i>t</i> = '+t3+'.',num(disp),['M1 Adds the signed areas','A1 Correct value with sign'],{u:'m'})];
  const sol=['Gradient = ('+v1+' − '+v0+')/'+t1+' = <b>'+nx(acc)+' '+MS2+'</b>.','First stage: v = 0 at t = '+t1+' × '+v0+'/'+(v0-v1)+' = '+nx(tr1)+'. Last stage: starts at ('+t2+', '+v1+') and reaches 0 after '+nx(d/den)+' s, so t = '+nx(tr2)+'. <b>t = '+nx(tr1)+' s and '+nx(tr2)+' s</b>.','Signed areas: '+nx(A1)+', '+nx(A2)+', '+nx(A3)+', '+nx(A4)+', '+nx(A5)+'. Distance = <b>'+n3(dist)+' m</b>.','Displacement = <b>'+n3(disp)+' m</b>.'];
  if(lvl==='A*'){
    parts.push(P('Sketch the displacement–time graph for 0 ≤ <i>t</i> ≤ '+t3+', marking the displacement at each time the particle is at rest and at <i>t</i> = '+t1+', '+t2+' and '+t3+'.',SELF,['B1 Curved sections with zero gradient at the two times of rest, straight line for the constant-velocity stage','B1 Maximum displacement '+nx(s1)+' at <i>t</i> = '+nx(tr1)+' and minimum '+nx(s4)+' at <i>t</i> = '+nx(tr2),'B1 Other values: '+nx(s2)+' at '+t1+', '+nx(s3)+' at '+t2+', '+nx(s5)+' at '+t3]));
    sol.push('s(0) = 0, s('+nx(tr1)+') = '+nx(s1)+' (maximum), s('+t1+') = '+nx(s2)+', s('+t2+') = '+nx(s3)+', s('+nx(tr2)+') = '+nx(s4)+' (minimum), s('+t3+') = '+nx(s5)+'. Straight segment between t = '+t1+' and t = '+t2+' with gradient '+v1+'.');
  }
  return mk({topic:'vt',name:'Piecewise velocity–time graph',lvl:lvl,p:{pts:pts,tr1:tr1,tr2:tr2,dist:dist,disp:disp}},
    '<p>A particle moves in a straight line and passes through the point O at <i>t</i> = 0. The velocity–time graph for its motion, shown in Figure 1, consists of straight line segments joining the points (<i>t</i>, <i>v</i>) = (0, '+v0+'), ('+t1+', '+v1+'), ('+t2+', '+v1+') and ('+t3+', '+v3+'), where <i>t</i> is in seconds and <i>v</i> in '+MS1+'.</p>',parts,sol,svgVT(pts,{}));
}

/* ---------- 3. Vertical motion ---------- */
function genVert(lvl){
  const k=pick([1,2,3,4]),u=4.9*k,T=k+pick([1,2,3]),H=4.9*T*(T-k);
  const rise=u*u/(2*G),top=H+rise,vl=G*T-u;
  const m=pick([0.2,0.4,0.6,0.8]);const y0=Math.round(rise*(1-m*m)*10)/10,h1=Math.round((H+y0)*10)/10,yy=h1-H;
  const dur=2*Math.sqrt(u*u-2*G*yy)/G;
  const parts=[
    P('Find the greatest height of the stone above the ground.',num(top),['M1 Uses <i>v</i>² = <i>u</i>² + 2<i>as</i> with <i>v</i> = 0','A1 Rise above P','A1 Greatest height above the ground'],{u:'m'}),
    P('Find the speed with which the stone hits the ground.',num(vl),['M1 Uses <i>v</i> = <i>u</i> + <i>at</i> with <i>t</i> = '+T+' (or <i>v</i>² = <i>u</i>² + 2<i>as</i>)','A1 Correct speed'],{u:MS1}),
    P('Find the length of time for which the stone is at least '+nx(h1)+' m above the ground.',num(dur),['M1 Uses <i>s</i> = <i>ut</i> − ½<i>gt</i>² with <i>s</i> = '+nx(yy)+' m above P','A1 Correct quadratic','M1 Solves and takes the difference of the roots','A1 Correct value'],{u:'s'})];
  const sol=['Rise = '+nx(u)+'²/(2 × 9.8) = '+n3(rise)+' m, so greatest height = '+nx(H)+' + '+n3(rise)+' = <b>'+n3(top)+' m</b>.','v = '+nx(u)+' − 9.8 × '+T+' = '+nx(u-G*T)+', speed <b>'+n3(vl)+' '+MS1+'</b>.',nx(yy)+' = '+nx(u)+'t − 4.9t². The roots differ by 2√('+nx(u)+'² − 19.6 × '+nx(yy)+')/9.8 = <b>'+n3(dur)+' s</b>.'];
  if(lvl==='A*'){
    const T0=pick([0.5,1,1.5]).valueOf(),T0u=T0<k?T0:0.5;
    const tc=u/G+T0u/2,yc=u*tc-4.9*tc*tc;
    parts.push(P('A second stone is projected vertically upwards from P with the same speed, '+nx(T0u)+' s after the first. The stones collide while both are moving freely. Find the time after the first stone was projected at which they collide, and the height of the collision above P.',list([tc,yc]),['M1 Height of first stone <i>ut</i> − 4.9<i>t</i>²','M1 Height of second stone using (<i>t</i> − '+nx(T0u)+') and equating','A1 Correct time','A1 Correct height above P'],{ph:'t, height'}));
    sol.push('u t − 4.9t² = u(t − '+nx(T0u)+') − 4.9(t − '+nx(T0u)+')², giving t = u/g + '+nx(T0u)+'/2 = <b>'+n3(tc)+' s</b>; height above P = <b>'+n3(yc)+' m</b>.');
    parts.push(P('Find the greatest value of the delay for which the stones collide above P.',num(k),['M1 Limiting case: second stone projected as the first returns to P (time 2<i>u</i>/<i>g</i>)','A1 Correct value'],{u:'s'}));
    sol.push('Limiting delay = 2u/g = <b>'+nx(k)+' s</b>.');
    return mk({topic:'vert',name:'Stone projected upwards from a height',lvl:lvl,p:{u:u,T:T,H:H,h1:h1,T0:T0u,k:k}},'<p>A stone is projected vertically upwards with speed '+nx(u)+' '+MS1+' from a point P which is '+nx(H)+' m above horizontal ground. The stone moves freely under gravity and hits the ground '+T+' s after projection.</p>',parts,sol);
  }
  return mk({topic:'vert',name:'Stone projected upwards from a height',lvl:lvl,p:{u:u,T:T,H:H,h1:h1}},'<p>A stone is projected vertically upwards with speed '+nx(u)+' '+MS1+' from a point P which is '+nx(H)+' m above horizontal ground. The stone moves freely under gravity and hits the ground '+T+' s after projection.</p>',parts,sol);
}

/* ---------- 4. Chases ---------- */
function genChase(lvl){
  let vc,vm,ab,t0,s1,t1,tau,gap,tg,tries=0;
  for(;;){
    vc=pick([14,15,16,18,20,22,24]);vm=vc+pick([8,10,12,14]);ab=pick([1,1.5,2,2.5,4]);t0=pick([4,5,6,8,10]);
    s1=vm*vm/(2*ab);t1=vm/ab;tau=(vc*t0+s1)/(vm-vc);tg=vc/ab;gap=vc*(tg+t0)-0.5*ab*tg*tg;
    tries++;
    if(tau>t1+1&&tg<t1&&((tau*4)%1===0)&&((gap*4)%1===0&&(tg*4)%1===0))break;
    if(tries>5000)break;
  }
  const tot=tau+t0,dist=vc*tot,tq=(vc+Math.sqrt(vc*vc+2*ab*vc*t0))/ab;
  const parts=[];const sol=[];
  parts.push(P('Find the greatest distance between A and B before B overtakes A.',num(gap),['M1 Maximum gap when the speeds are equal: <i>ab</i>·<i>τ</i> = '+vc,'M1 Distance of A minus distance of B at that time','A1 Correct value'],{u:'m'}));
  sol.push('Speeds equal when '+nx(ab)+'τ = '+vc+', τ = '+nx(tg)+' s after B starts. A: '+vc+' × '+nx(tg+t0)+' = '+nx(vc*(tg+t0))+' m. B: ½ × '+nx(ab)+' × '+nx(tg)+'² = '+nx(0.5*ab*tg*tg)+' m. Gap = <b>'+n3(gap)+' m</b>.');
  if(lvl==='A*'){
    parts.push(P('Show that B does not overtake A while B is still accelerating.',SELF,['M1 Equates distances during acceleration: ½·'+nx(ab)+'·<i>τ</i>² = '+vc+'(<i>τ</i> + '+t0+')','A1 Solves: <i>τ</i> = '+n3(tq),'A1 (cso) Compares with the time '+nx(t1)+' s for B to reach '+vm+' '+MS1+' and concludes']));
    sol.push('½ × '+nx(ab)+'τ² = '+vc+'(τ + '+t0+') gives τ = '+n3(tq)+' s, which is greater than the '+nx(t1)+' s B takes to reach '+vm+' '+MS1+'. So B cannot have caught A while accelerating.');
  }
  parts.push(P('Find the time <i>t</i>, measured from when A passes O, at which B overtakes A, and the distance of that point from O.',list([tot,dist]),['M1 Distance of B after reaching '+vm+' '+MS1+': '+nx(s1)+' + '+vm+'(<i>τ</i> − '+nx(t1)+')','M1 Equates to the distance of A: '+vc+'(<i>τ</i> + '+t0+')','A1 Correct time <i>t</i>','A1 Correct distance'],{ph:'t, distance'}));
  sol.push('B reaches '+vm+' '+MS1+' after '+nx(t1)+' s, having gone '+nx(s1)+' m. '+nx(s1)+' + '+vm+'(τ − '+nx(t1)+') = '+vc+'(τ + '+t0+') gives τ = '+nx(tau)+'. So <b>t = '+n3(tot)+' s</b> and distance = '+vc+' × '+nx(tot)+' = <b>'+n3(dist)+' m</b>.');
  if(lvl==='A*'){
    parts.push(P('Sketch the velocity–time graphs of A and B on the same axes.',SELF,['B1 A: horizontal line at '+vc+' from <i>t</i> = 0','B1 B: zero until <i>t</i> = '+t0+', straight line up to '+vm+' at <i>t</i> = '+nx(t0+t1)+', then horizontal']));
    sol.push('A: horizontal line at '+vc+'. B: zero until t = '+t0+', rising to '+vm+' at t = '+nx(t0+t1)+', then constant.');
  }
  return mk({topic:'chase',name:'Motorbike overtaking a car',lvl:lvl,p:{vc:vc,vm:vm,ab:ab,t0:t0,tot:tot,dist:dist,gap:gap}},
    '<p>A car A travels along a straight road at constant speed '+vc+' '+MS1+' and passes a point O at <i>t</i> = 0. At <i>t</i> = '+t0+' a motorbike B starts from rest at O and moves along the road in the same direction as A with constant acceleration '+nx(ab)+' '+MS2+' until it reaches speed '+vm+' '+MS1+', and then continues at that speed.</p>',parts,sol);
}

/* ---------- 5. Projectiles ---------- */
function genProj(lvl){
  const tr=pick([[3,4,5,4.9],[5,12,13,2.45]]);const sw=rand()<0.5;
  const q1=tr[0]*tr[3],q2=tr[1]*tr[3],U=tr[2]*tr[3];
  const ux=sw?q2:q1,uy=sw?q1:q2;const ratio=sw?tr[0]+'/'+tr[1]:tr[1]+'/'+tr[0];
  const T=2*uy/G,R=ux*T,Hm=uy*uy/(2*G),t1=0.75*T,vy=uy-G*t1,spd=Math.hypot(ux,vy),ang=deg(Math.atan(Math.abs(vy)/ux));
  const parts=[
    P('Find the time of flight of the ball.',num(T),['M1 Uses <i>s</i> = 0 vertically: <i>u<sub>y</sub></i><i>t</i> − ½<i>gt</i>² = 0 (or <i>v</i> = −<i>u<sub>y</sub></i>)','A1 Correct time'],{u:'s'}),
    P('Find the range of the ball on the horizontal ground.',num(R),['M1 Horizontal distance = <i>u<sub>x</sub></i> × time of flight','A1 Correct range'],{u:'m'}),
    P('Find the greatest height reached by the ball.',num(Hm),['M1 Uses <i>v</i>² = <i>u<sub>y</sub></i>² − 2<i>gs</i> with <i>v</i> = 0','A1 Correct height'],{u:'m'}),
    P('Find the speed of the ball, and the angle its direction of motion makes with the horizontal, '+nx(t1)+' s after projection.',list([spd,ang]),['M1 Vertical component <i>u<sub>y</sub></i> − <i>gt</i>','A1 Correct vertical component','M1 Speed and angle from the two components','A1 Both values correct'],{ph:'speed, angle'})];
  const sol=['Components: u<sub>x</sub> = '+nx(ux)+', u<sub>y</sub> = '+nx(uy)+'. 0 = '+nx(uy)+'t − 4.9t², so <b>T = '+nx(T)+' s</b>.','R = '+nx(ux)+' × '+nx(T)+' = <b>'+n3(R)+' m</b>.','H = '+nx(uy)+'²/19.6 = <b>'+n3(Hm)+' m</b>.','v<sub>y</sub> = '+nx(uy)+' − 9.8 × '+nx(t1)+' = '+nx(vy)+'. Speed = √('+nx(ux)+'² + '+nx(vy)+'²) = <b>'+n3(spd)+' '+MS1+'</b>, angle = tan⁻¹('+nx(Math.abs(vy))+'/'+nx(ux)+') = <b>'+n3(ang)+'° below the horizontal</b>.'];
  if(lvl==='A*'){
    const tD=T/4,D=ux*tD,yw=uy*tD-4.9*tD*tD,hw=Math.max(1,Math.round(yw*0.7));
    parts.push(P('A vertical wall of height '+hw+' m stands on the ground '+n3(D)+' m horizontally from O, in the path of the ball. Find the vertical distance by which the ball clears the top of the wall.',num(yw-hw),['M1 Time to reach the wall <i>t</i> = <i>D</i>/<i>u<sub>x</sub></i>','M1 Height of the ball at that time using <i>s</i> = <i>ut</i> − ½<i>gt</i>²','A1 Correct clearance'],{u:'m'}));
    sol.push('t = '+n3(D)+'/'+nx(ux)+' = '+nx(tD)+' s; y = '+nx(uy)+' × '+nx(tD)+' − 4.9 × '+nx(tD)+'² = '+n3(yw)+' m. Clearance = '+n3(yw)+' − '+hw+' = <b>'+n3(yw-hw)+' m</b>.');
    parts.push(P('State one limitation of the model used for the ball\'s motion.',SELF,['B1 e.g. air resistance, spin or wind ignored; ball treated as a particle; <i>g</i> taken as constant']));
    sol.push('Air resistance (or spin, wind) is ignored; the ball is modelled as a particle.');
    return mk({topic:'proj',name:'Projectile over a wall',lvl:lvl,p:{ux:ux,uy:uy,T:T,R:R,Hm:Hm,spd:spd,ang:ang,yw:yw,hw:hw}},'<p>A ball is projected from a point O on horizontal ground with speed '+nx(U)+' '+MS1+' at an angle <i>α</i> above the horizontal, where tan <i>α</i> = '+ratio+'. The ball is modelled as a particle moving freely under gravity.</p>',parts,sol);
  }
  return mk({topic:'proj',name:'Projectile from the ground',lvl:lvl,p:{ux:ux,uy:uy,T:T,R:R,Hm:Hm,spd:spd,ang:ang}},'<p>A ball is projected from a point O on horizontal ground with speed '+nx(U)+' '+MS1+' at an angle <i>α</i> above the horizontal, where tan <i>α</i> = '+ratio+'. The ball is modelled as a particle moving freely under gravity.</p>',parts,sol);
}

/* ---------- 6. Calculus kinematics ---------- */
function genCalc1D(lvl){
  const pq=pick([[1,3],[1,5],[2,4],[2,6],[3,5],[1,4],[2,5]]),p=pq[0],q=pq[1],T=q+pick([1,2]);
  const B=1.5*(p+q),C=3*pq[0]*pq[1];
  const s=t=>t*t*t-B*t*t+C*t,v=t=>3*t*t-2*B*t+C;
  const dist=Math.abs(s(p))+Math.abs(s(q)-s(p))+Math.abs(s(T)-s(q));
  const tv=(p+q)/2;let gs=Math.max(Math.abs(v(0)),Math.abs(v(T)));if(tv<=T)gs=Math.max(gs,Math.abs(v(tv)));
  const parts=[
    P('Find the times at which the particle is instantaneously at rest.',list([p,q]),['M1 Differentiates <i>s</i> to find <i>v</i>','M1 Sets <i>v</i> = 0 and solves','A1 Both times'],{u:'s',ph:'t₁, t₂'}),
    P('Find the total distance travelled by the particle in the interval 0 ≤ <i>t</i> ≤ '+T+'.',num(dist),['M1 Finds the displacement at the turning points and at <i>t</i> = '+T,'M1 Splits the motion at the times of rest','M1 Adds the magnitudes of the three distances','A1 Correct value'],{u:'m'}),
    P('Find the greatest speed of the particle in this interval, justifying your answer.',num(gs),['M1 Evaluates |<i>v</i>| at both ends of the interval','M1 Considers the turning point of <i>v</i> (where <i>a</i> = 0)','A1 Correct greatest speed'],{u:MS1})];
  const sol=['v = 3t² − '+nx(2*B)+'t + '+nx(C)+' = 3(t − '+p+')(t − '+q+'). <b>t = '+p+' and t = '+q+'</b>.','s('+p+') = '+nx(s(p))+', s('+q+') = '+nx(s(q))+', s('+T+') = '+nx(s(T))+'. Distance = '+nx(Math.abs(s(p)))+' + '+nx(Math.abs(s(q)-s(p)))+' + '+nx(Math.abs(s(T)-s(q)))+' = <b>'+n3(dist)+' m</b>.','v(0) = '+nx(v(0))+', v('+T+') = '+nx(v(T))+', and v has its turning point at t = '+nx(tv)+' where v = '+nx(v(tv))+'. Greatest speed = <b>'+n3(gs)+' '+MS1+'</b>.'];
  if(lvl==='A*'){
    const disc=B*B-4*C;let roots=[];if(disc>=-1e-9){const sd=Math.sqrt(Math.max(0,disc));roots=[(B-sd)/2,(B+sd)/2].filter(r=>r>1e-9&&r<=T+1e-9);if(roots.length===2&&Math.abs(roots[0]-roots[1])<1e-9)roots=[roots[0]]}
    if(roots.length){parts.push(P('Find the times, after <i>t</i> = 0, at which the particle returns to O (give each value in the interval 0 &lt; <i>t</i> ≤ '+T+').',list(roots),['M1 Sets <i>s</i> = 0 and factorises out <i>t</i>','M1 Solves the remaining quadratic','A1 All roots in the interval, others rejected'],{u:'s',ph:roots.length>1?'t₁, t₂':'t'}));
      sol.push('s = t(t² − '+nx(B)+'t + '+nx(C)+') = 0. The quadratic has roots '+roots.map(r=>n3(r)).join(' and ')+' in the interval: <b>t = '+roots.map(r=>n3(r)).join(', ')+' s</b>.')}
  }
  return mk({topic:'calc',name:'Displacement function and total distance',lvl:lvl,p:{p:p,q:q,B:B,C:C,T:T,dist:dist,gs:gs}},
    '<p>A particle moves along the <i>x</i>-axis. At time <i>t</i> seconds, 0 ≤ <i>t</i> ≤ '+T+', its displacement from the origin O is <i>s</i> = <i>t</i><sup>3</sup> − '+nx(B)+'<i>t</i><sup>2</sup> + '+nx(C)+'<i>t</i> metres.</p>',parts,sol);
}
function genCalc2D(lvl){
  const a=pick([1,2]),ts=pick([2,3]),m=pick([2,4]);const be=-(2*a*ts+m),de=-(2*a*ts-m);
  const mag=2*a*Math.SQRT2,least=m*Math.SQRT2;
  const co=(c,b)=>(c===1?'':c)+'<i>t</i><sup>2</sup> − '+Math.abs(b)+'<i>t</i>';
  const parts=[
    P('Find the magnitude of the acceleration of P, and its bearing.',list([mag,45],{mods:[0,360]}),['M1 Differentiates twice','A1 Magnitude and bearing correct'],{ph:'magnitude, bearing'}),
    P('Show that the speed of P at time <i>t</i> is √('+(8*a*a)+'(<i>t</i> − '+ts+')² + '+(2*m*m)+') m s⁻¹, and hence find the least speed of P.',num(least),['M1 Finds <i>v</i> by differentiating','M1 Speed² as the sum of squares of the components','A1 (cso) Completes the square (or differentiates) to the printed form','A1 Least speed'],{u:MS1}),
    P('Find the bearing of the direction of motion of P at the instant its speed is least.',num(315,{mod:360}),['M1 Finds <i>v</i> at the time of least speed','A1 Correct bearing'],{u:'°'})];
  const sol=['<b>a</b> = '+2*a+'<b>i</b> + '+2*a+'<b>j</b>, magnitude '+n3(mag)+' '+MS2+', bearing 045°.','<b>v</b> = ('+2*a+'t '+(be<0?'−':'+')+' '+Math.abs(be)+')<b>i</b> + ('+2*a+'t '+(de<0?'−':'+')+' '+Math.abs(de)+')<b>j</b>. Speed² = '+nx(8*a*a)+'t² − '+nx(16*a*a*ts)+'t + '+nx(be*be+de*de)+' = '+nx(8*a*a)+'(t − '+ts+')² + '+nx(2*m*m)+'. Least speed = √'+nx(2*m*m)+' = <b>'+n3(least)+' '+MS1+'</b> at t = '+ts+'.','<b>v</b>('+ts+') = −'+m+'<b>i</b> + '+m+'<b>j</b>: north-west, bearing <b>315°</b>.'];
  if(lvl==='A*'){
    const tN=-be/a,yN=a*tN*tN+de*tN;
    parts.push(P('Find the time at which P is next due north of O after <i>t</i> = 0, and its distance from O at that time.',list([tN,yN]),['M1 Sets the <b>i</b>-component of <b>r</b> to 0 and factorises','A1 Rejects <i>t</i> = 0 and finds <i>t</i>','A1 Substitutes into the <b>j</b>-component','A1 Correct distance'],{ph:'t, distance'}));
    sol.push('x = t('+a+'t − '+Math.abs(be)+') = 0 so t = <b>'+nx(tN)+' s</b> (t = 0 rejected). y = '+nx(a)+' × '+nx(tN)+'² − '+Math.abs(de)+' × '+nx(tN)+' = <b>'+n3(yN)+' m</b>.');
  }
  return mk({topic:'calc',name:'Position vector and least speed',lvl:lvl,p:{a:a,be:be,de:de,ts:ts,m:m,least:least}},
    '<p>A particle P moves in a horizontal plane. At time <i>t</i> seconds, <i>t</i> ≥ 0, its position vector relative to a fixed origin O is <b>r</b> = ('+co(a,be)+')<b>i</b> + ('+co(a,de)+')<b>j</b> metres, where <b>i</b> and <b>j</b> are unit vectors due east and due north.</p>',parts,sol);
}

/* ---------- 7. Vector kinematics ---------- */
function genVecKin(lvl){
  let ax,ay,ux,uy,rx,ry,tp,t0,y0,disc,t1=2,t2;
  for(let i=0;i<3000;i++){
    ax=pick([-3,-2,-1,1,2,3]);ay=pick([-3,-2,-1,1,2,3]);tp=pick([2,3,4,5]);uy=-ay*tp;ux=rnd(-6,6);if(ux===0)continue;rx=rnd(-6,6);ry=rnd(-6,6);
    disc=ux*ux-2*ax*rx;if(disc<=0)continue;
    const r1=(-ux+Math.sqrt(disc))/ax,r2=(-ux-Math.sqrt(disc))/ax;const pos=[r1,r2].filter(r=>r>1e-6).sort((p,q)=>p-q);if(!pos.length)continue;t0=pos[0];if(t0<0.5||t0>12)continue;y0=ry+uy*t0+0.5*ay*t0*t0;
    if(y0>1)break;
  }
  t2=pick([3,4,5,6]);if(t2===tp)t2=tp+1;
  const v1=[ux+ax*t1,uy+ay*t1],spd=Math.abs(ux+ax*tp),r2v=[rx+ux*t2+0.5*ax*t2*t2,ry+uy*t2+0.5*ay*t2*t2];
  const parts=[
    P('Find the velocity of P when <i>t</i> = '+t1+'.',vec(v1),['M1 Uses <b>v</b> = <b>u</b> + <b>a</b><i>t</i>','A1 Correct vector'],{u:MS1,ph:'e.g. 3i − 2j'}),
    P('Find the time at which P is moving parallel to <b>i</b>, and its speed at that instant.',list([tp,spd]),['M1 Sets the <b>j</b>-component of <b>v</b> to zero','A1 Correct time','A1 Correct speed'],{ph:'t, speed'}),
    P('Find the position vector of P when <i>t</i> = '+t2+'.',vec(r2v),['M1 Uses <b>r</b> = <b>r</b>₀ + <b>u</b><i>t</i> + ½<b>a</b><i>t</i>²','A1 Correct vector'],{u:'m',ph:'e.g. 3i − 2j'})];
  const T=(c0,c1,c2)=>{let o='';const add=(c,tm)=>{if(!c)return;const a=Math.abs(c),co=(a===1&&tm)?'':nx(a);o+=o?(c<0?' − ':' + '):(c<0?'−':'');o+=co+tm};add(c0,'');add(c1,'t');add(c2,'t²');return o||'0'};
  const sol=['v = ('+T(ux,ax)+')<b>i</b> + ('+T(uy,ay)+')<b>j</b>; at t = '+t1+': <b>'+vH(v1[0],v1[1])+'</b>.','j-component: '+T(uy,ay)+' = 0 gives <b>t = '+tp+'</b>; speed = |'+nx(ux)+(ax<0?' − ':' + ')+nx(Math.abs(ax))+' × '+tp+'| = <b>'+nx(spd)+' '+MS1+'</b>.','<b>r</b> = ('+T(rx,ux,ax/2)+')<b>i</b> + ('+T(ry,uy,ay/2)+')<b>j</b>; at t = '+t2+': <b>'+vH(r2v[0],r2v[1])+'</b>.'];
  if(lvl==='A*'){
    parts.push(P('Find the first time at which P is due north of O, and the distance of P from O at that time.',list([t0,y0]),['M1 Sets the <b>i</b>-component of <b>r</b> to zero','M1 Solves the quadratic','A1 Correct time (positive root, <i>P</i> north not south)','A1 Correct distance'],{ph:'t, distance'}));
    sol.push('i-component: '+T(rx,ux,ax/2)+' = 0 gives t = <b>'+n3(t0)+' s</b>. Then the j-component is <b>'+n3(y0)+' m</b> north of O.');
  }
  return mk({topic:'veck',name:'Constant acceleration in two dimensions',lvl:lvl,p:{ax:ax,ay:ay,ux:ux,uy:uy,rx:rx,ry:ry,tp:tp,t0:t0,y0:y0,t2:t2}},
    '<p>A particle P moves with constant acceleration ('+vH(ax,ay)+') '+MS2+'. At time <i>t</i> = 0, P is at the point with position vector ('+vH(rx,ry)+') m relative to a fixed origin O and is moving with velocity ('+vH(ux,uy)+') '+MS1+'.</p>',parts,sol);
}

/* ---------- 8. Newton & lifts ---------- */
function genLift(lvl){
  const M=pick([250,300,400,420]),m=pick([60,70,80,90]),k1=pick([1.2,1.25,1.4,1.5]),t1=pick([3,4,5,6]),t2=pick([8,10,12,15]),k2=pick([0.7,0.75,0.8,0.9]);
  const a=(k1-1)*G,v=a*t1,Tn=(M+m)*(G+a),dec=(1-k2)*G,t3=v/dec,h=0.5*v*t1+v*t2+0.5*v*t3;
  const parts=[
    P('Find the acceleration of the lift during the first stage.',num(a),['M1 Newton\'s second law for the man: <i>R</i> − <i>mg</i> = <i>ma</i> with <i>R</i> = '+nx(k1)+'<i>mg</i>','A1 Correct acceleration'],{u:MS2}),
    P('Find the tension in the cable during the first stage.',num(Tn),['M1 Newton\'s second law for the whole system of mass '+(M+m)+' kg','A1 Correct tension'],{u:'N'}),
    P('Find the time taken by the final stage, and the total height climbed by the lift.',list([t3,h]),['B1 Speed at the end of the first stage','M1 Final stage: <i>R</i> − <i>mg</i> = <i>ma</i> with <i>R</i> = '+nx(k2)+'<i>mg</i>','A1 Correct deceleration','A1 Correct time','M1 Adds the three distances','A1 Correct total height'],{ph:'time, height'})];
  const sol=[nx(k1)+'mg − mg = ma, so <b>a = '+n3(a)+' '+MS2+'</b>.','T − '+(M+m)+'g = '+(M+m)+' × '+n3(a)+', so <b>T = '+n3(Tn)+' N</b>.','Speed after stage 1 = '+n3(a)+' × '+t1+' = '+n3(v)+' '+MS1+'. Final stage: deceleration = (1 − '+nx(k2)+') × 9.8 = '+n3(dec)+', time = '+n3(v)+'/'+n3(dec)+' = <b>'+n3(t3)+' s</b>. Height = ½ × '+n3(v)+' × '+t1+' + '+n3(v)+' × '+t2+' + ½ × '+n3(v)+' × '+n3(t3)+' = <b>'+n3(h)+' m</b>.'];
  if(lvl==='A*'){
    parts.push(P('Suppose instead that the cable breaks during the constant-speed stage and there is no resistance to motion. Show that the man then exerts no force on the floor of the lift.',SELF,['M1 After the break only gravity acts on lift and man, so each has acceleration <i>g</i> downwards','A1 (cso) For the man <i>mg</i> − <i>R</i> = <i>mg</i>, so <i>R</i> = 0']));
    sol.push('Lift and man both accelerate at g downwards, so mg − R = mg and R = 0.');
  }
  return mk({topic:'newton',name:'Lift with a passenger',lvl:lvl,p:{M:M,m:m,k1:k1,k2:k2,t1:t1,t2:t2,a:a,Tn:Tn,t3:t3,h:h}},
    '<p>A lift of mass '+M+' kg carries a man of mass '+m+' kg. The lift is raised by a vertical cable. Starting from rest, the lift accelerates upwards for '+t1+' s, then moves at constant speed for '+t2+' s, then decelerates uniformly to rest. While the lift is accelerating upwards, the force exerted by the man on the floor of the lift is '+nx(k1)+' times his weight. During the final stage the force exerted by the man on the floor is '+nx(k2)+' times his weight.</p>',parts,sol);
}

/* ---------- 9. Connected particles ---------- */
function genConnPulley(lvl){
  const pr=pick([[2,3],[3,5],[4,6],[3,7],[2,6],[1,3],[5,7],[4,12]]),mA=pr[0],mB=pr[1],h=pick([1.2,1.6,2,2.5,3]);
  const a=(mB-mA)*G/(mA+mB),Tn=2*mA*mB*G/(mA+mB),v=Math.sqrt(2*a*h),up=v*v/(2*G),slack=2*v/G;
  const parts=[
    P('Find the acceleration of the particles and the tension in the string.',list([a,Tn]),['M1 Newton\'s second law for B','M1 Newton\'s second law for A','A1 Correct acceleration','A1 Correct tension'],{ph:'a, T'}),
    P('Find the speed of B when it hits the ground.',num(v),['M1 Uses <i>v</i>² = <i>u</i>² + 2<i>as</i>','A1 Correct speed'],{u:MS1}),
    P('Find the further distance A rises before it first comes to instantaneous rest.',num(up),['M1 A moves freely under gravity after the string goes slack','M1 Uses <i>v</i>² = <i>u</i>² − 2<i>gs</i> with <i>v</i> = 0','A1 Correct distance'],{u:'m'})];
  const sol=[mB+'g − T = '+mB+'a and T − '+mA+'g = '+mA+'a, so <b>a = '+n3(a)+' '+MS2+'</b>, <b>T = '+n3(Tn)+' N</b>.','v² = 2 × '+n3(a)+' × '+nx(h)+', <b>v = '+n3(v)+' '+MS1+'</b>.','Slack string: A decelerates at g. s = '+n3(v)+'²/19.6 = <b>'+n3(up)+' m</b>.'];
  if(lvl==='A*'){
    parts.push(P('Find the length of time for which the string is slack.',num(slack),['M1 Time up and back to the same point: 2<i>v</i>/<i>g</i>','A1 Correct time'],{u:'s'}));
    sol.push('Up and back to the same point: 2 × '+n3(v)+'/9.8 = <b>'+n3(slack)+' s</b>.');
    parts.push(P('State how the modelling assumptions that the pulley is smooth and the string is light and inextensible were used in your solution to the first part.',SELF,['B1 Smooth pulley: the tension is the same on both sides of the pulley','B1 Light (inextensible) string: the tension is the same throughout, and both particles have accelerations of equal magnitude']));
    sol.push('Smooth pulley: same tension either side. Light inextensible string: same tension throughout; same acceleration magnitude for A and B.');
  }
  return mk({topic:'conn',name:'Two particles over a pulley',lvl:lvl,p:{mA:mA,mB:mB,h:h,a:a,Tn:Tn,v:v,up:up,slack:slack}},
    '<p>Particles A of mass '+mA+' kg and B of mass '+mB+' kg are attached to the ends of a light inextensible string which passes over a smooth fixed pulley. The particles are held at rest with the string taut and both hanging vertically, with B at a height of '+nx(h)+' m above horizontal ground. The particles are released. B does not rebound when it hits the ground, and A does not reach the pulley.</p>',parts,sol);
}
function genConnTable(lvl){
  let mP,mQ,mu,h;
  for(;;){mP=pick([3,4,5,6]);mQ=pick([2,3,4,5]);mu=pick([0.2,0.25,0.4,0.5]);if(mQ>mu*mP+0.2)break}
  h=pick([1,1.5,2]);
  const a=(mQ-mu*mP)*G/(mP+mQ),Tn=mQ*(G-a),v=Math.sqrt(2*a*h),dist=v*v/(2*mu*G),tt=v/a;
  const parts=[
    P('Show that the particles move, and find the acceleration of the particles and the tension in the string.',list([a,Tn]),['B1 Maximum friction '+nx(mu*mP*G)+' N compared with the weight of Q, '+nx(mQ*G)+' N','M1 Newton\'s second law for P','M1 Newton\'s second law for Q','A1 Correct acceleration','A1 Correct tension'],{ph:'a, T'}),
    P('Find the speed of P when Q hits the floor.',num(v),['M1 Uses <i>v</i>² = 2<i>as</i> with the acceleration found','A1 Correct speed'],{u:MS1}),
    P('Assuming P does not reach the pulley, find the further distance P travels before stopping.',num(dist),['M1 After Q lands P decelerates at <i>μg</i>','M1 Uses 0 = <i>v</i>² − 2(<i>μg</i>)<i>s</i>','A1 Correct distance'],{u:'m'})];
  const sol=['Friction limit '+nx(mu)+' × '+mP+' × 9.8 = '+nx(mu*mP*G)+' N < '+nx(mQ*G)+' N, so it moves. Q: '+mQ+'g − T = '+mQ+'a; P: T − '+nx(mu*mP*G)+' = '+mP+'a. <b>a = '+n3(a)+' '+MS2+'</b>, <b>T = '+n3(Tn)+' N</b>.','v² = 2 × '+n3(a)+' × '+nx(h)+', <b>v = '+n3(v)+' '+MS1+'</b>.','Deceleration = '+nx(mu*G)+'; s = '+n3(v*v)+'/(2 × '+nx(mu*G)+') = <b>'+n3(dist)+' m</b>.'];
  if(lvl==='A*'){
    parts.push(P('Find the length of time for which the string is taut.',num(tt),['M1 Uses <i>v</i> = <i>at</i> (or <i>s</i> = ½<i>at</i>²)','A1 Correct time'],{u:'s'}));
    sol.push('t = '+n3(v)+'/'+n3(a)+' = <b>'+n3(tt)+' s</b>.');
    parts.push(P('Find the least value of the coefficient of friction for which the particles would remain at rest.',num(mQ/mP),['M1 Limiting friction <i>μ</i>'+mP+'<i>g</i> = '+mQ+'<i>g</i>','A1 Correct value'],{}));
    sol.push('μ × '+mP+'g = '+mQ+'g, so μ = <b>'+n3(mQ/mP)+'</b>.');
    parts.push(P('Explain why the tension in the string is zero while P is decelerating.',SELF,['B1 Q is at rest on the floor while P continues to move, so the string is slack']));
    sol.push('Q has landed and is at rest while P keeps moving, so the string is slack and T = 0.');
  }
  return mk({topic:'conn',name:'Particle on a rough table',lvl:lvl,p:{mP:mP,mQ:mQ,mu:mu,h:h,a:a,Tn:Tn,v:v,dist:dist,tt:tt}},
    '<p>A particle P of mass '+mP+' kg rests on a rough horizontal table. The coefficient of friction between P and the table is '+nx(mu)+'. P is attached to a particle Q of mass '+mQ+' kg by a light inextensible string which passes over a smooth pulley at the edge of the table. Q hangs '+nx(h)+' m above the floor and the system is released from rest with the string taut.</p>',parts,sol);
}
function genConnPlane(lvl){
  let mA,mB;for(;;){mA=pick([3,4,5,6]);mB=pick([2,3,4,5]);if(mB>mA*0.5+0.4)break}
  const d=pick([1.5,2,2.5,3]),a=(mB-mA*0.5)*G/(mA+mB),Tn=mB*(G-a),v=Math.sqrt(2*a*d),fs=v*v/G,tr=4*v/G,R=mA*G*Math.cos(Math.PI/6);
  const parts=[
    P('Find the acceleration of the particles and the tension in the string.',list([a,Tn]),['M1 Newton\'s second law for B','M1 Newton\'s second law for A along the plane','A1 Both equations correct','A1 Correct acceleration','A1 Correct tension'],{ph:'a, T'}),
    P('Find the speed of the particles when B has descended '+nx(d)+' m.',num(v),['M1 Uses <i>v</i>² = 2<i>as</i>','A1 Correct speed'],{u:MS1}),
    P('At this instant the string is cut. Find the further distance A moves up the plane before coming to instantaneous rest.',num(fs),['M1 Deceleration <i>g</i> sin 30°','M1 Uses <i>v</i>² = <i>u</i>² + 2<i>as</i> with <i>v</i> = 0','A1 Correct distance'],{u:'m'})];
  const sol=[mB+'g − T = '+mB+'a and T − '+mA+'g sin 30° = '+mA+'a. <b>a = '+n3(a)+' '+MS2+'</b>, <b>T = '+n3(Tn)+' N</b>.','v² = 2 × '+n3(a)+' × '+nx(d)+', <b>v = '+n3(v)+' '+MS1+'</b>.','Deceleration 4.9: s = '+n3(v*v)+'/9.8 = <b>'+n3(fs)+' m</b>.'];
  if(lvl==='A*'){
    parts.push(P('Find the time from the string being cut until A returns to the point where the string was cut.',num(tr),['M1 Uses <i>s</i> = 0 or 2<i>v</i>/<i>a</i> with <i>a</i> = <i>g</i> sin 30°','A1 Correct time'],{u:'s'}));
    sol.push('t = 2v/4.9 = <b>'+n3(tr)+' s</b>.');
    parts.push(P('Find the magnitude of the normal reaction on A, and state whether cutting the string changes it.',list([R]),['M1 Resolves perpendicular to the plane: <i>R</i> = <i>mg</i> cos 30°','A1 Correct value, unchanged by cutting the string (the string acts along the plane)'],{ph:'R'}));
    sol.push('R = '+mA+' × 9.8 × cos 30° = <b>'+n3(R)+' N</b>; unchanged, as the string has no component perpendicular to the plane.');
  }
  return mk({topic:'conn',name:'Particles on a smooth inclined plane',lvl:lvl,p:{mA:mA,mB:mB,d:d,a:a,Tn:Tn,v:v,fs:fs,tr:tr,R:R}},
    '<p>A particle A of mass '+mA+' kg lies on a smooth plane inclined at 30° to the horizontal. A is connected by a light inextensible string, passing over a smooth pulley at the top of the plane, to a particle B of mass '+mB+' kg which hangs vertically. The system is released from rest with the string taut.</p>',parts,sol);
}

/* ---------- 10. Friction ---------- */
function genFricSlope(lvl){
  const tn=pick([[0.6,0.8,'3/4'],[0.8,0.6,'4/3']]),sn=tn[0],cs=tn[1];
  const m=pick([4,5,6,8]),mu=pick([0.2,0.25,0.4,0.5]);const W=m*G;
  const aDown=G*(sn-mu*cs);
  const Xmin=(W*sn-mu*W*cs)/(cs+mu*sn),Xmax=W*(sn+mu*cs)/(cs-mu*sn);
  const Xb=Math.ceil(1.2*Xmax/10)*10,aUp=(Xb*cs-W*sn-mu*(W*cs+Xb*sn))/m;
  const parts=[
    P('Show that the box slides down the plane if released from rest, and find its acceleration.',num(aDown),['B1 Limiting friction <i>μ</i><i>mg</i> cos <i>α</i> compared with <i>mg</i> sin <i>α</i>','M1 Newton\'s second law down the plane','A1 Correct acceleration'],{u:MS2}),
    P('A horizontal force of magnitude <i>X</i> newtons, acting in the vertical plane containing the line of greatest slope, now pushes the box towards the plane. Find the range of values of <i>X</i> for which the box remains in equilibrium.',list([Xmin,Xmax]),['M1 Resolves perpendicular to the plane: <i>R</i> = <i>mg</i> cos <i>α</i> + <i>X</i> sin <i>α</i>','A1 Correct <i>R</i>','M1 Limiting friction, box about to slide up','A1 Upper limit','M1 Limiting friction, box about to slide down','A1 Lower limit'],{ph:'lower, upper'}),
    P('Find the acceleration of the box up the plane when <i>X</i> = '+Xb+'.',num(aUp),['M1 Finds <i>R</i> and the friction with <i>X</i> = '+Xb,'M1 Newton\'s second law up the plane','A1 Correct acceleration'],{u:MS2})];
  const sol=['R = '+m+'g × '+nx(cs)+' = '+n3(W*cs)+', friction limit '+n3(mu*W*cs)+' N &lt; '+n3(W*sn)+' N. <b>a = '+n3(aDown)+' '+MS2+'</b>.','R = '+n3(W*cs)+' + '+nx(sn)+'X. Down: '+nx(cs)+'X + '+nx(mu)+'(R) = '+n3(W*sn)+' gives <b>X = '+n3(Xmin)+'</b>. Up: '+nx(cs)+'X = '+n3(W*sn)+' + '+nx(mu)+'R gives <b>X = '+n3(Xmax)+'</b>. So '+n3(Xmin)+' ≤ X ≤ '+n3(Xmax)+'.','R = '+n3(W*cs+Xb*sn)+', F = '+n3(mu*(W*cs+Xb*sn))+'. '+nx(cs*Xb)+' − '+n3(W*sn)+' − '+n3(mu*(W*cs+Xb*sn))+' = '+m+'a: <b>a = '+n3(aUp)+' '+MS2+'</b>.'];
  if(lvl==='A*'){
    parts.push(P('Show that, whatever the value of <i>X</i>, the box could not be made to move up the plane if the coefficient of friction were '+nx(cs/sn)+' or more.',SELF,['M1 Limiting equation for sliding up: <i>X</i>(cos <i>α</i> − <i>μ</i> sin <i>α</i>) = <i>mg</i>(sin <i>α</i> + <i>μ</i> cos <i>α</i>)','M1 With <i>μ</i> ≥ cot <i>α</i> the bracket is ≤ 0','A1 (cso) Right side is positive, so no positive <i>X</i> satisfies it']));
    sol.push('X(cosα − μ sinα) = mg(sinα + μ cosα). For μ ≥ cot α = '+nx(cs/sn)+' the left bracket is ≤ 0 but the right side is positive, so no X works.');
  }
  return mk({topic:'fric',name:'Box on a rough slope with a horizontal push',lvl:lvl,p:{m:m,mu:mu,sn:sn,cs:cs,aDown:aDown,Xmin:Xmin,Xmax:Xmax,Xb:Xb,aUp:aUp}},
    '<p>A box of mass '+m+' kg is on a rough plane inclined at angle <i>α</i> to the horizontal, where tan <i>α</i> = '+tn[2]+'. The coefficient of friction between the box and the plane is '+nx(mu)+'. The box is modelled as a particle.</p>',parts,sol);
}
function genFricSledge(lvl){
  let th,d,v,mu,m,a;
  for(let i=0;i<500;i++){th=pick([20,25,30]);d=pick([40,50,60,80]);v=pick([10,12,14,15]);a=v*v/(2*d);const r=th*Math.PI/180;mu=(G*Math.sin(r)-a)/(G*Math.cos(r));if(mu>0.06&&mu<0.4)break}
  m=pick([30,40,50]);const r=th*Math.PI/180,dh=v*v/(2*mu*G),t1=v/a,t2=v/(mu*G);
  const parts=[
    P('Find the acceleration of the sledge down the slope.',num(a),['M1 Uses <i>v</i>² = <i>u</i>² + 2<i>as</i>','A1 Correct acceleration'],{u:MS2}),
    P('Find the coefficient of friction between the sledge and the slope.',num(mu),['M1 Resolves perpendicular to the slope: <i>R</i> = <i>mg</i> cos '+th+'°','M1 Newton\'s second law down the slope','A1 Correct equation','A1 Correct value of <i>μ</i>'],{}),
    P('The coefficient of friction between the sledge and the horizontal ground is the same. Find the distance the sledge slides on the horizontal ground before stopping.',num(dh),['M1 Deceleration <i>μg</i>','M1 Uses 0 = <i>v</i>² − 2(<i>μg</i>)<i>s</i>','A1 Correct distance'],{u:'m'})];
  const sol=[v+'² = 2a × '+d+', <b>a = '+n3(a)+' '+MS2+'</b>.',m+'a = '+m+'g sin '+th+'° − μ × '+m+'g cos '+th+'°, so μ = (9.8 sin '+th+'° − '+n3(a)+')/(9.8 cos '+th+'°) = <b>'+n3(mu)+'</b>.','Deceleration = μg = '+n3(mu*G)+'; s = '+v*v+'/(2 × '+n3(mu*G)+') = <b>'+n3(dh)+' m</b>.'];
  if(lvl==='A*'){
    parts.push(P('Find the total time for which the sledge is moving.',num(t1+t2),['M1 Time on the slope <i>v</i>/<i>a</i>','M1 Time on the ground <i>v</i>/(<i>μg</i>)','A1 Correct total'],{u:'s'}));
    sol.push('t = '+n3(t1)+' + '+n3(t2)+' = <b>'+n3(t1+t2)+' s</b>.');
  }
  return mk({topic:'fric',name:'Sledge on a rough slope and level ground',lvl:lvl,p:{th:th,d:d,v:v,m:m,a:a,mu:mu,dh:dh,tt:t1+t2}},
    '<p>A sledge of mass '+m+' kg is released from rest on a rough slope inclined at '+th+'° to the horizontal. After sliding '+d+' m down the slope it has speed '+v+' '+MS1+'. It then moves onto rough horizontal ground with its speed unchanged. The sledge is modelled as a particle.</p>',parts,sol);
}

/* ---------- 11. Forces ---------- */
function genForcesStrings(lvl){
  const ab=pick([[30,60],[30,30],[45,45],[60,60],[30,45],[45,60]]),al=ab[0]*Math.PI/180,be=ab[1]*Math.PI/180;
  const m=pick([4,5,6,8,10]),W=m*G,sn=Math.sin(al+be);
  const T1=W*Math.cos(be)/sn,T2=W*Math.cos(al)/sn;
  const parts=[P('Find the tension in each string.',list([T1,T2]),['M1 Resolves horizontally','M1 Resolves vertically','A1 Both equations correct','A1 Tension in AP','A1 Tension in BP'],{ph:'T(AP), T(BP)'}),P('Find the sum of the vertical components of the two tensions, and state what this shows.',num(W),['M1 Adds <i>T</i>₁ sin '+ab[0]+'° + <i>T</i>₂ sin '+ab[1]+'°','A1 Equals the weight '+nx(W)+' N, so the vertical forces balance'],{u:'N'})];
  const sol=['Horizontal: T₁cos '+ab[0]+'° = T₂cos '+ab[1]+'°. Vertical: T₁sin '+ab[0]+'° + T₂sin '+ab[1]+'° = '+nx(W)+'. <b>T(AP) = '+n3(T1)+' N, T(BP) = '+n3(T2)+' N</b>.','T₁ sin '+ab[0]+'° + T₂ sin '+ab[1]+'° = <b>'+n3(W)+' N</b>, equal to the weight, so the vertical forces balance.'];
  if(lvl==='A*'){
    const Tmax=Math.round(T2*1.15/5)*5,mm=Tmax*sn/(G*Math.cos(al));
    parts.push(P('String BP can sustain a maximum tension of '+Tmax+' N and string AP does not break. With the strings at these angles, find the greatest mass that can be suspended.',num(mm),['M1 Uses the relationship between the tension in BP and <i>mg</i>: <i>T</i>₂ = <i>mg</i> cos '+ab[0]+'°/sin '+(ab[0]+ab[1])+'°','M1 Sets <i>T</i>₂ = '+Tmax+' and solves for <i>m</i>','A1 Correct mass'],{u:'kg'}));
    sol.push('T₂ = mg cos '+ab[0]+'°/sin '+(ab[0]+ab[1])+'° = '+Tmax+', so <b>m = '+n3(mm)+' kg</b>.');
    return mk({topic:'forces',name:'Particle held by two strings',lvl:lvl,p:{m:m,al:ab[0],be:ab[1],T1:T1,T2:T2,Tmax:Tmax,mm:mm}},'<p>A particle P of mass '+m+' kg is held in equilibrium by two light inextensible strings AP and BP attached to fixed points A and B on the same horizontal level. AP makes an angle of '+ab[0]+'° and BP an angle of '+ab[1]+'° with the horizontal.</p>',parts,sol);
  }
  return mk({topic:'forces',name:'Particle held by two strings',lvl:lvl,p:{m:m,al:ab[0],be:ab[1],T1:T1,T2:T2}},'<p>A particle P of mass '+m+' kg is held in equilibrium by two light inextensible strings AP and BP attached to fixed points A and B on the same horizontal level. AP makes an angle of '+ab[0]+'° and BP an angle of '+ab[1]+'° with the horizontal.</p>',parts,sol);
}
function genForcesVec(lvl){
  const m=pick([2,3,4,5]),f1=[rnd(2,8),rnd(2,8)],a=[pick([0.5,1,1.5,-0.5,-1]),pick([-1.5,-1,-0.5,0.5,1])],u=[rnd(1,4),rnd(-3,3)],t=pick([2,4,5]);
  const F2=[m*a[0]-f1[0],m*a[1]-f1[1]],mag=Math.hypot(F2[0],F2[1]),bg=bearing(F2[0],F2[1]),vt=[u[0]+a[0]*t,u[1]+a[1]*t];
  const parts=[
    P('Find the force <b>F</b>₂.',vec(F2),['M1 Resultant force = mass × acceleration','M1 <b>F</b>₂ = <i>m</i><b>a</b> − <b>F</b>₁','A1 Correct vector'],{u:'N',ph:'e.g. 3i − 2j'}),
    P('Find the magnitude of <b>F</b>₂ and the bearing of its direction.',list([mag,bg],{mods:[0,360]}),['M1 Magnitude √(<i>p</i>² + <i>q</i>²)','M1 Bearing from tan⁻¹ with the correct quadrant','A1 Both values correct'],{ph:'magnitude, bearing'}),
    P('Find the velocity of P when <i>t</i> = '+t+'.',vec(vt),['M1 Uses <b>v</b> = <b>u</b> + <b>a</b><i>t</i>','A1 Correct vector'],{u:MS1,ph:'e.g. 3i − 2j'})];
  const sol=['<b>F</b>₁ + <b>F</b>₂ = '+m+'('+vH(a[0],a[1])+') = '+vH(m*a[0],m*a[1])+'. <b>F</b>₂ = <b>'+vH(F2[0],F2[1])+' N</b>.','|<b>F</b>₂| = √('+nx(F2[0])+'² + '+nx(F2[1])+'²) = <b>'+n3(mag)+' N</b>, bearing <b>'+n3(bg)+'°</b>.','<b>v</b> = ('+vH(u[0],u[1])+') + '+t+'('+vH(a[0],a[1])+') = <b>'+vH(vt[0],vt[1])+'</b>.'];
  if(lvl==='A*'){
    parts.push(P('A third horizontal force <b>F</b>₃ is now applied so that P moves with constant velocity. Find <b>F</b>₃.',vec([-m*a[0],-m*a[1]]),['M1 Resultant of the three forces is zero','A1 Correct vector'],{u:'N',ph:'e.g. 3i − 2j'}));
    sol.push('<b>F</b>₃ = −(<b>F</b>₁ + <b>F</b>₂) = <b>'+vH(-m*a[0],-m*a[1])+' N</b>.');
  }
  return mk({topic:'forces',name:'Resultant force and acceleration (vectors)',lvl:lvl,p:{m:m,f1:f1,a:a,u:u,t:t,F2:F2,mag:mag,bg:bg,vt:vt}},
    '<p>A particle P of mass '+m+' kg moves on a smooth horizontal plane under the action of two horizontal forces <b>F</b>₁ = ('+vH(f1[0],f1[1])+') N and <b>F</b>₂ N. The acceleration of P is ('+vH(a[0],a[1])+') '+MS2+'. At <i>t</i> = 0 the velocity of P is ('+vH(u[0],u[1])+') '+MS1+'. Here <b>i</b> and <b>j</b> are unit vectors due east and due north.</p>',parts,sol);
}

/* ---------- 12. Vectors ---------- */
let _v2=null;
function v2table(){
  if(_v2)return _v2;const out=[];
  for(let c=-4;c<=4;c++)for(const k of [1,2,3,-1,-2])for(let d=-4;d<=4;d++)for(let M=3;M<=13;M++){
    if(c===0&&d===0)continue;const A=1+k*k,B=2*(k*d-c),C=c*c+d*d-M*M,disc=B*B-4*A*C;if(disc<=0)continue;const sd=Math.round(Math.sqrt(disc));if(sd*sd!==disc)continue;
    const r1=(-B-sd)/(2*A),r2=(-B+sd)/(2*A);if(Number.isInteger(r1)&&Number.isInteger(r2)&&Math.abs(r1)<=6&&Math.abs(r2)<=6&&r1!==r2)out.push({c:c,k:k,d:d,M:M,r1:r1,r2:r2});
  }
  return(_v2=out);
}
function genVec2D(lvl){
  const e=pick(v2table()),c=e.c,k=e.k,d=e.d,M=e.M;
  const px=l=>l-c,py=l=>k*l+d;
  let q,w;do{q=[pick([3,4,-2,5]),pick([-1,2,-3,1])];w=pick([2,-1,3])}while(q[1]-w*q[0]===0);
  let l1=e.r1,mu=null;for(const l of [e.r1,e.r2]){const den=q[1]-w*q[0];if(Math.abs(den)>1e-9){l1=l;mu=(w*px(l)-py(l))/den;break}}
  if(mu===null){mu=0;}
  const lam=I('λ'),xt=c===0?lam:lam+(c>0?' − '+c:' + '+(-c)),yl=(k===1?'':k===-1?'−':k)+lam,yt=d===0?yl:yl+(d>0?' + '+d:' − '+(-d));
  const lamStar=(c-k*d)/(1+k*k),fmin=(lamStar-c)**2+(k*lamStar+d)**2;
  const parts=[
    P('Given that |<b>p</b>| = '+M+', find the two possible values of <i>λ</i>, smaller value first.',list([e.r1,e.r2]),['M1 Forms |<b>p</b>|² = '+M*M,'A1 Correct quadratic in <i>λ</i>','A1 Both values of <i>λ</i>'],{ph:'λ₁, λ₂'}),
    P('Find the bearing of <b>p</b> for each of these values of <i>λ</i>.',list([bearing(px(e.r1),py(e.r1)),bearing(px(e.r2),py(e.r2))],{mods:[360,360]}),['B1 First bearing','M1 Second bearing uses the correct quadrant','A1 Second bearing correct'],{ph:'bearing 1, bearing 2',u:'°'}),
    P('For the value <i>λ</i> = '+nx(l1)+', find the value of <i>μ</i> for which <b>p</b> + <i>μ</i><b>q</b> is parallel to <b>i</b> '+(w<0?'−':'+')+' '+(Math.abs(w)===1?'':Math.abs(w))+'<b>j</b>.',num(mu),['M1 Writes <b>p</b> + <i>μ</i><b>q</b> as a single vector','M1 Parallel condition: ratio of components','A1 Correct value of <i>μ</i>'],{})];
  const sol=['('+lam+' − '+c+')² + ('+yt+')² = '+M*M+' simplifies to '+(1+k*k)+'λ² + '+nx(2*(k*d-c))+'λ + '+nx(c*c+d*d-M*M)+' = 0, so <b>λ = '+e.r1+' or '+e.r2+'</b>.','λ = '+e.r1+': <b>p</b> = '+vH(px(e.r1),py(e.r1))+', bearing '+n3(bearing(px(e.r1),py(e.r1)))+'°. λ = '+e.r2+': <b>p</b> = '+vH(px(e.r2),py(e.r2))+', bearing '+n3(bearing(px(e.r2),py(e.r2)))+'°.','<b>p</b> + μ<b>q</b> = ('+nx(px(l1)+0)+' + '+q[0]+'μ)<b>i</b> + ('+nx(py(l1))+' + ('+q[1]+')μ)<b>j</b>; parallel to <b>i</b> + ('+w+')<b>j</b> requires second = '+w+' × first, so <b>μ = '+n3(mu)+'</b>.'];
  if(lvl==='A*'){
    parts.push(P('Show that |<b>p</b>| has a least value over all real <i>λ</i>, and find that value and the value of <i>λ</i> for which it occurs.',list([lamStar,Math.sqrt(fmin)]),['M1 Writes |<b>p</b>|² as a quadratic in <i>λ</i> and completes the square (or differentiates)','A1 Correct value of <i>λ</i>','A1 Correct least value of |<b>p</b>|'],{ph:'λ, least |p|'}));
    sol.push('|p|² = '+(1+k*k)+'λ² + '+nx(2*(k*d-c))+'λ + '+nx(c*c+d*d)+' is least at λ = <b>'+n3(lamStar)+'</b>, where |p|² = '+n3(fmin)+', so least |p| = <b>'+n3(Math.sqrt(fmin))+'</b>.');
  }
  return mk({topic:'vec',name:'A vector with an unknown parameter',lvl:lvl,p:{c:c,k:k,d:d,M:M,r1:e.r1,r2:e.r2,q:q,w:w,l1:l1,mu:mu,lamStar:lamStar,fmin:fmin}},
    '<p>The vectors <b>p</b> = ('+xt+')<b>i</b> + ('+yt+')<b>j</b>, where '+lam+' is a constant, and <b>q</b> = '+vH(q[0],q[1])+'.</p>',parts,sol);
}
function genVec3D(lvl){
  const quads=[[1,4,8],[2,3,6],[2,6,9],[4,4,7],[6,4,12],[3,4,12],[2,10,11],[4,8,8],[6,6,7],[1,2,2],[2,2,1],[4,1,8]];
  const qd=pick(quads).slice();for(let i=2;i>0;i--){const j=rnd(0,i);const t=qd[i];qd[i]=qd[j];qd[j]=t}
  const dv=qd.map(x=>x*pick([1,-1]));const A=[rnd(-4,4),rnd(-4,4),rnd(-4,4)],B=[A[0]+dv[0],A[1]+dv[1],A[2]+dv[2]];
  const L=Math.hypot(dv[0],dv[1],dv[2]),angz=deg(Math.acos(dv[2]/L));
  const rp=pick([[1,2],[1,3],[2,3]]),f=rp[0]/(rp[0]+rp[1]),Pv=[A[0]+f*dv[0],A[1]+f*dv[1],A[2]+f*dv[2]];
  const parts=[
    P('Find |AB|.',num(L),['M1 Finds <b>AB</b> = <b>OB</b> − <b>OA</b> and its magnitude','A1 Correct value'],{u:'units'}),
    P('Find the angle that AB makes with the positive <i>z</i>-axis, in degrees.',num(angz),['M1 Uses cos <i>θ</i> = (<b>k</b>-component)/|AB|','A1 Correct angle'],{u:'°'}),
    P('The point P lies on AB with AP : PB = '+rp[0]+' : '+rp[1]+'. Find the position vector of P.',vec(Pv),['M1 <b>OP</b> = <b>OA</b> + '+fr(rp[0],rp[0]+rp[1])+'<b>AB</b>','A1 Correct position vector'],{ph:'e.g. 3i − 2j + k'})];
  const sol=['<b>AB</b> = '+vH(dv[0],dv[1],dv[2])+', |AB| = √('+(dv[0]**2)+' + '+(dv[1]**2)+' + '+(dv[2]**2)+') = <b>'+nx(L)+'</b>.','cos θ = '+dv[2]+'/'+nx(L)+', <b>θ = '+n3(angz)+'°</b>.','<b>OP</b> = ('+vH(A[0],A[1],A[2])+') + '+rp[0]+'/'+(rp[0]+rp[1])+'('+vH(dv[0],dv[1],dv[2])+') = <b>'+vH(Pv[0],Pv[1],Pv[2])+'</b>.'];
  if(lvl==='A*'){
    const s=pick([3,4]),C=[A[0]+s*dv[0],A[1]+s*dv[1],A[2]+s*dv[2]];
    parts.push(P('The point C has position vector <i>a</i><b>i</b> + <i>b</i><b>j</b> + '+nx(C[2])+'<b>k</b>, and A, B and C lie on a straight line. Find <i>a</i> and <i>b</i>.',list([C[0],C[1]]),['M1 States that <b>AC</b> = <i>λ</i><b>AB</b>','M1 Uses the <b>k</b>-component to find <i>λ</i> = '+s,'A1 Both <i>a</i> and <i>b</i> correct'],{ph:'a, b'}));
    sol.push('λ = ('+nx(C[2])+' − ('+nx(A[2])+'))/'+nx(dv[2])+' = '+s+'. <b>a = '+nx(C[0])+', b = '+nx(C[1])+'</b>.');
    parts.push(P('Given that AB : BC = 1 : <i>r</i>, find the value of <i>r</i>.',num(s-1),['M1 <b>AC</b> = '+s+'<b>AB</b>, so <b>BC</b> = '+(s-1)+'<b>AB</b>','A1 Correct value'],{}));
    sol.push('AC = '+s+'AB so BC = '+(s-1)+'AB: <b>r = '+(s-1)+'</b>.');
  }
  return mk({topic:'vec',name:'Points and lines in three dimensions',lvl:lvl,p:{A:A,B:B,L:L,angz:angz,Pv:Pv}},
    '<p>The points A and B have position vectors ('+vH(A[0],A[1],A[2])+') and ('+vH(B[0],B[1],B[2])+') respectively, relative to a fixed origin O.</p>',parts,sol);
}
function genVecGeo(lvl){
  const fs=[[1,2],[1,3],[1,4],[2,3],[3,4]],pm=pick(fs),pn=pick(fs),m=pm[0]/pm[1],n=pn[0]/pn[1];
  const mu=(1-m)/(1-m*n),ca=1-mu,cb=mu*n,k=mu/(1-mu);
  const parts=[
    P('Find <b>OX</b> in terms of <b>a</b> and <b>b</b>. Enter the coefficient of <b>a</b> then the coefficient of <b>b</b> (fractions allowed).',list([ca,cb]),['M1 Writes <b>OX</b> = <b>a</b> + <i>μ</i><b>AQ</b>','M1 Writes <b>OX</b> = <b>b</b> + <i>λ</i><b>BP</b>','M1 Equates coefficients and solves the simultaneous equations','A1 Both coefficients correct'],{ph:'coeff a, coeff b'}),
    P('Find the value of <i>k</i> such that AX : XQ = <i>k</i> : 1.',num(k),['M1 AX : XQ = <i>μ</i> : (1 − <i>μ</i>)','A1 Correct value'],{})];
  const sol=['AQ = '+nx(n)+'<b>b</b> − <b>a</b>, BP = '+nx(m)+'<b>a</b> − <b>b</b>. <b>OX</b> = (1 − μ)<b>a</b> + '+nx(n)+'μ<b>b</b> = '+nx(m)+'λ<b>a</b> + (1 − λ)<b>b</b>. Solving: μ = '+n3(mu)+', so <b>OX = '+n3(ca)+'a + '+n3(cb)+'b</b>.','AX : XQ = μ : (1 − μ) = '+n3(mu)+' : '+n3(1-mu)+', so <b>k = '+n3(k)+'</b>.'];
  if(lvl==='A*'){
    const kk=cb/ca;
    parts.push(P('The line OX, produced, meets AB at M. Find the value of <i>k</i> such that AM : MB = <i>k</i> : 1.',num(kk),['M1 <b>OM</b> = <i>t</i><b>OX</b>, with coefficients of <b>a</b> and <b>b</b> summing to 1','M1 Finds the point dividing AB in the required ratio','A1 Correct value'],{}));
    sol.push('OM ∝ '+n3(ca)+'a + '+n3(cb)+'b, so M = ('+n3(ca)+'a + '+n3(cb)+'b)/'+n3(ca+cb)+'. AM : MB = '+n3(cb)+' : '+n3(ca)+', <b>k = '+n3(kk)+'</b>.');
  }
  return mk({topic:'vgeo',name:'Intersecting lines in a triangle',lvl:lvl,p:{m:m,n:n,ca:ca,cb:cb,k:k,mu:mu}},
    '<p>In triangle OAB, <b>OA</b> = <b>a</b> and <b>OB</b> = <b>b</b>. The point P lies on OA with OP : PA = '+pm[0]+' : '+(pm[1]-pm[0])+', and the point Q lies on OB with OQ : QB = '+pn[0]+' : '+(pn[1]-pn[0])+'. The lines AQ and BP meet at X.</p>',parts,sol);
}

/* ---------- 13. Relative motion ---------- */
function genRel(lvl){
  const ws=[[-3,-4],[3,4],[-4,3],[4,-3],[-6,8],[6,-8],[5,-12],[-12,5],[-3,4],[3,-4]];
  let w,vp,vq,r0,tst,dm,W2,dot,cr,tries=0;
  for(;;){
    w=pick(ws);vp=[rnd(2,6),rnd(-3,4)];vq=[vp[0]+w[0],vp[1]+w[1]];r0=[rnd(-10,25),rnd(-10,25)];W2=w[0]*w[0]+w[1]*w[1];
    dot=r0[0]*w[0]+r0[1]*w[1];cr=r0[0]*w[1]-r0[1]*w[0];tst=-dot/W2;dm=Math.abs(cr)/Math.sqrt(W2);tries++;
    if(tst>=1&&tst<=12&&Math.round(tst*10)/10===tst&&Number.isInteger(dm)&&dm>=2)break;
    if(tries>20000)break;
  }
  const r0m=Math.hypot(r0[0],r0[1]),pq=[r0[0]+w[0]*tst,r0[1]+w[1]*tst],bq=bearing(pq[0],pq[1]),W=Math.sqrt(W2);
  const B2=2*dot,C2=r0m*r0m;
  const parts=[];const sol=[];
  if(lvl==='A*'){
    parts.push(P('Show that, at time <i>t</i>, PQ² = '+W2+'<i>t</i>² '+(B2<0?'−':'+')+' '+Math.abs(B2)+'<i>t</i> + '+nx(C2)+'.',SELF,['M1 Position vectors of P and Q at time <i>t</i>','M1 <b>PQ</b> = <b>r</b><sub>Q</sub> − <b>r</b><sub>P</sub>','A1 (cso) Squares and adds the components to the printed expression']));
    sol.push('PQ = ('+nx(r0[0]+w[0]*0)+' '+sg(w[0],'t')+')<b>i</b> + ('+nx(r0[1])+sg(w[1],'t')+')<b>j</b>. Squaring and adding: '+W2+'t² '+(B2<0?'−':'+')+' '+Math.abs(B2)+'t + '+nx(C2)+'.');
  }
  parts.push(P('Find the time at which the ships are closest together, and the least distance between them.',list([tst,dm]),['M1 Writes PQ² as a quadratic and completes the square (or differentiates)','A1 Correct form, e.g. '+W2+'(<i>t</i> − '+nx(tst)+')² + '+nx(dm*dm),'A1 Time of closest approach','A1 Least distance'],{ph:'t, distance'}));
  sol.push('PQ² = '+W2+'(t − '+nx(tst)+')² + '+nx(dm*dm)+'. Closest at <b>t = '+nx(tst)+' h</b>, least distance <b>'+nx(dm)+' km</b>.');
  if(lvl==='A*'){
    parts.push(P('Find the time, after <i>t</i> = 0, at which the ships are again the same distance apart as at <i>t</i> = 0.',num(2*tst),['M1 Sets PQ² equal to its value at <i>t</i> = 0 (or uses symmetry about the minimum)','A1 Correct time'],{u:'h'}));
    sol.push('The quadratic is symmetric about t = '+nx(tst)+', so the other time is <b>'+nx(2*tst)+' h</b>.');
  }
  parts.push(P('At the time of closest approach, find the bearing of Q from P.',num(bq,{mod:360}),['M1 Finds <b>PQ</b> at that time','A1 Correct bearing'],{u:'°'}));
  sol.push('PQ = '+vH(pq[0],pq[1])+', bearing <b>'+n3(bq)+'°</b>.');
  return mk({topic:'rel',name:'Closest approach of two ships',lvl:lvl,p:{w:w,vp:vp,vq:vq,r0:r0,tst:tst,dm:dm,bq:bq}},
    '<p>Two ships P and Q move with constant velocities. Distances are in km and time <i>t</i> is in hours. At <i>t</i> = 0, P is at the origin O with velocity ('+vH(vp[0],vp[1])+') km h<sup>−1</sup>, and Q has position vector ('+vH(r0[0],r0[1])+') km and velocity ('+vH(vq[0],vq[1])+') km h<sup>−1</sup>, where <b>i</b> and <b>j</b> are due east and due north.</p>',parts,sol);
}

/* ================= STATISTICS ================= */
function erfS(x){let s=x,t=x;for(let n=1;n<100;n++){t*=-x*x/n;s+=t/(2*n+1)}return 2/Math.sqrt(Math.PI)*s}
function erfc(x){if(x<0)return 2-erfc(-x);if(x<3)return 1-erfS(x);let t=x;for(let k=80;k>=1;k--)t=x+(k/2)/t;return Math.exp(-x*x)/(Math.sqrt(Math.PI)*t)}
const Phi=z=>0.5*erfc(-z/Math.SQRT2);
function invPhi(p){let lo=-10,hi=10;for(let i=0;i<200;i++){const m=(lo+hi)/2;if(Phi(m)<p)lo=m;else hi=m}return(lo+hi)/2}
function pmf(n,p,k){if(k<0||k>n)return 0;let c=1;for(let i=1;i<=k;i++)c=c*(n-k+i)/i;return c*Math.pow(p,k)*Math.pow(1-p,n-k)}
function cdf(n,p,k){let s=0;for(let i=0;i<=k;i++)s+=pmf(n,p,i);return Math.min(1,s)}
const pp=x=>n3(x,3);
const sum=a=>a.reduce((s,x)=>s+x,0);
function tbl(h,rows){return '<table class="tb"><thead><tr>'+h.map(x=>'<th>'+x+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table>'}
const XB='<i>X</i>';

/* ---- binomial ---- */
function genBinom(lvl){
  const n=pick([10,12,15,20,25]),p=pick([0.1,0.15,0.2,0.25,0.3,0.4]);
  const r=Math.max(2,Math.round(n*p)+pick([-1,0,1])),a=Math.max(1,r-1),b=r+2;
  const cx=pick([{pl:'components',ph:'is independently defective',cnt:'defective components',one:'defective component'},{pl:'seeds',ph:'independently fails to germinate',cnt:'seeds that fail to germinate',one:'seed that fails to germinate'},{pl:'bulbs',ph:'is independently faulty',cnt:'faulty bulbs',one:'faulty bulb'}]);let qq=0,mm0=0,cond0=0;
  const E=n*p,V=n*p*(1-p),pe=pmf(n,p,r),pgt=1-cdf(n,p,r),pr=cdf(n,p,b)-cdf(n,p,a-1);
  const parts=[
    P('Write down the mean and the variance of '+XB+'.',list([E,V]),['B1 Mean <i>np</i> = '+nx(E),'B1 Variance <i>np</i>(1 − <i>p</i>) = '+nx(V)],{ph:'mean, variance'}),
    P('Find P('+XB+' = '+r+').',num(pe),['M1 Uses C('+n+', '+r+') <i>p</i><sup>'+r+'</sup>(1 − <i>p</i>)<sup>'+(n-r)+'</sup> or the binomial pd function','A1 Correct probability (awrt '+pp(pe)+')'],{}),
    P('Find P('+XB+' &gt; '+r+').',num(pgt),['M1 Uses 1 − P('+XB+' ≤ '+r+')','A1 Correct probability'],{})];
  const sol=['E(X) = '+n+' × '+nx(p)+' = <b>'+nx(E)+'</b>, Var(X) = '+n+' × '+nx(p)+' × '+nx(1-p)+' = <b>'+nx(V)+'</b>.','P(X = '+r+') = <b>'+pp(pe)+'</b>.','P(X &gt; '+r+') = 1 − P(X ≤ '+r+') = 1 − '+pp(cdf(n,p,r))+' = <b>'+pp(pgt)+'</b>.'];
  if(lvl==='A*'){
    const q=pick([0.9,0.95,0.99]);qq=q;let m=Math.ceil(Math.log(1-q)/Math.log(1-p));while(1-Math.pow(1-p,m)<=q)m++;while(m>1&&1-Math.pow(1-p,m-1)>q)m--;
    const cond=pmf(n,p,2)/(1-Math.pow(1-p,n));cond0=cond;
    parts.push(P('Find P('+a+' ≤ '+XB+' ≤ '+b+').',num(pr),['M1 Uses P('+XB+' ≤ '+b+') − P('+XB+' ≤ '+(a-1)+')','A1 Correct probability'],{}));
    sol.push('P('+a+' ≤ X ≤ '+b+') = '+pp(cdf(n,p,b))+' − '+pp(cdf(n,p,a-1))+' = <b>'+pp(pr)+'</b>.');
    parts.push(P('Find P('+XB+' = 2 | '+XB+' ≥ 1).',num(cond),['M1 Uses P(<i>A</i> | <i>B</i>) = P(<i>A</i> ∩ <i>B</i>)/P(<i>B</i>) with numerator P('+XB+' = 2)','M1 Denominator 1 − (1 − <i>p</i>)<sup>'+n+'</sup>','A1 Correct probability'],{}));
    sol.push('P(X = 2)/P(X ≥ 1) = '+pp(pmf(n,p,2))+'/'+pp(1-Math.pow(1-p,n))+' = <b>'+pp(cond)+'</b>.');
    parts.push(P('A larger sample of <i>m</i> items is taken. Find the least value of <i>m</i> for which the probability that the sample contains at least one '+cx.one+' exceeds '+q+'.',num(m),['M1 Forms 1 − (1 − '+nx(p)+')<sup><i>m</i></sup> &gt; '+q,'M1 Uses logarithms (or trial) with a correct inequality direction (dividing by a negative)','A1 Correct least integer <i>m</i>'],{}));
    sol.push('(1 − '+nx(p)+')^m &lt; '+nx(1-q)+', so m &gt; ln '+nx(1-q)+' / ln '+nx(1-p)+' = '+n3(Math.log(1-q)/Math.log(1-p),4)+'. Least <b>m = '+m+'</b>.');mm0=m;
  }
  return mk({topic:'binom',name:'Binomial probabilities',lvl:lvl,p:{n:n,p:p,r:r,a:a,b:b,q:qq,m:mm0}},
    '<p>In a large batch of '+cx.pl+', each one '+cx.ph+' with probability '+nx(p)+'. A random sample of '+n+' is taken and '+XB+' is the number of '+cx.cnt+' in the sample. '+XB+' ~ B('+n+', '+nx(p)+').</p>',parts,sol);
}

/* ---- normal ---- */
function genNormal(lvl){
  let mu,sg;do{mu=pick([40,50,60,70,100,120,150]);sg=pick([2,3,4,5,6,8,10,12])}while(sg*4>mu);
  const z1=pick([0.5,1,1.5,2]),a=+(mu+z1*sg).toFixed(1),lo=+(mu-pick([0.5,1,1.5])*sg).toFixed(1),hi=+(mu+pick([0.5,1,1.5])*sg).toFixed(1);
  const pgt=1-Phi((a-mu)/sg),pbt=Phi((hi-mu)/sg)-Phi((lo-mu)/sg),pk=pick([0.1,0.2,0.25,0.75,0.8,0.9,0.95]),kk=mu+sg*invPhi(pk);
  const parts=[
    P('Find P('+XB+' &gt; '+nx(a)+').',num(pgt),['M1 Standardises or uses the normal cd function with mean '+mu+' and standard deviation '+sg,'A1 Correct probability (awrt '+pp(pgt)+')'],{}),
    P('Find P('+nx(lo)+' &lt; '+XB+' &lt; '+nx(hi)+').',num(pbt),['M1 Correct limits and distribution','A1 Correct probability'],{}),
    P('Find the value of <i>k</i> such that P('+XB+' &lt; <i>k</i>) = '+nx(pk)+'.',num(kk),['M1 Uses the inverse normal function (or <i>z</i> = '+n3(invPhi(pk),4)+' from tables)','M1 Rescales: <i>k</i> = <i>μ</i> + <i>zσ</i>','A1 Correct value (awrt '+n3(kk,4)+')'],{})];
  const sol=['P(X &gt; '+nx(a)+') = P(Z &gt; '+n3((a-mu)/sg,3)+') = <b>'+pp(pgt)+'</b>.','P('+nx(lo)+' &lt; X &lt; '+nx(hi)+') = <b>'+pp(pbt)+'</b>.','z = '+n3(invPhi(pk),4)+', so k = '+mu+' + '+n3(invPhi(pk),4)+' × '+sg+' = <b>'+n3(kk,4)+'</b>.'];
  let stem='<p>The random variable '+XB+' ~ N('+mu+', '+sg+'<sup>2</sup>).</p>';
  if(lvl==='A*'){
    const nn=pick([10,12,15,20]);const pb=1-cdf(nn,pgt,1);
    parts.push(P('A random sample of '+nn+' independent observations of '+XB+' is taken. Find the probability that at least 2 of them exceed '+nx(a)+'.',num(pb),['M1 Identifies a binomial model B('+nn+', '+pp(pgt)+') with <i>p</i> = P('+XB+' &gt; '+nx(a)+')','M1 Uses 1 − P(<i>Y</i> ≤ 1)','A1 Correct probability'],{}));
    sol.push('Y ~ B('+nn+', '+pp(pgt)+'). P(Y ≥ 2) = 1 − P(Y ≤ 1) = <b>'+pp(pb)+'</b>.');
    const mu2=pick([30,40,50,60]),s2=pick([4,5,10]),zA=pick([-1,-1.5]),zB=pick([1,1.5,2]);
    const c1=+(mu2+zA*s2).toFixed(1),c2=+(mu2+zB*s2).toFixed(1),q1=+Phi(zA).toFixed(4),q2=+(1-Phi(zB)).toFixed(4);
    const za=invPhi(q1),zb=invPhi(1-q2),sig=(c2-c1)/(zb-za),mm=c1-sig*za;
    parts.push(P('The random variable <i>Y</i> is normally distributed with mean <i>μ</i> and standard deviation <i>σ</i>. P(<i>Y</i> &lt; '+nx(c1)+') = '+nx(q1)+' and P(<i>Y</i> &gt; '+nx(c2)+') = '+nx(q2)+'. Find <i>μ</i> and <i>σ</i>.',list([mm,sig]),['M1 Uses the inverse normal function to find <i>z</i> = '+n3(za,4)+' for the first probability','M1 Finds <i>z</i> = '+n3(zb,4)+' for the second (using 1 − '+nx(q2)+')','M1 Forms two simultaneous equations (<i>c</i> − <i>μ</i>)/<i>σ</i> = <i>z</i>','A1 <i>σ</i> correct','A1 <i>μ</i> correct'],{ph:'μ, σ'}));
    sol.push('('+nx(c1)+' − μ)/σ = '+n3(za,4)+' and ('+nx(c2)+' − μ)/σ = '+n3(zb,4)+'. Subtract: σ = '+nx(c2-c1)+'/'+n3(zb-za,4)+' = <b>'+n3(sig,4)+'</b>, μ = <b>'+n3(mm,4)+'</b>.');
    stem+='<p>In this question give probabilities to 3 significant figures unless told otherwise.</p>';
    return mk({topic:'normal',name:'Normal distribution with a binomial link',lvl:lvl,p:{mu:mu,sg:sg,a:a,lo:lo,hi:hi,pk:pk,nn:nn,c1:c1,c2:c2,q1:q1,q2:q2}},stem,parts,sol);
  }
  return mk({topic:'normal',name:'Normal distribution calculations',lvl:lvl,p:{mu:mu,sg:sg,a:a,lo:lo,hi:hi,pk:pk}},stem,parts,sol);
}

/* ---- hypothesis test: binomial ---- */
function genHtBin(lvl){
  let n,p0,tail,c,c1,c2,x;
  for(let i=0;i<5000;i++){
    n=pick([20,25,30,40,50]);p0=pick([0.1,0.15,0.2,0.25,0.3,0.4,0.5]);tail=pick(['lower','upper']);
    c1=-1;for(let k=0;k<=n;k++){if(cdf(n,p0,k)<=0.05)c1=k;else break}
    c2=n+1;for(let k=n;k>=0;k--){if(1-cdf(n,p0,k-1)<=0.05)c2=k;else break}
    if(c1<1||c2>n-1)continue;c=tail==='lower'?c1:c2;
    x=tail==='lower'?pick([c1-1,c1,c1+1,c1+2]):pick([c2-2,c2-1,c2,c2+1]);if(x<0||x>n)continue;
    if(Math.abs((tail==='lower'?cdf(n,p0,x):1-cdf(n,p0,x-1))-0.05)<0.004)continue;
    break;
  }
  const lower=tail==='lower',pval=lower?cdf(n,p0,x):1-cdf(n,p0,x-1),lev=lower?cdf(n,p0,c):1-cdf(n,p0,c-1),rej=pval<=0.05;
  const w=lower?'decreased':'increased',cmp=lower?'≤':'≥',H1=lower?'<':'>';
  const parts=[
    P('State suitable hypotheses for a test of whether the proportion has '+w+'.',SELF,['B1 H₀: <i>p</i> = '+nx(p0),'B1 H₁: <i>p</i> '+H1+' '+nx(p0)+' (one-tailed)']),
    P('Find the probability of observing '+(lower?'at most ':'at least ')+x+' successes if H₀ is true.',num(pval),['M1 Defines '+XB+' ~ B('+n+', '+nx(p0)+') under H₀ and uses '+(lower?'P(<i>X</i> ≤ '+x+')':'1 − P(<i>X</i> ≤ '+(x-1)+')'),'A1 Correct probability (awrt '+pp(pval)+')'],{}),
    P('Using a 5% significance level, state your conclusion in context.',SELF,['M1 Compares '+pp(pval)+' with 0.05','A1 '+(rej?'Reject H₀: there is evidence that the proportion has '+w:'Do not reject H₀: insufficient evidence that the proportion has '+w)+', stated in context (not "proved")']),
    P('Find the critical region for the test at the 5% significance level, and state the actual significance level (enter the critical value then the level).',list([c,lev]),['M1 Searches for the largest (smallest) value with probability not exceeding 0.05 using cumulative probabilities','A1 Correct critical value '+c+' (CR: <i>X</i> '+cmp+' '+c+')','B1 Actual significance level '+pp(lev)],{ph:'critical value, level'})];
  const sol=['H₀: p = '+nx(p0)+', H₁: p '+H1+' '+nx(p0)+'.','Under H₀, X ~ B('+n+', '+nx(p0)+'). P(X '+cmp+' '+x+') = <b>'+pp(pval)+'</b>.',pp(pval)+(rej?' &lt; 0.05: reject H₀. There is evidence that the proportion has '+w+'.':' &gt; 0.05: do not reject H₀. There is not enough evidence that the proportion has '+w+'.'),'P(X '+cmp+' '+c+') = '+pp(lev)+' ≤ 0.05 but P(X '+cmp+' '+(lower?c+1:c-1)+') &gt; 0.05. Critical region X '+cmp+' <b>'+c+'</b>, actual significance level <b>'+pp(lev)+'</b>.'];
  if(lvl==='A*'){
    const lv2=cdf(n,p0,c1)+1-cdf(n,p0,c2-1);
    parts.push(P('A second researcher uses the same sample size but tests H₁: <i>p</i> ≠ '+nx(p0)+' at the 10% significance level, with no more than 5% in each tail. Find the critical region, giving <i>c</i><sub>1</sub> and <i>c</i><sub>2</sub> where the region is <i>X</i> ≤ <i>c</i><sub>1</sub> or <i>X</i> ≥ <i>c</i><sub>2</sub>.',list([c1,c2]),['M1 Lower tail: largest <i>c</i><sub>1</sub> with P(<i>X</i> ≤ <i>c</i><sub>1</sub>) ≤ 0.05','M1 Upper tail: smallest <i>c</i><sub>2</sub> with P(<i>X</i> ≥ <i>c</i><sub>2</sub>) ≤ 0.05','A1 <i>c</i><sub>1</sub> = '+c1,'A1 <i>c</i><sub>2</sub> = '+c2],{ph:'c1, c2'}));
    sol.push('Lower: P(X ≤ '+c1+') = '+pp(cdf(n,p0,c1))+' ≤ 0.05. Upper: P(X ≥ '+c2+') = '+pp(1-cdf(n,p0,c2-1))+' ≤ 0.05. <b>X ≤ '+c1+' or X ≥ '+c2+'</b>.');
    parts.push(P('Find the actual probability of a Type I error for this test (the actual significance level).',num(lv2),['M1 Adds the two tail probabilities','A1 Correct value'],{}));
    sol.push('P(X ≤ '+c1+') + P(X ≥ '+c2+') = '+pp(cdf(n,p0,c1))+' + '+pp(1-cdf(n,p0,c2-1))+' = <b>'+pp(lv2)+'</b>.');
  }
  return mk({topic:'htbin',name:'Hypothesis test for a proportion',lvl:lvl,p:{n:n,p0:p0,tail:tail,x:x,c:c,c1:c1,c2:c2,pval:pval,lev:lev}},
    '<p>A company claims that '+Math.round(p0*100)+'% of its customers renew their contract. A survey of '+n+' randomly selected customers finds that '+x+' of them have renewed. The manager believes that the true proportion has '+w+'.</p>',parts,sol);
}

/* ---- hypothesis test: normal mean ---- */
function genHtNorm(lvl){
  const mu0=pick([50,60,80,100,200]),sg=pick([4,5,8,10,12]),n=pick([9,16,25,36,49]),SE=sg/Math.sqrt(n),tail=pick(['lower','upper']);
  const k=pick([1.2,1.5,1.8,2.0,2.3]),lower=tail==='lower';
  const xb=+(mu0+(lower?-1:1)*k*SE).toFixed(1),z=(xb-mu0)/SE,pval=lower?Phi(z):1-Phi(z),rej=pval<=0.05;
  const w=lower?'decreased':'increased',H1=lower?'&lt;':'&gt;',cmp=lower?'≤':'≥',cv=mu0+(lower?-1:1)*invPhi(0.95)*SE;
  const parts=[
    P('Write down the distribution of the sample mean <span style="text-decoration:overline"><i>X</i></span> under H₀, and find its standard deviation.',num(SE),['B1 Sample mean ~ N('+nx(mu0)+', '+sg+'²/'+n+')','M1 Standard error <i>σ</i>/√<i>n</i>','A1 Correct value'],{}),
    P('Find the <i>p</i>-value for the observed sample mean.',num(pval),['M1 Standardises, or uses P('+'<span style="text-decoration:overline"><i>X</i></span> '+cmp+' '+nx(xb)+') with the correct standard deviation','A1 Correct <i>p</i>-value (awrt '+pp(pval)+')'],{}),
    P('Test, at the 5% significance level, whether the mean has '+w+'. State your conclusion in context.',SELF,['B1 H₀: <i>μ</i> = '+nx(mu0)+', H₁: <i>μ</i> '+(lower?'&lt;':'&gt;')+' '+nx(mu0),'M1 Compares '+pp(pval)+' with 0.05','A1 '+(rej?'Reject H₀: evidence that the mean has '+w:'Do not reject H₀: not enough evidence that the mean has '+w)]),
    P('Find the critical region for <span style="text-decoration:overline"><i>X</i></span> at the 5% significance level (give the critical value).',num(cv),['M1 Uses the inverse normal function for P = 0.05 (<i>z</i> = '+n3(invPhi(0.95),4)+')','M1 <i>μ</i> '+(lower?'−':'+')+' <i>z</i> × standard error','A1 Correct critical value (awrt '+n3(cv,4)+')'],{})];
  const sol=['<span style="text-decoration:overline">X</span> ~ N('+nx(mu0)+', '+sg+'²/'+n+'). Standard deviation = '+sg+'/√'+n+' = <b>'+n3(SE,4)+'</b>.','z = ('+nx(xb)+' − '+nx(mu0)+')/'+n3(SE,4)+' = '+n3(z,4)+', so p-value = <b>'+pp(pval)+'</b>.','H₀: μ = '+nx(mu0)+', H₁: μ '+H1+' '+nx(mu0)+'. '+pp(pval)+(rej?' &lt; 0.05: reject H₀; there is evidence the mean has '+w+'.':' &gt; 0.05: do not reject H₀; not enough evidence the mean has '+w+'.'),'Critical value = '+nx(mu0)+' '+(lower?'−':'+')+' '+n3(invPhi(0.95),4)+' × '+n3(SE,4)+' = <b>'+n3(cv,4)+'</b>. CR: sample mean '+cmp+' this value.'];
  if(lvl==='A*'){
    const d=Math.abs(xb-mu0),zc=invPhi(0.95);let nn=Math.floor(Math.pow(zc*sg/d,2))+1;
    const l2=mu0-1.959963985*SE,u2=mu0+1.959963985*SE;
    parts.push(P('Another researcher tests H₁: <i>μ</i> ≠ '+nx(mu0)+' at the 5% significance level with the same sample size. Find the critical region, giving the lower and upper critical values.',list([l2,u2]),['M1 Uses <i>z</i> = ±1.96 (2.5% in each tail)','M1 <i>μ</i> ± 1.96 × standard error','A1 Lower value','A1 Upper value'],{ph:'lower, upper'}));
    sol.push(nx(mu0)+' ± 1.96 × '+n3(SE,4)+' gives <b>'+n3(l2,4)+'</b> and <b>'+n3(u2,4)+'</b>: CR is below the first or above the second.');
    parts.push(P('Suppose the sample mean were again '+nx(xb)+' but from a larger sample of size <i>m</i>. Find the least <i>m</i> for which the one-tailed test at 5% would reject H₀.',num(nn),['M1 Forms |'+nx(xb)+' − '+nx(mu0)+'|/(<i>σ</i>/√<i>m</i>) &gt; '+n3(zc,4),'M1 Rearranges to <i>m</i> &gt; ('+n3(zc,4)+' × '+sg+'/'+n3(d,3)+')²','A1 Least integer <i>m</i>'],{}));
    sol.push('√m &gt; '+n3(zc,4)+' × '+sg+'/'+n3(d,3)+' = '+n3(zc*sg/d,4)+', so m &gt; '+n3(Math.pow(zc*sg/d,2),4)+'. Least <b>m = '+nn+'</b>.');
  }
  return mk({topic:'htnorm',name:'Hypothesis test for a normal mean',lvl:lvl,p:{mu0:mu0,sg:sg,n:n,xb:xb,tail:tail,SE:SE,pval:pval,cv:cv}},
    '<p>The masses of packets from a machine are normally distributed with mean '+nx(mu0)+' g and standard deviation '+sg+' g. After a service, a random sample of '+n+' packets has mean mass '+nx(xb)+' g. A manager wants to test whether the mean mass has '+w+', assuming the standard deviation is unchanged.</p>',parts,sol);
}

/* ---- probability: Venn and independence ---- */
function genVenn(lvl){
  const a=pick([0.2,0.25,0.3,0.4,0.5,0.6]),b=pick([0.2,0.25,0.3,0.4,0.5]);
  let c;if(rand()<0.5)c=+(a*b).toFixed(4);else{const cs=[];for(let k=1;k<=11;k++){const v=k*0.05;if(v<Math.min(a,b)-1e-9&&Math.abs(v-a*b)>1e-6&&a+b-v<=0.951)cs.push(+v.toFixed(2))}c=cs.length?pick(cs):+(a*b).toFixed(4)}
  const u=a+b-c,indep=Math.abs(c-a*b)<1e-9,cond=c/b,neither=1-u;
  const parts=[
    P('Find P(<i>A</i> ∪ <i>B</i>).',num(u),['M1 Uses P(<i>A</i> ∪ <i>B</i>) = P(<i>A</i>) + P(<i>B</i>) − P(<i>A</i> ∩ <i>B</i>)','A1 Correct value'],{}),
    P('Find P(<i>A</i> | <i>B</i>).',num(cond),['M1 Uses P(<i>A</i> ∩ <i>B</i>)/P(<i>B</i>)','A1 Correct value'],{}),
    P('Find P(<i>A</i>′ ∩ <i>B</i>′).',num(neither),['M1 Uses 1 − P(<i>A</i> ∪ <i>B</i>)','A1 Correct value'],{}),
    P('Determine whether <i>A</i> and <i>B</i> are statistically independent. Show your working.',SELF,['M1 Calculates P(<i>A</i>) × P(<i>B</i>) = '+nx(a*b),'A1 '+(indep?'Equals P(<i>A</i> ∩ <i>B</i>) = '+nx(c)+', so independent':'Does not equal P(<i>A</i> ∩ <i>B</i>) = '+nx(c)+', so not independent')+' (a comparison and a conclusion)'])];
  const sol=['P(A ∪ B) = '+nx(a)+' + '+nx(b)+' − '+nx(c)+' = <b>'+nx(u)+'</b>.','P(A | B) = '+nx(c)+'/'+nx(b)+' = <b>'+pp(cond)+'</b>.','1 − '+nx(u)+' = <b>'+nx(neither)+'</b>.','P(A)P(B) = '+nx(a)+' × '+nx(b)+' = '+nx(a*b)+(indep?' = P(A ∩ B), so <b>A and B are independent</b>.':' ≠ '+nx(c)+' = P(A ∩ B), so <b>A and B are not independent</b>.')];
  if(lvl==='A*'){
    const a2=pick([0.2,0.25,0.3,0.4,0.5,0.6]),y=pick([0.2,0.25,0.3,0.4,0.5]),u2=+(a2+y-a2*y).toFixed(4),one=a2*(1-y)+y*(1-a2);
    parts.push(P('Events <i>X</i> and <i>Y</i> are independent, with P(<i>X</i>) = '+nx(a2)+' and P(<i>X</i> ∪ <i>Y</i>) = '+nx(u2)+'. Find P(<i>Y</i>).',num(y),['M1 Uses P(<i>X</i> ∪ <i>Y</i>) = P(<i>X</i>) + P(<i>Y</i>) − P(<i>X</i>)P(<i>Y</i>)','M1 Rearranges for P(<i>Y</i>): P(<i>Y</i>) = (P(<i>X</i> ∪ <i>Y</i>) − P(<i>X</i>))/(1 − P(<i>X</i>))','A1 Correct value'],{}));
    sol.push('Let P(Y) = y: '+nx(u2)+' = '+nx(a2)+' + y − '+nx(a2)+'y, so y(1 − '+nx(a2)+') = '+nx(u2-a2)+' and <b>y = '+nx(y)+'</b>.');
    parts.push(P('Find the probability that exactly one of <i>X</i> and <i>Y</i> occurs.',num(one),['M1 P(<i>X</i>)P(<i>Y</i>′) + P(<i>X</i>′)P(<i>Y</i>)','A1 Correct value'],{}));
    sol.push(nx(a2)+' × '+nx(1-y)+' + '+nx(1-a2)+' × '+nx(y)+' = <b>'+pp(one)+'</b>.');
    return mk({topic:'prob',name:'Venn diagrams and independence',lvl:lvl,p:{a:a,b:b,c:c,a2:a2,y:y}},'<p>Events <i>A</i> and <i>B</i> are such that P(<i>A</i>) = '+nx(a)+', P(<i>B</i>) = '+nx(b)+' and P(<i>A</i> ∩ <i>B</i>) = '+nx(c)+'.</p>',parts,sol);
  }
  return mk({topic:'prob',name:'Venn diagrams and independence',lvl:lvl,p:{a:a,b:b,c:c}},'<p>Events <i>A</i> and <i>B</i> are such that P(<i>A</i>) = '+nx(a)+', P(<i>B</i>) = '+nx(b)+' and P(<i>A</i> ∩ <i>B</i>) = '+nx(c)+'.</p>',parts,sol);
}

/* ---- probability: tree diagrams ---- */
function genTree(lvl){
  const r=rnd(3,5),b=rnd(2,4),g=rnd(1,3),N=r+b+g;const cnt=[r,b,g];
  function seqs(k){let out=[{c:[],pr:1,left:cnt.slice()}];for(let i=0;i<k;i++){const nx2=[];out.forEach(s=>{const tot=s.left.reduce((x,y)=>x+y,0);for(let j=0;j<3;j++)if(s.left[j]>0){const l=s.left.slice();l[j]--;nx2.push({c:s.c.concat(j),pr:s.pr*s.left[j]/tot,left:l})}});out=nx2}return out}
  const S2=seqs(2),pr=f=>S2.filter(f).reduce((s,x)=>s+x.pr,0);
  const same=pr(s=>s.c[0]===s.c[1]),oneBlue=pr(s=>s.c.indexOf(1)>=0),rr=pr(s=>s.c[0]===0&&s.c[1]===0),anyR=pr(s=>s.c.indexOf(0)>=0),cond=rr/anyR;
  const parts=[
    P('Find the probability that the two balls are the same colour.',num(same),['M1 Draws or uses a tree: P(RR) + P(BB) + P(GG) with the second-draw denominators '+(N-1),'M1 Adds the three products','A1 Correct probability'],{}),
    P('Find the probability that at least one ball is blue.',num(oneBlue),['M1 Uses 1 − P(no blue) (or adds the cases)','A1 Correct probability'],{}),
    P('Given that at least one ball is red, find the probability that both balls are red.',num(cond),['M1 Uses P(<i>A</i> | <i>B</i>) = P(<i>A</i> ∩ <i>B</i>)/P(<i>B</i>)','M1 P(both red) = '+r+'/'+N+' × '+(r-1)+'/'+(N-1)+' and P(at least one red) = 1 − P(no red)','A1 Correct probability'],{})];
  const sol=['P(same) = ('+r+'×'+(r-1)+' + '+b+'×'+(b-1)+' + '+g+'×'+(g-1)+')/('+N+'×'+(N-1)+') = <b>'+pp(same)+'</b>.','P(at least one blue) = 1 − '+(N-b)+'×'+(N-b-1)+'/('+N+'×'+(N-1)+') = <b>'+pp(oneBlue)+'</b>.','P(RR) = '+pp(rr)+', P(at least one red) = '+pp(anyR)+'. Ratio = <b>'+pp(cond)+'</b>.'];
  if(lvl==='A*'){
    const S3=seqs(3),pr3=f=>S3.filter(f).reduce((s,x)=>s+x.pr,0);
    const two=pr3(s=>s.c.filter(v=>v===0).length===2),allDiff=pr3(s=>s.c[0]!==s.c[1]&&s.c[0]!==s.c[2]&&s.c[1]!==s.c[2]);
    const diff12=pr(s=>s.c[0]!==s.c[1]),g3=pr3(s=>s.c[0]!==s.c[1]&&s.c[2]===2)/diff12;
    parts.push(P('A third ball is now taken (still without replacement). Find the probability that exactly two of the three balls are red.',num(two),['M1 Identifies the three orders RRX, RXR, XRR with X not red','M1 Correct products of fractions for each order','A1 Correct probability'],{}));
    sol.push('Sum over the three orders: <b>'+pp(two)+'</b>.');
    parts.push(P('Given that the first two balls are different colours, find the probability that the third ball is green.',num(g3),['M1 Conditional probability set up: P(first two different and third green)/P(first two different)','M1 Considers each different-colour pair separately','A1 Correct probability'],{}));
    sol.push('P(first two different) = '+pp(diff12)+'. P(different and third green) = '+pp(g3*diff12)+'. Ratio = <b>'+pp(g3)+'</b>.');
    parts.push(P('Find the probability that all three balls are different colours.',num(allDiff),['M1 Considers all 6 orders (or 6 × one order)','A1 Correct probability'],{}));
    sol.push('6 × ('+r+'×'+b+'×'+g+')/('+N+'×'+(N-1)+'×'+(N-2)+') = <b>'+pp(allDiff)+'</b>.');
  }
  return mk({topic:'tree',name:'Tree diagrams without replacement',lvl:lvl,p:{r:r,b:b,g:g}},
    '<p>A bag contains '+r+' red balls, '+b+' blue balls and '+g+' green ball'+(g>1?'s':'')+'. Two balls are taken at random from the bag, one after the other, without replacement.</p>',parts,sol);
}

/* ---- data: mean and standard deviation ---- */
function genSdata(lvl){
  const base=pick([20,30,40,50,60]),m=rnd(7,9);let x=[];
  for(let i=0;i<m;i++)x.push(base+rnd(-12,15));const M=base+rnd(38,52);x.push(M);
  const n=x.length,sx=sum(x),sxx=sum(x.map(v=>v*v)),mean=sx/n,sd=Math.sqrt(sxx/n-mean*mean);
  const lim=mean+2*sd,isOut=M>lim,cc=pick([base-10,base,base+10]),dd=pick([2,4,5]);
  const parts=[
    P('Calculate the mean and the standard deviation of the data.',list([mean,sd]),['B1 Mean = '+nx(sx)+'/'+n,'M1 Uses <i>σ</i> = √(Σ<i>x</i>²/<i>n</i> − mean²)','A1 Correct standard deviation (awrt '+n3(sd,4)+')'],{ph:'mean, sd'}),
    P('A value is defined to be an outlier if it is more than 2 standard deviations above the mean. Find the upper boundary for outliers, and determine whether '+M+' is an outlier.',num(lim),['M1 Mean + 2 × standard deviation','A1 Boundary awrt '+n3(lim,4),'B1 Conclusion: '+M+(isOut?' &gt; boundary so it is an outlier':' &lt; boundary so it is not an outlier')],{}),
    P('Each value <i>x</i> is coded using <i>y</i> = (<i>x</i> − '+cc+')/'+dd+'. Find the mean and standard deviation of the coded values <i>y</i>.',list([(mean-cc)/dd,sd/dd]),['M1 Mean of <i>y</i> = (mean − '+cc+')/'+dd,'M1 Standard deviation of <i>y</i> = <i>σ</i>/'+dd+' (the subtraction has no effect)','A1 Both correct'],{ph:'mean, sd'})];
  const sol=['Mean = '+nx(sx)+'/'+n+' = <b>'+n3(mean,4)+'</b>. σ = √('+nx(sxx)+'/'+n+' − '+n3(mean,4)+'²) = <b>'+n3(sd,4)+'</b>.','Boundary = '+n3(mean,4)+' + 2 × '+n3(sd,4)+' = <b>'+n3(lim,4)+'</b>. '+M+(isOut?' exceeds this, so it is an outlier.':' is below this, so it is not an outlier.'),'Mean of y = ('+n3(mean,4)+' − '+cc+')/'+dd+' = <b>'+n3((mean-cc)/dd,4)+'</b>; sd of y = '+n3(sd,4)+'/'+dd+' = <b>'+n3(sd/dd,4)+'</b>.'];
  if(lvl==='A*'){
    const n1=n-1,s1=sx-M,s2=sxx-M*M,mean1=s1/n1,sd1=Math.sqrt(s2/n1-mean1*mean1);
    parts.push(P('The value '+M+' is removed from the data set. Find the new mean and standard deviation.',list([mean1,sd1]),['B1 New mean '+nx(s1)+'/'+n1,'M1 New Σ<i>x</i>² = '+nx(sxx)+' − '+M+'²','M1 Uses the variance formula with <i>n</i> = '+n1,'A1 Both correct'],{ph:'mean, sd'}));
    sol.push('Σx = '+nx(s1)+', Σx² = '+nx(s2)+', n = '+n1+'. Mean = <b>'+n3(mean1,4)+'</b>, σ = <b>'+n3(sd1,4)+'</b>.');
    const k=pick([5,6,8]),mu2=+(mean1+pick([-3,3,5])).toFixed(1),sg2=pick([3,4,5]);
    const T=n1+k,Sx=s1+k*mu2,Sxx=s2+k*(sg2*sg2+mu2*mu2),cm=Sx/T,csd=Math.sqrt(Sxx/T-cm*cm);
    parts.push(P('A second sample of '+k+' values has mean '+nx(mu2)+' and standard deviation '+sg2+'. The second sample is combined with the '+n1+' values left from the original data. Find the mean and standard deviation of the combined '+T+' values.',list([cm,csd]),['M1 Σ<i>x</i> for the second sample = '+k+' × '+nx(mu2),'M1 Σ<i>x</i>² for the second sample = '+k+'('+sg2+'² + '+nx(mu2)+'²)','A1 Combined mean','A1 Combined standard deviation'],{ph:'mean, sd'}));
    sol.push('Second sample: Σx = '+n3(k*mu2,5)+', Σx² = '+n3(k*(sg2*sg2+mu2*mu2),6)+'. Combined mean = '+n3(Sx,6)+'/'+T+' = <b>'+n3(cm,4)+'</b>, σ = √('+n3(Sxx,6)+'/'+T+' − '+n3(cm,4)+'²) = <b>'+n3(csd,4)+'</b>.');
    return mk({topic:'sdata',name:'Mean, standard deviation, coding and outliers',lvl:lvl,p:{x:x,cc:cc,dd:dd,k:k,mu2:mu2,sg2:sg2}},
      '<p>A researcher records the times, in minutes, taken by '+n+' employees to complete a task: '+x.join(', ')+'.</p><p>Summary statistics: <i>n</i> = '+n+', Σ<i>x</i> = '+nx(sx)+', Σ<i>x</i>² = '+nx(sxx)+'.</p>',parts,sol);
  }
  return mk({topic:'sdata',name:'Mean, standard deviation, coding and outliers',lvl:lvl,p:{x:x,cc:cc,dd:dd}},
    '<p>A researcher records the times, in minutes, taken by '+n+' employees to complete a task: '+x.join(', ')+'.</p><p>Summary statistics: <i>n</i> = '+n+', Σ<i>x</i> = '+nx(sx)+', Σ<i>x</i>² = '+nx(sxx)+'.</p>',parts,sol);
}

/* ---- regression and correlation ---- */
function genRegr(lvl){
  const CV={5:0.8054,6:0.7293,7:0.6694,8:0.6215};
  let n,x,y,sx,sy,sxx,syy,sxy,Sxx,Sxy,Syy,r,b,a;
  for(let i=0;i<2000;i++){
    n=pick([5,6,7,8]);const x0=pick([10,20,30,40]),st=pick([2,5,10]);x=[];for(let k=0;k<n;k++)x.push(x0+k*st);
    const b0=pick([-3,-2,-1.5,1.5,2,3,4]),a0=pick([20,40,60,100]);y=x.map(v=>Math.round(a0+b0*v*(st>=5?0.2:1)+rnd(-4,4)));
    sx=sum(x);sy=sum(y);sxx=sum(x.map(v=>v*v));syy=sum(y.map(v=>v*v));sxy=sum(x.map((v,k)=>v*y[k]));
    Sxx=sxx-sx*sx/n;Sxy=sxy-sx*sy/n;Syy=syy-sy*sy/n;r=Sxy/Math.sqrt(Sxx*Syy);b=Sxy/Sxx;a=sy/n-b*sx/n;
    if(Math.abs(r)>0.7&&Math.abs(r)<0.985&&Math.min.apply(null,y)>0)break;
  }
  const xp=(x[0]+x[n-1])/2+(x[1]-x[0])/2,yp=a+b*xp,pos=r>0,cv=CV[n];
  const parts=[
    P('Find S<sub><i>xx</i></sub> and S<sub><i>xy</i></sub>.',list([Sxx,Sxy]),['M1 S<sub><i>xx</i></sub> = Σ<i>x</i>² − (Σ<i>x</i>)²/<i>n</i>','M1 S<sub><i>xy</i></sub> = Σ<i>xy</i> − Σ<i>x</i>Σ<i>y</i>/<i>n</i>','A1 Both correct'],{ph:'Sxx, Sxy'}),
    P('Find the equation of the regression line of <i>y</i> on <i>x</i> in the form <i>y</i> = <i>a</i> + <i>bx</i>. Enter <i>a</i> then <i>b</i>.',list([a,b]),['M1 <i>b</i> = S<sub><i>xy</i></sub>/S<sub><i>xx</i></sub>','A1 <i>b</i> = '+n3(b,4),'M1 <i>a</i> = <i>ȳ</i> − <i>bx̄</i>','A1 <i>a</i> = '+n3(a,4)],{ph:'a, b'}),
    P('Use your equation to estimate <i>y</i> when <i>x</i> = '+nx(xp)+'.',num(yp),['M1 Substitutes into the regression line','A1 Correct estimate'],{}),
    P('Find the product moment correlation coefficient.',num(r),['M1 Uses <i>r</i> = S<sub><i>xy</i></sub>/√(S<sub><i>xx</i></sub>S<sub><i>yy</i></sub>)','M1 S<sub><i>yy</i></sub> = Σ<i>y</i>² − (Σ<i>y</i>)²/<i>n</i> = '+n3(Syy,5),'A1 Correct value (awrt '+n3(r,3)+')'],{})];
  const sol=['Sxx = '+nx(sxx)+' − '+nx(sx)+'²/'+n+' = <b>'+n3(Sxx,5)+'</b>, Sxy = '+nx(sxy)+' − '+nx(sx)+' × '+nx(sy)+'/'+n+' = <b>'+n3(Sxy,5)+'</b>.','b = '+n3(Sxy,5)+'/'+n3(Sxx,5)+' = '+n3(b,4)+', a = '+n3(sy/n,5)+' − '+n3(b,4)+' × '+n3(sx/n,5)+' = <b>'+n3(a,4)+'</b>. y = '+n3(a,4)+(b<0?' − ':' + ')+n3(Math.abs(b),4)+'x.','y = '+n3(a,4)+(b<0?' − ':' + ')+n3(Math.abs(b),4)+' × '+nx(xp)+' = <b>'+n3(yp,4)+'</b>.','Syy = '+nx(syy)+' − '+nx(sy)+'²/'+n+' = '+n3(Syy,5)+'. r = '+n3(Sxy,5)+'/√('+n3(Sxx,5)+' × '+n3(Syy,5)+') = <b>'+n3(r,4)+'</b>.'];
  if(lvl==='A*'){
    const Bp=Sxy/Syy,Ap=sx/n-Bp*sy/n;
    parts.push(P('Find the equation of the regression line of <i>x</i> on <i>y</i>, in the form <i>x</i> = <i>c</i> + <i>dy</i>. Enter <i>c</i> then <i>d</i>.',list([Ap,Bp]),['M1 <i>d</i> = S<sub><i>xy</i></sub>/S<sub><i>yy</i></sub>','A1 <i>d</i> correct','M1 <i>c</i> = <i>x̄</i> − <i>dȳ</i>','A1 <i>c</i> correct'],{ph:'c, d'}));
    sol.push('d = '+n3(Sxy,5)+'/'+n3(Syy,5)+' = '+n3(Bp,4)+', c = '+n3(sx/n,5)+' − '+n3(Bp,4)+' × '+n3(sy/n,5)+' = <b>'+n3(Ap,4)+'</b>.');
    parts.push(P('Test, at the 5% significance level, whether there is '+(pos?'positive':'negative')+' correlation. The critical value for <i>n</i> = '+n+' (one-tailed, 5%) is '+cv+'.',SELF,['B1 H₀: <i>ρ</i> = 0, H₁: <i>ρ</i> '+(pos?'&gt;':'&lt;')+' 0','M1 Compares '+(pos?'<i>r</i> = '+n3(r,3)+' with '+cv:'|<i>r</i>| = '+n3(Math.abs(r),3)+' with '+cv+' (for negative correlation compare with −'+cv+')'),'A1 '+(Math.abs(r)>cv?'Reject H₀: significant evidence of '+(pos?'positive':'negative')+' correlation, in context':'Do not reject H₀: insufficient evidence of correlation, in context')]));
    sol.push('H₀: ρ = 0, H₁: ρ '+(pos?'&gt;':'&lt;')+' 0. '+(pos?'r':'|r|')+' = '+n3(Math.abs(r),3)+(Math.abs(r)>cv?' &gt; ':' &lt; ')+cv+', so '+(Math.abs(r)>cv?'reject H₀: there is significant evidence of '+(pos?'positive':'negative')+' correlation.':'do not reject H₀: there is insufficient evidence of correlation.'));
    const xe=x[n-1]+(x[1]-x[0])*n;
    parts.push(P('A student uses the line to estimate <i>y</i> when <i>x</i> = '+nx(xe)+'. Comment on the reliability of this estimate.',SELF,['B1 '+nx(xe)+' lies outside the range of the data ('+x[0]+' to '+x[n-1]+'), so this is extrapolation','B1 The estimate may be unreliable because the linear relationship may not continue']));
    sol.push('The value x = '+nx(xe)+' is outside the data range ('+x[0]+' to '+x[n-1]+'): extrapolation, so the estimate may be unreliable.');
    return mk({topic:'regr',name:'Regression and correlation',lvl:lvl,p:{x:x,y:y,n:n,Ap:Ap,Bp:Bp}},
      '<p>A researcher collects '+n+' pairs of data (<i>x</i>, <i>y</i>):</p>'+tbl(['<i>x</i>'].concat(x),[['<i>y</i>'].concat(y)])+'<p>Summary statistics: Σ<i>x</i> = '+nx(sx)+', Σ<i>y</i> = '+nx(sy)+', Σ<i>x</i>² = '+nx(sxx)+', Σ<i>y</i>² = '+nx(syy)+', Σ<i>xy</i> = '+nx(sxy)+'.</p>',parts,sol);
  }
  return mk({topic:'regr',name:'Regression and correlation',lvl:lvl,p:{x:x,y:y,n:n}},
    '<p>A researcher collects '+n+' pairs of data (<i>x</i>, <i>y</i>):</p>'+tbl(['<i>x</i>'].concat(x),[['<i>y</i>'].concat(y)])+'<p>Summary statistics: Σ<i>x</i> = '+nx(sx)+', Σ<i>y</i> = '+nx(sy)+', Σ<i>x</i>² = '+nx(sxx)+', Σ<i>y</i>² = '+nx(syy)+', Σ<i>xy</i> = '+nx(sxy)+'.</p>',parts,sol);
}

/* ================= PURE ================= */
function polyStr(cs){let o='';for(let i=cs.length-1;i>=0;i--){const c=cs[i];if(!c)continue;const a=Math.abs(c);const t=i===0?nx(a):(a===1?'':nx(a))+'<i>x</i>'+(i>1?'<sup>'+i+'</sup>':'');o+=(o===''?(c<0?'−':''):(c<0?' − ':' + '))+t}return o||'0'}
const polyEval=(cs,x)=>cs.reduceRight((s,c)=>s*x+c,0);

/* ---- differentiation: tangent and normal ---- */
function genDiffTan(lvl){
  let a,b,c,d,x0,m,x2;
  for(let i=0;i<500;i++){a=pick([1,2,-1,3]);b=rnd(-4,4);c=rnd(-8,8);d=rnd(-6,6);x0=pick([-2,-1,1,2,3]);m=3*a*x0*x0+2*b*x0+c;x2=-2*b/(3*a)-x0;if(m!==0&&Math.abs(m)<=30&&Math.abs(x2-x0)>1e-9&&((((a*x0+b)*x0+c)*x0+d)!==0))break}
  const cs=[d,c,b,a],f=x=>polyEval(cs,x),y0=f(x0),ic=y0-m*x0,xn=x0+m*y0;
  const parts=[
    P('Find the gradient of the curve at <i>P</i>.',num(m),['M1 Differentiates: d<i>y</i>/d<i>x</i> = '+polyStr([c,2*b,3*a]),'A1 Substitutes <i>x</i> = '+nx(x0)+' to get '+m],{}),
    P('Find the equation of the tangent at <i>P</i> in the form <i>y</i> = <i>mx</i> + <i>c</i>. Enter <i>m</i> then <i>c</i>.',list([m,ic]),['M1 Uses <i>y</i> − '+y0+' = '+m+'(<i>x</i> − '+nx(x0)+') or equivalent','A1 <i>m</i> correct','A1 <i>c</i> correct'],{ph:'m, c'}),
    P('The normal to the curve at <i>P</i> meets the <i>x</i>-axis at <i>Q</i>. Find the <i>x</i>-coordinate of <i>Q</i>.',num(xn),['M1 Normal gradient −1/'+m+' (perpendicular gradients multiply to −1)','M1 Equation of the normal and sets <i>y</i> = 0','A1 Correct <i>x</i>-coordinate'],{})];
  const sol=['dy/dx = '+polyStr([c,2*b,3*a])+'. At x = '+nx(x0)+': <b>'+m+'</b>.','y − '+y0+' = '+m+'(x − '+nx(x0)+'), so y = '+m+'x '+sg(ic)+'. <b>m = '+m+', c = '+nx(ic)+'</b>.','Normal gradient = −1/'+m+'. y − '+y0+' = −(1/'+m+')(x − '+nx(x0)+'). Put y = 0: x = '+nx(x0)+' + '+m+' × '+y0+' = <b>'+nx(xn)+'</b>.'];
  if(lvl==='A*'){
    parts.push(P('The tangent to the curve at another point <i>R</i> is parallel to the tangent at <i>P</i>. Find the <i>x</i>-coordinate of <i>R</i>.',num(x2),['M1 Sets d<i>y</i>/d<i>x</i> = '+m+' and forms the quadratic '+polyStr([c-m,2*b,3*a])+' = 0','M1 Uses the known root <i>x</i> = '+nx(x0)+' (factor theorem or sum of roots = −2<i>b</i>/3<i>a</i>)','A1 Correct <i>x</i>-coordinate'],{}));
    sol.push(polyStr([c-m,2*b,3*a])+' = 0 has roots whose sum is '+nx(-2*b/(3*a))+'. One root is '+nx(x0)+', so the other is <b>x = '+nx(x2)+'</b>.');
  }
  return mk({topic:'diff',name:'Tangents and normals',lvl:lvl,p:{cs:cs,x0:x0,m:m,ic:ic,xn:xn,x2:x2}},
    '<p>The curve <i>C</i> has equation <i>y</i> = '+polyStr(cs)+'. The point <i>P</i> on <i>C</i> has <i>x</i>-coordinate '+nx(x0)+'.</p>',parts,sol);
}

/* ---- differentiation: stationary points ---- */
function genDiffStat(lvl){
  const x1=pick([-3,-2,-1,0,1]),x2=x1+pick([2,4]),dd=rnd(-5,8),cs=[dd,3*x1*x2,-1.5*(x1+x2),1],f=x=>polyEval(cs,x),y1=f(x1),y2=f(x2),f2=3*(x1-x2);
  const parts=[
    P('Find the <i>x</i>-coordinates of the stationary points of the curve, smaller value first.',list([x1,x2]),['M1 Differentiates: d<i>y</i>/d<i>x</i> = '+polyStr([3*x1*x2,-3*(x1+x2),3]),'M1 Sets d<i>y</i>/d<i>x</i> = 0 and solves','A1 Both values'],{ph:'x1, x2'}),
    P('Find the <i>y</i>-coordinates of the two stationary points.',list([y1,y2]),['M1 Substitutes into the equation of the curve','A1 Both values correct'],{ph:'y at x1, y at x2'}),
    P('Find the value of d²<i>y</i>/d<i>x</i>² at the smaller stationary point and state its nature.',num(f2),['M1 d²<i>y</i>/d<i>x</i>² = '+polyStr([-3*(x1+x2),6]),'A1 Value '+f2+' (negative), so a local maximum']),];
  const sol=['dy/dx = 3x² '+sg(-3*(x1+x2),'x')+' '+sg(3*x1*x2)+' = 3(x − '+x1+')(x − '+x2+') = 0, so <b>x = '+x1+' and x = '+x2+'</b>.','y('+x1+') = <b>'+nx(y1)+'</b>, y('+x2+') = <b>'+nx(y2)+'</b>.','d²y/dx² = 6x '+sg(-3*(x1+x2))+'; at x = '+x1+' it equals <b>'+f2+'</b> &lt; 0, a local maximum.'];
  if(lvl==='A*'){
    parts.push(P('Find the set of values of <i>k</i> for which the equation f(<i>x</i>) = <i>k</i> has three distinct real roots. Enter the lower then the upper limit of <i>k</i>.',list([y2,y1]),['M1 Uses the local maximum and minimum values as the limits','A1 Lower limit '+nx(y2)+' (the local minimum value)','A1 Upper limit '+nx(y1)+' (the local maximum value), with strict inequalities'],{ph:'lower, upper'}));
    sol.push('A horizontal line meets a cubic three times only when it lies strictly between the local minimum and maximum values: <b>'+nx(y2)+' &lt; k &lt; '+nx(y1)+'</b>.');
  }
  return mk({topic:'diff',name:'Stationary points of a cubic',lvl:lvl,p:{cs:cs,x1:x1,x2:x2,y1:y1,y2:y2}},
    '<p>The curve <i>C</i> has equation <i>y</i> = f(<i>x</i>) where f(<i>x</i>) = '+polyStr(cs)+'.</p>',parts,sol);
}

/* ---- differentiation: optimisation ---- */
function genDiffOpt(lvl){
  const L=pick([12,18,24,30]),xs=L/6,Vm=2*L*L*L/27;
  const parts=[
    P('Show that <i>V</i> = 4<i>x</i>³ − '+4*L+'<i>x</i>² + '+L*L+'<i>x</i>.',SELF,['B1 Base side '+L+' − 2<i>x</i> and height <i>x</i>','M1 <i>V</i> = <i>x</i>('+L+' − 2<i>x</i>)²','A1 (cso) Expands to the printed expression']),
    P('Find the value of <i>x</i> for which <i>V</i> is a maximum.',num(xs),['M1 d<i>V</i>/d<i>x</i> = 12<i>x</i>² − '+8*L+'<i>x</i> + '+L*L,'M1 Sets d<i>V</i>/d<i>x</i> = 0 and solves, rejecting <i>x</i> = '+L/2,'A1 <i>x</i> = '+nx(xs)],{u:'cm'}),
    P('Find this maximum value of <i>V</i>.',num(Vm),['M1 Substitutes into <i>V</i> = <i>x</i>('+L+' − 2<i>x</i>)²','A1 '+nx(Vm)],{u:'cm<sup>3</sup>'}),
    P('Justify that this value of <i>V</i> is a maximum.',SELF,['M1 d²<i>V</i>/d<i>x</i>² = 24<i>x</i> − '+8*L,'A1 Negative at <i>x</i> = '+nx(xs)+', so a maximum'])];
  const sol=['V = x('+L+' − 2x)² = 4x³ − '+4*L+'x² + '+L*L+'x.','dV/dx = 12x² − '+8*L+'x + '+L*L+' = 12(x − '+nx(xs)+')(x − '+nx(L/2)+') = 0. <b>x = '+nx(xs)+'</b> ('+nx(L/2)+' gives V = 0).','V = '+nx(xs)+' × '+nx(L-2*xs)+'² = <b>'+nx(Vm)+'</b>.','d²V/dx² = 24 × '+nx(xs)+' − '+8*L+' = '+nx(24*xs-8*L)+' &lt; 0, so a maximum.'];
  let stem='<p>An open box is made from a square sheet of card of side '+L+' cm by cutting a square of side <i>x</i> cm from each corner and folding up the sides. The volume of the box is <i>V</i> cm³.</p>';
  if(lvl==='A*'){
    const Vc=pick([250,500,1000,2000]),r=Math.cbrt(Vc/(2*Math.PI)),S=2*Math.PI*r*r+2*Vc/r;
    parts.push(P('A different closed cylindrical tin has volume '+Vc+' cm³ and radius <i>r</i> cm. Find the value of <i>r</i> for which its total surface area is a minimum.',num(r),['M1 Height <i>h</i> = '+Vc+'/(π<i>r</i>²)','M1 Surface area <i>S</i> = 2π<i>r</i>² + '+2*Vc+'/<i>r</i>, differentiated','M1 Sets d<i>S</i>/d<i>r</i> = 0: 4π<i>r</i> = '+2*Vc+'/<i>r</i>²','A1 <i>r</i> = '+n3(r,4)],{u:'cm'}));
    sol.push('S = 2πr² + '+2*Vc+'/r. dS/dr = 4πr − '+2*Vc+'/r² = 0 gives r³ = '+nx(Vc/(2*Math.PI))+' so <b>r = '+n3(r,4)+'</b>.');
    parts.push(P('Find the minimum total surface area of the tin.',num(S),['M1 Substitutes the value of <i>r</i> into <i>S</i>','A1 '+n3(S,4)],{u:'cm<sup>2</sup>'}));
    sol.push('S = 2π × '+n3(r,4)+'² + '+2*Vc+'/'+n3(r,4)+' = <b>'+n3(S,4)+' cm²</b>.');
    return mk({topic:'diff',name:'Optimisation problems',lvl:lvl,p:{L:L,xs:xs,Vm:Vm,Vc:Vc,r:r,S:S}},stem,parts,sol);
  }
  return mk({topic:'diff',name:'Optimisation problems',lvl:lvl,p:{L:L,xs:xs,Vm:Vm}},stem,parts,sol);
}

/* ---- integration: powers and constants ---- */
function genIntegPow(lvl){
  const a=pick([3,6,9]),b=pick([2,4,6,8]),y0=rnd(-6,10),F=x=>(2*a/3)*Math.pow(x,1.5)-b/x,C=y0-F(1),y4=F(4)+C,I9=F(9)-F(1),kk=pick([4,9,16]),Vk=F(kk)-F(1);
  const fx=nx(a)+'√<i>x</i> + '+nx(b)+'<i>x</i><sup>−2</sup>';
  const parts=[
    P('Find the value of the constant <i>C</i> in the equation <i>y</i> = '+nx(2*a/3)+'<i>x</i><sup>3/2</sup> − '+nx(b)+'<i>x</i><sup>−1</sup> + <i>C</i>.',num(C),['M1 Integrates: '+nx(a)+'<i>x</i><sup>1/2</sup> → '+nx(2*a/3)+'<i>x</i><sup>3/2</sup> and '+nx(b)+'<i>x</i><sup>−2</sup> → −'+nx(b)+'<i>x</i><sup>−1</sup>','M1 Substitutes (1, '+y0+')','A1 <i>C</i> = '+n3(C,4)],{}),
    P('Find the value of <i>y</i> when <i>x</i> = 4.',num(y4),['M1 Substitutes <i>x</i> = 4 with the found <i>C</i>','A1 Correct value'],{}),
    P('Evaluate ∫<sub>1</sub><sup>9</sup> ('+fx+') d<i>x</i>.',num(I9),['M1 Integrates correctly','M1 Applies the limits 9 and 1','A1 Correct value'],{})];
  const sol=['y = '+nx(2*a/3)+'x^{3/2} − '+nx(b)+'/x + C. At (1, '+y0+'): '+y0+' = '+nx(2*a/3)+' − '+nx(b)+' + C, so <b>C = '+n3(C,4)+'</b>.','y(4) = '+nx(2*a/3)+' × 8 − '+nx(b)+'/4 + '+n3(C,4)+' = <b>'+n3(y4,4)+'</b>.','[ '+nx(2*a/3)+'x^{3/2} − '+nx(b)+'/x ] from 1 to 9 = ('+nx(F(9))+') − ('+nx(F(1))+') = <b>'+n3(I9,4)+'</b>.'];
  if(lvl==='A*'){
    parts.push(P('Given that ∫<sub>1</sub><sup><i>k</i></sup> ('+fx+') d<i>x</i> = '+n3(Vk,6)+' and <i>k</i> &gt; 1, find the value of <i>k</i>.',num(kk),['M1 Forms '+nx(2*a/3)+'<i>k</i><sup>3/2</sup> − '+nx(b)+'/<i>k</i> + '+nx(b-2*a/3)+' = '+n3(Vk,6),'M1 Solves for <i>k</i> (substitution or recognising the increasing function)','A1 <i>k</i> = '+kk],{}));
    sol.push('F(k) − F(1) = '+n3(Vk,6)+'. Since the integrand is positive the integral is increasing in k, and k = '+kk+' gives F('+kk+') − F(1) = '+n3(Vk,6)+'. <b>k = '+kk+'</b>.');
  }
  return mk({topic:'integ',name:'Integration with a constant',lvl:lvl,p:{a:a,b:b,y0:y0,C:C,y4:y4,I9:I9,kk:kk,Vk:Vk}},
    '<p>A curve has gradient function d<i>y</i>/d<i>x</i> = '+fx+' for <i>x</i> &gt; 0, and passes through the point (1, '+y0+').</p>',parts,sol);
}

/* ---- integration: area between curve and line ---- */
function genIntegLine(lvl){
  const a=pick([4,5,6,7,8]),m=rnd(1,a-2),w=a-m,A1=w*w*w/6,A0=a*a*a/6,A2=A0-A1;
  const parts=[
    P('Find the <i>x</i>-coordinates of the points where the line and the curve meet. Enter the smaller value first.',list([0,w]),['M1 Equates <i>x</i>('+a+' − <i>x</i>) = '+m+'<i>x</i>','M1 Solves (factorising out <i>x</i>)','A1 <i>x</i> = 0 and <i>x</i> = '+w],{ph:'x1, x2'}),
    P('Find the area of the finite region <i>R</i> enclosed by the curve and the line.',num(A1),['M1 Subtracts: curve − line = <i>x</i>('+w+' − <i>x</i>)','M1 Integrates from 0 to '+w,'A1 Correct area '+n3(A1,4)],{}),
    P('Find the area under the curve between <i>x</i> = 0 and <i>x</i> = '+a+'.',num(A0),['M1 Integrates '+a+'<i>x</i> − <i>x</i>²','A1 '+n3(A0,4)],{})];
  const sol=['x('+a+' − x) = '+m+'x gives x(x − '+w+') = 0: <b>x = 0 and x = '+w+'</b>.','Area = ∫<sub>0</sub><sup>'+w+'</sup> (x('+w+' − x)) dx = [ '+nx(w/2)+'x² − x³/3 ] = '+nx(w*w*w/2)+' − '+nx(w*w*w/3)+' = <b>'+n3(A1,4)+'</b>.','[ '+nx(a/2)+'x² − x³/3 ] from 0 to '+a+' = <b>'+n3(A0,4)+'</b>.'];
  if(lvl==='A*'){
    parts.push(P('Find the area of the region bounded by the <i>x</i>-axis, the line <i>y</i> = '+m+'<i>x</i> and the curve (the region lying below both the line and the curve).',num(A2),['M1 Recognises the region = (area under the curve from 0 to '+a+') − <i>R</i>','M1 Subtracts the two areas','A1 '+n3(A2,4)],{}));
    sol.push('Area = '+n3(A0,4)+' − '+n3(A1,4)+' = <b>'+n3(A2,4)+'</b>.');
    const kk=a*(1-Math.pow(2,-1/3));
    parts.push(P('The line <i>y</i> = <i>kx</i> (0 &lt; <i>k</i> &lt; '+a+') divides the region between the curve and the <i>x</i>-axis (0 ≤ <i>x</i> ≤ '+a+') into two parts of equal area. Find <i>k</i>.',num(kk),['M1 Area between curve and line = ('+a+' − <i>k</i>)³/6','M1 Sets equal to half of '+n3(A0,4)+': ('+a+' − <i>k</i>)³ = '+nx(a*a*a/2),'M1 Takes the cube root','A1 <i>k</i> = '+n3(kk,4)],{}));
    sol.push('Area above the line = (a − k)³/6 = a³/12, so (a − k)³ = '+nx(a*a*a/2)+', a − k = '+n3(a/Math.cbrt(2),4)+', <b>k = '+n3(kk,4)+'</b>.');
    return mk({topic:'integ',name:'Areas between a curve and a line',lvl:lvl,p:{a:a,m:m,w:w,A1:A1,A0:A0,A2:A2,kk:kk}},'<p>The curve <i>C</i> has equation <i>y</i> = <i>x</i>('+a+' − <i>x</i>) and the line <i>L</i> has equation <i>y</i> = '+m+'<i>x</i>.</p>',parts,sol);
  }
  return mk({topic:'integ',name:'Areas between a curve and a line',lvl:lvl,p:{a:a,m:m,w:w,A1:A1,A0:A0}},'<p>The curve <i>C</i> has equation <i>y</i> = <i>x</i>('+a+' − <i>x</i>) and the line <i>L</i> has equation <i>y</i> = '+m+'<i>x</i>.</p>',parts,sol);
}

/* ---- sequences: arithmetic ---- */
function genSeqAP(lvl){
  const a=rnd(-10,15),d=pick([2,3,4,5,6]),p=rnd(3,6),q=rnd(9,15),up=a+(p-1)*d,uq=a+(q-1)*d,N=pick([20,25,30,40]),SN=N/2*(2*a+(N-1)*d);
  const n0=rnd(18,32),M=(n0-1)/2*(2*a+(n0-2)*d)+1;let nm=1;while(nm/2*(2*a+(nm-1)*d)<=M)nm++;
  const parts=[
    P('Find the first term and the common difference of the sequence. Enter <i>a</i> then <i>d</i>.',list([a,d]),['M1 Forms <i>a</i> + '+(p-1)+'<i>d</i> = '+up+' and <i>a</i> + '+(q-1)+'<i>d</i> = '+uq,'M1 Solves simultaneously','A1 <i>d</i> = '+d,'A1 <i>a</i> = '+a],{ph:'a, d'}),
    P('Find the sum of the first '+N+' terms.',num(SN),['M1 Uses <i>S</i><sub><i>n</i></sub> = <i>n</i>/2 [2<i>a</i> + (<i>n</i> − 1)<i>d</i>]','A1 '+nx(SN)],{}),
    P('Find the least value of <i>n</i> for which the sum of the first <i>n</i> terms exceeds '+nx(M)+'.',num(nm),['M1 Forms <i>n</i>/2 [2<i>a</i> + (<i>n</i> − 1)<i>d</i>] &gt; '+nx(M),'M1 Solves the quadratic inequality (root or trial)','A1 Correct least integer '+nm],{})];
  const sol=[(p-1)+'d + a = '+up+' and '+(q-1)+'d + a = '+uq+'. Subtract: '+(q-p)+'d = '+(uq-up)+', <b>d = '+d+'</b>, <b>a = '+a+'</b>.','S = '+N+'/2 [2 × '+a+' + '+(N-1)+' × '+d+'] = <b>'+nx(SN)+'</b>.','S<sub>n</sub> = n/2 [ '+nx(2*a)+' + '+d+'(n − 1) ] &gt; '+nx(M)+'. S<sub>'+(nm-1)+'</sub> = '+nx((nm-1)/2*(2*a+(nm-2)*d))+' &lt; '+nx(M)+' and S<sub>'+nm+'</sub> = '+nx(nm/2*(2*a+(nm-1)*d))+' &gt; '+nx(M)+'. <b>n = '+nm+'</b>.'];
  if(lvl==='A*'){
    const mlt=pick([7,9,11,13]),lo=rnd(20,60),hi=lo+rnd(300,700);let k1=Math.ceil(lo/mlt),k2=Math.floor(hi/mlt),cnt=k2-k1+1,sm=mlt*(k1+k2)*cnt/2;
    parts.push(P('Find the sum of all the multiples of '+mlt+' that lie between '+lo+' and '+hi+' (inclusive).',num(sm),['M1 Identifies the first multiple '+mlt*k1+' and the last '+mlt*k2,'M1 Finds the number of terms '+cnt+' (or uses an AP sum with <i>d</i> = '+mlt+')','M1 Uses the sum formula <i>n</i>/2 (first + last)','A1 '+nx(sm)],{}));
    sol.push('First = '+mlt*k1+', last = '+mlt*k2+', number of terms = '+cnt+'. Sum = '+cnt+'/2 × ('+mlt*k1+' + '+mlt*k2+') = <b>'+nx(sm)+'</b>.');
    return mk({topic:'seq',name:'Arithmetic series',lvl:lvl,p:{a:a,d:d,N:N,M:M,nm:nm,mlt:mlt,lo:lo,hi:hi,sm:sm}},'<p>An arithmetic sequence has the '+p+'th term equal to '+up+' and the '+q+'th term equal to '+uq+'.</p>',parts,sol);
  }
  return mk({topic:'seq',name:'Arithmetic series',lvl:lvl,p:{a:a,d:d,N:N,M:M,nm:nm}},'<p>An arithmetic sequence has the '+p+'th term equal to '+up+' and the '+q+'th term equal to '+uq+'.</p>',parts,sol);
}

/* ---- sequences: geometric ---- */
function genSeqGP(lvl){
  const r=pick([0.5,0.6,0.8,0.9]),a=pick([20,40,50,100,200]),u3=a*r*r,u6=a*Math.pow(r,5),Sinf=a/(1-r),N=pick([8,10,12]),SN=a*(1-Math.pow(r,N))/(1-r);
  const parts=[
    P('Find the common ratio and the first term. Enter <i>r</i> then <i>a</i>.',list([r,a]),['M1 Divides: <i>ar</i><sup>5</sup>/<i>ar</i><sup>2</sup> = <i>r</i><sup>3</sup> = '+n3(u6/u3,6),'A1 <i>r</i> = '+r,'A1 <i>a</i> = '+a],{ph:'r, a'}),
    P('Find the sum to infinity of the series.',num(Sinf),['M1 Uses <i>S</i><sub>∞</sub> = <i>a</i>/(1 − <i>r</i>)','A1 '+nx(Sinf)],{}),
    P('Find the sum of the first '+N+' terms, to 3 significant figures.',num(SN),['M1 Uses <i>a</i>(1 − <i>r</i><sup><i>n</i></sup>)/(1 − <i>r</i>)','A1 '+n3(SN,4)],{})];
  const sol=['r³ = '+n3(u6,6)+'/'+n3(u3,6)+' = '+n3(Math.pow(r,3),6)+', <b>r = '+r+'</b>. a r² = '+n3(u3,6)+' so <b>a = '+a+'</b>.','S∞ = '+a+'/(1 − '+r+') = <b>'+nx(Sinf)+'</b>.','S<sub>'+N+'</sub> = '+a+'(1 − '+r+'^'+N+')/(1 − '+r+') = <b>'+n3(SN,4)+'</b>.'];
  if(lvl==='A*'){
    let n99=1;while(a*(1-Math.pow(r,n99))/(1-r)<=0.99*Sinf)n99++;
    const tail=Sinf-a*(1-Math.pow(r,3))/(1-r);
    parts.push(P('Find the least value of <i>n</i> for which the sum of the first <i>n</i> terms exceeds 99% of the sum to infinity.',num(n99),['M1 Forms 1 − <i>r</i><sup><i>n</i></sup> &gt; 0.99, i.e. <i>r</i><sup><i>n</i></sup> &lt; 0.01','M1 Takes logs and divides by ln '+r+' (negative), reversing the inequality','A1 Least integer '+n99],{}));
    sol.push('r^n &lt; 0.01 so n &gt; ln 0.01 / ln '+r+' = '+n3(Math.log(0.01)/Math.log(r),4)+'. Least <b>n = '+n99+'</b>.');
    parts.push(P('Find the sum of all the terms from the 4th term onwards, to infinity.',num(tail),['M1 Uses <i>S</i><sub>∞</sub> − <i>S</i><sub>3</sub> (or a new GP with first term <i>ar</i><sup>3</sup>)','A1 '+n3(tail,4)],{}));
    sol.push('S∞ − S₃ = '+nx(Sinf)+' − '+n3(a*(1-Math.pow(r,3))/(1-r),4)+' = <b>'+n3(tail,4)+'</b>.');
    return mk({topic:'seq',name:'Geometric series',lvl:lvl,p:{a:a,r:r,N:N,n99:n99}},'<p>A geometric series has third term '+nx(u3)+' and sixth term '+nx(u6)+'.</p>',parts,sol);
  }
  return mk({topic:'seq',name:'Geometric series',lvl:lvl,p:{a:a,r:r,N:N}},'<p>A geometric series has third term '+nx(u3)+' and sixth term '+nx(u6)+'.</p>',parts,sol);
}

/* ---- sequences: recurrence relations ---- */
function genSeqRec(lvl){
  const k=pick([0.5,0.6,0.8,-0.5,0.4]),c=pick([2,3,5,10,-4,6]),u1=rnd(1,20),u2=k*u1+c,u3=k*u2+c,L=c/(1-k);let S=0,u=u1;const NN=pick([8,10,12]);for(let i=0;i<NN;i++){S+=u;u=k*u+c}
  const parts=[
    P('Find the values of <i>u</i><sub>2</sub> and <i>u</i><sub>3</sub>.',list([u2,u3]),['M1 <i>u</i><sub>2</sub> = '+nx(k)+' × '+u1+' '+sg(c),'A1 Both values'],{ph:'u2, u3'}),
    P('Given that the sequence converges to a limit <i>L</i>, find <i>L</i>.',num(L),['M1 Sets <i>L</i> = '+nx(k)+'<i>L</i> '+sg(c),'A1 <i>L</i> = '+n3(L,4)],{}),
    P('Find Σ<sub><i>r</i>=1</sub><sup>'+NN+'</sup> <i>u</i><sub><i>r</i></sub>, to 3 significant figures.',num(S),['M1 Generates the '+NN+' terms (or uses the geometric form of <i>u</i><sub><i>n</i></sub> − <i>L</i>)','M1 Adds them','A1 '+n3(S,4)],{})];
  const sol=['u₂ = '+nx(k)+' × '+u1+' '+sg(c)+' = <b>'+n3(u2,4)+'</b>, u₃ = <b>'+n3(u3,4)+'</b>.','L = '+nx(k)+'L '+sg(c)+', so L(1 − '+nx(k)+') = '+nx(c)+' and <b>L = '+n3(L,4)+'</b>.','Adding the first '+NN+' terms: <b>'+n3(S,4)+'</b>.'];
  let stem='<p>A sequence is defined by <i>u</i><sub><i>n</i>+1</sub> = '+nx(k)+'<i>u</i><sub><i>n</i></sub>'+sg(c)+', <i>u</i><sub>1</sub> = '+u1+'.</p>';
  if(lvl==='A*'){
    const t1=pick([2,3,4,-2,5,-3]),T=[t1,1/(1-t1),(t1-1)/t1],NT=pick([100,101,150,200,76]),St=Math.floor(NT/3)*(T[0]+T[1]+T[2])+T.slice(0,NT%3).reduce((s,x)=>s+x,0);
    parts.push(P('A second sequence is defined by <i>t</i><sub><i>n</i>+1</i></sub> = 1/(1 − <i>t</i><sub><i>n</i></sub>), <i>t</i><sub>1</sub> = '+nx(t1)+'. Show that the sequence is periodic and state the order (period) of the sequence.',num(3),['M1 Calculates <i>t</i><sub>2</sub> = '+n3(T[1],4)+', <i>t</i><sub>3</sub> = '+n3(T[2],4),'M1 Shows <i>t</i><sub>4</sub> = <i>t</i><sub>1</sub>','A1 Period 3'],{}));
    sol.push('t₂ = '+n3(T[1],4)+', t₃ = '+n3(T[2],4)+', t₄ = '+t1+' = t₁, so the sequence repeats every 3 terms: <b>period 3</b>.');
    parts.push(P('Find Σ<sub><i>r</i>=1</sub><sup>'+NT+'</sup> <i>t</i><sub><i>r</i></sub>.',num(St),['M1 Sum of one cycle = '+n3(T[0]+T[1]+T[2],5),'M1 '+Math.floor(NT/3)+' full cycles plus '+(NT%3)+' extra term'+((NT%3)===1?'':'s'),'A1 '+n3(St,5)],{}));
    sol.push('One cycle sums to '+n3(T[0]+T[1]+T[2],5)+'. '+NT+' = 3 × '+Math.floor(NT/3)+' + '+(NT%3)+'. Sum = <b>'+n3(St,5)+'</b>.');
    return mk({topic:'seq',name:'Recurrence relations and periodic sequences',lvl:lvl,p:{k:k,c:c,u1:u1,NN:NN,t1:t1,NT:NT}},stem,parts,sol);
  }
  return mk({topic:'seq',name:'Recurrence relations and limits',lvl:lvl,p:{k:k,c:c,u1:u1,NN:NN}},stem,parts,sol);
}

/* ---- binomial expansion ---- */
function genBExp(lvl){
  const nn=pick([-1,-2,0.5,-0.5]),k=pick([2,3,-1,-2,0.5,-3,4]);
  const nstr={'-1':'−1','-2':'−2','0.5':'1/2','-0.5':'−1/2'}[String(nn)];
  const C=(m,r)=>{let v=1;for(let i=0;i<r;i++)v*=(m-i)/(i+1);return v};
  const c1=C(nn,1)*k,c2=C(nn,2)*k*k,c3=C(nn,3)*k*k*k,valid=1/Math.abs(k);
  const base='(1 '+(k<0?'−':'+')+' '+(Math.abs(k)===1?'':nx(Math.abs(k)))+'<i>x</i>)';
  const parts=[
    P('Find the coefficient of <i>x</i><sup>2</sup> in the binomial expansion of '+base+'<sup>'+nstr+'</sup>.',num(c2),['M1 Uses 1 + <i>n</i>(<i>kx</i>) + <i>n</i>(<i>n</i> − 1)/2! (<i>kx</i>)² + …','M1 Substitutes <i>n</i> = '+nstr+' and <i>k</i> = '+nx(k)+' (with the bracket squared)','A1 '+n3(c2,4)],{}),
    P('Find the coefficient of <i>x</i><sup>3</sup> in the expansion.',num(c3),['M1 Uses <i>n</i>(<i>n</i> − 1)(<i>n</i> − 2)/3! (<i>kx</i>)³','A1 '+n3(c3,4)],{}),
    P('State the range of values of <i>x</i> for which the expansion is valid, giving the value of <i>a</i> in |<i>x</i>| &lt; <i>a</i>.',num(valid),['M1 Uses |<i>kx</i>| &lt; 1','A1 <i>a</i> = '+n3(valid,4)],{})];
  const sol=['Coefficient of x² = n(n − 1)/2 × k² = ('+nstr+')('+(nn-1)+')/2 × '+nx(k*k)+' = <b>'+n3(c2,4)+'</b>.','Coefficient of x³ = n(n − 1)(n − 2)/6 × k³ = <b>'+n3(c3,4)+'</b>.','Valid for |'+nx(k)+'x| &lt; 1, so |x| &lt; <b>'+n3(valid,4)+'</b>.'];
  if(lvl==='A*'){
    const aa=pick([1,2,3]),bb=pick([-3,-2,-1,1,2,4]),prod=aa*c2+bb*c1,x=0.01,est=1+c1*x+c2*x*x;
    parts.push(P('Find the coefficient of <i>x</i><sup>2</sup> in the expansion of ('+aa+' '+(bb<0?'−':'+')+' '+(Math.abs(bb)===1?'':Math.abs(bb))+'<i>x</i>)'+base+'<sup>'+nstr+'</sup>.',num(prod),['M1 Needs the coefficients of <i>x</i> and <i>x</i><sup>2</sup>: '+n3(c1,4)+' and '+n3(c2,4),'M1 Forms '+aa+' × (coeff of <i>x</i><sup>2</sup>) + ('+bb+') × (coeff of <i>x</i>)','A1 '+n3(prod,4)],{}));
    sol.push('Coefficient of x = nk = '+n3(c1,4)+'. Coefficient of x² in the product = '+aa+' × '+n3(c2,4)+' + ('+bb+') × '+n3(c1,4)+' = <b>'+n3(prod,4)+'</b>.');
    parts.push(P('Use the first three terms of the expansion with <i>x</i> = 0.01 to estimate the value of '+base.replace('<i>x</i>','(0.01)').replace(/\(1 ([+−]) ([\d.]+)\(0\.01\)\)/,'(1 $1 $2 × 0.01)')+'<sup>'+nstr+'</sup>.',num(est),['M1 Uses 1 + '+n3(c1,4)+'<i>x</i> + '+n3(c2,4)+'<i>x</i>²','A1 '+n3(est,6)],{}));
    sol.push('1 + ('+n3(c1,4)+')(0.01) + ('+n3(c2,4)+')(0.0001) = <b>'+n3(est,6)+'</b>.');
    return mk({topic:'bexp',name:'Binomial expansion with rational powers',lvl:lvl,p:{nn:nn,k:k,c1:c1,c2:c2,c3:c3,valid:valid,aa:aa,bb:bb,prod:prod,est:est}},'<p>Binomial expansions of the form (1 + <i>kx</i>)<sup><i>n</i></sup> are valid for |<i>kx</i>| &lt; 1 when <i>n</i> is not a positive integer.</p>',parts,sol);
  }
  return mk({topic:'bexp',name:'Binomial expansion with rational powers',lvl:lvl,p:{nn:nn,k:k,c1:c1,c2:c2,c3:c3,valid:valid}},'<p>Binomial expansions of the form (1 + <i>kx</i>)<sup><i>n</i></sup> are valid for |<i>kx</i>| &lt; 1 when <i>n</i> is not a positive integer.</p>',parts,sol);
}

/* ---- trigonometry: equations ---- */
const TV={sin:[[0.5,'1/2'],[-0.5,'−1/2'],[Math.sqrt(3)/2,'√3/2'],[-Math.sqrt(3)/2,'−√3/2'],[Math.SQRT1_2,'1/√2'],[-Math.SQRT1_2,'−1/√2']]};
TV.cos=TV.sin;TV.tan=[[1,'1'],[-1,'−1'],[Math.sqrt(3),'√3'],[-Math.sqrt(3),'−√3'],[1/Math.sqrt(3),'1/√3'],[-1/Math.sqrt(3),'−1/√3']];
function solveTrig(fn,n,phi,v,lo,hi){
  const out=[];let th0=fn==='sin'?Math.asin(v):fn==='cos'?Math.acos(v):Math.atan(v);const base=[];
  if(fn==='sin'){base.push([th0,360],[Math.PI-th0,360])}else if(fn==='cos'){base.push([th0,360],[-th0,360])}else base.push([th0,180]);
  base.forEach(function(bp){const b=deg(bp[0]),per=bp[1];for(let kk=-40;kk<=40;kk++){const x=(b+kk*per-phi)/n;if(x>=lo-1e-9&&x<hi-1e-9)out.push(Math.round(x*1e7)/1e7)}});
  out.sort((p,q)=>p-q);return out.filter((x,i)=>i===0||Math.abs(x-out[i-1])>1e-6);
}
function tStr(ts){let o='';ts.forEach(function(t){const c=t[0];if(!c)return;const a=Math.abs(c);const co=t[1]===''?nx(a):(a===1?'':nx(a));o+=(o===''?(c<0?'−':''):(c<0?' − ':' + '))+co+t[1]});return o||'0'}
function genTrigEq(lvl){
  let fn1,n1,phi1,v1,sol1;do{fn1=pick(['sin','cos','tan']);n1=pick([1,2,3,0.5]);phi1=pick([0,30,-30,45,-45,60]);v1=pick(TV[fn1]);sol1=solveTrig(fn1,n1,phi1,v1[0],0,360)}while(sol1.length<2);
  const ang=(n,phi)=>(n===1?'':nx(n))+'<i>x</i>'+(phi?(phi<0?' − ':' + ')+Math.abs(phi)+'°':'');
  // quadratic in s
  const fn2=pick(['sin','cos']),rs=pick([[0.5,-1],[-0.5,1],[0.5,1],[-0.5,-1],[0.5,-0.5],[0,0.5],[0,-1]]);
  const sc=(rs[0]===0.5||rs[0]===-0.5)&&(rs[1]===0.5||rs[1]===-0.5)?4:(rs[0]===0.5||rs[0]===-0.5||rs[1]===0.5||rs[1]===-0.5)?2:1;
  const ca=sc,cb=-sc*(rs[0]+rs[1]),cc=sc*rs[0]*rs[1];
  const parts=[
    P('Solve '+fn1+'('+ang(n1,phi1)+') = '+v1[1]+' for 0 ≤ <i>x</i> &lt; 360°. Give your answers in ascending order, in degrees.',list(sol1),['M1 Finds the principal value for '+fn1+' = '+v1[1],'M1 Uses the correct symmetry (to find all values of the angle in the extended interval)','M1 Divides by the multiple and subtracts the phase correctly','A1 All solutions (no extras, none missing)'],{u:'°',ph:'x values, comma separated'})];
  const sol=['Solve for the angle then undo the transformation: solutions '+sol1.map(x=>n3(x,5)+'°').join(', ')+'.'];
  const eq2=tStr([[ca,fn2+'²<i>x</i>'],[cb,fn2+' <i>x</i>'],[cc,'']])+' = 0';
  let sol2=[];rs.forEach(function(r){solveTrig(fn2,1,0,r,0,360).forEach(x=>sol2.push(x))});sol2=sol2.sort((p,q)=>p-q).filter((x,i,a)=>i===0||Math.abs(x-a[i-1])>1e-6);
  parts.push(P('Solve '+eq2+' for 0 ≤ <i>x</i> &lt; 360°.',list(sol2),['M1 Factorises the quadratic in '+fn2+' <i>x</i>: '+fn2+' <i>x</i> = '+nx(rs[0])+' or '+nx(rs[1]),'M1 Solves each equation (checking the range of '+fn2+')','A1 Correct values for one root','A1 All solutions'],{u:'°',ph:'x values'}));
  sol.push('Factorising gives '+fn2+' x = '+nx(rs[0])+' or '+fn2+' x = '+nx(rs[1])+'. Solutions: <b>'+sol2.map(x=>n3(x,5)+'°').join(', ')+'</b>.');
  if(lvl==='A*'){
    const r3=pick([[0.5,1],[-0.5,1],[0,0.5],[0.5,0],[-0.5,0.5]]),a3=2,b3=a3*(r3[0]+r3[1]),c3=-a3*(1+r3[0]*r3[1]);
    let sol3=[];r3.forEach(r=>solveTrig('sin',1,0,r,0,360).forEach(x=>sol3.push(x)));sol3=sol3.sort((p,q)=>p-q).filter((x,i,a)=>i===0||Math.abs(x-a[i-1])>1e-6);
    const eq3=tStr([[2,'cos²<i>x</i>'],[b3,'sin <i>x</i>'],[c3,'']])+' = 0';
    parts.push(P('Solve '+eq3+' for 0 ≤ <i>x</i> &lt; 360°.',list(sol3),['M1 Replaces cos²<i>x</i> by 1 − sin²<i>x</i>','M1 Rearranges to a quadratic in sin <i>x</i> and factorises','A1 sin <i>x</i> = '+nx(r3[0])+' or '+nx(r3[1]),'A1 All solutions'],{u:'°',ph:'x values'}));
    sol.push('cos²x = 1 − sin²x gives '+nx(2)+'(1 − sin²x) '+sg(b3,'sin x')+' '+sg(c3)+' = 0, i.e. '+nx(-2)+'sin²x '+sg(b3,'sin x')+' '+sg(2+c3)+' = 0, so sin x = '+nx(r3[0])+' or '+nx(r3[1])+'. Solutions <b>'+sol3.map(x=>n3(x,5)+'°').join(', ')+'</b>.');
    const kt=pick([1,2,3,0.5,-1]),radSol=[-1,0,1,2,3,4].map(j=>(Math.atan(kt)+j*Math.PI)/2).filter(x=>x>=0&&x<2*Math.PI);
    parts.push(P('Solve tan 2<i>x</i> = '+nx(kt)+' for 0 ≤ <i>x</i> &lt; 2π, giving answers in radians to 3 significant figures.',list(radSol),['M1 Principal value 2<i>x</i> = tan⁻¹('+nx(kt)+') in radians','M1 Adds multiples of π for 2<i>x</i> and halves','A1 At least two correct values','A1 All four solutions'],{ph:'x values'}));
    sol.push('2x = tan⁻¹('+nx(kt)+') + nπ, so x = '+n3(Math.atan(kt)/2,4)+' + nπ/2. Solutions <b>'+radSol.map(x=>n3(x,4)).join(', ')+'</b> (radians).');
    return mk({topic:'trig',name:'Solving trigonometric equations',lvl:lvl,p:{fn1:fn1,n1:n1,phi1:phi1,v1:v1[0],fn2:fn2,rs:rs,ca:ca,cb:cb,cc:cc,r3:r3,kt:kt}},'<p>Give angles in degrees unless the question states radians; solutions to 3 significant figures or exact where possible.</p>',parts,sol);
  }
  return mk({topic:'trig',name:'Solving trigonometric equations',lvl:lvl,p:{fn1:fn1,n1:n1,phi1:phi1,v1:v1[0],fn2:fn2,rs:rs,ca:ca,cb:cb,cc:cc}},'<p>Give angles in degrees unless the question states radians; solutions to 3 significant figures or exact where possible.</p>',parts,sol);
}

/* ---- trigonometry: R-addition ---- */
function genTrigR(lvl){
  const ab=pick([[3,4],[4,3],[5,12],[12,5],[8,15],[15,8],[7,24],[24,7]]),a=ab[0],b=ab[1],R=Math.hypot(a,b),al=deg(Math.atan(b/a)),thMax=90-al;
  const k=pick([1,2,-1,-2,3]).valueOf()*Math.max(1,Math.floor(R/5)),k2=Math.abs(k)<R?k:Math.round(R/2);
  const s0=deg(Math.asin(k2/R));const sols=[s0-al,180-s0-al].map(x=>((x%360)+360)%360).sort((p,q)=>p-q);
  const parts=[
    P('Express '+nx(a)+' sin <i>θ</i> + '+nx(b)+' cos <i>θ</i> in the form <i>R</i> sin(<i>θ</i> + <i>α</i>) where <i>R</i> &gt; 0 and 0 &lt; <i>α</i> &lt; 90°. Enter <i>R</i> then <i>α</i> in degrees.',list([R,al]),['M1 <i>R</i> cos <i>α</i> = '+nx(a)+' and <i>R</i> sin <i>α</i> = '+nx(b),'A1 <i>R</i> = '+nx(R),'M1 tan <i>α</i> = '+nx(b)+'/'+nx(a),'A1 <i>α</i> = '+n3(al,4)+'°'],{ph:'R, α'}),
    P('Write down the maximum value of '+nx(a)+' sin <i>θ</i> + '+nx(b)+' cos <i>θ</i> and the smallest positive value of <i>θ</i> at which it occurs. Enter the maximum then <i>θ</i> in degrees.',list([R,thMax]),['B1 Maximum <i>R</i> = '+nx(R),'M1 <i>θ</i> + <i>α</i> = 90°','A1 <i>θ</i> = '+n3(thMax,4)+'°'],{ph:'max, θ'}),
    P('Solve '+nx(a)+' sin <i>θ</i> + '+nx(b)+' cos <i>θ</i> = '+nx(k2)+' for 0 ≤ <i>θ</i> &lt; 360°.',list(sols),['M1 sin(<i>θ</i> + <i>α</i>) = '+nx(k2)+'/'+nx(R),'M1 Finds both values of <i>θ</i> + <i>α</i> (<i>x</i> and 180° − <i>x</i>)','M1 Subtracts <i>α</i> and adjusts to the range','A1 Both solutions'],{u:'°',ph:'θ1, θ2'})];
  const sol=['R = √('+a+'² + '+b+'²) = <b>'+nx(R)+'</b>, tan α = '+b+'/'+a+', <b>α = '+n3(al,4)+'°</b>.','The maximum value is R = <b>'+nx(R)+'</b> when θ + α = 90°, so <b>θ = '+n3(thMax,4)+'°</b>.','sin(θ + '+n3(al,4)+'°) = '+nx(k2)+'/'+nx(R)+' = '+n3(k2/R,4)+'. θ + α = '+n3(s0,4)+'° or '+n3(180-s0,4)+'°. Solutions <b>'+sols.map(x=>n3(x,4)+'°').join(', ')+'</b>.'];
  if(lvl==='A*'){
    const c=R+pick([1,2,3]),g=1/(c-R),l=1/(c+R);
    parts.push(P('Find the greatest and least values of 1/('+nx(c)+' + '+nx(a)+' sin <i>θ</i> + '+nx(b)+' cos <i>θ</i>). Enter the greatest then the least.',list([g,l]),['M1 Denominator ranges from '+nx(c)+' − '+nx(R)+' to '+nx(c)+' + '+nx(R),'A1 Greatest value 1/'+nx(c-R)+' = '+n3(g,4),'A1 Least value 1/'+nx(c+R)+' = '+n3(l,4)],{ph:'greatest, least'}));
    sol.push('The denominator lies between '+nx(c-R)+' and '+nx(c+R)+'. Greatest = 1/'+nx(c-R)+' = <b>'+n3(g,4)+'</b>, least = 1/'+nx(c+R)+' = <b>'+n3(l,4)+'</b>.');
    return mk({topic:'trig',name:'The R sin(θ + α) form',lvl:lvl,p:{a:a,b:b,R:R,al:al,thMax:thMax,k:k2,sols:sols,c:c,g:g,l:l}},'<p>Let f(<i>θ</i>) = '+nx(a)+' sin <i>θ</i> + '+nx(b)+' cos <i>θ</i>.</p>',parts,sol);
  }
  return mk({topic:'trig',name:'The R sin(θ + α) form',lvl:lvl,p:{a:a,b:b,R:R,al:al,thMax:thMax,k:k2,sols:sols}},'<p>Let f(<i>θ</i>) = '+nx(a)+' sin <i>θ</i> + '+nx(b)+' cos <i>θ</i>.</p>',parts,sol);
}

/* ================= PURE 2 ================= */
const LN=Math.log;
/* ---- exponential models ---- */
function genExpModel(lvl){
  const grow=rand()<0.5,A=pick([200,500,1000,2400]),rho=grow?pick([1.2,1.5,1.8,2.5,3]):pick([0.4,0.5,0.6,0.8]),T1=pick([2,3,4,5]),B=+(A*rho).toFixed(4),k=LN(B/A)/T1;
  const T2=pick([6,8,10]),NT2=A*Math.exp(k*T2),rho2=grow?pick([4,5,6,8]):pick([0.1,0.2,0.25]),C=A*rho2,tC=LN(rho2)/k;
  const what=grow?'bacteria':'a radioactive sample (grams)';let T3=0;
  const parts=[
    P('Find the value of <i>k</i>.',num(k),['M1 Substitutes <i>t</i> = '+T1+' and <i>N</i> = '+nx(B)+': '+nx(B)+' = '+A+'e<sup>'+T1+'<i>k</i></sup>','M1 Takes natural logs: '+T1+'<i>k</i> = ln('+nx(B/A)+')','A1 <i>k</i> = '+n3(k,4)],{}),
    P('Find the value of <i>N</i> when <i>t</i> = '+T2+'.',num(NT2),['M1 Substitutes <i>t</i> = '+T2+' with <i>k</i> = '+n3(k,4),'A1 '+n3(NT2,4)],{}),
    P('Find the value of <i>t</i> at which <i>N</i> = '+nx(C)+'.',num(tC),['M1 Forms '+nx(C)+' = '+A+'e<sup><i>kt</i></sup>, so e<sup><i>kt</i></sup> = '+nx(rho2),'M1 Takes logs: <i>t</i> = ln '+nx(rho2)+'/<i>k</i>','A1 '+n3(tC,4)],{u:'time units'})];
  const sol=['B/A = '+nx(B/A)+', so k = ln('+nx(B/A)+')/'+T1+' = <b>'+n3(k,4)+'</b>.','N = '+A+'e^{'+n3(k,4)+' × '+T2+'} = <b>'+n3(NT2,4)+'</b>.','e^{kt} = '+nx(rho2)+', t = ln '+nx(rho2)+'/'+n3(k,4)+' = <b>'+n3(tC,4)+'</b>.'];
  if(lvl==='A*'){
    const tD=LN(grow?2:0.5)/k;T3=pick([3,5,7]);const rate=k*A*Math.exp(k*T3);
    parts.push(P('Find the '+(grow?'doubling time':'half-life')+' of the model.',num(tD),['M1 Sets e<sup><i>kt</i></sup> = '+(grow?'2':'1/2'),'A1 <i>t</i> = ln '+(grow?'2':'(1/2)')+'/<i>k</i> = '+n3(tD,4)],{u:'time units'}));
    sol.push('e^{kt} = '+(grow?'2':'1/2')+' gives t = <b>'+n3(tD,4)+'</b>.');
    parts.push(P('Find the rate of change d<i>N</i>/d<i>t</i> when <i>t</i> = '+T3+'.',num(rate),['M1 d<i>N</i>/d<i>t</i> = <i>k</i>'+A+'e<sup><i>kt</i></sup> = <i>kN</i>','A1 '+n3(rate,4)+(rate<0?' (negative: decreasing)':'')],{}));
    sol.push('dN/dt = k × '+A+'e^{k × '+T3+'} = <b>'+n3(rate,4)+'</b>.');
  }
  return mk({topic:'explog',name:'Exponential growth and decay',lvl:lvl,p:{A:A,B:B,T1:T1,T2:T2,C:C,k:k,grow:grow,T3:T3}},
    '<p>The amount of '+what+' at time <i>t</i> is modelled by <i>N</i> = '+A+'e<sup><i>kt</i></sup>, where <i>k</i> is a constant. When <i>t</i> = '+T1+', <i>N</i> = '+nx(B)+'.</p>',parts,sol);
}
/* ---- logarithmic equations ---- */
function genLogEq(lvl){
  const a=pick([2,3,5]),kv=pick([7,10,20,50,100]),x1=LN(kv)/LN(a);
  const cc=pick([2,3,4]),Pp=Math.pow(a,cc);const fp=[];for(let v=1;v<=Pp;v++)if(Pp%v===0&&Pp/v>v)fp.push([Pp/v,v]);
  const fpair=pick(fp.length?fp:[[Pp,1]]),xs=fpair[0],dd=fpair[0]-fpair[1];
  const parts=[
    P('Solve '+a+'<sup><i>x</i></sup> = '+kv+', giving your answer to 3 significant figures.',num(x1),['M1 Takes logs of both sides: <i>x</i> ln '+a+' = ln '+kv,'A1 <i>x</i> = '+n3(x1,4)],{}),
    P('Solve log<sub>'+a+'</sub> <i>x</i> + log<sub>'+a+'</sub> (<i>x</i> − '+dd+') = '+cc+'.',num(xs),['M1 Combines: log<sub>'+a+'</sub> <i>x</i>(<i>x</i> − '+dd+')','M1 Converts: <i>x</i>(<i>x</i> − '+dd+') = '+a+'<sup>'+cc+'</sup> = '+Pp+' and solves the quadratic','A1 <i>x</i> = '+xs+', with the root <i>x</i> = '+(-fpair[1])+' rejected (log of a negative number)'],{})];
  const sol=['x ln '+a+' = ln '+kv+', <b>x = '+n3(x1,4)+'</b>.','log_'+a+' x(x − '+dd+') = '+cc+' gives x² − '+dd+'x − '+Pp+' = 0, so (x − '+xs+')(x + '+fpair[1]+') = 0. x = −'+fpair[1]+' is rejected because a logarithm of a negative number does not exist, so <b>x = '+xs+'</b>.'];
  let stemx='<p>Solve each equation.</p>';
  if(lvl==='A*'){
    const ms=pick([[0,1],[0,2],[1,2],[1,3],[0,3],[2,3]]),r1=Math.pow(a,ms[0]),r2=Math.pow(a,ms[1]);
    parts.push(P('Solve '+a+'<sup>2<i>x</i></sup> − '+(r1+r2)+'('+a+'<sup><i>x</i></sup>) + '+r1*r2+' = 0. Enter the smaller solution first.',list([ms[0],ms[1]]),['M1 Treats as a quadratic in <i>u</i> = '+a+'<sup><i>x</i></sup>','M1 Factorises: (<i>u</i> − '+r1+')(<i>u</i> − '+r2+') = 0','A1 <i>x</i> = '+ms[0],'A1 <i>x</i> = '+ms[1]],{ph:'x1, x2'}));
    sol.push('u = '+a+'^x: u² − '+(r1+r2)+'u + '+r1*r2+' = (u − '+r1+')(u − '+r2+') = 0, so '+a+'^x = '+r1+' or '+r2+': <b>x = '+ms[0]+' or '+ms[1]+'</b>.');
    const pq=pick([[2,3],[2,5],[3,5],[3,7]]),s=pick([1,2,3]),xd=s*LN(pq[0])/(LN(pq[1])-LN(pq[0]));
    parts.push(P('Solve '+pq[0]+'<sup><i>x</i> + '+s+'</sup> = '+pq[1]+'<sup><i>x</i></sup>, giving your answer to 3 significant figures.',num(xd),['M1 Takes logs: (<i>x</i> + '+s+') ln '+pq[0]+' = <i>x</i> ln '+pq[1],'M1 Collects <i>x</i> terms: <i>x</i>(ln '+pq[1]+' − ln '+pq[0]+') = '+s+' ln '+pq[0],'A1 <i>x</i> = '+n3(xd,4)],{}));
    sol.push('(x + '+s+') ln '+pq[0]+' = x ln '+pq[1]+', so x = '+s+' ln '+pq[0]+'/(ln '+pq[1]+' − ln '+pq[0]+') = <b>'+n3(xd,4)+'</b>.');
    return mk({topic:'explog',name:'Exponential and logarithmic equations',lvl:lvl,p:{a:a,kv:kv,cc:cc,dd:dd,xs:xs,ms:ms,pq:pq,s:s}},stemx,parts,sol);
  }
  return mk({topic:'explog',name:'Exponential and logarithmic equations',lvl:lvl,p:{a:a,kv:kv,cc:cc,dd:dd,xs:xs}},stemx,parts,sol);
}
/* ---- integration: substitution and ln ---- */
function genIntSub(lvl){
  const k=pick([2,4,6]),c=pick([1,2,3]),n=pick([2,3]),L=pick([1,2,3]),I1=k/(2*(n+1))*(Math.pow(L*L+c,n+1)-Math.pow(c,n+1));
  const c2=pick([1,2,4,5]),L2=pick([2,3,4]),I2=0.5*LN((L2*L2+c2)/c2);
  const parts=[
    P('Use the substitution <i>u</i> = <i>x</i>² + '+c+' to evaluate ∫<sub>0</sub><sup>'+L+'</sup> '+k+'<i>x</i>(<i>x</i>² + '+c+')<sup>'+n+'</sup> d<i>x</i>.',num(I1),['M1 d<i>u</i> = 2<i>x</i> d<i>x</i> and rewrites the integral as '+k/2+'∫ <i>u</i><sup>'+n+'</sup> d<i>u</i>','M1 Integrates: '+nx(k/2)+'<i>u</i><sup>'+(n+1)+'</sup>/'+(n+1),'M1 Changes the limits (or reverts to <i>x</i>) and applies them','A1 '+n3(I1,5)],{}),
    P('Evaluate ∫<sub>0</sub><sup>'+L2+'</sup> <i>x</i>/(<i>x</i>² + '+c2+') d<i>x</i>, giving your answer to 3 significant figures.',num(I2),['M1 Recognises the form ∫ f′(<i>x</i>)/f(<i>x</i>): ½ ln|<i>x</i>² + '+c2+'|','M1 Applies the limits','A1 '+n3(I2,4)],{})];
  const sol=['u = x² + '+c+': '+k+'x dx = '+nx(k/2)+' du. ∫ = '+nx(k/2)+'[u^{'+(n+1)+'}/'+(n+1)+'] from '+c+' to '+(L*L+c)+' = <b>'+n3(I1,5)+'</b>.','½ ln(x² + '+c2+') from 0 to '+L2+' = ½ ln('+(L2*L2+c2)+'/'+c2+') = <b>'+n3(I2,4)+'</b>.'];
  if(lvl==='A*'){
    const cp=pick([[9,4],[16,3],[25,12]]),I3=(Math.pow(cp[1]*cp[1]+cp[0],1.5)-Math.pow(cp[0],1.5))/3;
    parts.push(P('Evaluate ∫<sub>0</sub><sup>'+cp[1]+'</sup> <i>x</i>√(<i>x</i>² + '+cp[0]+') d<i>x</i>.',num(I3),['M1 Substitution <i>u</i> = <i>x</i>² + '+cp[0]+' with ½ d<i>u</i> = <i>x</i> d<i>x</i>','M1 Integrates ½<i>u</i><sup>1/2</sup> to ⅓<i>u</i><sup>3/2</sup>','A1 '+n3(I3,5)],{}));
    sol.push('(1/3)[(x² + '+cp[0]+')^{3/2}] from 0 to '+cp[1]+' = ('+Math.pow(cp[1]*cp[1]+cp[0],1.5)+' − '+Math.pow(cp[0],1.5)+')/3 = <b>'+n3(I3,5)+'</b>.');
    return mk({topic:'intTech',name:'Integration by substitution',lvl:lvl,p:{k:k,c:c,n:n,L:L,c2:c2,L2:L2,cp:cp}},'<p>Evaluate each integral exactly where possible.</p>',parts,sol);
  }
  return mk({topic:'intTech',name:'Integration by substitution',lvl:lvl,p:{k:k,c:c,n:n,L:L,c2:c2,L2:L2}},'<p>Evaluate each integral.</p>',parts,sol);
}
/* ---- integration by parts ---- */
function genIntParts(lvl){
  const k=pick([1,2,3,-1]),L=pick([1,2,3]),Ia=Math.exp(k*L)*(L/k-1/(k*k))+1/(k*k),L2=pick([2,3,4]),Ib=L2*L2/2*LN(L2)-(L2*L2-1)/4;
  const parts=[
    P('Use integration by parts to evaluate ∫<sub>0</sub><sup>'+L+'</sup> <i>x</i>e<sup>'+(k===1?'':nx(k))+'<i>x</i></sup> d<i>x</i>, to 3 significant figures.',num(Ia),['M1 Chooses <i>u</i> = <i>x</i>, d<i>v</i>/d<i>x</i> = e<sup>'+(k===1?'':nx(k))+'<i>x</i></sup>','M1 ∫ <i>u</i> d<i>v</i> = <i>uv</i> − ∫ <i>v</i> d<i>u</i> with the correct integral of e<sup><i>kx</i></sup>','M1 Applies the limits','A1 '+n3(Ia,4)],{}),
    P('Evaluate ∫<sub>1</sub><sup>'+L2+'</sup> <i>x</i> ln <i>x</i> d<i>x</i>, to 3 significant figures.',num(Ib),['M1 <i>u</i> = ln <i>x</i>, d<i>v</i>/d<i>x</i> = <i>x</i>','M1 [½<i>x</i>² ln <i>x</i>] − ∫ ½<i>x</i> d<i>x</i>','A1 '+n3(Ib,4)],{})];
  const sol=['∫ xe^{'+nx(k)+'x} dx = x e^{'+nx(k)+'x}/'+nx(k)+' − e^{'+nx(k)+'x}/'+nx(k*k)+'. Limits 0 to '+L+': <b>'+n3(Ia,4)+'</b>.','[½x² ln x − ¼x²] from 1 to '+L2+' = <b>'+n3(Ib,4)+'</b>.'];
  if(lvl==='A*'){
    const Ic=Math.exp(k*L)*(L*L/k-2*L/(k*k)+2/(k*k*k))-2/(k*k*k);
    parts.push(P('Evaluate ∫<sub>0</sub><sup>'+L+'</sup> <i>x</i>²e<sup>'+(k===1?'':nx(k))+'<i>x</i></sup> d<i>x</i> (integration by parts twice).',num(Ic),['M1 First application with <i>u</i> = <i>x</i>²','M1 Second application on ∫ 2<i>x</i>e<sup><i>kx</i></sup> d<i>x</i>','M1 Applies limits','A1 '+n3(Ic,4)],{}));
    sol.push('Two applications of parts give [e^{kx}(x²/k − 2x/k² + 2/k³)] from 0 to '+L+' = <b>'+n3(Ic,4)+'</b>.');
    return mk({topic:'intTech',name:'Integration by parts',lvl:lvl,p:{k:k,L:L,L2:L2}},'<p>Evaluate each definite integral.</p>',parts,sol);
  }
  return mk({topic:'intTech',name:'Integration by parts',lvl:lvl,p:{k:k,L:L,L2:L2}},'<p>Evaluate each definite integral.</p>',parts,sol);
}
/* ---- partial fractions ---- */
function genIntPF(lvl){
  let a,b,A,B;do{a=pick([1,2]);b=pick([3,4,5]);A=rnd(-3,4);B=rnd(-3,4)}while(!A||!B||A+B===0);
  const p=A+B,q=A*b+B*a,L=pick([1,2,3]),val=A*LN((L+a)/a)+B*LN((L+b)/b);
  const numr=polyStr([q,p]),den='(<i>x</i> + '+a+')(<i>x</i> + '+b+')';
  const parts=[
    P('Express '+fr(numr,den)+' in partial fractions <i>A</i>/(<i>x</i> + '+a+') + <i>B</i>/(<i>x</i> + '+b+'). Enter <i>A</i> then <i>B</i>.',list([A,B]),['M1 Sets '+numr+' = <i>A</i>(<i>x</i> + '+b+') + <i>B</i>(<i>x</i> + '+a+')','M1 Substitutes <i>x</i> = −'+a+' and <i>x</i> = −'+b+' (or equates coefficients)','A1 <i>A</i> = '+A,'A1 <i>B</i> = '+B],{ph:'A, B'}),
    P('Hence evaluate ∫<sub>0</sub><sup>'+L+'</sup> '+fr(numr,den)+' d<i>x</i>, to 3 significant figures.',num(val),['M1 Integrates to <i>A</i> ln|<i>x</i> + '+a+'| + <i>B</i> ln|<i>x</i> + '+b+'|','M1 Applies the limits','A1 '+n3(val,4)],{})];
  const sol=[numr+' = A(x + '+b+') + B(x + '+a+'). x = −'+a+': '+nx(A*(b-a))+' ⇒ A = <b>'+A+'</b>; x = −'+b+': B = <b>'+B+'</b>.','['+A+' ln(x + '+a+') + '+B+' ln(x + '+b+')] from 0 to '+L+' = <b>'+n3(val,4)+'</b>.'];
  if(lvl==='A*'){
    const kk=Math.pow((L+a)/a,A)*Math.pow((L+b)/b,B);
    parts.push(P('Given that the integral in part (b) can be written as ln <i>k</i>, find the value of <i>k</i>.',num(kk),['M1 Uses ln laws: <i>A</i> ln((<i>L</i> + '+a+')/'+a+') = ln(((<i>L</i> + '+a+')/'+a+')<sup><i>A</i></sup>)','M1 Combines into a single logarithm','A1 <i>k</i> = '+n3(kk,5)],{}));
    sol.push('k = (('+L+' + '+a+')/'+a+')^{'+A+'} × (('+L+' + '+b+')/'+b+')^{'+B+'} = <b>'+n3(kk,5)+'</b>.');
  }
  return mk({topic:'intTech',name:'Partial fractions and integration',lvl:lvl,p:{a:a,b:b,A:A,B:B,p:p,q:q,L:L,val:val}},'<p>Let f(<i>x</i>) = '+fr(numr,den)+'.</p>',parts,sol);
}
/* ---- parametric equations ---- */
function genParam(lvl){
  const pp2=pick([1,2,3]),qq=pick([1,2]),s=pick([1,2]),r=-3*qq*s*s,t0=pick([2,3]).valueOf()+(s===2?1:0);
  const X=t=>pp2*t*t,Y=t=>qq*t*t*t+r*t,m=(3*qq*t0*t0+r)/(2*pp2*t0),x0=X(t0),y0=Y(t0),ic=y0-m*x0;
  const xs=X(s),ys=Y(s),t2=pick([2,3]);const area0=2*pp2*(qq*Math.pow(t2,5)/5+r*Math.pow(t2,3)/3);
  const parts=[
    P('Find d<i>y</i>/d<i>x</i> in terms of <i>t</i>, and hence its value when <i>t</i> = '+t0+'.',num(m),['M1 d<i>x</i>/d<i>t</i> = '+nx(2*pp2)+'<i>t</i> and d<i>y</i>/d<i>t</i> = '+polyStr([r,0,3*qq]),'M1 d<i>y</i>/d<i>x</i> = (d<i>y</i>/d<i>t</i>)/(d<i>x</i>/d<i>t</i>)','A1 Value at <i>t</i> = '+t0+': '+n3(m,4)],{}),
    P('Find the equation of the tangent at the point where <i>t</i> = '+t0+' in the form <i>y</i> = <i>mx</i> + <i>c</i>. Enter <i>m</i> then <i>c</i>.',list([m,ic]),['M1 Point ('+nx(x0)+', '+nx(y0)+') found','M1 Uses <i>y</i> − <i>y</i><sub>1</sub> = <i>m</i>(<i>x</i> − <i>x</i><sub>1</sub>)','A1 <i>m</i> and <i>c</i> correct'],{ph:'m, c'}),
    P('Find the coordinates of the point on the curve, with <i>t</i> &gt; 0, at which the tangent is horizontal.',list([xs,ys]),['M1 Sets d<i>y</i>/d<i>t</i> = 0: '+polyStr([r,0,3*qq])+' = 0','A1 <i>t</i> = '+s,'A1 Coordinates ('+nx(xs)+', '+nx(ys)+')'],{ph:'x, y'})];
  const sol=['dy/dx = ('+polyStr([r,0,3*qq])+')/('+nx(2*pp2)+'t). At t = '+t0+': <b>'+n3(m,4)+'</b>.','Point ('+nx(x0)+', '+nx(y0)+'). y = '+n3(m,4)+'x '+sg(ic)+': <b>m = '+n3(m,4)+', c = '+n3(ic,4)+'</b>.','dy/dt = 0 ⇒ t² = '+nx(s*s)+', t = '+s+'. Point <b>('+nx(xs)+', '+nx(ys)+')</b>.'];
  if(lvl==='A*'){
    parts.push(P('Evaluate ∫ <i>y</i> d<i>x</i> between <i>t</i> = 0 and <i>t</i> = '+t2+'.',num(area0),['M1 ∫ <i>y</i> (d<i>x</i>/d<i>t</i>) d<i>t</i> with d<i>x</i>/d<i>t</i> = '+nx(2*pp2)+'<i>t</i>','M1 Integrates the resulting polynomial in <i>t</i>','A1 '+n3(area0,5)],{}));
    sol.push('∫₀^{'+t2+'} ('+polyStr([0,r,0,qq])+') × '+nx(2*pp2)+'t dt = <b>'+n3(area0,5)+'</b>.');
    const Ar=2.4*Math.sqrt(3)*pp2*qq*Math.pow(s,5);
    parts.push(P('The curve meets the <i>x</i>-axis (for <i>x</i> &gt; 0) at the point where <i>t</i> = '+(s===1?'':s)+'√3. Find the area of the region between the curve and the <i>x</i>-axis, for <i>x</i> ≥ 0.',num(Ar),['M1 Limits <i>t</i> = 0 to <i>t</i> = '+(s===1?'':s)+'√3 (where <i>y</i> = 0)','M1 Evaluates ∫ <i>y</i> d<i>x</i> and takes the modulus (the region is below the axis)','A1 '+n3(Ar,5)],{}));
    sol.push('The value of ∫ y dx from t = 0 to '+s+'√3 is '+n3(-Ar,5)+' (negative since y &lt; 0), so the area is <b>'+n3(Ar,5)+'</b>.');
    return mk({topic:'param',name:'Parametric equations',lvl:lvl,p:{p:pp2,q:qq,s:s,r:r,t0:t0,t2:t2}},'<p>A curve has parametric equations <i>x</i> = '+(pp2===1?'':nx(pp2))+'<i>t</i>², <i>y</i> = '+polyStr([0,r,0,qq]).replace(/<i>x<\/i>/g,'<i>t</i>')+'.</p>',parts,sol);
  }
  return mk({topic:'param',name:'Parametric equations',lvl:lvl,p:{p:pp2,q:qq,s:s,r:r,t0:t0}},'<p>A curve has parametric equations <i>x</i> = '+(pp2===1?'':nx(pp2))+'<i>t</i>², <i>y</i> = '+polyStr([0,r,0,qq]).replace(/<i>x<\/i>/g,'<i>t</i>')+'.</p>',parts,sol);
}
/* ---- implicit differentiation ---- */
function genImplicit(lvl){
  let a,b,x0,y0,C,den,xx;
  for(let i=0;i<2000;i++){a=pick([1,2,3,-1,-2]);b=pick([1,2,3,-1,-2]);x0=rnd(-3,3);y0=rnd(-3,3);if(!x0||!y0)continue;C=x0*x0+a*x0*y0+b*y0*y0;if(a*x0+2*b*y0===0)continue;den=4*b/(a*a)-1;if(Math.abs(den)<1e-9)continue;xx=C/den;if(xx>0&&C!==0)break}
  const m=-(2*x0+a*y0)/(a*x0+2*b*y0),ic=y0-m*x0,xs=Math.sqrt(xx),ys=-2*xs/a;
  const eqn='<i>x</i>² '+(a<0?'−':'+')+' '+(Math.abs(a)===1?'':Math.abs(a))+'<i>xy</i> '+(b<0?'−':'+')+' '+(Math.abs(b)===1?'':Math.abs(b))+'<i>y</i>² = '+C;
  const parts=[
    P('Find d<i>y</i>/d<i>x</i> at the point ('+nx(x0)+', '+nx(y0)+').',num(m),['M1 Differentiates implicitly: 2<i>x</i> + '+a+'(<i>y</i> + <i>x</i> d<i>y</i>/d<i>x</i>) + '+2*b+'<i>y</i> d<i>y</i>/d<i>x</i> = 0 (product rule on <i>xy</i>)','M1 Collects d<i>y</i>/d<i>x</i> terms and rearranges','A1 Value '+n3(m,4)],{}),
    P('Find the equation of the tangent at ('+nx(x0)+', '+nx(y0)+') in the form <i>y</i> = <i>mx</i> + <i>c</i>. Enter <i>m</i> then <i>c</i>.',list([m,ic]),['M1 Uses <i>y</i> − '+nx(y0)+' = <i>m</i>(<i>x</i> − '+nx(x0)+')','A1 <i>m</i>','A1 <i>c</i>'],{ph:'m, c'})];
  const sol=['d/dx: 2x + '+a+'y + '+a+'x y′ + '+2*b+'y y′ = 0, so y′ = −(2x + '+a+'y)/('+a+'x + '+2*b+'y). At ('+nx(x0)+', '+nx(y0)+'): <b>'+n3(m,4)+'</b>.','y = '+n3(m,4)+'x '+sg(ic)+': <b>m = '+n3(m,4)+', c = '+n3(ic,4)+'</b>.'];
  if(lvl==='A*'){
    parts.push(P('Find the coordinates of the point on the curve with positive <i>x</i>-coordinate at which the tangent is horizontal.',list([xs,ys]),['M1 Sets d<i>y</i>/d<i>x</i> = 0, i.e. 2<i>x</i> + '+a+'<i>y</i> = 0, so <i>y</i> = −2<i>x</i>/'+a,'M1 Substitutes into the equation of the curve to get <i>x</i>² = '+n3(xx,5),'A1 <i>x</i> = '+n3(xs,4),'A1 <i>y</i> = '+n3(ys,4)],{ph:'x, y'}));
    sol.push('y′ = 0 ⇒ 2x + '+a+'y = 0, y = −2x/'+a+'. Substitute: x²(4×'+b+'/'+a*a+' − 1) = '+C+', x² = '+n3(xx,5)+'. <b>x = '+n3(xs,4)+', y = '+n3(ys,4)+'</b>.');
  }
  return mk({topic:'implicit',name:'Implicit differentiation',lvl:lvl,p:{a:a,b:b,x0:x0,y0:y0,C:C,m:m,xs:xs,ys:ys}},'<p>A curve has equation '+eqn+'. The point ('+nx(x0)+', '+nx(y0)+') lies on the curve.</p>',parts,sol);
}

/* ================= PURE 3 ================= */
/* ---- separable differential equations ---- */
function genDESep(lvl){
  const f1=rand()<0.5,y0=pick([1,2,3,4,5]);let k,L,Yt,x1,sol,parts,ode,yL,xY,slope;
  if(f1){
    k=pick([0.5,1,2]);L=pick([1,2,3]);x1=pick([1.5,2,2.5]);Yt=+(y0*Math.exp(k*x1*x1/2)).toPrecision(4);
    ode='d<i>y</i>/d<i>x</i> = '+(k===1?'':nx(k))+'<i>xy</i>';yL=y0*Math.exp(k*L*L/2);xY=Math.sqrt(2*LN(Yt/y0)/k);slope=k*L*yL;
    parts=[P('Solve the differential equation to find <i>y</i> in terms of <i>x</i>, and hence find the value of <i>y</i> when <i>x</i> = '+L+'.',num(yL),['M1 Separates variables: ∫ 1/<i>y</i> d<i>y</i> = ∫ '+nx(k)+'<i>x</i> d<i>x</i>','A1 ln <i>y</i> = '+nx(k/2)+'<i>x</i>² + <i>C</i>','M1 Uses <i>x</i> = 0, <i>y</i> = '+y0+' to find the constant (<i>C</i> = ln '+y0+')','A1 <i>y</i> = '+y0+'e<sup>'+nx(k/2)+'<i>x</i>²</sup>','A1 Value when <i>x</i> = '+L+': '+n3(yL,4)],{}),
      P('Find the positive value of <i>x</i> for which <i>y</i> = '+nx(Yt)+'.',num(xY),['M1 Substitutes into the particular solution and takes logs','A1 <i>x</i> = '+n3(xY,4)],{})];
    sol=['∫ dy/y = ∫ '+nx(k)+'x dx ⇒ ln y = '+nx(k/2)+'x² + C. At (0, '+y0+'): C = ln '+y0+'. y = '+y0+'e^{'+nx(k/2)+'x²}. When x = '+L+': <b>'+n3(yL,4)+'</b>.','ln('+nx(Yt)+'/'+y0+') = '+nx(k/2)+'x², x = <b>'+n3(xY,4)+'</b>.'];
  } else {
    k=pick([1,2,3,4]);L=pick([1,2,3]);Yt=pick([y0+2,y0+3,y0+5]);ode='d<i>y</i>/d<i>x</i> = '+(k===1?'':nx(k))+'<i>x</i>/<i>y</i>';
    yL=Math.sqrt(y0*y0+k*L*L);xY=Math.sqrt((Yt*Yt-y0*y0)/k);slope=k*L/yL;
    parts=[P('Solve the differential equation to find <i>y</i><sup>2</sup> in terms of <i>x</i>, and hence find the value of <i>y</i> when <i>x</i> = '+L+' (take <i>y</i> &gt; 0).',num(yL),['M1 Separates variables: ∫ <i>y</i> d<i>y</i> = ∫ '+nx(k)+'<i>x</i> d<i>x</i>','A1 ½<i>y</i>² = '+nx(k/2)+'<i>x</i>² + <i>C</i>','M1 Uses <i>x</i> = 0, <i>y</i> = '+y0+' to find the constant','A1 <i>y</i>² = '+nx(k)+'<i>x</i>² + '+y0*y0,'A1 Value when <i>x</i> = '+L+': '+n3(yL,4)],{}),
      P('Find the positive value of <i>x</i> for which <i>y</i> = '+Yt+'.',num(xY),['M1 Substitutes into <i>y</i>² = '+nx(k)+'<i>x</i>² + '+y0*y0,'A1 <i>x</i> = '+n3(xY,4)],{})];
    sol=['∫ y dy = ∫ '+nx(k)+'x dx ⇒ y²/2 = '+nx(k/2)+'x² + C. At (0, '+y0+'): C = '+nx(y0*y0/2)+'. y² = '+nx(k)+'x² + '+y0*y0+'. When x = '+L+': <b>'+n3(yL,4)+'</b>.',Yt+'² = '+nx(k)+'x² + '+y0*y0+', x = <b>'+n3(xY,4)+'</b>.'];
  }
  if(lvl==='A*'){
    parts.push(P('Find the gradient of the solution curve at <i>x</i> = '+L+'.',num(slope),['M1 Uses the differential equation with the value of <i>y</i> found at <i>x</i> = '+L,'A1 '+n3(slope,4)],{}));
    sol.push('dy/dx = '+(f1?nx(k)+' × '+L+' × '+n3(yL,4):nx(k)+' × '+L+'/'+n3(yL,4))+' = <b>'+n3(slope,4)+'</b>.');
  }
  return mk({topic:'de',name:'Separable differential equations',lvl:lvl,p:{f1:f1,k:k,y0:y0,L:L,Yt:Yt}},'<p>A curve satisfies the differential equation '+ode+', and passes through the point (0, '+y0+'), with <i>y</i> &gt; 0.</p>',parts,sol);
}
/* ---- Newton's law of cooling ---- */
function genDECool(lvl){
  const Te=pick([15,20,25]),T0=pick([80,90,100]),fr1=pick([0.5,0.6,0.7,0.8]),t1=pick([5,10,15,20]),T1=Te+(T0-Te)*fr1,k=LN((T0-Te)/(T1-Te))/t1;
  const t2=pick([30,40,45]),Tt=Te+(T0-Te)*Math.exp(-k*t2),T2=pick([Te+10,Te+15,Te+20]),tt=LN((T0-Te)/(T2-Te))/k;
  let t3o=0;
  const parts=[
    P('Show that <i>T</i> = '+Te+' + '+(T0-Te)+'e<sup>−<i>kt</i></sup>, and find the value of <i>k</i> using the temperature at <i>t</i> = '+t1+'.',num(k),['M1 Separates variables: ∫ 1/(<i>T</i> − '+Te+') d<i>T</i> = ∫ −<i>k</i> d<i>t</i>','A1 ln(<i>T</i> − '+Te+') = −<i>kt</i> + <i>C</i> and <i>T</i> = '+Te+' + '+(T0-Te)+'e<sup>−<i>kt</i></sup> using <i>T</i>(0) = '+T0,'M1 Substitutes <i>t</i> = '+t1+', <i>T</i> = '+nx(T1),'A1 <i>k</i> = '+n3(k,4)],{}),
    P('Find the temperature when <i>t</i> = '+t2+'.',num(Tt),['M1 Substitutes <i>t</i> = '+t2+' with the value of <i>k</i>','A1 '+n3(Tt,4)],{u:'°C'}),
    P('Find the time taken for the temperature to fall to '+T2+' °C.',num(tt),['M1 Sets '+T2+' = '+Te+' + '+(T0-Te)+'e<sup>−<i>kt</i></sup>','M1 Takes natural logs','A1 '+n3(tt,4)],{u:'minutes'})];
  const sol=['T − '+Te+' = '+(T0-Te)+'e^{−kt}. At t = '+t1+': '+nx(T1-Te)+' = '+(T0-Te)+'e^{−'+t1+'k}, so <b>k = '+n3(k,4)+'</b>.','T = '+Te+' + '+(T0-Te)+'e^{−'+n3(k,4)+' × '+t2+'} = <b>'+n3(Tt,4)+'</b>.',(T2-Te)+' = '+(T0-Te)+'e^{−kt} ⇒ t = ln('+(T0-Te)+'/'+(T2-Te)+')/'+n3(k,4)+' = <b>'+n3(tt,4)+'</b>.'];
  if(lvl==='A*'){
    const t3=pick([5,10,20]);t3o=t3;const rate=-k*(Te+(T0-Te)*Math.exp(-k*t3)-Te);
    parts.push(P('Find the rate at which the temperature is changing when <i>t</i> = '+t3+' (include the sign).',num(rate),['M1 Uses d<i>T</i>/d<i>t</i> = −<i>k</i>(<i>T</i> − '+Te+') with <i>T</i> found at <i>t</i> = '+t3,'A1 '+n3(rate,4)],{u:'°C per minute'}));
    sol.push('T(' + t3 + ') − '+Te+' = '+n3((T0-Te)*Math.exp(-k*t3),5)+'. dT/dt = −'+n3(k,4)+' × '+n3((T0-Te)*Math.exp(-k*t3),5)+' = <b>'+n3(rate,4)+'</b>.');
    parts.push(P('State the long-term temperature predicted by the model.',num(Te),['B1 '+Te+' °C (the room temperature, since e<sup>−<i>kt</i></sup> → 0)'],{u:'°C'}));
    sol.push('As t → ∞, e^{−kt} → 0 and T → <b>'+Te+' °C</b>.');
  }
  return mk({topic:'de',name:'Newton\'s law of cooling',lvl:lvl,p:{Te:Te,T0:T0,T1:T1,t1:t1,k:k,t2:t2,T2:T2,t3:t3o}},
    '<p>A liquid cools in a room at constant temperature '+Te+' °C. At time <i>t</i> minutes its temperature <i>T</i> °C satisfies d<i>T</i>/d<i>t</i> = −<i>k</i>(<i>T</i> − '+Te+'), where <i>k</i> is a positive constant. Initially <i>T</i> = '+T0+', and when <i>t</i> = '+t1+', <i>T</i> = '+nx(T1)+'.</p>',parts,sol);
}
/* ---- numerical methods: Newton-Raphson ---- */
function genNewton(lvl){
  let a,b,m;for(;;){a=rnd(1,5);b=rnd(3,12);m=0;for(let x=1;x<6;x++){const f0=x*x*x-a*x-b,f1=(x+1)**3-a*(x+1)-b;if(f0<0&&f1>0){m=x;break}}if(m)break}
  const f=x=>x*x*x-a*x-b,fp=x=>3*x*x-a,x0=m+1,x1=x0-f(x0)/fp(x0),x2=x1-f(x1)/fp(x1);let rt=x0;for(let i=0;i<60;i++)rt-=f(rt)/fp(rt);
  const fx='<i>x</i>³ − '+(a===1?'':a)+'<i>x</i> − '+b;
  const parts=[
    P('Evaluate f('+m+') and f('+(m+1)+'). Enter both values.',list([f(m),f(m+1)]),['M1 Substitutes <i>x</i> = '+m+' and <i>x</i> = '+(m+1),'A1 f('+m+') = '+f(m)+' and f('+(m+1)+') = '+f(m+1)],{ph:'f('+m+'), f('+(m+1)+')'}),
    P('Explain why the equation f(<i>x</i>) = 0 has a root between <i>x</i> = '+m+' and <i>x</i> = '+(m+1)+'.',SELF,['B1 f is continuous and changes sign (f('+m+') &lt; 0, f('+(m+1)+') &gt; 0)','B1 so there is a root in the interval']),
    P('Use the Newton–Raphson method with <i>x</i><sub>0</sub> = '+x0+' to find <i>x</i><sub>1</sub> and <i>x</i><sub>2</sub>.',list([x1,x2]),['M1 f′(<i>x</i>) = '+polyStr([-a,0,3]),'M1 Uses <i>x</i><sub><i>n</i>+1</sub> = <i>x</i><sub><i>n</i></sub> − f(<i>x</i><sub><i>n</i></sub>)/f′(<i>x</i><sub><i>n</i></sub>)','A1 <i>x</i><sub>1</sub> = '+n3(x1,5),'A1 <i>x</i><sub>2</sub> = '+n3(x2,5)],{ph:'x1, x2'})];
  const sol=['f('+m+') = <b>'+f(m)+'</b>, f('+(m+1)+') = <b>'+f(m+1)+'</b>.','There is a change of sign and f is continuous on ['+m+', '+(m+1)+'], so there is a root in the interval.','f′(x) = '+polyStr([-a,0,3])+'. x₁ = '+x0+' − '+f(x0)+'/'+fp(x0)+' = <b>'+n3(x1,5)+'</b>, x₂ = <b>'+n3(x2,5)+'</b>.'];
  if(lvl==='A*'){
    const g=x=>Math.cbrt(a*x+b),y1=g(x0),y2=g(y1);
    parts.push(P('Show that the equation f(<i>x</i>) = 0 can be rearranged as <i>x</i> = ∛('+(a===1?'':a)+'<i>x</i> + '+b+').',SELF,['M1 Starts from <i>x</i>³ − '+(a===1?'':a)+'<i>x</i> − '+b+' = 0','A1 (cso) Rearranges to <i>x</i>³ = '+(a===1?'':a)+'<i>x</i> + '+b+' and takes the cube root']));
    sol.push('x³ = '+(a===1?'':a)+'x + '+b+', so x = ∛('+(a===1?'':a)+'x + '+b+').');
    parts.push(P('Use the iteration <i>x</i><sub><i>n</i>+1</sub> = ∛('+(a===1?'':a)+'<i>x</i><sub><i>n</i></sub> + '+b+') with <i>x</i><sub>0</sub> = '+x0+' to find <i>x</i><sub>1</sub> and <i>x</i><sub>2</sub>.',list([y1,y2]),['M1 <i>x</i><sub>1</sub> = ∛('+a+' × '+x0+' + '+b+')','A1 <i>x</i><sub>1</sub> = '+n3(y1,5),'A1 <i>x</i><sub>2</sub> = '+n3(y2,5)],{ph:'x1, x2'}));
    sol.push('x₁ = ∛('+(a*x0+b)+') = <b>'+n3(y1,5)+'</b>, x₂ = <b>'+n3(y2,5)+'</b>.');
    parts.push(P('Hence find the root of f(<i>x</i>) = 0 correct to 3 decimal places.',num(+rt.toFixed(3),{abs:0.0006}),['M1 Continues iterating to convergence (or checks a sign change in [<i>r</i> − 0.0005, <i>r</i> + 0.0005])','A1 '+rt.toFixed(3)],{}));
    sol.push('Iterating to convergence gives <b>'+rt.toFixed(3)+'</b>.');
  }
  return mk({topic:'numer',name:'Root finding with Newton–Raphson',lvl:lvl,p:{a:a,b:b,m:m,x0:x0,rt:rt}},'<p>f(<i>x</i>) = '+fx+'.</p>',parts,sol);
}
/* ---- numerical methods: trapezium rule ---- */
function genTrap(lvl){
  const c=pick([1,2,3]),iv=pick([[0,2],[0,4],[1,3]]),a=iv[0],b=iv[1],n=4,h=(b-a)/n,f=x=>1/(x+c);
  const ys=[];for(let i=0;i<=n;i++)ys.push(f(a+i*h));const T=h/2*(ys[0]+2*(ys[1]+ys[2]+ys[3])+ys[4]),ex=LN((b+c)/(a+c));
  const xs=[];for(let i=0;i<=n;i++)xs.push(nx(a+i*h));
  const parts=[
    P('Use the trapezium rule with 4 strips to estimate ∫<sub>'+a+'</sub><sup>'+b+'</sup> 1/(<i>x</i> + '+c+') d<i>x</i>, giving your answer to 3 significant figures.',num(T),['B1 Strip width '+nx(h),'M1 Trapezium rule: ½<i>h</i>[first + last + 2(sum of others)]','A1 Correct bracket','A1 '+n3(T,4)],{}),
    P('Find the exact value of the integral, and give it to 3 significant figures.',num(ex),['M1 ∫ 1/(<i>x</i> + '+c+') d<i>x</i> = ln|<i>x</i> + '+c+'|','M1 Applies the limits','A1 ln '+nx((b+c)/(a+c))+' = '+n3(ex,4)],{}),
    P('State, with a reason, whether the trapezium estimate is an overestimate or an underestimate.',SELF,['B1 Overestimate','B1 The curve is convex (the trapezia lie above the curve, since f″(<i>x</i>) &gt; 0)'])];
  const sol=['h = '+nx(h)+'. T = '+nx(h/2)+'[ '+n3(ys[0],5)+' + '+n3(ys[4],5)+' + 2('+n3(ys[1],5)+' + '+n3(ys[2],5)+' + '+n3(ys[3],5)+') ] = <b>'+n3(T,4)+'</b>.','[ln(x + '+c+')] from '+a+' to '+b+' = ln '+nx((b+c)/(a+c))+' = <b>'+n3(ex,4)+'</b>.','The estimate is an <b>overestimate</b> because the curve is convex, so each trapezium lies above the curve.'];
  if(lvl==='A*'){
    const pe=Math.abs(T-ex)/ex*100,h8=(b-a)/8;let s8=f(a)+f(b);for(let i=1;i<8;i++)s8+=2*f(a+i*h8);const T8=h8/2*s8;
    parts.push(P('Find the percentage error of the estimate in part (a), using the exact value.',num(pe),['M1 |estimate − exact|/exact × 100','A1 '+n3(pe,4)+'%'],{u:'%'}));
    sol.push('|'+n3(T,5)+' − '+n3(ex,5)+'|/'+n3(ex,5)+' × 100 = <b>'+n3(pe,4)+'%</b>.');
    parts.push(P('Use the trapezium rule with 8 strips to obtain a better estimate of the integral.',num(T8),['B1 New strip width '+nx(h8),'M1 Trapezium rule with 9 ordinates','A1 '+n3(T8,4)],{}));
    sol.push('With h = '+nx(h8)+': <b>'+n3(T8,4)+'</b>, closer to '+n3(ex,4)+'.');
    return mk({topic:'numer',name:'The trapezium rule',lvl:lvl,p:{c:c,a:a,b:b,T:T,ex:ex,pe:pe,T8:T8}},'<p>The table shows values of <i>y</i> = 1/(<i>x</i> + '+c+').</p>'+tbl(['<i>x</i>'].concat(xs),[['<i>y</i>'].concat(ys.map(v=>n3(v,4)))]),parts,sol);
  }
  return mk({topic:'numer',name:'The trapezium rule',lvl:lvl,p:{c:c,a:a,b:b,T:T,ex:ex}},'<p>The table shows values of <i>y</i> = 1/(<i>x</i> + '+c+').</p>'+tbl(['<i>x</i>'].concat(xs),[['<i>y</i>'].concat(ys.map(v=>n3(v,4)))]),parts,sol);
}
/* ---- functions: composites and inverses ---- */
function genFunc(lvl){
  const a=pick([2,3,4,5]),b=rnd(-6,6),c=rnd(-4,5),x0=pick([-2,-1,1,2,3]),y0=a*rnd(-3,5)+b,fx=(a===1?'':a)+'<i>x</i>'+(b?(b<0?' − ':' + ')+Math.abs(b):''),gx='<i>x</i>² '+(c<0?'− ':'+ ')+Math.abs(c);
  const fg=a*(x0*x0+c)+b,gf=Math.pow(a*x0+b,2)+c,finv=(y0-b)/a;
  const parts=[
    P('Find fg('+nx(x0)+').',num(fg),['M1 g('+nx(x0)+') = '+nx(x0*x0+c)+' (evaluates the inside function first)','A1 fg('+nx(x0)+') = '+nx(fg)],{}),
    P('Find gf('+nx(x0)+').',num(gf),['M1 f('+nx(x0)+') = '+nx(a*x0+b),'A1 gf('+nx(x0)+') = '+nx(gf)],{}),
    P('Find f<sup>−1</sup>('+nx(y0)+').',num(finv),['M1 Sets <i>y</i> = '+(a===1?'':a)+'<i>x</i> '+sg(b)+' and rearranges for <i>x</i>','A1 f<sup>−1</sup>('+nx(y0)+') = '+nx(finv)],{})];
  const sol=['g('+nx(x0)+') = '+nx(x0*x0+c)+', so fg('+nx(x0)+') = <b>'+nx(fg)+'</b>.','f('+nx(x0)+') = '+nx(a*x0+b)+', so gf('+nx(x0)+') = <b>'+nx(gf)+'</b>.','f⁻¹(y) = (y − '+nx(b)+')/'+a+', so f⁻¹('+nx(y0)+') = <b>'+nx(finv)+'</b>.'];
  if(lvl==='A*'){
    const mm=pick([1,2,3,4]),kk=c+mm*mm,sols=[(-mm-b)/a,(mm-b)/a].sort((p,q)=>p-q),minfg=a*c+b;
    parts.push(P('Solve gf(<i>x</i>) = '+nx(kk)+'. Enter the smaller solution first.',list(sols),['M1 Forms ('+(a===1?'':a)+'<i>x</i> '+sg(b)+')² '+sg(c)+' = '+nx(kk),'M1 Takes square roots (both signs): '+(a===1?'':a)+'<i>x</i> '+sg(b)+' = ±'+mm,'A1 Both solutions'],{ph:'x1, x2'}));
    sol.push('('+(a===1?'':a)+'x '+sg(b)+')² = '+nx(mm*mm)+', so '+(a===1?'':a)+'x '+sg(b)+' = ±'+mm+': <b>x = '+sols.map(nx).join(' or ')+'</b>.');
    parts.push(P('Find the least value of fg(<i>x</i>) for real <i>x</i>.',num(minfg),['M1 Notes <i>x</i>² ≥ 0 so g(<i>x</i>) has least value '+nx(c)+' (at <i>x</i> = 0) and f is increasing','A1 '+nx(minfg)],{}));
    sol.push('g has least value '+nx(c)+' at x = 0 and f is increasing, so the least value of fg is f('+nx(c)+') = <b>'+nx(minfg)+'</b>.');
    return mk({topic:'func',name:'Composite and inverse functions',lvl:lvl,p:{a:a,b:b,c:c,x0:x0,y0:y0,mm:mm,kk:kk}},'<p>The functions f and g are defined for all real <i>x</i> by f(<i>x</i>) = '+fx+' and g(<i>x</i>) = '+gx+'.</p>',parts,sol);
  }
  return mk({topic:'func',name:'Composite and inverse functions',lvl:lvl,p:{a:a,b:b,c:c,x0:x0,y0:y0}},'<p>The functions f and g are defined for all real <i>x</i> by f(<i>x</i>) = '+fx+' and g(<i>x</i>) = '+gx+'.</p>',parts,sol);
}
/* ---- modulus equations ---- */
function genMod(lvl){
  let a,b,c,d,x1,x2,v;
  for(let i=0;i<5000;i++){
    a=pick([2,3,4,5]);b=rnd(-8,8);c=pick([-1,1,2,-2]);d=rnd(2,12);if(Math.abs(c)>=a)continue;
    x1=(d-b)/(a-c);x2=(-d-b)/(a+c);const ok1=c*x1+d>=-1e-9,ok2=c*x2+d>=-1e-9;
    if(ok1&&ok2&&Math.abs(x1-x2)>1e-9){v=[x1,x2].sort((p,q)=>p-q);break}
  }
  const [lo,hi]=v,vx=-b/a,ylo=c*lo+d,yhi=c*hi+d,area=Math.abs((lo-vx)*(yhi-0)-(hi-vx)*(ylo-0))/2;
  const ex='|'+(a===1?'':a)+'<i>x</i>'+(b?(b<0?' − ':' + ')+Math.abs(b):'')+'| = '+(c===1?'':c===-1?'−':c)+'<i>x</i> + '+d;
  const parts=[
    P('Find the <i>x</i>-coordinate of the vertex of the graph of <i>y</i> = |'+(a===1?'':a)+'<i>x</i>'+(b?(b<0?' − ':' + ')+Math.abs(b):'')+'|.',num(vx),['M1 Sets '+(a===1?'':a)+'<i>x</i> '+sg(b)+' = 0','A1 <i>x</i> = '+n3(vx,4)],{}),
    P('Solve '+ex+'. Enter the smaller solution first.',list(v),['M1 Considers both cases: '+(a===1?'':a)+'<i>x</i> '+sg(b)+' = '+(c===1?'':c===-1?'−':c)+'<i>x</i> + '+d+' and '+(a===1?'':a)+'<i>x</i> '+sg(b)+' = −('+(c===1?'':c===-1?'−':c)+'<i>x</i> + '+d+')','A1 One correct solution','A1 Both solutions, checked in the original equation'],{ph:'x1, x2'})];
  const sol=['The vertex occurs where '+(a===1?'':a)+'x '+sg(b)+' = 0: <b>x = '+n3(vx,4)+'</b>.','Case 1: x = '+n3(x1,4)+'. Case 2: x = '+n3(x2,4)+'. Both satisfy the equation (the right-hand side is non-negative). <b>x = '+nx(lo)+' or '+nx(hi)+'</b>.'];
  if(lvl==='A*'){
    parts.push(P('The graph of <i>y</i> = |'+(a===1?'':a)+'<i>x</i>'+(b?(b<0?' − ':' + ')+Math.abs(b):'')+'| and the line <i>y</i> = '+(c===1?'':c===-1?'−':c)+'<i>x</i> + '+d+' enclose a triangle with the vertex of the V as one corner. Find its area.',num(area),['B1 Corners (vertex), ('+nx(lo)+', '+nx(ylo)+') and ('+nx(hi)+', '+nx(yhi)+')','M1 Uses a correct area method (e.g. ½ |base × height| or the determinant formula)','A1 '+n3(area,4)],{}));
    sol.push('The triangle has corners ('+n3(vx,4)+', 0), ('+nx(lo)+', '+nx(ylo)+'), ('+nx(hi)+', '+nx(yhi)+'). Area = <b>'+n3(area,4)+'</b>.');
  }
  return mk({topic:'func',name:'Modulus equations',lvl:lvl,p:{a:a,b:b,c:c,d:d,lo:lo,hi:hi,vx:vx,area:area}},'<p>Consider the equation '+ex+'.</p>',parts,sol);
}
/* ---- proof ---- */
function genProof(lvl){
  const k=pick([4,5,6,7,8,9,10]),pr=pick([2,3,5,7,11,13]);
  const parts=[
    P('Prove by induction that, for all positive integers <i>n</i>, '+k+'<sup><i>n</i></sup> − 1 is divisible by '+(k-1)+'.',SELF,['B1 Base case: <i>n</i> = 1 gives '+k+' − 1 = '+(k-1)+', divisible by '+(k-1),'M1 Assumes true for <i>n</i> = <i>m</i>: '+k+'<sup><i>m</i></sup> − 1 = '+(k-1)+'<i>N</i>','M1 Considers '+k+'<sup><i>m</i>+1</sup> − 1 = '+k+'('+k+'<sup><i>m</i></sup> − 1) + '+(k-1),'A1 Shows this is divisible by '+(k-1)+' (e.g. '+(k-1)+'('+k+'<i>N</i> + 1))','A1 Conclusion: true for <i>n</i> = 1, and if true for <i>n</i> = <i>m</i> then true for <i>n</i> = <i>m</i> + 1, so true for all positive integers <i>n</i>']),
    P('Prove by contradiction that √'+pr+' is irrational.',SELF,['M1 Assumes √'+pr+' = <i>a</i>/<i>b</i> with <i>a</i>, <i>b</i> integers having no common factor','M1 Squares: <i>a</i>² = '+pr+'<i>b</i>², so '+pr+' divides <i>a</i>² and hence <i>a</i> (since '+pr+' is prime)','A1 Writes <i>a</i> = '+pr+'<i>c</i>, so '+pr+'<i>c</i>² = <i>b</i>² and '+pr+' divides <i>b</i>','A1 Contradiction: <i>a</i> and <i>b</i> share the factor '+pr+', so √'+pr+' is irrational'])];
  const sol=['Base case n = 1: '+k+' − 1 = '+(k-1)+' ✓. Assume '+k+'^m − 1 = '+(k-1)+'N. Then '+k+'^{m+1} − 1 = '+k+'('+k+'^m − 1) + '+k+' − 1 = '+k+'×'+(k-1)+'N + '+(k-1)+' = '+(k-1)+'('+k+'N + 1), divisible by '+(k-1)+'. True for n = 1, and true for n = m ⇒ true for n = m + 1, so true for all n ≥ 1.','Assume √'+pr+' = a/b in lowest terms. Then a² = '+pr+'b², so '+pr+' | a² ⇒ '+pr+' | a. Let a = '+pr+'c: '+pr*pr+'c² = '+pr+'b², so b² = '+pr+'c² and '+pr+' | b. Then a and b share a factor '+pr+', a contradiction. So √'+pr+' is irrational.'];
  if(lvl==='A*'){
    const j=pick([2,3,4,5,6]);
    parts.push(P('Prove by induction that, for all positive integers <i>n</i>, '+j+'<sup>2<i>n</i>+1</sup> + 1 is divisible by '+(j+1)+'.',SELF,['B1 Base case: <i>n</i> = 1 gives '+j+'³ + 1 = '+(j*j*j+1)+' = '+(j+1)+' × '+(j*j*j+1)/(j+1),'M1 Assumes '+j+'<sup>2<i>m</i>+1</sup> + 1 = '+(j+1)+'<i>N</i>','M1 Considers '+j+'<sup>2<i>m</i>+3</sup> + 1 = '+j*j+'('+j+'<sup>2<i>m</i>+1</sup> + 1) − '+(j*j-1),'A1 Shows '+(j*j-1)+' is divisible by '+(j+1)+' (as '+(j*j-1)+' = '+(j-1)+'('+(j+1)+')) so the whole expression is divisible by '+(j+1),'A1 Complete conclusion for all positive integers <i>n</i>']));
    sol.push('Base: '+j+'³ + 1 = '+(j*j*j+1)+' = '+(j+1)+' × '+(j*j*j+1)/(j+1)+'. Assume '+j+'^{2m+1} + 1 = '+(j+1)+'N. Then '+j+'^{2m+3} + 1 = '+j*j+'('+j+'^{2m+1} + 1) − '+j*j+' + 1 = '+j*j+'×'+(j+1)+'N − '+(j*j-1)+' = '+(j+1)+'('+j*j+'N − '+(j-1)+'). Divisible by '+(j+1)+'. Conclusion as in (a).');
  }
  return mk({topic:'proof',name:'Proof by induction and contradiction',lvl:lvl,p:{k:k,pr:pr}},'<p>Write full proofs on paper, then self-mark against the scheme. A complete proof needs the right structure, not only the algebra.</p>',parts,sol);
}

/* ---------- registry ---------- */
const TOPICS=[
  {id:'suvat',name:'Constant acceleration (SUVAT)',grp:'Kinematics'},
  {id:'vt',name:'Velocity–time graphs',grp:'Kinematics'},
  {id:'vert',name:'Vertical motion under gravity',grp:'Kinematics'},
  {id:'chase',name:'Chases and collisions',grp:'Kinematics'},
  {id:'proj',name:'Projectiles',grp:'Kinematics'},
  {id:'calc',name:'Calculus in kinematics',grp:'Kinematics'},
  {id:'veck',name:'Vector kinematics',grp:'Kinematics'},
  {id:'newton',name:'Newton\'s laws and lifts',grp:'Forces'},
  {id:'conn',name:'Connected particles',grp:'Forces'},
  {id:'fric',name:'Friction and inclined planes',grp:'Forces'},
  {id:'forces',name:'Resultant forces and equilibrium',grp:'Forces'},
  {id:'vec',name:'Vectors in 2D and 3D',grp:'Vectors'},
  {id:'vgeo',name:'Vector geometry and proof',grp:'Vectors'},
  {id:'rel',name:'Relative motion',grp:'Vectors'},
  {id:'sdata',name:'Mean, sd, coding and outliers',grp:'Statistics'},
  {id:'regr',name:'Correlation and regression',grp:'Statistics'},
  {id:'prob',name:'Venn diagrams and independence',grp:'Statistics'},
  {id:'tree',name:'Tree diagrams and conditional probability',grp:'Statistics'},
  {id:'binom',name:'Binomial distribution',grp:'Statistics'},
  {id:'normal',name:'Normal distribution',grp:'Statistics'},
  {id:'htbin',name:'Hypothesis test: binomial',grp:'Statistics'},
  {id:'htnorm',name:'Hypothesis test: normal mean',grp:'Statistics'},
  {id:'diff',name:'Differentiation',grp:'Pure'},
  {id:'integ',name:'Integration',grp:'Pure'},
  {id:'seq',name:'Sequences and series',grp:'Pure'},
  {id:'bexp',name:'Binomial expansion',grp:'Pure'},
  {id:'trig',name:'Trigonometry',grp:'Pure'},
  {id:'explog',name:'Exponentials and logarithms',grp:'Pure'},
  {id:'implicit',name:'Implicit differentiation',grp:'Pure'},
  {id:'param',name:'Parametric equations',grp:'Pure'},
  {id:'intTech',name:'Integration techniques',grp:'Pure'},
  {id:'de',name:'Differential equations',grp:'Pure'},
  {id:'numer',name:'Numerical methods',grp:'Pure'},
  {id:'func',name:'Functions and modulus',grp:'Pure'},
  {id:'proof',name:'Proof',grp:'Pure'}];
const GENS=[
  {id:'suvat',topic:'suvat',fn:genSuvat},{id:'vtTrain',topic:'vt',fn:genVtTrain},{id:'vtGraph',topic:'vt',fn:genVtGraph},
  {id:'vert',topic:'vert',fn:genVert},{id:'chase',topic:'chase',fn:genChase},{id:'proj',topic:'proj',fn:genProj},
  {id:'calc1D',topic:'calc',fn:genCalc1D},{id:'calc2D',topic:'calc',fn:genCalc2D},{id:'veck',topic:'veck',fn:genVecKin},
  {id:'lift',topic:'newton',fn:genLift},{id:'connPulley',topic:'conn',fn:genConnPulley},{id:'connTable',topic:'conn',fn:genConnTable},{id:'connPlane',topic:'conn',fn:genConnPlane},
  {id:'fricSlope',topic:'fric',fn:genFricSlope},{id:'fricSledge',topic:'fric',fn:genFricSledge},
  {id:'forcesStrings',topic:'forces',fn:genForcesStrings},{id:'forcesVec',topic:'forces',fn:genForcesVec},
  {id:'vec2D',topic:'vec',fn:genVec2D},{id:'vec3D',topic:'vec',fn:genVec3D},{id:'vgeo',topic:'vgeo',fn:genVecGeo},{id:'rel',topic:'rel',fn:genRel},
  {id:'sdata',topic:'sdata',fn:genSdata},{id:'regr',topic:'regr',fn:genRegr},{id:'venn',topic:'prob',fn:genVenn},{id:'tree',topic:'tree',fn:genTree},{id:'binom',topic:'binom',fn:genBinom},{id:'normal',topic:'normal',fn:genNormal},{id:'htBin',topic:'htbin',fn:genHtBin},{id:'htNorm',topic:'htnorm',fn:genHtNorm},
  {id:'diffTan',topic:'diff',fn:genDiffTan},{id:'diffStat',topic:'diff',fn:genDiffStat},{id:'diffOpt',topic:'diff',fn:genDiffOpt},{id:'integPow',topic:'integ',fn:genIntegPow},{id:'integLine',topic:'integ',fn:genIntegLine},{id:'seqAP',topic:'seq',fn:genSeqAP},{id:'seqGP',topic:'seq',fn:genSeqGP},{id:'seqRec',topic:'seq',fn:genSeqRec},{id:'bexp',topic:'bexp',fn:genBExp},{id:'trigEq',topic:'trig',fn:genTrigEq},{id:'trigR',topic:'trig',fn:genTrigR},
  {id:'expModel',topic:'explog',fn:genExpModel},{id:'logEq',topic:'explog',fn:genLogEq},{id:'implicit',topic:'implicit',fn:genImplicit},{id:'param',topic:'param',fn:genParam},{id:'intSub',topic:'intTech',fn:genIntSub},{id:'intParts',topic:'intTech',fn:genIntParts},{id:'intPF',topic:'intTech',fn:genIntPF},
  {id:'deSep',topic:'de',fn:genDESep},{id:'deCool',topic:'de',fn:genDECool},{id:'newton',topic:'numer',fn:genNewton},{id:'trap',topic:'numer',fn:genTrap},{id:'func',topic:'func',fn:genFunc},{id:'mod',topic:'func',fn:genMod},{id:'proof',topic:'proof',fn:genProof}];
function generate(gid,lvl,sd){const g=GENS.filter(x=>x.id===gid)[0];seed(sd);const q=g.fn(lvl);q.gid=gid;q.seed=sd;return q}

/* ---------- answer parsing and marking ---------- */
function stripUnits(s){return s.replace(/\s*(?:m\s*s\s*\^?\s*(?:-|−|⁻)\s*(?:1|2|¹|²)|m\s*\/\s*s(?:\^?2|²)?|[ckm]m(?:\^?[23])?|kg|newtons?|n|m|s|j|h|hours?|mins?|minutes?|%|°\s*c|°|degrees?|(?:time\s*)?units?)\s*$/,'')}
function dropUnit(input,u){const t=norm(String(u||'').replace(/<[^>]+>/g,'')).replace(/\s+/g,'');if(!t)return input;const re=new RegExp('\\s*'+t.split('').map(c=>c.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('\\s*')+'\\s*$');const s=norm(input);return re.test(s)&&s.replace(re,'')?s.replace(re,''):input}
function evalExpr(s){
  let i=0;
  function num(){const m=/^(\d+\.?\d*|\.\d+)/.exec(s.slice(i));if(!m)throw 0;i+=m[0].length;return parseFloat(m[0])}
  function atom(){
    if(s[i]==='('){i++;const v=expr();if(s[i]!==')')throw 0;i++;return v}
    if(s.startsWith('sqrt',i)){i+=4;return Math.sqrt(s[i]==='('?atom():num())}
    if(s.startsWith('pi',i)){i+=2;return Math.PI}
    return num();
  }
  function pow(){const b=atom();if(s[i]==='^'){i++;return Math.pow(b,unary())}return b}
  function unary(){if(s[i]==='-'){i++;return -unary()}if(s[i]==='+'){i++;return unary()}return pow()}
  function term(){let v=unary();for(;;){if(s[i]==='*'){i++;v*=unary()}else if(s[i]==='/'){i++;v/=unary()}else if(i<s.length&&(s[i]==='('||/[\d.]/.test(s[i])||s.startsWith('sqrt',i)||s.startsWith('pi',i))){v*=pow()}else break}return v}
  function expr(){let v=term();while(s[i]==='+'||s[i]==='-'){if(s[i]==='+'){i++;v+=term()}else{i++;v-=term()}}return v}
  const v=expr();if(i!==s.length)throw 0;if(!isFinite(v))throw 0;return v;
}
function norm(str){return String(str).toLowerCase().trim().replace(/[−–—]/g,'-').replace(/[×·]/g,'*').replace(/÷/g,'/').replace(/²/g,'^2').replace(/³/g,'^3').replace(/π/g,'pi').replace(/√/g,'sqrt').replace(/[≈=]/g,'')}
function parseNum(str){let s=norm(String(str).toLowerCase().trim().replace(/[−–—]/g,'-'));s=stripUnits(s).replace(/\s+/g,'');if(!s)throw 0;return evalExpr(s)}
function parseVec(str,n){
  let s=norm(str).replace(/\s+/g,'');
  if(s==='0'||s==='(0)'||s==='0i'||s==='0i+0j')return new Array(n).fill(0);
  if(/[ijk]/.test(s)&&s.indexOf(',')<0){
    const terms=[];let depth=0,cur='';
    for(let c=0;c<s.length;c++){const ch=s[c];if(ch==='(')depth++;if(ch===')')depth--;if((ch==='+'||ch==='-')&&depth===0&&cur!==''&&!/[*^(]$/.test(cur)){terms.push(cur);cur=''}cur+=ch}
    if(cur)terms.push(cur);
    const out=[0,0,0];
    terms.forEach(function(t){const last=t[t.length-1],idx='ijk'.indexOf(last);if(idx<0)throw 0;let co=t.slice(0,-1).replace(/\*$/,'');let v;if(co===''||co==='+')v=1;else if(co==='-')v=-1;else v=evalExpr(co);out[idx]+=v});
    return out.slice(0,n);
  }
  s=s.replace(/^[\(\[]|[\)\]]$/g,'');const parts=s.split(',');if(parts.length!==n)throw 0;return parts.map(evalExpr);
}
function close(x,v,o){
  o=o||{};
  if(o.mod){const d=(((x-v)%o.mod)+o.mod*1.5)%o.mod-o.mod/2;return Math.abs(d)<=(o.tol||0.2)}
  return Math.abs(x-v)<=Math.max(Math.abs(v)*0.006,o.abs||0.0006);
}
function grade(part,input){
  const a=part.ans;input=dropUnit((input||'').trim(),part.u);
  if(a.k==='self')return{ok:null,self:true};
  if(!input)return{ok:null};
  try{
    if(a.k==='num')return{ok:close(parseNum(input),a.v,a)};
    if(a.k==='list'){const xs=input.split(/\s*(?:,|;|\band\b)\s*/i).filter(Boolean).map(parseNum);if(xs.length!==a.v.length)return{ok:false,msg:'Enter '+a.v.length+' value'+(a.v.length>1?'s, separated by commas':'')};return{ok:xs.every(function(x,i){return close(x,a.v[i],{mod:a.mods?a.mods[i]:0})})}}
    if(a.k==='vec'){const v=parseVec(input,a.v.length);return{ok:v.every(function(x,i){return close(x,a.v[i],{})})}}
  }catch(e){return{ok:false,msg:'Could not read that: try 21.6, 5+4√5, 3i − 4j or 4, 10'}}
  return{ok:null};
}
function fmt(p){const a=p.ans;if(a.k==='self')return '';const f=x=>n3(x,4);let t;if(a.k==='num')t=f(a.v);else if(a.k==='list')t=a.v.map(f).join(', ');else t=vH.apply(null,a.v.map(x=>+x.toPrecision(6)));return t+(p.u&&a.k!=='vec'?' '+p.u:p.u?' '+p.u:'')}
const MV={fmt:fmt,TOPICS:TOPICS,GENS:GENS,generate:generate,grade:grade,parseNum:parseNum,parseVec:parseVec,n3:n3,seed:seed,rand:rand};
if(typeof module!=='undefined'&&module.exports)module.exports=MV;else window.MV=MV;
})();
