# Example Shop

A made-up product, to show what a filled-in card looks like.

| Code | Component | Remote | Base branch |
|---|---|---|---|
| API | Backend, Node.js | `github.com/example-org/shop-api` | `main` |
| WEB | Frontend, React | `github.com/example-org/shop-web` | `main` |
| JOBS | Order worker, Node.js | `github.com/example-org/shop-jobs` | `develop` |

- In `shop-jobs` the default branch is `main`, but the live line is `develop`: never start from `main`.

## Dependencies between the repositories

- **API contract:** `openapi.yaml` changes in the backend first; then the frontend regenerates its client with `npm run generate-client`.
- **Order messages:** the backend queues them, the worker consumes them. If the format changes, both must change.

## How to split the work

- In the frontend, `src/features/*` folders can move in parallel.
- `package.json`, the lockfile and `CHANGELOG.md` are conflict points: give them to a single session.

## Rules

- Checks: `npm run lint`, `npm test`. The end-to-end tests need a running stack: report them as not run.
- Database changes are SQL files in `shop-api/db/changes/`, applied by hand.
- Only one session at a time may start the local Docker stack: it uses fixed ports.
