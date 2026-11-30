# 0002 Key Terms

## Why

I can see which actors, actions and outcomes repos share, since each clause shrinks to a single comparable word.

## Measurement

steps that give a key term

-

steps in the fetched docs

## Requirements

1. Reads a doc
   1. GIVEN Viewer has a numbered requirement doc
   2. GIVEN a Removed item among its acceptances
      1. WHEN the page reads it
         1. THEN each acceptance ID joins the doc number to the item number with a dot
         2. THEN each acceptance keeps its name
         3. THEN its steps stay with it
         4. THEN a Removed item adds no acceptance
2. Cleans a step
   1. GIVEN Viewer has a step with a code span
   2. GIVEN a step with extra spaces
      1. WHEN the page cleans it
         1. THEN code spans drop out
         2. THEN extra spaces collapse
3. Key term of a condition or result
   1. GIVEN Viewer has a condition or result clause
      1. WHEN the page reduces it
         1. THEN its key term is the first word left after filler words
         2. THEN its key term skips pronouns
         3. THEN it is kept as not-<term> after a "not"
4. Key term of an action
   1. GIVEN Viewer has an action clause
      1. WHEN the page reduces it
         1. THEN its key term is the action verb
         2. THEN past a leading "the noun"
5. Front matter and heading
   1. GIVEN Viewer has a requirement doc with front matter
   2. GIVEN a doc with no heading
      1. WHEN the page reads it
         1. THEN front matter adds no acceptance
         2. THEN no heading means its path
         3. THEN a numbered list outside Requirements adds no acceptance
6. Plural term joins its singular
   1. GIVEN Viewer has docs that write one term in the singular
   2. GIVEN the same term written in the plural
      1. WHEN the page builds the graph
         1. THEN the plural joins its singular as one node
         2. THEN a plural seen alone stays as written
