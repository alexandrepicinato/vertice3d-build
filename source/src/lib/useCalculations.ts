'use client';
import { useEffect, useRef, useState } from 'react';
import type { Scenario } from './types';
import { calculate } from './engine';
export function useCalculations(s: Scenario) { const [result, setResult] = useState(() => calculate(s)), worker = useRef<Worker | null>(null), request = useRef(0); useEffect(() => { try {
    const w = new Worker(new URL('./calculation.worker.ts', import.meta.url), { type: 'module' });
    worker.current = w;
    w.onmessage = e => { if (e.data.id === request.current && e.data.result)
        setResult(e.data.result); };
    w.onerror = () => { worker.current = null; w.terminate(); };
    return () => { w.terminate(); worker.current = null; };
}
catch {
    worker.current = null;
} }, []); useEffect(() => { const id = ++request.current; if (worker.current)
    worker.current.postMessage({ id, scenario: s });
else
    setResult(calculate(s)); }, [s]); return result; }
