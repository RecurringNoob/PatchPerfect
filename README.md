# Patch editor
A browser-based editor for unified diffs and multi-commit `git format-patch` files. No build step or dependencies.

## Features
- Commit sidebar with added and removed line counts
- Editable commit and file headers
- Hunk editing with automatic line-count recalculation
- Remove or restore hunks; drag and drop, save or copy

## Run
Open `index.html` in a browser. Test with `node test.js`.

## Limits
Hunk starting line numbers aren't directly editable, and edits aren't checked with `git apply`. Run `git apply --check` for plain diffs.
