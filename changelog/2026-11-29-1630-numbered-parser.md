### 2026.11.29.1630

> The journey page reads numbered all-caps requirement docs.

- Feat: `parseDoc` reads top-level numbered items under `## Requirements` as acceptances, with the doc number and item number as the ID.
- Feat: nested GIVEN, WHEN and THEN items become the acceptance's steps, and a Removed item adds no acceptance.
- Feat: a doc with no heading takes its number from its file name.
- Chore: each step reduces to one key term, so `splitClause` gives way to `plain`.
- Test: the fixtures and requirement 0002 move to the numbered form.
