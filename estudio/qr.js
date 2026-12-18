// Version 1-L QR, numeric mode, fixed mask 0. The payload is a four-digit pickup code.
function pickupQR(code){
  if(!/^\d{4}$/.test(code))return '';
  const bits=[];function put(v,n){for(let i=n-1;i>=0;i--)bits.push(v>>i&1);}
  put(1,4);put(4,10);put(Number(code.slice(0,3)),10);put(Number(code[3]),4);put(0,4);
  while(bits.length%8)bits.push(0);
  const data=[];for(let i=0;i<bits.length;i+=8)data.push(bits.slice(i,i+8).reduce((a,b)=>a*2+b,0));
  for(let i=0;data.length<19;i++)data.push(i%2?17:236);
  function mul(a,b){let out=0;while(b){if(b&1)out^=a;b>>=1;a=(a<<1)^((a&128)?285:0);}return out;}
  let gen=[1],root=1;for(let i=0;i<7;i++){let next=Array(gen.length+1).fill(0);gen.forEach((n,j)=>{next[j]^=n;next[j+1]^=mul(n,root);});gen=next;root=mul(root,2);}
  let ecc=Array(7).fill(0);for(let v of data){let lead=v^ecc.shift();ecc.push(0);for(let i=0;i<7;i++)ecc[i]^=mul(gen[i+1],lead);}
  const m=Array.from({length:21},()=>Array(21).fill(null));
  function finder(x,y){for(let dy=-1;dy<8;dy++)for(let dx=-1;dx<8;dx++){let d=Math.max(Math.abs(dx-3),Math.abs(dy-3));if(m[y+dy]&&x+dx>=0&&x+dx<21)m[y+dy][x+dx]=d!==4&&d!==2;}}
  finder(0,0);finder(14,0);finder(0,14);
  for(let i=8;i<13;i++){m[6][i]=m[i][6]=i%2===0;}
  let fmt=0x77c4;for(let i=0;i<15;i++){let b=!!(fmt>>i&1);if(i<6)m[i][8]=b;else if(i<8)m[i+1][8]=b;else m[21-15+i][8]=b;
    if(i<8)m[8][20-i]=b;else if(i===8)m[8][7]=b;else m[8][14-i]=b;}
  m[13][8]=true;let pos=0,up=true,words=[...data,...ecc];
  for(let col=20;col>0;col-=2){if(col===6)col--;for(let k=0;k<21;k++){let y=up?20-k:k;for(let j=0;j<2;j++){let x=col-j;if(m[y][x]!==null)continue;let bit=words[pos>>3]>>(7-(pos++%8))&1;m[y][x]=!!(bit^((x+y)%2===0));}}up=!up;}
  let path='';m.forEach((row,y)=>row.forEach((on,x)=>{if(on)path+='M'+x+' '+y+'h1v1h-1z';}));
  return '<svg viewBox="-4 -4 29 29" width="112" height="112" role="img" aria-label="QR do código de retirada '+code+'" shape-rendering="crispEdges"><rect x="-4" y="-4" width="29" height="29" fill="white"/><path d="'+path+'" fill="#12131a"/></svg>';
}
