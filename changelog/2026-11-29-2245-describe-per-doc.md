### 2026.11.29.2245

> Each requirement test file wraps its tests in one describe titled with its doc, as the newest `requirements` check expects.

- Test: wrap every test of a file in `describe('NNNN <doc title>')`, with no change to the tests.
- Test: every test name and ID stays as it was.
- Test: the requirements check passes with its newest release.
