# Golden Set: guide for judges

Golden Set shows which support answers break when someone edits a help article. It builds a set of verified question and answer pairs from resolved Jira Service Management requests, ties each pair to the Confluence article it relies on, and when that article changes it tells you which answers are now likely wrong. It also gives you a CSV to re-test an AI agent in Rovo Agent Evaluations.

Demo video (4:33): https://youtu.be/zeoJLwKTp4s

Time needed: about 3 minutes to install, about 10 minutes to try everything with the demo data.

## What you need

- One Atlassian Cloud site with **Jira Service Management** and **Confluence**.
- A service project and a Confluence space you can use for testing. The demo data adds 6 help articles and 80 resolved requests, so please do not use a real project.
- If you make a new service project for this, create it in Jira (Projects > Create project). A project created through the REST API can end up without a service desk behind it, and then neither Queues nor Golden Set appear.
- You need to be a project administrator of that service project. To get demo customers on example.com addresses you also need to be a Jira admin; otherwise the demo requests are raised for the project's own customers (see "Demo data" below).
- Rovo is optional. Everything except the chat agent and Evaluations works without it.

## Install

1. Open the install link: [Install Golden Set](https://developer.atlassian.com/console/install/c4b582c2-566a-4180-9837-2917cd0f3d87?signature=AYABeNQ3%2BbBT9DRlZpYUfyVY5RIAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBj%2BxACBeGAYnGRvmWSX1q1QAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDMlW2qRDxUPdBDWGsgIBEIA767C9s5ZV8WsDMgDCFiE4ZHWhin46GkbMUzLxG8FodWBpNDkIQDEplsDaeIPGiIK%2Ffs1xrJlliC5j%2FIAAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgGffwoLXEJlAO%2FYyyLciml6AAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMN1AajZ2d%2FXIZrDMBAgEQgDuZLQAUMl38aEszBOGKWPLdJLwEwObJiZVHcDUUXA9lcUeuq91QZvGUgPjTtNJ9RCpYRjb5kX6cN%2BwofQAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAeCO%2B%2B4NhOlFZyuS1uS3ma4AAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAwMMIz7FcV0t1f9g0ICARCAO5pEulk3HIENlSS0UefX%2BAdnyvJ4vGh7RIcD4ktf9SmHB3%2Fv2krRCXzS0vBipkevz6LmUIBIi8bGiAPVAgAAAAAMAAAQAAAAAAAAAAAAAAAAAEm3u0AB9lHR3UepVtOavAP%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADJkn5CvzpO1v8QigXAZjxTcRY%2F7OM0Uo21ilQwJa9n16DqRXcAB57w%2Bj2IMQkWiXhtLFopy6etH31Fm6CxjMeRtZ98%3D&product=jira&product=confluence)
2. Pick your site and install Golden Set into **Jira**. On some sites the install dialog shows Confluence unticked: tick it there if you can.
3. Make sure **Confluence** is connected to the same installation. The link asks for both products; if Confluence is missing, open admin.atlassian.com, your site, **Connected apps > golden-set-app > Connections**, and press **Connect** next to Confluence. Jira and Confluence share one installation, and Rovo shows one Golden Set agent.

Confluence can show "Installing..." for up to 5 minutes after Jira is done. Keep the page open until it says "Installation successful".

If the page says "Installation failed" in Jira, wait a minute and try again. We saw this once on a fresh site; the second attempt worked.

## Try it in 10 minutes

1. In your service project, open **Queues** in the project sidebar and pick **Golden Set** at the bottom of the queue list. If you have just created the project, give Jira a minute or two to finish setting it up: until then the project may open on a plain issue list without Queues, and Golden Set may say you have no access. Reload and it appears.
2. **1. Which knowledge base do agents answer from?** Pick your test Confluence space and press **Save**. The list shows every team space you can read: on a new site Confluence makes spaces of the type "collaboration" or "knowledge base", and both are listed since 2.24.0.
3. **2. Build the golden set.** Press **Load demo data (Northwind Gear)**. It takes about 75 seconds; you can watch the counter. If it stops with "This Jira site has no resolutions", your site has none yet (a brand new site can be like this): add one, for example Done, in Jira settings > Work items > Resolutions and press Load again. It continues where it stopped. Then press **Scan resolved requests**. The first numbers can take about 30 seconds to appear, so press it once.
   You should see: 80 resolved requests read, 15 rejected (reasons listed below the pairs), 5 duplicates folded, 50 golden pairs across 6 articles.
4. Look at **4. Golden pairs**. Each answer comes from a resolved request and shows the article it relies on. Personal data never reaches the set: inside a sentence Golden Set writes [email], [phone] or [name] instead of an email address, a phone number or a name. The demo requests contain no personal data, so you will not see these placeholders in the demo set; `test/pii.test.js` shows the filter at work. Try the **Help article** filter, **Not golden**, and **Edit** on an answer.
5. In **3. Article changes** press **Make the demo edit**. Golden Set changes "within 30 days of delivery" to "within 14 days of delivery" in the demo article **Returns policy** and checks it at once. Or do it by hand: open the page in Confluence, change the sentence and publish. **Put it back to 30 days** undoes the demo edit. The edit takes about 10 seconds and shows no spinner while it runs; wait for the numbers. If the Golden Set frame opens blank the first time, reload the page.
6. Back in Golden Set, reload the page (or pick the article and press **Check now**). Section **3. Article changes** says that 12 golden answers depend on this page and 8 are likely outdated, shows the change "30 days -> 14 days" and a suggested new answer for each.
   Two answers get no suggestion and are marked **Needs a person**: the smartwatch that "arrived about three weeks ago" and the keyboard "delivered 25 days ago". With 30 days both customers were in time, with 14 they are not, so changing only the number would flip the verdict.
7. In Confluence, the line under the article title shows the Golden Set count: "Golden Set: 8 of 12 answers may be outdated". Look at it now. Then come back to Golden Set and rewrite the smartwatch answer with **Edit**: it moves to Re-check, and the Confluence line drops to "7 of 12".
8. Press **Download re-test CSV** if you want the dataset, then **Apply 6 suggested answers and accept edit** (8 outdated, minus the 2 that need a person). A green line confirms "6 answers updated"; section 3 goes back to "No article has changed", and the Confluence line now says "Golden Set: 12 answers depend on this page". **Put it back to 30 days** stays available, so you can run the edit again.

9. Optional, to see that the result is not tuned to one example: make a second edit by hand. Open the demo article **Delivery times** in Confluence, change "Orders over $75 ship free." to "Orders over $100 ship free." and publish. About half a minute later the line under the title says "Golden Set: 2 of 8 answers may be outdated". Without a site you get the same numbers from `node tools/demo.mjs --edit delivery`, or in the browser at https://dmitriytopka.github.io/golden-set/try/. Change the page back to $75 when you are done. The line under the title can keep showing "2 of 8" for a couple of minutes after that, while Golden Set in Jira already says "No article has changed"; it then goes back to "8 answers depend on this page" on its own. Note: **Remove demo data** only resets Returns policy.

### With Rovo (optional)

Rovo has to be turned on for your site, and on a standard trial site it often is not. If the top bar has no Rovo chat (only Ask AI for JQL), or the browser network log shows a 400 on `rovo/v1/credits/state`, the site has no Rovo: skip this part. Everything above works without it.

Do this before you remove the demo data: **Remove demo data** clears the golden set, and the agent then has nothing to report.

- Open Rovo chat, pick the **Golden Set** agent and ask: "Which golden answers did the last article edit break?", "Show the golden answers for Returns policy" or "Give me the re-test CSV for Returns policy". With the demo edit still open, ask "What did my edit to Returns policy break, and how do I fix it?": you get 6 draft answers, the 2 left to a person and why, and a 12-row CSV with the drafts to test in Evaluations before you accept. The agent only reads; it shows what you could see yourself in Jira.
- Golden Set is also an MCP server. In Rovo Studio, create or open a custom agent, press **Add tools** and pick **golden-set-app** in the list of connected apps: you get the same four read-only tools (list-article-impacts, get-article-pairs, get-retest-csv, draft-answer-fixes). To use them from an outside MCP client, a site admin first turns on external MCP exposure for Golden Set in Atlassian Administration: Apps > Sites > your site > Connected apps > golden-set-app, **Details** tab, scroll to **Tools** and press **Enable tools** next to "Expose tools to MCP-compatible apps" (it is Disabled after every install).; the endpoint is https://mcp.atlassian.com/forge/c4b582c2-566a-4180-9837-2917cd0f3d87. For third-party agents there is an open-source skill file, skills/golden-set/SKILL.md, that explains when to call each tool.
- In Rovo Studio, open your support agent, **Evaluation > Create dataset**, upload the CSV and run **Response accuracy**. In our run the same 12 questions scored 92% before the edit and 33% after it: the 8 answers that failed were exactly the 8 Golden Set had flagged. After we applied the suggestions the score went back up to 75%: the three answers still failing are the two marked Needs a person, until someone rewrites them, and a question the article never covered.

### When you are done

Press **Remove demo data** in section 2, then press it again when it says "Click again to delete the 80 demo requests". It takes about a minute, deletes the 80 demo requests, puts Returns policy back to 30 days and clears the golden set. The 6 help articles stay in Confluence (Golden Set has no right to delete pages); delete them there if you don't need them.

## Demo data

- Creates 6 help articles in the space you picked (or reuses pages with the same titles) and 80 requests in the service project, resolved with public agent replies.
- If you are a Jira admin, Golden Set raises the requests for three demo customers on example.com. Without that right it uses the project's own customers, and Jira Service Management emails them. That is why we ask for a test project.
- We wrote all demo text ourselves. It contains no real customer data.
- **Remove demo data** undoes it: the demo requests are deleted (you need the Delete issues permission in the project), Returns policy goes back to 30 days, and the golden set and the line in Confluence are cleared.

## Permissions, and why

| Scope | Why Golden Set needs it |
|---|---|
| read:servicedesk-request | read resolved requests, comments and satisfaction ratings |
| write:servicedesk-request, manage:servicedesk-customer | only for "Load demo data": raise demo requests and add demo customers |
| read:jira-work, write:jira-work | read status history and comment authors; demo data resolves and reopens requests |
| read:jira-user | check the project permissions of the person using the page |
| read:confluence-content.summary, read:page:confluence, read:space:confluence | read help articles and list spaces |
| write:page:confluence | save the count shown under an article (a page property, not the page text) and create demo articles |
| storage:app | keep the golden set inside the app's own Forge storage |

Golden Set has no external egress and runs no LLM of its own: selection, linking and the edit check are deterministic.

## Who sees what

- Changing anything (space, scan, demo data, Not golden, Edit, accepting edits) needs **Administer projects** in the service project.
- Reading the golden set needs **Browse projects** and access to the knowledge base space. People only see pairs for requests and pages they could open themselves.
- The line under a Confluence article shows only counts, never customer text.

## Known limits

- Golden Set works best when agents link the help article in their replies. It ties an answer without a link to an article by matching facts and marks it "by fact".
- It reads English best. The facts it compares are numbers, money, percentages and durations.
- Up to 50 pairs per project, re-test CSV files up to 100 rows (the Evaluations limit).
- Golden Set checks an article as soon as it is published in Confluence, and again every five minutes and each time an administrator opens the page.
