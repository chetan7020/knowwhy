import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  ArrowUpRight,
  BookOpen,
  Check,
  CheckCheck,
  ChevronDown,
  ChevronRight,
  Code2,
  Download,
  FileText,
  FlaskConical,
  GitBranch,
  Layers3,
  Search,
  ShieldCheck,
  Sparkles,
  X,
  CircleHelp,
  Clock3,
  ExternalLink,
} from 'lucide-react';
import corpus from './corpus.json';
import cases from '../tests/cases.json';
import { runDeterministic, signals } from '../core/engine.mjs';
import './style.css';
type Policy = (typeof corpus)[number];
const questions = [
  'Can I return headphones after opening the box?',
  'How long do refunds take?',
  'How much is express delivery?',
  'Do you offer international delivery?',
];
const tabs = [
  { id: 'lab', label: 'The lab', title: 'Policy evidence lab', Icon: FlaskConical },
  { id: 'knowledge', label: 'Knowledge', title: 'Inside the knowledge bundle', Icon: BookOpen },
  { id: 'evaluation', label: 'Evaluation', title: 'Checks, with receipts', Icon: CheckCheck },
  { id: 'about', label: 'How it works', title: 'From question to evidence', Icon: Layers3 },
] as const;
type Tab = (typeof tabs)[number]['id'];
type Mode = 'basic' | 'okf';

const evaluations = cases.map((scenario) => {
  const { abstained, citations } = runDeterministic(scenario.question, corpus);
  const passed =
    abstained === scenario.abstained && (!scenario.source || citations.includes(scenario.source));
  return { ...scenario, passed };
});
function App() {
  const [tab, setTab] = useState<Tab>('lab');
  const [mode, setMode] = useState<Mode>('okf');
  const [question, setQuestion] = useState(questions[0]);
  const [result, setResult] = useState(() => runDeterministic(questions[0], corpus));
  const [compare, setCompare] = useState(false);
  const [selected, setSelected] = useState<Policy | null>(null);
  const [filter, setFilter] = useState('');
  const [error, setError] = useState('');

  function ask(text = question, selectedMode = mode) {
    try {
      setResult(runDeterministic(text, corpus, selectedMode));
      setError('');
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Unable to check the evidence.');
    }
  }

  function chooseMode(selectedMode: Mode) {
    setMode(selectedMode);
    ask(question, selectedMode);
  }

  const basic =
    compare && (result.mode === 'basic' ? result : runDeterministic(result.query, corpus, 'basic'));
  const sourceSignals = selected && signals(selected);
  return (
    <>
      <header className="topbar">
        <a
          className="brand"
          href="#"
          onClick={(e) => {
            e.preventDefault();
            setTab('lab');
          }}
        >
          <span className="brandmark">
            <Layers3 size={21} />
          </span>
          knowwhy<span className="brand-dot">.</span>
        </a>
        <nav aria-label="Main navigation">
          {tabs.map(({ id, label, Icon }) => (
            <button key={id} onClick={() => setTab(id)} className={tab === id ? 'nav active' : 'nav'}>
              <Icon size={15} />
              {label}
            </button>
          ))}
        </nav>
        <a className="source-link" href="/knowwhy-source.zip" download>
          <Code2 size={16} />
          <span>Get the source</span>
          <Download size={14} />
        </a>
      </header>
      <main>
        <section className="intro">
          <div>
            <div className="eyebrow">
              <span className="tiny-line" /> THE KNOWLEDGE EXPERIMENT
            </div>
            <h1>
              Good answers start
              <br />
              with <span>better evidence.</span>
            </h1>
            <p>
              Same question. Same knowledge. A closer look at what
              <br className="desktop" /> happens when your AI checks its sources.
            </p>
          </div>
          <div className="intro-note">
            <div className="orbit">
              <ShieldCheck size={31} />
              <span className="orbit-dot" />
              <span className="orbit-dot second" />
            </div>
            <p>
              RAG finds the context.
              <br />
              <strong>OKF makes its history readable.</strong>
            </p>
            <a
              href="#"
              onClick={(e) => {
                e.preventDefault();
                setTab('about');
              }}
            >
              Understand the difference <ChevronRight size={14} />
            </a>
          </div>
        </section>
        <div className="sectionbar">
          <div className="section-title">
            <span className="small-label">WORKSPACE</span>
            <span className="slash">/</span>
            {tabs.find((item) => item.id === tab)?.title}
          </div>
          <span className="demo-label">
            <span /> Interactive demo · no API key
          </span>
        </div>
        {tab === 'lab' && (
          <>
            <div className="lab-grid">
              <section className="panel ask-panel">
                <div className="panel-heading">
                  <h2>
                    <FlaskConical size={18} /> Try a question
                  </h2>
                  <span className="subtle">Fictional store</span>
                </div>
                <p className="help">Explore a store’s policies. See which sources make the cut.</p>
                <div className="mode-switch" aria-label="Retrieval mode">
                  <button className={mode === 'basic' ? 'chosen' : ''} onClick={() => chooseMode('basic')}>
                    <Search size={15} /> Basic RAG
                  </button>
                  <button className={mode === 'okf' ? 'chosen' : ''} onClick={() => chooseMode('okf')}>
                    <ShieldCheck size={15} /> RAG + OKF checks
                  </button>
                </div>
                <p className="mode-description">
                  {mode === 'okf'
                    ? 'Use lifecycle, review history, and freshness to select evidence.'
                    : 'Match document text without considering policy metadata.'}
                </p>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    ask();
                  }}
                >
                  <label htmlFor="question">YOUR QUESTION</label>
                  <div className="question-box">
                    <textarea
                      id="question"
                      value={question}
                      maxLength={1000}
                      onChange={(e) => setQuestion(e.target.value)}
                      rows={3}
                    />
                    <div>
                      <span>{question.length}/1000</span>
                      <button className="primary" type="submit">
                        Explore answer
                        <Sparkles size={15} />
                      </button>
                    </div>
                  </div>
                  {error && (
                    <p role="alert" className="error">
                      {error}
                    </p>
                  )}
                </form>
                <div className="try-label">OR TRY ONE OF THESE</div>
                <div className="suggestions">
                  {questions.slice(1).map((q) => (
                    <button
                      key={q}
                      onClick={() => {
                        setQuestion(q);
                        ask(q);
                      }}
                    >
                      {q}
                      <ChevronRight size={14} />
                    </button>
                  ))}
                </div>
                <div className="extractive-note">
                  <CircleHelp size={16} />
                  <span>
                    This hosted demo searches real sample files and extracts passages. No live AI model is
                    called.
                  </span>
                </div>
              </section>
              <section className="panel answer-panel" aria-live="polite">
                <div className="panel-heading">
                  <h2>
                    <Sparkles size={18} /> The answer
                  </h2>
                  <span className={'badge ' + (result.abstained ? 'amber' : 'mint')}>
                    {result.abstained ? 'Insufficient evidence' : 'Evidence selected'}
                  </span>
                </div>
                <div className="answer-query">{result.query}</div>
                <div className="answer-text">
                  {result.answer.split('\n\n').map((p: string, i: number) => (
                    <p key={i}>
                      {p}{' '}
                      {result.citations[i] && (
                        <button
                          className="citation"
                          aria-label={'Open citation ' + (i + 1)}
                          onClick={() =>
                            setSelected(corpus.find((doc) => doc.id === result.citations[i]) ?? null)
                          }
                        >
                          [{i + 1}]
                        </button>
                      )}
                    </p>
                  ))}
                </div>
                <div className="answer-foot">
                  <span>
                    <FileText size={14} />
                    {result.citations.length} cited {result.citations.length === 1 ? 'source' : 'sources'}
                  </span>
                  <span>Extractive answer · {result.mode === 'okf' ? 'OKF checks on' : 'Basic RAG'}</span>
                </div>
                <div className="trace">
                  <div className="trace-heading">
                    <GitBranch size={15} />
                    <span>THE PATH TO THIS ANSWER</span>
                    <span className="trace-time">{result.elapsedMs} ms</span>
                  </div>
                  <div className="steps">
                    {result.steps.map((s, i) => (
                      <div className="step" key={s.name}>
                        <div className="step-track">
                          <span>
                            <Check size={13} />
                          </span>
                          {i < 2 && <i />}
                        </div>
                        <div>
                          <strong>{s.name}</strong>
                          <p>{s.detail}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                <button className="compare-button" onClick={() => setCompare(!compare)}>
                  <Layers3 size={16} />
                  {compare ? 'Hide comparison' : 'Compare with Basic RAG'}
                  <ChevronDown size={16} className={compare ? 'rotate' : ''} />
                </button>
              </section>
            </div>
            {basic && (
              <section className="comparison">
                <div>
                  <span className="eyebrow">BASELINE · TEXT ONLY</span>
                  <h3>What happens without the checks?</h3>
                  <p>{basic.answer}</p>
                </div>
                <div>
                  <span className="eyebrow">READ THE DIFFERENCE</span>
                  <p>
                    Both modes use the same files and text search. Our OKF-aware application additionally
                    checks metadata before selecting passages. It may decline to answer.
                  </p>
                  <small>
                    This is a controlled example, not a benchmark proving one approach is always better.
                  </small>
                </div>
              </section>
            )}
            <section className="evidence-section">
              <div className="evidence-heading">
                <div>
                  <h2>Open the evidence</h2>
                  <p>Relevance finds a source. Metadata helps you decide whether to use it.</p>
                </div>
                <span className="count-tag">{result.evidence.length} retrieved documents</span>
              </div>
              <div className="evidence-grid">
                {result.evidence.map((r) => (
                  <button
                    key={r.doc.id}
                    className={'evidence-card ' + (r.accepted ? 'accepted' : 'rejected')}
                    onClick={() => setSelected(r.doc)}
                  >
                    <div className="card-top">
                      <FileText size={19} />
                      <span className={'badge ' + (r.accepted ? 'mint' : 'muted')}>
                        {r.accepted ? 'Selected' : 'Not used'}
                      </span>
                    </div>
                    <h3>{r.doc.title}</h3>
                    <p>{r.doc.body.split('\n')[0]}</p>
                    <div className="source-signals">
                      <span className={r.status === 'deprecated' ? 'red-text' : ''}>{r.status}</span>
                      <span>{r.trust}</span>
                    </div>
                    <div className="card-reason">
                      {r.accepted ? <Check size={14} /> : <X size={14} />}
                      <span>{r.reason}</span>
                    </div>
                    <span className="inspect">
                      Inspect source <ArrowUpRight size={14} />
                    </span>
                  </button>
                ))}
              </div>
              {!result.evidence.length && (
                <div className="empty">
                  <Search size={24} />
                  <h3>No matching documents</h3>
                  <p>The bundle does not contain enough information for this question.</p>
                </div>
              )}
            </section>
          </>
        )}
        {tab === 'knowledge' && (
          <section className="knowledge-view">
            <div className="view-intro">
              <h2>Knowledge you can actually open.</h2>
              <p>Twelve policies. Plain Markdown. A visible history of what changed and what was reviewed.</p>
              <label className="search-field">
                <Search size={18} />
                <input
                  aria-label="Search knowledge"
                  placeholder="Search policies…"
                  value={filter}
                  onChange={(e) => setFilter(e.target.value)}
                />
              </label>
            </div>
            <div className="document-list">
              {corpus
                .filter((d) => (d.title + ' ' + d.body).toLowerCase().includes(filter.toLowerCase()))
                .map((d) => {
                  const s = signals(d);
                  return (
                    <button onClick={() => setSelected(d)} key={d.id}>
                      <FileText size={20} />
                      <div>
                        <strong>{d.title}</strong>
                        <span>{d.path}</span>
                      </div>
                      <span className={'badge ' + (s.eligible ? 'mint' : 'amber')}>{s.status}</span>
                      <span className="list-trust">{s.trust}</span>
                      <ChevronRight size={17} />
                    </button>
                  );
                })}
            </div>
          </section>
        )}
        {tab === 'evaluation' && (
          <section className="evaluation">
            <div className="eval-banner">
              <div>
                <span className="eyebrow">DETERMINISTIC CHECKS</span>
                <h2>
                  Test the behavior.
                  <br />
                  Show the results.
                </h2>
                <p>These checks run against the same engine used in this demo.</p>
              </div>
              <div className="eval-number">
                {evaluations.filter((c) => c.passed).length}
                <span>/{evaluations.length}</span>
                <p>scenario checks passed</p>
              </div>
            </div>
            <p className="eval-disclaimer">
              Checks cover expected source selection and abstention on a curated sample. They do not measure
              live-model correctness or production reliability.
            </p>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Question</th>
                    <th>Expected behavior</th>
                    <th>Result</th>
                  </tr>
                </thead>
                <tbody>
                  {evaluations.map((c, i) => (
                    <tr key={i}>
                      <td>
                        <button
                          onClick={() => {
                            setQuestion(c.question);
                            setMode('okf');
                            ask(c.question, 'okf');
                            setTab('lab');
                          }}
                        >
                          {c.question}
                        </button>
                      </td>
                      <td>
                        {c.abstained
                          ? 'Decline: insufficient eligible evidence'
                          : c.source?.replace('policies/', '')}
                      </td>
                      <td>
                        <span className={'badge ' + (c.passed ? 'mint' : 'amber')}>
                          {c.passed ? <Check size={13} /> : <X size={13} />} {c.passed ? 'Pass' : 'Fail'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
        {tab === 'about' && (
          <section className="about">
            <div className="concepts">
              <article>
                <span className="concept-symbol">
                  <Search />
                </span>
                <span className="eyebrow">THE METHOD</span>
                <h2>
                  RAG retrieves.
                  <br />
                  Then generates.
                </h2>
                <p>
                  Retrieval-Augmented Generation finds relevant information outside a model’s training data,
                  then supplies it as context for an answer.
                </p>
                <p>
                  In this hosted demo, extraction replaces model generation so you can inspect the behavior
                  without an API key.
                </p>
              </article>
              <article>
                <span className="concept-symbol">
                  <BookOpen />
                </span>
                <span className="eyebrow">THE FORMAT</span>
                <h2>
                  OKF packages
                  <br />
                  the knowledge.
                </h2>
                <p>
                  The Open Knowledge Format stores knowledge in Markdown with YAML frontmatter. Optional
                  metadata records sources, review events, freshness, and lifecycle.
                </p>
                <p>
                  It is not a search engine or a guarantee of accuracy. Our application decides how to use
                  these signals.
                </p>
              </article>
            </div>
            <div className="architecture">
              <h2>A small workflow, made visible.</h2>
              <div className="architecture-steps">
                {[
                  ['Retrieve', 'LangChain runnable + local keyword search'],
                  ['Check sources', 'OKF metadata + application answering rules'],
                  ['Answer or decline', 'LangGraph conditional branch'],
                ].map(([a, b]) => (
                  <div key={a}>
                    <GitBranch size={20} />
                    <strong>{a}</strong>
                    <p>{b}</p>
                  </div>
                ))}
              </div>
              <p>
                The downloadable code includes a Node.js API that runs this LangChain + LangGraph workflow,
                with an optional live model. The hosted site runs the shared deterministic engine in your
                browser. Evaluation time is fixed at 30 November 2026 for repeatable scenarios.
              </p>
            </div>
            <div className="rules">
              <h2>What our answering rules check</h2>
              <ul>
                <li>
                  Prefer stable policies; show drafts and deprecated files without using them to answer.
                </li>
                <li>
                  Follow a deprecated policy’s <code>superseded_by</code> link to its replacement.
                </li>
                <li>Use only reviews recorded after the last meaningful content change.</li>
                <li>Decline to use sources whose review date has passed or is malformed.</li>
                <li>
                  A missing freshness date means unknown, not fresh. A human review remains an advisory
                  signal.
                </li>
              </ul>
              <p>
                Unverified knowledge is still valid OKF. Requiring a current review for answers is a
                deliberate rule of this demo, not a validity requirement of the format.
              </p>
            </div>
            <div className="references">
              <h2>Go to the originals</h2>
              <a
                href="https://github.com/open-knowledge-format/open-knowledge-format/blob/main/SPEC.md"
                target="_blank"
                rel="noreferrer"
              >
                Open Knowledge Format v0.3 specification <ExternalLink size={16} />
              </a>
              <a
                href="https://docs.langchain.com/oss/javascript/langgraph/agentic-rag"
                target="_blank"
                rel="noreferrer"
              >
                LangGraph retrieval workflow documentation <ExternalLink size={16} />
              </a>
              <a
                href="https://cloud.google.com/blog/products/data-analytics/introducing-okf-v0-3"
                target="_blank"
                rel="noreferrer"
              >
                Google Cloud’s OKF v0.3 announcement <ExternalLink size={16} />
              </a>
            </div>
          </section>
        )}
        <footer>
          <div className="footer-brand">
            <Layers3 size={16} />
            knowwhy<span>.</span>
            <span className="footer-divider" /> A learning experiment by Chetan Patil
          </div>
          <span>Fictional data. Real questions about evidence.</span>
          <a href="/knowwhy-source.zip" download>
            Source & README <Download size={14} />
          </a>
        </footer>
      </main>
      {selected && sourceSignals && (
        <div className="modal-backdrop" onClick={() => setSelected(null)}>
          <section
            role="dialog"
            aria-modal="true"
            aria-label="Source details"
            className="source-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="panel-heading">
              <h2>
                <FileText size={19} /> Source inspection
              </h2>
              <button className="close" aria-label="Close source" autoFocus onClick={() => setSelected(null)}>
                <X />
              </button>
            </div>
            <h2>{selected.title}</h2>
            <p className="subtle">{selected.path} · Fictional demo policy</p>
            <div className="modal-signals">
              <span className="badge mint">{sourceSignals.trust}</span>
              <span className="badge muted">{sourceSignals.freshness}</span>
              <span className="badge muted">{sourceSignals.status}</span>
            </div>
            <p className="modal-explanation">
              Metadata describes this document’s history. It does not prove that its claims are true.
            </p>
            <pre tabIndex={0}>{selected.raw}</pre>
            <button
              className="primary"
              onClick={() => {
                const a = document.createElement('a');
                a.href = URL.createObjectURL(new Blob([selected.raw], { type: 'text/markdown' }));
                a.download = selected.path.split('/').pop();
                a.click();
                URL.revokeObjectURL(a.href);
              }}
            >
              Download Markdown <Download size={15} />
            </button>
          </section>
        </div>
      )}
    </>
  );
}
createRoot(document.getElementById('root')!).render(<App />);
