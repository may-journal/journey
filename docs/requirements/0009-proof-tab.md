# 0009 Proof Tab

## Why

I can see which promises the org's last test run proved, and where the broken ones sit in the journey.

## Measurement

promises judged by a Fitness suite run from the last seven days

-

promises in the fetched docs

## Requirements

1. Proof tab
   1. GIVEN Viewer has the journey loaded
      1. WHEN they look above the graph
         1. THEN a Proof tab sits beside Graph
         2. THEN it shows a count of unproven promises
2. Proven total
   1. GIVEN Viewer opens the Proof tab
      1. WHEN it shows
         1. THEN it states how many promises are proven
         2. THEN each repo has a tile with its count
         3. THEN each repo has a tile with its bar
3. Red links
   1. GIVEN Viewer has a promise whose test failed
   2. GIVEN a promise whose test was skipped
   3. GIVEN a promise that has no test
      1. WHEN the graph draws
         1. THEN each link carrying that promise is red
4. Unproven table
   1. GIVEN Viewer opens the Proof tab
   2. GIVEN some shown promises are not proven
      1. WHEN the table shows
         1. THEN it lists each one with its key terms
         2. THEN it gives why each is unproven
5. Newest run
   1. GIVEN Viewer has a token that reads the repos' workflow runs
      1. WHEN the page loads
         1. THEN it judges each promise by its repo's newest Fitness suite run from the last seven days
         2. THEN it counts that run only once its tests ran
