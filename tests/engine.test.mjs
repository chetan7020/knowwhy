import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {signals,runDeterministic,assess} from '../core/engine.mjs';
import {createRagGraph} from '../core/graph.mjs';
const docs=JSON.parse(await readFile(new URL('../src/corpus.json',import.meta.url)));
const cases=JSON.parse(await readFile(new URL('./cases.json',import.meta.url)));
for(const scenario of cases)test(scenario.question,()=>{
 const r=runDeterministic(scenario.question,docs);
 assert.equal(r.abstained,scenario.abstained);
 if(scenario.source)assert.ok(r.citations.includes(scenario.source),JSON.stringify(r.citations));
 for(const id of r.citations)assert.ok(signals(docs.find(d=>d.id===id)).eligible);
});
test('Review before an edit does not confer human-reviewed status',()=>{assert.equal(signals(docs.find(d=>d.id==='policies/gift')).trust,'unverified');});
test('Bare verification mapping is accepted',()=>{assert.equal(signals({verified:{by:'human:one',at:'2026-11-01'}}).trust,'human-reviewed');});
test('Missing optional metadata remains readable',()=>{const s=signals({type:'Policy'});assert.equal(s.status,'stable');assert.equal(s.freshness,'unknown');assert.equal(s.trust,'unverified');});
test('Malformed freshness must not be fresh',()=>{assert.equal(signals({stale_after:'not-a-date'}).freshness,'malformed');});
test('Expiry boundary is stale',()=>{assert.equal(signals({stale_after:'2026-11-30T12:00:00Z'}).freshness,'stale');});
test('Supersession can recover a replacement absent from original retrieval',()=>{
 const old=docs.find(d=>d.id==='policies/returns-2025');
 const rows=assess('headphones',[{doc:old,score:1,matched:[]}],docs,'okf');
 assert.ok(rows.some(r=>r.doc.id==='policies/returns-current'&&r.accepted));
 assert.equal(rows.find(r=>r.doc.id===old.id).accepted,false);
});
test('Baseline can expose archived evidence; checked mode excludes it',()=>{
 const q=cases[0].question;
 assert.ok(runDeterministic(q,docs,'basic').citations.includes('policies/returns-2025'));
 assert.ok(!runDeterministic(q,docs,'okf').citations.includes('policies/returns-2025'));
});
test('LangGraph runs the same decisions for answer and decline branches',async()=>{
 const graph=createRagGraph(docs);
 for(const q of [cases[0].question,'How much is express delivery?']){
  const r=await graph.invoke({query:q,mode:'okf'});
  assert.deepEqual(r.result.citations,runDeterministic(q,docs).citations);
  assert.equal(r.result.abstained,runDeterministic(q,docs).abstained);
 }
});
test('Blank question is rejected',()=>assert.throws(()=>runDeterministic(' ',docs)));
