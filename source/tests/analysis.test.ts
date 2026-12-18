import {it,expect} from 'vitest';
import {Vector3} from 'three';
import {npv,internalRate,monthlyCashflow} from '../src/lib/cashflow';
import {initialStudy,studySchema} from '../src/lib/types';
import {defaultCashflow} from '../src/lib/analysis-types';
import {calculate} from '../src/lib/engine';
import {ruleStatus,emptyRule,regulationSummary} from '../src/lib/regulation';
import {marketStats,parseCostCSV} from '../src/lib/market';
import {georeferenceMatrix} from '../src/lib/detailed-map';
import {projection,bounds} from '../src/lib/geometry';
it('matches independently published NPV and IRR examples and flags ambiguous/nonexistent roots',()=>{
 expect(npv([-40000,5000,8000,12000,30000],.08)).toBeCloseTo(3065.22267,4);
 expect(internalRate([-100,39,59,55,20]).monthly).toBeCloseTo(.280948,5);
 expect(internalRate([-100,0,0,74]).monthly).toBeCloseTo(-.0955,4);
 expect(internalRate([-100,230,-132]).status).toBe('ambiguous');expect(internalRate([-100,-1]).status).toBe('none');
 expect(internalRate([-100,110]).monthly).toBeCloseTo(.1,10);expect(internalRate([-100,110,...Array(300).fill(0)]).monthly).toBeCloseTo(.1,10);expect(internalRate([0,-100,110]).monthly).toBeCloseTo(.1,10);
});
it('reconciles every nominal budget and receipts with the original static result',()=>{
 const s=initialStudy().scenarios[0],c=calculate(s),f=monthlyCashflow(s,{discountAnnual:0}),sum=(key:string)=>f.rows.reduce((a,r)=>a+(r as any)[key],0);
 expect(sum('receipts')).toBeCloseTo(c.vgv,4);expect(sum('construction')).toBeCloseTo(c.construction,4);expect(sum('projects')).toBeCloseTo(c.projects,4);expect(sum('land')).toBeCloseTo(s.finance.land,4);expect(f.projectResult).toBeCloseTo(c.result,4);expect(f.projectNPV).toBeCloseTo(c.result,4);expect(f.equityResult).toBeCloseTo(c.result,4);
});
it('reconciles financing principal, prior-balance interest and final debt without double counting',()=>{
 const s=initialStudy().scenarios[0],f=monthlyCashflow(s,{loanLimit:1e7,loanShare:70,loanMonthlyInterest:1.25,loanRepaymentMonth:30});
 expect(f.rows.reduce((a,r)=>a+r.loanDraw-r.repayment,0)).toBeCloseTo(0,6);expect(f.loanOutstanding).toBe(0);expect(f.projectResult-f.equityResult).toBeCloseTo(f.interest,4);
 for(let i=1;i<f.rows.length;i++)expect(f.rows[i].interest).toBeCloseTo(f.rows[i-1].debt*.0125,6);
});
it('solves the land price and sales break-even against NPV and expands horizon for late installments',()=>{
 const s=initialStudy().scenarios[0],f=monthlyCashflow(s,{salesStart:120,salesMonths:120,installmentMonths:120});expect(f.rows.length).toBe(360);
 const base=monthlyCashflow(s);const land=structuredClone(s);land.finance.land=base.maxLandPrice;expect(monthlyCashflow(land).projectNPV).toBeCloseTo(0,3);
 const sale=structuredClone(s);sale.finance.salePerM2=base.breakEvenPrice!;expect(monthlyCashflow(sale).projectNPV).toBeCloseTo(0,3);
 expect((1+base.monthlyRate)**12).toBeCloseTo(1.12,10);
});
it('preserves legacy studies and all new optional data through schema validation',()=>{
 const study=initialStudy();expect(studySchema.parse(study)).toEqual(study);study.scenarios[0].cashflow=defaultCashflow();const parsed=studySchema.parse(study);expect(parsed.scenarios[0].cashflow).toEqual(study.scenarios[0].cashflow);
 const s=study.scenarios[0];s.cashflow!.downPayment=80;s.cashflow!.handoverPercent=30;expect(studySchema.safeParse(study).success).toBe(false);
});
it('requires documented human review and invalidates references after parameter changes or expiry',()=>{
 const s=initialStudy().scenarios[0];s.regulation={municipality:'São Paulo / SP',zone:'Zona informada',allowedUses:'',rules:[]};const rule=emptyRule('front',s);Object.assign(rule,{document:'Documento de teste',article:'Art. 1',effectiveFrom:'2020-01-01',reviewedAt:'2026-01-01',reviewedBy:'Responsável',status:'checked'});s.regulation.rules.push(rule);expect(ruleStatus(rule,s,'2026-11-04')).toBe('Revisado pelo responsável');s.urban.front++;expect(ruleStatus(rule,s,'2026-11-04')).toContain('alterado');s.urban.front--;rule.effectiveTo='2025-12-31';expect(ruleStatus(rule,s,'2026-11-04')).toBe('Vigência encerrada');expect(regulationSummary(s).complete).toBe(false);
});
it('separates rent and sale evidence and parses quoted local-decimal budget CSV',()=>{
 const common={id:'a',city:'São Paulo',address:'',area:100,date:'2026-01-01',url:'https://example.com',notes:''};const market:any={comparables:[{...common,kind:'sale',price:1000000},{...common,id:'b',kind:'sale',price:2000000},{...common,id:'c',kind:'rent',price:5000}]};expect(marketStats(market,'sale').median).toBe(15000);expect(marketStats(market,'rent').median).toBe(50);
 const csv='uf;mes;fonte;residencial_m2;garagem_m2;terreo_m2;lazer_m2\nSC;2026-10;"Orçamento; revisado";"3.400,50";1900;2600;2800';expect(parseCostCSV(csv)[0].values.residentialCost).toBe(3400.5);expect(parseCostCSV(csv)[0].source).toBe('Orçamento; revisado');expect(()=>parseCostCSV('uf;mes\nSC;2026-10')).toThrow();
});
it('aligns the model center, east, north and altitude with UTM-derived map positions in both hemispheres',()=>{
 const Mercator={fromLngLat:([lon,lat]:number[],altitude:number)=>{const scale=1/(2*Math.PI*6378137*Math.cos(lat*Math.PI/180));return {x:(lon+180)/360,y:(1-Math.log(Math.tan(Math.PI/4+lat*Math.PI/360))/Math.PI)/2,z:altitude*scale,meterInMercatorCoordinateUnits:()=>scale}}};
 for(const lat of [-26.96,2.8]){const s=initialStudy().scenarios[0];s.terrain.origin={lat,lon:-52.53};s.visual={altitude:12,facade:'#ff0000',glass:'#ffffff',slab:'#000000'};const b=bounds(s.terrain.points),cx=(b.minX+b.maxX)/2,cy=(b.minY+b.maxY)/2,p=projection(s.terrain.origin),expected=Mercator.fromLngLat(p.toGeo({x:cx,y:cy}),12),m=georeferenceMatrix(s,Mercator),center=new Vector3(0,0,0).applyMatrix4(m);expect(center.x).toBeCloseTo(expected.x,12);expect(center.y).toBeCloseTo(expected.y,12);expect(center.z).toBeCloseTo(expected.z,12);const north=new Vector3(0,0,-1).applyMatrix4(m),northGeo=Mercator.fromLngLat(p.toGeo({x:cx,y:cy+1}),12);expect(north.y).toBeCloseTo(northGeo.y,12);const up=new Vector3(0,10,0).applyMatrix4(m);expect(up.z-center.z).toBeCloseTo(expected.meterInMercatorCoordinateUnits()*10,12);}
});
