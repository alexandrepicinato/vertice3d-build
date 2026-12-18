import type {Scenario} from './types';
import {calculate} from './engine';
import {cashflowSchema,defaultCashflow,type CashflowSettings} from './analysis-types';
export function npv(values:number[],rate:number){if(!Number.isFinite(rate)||rate<=-1)throw Error('Taxa deve ser maior que -100%.');return values.reduce((s,v,m)=>s+v/Math.pow(1+rate,m),0);}
export function internalRate(values:number[]){
 const nonzero=values.filter(v=>Math.abs(v)>1e-8);let changes=0;for(let i=1;i<nonzero.length;i++)if(Math.sign(nonzero[i])!==Math.sign(nonzero[i-1]))changes++;
 if(!changes)return {status:'none' as const,monthly:null,annual:null,changes};
 // More than one sign change permits multiple real roots. Do not select one arbitrary IRR.
 if(changes>1)return {status:'ambiguous' as const,monthly:null,annual:null,changes};
 const first=values.findIndex(v=>Math.abs(v)>1e-8),last=values.length-1-values.slice().reverse().findIndex(v=>Math.abs(v)>1e-8),cash=values.slice(first,last+1);
 const scale=Math.max(...cash.map(Math.abs));
 const f=(t:number)=>{const shift=t<0?-(cash.length-1)*t:0;return cash.reduce((a,v,i)=>a+v/scale*Math.exp(-i*t-shift),0)};
 let lo=-30,hi=30,flo=f(lo),fhi=f(hi);if(flo*fhi>0)return {status:'outside-range' as const,monthly:null,annual:null,changes};
 for(let k=0;k<180;k++){const mid=(lo+hi)/2,fm=f(mid);if(flo*fm<=0){hi=mid;fhi=fm}else{lo=mid;flo=fm}}
 const monthly=Math.expm1((lo+hi)/2),annual=Math.expm1(12*(lo+hi)/2);return {status:'unique' as const,monthly,annual:Number.isFinite(annual)?annual:null,changes};
}
export type CashRow={month:number;label:string;contracted:number;receipts:number;construction:number;projects:number;contingency:number;land:number;exchange:number;commercial:number;tax:number;other:number;adjustments:number;loanDraw:number;interest:number;repayment:number;debt:number;project:number;equity:number;cumulativeProject:number;cumulativeEquity:number};
export function monthlyCashflow(s:Scenario,override?:Partial<CashflowSettings>,stress={price:1,cost:1,delay:0}){
 const settings=cashflowSchema.parse({...defaultCashflow(),...s.cashflow,...override}),c=calculate(s),o=settings;
 const constructionStart=o.constructionStart+stress.delay,constructionEnd=constructionStart+o.constructionMonths-1,salesEnd=o.salesStart+o.salesMonths-1,handover=o.handoverMonth+stress.delay,repay=o.loanRepaymentMonth+stress.delay;
 const installmentLast=100-o.downPayment-o.handoverPercent>1e-8?salesEnd+o.installmentMonths:salesEnd,handoverLast=o.handoverPercent>0?Math.max(salesEnd,handover):salesEnd;
 const last=Math.max(constructionEnd,installmentLast,handoverLast,o.landStart+o.landInstallments-1,...o.adjustments.map(a=>a.month),o.loanLimit>0?repay:0);
 const rows:CashRow[]=Array.from({length:last+1},(_,month)=>{const [y,m]=o.startMonth.split('-').map(Number);const d=new Date(Date.UTC(y,m-1+month,1));return {month,label:d.toISOString().slice(0,7),contracted:0,receipts:0,construction:0,projects:0,contingency:0,land:0,exchange:0,commercial:0,tax:0,other:0,adjustments:0,loanDraw:0,interest:0,repayment:0,debt:0,project:0,equity:0,cumulativeProject:0,cumulativeEquity:0}});
 const weights=Array.from({length:o.constructionMonths},(_,i)=>o.constructionCurve==='linear'?1:Math.sin(Math.PI*(i+.5)/o.constructionMonths)),sum=weights.reduce((a,b)=>a+b,0);
 for(let i=0;i<o.constructionMonths;i++){const r=rows[constructionStart+i],w=weights[i]/sum;r.construction=c.construction*stress.cost*w;r.projects=c.projects*stress.cost*w;r.contingency=c.contingency*stress.cost*w;r.other=s.finance.other*w}
 for(let i=0;i<o.landInstallments;i++)rows[o.landStart+i].land=s.finance.land/o.landInstallments;
 for(let i=0;i<o.salesMonths;i++){const m=o.salesStart+i,contract=c.vgv*stress.price/o.salesMonths;rows[m].contracted+=contract;rows[m].receipts+=contract*o.downPayment/100;if(o.handoverPercent>0)rows[Math.max(m,handover)].receipts+=contract*o.handoverPercent/100;const installment=contract*(100-o.downPayment-o.handoverPercent)/100/o.installmentMonths;if(installment>0)for(let j=1;j<=o.installmentMonths;j++)rows[m+j].receipts+=installment}
 for(const a of o.adjustments)rows[a.month].adjustments+=a.amount;
 let debt=0,totalDrawn=0,cumP=0,cumE=0;
 for(const r of rows){r.exchange=r.receipts*o.landExchange/100;r.commercial=r.receipts*s.finance.selling/100;r.tax=r.receipts*s.finance.tax/100;r.interest=debt*o.loanMonthlyInterest/100;r.loanDraw=Math.min(Math.max(0,o.loanLimit-totalDrawn),r.construction*o.loanShare/100);debt+=r.loanDraw;totalDrawn+=r.loanDraw;if(r.month>=repay){r.repayment=debt;debt=0}r.debt=debt;r.project=r.receipts-r.construction-r.projects-r.contingency-r.land-r.exchange-r.commercial-r.tax-r.other+r.adjustments;r.equity=r.project+r.loanDraw-r.interest-r.repayment;r.cumulativeProject=cumP+=r.project;r.cumulativeEquity=cumE+=r.equity}
 const monthlyRate=Math.expm1(Math.log1p(o.discountAnnual/100)/12),projectNPV=npv(rows.map(r=>r.project),monthlyRate),equityNPV=npv(rows.map(r=>r.equity),monthlyRate),landPV=npv(rows.map(r=>r.land),monthlyRate),landFactor=Array.from({length:o.landInstallments},(_,i)=>Math.pow(1+monthlyRate,-o.landStart-i)/o.landInstallments).reduce((a,b)=>a+b,0);
 const receiptPV=npv(rows.map(r=>r.receipts-r.exchange-r.commercial-r.tax),monthlyRate),fixedPV=projectNPV-receiptPV;
 return {calculationValid:c.valid,physicalAlerts:c.alerts,settings:o,rows,monthlyRate,projectNPV,equityNPV,irr:internalRate(rows.map(r=>r.equity)),projectIRR:internalRate(rows.map(r=>r.project)),capitalRequired:Math.max(0,-Math.min(...rows.map(r=>r.cumulativeEquity))),peakDebt:Math.max(...rows.map(r=>r.debt)),interest:rows.reduce((a,r)=>a+r.interest,0),projectResult:cumP,equityResult:cumE,maxLandPrice:(projectNPV+landPV)/landFactor,breakEvenPrice:receiptPV>0?-fixedPV/receiptPV*s.finance.salePerM2*stress.price:null,loanOutstanding:debt,configured:!!s.cashflow};
}
export function cashflowCSV(rows:CashRow[]){const keys=['month','label','contracted','receipts','construction','projects','contingency','land','exchange','commercial','tax','other','adjustments','loanDraw','interest','repayment','debt','project','equity','cumulativeProject','cumulativeEquity'] as const;return '\uFEFF'+[keys.join(';'),...rows.map(r=>keys.map(k=>typeof r[k]==='number'?String(Number(r[k]).toFixed(2)).replace('.',','):r[k]).join(';'))].join('\r\n');}
