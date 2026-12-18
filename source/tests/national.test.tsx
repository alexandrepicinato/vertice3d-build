import React from 'react';
import {it,expect,vi,afterEach,beforeEach} from 'vitest';
import {render,screen,fireEvent,cleanup,waitFor} from '@testing-library/react';
import BrazilCityPicker from '../src/components/BrazilCityPicker';
import BrazilWorkspace from '../src/components/BrazilWorkspace';
import Prospecting from '../src/components/Prospecting';
import {cities,states,searchCities,cityLabel} from '../src/lib/brasil';
import {initialStudy} from '../src/lib/types';
vi.mock('../src/components/PosteGridMap',()=>({default:()=> <div data-testid="map">Mapa</div>}));
beforeEach(()=>vi.stubGlobal('confirm',vi.fn(()=>true)));
afterEach(()=>{cleanup();vi.restoreAllMocks()});
it('covers the 27 UFs, unique official identifiers and homonymous cities',()=>{
 expect(cities.length).toBe(5571);expect(new Set(cities.map(c=>c.ibge)).size).toBe(5571);expect(new Set(cities.map(c=>c.uf)).size).toBe(27);expect(states.length).toBe(27);
 for(const uf of states.map(s=>s.uf))expect(cities.some(c=>c.uf===uf)).toBe(true);
 expect(searchCities('sao paulo','SP').some(c=>c.ibge==='3550308')).toBe(true);
 expect(searchCities('sao carlos').filter(c=>c.name==='São Carlos').length).toBeGreaterThan(1);
 expect(cities.some(c=>c.ibge==='5101837')).toBe(true);
});
it('filters by region and UF, narrows with an accentless name and emits an exact city',()=>{
 const onChange=vi.fn();render(<BrazilCityPicker value={null} onChange={onChange}/>);
 fireEvent.change(screen.getByLabelText('Região'),{target:{value:'Nordeste'}});
 expect(Array.from((screen.getByLabelText('Estado / UF') as HTMLSelectElement).options).some(o=>o.value==='SP')).toBe(false);
 fireEvent.change(screen.getByLabelText('Estado / UF'),{target:{value:'CE'}});
 fireEvent.change(screen.getByLabelText('Buscar município'),{target:{value:'fortaleza'}});
 fireEvent.change(screen.getByLabelText('Município'),{target:{value:'2304400'}});
 expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({name:'Fortaleza',uf:'CE'}));
});
it('starts without requests, opens the chosen city, tolerates IBGE failure and seeds the opportunity',async()=>{
 const fetcher=vi.fn().mockResolvedValue(new Response(JSON.stringify({error:'IBGE indisponível'}),{status:502}));vi.stubGlobal('fetch',fetcher);
 const opportunity=vi.fn();render(<BrazilWorkspace s={initialStudy().scenarios[0]} readOnly={false} onSettings={vi.fn()} onPoints={vi.fn()} onLocate={vi.fn()} onTowerMove={vi.fn()} onImport={vi.fn()} onMessage={vi.fn()} onOpportunity={opportunity} onSetup={vi.fn()} onLegacy={vi.fn()}/>);
 expect(fetcher).not.toHaveBeenCalled();fireEvent.change(screen.getByLabelText('Buscar município'),{target:{value:'manaus'}});fireEvent.change(screen.getByLabelText('Município'),{target:{value:'1302603'}});fireEvent.click(screen.getByRole('button',{name:'2. Abrir mapa'}));expect(screen.getByRole('heading',{name:/Manaus \/ AM/,level:1})).toBeTruthy();
 expect(screen.getByTestId('map')).toBeTruthy();fireEvent.click(screen.getByRole('button',{name:'Carregar limite municipal (IBGE)'}));await screen.findByRole('alert');expect(screen.getByTestId('map')).toBeTruthy();fireEvent.click(screen.getByRole('button',{name:'Nova oportunidade'}));expect(opportunity).toHaveBeenCalledWith(expect.objectContaining({uf:'AM',ibge:'1302603'}));
});
it('queries all pages with UF and text filters and submits the seeded city without invented coordinates',async()=>{
 const requests:{url:string;body?:any}[]=[];vi.stubGlobal('fetch',vi.fn(async(input:any,init?:any)=>{const url=String(input),body=init?.body?JSON.parse(init.body):undefined;requests.push({url,body});if(url.includes('opportunities'))return new Response(JSON.stringify(body?{opportunity:body.opportunity,revision:1,snapshot:null}:{rows:[],total:0}),{status:200});return new Response('[]',{status:200})}));
 const city=cities.find(c=>c.ibge==='3550308')!;render(<Prospecting company="empresa-test" readOnly={false} currentStudyId="" initialCity={city} onOpenStudy={vi.fn()} onSources={vi.fn()}/>);
 const dialog=await screen.findByRole('dialog');expect(dialog).toBeTruthy();expect((screen.getByLabelText('Município / UF') as HTMLInputElement).value).toBe(cityLabel(city));fireEvent.change(screen.getByLabelText('Nome da oportunidade / obra *'),{target:{value:'Obra de teste'}});fireEvent.click(screen.getByRole('button',{name:'Salvar oportunidade'}));await waitFor(()=>expect(requests.some(r=>r.body?.opportunity)).toBe(true));const saved=requests.find(r=>r.body?.opportunity)!.body.opportunity;expect(saved.city).toBe('São Paulo / SP');expect(saved.lat).toBeNull();expect(saved.lon).toBeNull();
 fireEvent.change(screen.getByLabelText('Filtrar oportunidades por UF'),{target:{value:'SP'}});fireEvent.change(screen.getByRole('textbox',{name:'Buscar oportunidades'}),{target:{value:'hospital'}});await waitFor(()=>expect(requests.some(r=>{const u=new URL(r.url,'https://test/');return u.searchParams.get('uf')==='SP'&&u.searchParams.get('q')==='hospital'&&u.searchParams.get('offset')==='0'})).toBe(true));
});
it('creates an unlocated study around the chosen city rather than the former regional default',async()=>{
 const requests:any[]=[];const open=vi.fn();vi.stubGlobal('fetch',vi.fn(async(input:any,init?:any)=>{const body=init?.body?JSON.parse(init.body):undefined;if(body)requests.push(body);if(String(input).includes('opportunities'))return new Response(JSON.stringify(body?{opportunity:body.opportunity,revision:1,snapshot:null}:{rows:[],total:0}));return new Response(body?'{}':'[]')}));
 const city=cities.find(c=>c.ibge==='2304400')!;render(<Prospecting company="empresa" readOnly={false} currentStudyId="" initialCity={city} onOpenStudy={open} onSources={vi.fn()}/>);await screen.findByRole('dialog');fireEvent.change(screen.getByLabelText('Nome da oportunidade / obra *'),{target:{value:'Estudo Fortaleza'}});fireEvent.click(screen.getByRole('button',{name:'Criar estudo a partir da oportunidade'}));await waitFor(()=>expect(open).toHaveBeenCalled());const study=requests.find(r=>r.study).study;expect(study.scenarios[0].terrain.origin).toEqual({lat:city.lat,lon:city.lon});expect(study.scenarios[0].terrain.provenance.reference).toContain('imóvel ainda não localizado');const opportunity=requests.find(r=>r.opportunity).opportunity;expect(opportunity.lat).toBeNull();expect(opportunity.lon).toBeNull();
});
