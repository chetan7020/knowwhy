import { readFile } from 'node:fs/promises';
import { runDeterministic } from '../core/engine.mjs';

const docs = JSON.parse(await readFile(new URL('../src/corpus.json', import.meta.url)));
const scenarios = [
  { question: 'I unsealed my headphones and changed my mind. Can I send them back?', source: 'policies/returns-current' },
  { question: 'What if the headphones stop working because of a factory flaw?', source: 'policies/warranty' },
  { question: 'When do I get my money back after inspection?', source: 'policies/refunds' },
  { question: 'How many working days until my parcel shows up?', source: 'policies/shipping' },
  { question: 'Can I call off my purchase before it leaves the warehouse?', source: 'policies/cancellation' },
  { question: 'Is the help desk open on Saturday?', source: 'policies/support' },
  { question: 'Do you offer student discounts?' },
  { question: 'Can you deliver to a PO box?' },
  { question: 'Can I pay in installments?' },
  { question: 'Can I cancel only one item from my order before dispatch?' },
  { question: 'Do you refund the original delivery fee?' },
  { question: 'Can I transfer my headphone warranty to a new owner?' },
];

const summaries = [];
for (const mode of ['basic', 'okf']) {
  const results = scenarios.map(({ question, source }) => {
    const { citations, abstained } = runDeterministic(question, docs, mode);
    return {
      question,
      expected: source ?? 'Abstain',
      observed: abstained ? 'Abstained' : citations.join(', '),
      passed: source ? citations.includes(source) : abstained,
    };
  });
  console.log('\n' + mode);
  console.table(results);
  const answerable = results.filter(({ expected }) => expected !== 'Abstain');
  const unanswerable = results.filter(({ expected }) => expected === 'Abstain');
  summaries.push({
    mode,
    'Expected source cited': answerable.filter(({ passed }) => passed).length + '/' + answerable.length,
    'Correct abstention': unanswerable.filter(({ passed }) => passed).length + '/' + unanswerable.length,
  });
}
console.table(summaries);
