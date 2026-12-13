# 0007 Find Term

## Why

I can find where a term sits in the graph without reading every node.

## Measurement

matching terms marked

-

drawn terms that contain the typed text

## Requirements

1. Marks matching terms
   1. GIVEN Viewer types text in the Find box
      1. WHEN the graph is drawn
         1. THEN each drawn term that contains the text is marked
         2. THEN the other terms are dimmed
2. Ignores letter case
   1. GIVEN Viewer types text in another letter case
      1. WHEN the graph is drawn
         1. THEN the same terms are marked
3. Counts matches
   1. GIVEN Viewer typed text in the Find box
      1. WHEN the marks change
         1. THEN a note counts the matching terms among the drawn ones
4. No match
   1. GIVEN Viewer typed text that no drawn term contains
      1. WHEN the marks change
         1. THEN every term is dimmed
         2. THEN the note counts zero
5. Empty box
   1. GIVEN Viewer empties the Find box
      1. WHEN the marks change
         1. THEN no term is marked or dimmed
         2. THEN the note is empty
6. Follows the sliders
   1. GIVEN Viewer typed text in the Find box
      1. WHEN a slider redraws the graph
         1. THEN the marks follow the newly drawn terms
         2. THEN the note follows the newly drawn terms
