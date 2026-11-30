# KnowWhy — Evidence before answers

An interactive experiment in RAG and Open Knowledge Format (OKF): what happens when a relevant document is no longer a current policy?

Built by Chetan Patil. All store policies, sources, reviewers, amounts, and dates are fictional.

## Try the experiment

[Open the hosted demo](https://knowwhy-rag-chetan.breathtakingtangerine33.chatgpt.site)

The initial Site is private to its owner. Public visitors will need access enabled before this link can be shared on LinkedIn.

Ask **“Can I return headphones after opening the box?”** Compare Basic RAG with RAG + OKF checks. Inspect the Markdown evidence, try an overdue policy, and open Evaluation to inspect the scenario results.

The hosted site runs deterministic text retrieval and passage extraction in the browser. It does **not** call a live LLM, use embeddings, or run LangGraph in the browser. It is not a recording. The Node.js API included here runs the same retrieval/check logic in a real LangChain Runnable + LangGraph workflow; supplying an API key enables model generation locally.

## Why RAG and OKF?

RAG retrieves external information and uses it as context for generation. OKF is a portable knowledge format: Markdown documents with YAML frontmatter. It can represent a document’s sources, lifecycle, review events, and freshness. It does not perform retrieval or guarantee factual correctness.

Our comparison keeps the corpus and text search the same, then changes source-selection behavior. It demonstrates the effect of these application rules, not an inherent accuracy advantage of a file format.

## Run locally

Requires Node.js 22+ and npm. From the repository root:

```sh
npm ci
npm test
npm run dev
```

Open the URL printed by Vite. The browser demo is self-contained and does not need an API key. Build the hosted version and source download with `npm run build` (requires the `zip` utility).

Run the separate local API in another terminal:

```sh
npm run api
```

```sh
curl http://127.0.0.1:3001/api/ask \
  -H 'Content-Type: application/json' \
  -d '{"question":"Can I return opened headphones?","mode":"okf"}'
```

On Windows PowerShell, use `Invoke-RestMethod` or `curl.exe`. The API is bound to localhost and is separate from the hosted browser demo; the frontend deliberately does not call it.

### Optional live generation

Set `OPENAI_API_KEY` in your terminal environment, optionally set `OPENAI_MODEL`, then run `npm run api`. This may incur provider charges. The app never calls a paid model unless a key is supplied. `.env.example` documents the variables; `.env` files are not automatically loaded. Never put keys in browser code or commit them.

The API supplies only eligible excerpts to the model and checks output shape and citation IDs. Citation-ID validation is **not** semantic entailment verification. Unsupported model claims remain possible. Live-model quality is not covered by the deterministic evaluation.

## Architecture

```mermaid
flowchart TD
  Q[Question] --> R[Retrieve text matches]
  K[OKF Markdown bundle] --> R
  R --> C[Check source metadata]
  C -->|Eligible evidence| A[Extract or generate answer]
  C -->|No eligible evidence| D[Decline to answer]
```

| Component | Implementation |
| --- | --- |
| Frontend | React + TypeScript + Vite |
| Knowledge | 12 fictional policy concepts in `knowledge/policies/` |
| Parsing | YAML 1.2 via `yaml`; build-time corpus export |
| Retrieval | Deterministic normalized keyword overlap, minimum 60% query-token coverage |
| LangChain | `RunnableLambda` wraps retrieval in the local API |
| LangGraph | Retrieve → check sources → conditional answer/decline |
| Model | Optional ChatOpenAI integration in local API |
| Evaluation | 15 curated scenarios plus metadata and graph tests |

## Answering rules and scope

- Both modes retrieve at most five text matches. Basic mode ignores metadata and selects at most two excerpts.
- Checked mode uses stable concepts with a current verification and no known overdue/malformed freshness date. Requiring verification is an **application policy**, not an OKF validity rule.
- A review predating `generated.at` does not confer current trust. Current human and nonhuman verification events map to the OKF trust tiers.
- `stale_after` alone determines expiry. Missing freshness is shown as unknown and is not silently called fresh.
- A deprecated concept can point to its replacement using `superseded_by`. This demo follows one replacement hop, supporting root-relative and simple relative paths.
- No eligible evidence means an extractive decline. The hosted answer is a passage, not an AI paraphrase.
- The example fixes the evaluation clock at **30 November 2026**, keeping expiry scenarios reproducible.
- The corpus loader is for this known sample bundle, not a full OKF v0.3 validator or general-purpose bundle consumer. Reference material without a type is skipped as a concept.

## Evaluation

Run `npm test` for reproducible checks. The website’s Evaluation tab executes the 15 scenario checks using the same browser engine. Tests check expected source inclusion, source eligibility, metadata edge cases, and LangGraph answer/decline branches.

These are curated behavior checks, not an independent benchmark. Lexical retrieval can miss paraphrases and can select tangential information when words overlap. Extraction can still contain conflicting statements. Human-reviewed metadata is self-reported demonstration data, not cryptographic verification.

### Retrieval baseline

Run `node scripts/evaluate-retrieval.mjs` to compare both modes on six answerable paraphrases and six questions the policies do not cover. The script prints each question, the expected source or abstention, and the observed result.

| Mode | Expected source cited | Correct abstention |
| --- | ---: | ---: |
| Basic RAG | 0/6 | 5/6 |
| OKF-aware RAG | 0/6 | 5/6 |

Both modes missed the six paraphrased questions. Both also cited the general cancellation policy for a question about cancelling only one item, which the policy does not address. The modes share lexical retrieval, and the OKF check accepts the current, reviewed cancellation policy even though the passage does not answer that specific question. Source citation measures whether the expected policy appeared among the citations. It does not measure whether an answer is fully supported.

## Repository map

- `src/`: interactive evidence lab, knowledge explorer, evaluations, explanations.
- `knowledge/`: inspectable OKF sample files; JSON syntax inside frontmatter is valid YAML 1.2.
- `core/engine.mjs`: shared deterministic retrieval and metadata rules.
- `core/graph.mjs`: LangChain + LangGraph workflow for the API.
- `server/index.mjs`: optional local model endpoint; no request logging or persistence.
- `tests/`: scenario expectations and edge cases.
- `scripts/corpus.mjs`: regenerate `src/corpus.json` after editing the bundle.
- `scripts/export-source.mjs`: include source ZIP and README in hosted output.

## References

- [Open Knowledge Format v0.3 specification](https://github.com/open-knowledge-format/open-knowledge-format/blob/main/SPEC.md)
- [Google Cloud: OKF v0.3](https://cloud.google.com/blog/products/data-analytics/introducing-okf-v0-3)
- [LangGraph custom retrieval agent](https://docs.langchain.com/oss/javascript/langgraph/agentic-rag)

## Next experiments

Use embeddings and a reranker; compare retrieval changes against the paraphrase and abstention baseline; detect contradictory excerpts; add a live-model UI through a protected backend; measure answer support and latency separately. These are future extensions, not implemented capabilities.

MIT licensed. Independent educational project; not affiliated with Google or LangChain.
