// Traiettoria dell'ombra del 2 agosto 2027, calcolata dalle posizioni di Sole e Luna (astronomy-engine).
import * as A from 'astronomy-engine';
import fs from 'fs';
const KM=149597870.7, Re=6378.137, f=1/298.257223563, Rm=1737.4, Rs=695700;
const out=[];
for(let m=0;m<=240;m+=2){
  const t=A.MakeTime(new Date(Date.UTC(2027,7,2,8,20)+m*60000));
  const rot=A.Rotation_EQJ_EQD(t);
  const s=A.RotateVector(rot,A.GeoVector('Sun',t,true)), mo=A.RotateVector(rot,A.GeoMoon(t));
  const M=[mo.x*KM,mo.y*KM,mo.z*KM],S=[s.x*KM,s.y*KM,s.z*KM];
  const d=[M[0]-S[0],M[1]-S[1],M[2]-S[2]],D=Math.hypot(...d),u=d.map(v=>v/D);
  const k=1/(1-f); // scala z per trattare l'ellissoide come sfera
  const P=[M[0],M[1],M[2]*k],U=[u[0],u[1],u[2]*k];
  const a=U[0]**2+U[1]**2+U[2]**2,b=2*(P[0]*U[0]+P[1]*U[1]+P[2]*U[2]),c=P[0]**2+P[1]**2+P[2]**2-Re*Re;
  const q=b*b-4*a*c; if(q<0) continue;
  const h=(-b-Math.sqrt(q))/(2*a);
  const X=[M[0]+h*u[0],M[1]+h*u[1],M[2]+h*u[2]];
  const lat=Math.atan2(X[2],(1-f)**2*Math.hypot(X[0],X[1]))*180/Math.PI;
  let lon=Math.atan2(X[1],X[0])*180/Math.PI-A.SiderealTime(t)*15; lon=((lon+540)%360+360)%360-180;
  const umbra=Rm-(h)*(Rs-Rm)/D; // raggio del cono d'ombra a terra (km), >0 = totale
  out.push({t:t.date.toISOString().slice(11,16),lon:+lon.toFixed(3),lat:+lat.toFixed(3),r:+umbra.toFixed(1)});
}
fs.writeFileSync('dopodomani/eclissi.json',JSON.stringify(out));
for(const o of out.filter((_,i)=>i%10==0)) console.log(o);
const L=[12.6,35.5]; const near=out.map(o=>({...o,d:Math.hypot((o.lon-L[0])*Math.cos(.62)*111,(o.lat-L[1])*111)})).sort((a,b)=>a.d-b.d)[0]; console.log('Lampedusa',near);
const X=[32.64,25.7]; console.log('Luxor',out.map(o=>({...o,d:Math.hypot((o.lon-X[0])*Math.cos(.45)*111,(o.lat-X[1])*111)})).sort((a,b)=>a.d-b.d)[0]);
for(const [n,la,lo] of [['Lampedusa',35.5,12.6],['Roma',41.9,12.5]]){const e=A.SearchLocalSolarEclipse(new Date(Date.UTC(2027,7,1)),new A.Observer(la,lo,10));console.log(n,e.kind,e.obscuration,e.peak.time.date.toISOString())}
