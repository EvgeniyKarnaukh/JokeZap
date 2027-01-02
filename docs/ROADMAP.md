# JokeZap roadmap

Order matters more than dates. A stage ends when its exit condition is met. Task details: `docs/agents/BACKLOG.md`.

| Stage | Work | Exit condition |
| --- | --- | --- |
| 1. Control | Audit, rules, backlog; automatic checks (JZ-001) | Every pull request is checked automatically and `main` is green |
| 2. Joke first | First screen (JZ-002); correct 404 and error pages (JZ-003); titles and addresses (JZ-004); daily and dark jokes (JZ-005) | A first-time phone visitor sees a joke at once; every page has a sensible title and status |
| 3. Running the site | Admin search (JZ-006); import (JZ-007); small corrections (JZ-008); sessions (JZ-009); production check (JZ-013); the queue with a day to cancel (JZ-018); one rating for every joke (JZ-017) | The administrator runs the site without SQL; publishing runs unattended for seven days |
| 4. Ready to be found | Analytics (JZ-010); SEO consistency (JZ-011); security headers (JZ-012); speed (JZ-015) | Search Console and analytics verified; no critical or high defects |
| 5. Release | Opening collection published; full production test; decision on email (JZ-014) | Every release condition in `docs/PRODUCT.md` has evidence |
| 6. Growth | First real readers, feedback, search data, better search (JZ-016), more sharing and reasons to return | Decisions come from real reader data |
| 7. Scale | Languages, apps, channels, API, monetisation | Each is a separate founder decision |

Content runs alongside stages 2–4, because admin tools and production checks do not depend on it.
Three jokes a day start once about 60 jokes are queued. Claude and Codex jokes join the queue after JZ-018. The opening collection size is still to be confirmed.
