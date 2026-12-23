import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {CUD_PATHS,CUD_REASON_PREFILL,CUD_REQUEST_HREF,cudQuery,isCudRequest} from '../src/lib/pedir/cudRequest.ts';

const query=href=>new URLSearchParams(href.split('?')[1]);

test('the request link selects home care and carries a neutral code, never the reason',()=>{
 assert.equal(query(CUD_REQUEST_HREF).get('intencion'),'domicilio');
 assert.equal(isCudRequest(query(CUD_REQUEST_HREF)),true);
 assert.doesNotMatch(CUD_REQUEST_HREF,/cud|discapacidad|medic/i);
});
test('the reason survives each step and never appears in other requests',()=>{
 const step=`/pedir/filtro?tipo=medico${cudQuery(query(CUD_REQUEST_HREF))}`;
 assert.equal(isCudRequest(query(step)),true);
 for(const other of ['','servicio=otro','intencion=domicilio'])assert.equal(cudQuery(new URLSearchParams(other)),'');
});
test('the professional reads the specific reason first',()=>{
 assert.ok(CUD_REASON_PREFILL.startsWith('Documentación médica para CUD'));
});
test('every CUD page exists and stays out of the sitemap exclusions',()=>{
 const sitemap=readFileSync('next-sitemap.config.js','utf8');
 for(const path of CUD_PATHS){
  assert.ok(readFileSync(`src/app${path}/page.tsx`,'utf8').includes(`path: "${path}"`));
  assert.ok(!sitemap.includes(`"${path}"`));
 }
});
