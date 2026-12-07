# E4 end-to-end run, 04.11.2026

Site: one-atlas-kzrl.atlassian.net (demo site, synthetic Northwind data only).
Agent under test: Northwind Support v1 (Rovo Studio agent). Judge: Rovo Evaluations, Response Accuracy.
Article: Returns policy (page 3571713), 12 golden pairs rely on it.

## What happened, step by step

| # | Step | Result | Status |
|---|------|--------|--------|
| 1 | Build the golden set from 80 resolved requests | 15 rejected, 5 duplicates folded, 50 pairs across 6 articles | ✅ |
| 2 | Re-test CSV for Returns policy, article says 30 days | Evals #001: 92% (11 of 12) | ✅ |
| 3 | Edit the article: 30 days -> 14 days | The five minute check found it in 4.5 min; on-open check finds it at once | ✅ |
| 4 | Golden Set screen | "12 golden answers depend on this page, 8 likely outdated", suggested answers for all 8 | ✅ |
| 5 | Byline under the article in Confluence | "Golden Set: 8 of 12 answers may be outdated" | ✅ |
| 6 | Rovo agent "Golden Set", question "Which golden answers did the last article edit break?" | Named the article, the change 30 -> 14 and the 8 answers with suggestions | ✅ |
| 7 | Same 30-day CSV re-run after the edit | Evals #002: 33% (4 of 12). The 8 failures are exactly the 8 answers Golden Set flagged: [17-evals-002-same-8.jpg](e2e/17-evals-002-same-8.jpg) shows all 12 rows | ✅ |
| 8 | Apply 8 suggested answers and accept the edit, download CSV for Returns policy | 12 rows, expected answers now say 14 days, file passes tools/check-csv.mjs | ✅ |
| 9 | Re-run with the updated answers | Evals #003: 83% (10 of 12) | ✅ with two findings below |
| 10 | Put the demo back: article 14 -> 30, on-open check, apply | Edit found (version 6 to 7), 8 suggestions applied, "No article has changed" | ✅ |
| 11 | 28.11, after the GST-1 fix (development 2.39.0): edit 30 -> 14, apply 6 suggestions, 2 left to a person, download CSV | 12 rows, NS-2 and NS-3 keep the 30-day expected answer | ✅ |
| 12 | Re-run with that CSV, twice | Evals #004: 75% (9 of 12), #005: 75% (9 of 12). Failed: NS-2 and NS-3 (the agent said "too late", which is right for 14 days; the expected answers wait for a person) and NS-8 (sale items, not in the article) | ✅ (docs/e2e/14-, 15-, 16-) |
| 13 | Put the demo back: 14 -> 30, apply 6 suggestions | "No article has changed" | ✅ |

The headline numbers: 92% before the edit, 33% after it, 75% after applying the suggestions (83% in #003 was before the keyboard fix: its number swap hid a flipped verdict).
Golden Set predicted which 8 answers would break before any evaluation was run, and #002 failed exactly those 8 and no others (all 12 rows: [17-evals-002-same-8.jpg](e2e/17-evals-002-same-8.jpg)).

## The two failures in #003, and what they mean

1. **NS-2 smartwatch, a real Golden Set bug.** Question: "It arrived about three weeks ago, can I still return it?"
   The original answer was "You have 30 days from delivery to return it, so you are still in time."
   The suggestion swapped the number only: "You have 14 days ... so you are still in time". Three weeks is more
   than 14 days, so the verdict flipped and the suggestion became wrong. The agent answered correctly (passes to a
   human), the judge marked it as failed against our wrong expected answer.
   Cause: `suggestFix` in core/diff.js replaces numbers but cannot tell when the rest of the answer is a verdict
   that depends on the number. Proposed fix (E5): when the question has an elapsed time ("three weeks ago",
   "25 days ago", "last month") and the answer has a verdict ("still in time", "too late", "you can still"),
   give no suggestion and mark the pair "needs a human look" instead. Apply then skips it.
   **Fixed the same day (7b7fdf1):** core/diff.js `suggestAnswer`. Checked on the live site with the article at 14 days:
   NS-2 shows "Needs a person", the button reads "Apply 7 suggested answers", the Rovo agent says a person should
   rewrite NS-2 (docs/e2e/11-ns2-needs-a-person.png, 12-rovo-ns2-note.jpg). The other 7 suggestions are unchanged.
   Conditional answers like NS-6 ("If it arrived less than 30 days ago you can still return it") keep their suggestion.
   **Found by an outside tester on 28.11 (GST-1, NS-3 here):** "Too late to return a keyboard? Delivered 25 days ago" with the reply
   "Not too late. The return window is 30 days from delivery." The expected answer keeps only sentences with facts, so
   "Not too late." was cut and the verdict check saw no verdict. Fix: the check also reads the agent reply until an admin
   rewrites the answer. Checked on the development installation 2.39.0 with the article at 14 days: NS-2 and NS-3 both show
   "Needs a person", counts unchanged at 12 and 8 (docs/e2e/13-ns3-needs-a-person-dev.png).
2. **NS-8 sale items, a knowledge base gap, not a Golden Set bug.** The expected answer ("sale items have the same
   return window") came from a human agent's resolved request. The Returns policy article never mentions sale items,
   so the Rovo agent correctly said it could not confirm and passed the request on. Golden Set could surface this
   later as "answer not backed by the article".

## Evidence

Screenshots in docs/e2e/:
- 03-impact-suggestions.jpg: impact block with the 8 suggested answers (14 days)
- 05-after-accept.jpg: after Apply, "No article has changed since the golden set was built"
- 06-filter-returns-policy.jpg: pairs filtered to Returns policy (12), "Download CSV for Returns policy"
- 07-evals-92-33-83.jpg: the three evaluation runs side by side
- 08-eval-003-top.jpg, 09-eval-003-smartwatch.jpg: #003 details, both failures visible
- 10-revert-14-to-30.jpg: the edit back to 30 days found on page open

Runs #001 and #002 and the Rovo agent answer were checked live earlier the same day; their screenshots are not
in this folder and will be taken again for the video in E6.

## Security fix from the same day

An automated review found that the Rovo actions checked only Jira browse permission, while the Golden Set page also
checks access to the knowledge base space and per-page restrictions. Both now use one gate, src/access.js
(readerAccess, readableImpacts, canReadPage, visibleKeys), so the agent never says more than the page would.

## Not verified

- How many Rovo credits the three evaluation runs used. Studio does not show it on the evaluation page.
- The app with the rovo:agent module on the second site (gs-judge-test). Gate item 8 still open.

## MCP check (06.11.2026)

Site one-atlas-kzrl, development installation 2.26.0. Atlassian Administration > Connected apps > golden-set-app > Tools: "Expose tools to MCP-compatible apps" switched to Enabled. MCP Inspector 2.14.0 connected to https://mcp.atlassian.com/forge/c4b582c2-566a-4180-9837-2917cd0f3d87 (Streamable HTTP, protocol 2025-03-26) after the Atlassian OAuth consent.

| Call | Result |
|---|---|
| tools/list | 3 tools: list-article-impacts, get-article-pairs, get-retest-csv (suffix _development), all read-only |
| list-article-impacts | "No help article has changed since the golden set was built" (the article was at 30 days) |
| get-article-pairs, Returns policy | 12 golden pairs, project NS, 0 email addresses |
| get-retest-csv, Returns policy | 12 rows, prompt and expected_response columns |

Without a token the endpoint answers 401 with a pointer to the OAuth metadata.

## Demo data load time (09.11.2026)

Requests are now created four at a time. On a fresh service project made from the IT service management template, Load demo data finished in 65 to 75 seconds (it took about 6 minutes before). Scan after it: 80 resolved requests read, 15 rejected, 5 duplicates folded, 50 golden pairs across 6 articles, the same numbers as before. All 80 requests ended in the resolved status.

The same run found a bug the old code shared: that template offers "Cancel request" next to "Resolve this issue", and the loader picked the first done transition, so every request ended Canceled and the reopened examples could not be reopened. The loader now prefers a resolving transition and never picks cancel or decline while another one leads to done.

## A brand new site, version 2.26.0 (07.12.2026)

A free Cloud Developer Bundle site, made the same day, with no resolutions and no Confluence space except the personal one. Installed from the judge link in JUDGES.md: the dialog showed Confluence unticked, we ticked it, both products installed on the first try.

- Golden Set opened with an empty space list and the line "No Confluence spaces you can read were found. Create a space in Confluence (or ask for access to one), then reload this page." After we created a space it was in the list.
- Load demo data stopped with "This Jira site has no resolutions, so a request cannot be resolved. Add one (for example "Done") in Jira settings > Work items > Resolutions, then press Load demo data again." We added Done, pressed Load again, and it finished in about 70 seconds.
- Scan: 80 read, 15 rejected, 5 duplicates folded, 50 golden pairs across 6 articles, in about 35 seconds, with the button saying what it was doing.
- Make the demo edit: 12 answers depend on Returns policy, 8 likely outdated, 2 marked Needs a person (here GT-3 smartwatch and GT-4 keyboard). Apply 6 suggested answers: "edit accepted, 6 answers updated".
- Not checked on this site: Rovo. The site showed no Rovo entry, so the agent was checked on our other test site instead (docs/e2e/18-agent-draft-fixes.jpg).
