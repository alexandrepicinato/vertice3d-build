function shade(hex,ratio){const n=parseInt(hex.slice(1),16);return '#'+[n>>16,(n>>8)&255,n&255].map(v=>Math.max(0,Math.min(255,Math.round(v*ratio))).toString(16).padStart(2,'0')).join('');}
function fitArchitecture(scene,w,h){
 const t=scene.o.tower;
 if(t&&!t.legacy&&!scene.plan){const base=Math.hypot(t.width+3,t.depth+3),height=t.levels.length*t.pitch+4.2;
  scene.k=scene.zoom*Math.min(w*.86/base,Math.max(70,h-78)/(height*scene.cp+base*scene.sp));scene.oy=h*.53+(height*.5-1)*scene.cp*scene.k;}
 if(scene.plan&&scene.o.rooms[0]?.door){const b=scene.o.rooms.map(r=>r.geom),width=Math.max(...b.map(([x,z,w])=>x+w))*2,depth=Math.max(...b.map(([x,z,w,d])=>z+d))*2;
  scene.k=scene.zoom*Math.min((w-24)/(Math.abs(scene.c)*width+Math.abs(scene.s)*depth+1),(h-40)/((Math.abs(scene.s)*width+Math.abs(scene.c)*depth)*scene.sp+2));scene.oy=h*.54;}
}
function drawParametricTower(s,t){
 if(t.outline&&t.shape!=='retangular')return drawOutlineTower(s,t);
 const W=t.width,D=t.depth,H=t.pitch,L=t.levels.length,stone=[shade(t.facade,1.13),t.facade,shade(t.facade,.7)],edge=[shade(t.trim,1.15),t.trim,shade(t.trim,.72)];
 s.box(0,-.3,0,W+2.8,.45,D+2.8,['#70747a','#414b57','#303944']);s.box(0,.15,0,W,.95,D,['#676d70','#3c444d','#303842']);
 for(let level=0;level<L;level++){const n=t.levels[level],frontN=Math.ceil(n/2),backN=n-frontN,y=1.1+level*H;
 s.box(0,y,0,W+.55,.14,D+.55,stone);s.box(0,y+.14,0,W,H-.14,D,stone);
 for(const side of [false,true]){const sign=Math.sign(side?s.s:s.c)||1;
 const count=side?(backN?2:1):(sign>0?frontN:Math.max(1,backN));
 const extent=side?D:W;
 const project=(u,v,offset=0)=>side?[sign*(W/2+offset),y+v,u]:[u,y+v,sign*(D/2+offset)];
 const rect=(l,b,r,t,color,offset=0)=>s.poly([project(l,b,offset),project(r,b,offset),project(r,t,offset),project(l,t,offset)],color);
 for(let j=0;j<count;j++){let stack;
 if(side){const front=j===count-1;stack=front?(sign>0?frontN:1):(sign>0?frontN+1:n);}
 else stack=sign>0?j+1:backN?n-j:1;
 let id=unitKey(t.key,level+1,stack),u=s.o.unit(id),tint=u?s.o.tint(u):'#7ba9ac';const muted=tint==='off',l=-extent/2+j*extent/count,r=l+extent/count,bay=r-l;
 const poly=rect(l,.14,r,H,side?shade(t.facade,.74):t.facade);s.hit.push([poly,id]);
 rect(l+bay*.08,.14,l+bay*.15,H,side?shade(t.trim,.77):t.trim);
 const x1=l+bay*.22,x2=r-bay*.13;
 rect(x1-.035,H*.22,x2+.035,H*.86,'#343e49');rect(x1,H*.25,x2,H*.82,muted?'#4e555d':tint);
 rect(x1,H*.25,x2,H*.44,'rgba(20,32,41,.27)');for(let f of [.34,.68])rect(x1+(x2-x1)*f,H*.23,x1+(x2-x1)*f+.045,H*.85,'#48525a');
 if(t.balconies&&!side){rect(l+bay*.17,.12,r-bay*.09,.24,shade(t.facade,1.16),.4);rect(l+bay*.18,.25,r-bay*.1,H*.4,'rgba(107,145,150,.75)',.37);rect(l+bay*.16,H*.4,r-bay*.08,H*.4+.065,'#d6cbbb',.38);}
 rect(l,H*.9,r,H,'rgba(43,38,44,.13)');if(muted)rect(l,.14,r,H,'rgba(20,24,37,.50)',.41);
 if(s.o.selected===id){s.path(poly);s.ctx.strokeStyle='#f8efff';s.ctx.lineWidth=2;s.ctx.stroke();}
 }}}
 const roof=1.1+L*H;s.box(0,roof,0,W+.8,.25,D+.8,stone);
 if(t.roof==='técnica')s.box(0,roof+.25,0,W*.40,1.5,D*.36,edge);
 if(t.roof==='pergolado'){s.box(-W*.16,roof+.25,0,W*.30,1.45,D*.39,stone);for(let j=0;j<8;j++)s.box(W*(.05+j*.04),roof+1.5,0,W*.015,.18,D*.44,edge);for(let x of [.05,.33])for(let z of [-.2,.2])s.box(W*x,roof+.25,D*z,.15,1.25,.15,edge);}
}
function drawRoomWalls(rooms,add,wall){
 const lines=new Map();
 for(const r of rooms){let [x,z,w,d]=r.geom;
 for(const [face,horizontal,at,start,end] of [['norte',true,z,x,x+w],['sul',true,z+d,x,x+w],['oeste',false,x,z,z+d],['leste',false,x+w,z,z+d]]){
 let key=(horizontal?'x':'z')+at.toFixed(3);if(!lines.has(key))lines.set(key,{horizontal,at,edges:[],doors:[]});
 let l=lines.get(key);l.edges.push([start,end]);if(r.door===face){const width=Math.min(.9,(end-start)*.62),mid=(start+end)/2;l.doors.push([mid-width/2,mid+width/2]);}
 }}
 for(const line of lines.values()){let cuts=[...new Set([...line.edges,...line.doors].flat())].sort((a,b)=>a-b);
 for(let i=1;i<cuts.length;i++){let a=cuts[i-1],b=cuts[i],m=(a+b)/2;if(!line.edges.some(([s,e])=>m>=s&&m<=e)||line.doors.some(([s,e])=>m>s&&m<e))continue;
 if(line.horizontal)add(m,0,line.at,b-a,.80,.085,wall);else add(line.at,0,m,.085,.80,b-a,wall);}
 }}
function drawOutlineTower(s,t){
 let points=t.outline.map(([x,z])=>[(x/100-.5)*t.width,(z/100-.5)*t.depth]);
 let twiceArea=points.reduce((sum,a,i)=>{let b=points[(i+1)%points.length];return sum+a[0]*b[1]-b[0]*a[1];},0);if(twiceArea<0)points.reverse();
 let walk=0;const edges=points.map((a,i)=>{let b=points[(i+1)%points.length],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz),start=walk;walk+=len;return {a,b,dx,dz,len,start,light:(dz*s.s-dx*s.c)/len,depth:((a[0]+b[0])*s.s+(a[1]+b[1])*s.c)/2};});
 const visible=edges.filter(e=>e.light>1e-7).sort((a,b)=>a.depth-b.depth);
 function cap(y,color){s.poly(points.map(([x,z])=>[x,y,z]),color);}
 function face(e,l,r,y,h,col,off=0){let p=(k,v)=>[e.a[0]+e.dx*k+e.dz/e.len*off,v,e.a[1]+e.dz*k-e.dx/e.len*off];return s.poly([p(l,y),p(r,y),p(r,h),p(l,h)],col);}
 cap(0,'#757982');for(let e of visible)face(e,0,1,0,1,'#454a52');
 for(let f=0;f<t.levels.length;f++){let n=t.levels[f],H=t.pitch,y=1+f*H;
 for(let e of visible){let col=shade(t.facade,.64+e.light*.4);face(e,0,1,y,y+H,col);
 for(let j=0;j<n;j++){const l=Math.max(0,(j*walk/n-e.start)/e.len),r=Math.min(1,((j+1)*walk/n-e.start)/e.len);if(l>=r)continue;
 let id=unitKey(t.key,f+1,j+1),u=s.o.unit(id),tint=u?s.o.tint(u):'#a6c7c5',off=tint==='off',poly=face(e,l,r,y+.06,y+H,col),bay=r-l; s.hit.push([poly,id]);
 if(bay*e.len>.52){face(e,l+.08*bay,l+.14*bay,y+.1,y+H,t.trim);face(e,l+.22*bay,r-.12*bay,y+.23*H,y+.83*H,'#414953');face(e,l+.24*bay,r-.14*bay,y+.26*H,y+.8*H,off?'#555862':tint);
 face(e,l+.54*bay,l+.56*bay,y+.25*H,y+.82*H,'#53575a');if(t.balconies){face(e,l+.16*bay,r-.09*bay,y+.13,y+.36*H,'rgba(96,127,134,.80)',.16);face(e,l+.16*bay,r-.09*bay,y+.36*H,y+.36*H+.07,'#ddd4c7',.17);}}
 if(off)face(e,l,r,y,y+H,'rgba(28,27,39,.4)');if(s.o.selected===id){s.path(poly);s.ctx.strokeStyle='#fff';s.ctx.lineWidth=2;s.ctx.stroke();}}
 face(e,0,1,y,y+.12,shade(t.facade,1.12));face(e,0,1,y+H-.13,y+H,'rgba(35,32,43,.27)');}cap(y+H,shade(t.facade,1.12));}
 // Find an interior roof patch that fits even when the footprint is concave.
 function inside(x,z){let yes=false;for(let e of edges){if((e.a[1]>z)!==(e.b[1]>z)&&x<e.a[0]+e.dx*(z-e.a[1])/e.dz)yes=!yes;}return yes;}
 if(t.roof==='laje')return;let best={r:0};for(let i=1;i<12;i++)for(let j=1;j<12;j++){let x=(i/12-.5)*t.width,z=(j/12-.5)*t.depth;if(!inside(x,z))continue;let r=Math.min(...edges.map(e=>{let v=Math.max(0,Math.min(1,((x-e.a[0])*e.dx+(z-e.a[1])*e.dz)/(e.len*e.len)));return Math.hypot(x-e.a[0]-v*e.dx,z-e.a[1]-v*e.dz);}));if(r>best.r)best={r,x,z};}
 const {r,x,z}=best;if(r<.15)return;const y=1+t.levels.length*t.pitch,cl=[shade(t.trim,1.1),t.trim,shade(t.trim,.8)];
 if(t.roof==='técnica')s.box(x,y,z,r,1.2,r,cl);else{for(let i=0;i<7;i++)s.box(x+(i/6-.5)*r,y+1.1,z,r*.065,.12,r,cl);for(let k of [-.46,.46])for(let l of [-.46,.46])s.box(x+k*r,y,z+l*r,.10,1.1,.10,cl);}
}
