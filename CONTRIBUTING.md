# Contributing

Thanks for helping. Small, focused changes are easiest to review.

## Setup

```bash
pnpm install
cp .env.example .env.local   # only needed to run the app, not the tests
pnpm lint && pnpm typecheck && pnpm test
```

Node 22 (see `.nvmrc`) and pnpm. The tests take under a second and need no network and no Velma key.

## Ground rules

- **Do not guess Velma field names, status codes or limits.** Check [docs.modulate.ai](https://docs.modulate.ai) and link the page in your change.
- **Tests never spend credits.** Stub `fetch`, as `tests/route.test.ts` does. A live check belongs in the pull request description.
- **The key stays on the server.** `VELMA_API_KEY` is read only in `app/api/detect/route.ts`. Never prefix it with `NEXT_PUBLIC_`, log it, or return it in a response.
- **The label thresholds are not Modulate's.** `LIKELY_REAL_MIN` and `LIKELY_SYNTHETIC_MAX` in `lib/interpret.ts` are this repo's demo defaults. If you change them, update the README and the edge tests in `tests/interpret.test.ts`.
- **A new error code needs a test.** Add it to the `ErrorCode` type in the route and a case in `tests/route.test.ts`.
- **Sample clips need a licence.** Only add clips you recorded yourself or whose licence allows redistribution, under 15 seconds, listed in `public/samples/manifest.json` with a source and licence.

## Pull requests

Say what changed and why, and paste the output of `pnpm lint && pnpm typecheck && pnpm test`. For UI changes, attach a screenshot.
Use the [pull request template](.github/pull_request_template.md) when opening a pull request.
