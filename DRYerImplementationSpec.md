# DRYer implementation spec

Status: agreed 2026-12-23. Implementation has not started.

## Decisions/

- Scan `web/app` (production TypeScript and TSX). The shop is Vite 8, React Router 8, and TypeScript. Dryer compares language forms, so the framework does not change the analysis.
- Block on any candidate at dryer defaults: threshold `0.82`, minimum 4 source lines, minimum 20 normalized nodes.
- Install pinned `unclebob/dryer` outside this repo and put the `dryer` console script on `PATH`. Add `swarmforge dry`, on the same pattern as `swarmforge crap`. Point the Architect and Coder prompts at that command.
- Prove the binary on a throwaway TypeScript fixture before wiring it into the swarm.
- Commit a baseline of the pairs that exist in `web/app` at integration time. Later runs fail only when a pair is new or when an existing identity appears more often.
- Leave `Constitution.md` unchanged. A duplication rule would be an amendment and needs a separate approval from Peter Iliev.

## Why a wrapper exists

Dryer writes a report and exits 0 when candidates exist. Exit 1 means a usage error. Exit 2 means an unknown `--format`. `swarmforge dry` is the quality gate: exit 0 when the report is allowed by the baseline, exit 1 when a new pair is present, exit 2 when the tool cannot be trusted.

`--changed` compares added and modified files with each other. A new function that copies an unchanged one stays invisible. The gate always scans all of `web/app`.

## Toolchain

Pin: `https://github.com/unclebob/dryer` at `ad371d460854b937039410d2c3889a4da94a753a` (master on 2026-12-23, "Add Swift as a supported language"). Python `>= 3.11`. License 0BSD. The clone stays at `~/Projects/dryer`. This repo does not vendor it.

Install:

```bash
git clone https://github.com/unclebob/dryer.git "$HOME/Projects/dryer"
git -C "$HOME/Projects/dryer" checkout ad371d460854b937039410d2c3889a4da94a753a
"$HOME/Projects/dryer/dryer" --help
ln -sfn "$HOME/Projects/dryer/.venv/bin/dryer" "$HOME/.local/bin/dryer"
command -v dryer
dryer --help
```

The first `./dryer` creates `~/Projects/dryer/.venv` and installs the package. Agents call `dryer` from `PATH`, then `./swarmforge dry`. They do not call `~/Projects/dryer/dryer`.

Confirm `command -v dryer` inside a new `swarmforge` tmux session. `./swarmforge start` also preflights `dryer` next to `tmux`, `kiro-cli`, and `watch`.

## Fixture proof (before any swarm-forge code)

Build two trees under `/tmp/dryer-proof`. Directory names must stay out of dryer's skip list (`test`, `tests`, `spec`, `testdata`, `node_modules`, and the rest).

- `dirty/` holds two TypeScript files. Each defines one top-level function. The functions are the same shape with different local names and literals. Each function is at least 4 lines and at least 20 normalized nodes, so dryer defaults keep them. The three-line example in the dryer README is below those minimums and is not the proof.
- `clean/` holds one of those functions and nothing else.

Pass criteria, run from anywhere:

```bash
dryer --root /tmp/dryer-proof/dirty --edn
dryer --root /tmp/dryer-proof/clean --edn
```

- Both commands exit 0. That only means the report was written.
- The dirty report contains one TypeScript candidate. The clean report is `{:candidates []}`.
- Each run writes `<root>/.metrics/dry.edn`.

Stop if the dirty tree produces no candidate. Raise the size of the twin functions. Leave the thresholds at the defaults. Integration waits on this proof.

## What the gate scans

From the swarm-forge root, the wrapper runs:

```bash
dryer --root <repo> --source-root web/app --edn
```

`--root` is where `.metrics/dry.edn` is written. Paths in the report are relative to it. `--source-root web/app` walks production `.ts` and `.tsx`. Dryer already drops `.d.ts`, directories named `test` / `tests` / `spec`, and files named `*.test.ts`, `*.spec.ts`, `*.test.tsx`, and `*.spec.tsx`. Shop tests live in `web/tests` and are outside this scan.

Go under `cmd/` and `internal/` is outside this gate. The E2E Interpreter does not run it.

## Baseline

Committed file: `web/dryer-baseline.json`.

Create it once, after the fixture proof, by running dryer on the current `web/app` and grouping the candidates. Commit that file with the gate. An empty `identities` array is valid when the shop has no candidates.

```json
{
  "tool": "dryer",
  "commit": "ad371d460854b937039410d2c3889a4da94a753a",
  "source": "web/app",
  "threshold": 0.82,
  "minLines": 4,
  "minNodes": 20,
  "identities": [
    {
      "language": "typescript",
      "score": 0.89,
      "left": {"file": "web/app/a.tsx", "nodes": 40},
      "right": {"file": "web/app/b.tsx", "nodes": 42},
      "count": 1
    }
  ]
}
```

Identity ignores line numbers, because an edit above a form moves them and would look like a new pair.

For each candidate:

- Round `score` to two decimal places, matching dryer's text report.
- Order the two sides by file path, then by node count, so the pair is unordered.
- Identity is `(language, score, left.file, left.nodes, right.file, right.nodes)`.
- `count` is how many candidates share that identity.

A run is clean when every current identity has a count less than or equal to the baseline count. A missing baseline identity is allowed (the pair was removed). A missing baseline file, a malformed file, or a count above the baseline is a failure.

The Coder leaves `web/dryer-baseline.json` unchanged. The Architect may delete identities that a clean run reports as absent. Adding an identity after the initial commit is a maintainer action.

Add `.metrics/` to `.gitignore`. Dryer rewrites `.metrics/dry.edn` on every successful scan.

## `swarmforge dry`

Package: `internal/dry`. Register the subcommand beside `crap` in `internal/cli` and `cmd/swarmforge`.

The CLI accepts no arguments. Extra arguments exit 2. Tests call the Go API with a config (repo root, source root, baseline path, dryer executable). The agent command is always:

```bash
./swarmforge dry
```

Behavior:

| Result | Exit | Stdout |
| --- | --- | --- |
| Every current identity is within the baseline count | 0 | Dryer's text report, then any baseline identities absent from this run |
| One or more identities are new, or a count rose | 1 | The offending pairs in dryer's text layout, marked as new |
| `dryer` missing, dryer exit nonzero, no source files, missing or unreadable metrics, unreadable baseline, edn that does not parse | 2 | The reason on stderr |

"No source files to analyze." is exit 2. An empty scan must not pass the gate.

Thresholds are fixed at the dryer defaults. The subcommand has no threshold flags.

## Agent procedure

Prompts live in `internal/prompt/roles.go`. Update the Architect and the Coder. Leave the E2E Interpreter text as it is.

Coder, during Refactor, after Vitest and Playwright are green, and before a success handoff:

1. From the repo root, run `./swarmforge dry`.
2. Exit 0: write `agent_context/handoff-to-architect.json` and run `./swarmforge notify 0` with a message that the slice is ready.
3. Exit 1: refactor `web/app` so the new pairs are gone. Re-run unit tests and E2E tests. They stay green. Run `./swarmforge dry` again.
4. Three consecutive exit-1 results: stop refactoring. Write the latest report into the handoff with status blocked. Notify pane 0 that the dryer gate is blocked. That message is a request for help, and it is not a ready slice.
5. Exit 2: stop and notify pane 0 with the stderr text. Do not treat it as a duplication failure.

Architect, when pane 0 receives a ready notification:

1. Run `cd web && mise exec -- npm run check` (typecheck, lint, unit tests, E2E tests).
2. Run `./swarmforge dry` from the repo root.
3. Commit the vertical slice only when both commands exit 0.
4. When `swarmforge dry` exits 1, send the new pairs to the Coder with `./swarmforge notify 2`, and leave the slice uncommitted.
5. When either command exits 2, leave the slice uncommitted and report the tool failure.

`npm run check` and `./swarmforge dry` are the shop gates this increment re-checks. Cyclomatic complexity, CRAP, and mutation stay as they are for `web/` until a TypeScript gate exists for them. Go slices keep `swarmforge crap`.

There is no Go intercept on `notify`. The Coder prompt stops an early success message, and the Architect runs the same command before the commit. Both use `./swarmforge dry` with no flags, so the two checks share one threshold and one baseline.

## Tests for the later implementation

- CLI usage and dispatch include `dry`.
- Extra arguments and a missing `dryer` binary exit 2.
- Comparator: a report that is a subset of the baseline exits 0.
- Comparator: a new identity, or a higher count, exits 1.
- Comparator: the same files, node counts, and rounded score with different line numbers stays clean.
- One integration test copies the fixture trees to a temp directory whose path is not skipped by dryer, runs the real `dryer`, and expects exit 1 on `dirty` with an empty baseline and exit 0 on `clean`. Skip that test when `dryer` is not on `PATH`.
- Prompt tests assert the Coder text contains `./swarmforge dry` in the Refactor step before `notify 0`, and the Architect text requires both `npm run check` and `./swarmforge dry` before a commit.
- Preflight tests expect `dryer` beside `tmux`, `kiro-cli`, and `watch`.

## Out of scope

- Editing `Constitution.md`.
- Scanning Go, `web/tests`, or a Next.js app.
- Vendoring dryer or committing its virtualenv.
- Threshold flags on `swarmforge dry`.
- A TypeScript cyclomatic-complexity, CRAP, or mutation gate.
- Teaching the E2E Interpreter to run dryer.
