# Changelog

All notable changes to this project are documented in this file.
The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- Vitest suite for `lib/interpret.ts`, `lib/rate-limit.ts`, `lib/velma.ts` and `app/api/detect/route.ts`. `pnpm test` runs it with no network and no Velma key.
- `pnpm typecheck` script.
- GitHub Actions workflow: lint, type check, tests and build.
- `CONTRIBUTING.md`, this changelog, and a Tests and a Limitations section in the README.
- `engines.node` (`>=22`) in `package.json`, matching `.nvmrc`.

### Removed

- The leftover scaffold comment in `next.config.ts`.

### Security

- `next` 16.4.1 to 16.4.6. 16.4.1 is affected by seven moderate advisories fixed in 16.4.5, including cache poisoning with Cache Components, which this app turns on. A clean `next build` on 16.4.1 also stops with `SecurityFatalError`, which would fail the build step in CI.

## [0.1.0]

First release: upload, record or pick a clip, send it to the Velma batch deepfake endpoint through `/api/detect`, and read the result on a meter with a plain label.
