import {createRoot} from 'react-dom/client';
import Studio from './components/Studio';
import {initialStudy} from './lib/types';
import './style.css';
async function start(){
 const response=await fetch('./api/auth');
 if(response.status===503){location.href='./install.php';return}
 const data=await response.json();
 const original=window.fetch.bind(window);
 window.fetch=(input,options={})=>{
  const url=new URL(typeof input==='string'?input:input instanceof URL?input.href:input.url,location.href);
  const method=(options.method??(input instanceof Request?input.method:'GET')).toUpperCase();
  if(url.origin===location.origin&&!['GET','HEAD','OPTIONS'].includes(method)){
   const headers=new Headers(options.headers??(input instanceof Request?input.headers:undefined));headers.set('X-CSRF-Token',data.csrf);options={...options,headers};
  }
  return original(input,options);
 };
 createRoot(document.getElementById('root')!).render(<Studio initial={initialStudy()} user={data.user}/>);
}
start().catch(()=>{const node=document.getElementById('root')!;node.textContent='Não foi possível iniciar. Confira PHP, banco e as regras .htaccess. Abra install.php para verificar a instalação.'});
