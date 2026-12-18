import { calculate } from './engine';
import type { Scenario } from './types';
self.onmessage = (e: MessageEvent<{
    id: number;
    scenario: Scenario;
}>) => { try {
    self.postMessage({ id: e.data.id, result: calculate(e.data.scenario) });
}
catch {
    self.postMessage({ id: e.data.id, error: 'Falha no cálculo geométrico.' });
} };
