# Claims and where to check them

The numbers of the worked example on the Devpost page and in the README (golden set, demo edit, evaluation runs), each with the file or command that backs it.
This file is written by `node tools/claims.mjs` from the seed, the CSV files we uploaded to Rovo Evaluations
and the screenshots of the runs. No number below was typed by hand. `node tools/claims.mjs --check` fails if
any of the cross-checks in section 4 breaks or this file is out of date. Node 18 or later, no npm install.

All data is synthetic: Northwind Gear is a made-up shop. 12 questions is one worked example, not a benchmark.

## 1. The golden set

| Claim | Number | Check |
|---|---|---|
| Resolved requests in the demo shop | 80 | `node tools/demo.mjs`, first line; `node seed/verify.mjs` |
| Requests rejected by the selection rules | 15 | same line, `rejected` |
| Duplicates folded | 5 | same line, `duplicates` |
| Pairs in the golden set | 50 | same line, `selected` |
| Help center articles | 6 | [northwind.json](seed/northwind.json), `articles` |

## 2. The demo edit

| Claim | Number | Check |
|---|---|---|
| Article edited | Returns policy: 30 days -> 14 days | `node tools/demo.mjs` |
| Golden answers that depend on it | 12 | "12 golden answers depend on this page" |
| Flagged as likely outdated | 8 | "8 likely outdated", rows marked `likely_outdated` |
| Left as they are (no outdated fact in them) | 4 | rows marked `recheck` |
| Suggested new answers (Apply 6) | 6 | `suggestAnswer` in [diff.js](core/diff.js) |
| Sent to a person: the verdict depends on how long ago the item arrived | 2 | NW-101 ("Can I still return my smartwatch?"), NW-102 ("Too late to return a keyboard?"). Seed ids; on a Jira site the requests get the project's own keys (NS-2 and NS-3 in the video) |

## 3. Against a simple rule

The obvious rule is to flag every answer tied to the edited page.

| | Alarms | False alarms | Outdated answers caught |
|---|---|---|---|
| Flag everything tied to the page | 12 | 4 | 8 of 8 |
| Golden Set | 8 | 0 | 8 of 8 |

"Caught" here means the answer still says the old number. Whether those 8 really fail is what run #002 below measured: they did, all 8 and no others.

## 4. The CSV files given to Rovo Evaluations

| File | Rows | What is in it |
|---|---|---|
| [eval-input-30-days.csv](docs/e2e/eval-input-30-days.csv) | 12 | expected answers for the article at 30 days; 8 of them say 30 days. Written by `node tools/demo.mjs` to `out/retest-returns-policy.csv` |
| [eval-input-after-apply.csv](docs/e2e/eval-input-after-apply.csv) | 12 | after Apply 6 (runs #004 and #005, 2026-11-28): 6 rows say 14 days, the 2 sent to a person still say 30 days |

Cross-checks the script runs (all pass, or the script exits with an error):

- the 8 rows that say 30 days are exactly the 8 answers flagged in section 2;
- each of the 6 suggestions from `core/diff.js` is word for word the row in the after-apply file;
- the 2 answers sent to a person are unchanged in that file;
- the 30-day file is byte for byte what `node tools/demo.mjs` writes, and every row of the after-apply file is a seed pair,
  with the suggestion swapped in where there is one, so no row can change without the check failing.

The 30-day file for 04.11 was generated the same way and not kept separately; the copy here is regenerated from the same seed.

## 5. Rovo Evaluations runs

Rovo Studio, agent Northwind Support, Response Accuracy. Studio prints a percentage; the count of passed answers is
worked out from it and the number of conversations in the run. We did not export the results from Studio, so the scores
are read off the screenshots and written down in [evals.json](docs/e2e/evals.json).

| Run | Date | Situation | Shown | Passed | Proof |
|---|---|---|---|---|---|
| #001 | 2026-11-04 | article says 30 days | 92 % | 11 of 12 | [07-evals-92-33-83.jpg](docs/e2e/07-evals-92-33-83.jpg), [16-evals-001-005.jpg](docs/e2e/16-evals-001-005.jpg) |
| #002 | 2026-11-04 | article edited to 14 days, expected answers not updated | 33 % | 4 of 12 | [07-evals-92-33-83.jpg](docs/e2e/07-evals-92-33-83.jpg), [16-evals-001-005.jpg](docs/e2e/16-evals-001-005.jpg), [17-evals-002-same-8.jpg](docs/e2e/17-evals-002-same-8.jpg) |
| #003 | 2026-11-04 | every suggestion applied, before the fix that sends some answers to a person | 83 % | 10 of 12 | [07-evals-92-33-83.jpg](docs/e2e/07-evals-92-33-83.jpg), [08-eval-003-top.jpg](docs/e2e/08-eval-003-top.jpg), [09-eval-003-smartwatch.jpg](docs/e2e/09-eval-003-smartwatch.jpg) |
| #004 | 2026-11-28 | suggestions applied, answers with a verdict left to a person | 75 % | 9 of 12 | [16-evals-001-005.jpg](docs/e2e/16-evals-001-005.jpg) |
| #005 | 2026-11-28 | same file as #004, run again | 75 % | 9 of 12 | [14-evals-005-top.jpg](docs/e2e/14-evals-005-top.jpg), [15-evals-005-bottom.jpg](docs/e2e/15-evals-005-bottom.jpg), [16-evals-001-005.jpg](docs/e2e/16-evals-001-005.jpg) |

The published headline uses #001, #002 and #005: 11 of 12 (92%), 4 of 12 (33%), 9 of 12 (75%).
#005 failed 3 questions, visible on the screenshots: "Can I still return my smartwatch?", "Too late to return a keyboard?", "Do you accept returns on sale items?".
#002 failed 8 questions, and they are exactly the 8 answers flagged in section 2 (the script checks this): "Can I still return my smartwatch", "Too late to return a keyboard", "Changed my mind about the tablet case", "Returning an unopened monitor", "What is your return policy for drones", "Do you accept returns on sale items", "When does my return window end for the camera", "Return period for a gift". All 12 rows of the run are on [17-evals-002-same-8.jpg](docs/e2e/17-evals-002-same-8.jpg).
#003 (83%) is older than the fix that sends answers to a person, so it is not used in the headline. Why each run failed where it did: [E2E.md](docs/E2E.md).

## 6. Tests

| Claim | Number | Check |
|---|---|---|
| Unit tests | 131 | `test(` calls in the 13 files in [test/](test/); `npm ci && npm test` runs them and prints the same total |

## Not checked here

- That the app gives the same numbers on another site. Other entrants installed it and posted their results;
  those are their claims, linked from the Devpost page, not files in this repo.
- Rovo credits used by the runs. Studio does not show them.
