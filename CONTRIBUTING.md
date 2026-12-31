# Contributing

Thanks for helping with UAH Explore! This is the short version. `AGENTS.md` has the details, for people and for coding agents.

## Start

Needs Node.js 20.19 or newer.

    npm install
    npm run dev

## Branches

Start from the newest `main`, one topic for each branch:

| Branch | For |
| --- | --- |
| `feature/<slug>` | something new |
| `bugfix/<slug>` | a repair |
| `hotfix/<slug>` | a small, urgent repair of the live game |

`<slug>` is short, lowercase and joined with hyphens, such as `feature/car-radio`. The branch is deleted by itself after its pull request is merged.

## Version numbers

| Change | Raise | Example |
| --- | --- | --- |
| A new area on the map | the middle number | `0.13.2` → `0.14.0` |
| Fixes, patches and other improvements | the last number | `0.13.1` → `0.13.2` |
| Only documents | nothing | |

Change it in both `package.json` and `package-lock.json`. The automatic check stops when the game has changed but the version hasn't.

## Before the pull request

1. Walk through what you changed, in Chrome and in Firefox, and at phone size.
2. Run `npm run build`.
3. Run `node tools/privacy.mjs origin/main`: no private names, addresses, room numbers, license plates or photos of people. The repo is public, and so is every pushed branch.
4. Measure memory, size and speed before and after with `node tools/size.mjs` and `tools/benchmark.mjs`.
5. Look at the full list under "Tests before a pull request" in `AGENTS.md`.

## The pull request

- Send it to `main`. Say what changed, how you tested it, and what your measurements were.
- The owner decides when it is merged: merging publishes the live site.

## License of what you send

By sending a pull request you agree that your code is published under the license in `LICENSE`, and your models and pictures under the one in `LICENSE-ASSETS`. Send only work that is yours, or say where it comes from and under which license.
