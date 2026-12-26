// Coefficients of x, v, x^3, v|v|, sin(x), x^5, all with negative sign.
export const dt=.05,N=81;
export function trajectory(c,[x,v],sub=2){
 const [k,d,h,b,p,q=0]=c;
 const a=(x,v)=>-(k*x+d*v+h*x*x*x+b*v*Math.abs(v)+p*Math.sin(x)+q*x*x*x*x*x);
 const y=[x],s=dt/sub;
 for(let i=1;i<N;i++){
  for(let j=0;j<sub;j++){
   const a1=a(x,v),v2=v+s*a1/2,a2=a(x+s*v/2,v2),v3=v+s*a2/2,a3=a(x+s*v2/2,v3),v4=v+s*a3,a4=a(x+s*v3,v4);
   x+=s*(v+2*v2+2*v3+v4)/6;v+=s*(a1+2*a2+2*a3+a4)/6;
  }
  if(!(Math.abs(x)<20))throw Error('unstable trajectory');
  y.push(x);
 }
 return y;
}
export function random(seed){
 let x=seed>>>0;
 // Counter sequence with nonlinear avalanche mixing before each draw.
 return ()=>{
  x=(x+0x9e3779b9)>>>0;
  let z=Math.imul(x^(x>>>16),0x7feb352d);
  z=Math.imul(z^(z>>>15),0x846ca68b);
  return (((z^(z>>>16))>>>0)+.5)/4294967296;
 }
}
export const warm=Object.freeze([.12,0]);
export const controls=Object.freeze([-1.6,-.8,0,.8,1.6].flatMap(x=>[-1.2,0,1.2].filter(v=>x||v).map(v=>Object.freeze([x,v]))));
export function mse(a,b){if(a.length!==b.length)throw Error('length');let s=0;for(let i=0;i<a.length;i++)s+=(a[i]-b[i])**2;return s/a.length}
