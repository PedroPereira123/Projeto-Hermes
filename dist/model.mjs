export const agents=[
 ['Vega','Planejador','Escopo e sequenciamento','Em execução'],['Nexus','Desenvolvedor','Implementação e revisão','Em execução'],['Argus','Auditor','Qualidade e evidências','Aguardando aprovação'],['Iris','Documentalista','Memória e decisões','Concluído'],['Kepler','Pesquisador','Hipóteses e experimentos','Aguardando']]
export const projects=[
 ['atlas','Atlas ERP','Sistema empresarial','Gestão integrada de operações, finanças e pessoas.','#60e1b8','AT','Em andamento',[0,1,2]],
 ['orion','Orion','Inteligência artificial','Inteligência contextual para agentes autônomos.','#b4a0f4','OR','Em andamento',[1,2,4]],
 ['alexandria','Alexandria','Plataforma de conhecimento','Organização e descoberta de conhecimento coletivo.','#7cbaf3','AX','Em revisão',[3,0]],
 ['horizon','Horizon','Pesquisa e desenvolvimento','Pesquisa aplicada e validação de novas tecnologias.','#f0b379','HZ','Bloqueado',[4,2]]]
const trees=[
 [['Planejamento',['PRD',['Entrevista de requisitos',['Rodada 01','Q01 — Objetivos','Q02 — Escopo','Q03 — Restrições'],['Rodada 02','Q04 — Regras de negócio','Q05 — Permissões']],'Auditoria','Reauditoria'],'Arquitetura'],['Design','Fluxos de navegação','Biblioteca de componentes'],['MVP','Front-end','Back-end','Testes integrados'],['Segurança','Revisão de acessos'],['Publicação','Homologação']],
 [['Descoberta','Corpus inicial','Taxonomia'],['Treinamento',['Avaliação','Precisão','Recuperação'],'Ajuste fino'],['Piloto','Sessões assistidas','Parecer final']],
 [['Curadoria','Inventário','Seleção editorial'],['Catalogação','Índice temático','Vocabulário controlado'],['Publicação editorial','Revisão do catálogo','Liberação']],
 [['Hipótese','Revisão bibliográfica','Protocolo'],['Experimento',['Bancada','Calibração','Coleta de amostras'],'Análise comparativa'],['Síntese','Relatório de resultados']]]
export const categories=['Visão e estratégia','PRD','Requisitos','Regras de negócio','Arquitetura','Design system','Pesquisa','Especificações técnicas','Auditorias','Backlog de validação','Decisões','Testes e evidências','Changelog','Handoff entre agentes']
export const children=(s,id)=>s.nodes.filter(n=>n.parent===id)
export function metrics(s,id,path=new Set()){
 if(path.has(id))throw Error('Ciclo hierárquico')
 const n=s.nodes.find(x=>x.id===id), c=children(s,id)
 if(n?.status==='Cancelado')return {p:0,count:0,done:0}
 if(!c.length)return {p:n?.progress||0,count:n?1:0,done:+(n?.status==='Concluído')}
 const rows=c.map(x=>[x,metrics(s,x.id,new Set([...path,id]))]).filter(([,v])=>v.count)
 const w=rows.reduce((v,[x])=>v+x.weight,0)
 return {p:w?rows.reduce((v,[x,m])=>v+m.p*x.weight,0)/w:0,count:rows.reduce((v,[,m])=>v+m.count,0),done:rows.reduce((v,[,m])=>v+m.done,0)}
}
export function cyclic(edges){const seen=new Set(),stack=new Set();function dfs(a){if(stack.has(a))return true;if(seen.has(a))return false;seen.add(a);stack.add(a);if(edges.filter(e=>e.from===a).some(e=>dfs(e.to)))return true;stack.delete(a);return false}return edges.some(e=>dfs(e.from))}
export function seed(){
 const s={nodes:[],docs:[],decisions:[],events:[],approvals:[],dependencies:[],evidence:[],integrations:[]}
 projects.forEach(([p,name,type,desc,color,code,status,team],i)=>{
 let leaf=0,idx=0;const vals=[[100,100,100,100,100,100,100,100,100,70,55,20,0,0,0],[100,100,100,65,30,0,0],[100,100,100,100,100,0],[100,100,55,0,0,0]][i]
 function build(item,parent){const [title,...kids]=Array.isArray(item)?item:[item];const id=p+'-'+(++idx);let progress=kids.length?0:vals[leaf++]||0;const status=progress===100?'Concluído':progress?'Em andamento':'Pendente';s.nodes.push({id,p,parent,title,progress,status,weight:1,agent:team[(idx-1)%team.length],description:kids.length?'Organiza as entregas de '+title.toLowerCase()+' para '+name+'.':'Validar '+title.toLowerCase()+' conforme os requisitos de '+name+'.',external:{issueId:'DEMO-'+idx,parentIssueId:parent,milestoneId:p+'-M1',repositoryId:'repo-'+p,githubProjectId:'gh-'+p}});kids.forEach(k=>build(k,id))}
 trees[i].forEach(t=>build(t,p))
 const ns=s.nodes.filter(n=>n.p===p), leaves=ns.filter(n=>!children(s,n.id).length), focus=leaves.find(n=>n.progress<100)||leaves.at(-1)
 if(i===3)focus.status='Bloqueado'
 if(i===2){focus.progress=100;focus.status='Em andamento'}
 s.dependencies.push({from:focus===leaves.at(-1)?leaves.at(-2).id:focus.id,to:leaves.at(-1).id})
 categories.forEach((cat,j)=>s.docs.push({id:p+'-doc'+j,p,title:[name+' — visão do projeto','Especificação de produto','Matriz de requisitos','Regras de operação','Arquitetura de referência','Biblioteca visual','Caderno de pesquisa','Contrato técnico','Parecer de auditoria','Plano de validação','Decisões de projeto','Evidências de aceite','Registro de versões','Contexto de transferência'][j],cat,source:j%3?'Notion':'GitHub',version:'1.'+j,author:team[j%team.length],created:'2026-11-15',updated:'2026-11-'+(20+j%10),nodes:[ns[0].id,focus.id],status:j===8?'Em revisão':'Publicado',ref:{notionPageId:'demo-page-'+p+j,url:'#/'+p+'/source/'+p+'-doc'+j},summary:'Referência de '+cat.toLowerCase()+' para '+desc.charAt(0).toLowerCase()+desc.slice(1)}))
 const titles=[['Separar cadastro e aprovação','Adotar módulos independentes'],['Fixar o corpus de avaliação','Versionar os experimentos'],['Validar o vocabulário editorial','Preservar a autoria'],['Recalibrar a bancada','Isolar o grupo de controle']][i]
 titles.forEach((title,j)=>s.decisions.push({id:p+'-adr'+j,p,title,status:j?'Aprovada':'Em análise',category:j?'Arquitetura':'Operação',node:focus.id,nodes:[focus.id,focus.parent],doc:p+'-doc'+(j?4:8),date:'2026-11-29',context:focus.description,alternatives:['Manter o procedimento atual',title],why:'Permite validar o resultado em uma amostra controlada e registrar evidências antes da entrega.',consequence:'A próxima entrega requer uma revisão registrada.'}))
 const adopted=s.decisions.at(-1)
 s.decisions.push({...adopted,id:p+'-adr-old',title:['Manter um módulo único','Avaliar sem versionamento','Usar autoria coletiva','Usar uma única amostra'][i],status:'Substituída',date:'2026-11-17',supersededBy:adopted.id})
 adopted.replaces=p+'-adr-old'
 s.approvals.push({id:p+'-ap',p,title:titles[0],node:focus.id,decision:p+'-adr0',status:'Aguardando aprovação',reason:''})
 leaves.filter(n=>n.status==='Concluído').forEach(n=>s.evidence.push({p,node:n.id,title:'Checklist validado · '+n.title,doc:p+'-doc11'}))
 ;[['Documento atualizado','Iris','Notion'],['Pull request revisado','Nexus','GitHub'],['Recomendação de revisão','Argus','Local'],['Etapa criada','Vega','GitHub']].forEach(([title,by,source],j)=>s.events.push({p,title,by,source,node:focus.id,date:'2026-11-'+(30-j)+'T'+(12+i)+':24:00Z',ai:j===2}))
 const extra=['Alteração de escopo','Conclusão de tarefa','Auditoria de requisitos','Correção de referência','Alteração de prioridade','Bloqueio registrado','Commit de implementação','Handoff entre agentes','Decisão aprovada']
 extra.forEach((title,j)=>s.events.push({p,title,by:agents[team[j%team.length]][0],source:j===6?'GitHub':'Local',node:j===1?leaves[0].id:focus.id,date:'2026-11-'+(23-j)+'T14:00:00Z',ai:false}))
 const kinds=['Alteração de escopo','Decisão arquitetural','Aprovação de entrega','Resolução de inconsistência']
 s.approvals.at(-1).kind=kinds[i]
 if(i<2){const decision={...adopted,id:p+'-change',title:i?'Reordenar lotes do piloto':'Priorizar homologação por módulo',status:'Proposta',replaces:null,category:'Estratégia'}
 s.decisions.push(decision);s.approvals.push({id:p+'-ap2',p,title:decision.title,node:focus.id,decision:decision.id,status:'Aguardando aprovação',reason:'',kind:i?'Proposta de reorganização':'Mudança estratégica'})}
 ;['GitHub','Notion'].forEach(source=>s.integrations.push({p,source,time:'2026-11-30T12:24:00Z'}))
 })
 return s
}
export const adapters=Object.fromEntries(['GitHub','Notion'].map(source=>[source,{sync(s,p){s.integrations.find(x=>x.p===p&&x.source===source).time=new Date().toISOString()},read(s,p){return source==='GitHub'?s.nodes.filter(x=>x.p===p):s.docs.filter(x=>x.p===p&&x.source===source)}}]))
