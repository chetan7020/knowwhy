import { Annotation, StateGraph, START, END } from '@langchain/langgraph';
import { RunnableLambda } from '@langchain/core/runnables';
import { retrieve, assess, compose, selectEvidence } from './engine.mjs';
const State = Annotation.Root({
  query: Annotation(),
  mode: Annotation(),
  candidates: Annotation(),
  evidence: Annotation(),
  result: Annotation(),
});
export function createRagGraph(docs, generate) {
  const search = RunnableLambda.from((query) => retrieve(query, docs));
  return new StateGraph(State)
    .addNode('retrieve', async (s) => ({ candidates: await search.invoke(s.query) }))
    .addNode('check_sources', (s) => ({ evidence: assess(s.candidates, docs, s.mode) }))
    .addNode('answer', async (s) => ({
      result: generate ? await generate(s.query, selectEvidence(s.evidence)) : compose(s.evidence),
    }))
    .addNode('decline', (s) => ({ result: compose(s.evidence) }))
    .addEdge(START, 'retrieve')
    .addEdge('retrieve', 'check_sources')
    .addConditionalEdges('check_sources', (s) => (s.evidence.some((r) => r.accepted) ? 'answer' : 'decline'))
    .addEdge('answer', END)
    .addEdge('decline', END)
    .compile();
}
