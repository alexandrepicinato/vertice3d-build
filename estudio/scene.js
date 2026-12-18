// Orthographic architectural viewer. Geometry is expressed in metres.
class ArchitecturalScene {
  constructor(canvas, options) {
    this.canvas=canvas; this.ctx=canvas.getContext('2d'); this.o=options;
    this.plan=!!options.plan; this.yaw=this.plan?-.48:.59; this.pitch=this.plan?.67:.22;
    this.zoom=1; this.light=false; this.hit=[]; this.labels=true; this.rotating=false;
    this.observer=new ResizeObserver(()=>this.draw()); this.observer.observe(canvas);
    this.pointers=new Map();
    canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);this.pointers.set(e.pointerId,[e.clientX,e.clientY]);this.start=[e.clientX,e.clientY];this.dragged=this.pointers.size>1;this.stop();};
    canvas.onpointermove=e=>{
      const last=this.pointers.get(e.pointerId);
      if(last){const dx=e.clientX-last[0],dy=e.clientY-last[1];
        if(this.pointers.size===2){const other=[...this.pointers].find(([id])=>id!==e.pointerId)[1];let old=Math.hypot(last[0]-other[0],last[1]-other[1]);if(old>2)this.setZoom(this.zoom*Math.hypot(e.clientX-other[0],e.clientY-other[1])/old);this.dragged=true;}
        else if(this.dragged||Math.hypot(e.clientX-this.start[0],e.clientY-this.start[1])>4){this.dragged=true;this.yaw+=dx*.008;this.pitch=Math.max(.05,Math.min(1.24,this.pitch+dy*.004));}
        this.pointers.set(e.pointerId,[e.clientX,e.clientY]);this.draw();
      }else this.o.hover?.(this.pick(e),e);
    };
    canvas.onpointerup=e=>{if(this.pointers.has(e.pointerId)&&!this.dragged)this.o.select?.(this.pick(e));this.pointers.delete(e.pointerId);};
    canvas.onpointercancel=e=>{this.dragged=true;this.pointers.delete(e.pointerId);};
    canvas.onpointerleave=()=>this.o.hover?.(null);
    canvas.onwheel=e=>{e.preventDefault();this.setZoom(this.zoom*Math.exp(-e.deltaY*.0015));};
    canvas.onkeydown=e=>{if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','-'].includes(e.key)){e.preventDefault();if(e.key==='ArrowLeft')this.yaw-=.15;if(e.key==='ArrowRight')this.yaw+=.15;if(e.key==='ArrowUp'||e.key==='+')this.setZoom(this.zoom*1.1);if(e.key==='ArrowDown'||e.key==='-')this.setZoom(this.zoom/1.1);this.draw();}};
    this.draw();
  }
  setZoom(z){this.zoom=Math.max(.6,Math.min(2.3,z));this.draw();}
  reset(){this.stop();this.yaw=this.plan?-.48:.59;this.pitch=this.plan?.67:.22;this.zoom=1;this.draw();}
  spin(){if(this.rotating){this.stop();return;}this.rotating=true;let prev=0;const step=t=>{if(!this.rotating)return;this.yaw+=prev?Math.min(t-prev,80)*.00022:0;prev=t;this.draw();this.raf=requestAnimationFrame(step);};this.raf=requestAnimationFrame(step);}
  stop(){this.rotating=false;cancelAnimationFrame(this.raf);this.o.spinState?.(false);}
  dispose(){this.stop();this.observer.disconnect();}
  point(x,y,z){return [this.ox+(x*this.c-z*this.s)*this.k,this.oy-(y*this.cp-(x*this.s+z*this.c)*this.sp)*this.k];}
  path(ps){let c=this.ctx;c.beginPath();ps.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();}
  poly(v,color,stroke){const p=v.map(a=>this.point(...a));this.path(p);this.ctx.fillStyle=color;this.ctx.fill();if(stroke){this.ctx.strokeStyle=stroke;this.ctx.lineWidth=.65;this.ctx.stroke();}return p;}
  line(a,b,color,width=1){let c=this.ctx;const p=this.point(...a),q=this.point(...b);c.beginPath();c.moveTo(...p);c.lineTo(...q);c.strokeStyle=color;c.lineWidth=width;c.stroke();}
  box(x,y,z,w,h,d,colors){const [top,front,side]=colors;const a=x-w/2,b=x+w/2,f=z-d/2,g=z+d/2,t=y+h;let xx=this.s>0?b:a,zz=this.c>0?g:f;
    this.poly([[xx,y,f],[xx,y,g],[xx,t,g],[xx,t,f]],side);
    this.poly([[a,y,zz],[b,y,zz],[b,t,zz],[a,t,zz]],front);
    this.poly([[a,t,f],[b,t,f],[b,t,g],[a,t,g]],top);
  }
  pick(e){const r=this.canvas.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
    for(let i=this.hit.length-1;i>=0;i--){this.path(this.hit[i][0]);if(this.ctx.isPointInPath(x*this.dpr,y*this.dpr))return this.hit[i][1];}return null;}
  draw(){let c=this.ctx,r=this.canvas.getBoundingClientRect();if(!r.width||!r.height)return;let w=r.width,h=r.height;this.dpr=Math.min(window.devicePixelRatio||1,2);
    if(this.canvas.width!==Math.round(w*this.dpr)||this.canvas.height!==Math.round(h*this.dpr)){this.canvas.width=Math.round(w*this.dpr);this.canvas.height=Math.round(h*this.dpr);}
    c.setTransform(this.dpr,0,0,this.dpr,0,0);this.hit=[];this.c=Math.cos(this.yaw);this.s=Math.sin(this.yaw);this.cp=Math.cos(this.pitch);this.sp=Math.sin(this.pitch);
    this.ox=w*.5;this.k=this.zoom*(this.plan?Math.min(w/16,h/12):Math.min(w/26,(h-68)/33));
    this.oy=this.plan?h*.54:h*.53+12*this.k*this.cp;
    fitArchitecture(this,w,h);const bg=c.createLinearGradient(0,0,0,h);bg.addColorStop(0,this.light?'#71869b':this.plan?'#1a2037':'#161b32');bg.addColorStop(.54,this.light?'#b8b6b2':this.plan?'#222944':'#343547');bg.addColorStop(1,this.light?'#687478':'#131925');c.fillStyle=bg;c.fillRect(0,0,w,h);
    if(this.plan){this.interior();return;}
    this.city(w,h);if(this.o.tower && !this.o.tower.legacy)drawParametricTower(this,this.o.tower);else this.tower();
  }
  city(w,h){const c=this.ctx;const horizon=h*.58;
    for(let layer=0;layer<2;layer++){let x=-8,j=0;while(x<w){const seed=(j++*79+layer*41)%103;let width=13+seed%34,height=10+(seed*11%77)*h/530;let y=horizon-height+layer*8;
      c.fillStyle=this.light?(layer?'#87939c':'#99a0a5'):(layer?'#252a3b':'#303347');c.fillRect(x,y,width,height+2);if(seed%3===0)c.fillRect(x+3,y-4,width*.65,5);
      for(let a=4;a<width-3;a+=6)for(let b=5;b<height-1;b+=8){let lit=(a*b+seed)%9;c.fillStyle=lit<2?'rgba(213,177,127,.34)':'rgba(14,21,39,.30)';c.fillRect(x+a,y+b,2.5,3.4);}
      x+=width+2;}}
    const g=c.createLinearGradient(0,horizon,0,h);g.addColorStop(0,this.light?'#7f898b':'#252b3a');g.addColorStop(1,this.light?'#586772':'#141b28');c.fillStyle=g;c.fillRect(0,horizon+8,w,h-horizon);
    c.save();c.beginPath();c.rect(0,horizon+8,w,h);c.clip();for(let i=-60;i<=60;i+=3){this.line([i,-.4,-70],[i,-.4,70],'rgba(148,162,189,.07)');this.line([-70,-.4,i],[70,-.4,i],'rgba(148,162,189,.07)');}c.restore();
  }
  tower(){const box=(...a)=>this.box(...a);const concrete=['#d6c9ba','#b6a18d','#827b7a'],stone=['#c9c4bf','#aa998c','#817d7c'],dark=['#4e5159','#323844','#272e38'],wood=['#c48f62','#a56846','#77513e'];
    box(0,-.25,0,20,.35,14.8,['#55585b','#373b44','#333842']);box(0,.10,0,18.5,.40,13.8,stone);
    box(0,.50,0,15,1.7,9.6,dark);
    const streetFace=Math.sign(this.c)||1;for(let x=-6.4;x<7;x+=1.5){const z=streetFace*4.84;this.poly([[x,.55,z],[x+1.24,.55,z],[x+1.24,2.16,z],[x,2.16,z]],x<0?'#81735f':'#96795b');this.line([x,.6,z],[x,2.1,z],'#c8bfa8',1.4);this.line([x,.86,z],[x+1.23,.86,z],'#484947',1.5);}
    box(0,1.93,streetFace*5.12,4.9,.24,1.73,stone);box(-2.13,.50,streetFace*5.71,.22,1.43,.22,wood);box(2.13,.50,streetFace*5.71,.22,1.43,.22,wood);
    for(let floor=1;floor<=8;floor++){
      const y=2.2+(floor-1)*2.73;box(0,y-.18,0,15.6,.28,10.2,stone);
      box(0,y,0,15,2.52,9.6,concrete);
      const faces=[{x:false,sign:Math.sign(this.c)||1},{x:true,sign:Math.sign(this.s)||1}];
      for(const face of faces){const side=face.x,sign=face.sign,edge=side?7.5:4.8,extent=side?4.8:7.5;
        const p=(u,v,t=.01)=>side?[sign*(edge+t),y+v,u]:[u,y+v,sign*(edge+t)];
        const rect=(l,b,r,t,col,off=.01)=>this.poly([p(l,b,off),p(r,b,off),p(r,t,off),p(l,t,off)],col);
        for(let half=0;half<2;half++){const l=half?0:-extent,r=half?extent:0,mid=(l+r)/2;
          const px=side?sign:(half?1:-1),pz=side?(half?1:-1):sign, end=pz>0?(px>0?2:1):(px>0?3:4);const id=floor*100+end,unit=this.o.unit(id);
          const tint=this.o.tint(unit),sel=this.o.selected===id;const isFiltered=tint==='off';const glass=this.ctx.createLinearGradient(...this.point(...p(mid,2.1)),...this.point(...p(mid,.4)));glass.addColorStop(0,isFiltered?'#444957':(tint||'#ab9e8a'));glass.addColorStop(.58,isFiltered?'#40434b':(tint||'#a69481'));glass.addColorStop(1,'#56616c');
          const start=this.point(...p(l,2.52)),endPoint=this.point(...p(r,0)),shade=this.ctx.createLinearGradient(...start,...endPoint);shade.addColorStop(0,side?'#777078':'#c2a793');shade.addColorStop(.55,side?'#9c8980':'#ddc3a3');shade.addColorStop(1,side?'#83756e':'#ad9582');const poly=rect(l,0,r,2.52,shade);this.hit.push([poly,id]);
          if(!side){rect(mid-2.4,0,mid+2.4,2.38,'#534f4d');rect(mid-2.12,.28,mid+2.12,2.16,'#292f37');
            for(let i=0;i<3;i++){let a=mid-2.01+i*1.37;rect(a,.38,a+1.26,2.07,glass);rect(a,.38,a+.16,2.07,'rgba(227,219,191,.35)');rect(a+.95,.38,a+1.14,2.07,'rgba(20,29,39,.36)');}
            rect(mid-2.54,-.02,mid+2.54,.16,'#e0d0bc',.42);rect(mid-2.49,.18,mid+2.49,.86,'rgba(103,132,137,.78)',.37);
            rect(mid-2.51,.84,mid+2.51,.91,'#ead5ba',.38);for(let a=-2.44;a<=2.5;a+=1.24)rect(mid+a,.16,mid+a+.055,.87,'#464b50',.40);
            let trim=half?l+.13:r-.70;rect(trim,0,trim+.55,2.52,'#9c6145');for(let s=0;s<4;s++)rect(trim+.04+s*.14,0,trim+.08+s*.14,2.52,'#c18a62');
          }else{rect(mid-1.37,.5,mid+1.37,2.14,'#5c5856');rect(mid-1.22,.64,mid+1.22,2,glass);rect(mid-.04,.64,mid+.05,2,'#454c50');rect(mid-1.34,.46,mid+1.34,.57,'#cdb9a0');}
          for(let n=0;n<3;n++)rect(l,2.21+n*.1,r,2.31+n*.1,'rgba(54,40,43,'+(.05+n*.055)+')');if(isFiltered)rect(l,0,r,2.5,'rgba(24,28,43,.48)',.42);
          if(sel){this.path(poly);this.ctx.strokeStyle='#f3ecff';this.ctx.lineWidth=2;this.ctx.stroke();}
        }
      }
    }
    let roof=2.2+8*2.73-.12;box(0,roof,0,15.8,.36,10.5,stone);box(0,roof+.36,0,14.9,.24,9.55,['#929698','#d2c6b7','#a99f94']);
    box(-2,roof+.60,-.9,5,1.65,4.5,concrete);box(-2,roof+2.25,-.9,5.3,.18,4.8,stone);
    for(let x=1.3;x<6;x+=.55)box(x,roof+1.86,.35,.20,.23,4.1,wood);
    for(let x of [1.3,5.7])for(let z of [-1.5,2.2])box(x,roof+.6,z,.18,1.26,.18,wood);
    // Foreground landscaping is drawn only on the camera-facing edge of the plinth.
    const sign=Math.sign(this.c)||1;for(let x of [-7.6,-6.65,5.8,6.8,7.65]){const z=sign*6.0;box(x,.48,z,.95,.40,.90,dark);box(x,.88,z,.13,.45,.13,wood);let [a,b]=this.point(x,1.58,z),c=this.ctx;let gr=c.createRadialGradient(a-.2*this.k,b-.3*this.k,0,a,b,.83*this.k);gr.addColorStop(0,'#859d75');gr.addColorStop(.55,'#526d56');gr.addColorStop(1,'#364d47');c.fillStyle=gr;c.beginPath();c.ellipse(a,b,.63*this.k,.83*this.k,0,0,7);c.fill();}
  }
  interior(){const rooms=this.o.rooms,items=[];
    const add=(x,y,z,w,h,d,colors)=>items.push({x,y,z,w,h,d,colors});
    let cream=['#f4ebd9','#ddd5c7','#beb6af'],wood=['#c5976d','#a57550','#895d43'],fabric=['#9bb6ae','#698c85','#57756d'],linen=['#e4e2df','#bbbfc3','#a1a6aa'],wall=['#f5f0e7','#d3cdc5','#afaab0'];
    const custom=!!rooms[0]?.door;if(custom)drawRoomWalls(rooms,add,wall);else this.box(0,-.28,0,11.2,.3,8.5,['#807872','#5c5960','#4b4a53']);
    for(const r of rooms){let [x,z,w,d]=r.geom;if(custom)this.box(x+w/2,-.16,z+d/2,w,.16,d,[r.floor,'#776e67','#5d5959']);const p=this.poly([[x,0,z],[x+w,0,z],[x+w,0,z+d],[x,0,z+d]],this.o.room===r.name?'#d3c49e':r.floor);this.hit.push([p,r.name]);
      for(let i=.44;i<d;i+=.44)this.line([x,.005,z+i],[x+w,.005,z+i],'rgba(80,66,54,.18)',.6);
      if(!custom){if(z<-4){add(x+w/2,0,z,w,.97,.12,wall);add(x+w/2,.38,z+.08,w*.55,.45,.06,['#a2b5bf','#9baeb6','#83979e']);}
      else {const gap=Math.min(.85,w*.35);add(x+(w-gap)/2,0,z,w-gap,.88,.10,wall);}
      if(x<=-5.5||r.kind==='bed'||r.kind==='office')add(x,0,z+d/2,.10,.88,d,wall);
      else add(x,0,z+(d-.85)/2,.10,.88,d-.85,wall);
      }
      const firstFurniture=items.length;
      if(r.kind==='bed'){add(x+w*.51,0,z+d*.47,w*.56,.32,d*.61,wood);add(x+w*.51,.32,z+d*.47,w*.55,.18,d*.59,linen);add(x+w*.51,.5,z+d*.28,w*.43,.11,d*.14,cream);add(x+w*.51,.5,z+d*.59,w*.55,.055,d*.22,fabric);add(x+w*.15,0,z+d*.25,.47,.48,.48,wood);}
      if(r.kind==='office'){add(x+w/2,0,z+.64,1.65,.65,.70,wood);add(x+w/2,.65,z+.63,.8,.35,.12,fabric);add(x+w/2,0,z+1.45,.57,.39,.54,linen);}
      if(r.kind==='living'){add(x+w*.5,.008,z+d*.56,2.6,.025,2.75,['#c2ada0','#b09b91','#aa978b']);add(x+.7,0,z+d*.53,.9,.4,d*.57,fabric);add(x+.36,.38,z+d*.53,.2,.42,d*.57,fabric);add(x+1.8,0,z+d*.55,.8,.32,1.1,wood);add(x+w-.76,0,z+d*.55,.45,.45,1.4,wood);add(x+w-.72,.45,z+d*.55,.12,.64,1.15,['#353d43','#2b3039','#20232a']);}
      if(r.kind==='kitchen'){for(let sign of [-1,1]){add(x+.8,0,z+d*.65+sign*.60,.46,.36,.4,fabric);add(x+.8,.35,z+d*.65+sign*.76,.47,.3,.09,wood);}add(x+w/2,0,z+.36,w-.22,.73,.59,cream);add(x+w*.6,.73,z+.36,.56,.035,.39,['#596265','#929495','#596265']);add(x+.76,0,z+d*.65,1.08,.65,.69,wood);}
      if(r.kind==='bath'){add(x+.42,0,z+.48,.52,.46,.56,cream);add(x+w-.49,0,z+d-.5,.75,.12,.75,linen);}
      if(r.kind==='balcony'){for(let i=0;i<3;i++)add(x+.4+i*.53,0,z+.45,.35,.44,.35,fabric);}
      for(const o of r.objects||[])add(x+o.x+o.w/2,0,z+o.z+o.d/2,o.w,o.h,o.d,[shade(o.color,1.12),o.color,shade(o.color,.78)]);
      if(custom){for(const e of items.slice(firstFurniture)){e.w=Math.min(e.w,w*.92);e.d=Math.min(e.d,d*.92);e.x=Math.min(x+w-e.w/2,Math.max(x+e.w/2,e.x));e.z=Math.min(z+d-e.d/2,Math.max(z+e.d/2,e.z));}}
    }
    if(!custom){add(0,0,4.17,11,.24,.10,wall);add(5.46,0,0,.10,.46,8.3,wall);}
    items.sort((a,b)=>(a.x-b.x)*this.s+(a.z-b.z)*this.c+(a.y-b.y)*1.3);for(let e of items)this.box(e.x,e.y,e.z,e.w,e.h,e.d,e.colors);
    if(this.labels)for(let r of rooms){let [x,z,w,d]=r.geom;let [a,b]=this.point(x+w/2,.92,z+d/2);let c=this.ctx;c.font='600 10px system-ui';let size=c.measureText(r.name).width+12;c.fillStyle=r.name===this.o.room?'#7758d7':'rgba(24,26,39,.85)';c.fillRect(a-size/2,b-9,size,17);c.fillStyle='#fff';c.textAlign='center';c.fillText(r.name,a,b+3);c.textAlign='left';}
  }
}
