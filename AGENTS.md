# Notes for agents

## Room numbers stay local

Never put real room numbers on the public site or in the public repo. Showing them in local builds is fine.

- Numbers live only in `rooms.local.json` and `rooms2.local.json`. All `*.local.*` files must stay out of git.
- The public site shows only the kind of room, such as "Office" or "Conference room".
- Don't write room numbers in `src/`, `public/`, `tools/`, `index.html`, `README.md`, commit messages or release notes.
- Before every release, search the files to be published and the built `dist/` for room numbers, and stop if any turn up.

## Branches

- Every new feature starts on its own new branch from `main`: `feature/<slug>`.
- Every bug fix starts on its own new branch from `main`: `bugfix/<slug>`.
- Only a hotfix, a small and urgent repair of the live game, may be done directly on `main`.
- `<slug>` is short, lowercase and joined with hyphens, such as `feature/car-radio` or `bugfix/balcony-door`.
- The repo is public, and so is every pushed branch: branch names, commits and pull requests follow the same privacy rules as the code. Run the privacy checks before the first push of a branch.
