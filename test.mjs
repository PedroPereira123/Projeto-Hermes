import {test} from 'node:test'
import assert from 'node:assert/strict'
import {seed,projects,children,metrics,cyclic,adapters} from './dist/model.mjs'
test('árvores conectadas, cinco níveis e identificadores únicos',()=>{
 const s=seed();assert.equal(new Set(s.nodes.map(n=>n.id)).size,s.nodes.length)
 const walk=(id,path=[])=>{assert.ok(!path.includes(id));return Math.max(path.length,...children(s,id).map(n=>walk(n.id,[...path,id])))}
 assert.ok(walk('atlas')>=5)
 for(const n of s.nodes)assert.ok(projects.some(p=>p[0]===n.parent)||s.nodes.some(p=>p.id===n.parent&&p.p===n.p))
})
test('peso, cancelamento, bloqueio e conclusão operacional',()=>{
 const s={nodes:[{id:'a',parent:'p',status:'Concluído',weight:1,progress:100},{id:'b',parent:'p',status:'Bloqueado',weight:3,progress:40},{id:'c',parent:'p',status:'Cancelado',weight:8,progress:50}]}
 assert.deepEqual(metrics(s,'p'),{p:55,count:2,done:1});s.nodes[1].progress=100;assert.equal(metrics(s,'p').done,1)
 s.nodes[1].status='Concluído';assert.deepEqual(metrics(s,'p'),{p:100,count:2,done:2})
})
test('propagação profunda e preservação dos demais projetos',()=>{
 const s=seed(),a=metrics(s,'atlas'),o=metrics(s,'orion'),n=s.nodes.find(n=>n.title.startsWith('Q01'));n.execution='not_started';n.progress=0
 assert.ok(metrics(s,'atlas').p<a.p);assert.equal(metrics(s,'atlas').done,a.done-1);assert.deepEqual(metrics(s,'orion'),o)
})
test('ciclos detectados',()=>{assert.equal(cyclic(seed().dependencies),false);assert.equal(cyclic([{from:1,to:2},{from:2,to:1}]),true);assert.throws(()=>metrics({nodes:[{id:'a',parent:'b'},{id:'b',parent:'a'}]},'a'))})
test('referências das aprovações, documentos e evidências',()=>{let s=seed();for(const a of s.approvals){assert.ok(s.nodes.some(n=>n.id===a.node&&a.p===n.p));assert.ok(s.decisions.some(d=>d.id===a.decision&&a.p===d.p))}for(const d of s.docs)assert.ok(d.nodes.every(id=>s.nodes.some(n=>n.id===id&&n.p===d.p)));for(const e of s.evidence)assert.ok(s.docs.some(d=>d.id===e.doc))})
test('adaptadores isolados e estado serializável',()=>{const s=seed(),before=s.integrations[1].time;adapters.GitHub.sync(s,'atlas');assert.equal(s.integrations[1].time,before);assert.deepEqual(JSON.parse(JSON.stringify(s)),s);assert.ok(adapters.Notion.read(s,'orion').every(d=>d.p==='orion'))})
