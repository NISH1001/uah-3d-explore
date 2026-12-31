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

## Publishing

- Merging a pull request into `main` publishes the site: `.github/workflows/site.yml` builds it, puts it on `gh-pages` and tags the version. Don't publish by hand, and never force-push `gh-pages`.
- Raise the version in `package.json` and `package-lock.json` whenever `src/`, `public/` or `index.html` changes. The check stops otherwise.
- GitHub sees only what is public, so two things stay on this computer and come before the first push of a branch: the privacy checks and the full game tests, in Chrome and in Firefox.
- `data/locked.bin` is never in `main`. Each publish keeps the one that is on `gh-pages`. A new one goes out by itself: the owner runs `node tools/lock.mjs again room.local.json` in a Terminal of their own, then `node tools/send-lock.mjs room.local.json`. Never ask for the passphrase.
- `dev/` on `gh-pages` is a separate test version, and publishing leaves it alone.
