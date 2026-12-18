import {writeFileSync} from 'node:fs';
import {initialStudy} from '../src/lib/types';
import {calculate} from '../src/lib/engine';
import {monthlyCashflow} from '../src/lib/cashflow';
import {defaultCashflow} from '../src/lib/analysis-types';
import {seedStudio} from '../src/lib/project-studio';
const study=initialStudy();study.name='QA · Vértice Build';study.setupCompletedAt=new Date().toISOString();const s=study.scenarios[0];s.name='A · Duas torres';s.building.floors=6;s.cashflow={...defaultCashflow(),startMonth:'2026-11'};s.studio=JSON.stringify(seedStudio(s,study.name));
const cases=[];for(let i=0;i<16;i++){const x=structuredClone(s);x.building.floors=i+1;x.finance.land=i*120000;x.cashflow={...s.cashflow,constructionMonths:6+i,salesMonths:4+i,loanLimit:i%2?200000:0,loanRepaymentMonth:32};cases.push({scenario:x,calculation:calculate(x),cashflow:monthlyCashflow(x)})}
writeFileSync('tests/build-fixture.json',JSON.stringify({study,expected:calculate(s),cases},null,2));
