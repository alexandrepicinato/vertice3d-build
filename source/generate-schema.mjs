// Development-only bridge: keep the PHP descriptor aligned with the client schema.
import {build} from 'esbuild';
import {readFileSync,writeFileSync,rmSync} from 'node:fs';
const output=new URL('./.schema-build.mjs',import.meta.url);
try{
 await build({entryPoints:[new URL('./src/lib/types.ts',import.meta.url).pathname],bundle:true,platform:'node',format:'esm',packages:'external',outfile:output.pathname});
 const {studySchema}=await import(output);
 function convert(z){const d=z._def;switch(d.typeName){case 'ZodEffects':return convert(d.schema);case 'ZodOptional':return {...convert(d.innerType),optional:true};case 'ZodDefault':return {...convert(d.innerType),default:d.defaultValue()};case 'ZodNullable':return {type:'nullable',inner:convert(d.innerType)};case 'ZodObject':return {type:'object',fields:Object.fromEntries(Object.entries(d.shape()).map(([k,v])=>[k,convert(v)]))};case 'ZodArray':return {type:'array',inner:convert(d.type),min:d.minLength?.value??0,max:d.maxLength?.value??1000};case 'ZodRecord':return {type:'record',inner:convert(d.valueType),max:100};case 'ZodUnion':return {type:'union',options:d.options.map(convert)};case 'ZodEnum':return {type:'enum',values:d.values};case 'ZodLiteral':return {type:'literal',value:d.value};case 'ZodBoolean':return {type:'boolean'};case 'ZodNumber':case 'ZodString':return {type:d.typeName==='ZodNumber'?'number':'string',checks:(d.checks??[]).map(c=>c.kind==='regex'?{kind:'regex',pattern:c.regex.source}:c)};default:throw Error('Unsupported '+d.typeName)}}
 const path=new URL('../private/schemas.json',import.meta.url),schemas=JSON.parse(readFileSync(path,'utf8'));schemas.study=convert(studySchema);writeFileSync(path,JSON.stringify(schemas));console.log('Updated PHP study schema.');
}finally{rmSync(output,{force:true})}
