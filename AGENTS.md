# KnowWhy

KnowWhy is a small RAG demo that compares basic retrieval with evidence selection using Open Knowledge Format (OKF) metadata. Start with README.md for setup and architecture.

## Develop and verify

- Run `npm ci` to install dependencies, `npm test` to run the evaluation and regression tests, and `npm run build` to build the static demo. The build requires `zip`.
- Run `npm run dev` for the browser demo and `npm run api` for the separate LangGraph API. Both work without an API key through passage extraction. The API supports optional live generation with `OPENAI_API_KEY` set server-side.
- When editing the sample Markdown policies, regenerate the browser corpus with `node scripts/corpus.mjs`. Keep evaluation cases aligned with the knowledge files.
- Keep evidence quotes, citations, eligibility decisions, and the workflow visible. Keep unanswered cases in the evaluation. Report observed evaluation results and distinguish citation ID validation from semantic support.

## Next milestone

Evaluate retrieval on paraphrased questions and questions outside the corpus before changing the retrieval strategy. Track source selection and abstention for both modes, then compare any retrieval change against the existing baseline.
