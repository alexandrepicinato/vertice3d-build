import {writeFileSync} from 'node:fs';
import {initialStudy} from '../src/lib/types';
import {defaultCashflow} from '../src/lib/analysis-types';
import {createStudyReport} from '../src/lib/report';
const study=initialStudy();study.name='DEMONSTRAÇÃO SINTÉTICA - Vértice Build';study.scenarios[0].cashflow=defaultCashflow();study.scenarios[0].decision={conclusion:'Todos os valores deste arquivo são hipotéticos para teste. Estudo preliminar sujeito à revisão das fontes e à confirmação de preços. Sem decisão de aquisição nesta simulação.',risks:'Topografia não levantada; amostras de mercado e fontes urbanísticas pendentes.',reviewedAt:'',reviewedBy:'',status:'draft'};
const pdf=await createStudyReport(study);writeFileSync(process.argv[2]??'vertice-report-sample.pdf',new Uint8Array(pdf.output('arraybuffer')));console.log('PDF pages:',pdf.getNumberOfPages());
