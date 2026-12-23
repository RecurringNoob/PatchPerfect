# Patch editor
A browser-based editor for unified diffs and multi-commit `git format-patch` files. No build step or dependencies.

## Features
- Commit sidebar with added and removed line counts
- Commit title, author, date and message edited as form fields
- Hunks edited line by line: change, add, delete or keep lines. Git syntax and line counts are generated
- Lines that a later commit relies on are locked
- File paths are editable and rewritten in every header that uses them; remove or restore hunks; drag and drop, save or copy

- Convert a plain `.diff` into a `.patch` with title and author, ready for `git am`

## Run
Open `index.html` in a browser. Test with `node test.js`.

## Limits
Checks use only the patch, not your files, so still try the result with `git apply --check` or `git am` on a scratch branch.
