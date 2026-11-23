# journey

One live user journey drawn from every may-journal repo's requirements.

## The page

GitHub Pages serves this repo's main branch as it is, with no build or schedule. Open the page and paste a fine-grained, read-only Contents token. The page fetches each repo's `docs/requirements/*.md`, reduces every GIVEN, WHEN and THEN step to a key term, and draws one Mermaid graph. The token and the repo choice stay in that browser's local storage, and nothing else is stored.

Given key terms name the actor or state, When terms the action, and Then terms the outcome. Each is the first word left after filler words and pronouns, kept as `not-<term>` after a "not". A WHEN step skips a leading "the noun" first, to reach its verb.

## Actor groups

The Show filter picks App users, Developers or Both, and Both is the default. An acceptance joins a group when one of its Given key terms is on that group's list in `GROUP_TERMS` in `src/journey.js`. A Given spoken as "I", "you" or "we" also counts as App users, since docs write the app's user that way. An acceptance that fits neither group shows only under Both, and a note counts them.

## Repo choice

A checkbox per repo with docs limits the graph to the checked repos, and all start checked. The page keeps the unchecked repos in localStorage, so a repo found later starts checked.

## Find

The Find box marks each drawn term that contains the typed text, ignoring letter case, and dims the others. A note counts the matches, and the marks stay through every redraw until the box is empty.

## Share a link

The address hash holds the Show filter, the unchecked repos and the Find text, as in `#show=users&hide=app&find=sync`. Opening such a link restores that view, and its repo choice wins over the saved one for that visit. The default view has no hash, and the token is never written to the address.

## Package

`src/journey.js` is also the package's one export, so other tools can reduce requirement docs the same way.

## Structure

`index.html` holds the layout and styles and loads Mermaid. `src/page.js` runs the screens, and `src/journey.js` holds the parsing, graph, Mermaid and GitHub code.

## Make targets

Run `npm ci` once.

| Target            | Does                                                                     |
| ----------------- | ------------------------------------------------------------------------ |
| `make serve`      | Serves the page on port 8790, as Pages would. `PORT` picks another port. |
| `make test`       | Runs the requirement tests with full coverage.                           |
| `make check`      | Runs the fitness suite.                                                  |
| `make check-page` | Runs `scripts/check-page.js` against the live page, as below.            |

`make check-page` serves the page, opens it in headless Chrome with `GITHUB_TOKEN`, and taps a node. It prints what the page shows as JSON and saves light and dark screenshots to `out/`. `CHROME` picks the browser; the default is the shared Mac's Playwright Chromium.

## Docs

Requirements live in [docs/requirements](docs/requirements), and the C4 views live in [docs/architecture](docs/architecture).
