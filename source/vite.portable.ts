import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';
import {resolve} from 'node:path';
export default defineConfig({root:resolve(import.meta.dirname,'src'),base:'./',publicDir:false,plugins:[react()],resolve:{alias:{'@':resolve(import.meta.dirname,'src')}},build:{outDir:resolve(import.meta.dirname,'../'),emptyOutDir:false,manifest:true},css:{postcss:{plugins:[]}}});
