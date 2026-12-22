# SpendTag

An NLP model and web demo that reads SMS and bank transaction descriptions
and tags them as **Food, Travel, Bills, Shopping, Entertainment, Income or
Transfers**.

The whole pipeline is plain TypeScript, with no machine-learning library:

1. **Text preprocessing** (`src/nlp/preprocess.ts`): lowercase, remove URLs,
   amounts, dates, times and reference numbers, expand bank shorthand (`dr` →
   debit, `wdl` → withdrawal), light plural stemming, and drop filler words
   such as `Avl Bal`, `Ref`, `account` and `card`.
2. **TF-IDF** (`src/nlp/tfidf.ts`): word unigrams and bigrams, sublinear term
   frequency, smoothed inverse document frequency, L2 normalisation.
3. **Classifiers**: Multinomial Naive Bayes with Laplace smoothing
   (`src/nlp/naiveBayes.ts`) and multinomial Logistic Regression with softmax
   and L2 regularisation (`src/nlp/logisticRegression.ts`). Both read the same
   vectors. 5-fold cross-validation on the training split picks the smoothing
   and regularisation settings; the model with the higher cross-validation
   macro F1 is selected and then scored once on the held-out test split.
4. **Explanation** (`src/nlp/classifier.ts`): each prediction lists the
   strongest positive terms for the winning tag, the cleaned tokens and the
   probability for every category.

## Current model

Numbers from `bun run train` (325 training messages, 70 held-out test
messages, 627 TF-IDF features, 538 unigram words):

| Model               | Test accuracy | Test macro F1 | CV macro F1 |
| ------------------- | ------------- | ------------- | ----------- |
| Naive Bayes         | 100.0%        | 100.0%        | 84.8%       |
| Logistic Regression | 98.6%         | 98.6%         | 83.7%       |

Naive Bayes is selected. The dataset is synthetic and the test split is small
and close in style to the training data, so the cross-validation score is the
more cautious estimate.

## Run it

```sh
bun install
bun run dev        # http://localhost:5173
bun run train      # retrain and rewrite src/nlp/model.json
bun run typecheck
bun test
bun run build      # dist/client (assets) + dist/portfolio/index.js (Worker)
```

## API

The Worker exposes the same model. Requests go to `/api/classify`:

```sh
curl -X POST http://localhost:5173/api/classify \
  -H 'content-type: application/json' \
  -d '{"text":"Rs 450 debited to SWIGGY via UPI"}'
```

Send one message with `text` (1 to 500 characters), or up to 50 messages with
`messages`. Add `"model": "naiveBayes"` or `"model": "logisticRegression"` to
pick a classifier. The response lists `category`, `confidence`,
`probabilities`, `signals`, and `tokens` for each message. `GET /api/model`
returns the selected model, metrics, categories and training metadata. Bad
input returns a 4xx response with an `error` string. The body limit is 64 KB.

## Files

- `src/nlp/` — preprocessing, TF-IDF, the two classifiers, metrics, dataset,
  training code, the trained `model.json`, and the runtime classifier.
- `src/worker/index.ts` — Hono Worker with `/api/classify`, `/api/model` and
  `/api/health`.
- `src/app/` — one-page UI: live single/batch classifier, category list, live
  pipeline trace, model card with confusion matrix and API example.
- `scripts/train.ts` — trains both models, prints the report, writes
  `src/nlp/model.json` (deterministic; same output every run).
- `tests/` — API tests (JSON errors, size limit) and NLP tests (preprocessing,
  TF-IDF, held-out accuracy, both classifiers, classify API).

## Notes

- The dataset in `src/nlp/dataset.ts` is synthetic, modelled on Indian and US
  bank alerts. For production, replace it with real labelled messages, run
  `bun run train`, and check the metrics printed by the script.
- The UI runs the classifier in the browser from the bundled model. No message
  leaves the page.
- Retraining needs no Python environment: it takes about five seconds in Bun.
