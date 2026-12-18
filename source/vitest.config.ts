import {defineConfig} from 'vitest/config';
import react from '@vitejs/plugin-react';
import {resolve} from 'node:path';
export default defineConfig({root:import.meta.dirname,plugins:[react()],resolve:{alias:{'@':resolve(import.meta.dirname,'src')}},test:{environment:'jsdom',include:['tests/*.test.ts','tests/*.test.tsx'],pool:'threads',maxWorkers:1}});
