# 0008 Share Link

## Why

I can hand someone the view I see by copying the page's address.

## Measurement

view choices restored from the address

-

view choices the address holds

## Requirements

1. Filter in the address
   1. GIVEN Viewer changes the Show filter
      1. WHEN the graph rebuilds
         1. THEN the address hash names that filter
2. Repos in the address
   1. GIVEN Viewer unchecks a repo
      1. WHEN the address updates
         1. THEN the address hash names the unchecked repos
3. Find text in the address
   1. GIVEN Viewer types text in the Find box
      1. WHEN the address updates
         1. THEN the address hash holds that text
4. Opens a link
   1. GIVEN Viewer opens an address whose hash holds a view
      1. WHEN the graph loads
         1. THEN the filter matches the hash
         2. THEN the repo choice matches the hash
         3. THEN the Find text matches the hash
5. Default view
   1. GIVEN Viewer returns every choice to its default
      1. WHEN the graph rebuilds
         1. THEN the address has no hash
6. Link beats saved choice
   1. GIVEN Viewer saved a repo choice in that browser
      1. WHEN they open an address whose hash names other repos
         1. THEN the hash's choice shows
         2. THEN the saved choice is kept
7. Unknown filter
   1. GIVEN Viewer opens an address whose hash names an unknown filter
      1. WHEN the graph loads
         1. THEN the filter is Both
8. No token in the address
   1. GIVEN Viewer saved a token
      1. WHEN the address hash changes
         1. THEN the token is not in the address
