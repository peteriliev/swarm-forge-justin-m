# Mutation implementation spec

Status: agreed 2026-12-24. Implemented 2026-12-24, in the order at the end of this file.

## Decisions

- Mutate `web/app` (production TypeScript and TSX). The shop is Vite 8, React Router 8, and TypeScript. Vitest (`npm test` in `web/`) is the test command that kills mutants. Playwright is not run per mutant.
- Block on any new surviving mutant. The gate compares survivors against a committed baseline. Identity ignores positions.
- Install pinned `unclebob/mutator` and pinned `unclebob/crapper` outside this repo and put the `mutator` console script on `PATH`. Add `swarmforge mutate`, on the same pattern as `swarmforge dry`. Point the Architect and Coder prompts at that command.
- Prove the binary on a throwaway TypeScript and Vitest fixture before wiring it into the swarm.
- Commit a baseline of the survivors that exist in `web/app` at integration time. Later runs fail only when a survivor is new or when an existing identity appears more often. The baseline only shrinks: the Architect deletes identities a clean full run reports as absent. Adding an identity is a maintainer action.
- The Coder runs `./swarmforge mutate --changed`. The Architect runs `./swarmforge mutate` before every commit, and `./swarmforge mutate --all` when the slice changes anything under `web/tests`.
- Pin `@vitest/coverage-v8` at the `vitest` version and add a `coverage` script to `web/package.json`. Crapper uses that script as-is.
- Use mutator's runtime defaults: one worker per core, a mutant timeout of ten times the baseline, at least two seconds. The gate has no worker or timeout flags.
- Leave `Constitution.md` unchanged. See "Rule 4" below.

## Rule 4

Constitution Rule 4 targets a kill rate of at least 90% on changed code and calls surviving mutants critical defects. This gate is weaker in one way and stronger in another:

- Survivors that exist when the baseline is committed are allowed until someone kills them.
- Every new survivor blocks the slice, whatever the kill rate is.

The gate prints mutator's kill rate for information. It does not compare it to 90%. A Constitution change that matches the gate, or a kill-rate gate that matches the Constitution, is an amendment and needs a separate approval from Peter Iliev.

## Why a wrapper exists

Mutator exits 0 when every executed mutant was killed or there was nothing to run, 1 on a usage error, 2 when the baseline tests fail or crapper is missing, and 3 when at least one mutant survives. A failed `git status` returns git's own code. Exit 3 is a fact about the code, not a gate decision: it fires on survivors the baseline allows.

`swarmforge mutate` is the quality gate: exit 0 when every survivor is allowed by the baseline, exit 1 when a survivor is new, exit 2 when the tool cannot be trusted.

Mutator's own `--changed` ignores `--source-root`. It mutates every added or modified source file under `--root`, including `web/vite.config.ts` or a Playwright step file outside the test skip rules. The wrapper computes the changed files itself and passes them as paths.

Mutator's default run is differential once a snapshot exists. It reruns survivors and every site in a function whose text changed. A killed mutant in an unchanged function stays killed. A slice that deletes or weakens a Vitest test therefore leaves stale kills in the snapshot. `--all` adds `--mutate-all`, which reruns every covered site. The Architect uses it when `web/tests` changed.

## Toolchain

Pins:

- `https://github.com/unclebob/mutator` at `264dc965fa79b60942018143e7e323b517635a69` (main on 2026-11-26, "Copy Xcode asset catalogs into workers and ignore a broken overlay."). Of Uncle Bob's mutation repos (`mutator`, `mutate4java`, `clj-mutate`, `negative-test-experiment`) it is the most recent and the only one that covers TypeScript.
- `https://github.com/unclebob/crapper` at `fdd0c01387e4211c74b23c2cdd11c06d90883838` (master on 2026-11-26). Mutator imports it from `../crapper/src` for namespaces, function names, source discovery, and coverage commands.

Python `>= 3.11`. License 0BSD for both. The clones stay at `~/Projects/mutator` and `~/Projects/crapper`. This repo does not vendor them.

Install:

```bash
git clone https://github.com/unclebob/crapper.git "$HOME/Projects/crapper"
git -C "$HOME/Projects/crapper" checkout fdd0c01387e4211c74b23c2cdd11c06d90883838
git clone https://github.com/unclebob/mutator.git "$HOME/Projects/mutator"
git -C "$HOME/Projects/mutator" checkout 264dc965fa79b60942018143e7e323b517635a69
"$HOME/Projects/mutator/mutator" --help
"$HOME/Projects/mutator/.venv/bin/pip" install 'tree-sitter-language-pack==1.29.0'
ln -sfn "$HOME/Projects/mutator/.venv/bin/mutator" "$HOME/.local/bin/mutator"
command -v mutator
mutator --help
```

The first `./mutator` creates `~/Projects/mutator/.venv` and installs the package with `pip install -e`. Mutator's `pyproject.toml` asks for `tree-sitter-language-pack>=0.7` with no upper bound, and pip picks 2.x. Version 2.2.0 has no `download` function, and crapper's `treesitter.py` imports it, so every TypeScript file fails with an `ImportError` (mutator exit 1). The install pins `1.29.0`, the version the dryer virtualenv uses. Crapper is found through the sibling checkout, so the two clones must stay side by side. Agents call `mutator` from `PATH`, then `./swarmforge mutate`. They do not call `~/Projects/mutator/mutator`.

Node comes from `web/mise.toml` (`node = "24"`). Mutator runs `npm` with the working directory inside `web/` (the tree, or a worker overlay under `web/target`), so the mise shim resolves Node there. A tree outside `web/`, such as the fixture proof, has no mise config and needs `mise exec node@24 -- mutator ...`.

Confirm `command -v mutator` inside a new `swarmforge` tmux session. `./swarmforge start` also preflights `mutator` next to `tmux`, `kiro-cli`, `watch`, and `dryer`.

## Fixture proof (before any swarm-forge code)

Build two trees under `/tmp/mutator-proof`. Directory names must stay out of mutator's skip lists (`test`, `tests`, `spec`, `specs`, `__tests__` as a first path component; `node_modules`, `target`, `coverage`, `build`, `testdata`, and the rest at any depth).

Each tree has:

- `package.json` with `"test": "vitest run"`, `"coverage": "vitest run --coverage --coverage.provider=v8 --coverage.reporter=lcov --coverage.include=app/**"`, and devDependencies `vitest@5.1.2` and `@vitest/coverage-v8@5.1.2`.
- `app/calc.ts`:

  ```ts
  export function atLeast(a: number, b: number): boolean {
    return a >= b;
  }
  ```

  No numeric literals, so the only site is `>=` to `>`.
- `tests/calc.test.ts`. In `dirty/` it only asserts `atLeast(5, 1)` is true. In `clean/` it also asserts `atLeast(1, 1)` is true and `atLeast(0, 1)` is false.

Run `mise exec node@24 -- npm install` in each tree. Pass criteria, run from anywhere:

```bash
mise exec node@24 -- mutator --root /tmp/mutator-proof/dirty
mise exec node@24 -- mutator --root /tmp/mutator-proof/clean
```

- Dirty exits 3. Clean exits 0.
- Dirty writes `coverage/lcov.info` and a snapshot under `.metrics/mutate/` whose `:outcomes` has one `:survived` key, a seven-element JSON array ending in `">="` and `">"`.

Stop if dirty does not survive or clean does not kill. Integration waits on this proof.

Result on 2026-12-24: dirty exited 3 with `SURVIVED  app/calc.ts:2 >= -> >` and wrote `.metrics/mutate/app.calc.edn`:

```clojure
{:version 1 :tested-at "2026-12-24T10:45:35+02:00" :source "app/calc.ts" :namespace "app.calc"
 :outcomes {"[\"app/calc.ts\",\"app.calc\",\"defn/atLeast\",68,70,\">=\",\">\"]" :survived}
 :forms [{:id "defn/atLeast" :kind "defn" :file "app/calc.ts" :line 1 :end-line 3 ... :survived 1 :sites 1}]}
```

Clean exited 0 with `KILLED    app/calc.ts:2 >= -> >`. The start and end in the key are byte offsets, not lines. Snapshot files are named by the dotted namespace (`app.calc.edn`), so the reader walks the whole `.metrics/mutate` tree.

## What the gate scans

From the swarm-forge root, the wrapper runs one of:

```bash
mutator --root <repo>/web --source-root app                 # ./swarmforge mutate
mutator --root <repo>/web --source-root app --mutate-all    # ./swarmforge mutate --all
mutator --root <repo>/web app/<changed> ...                 # ./swarmforge mutate --changed
```

`--root web` is where `.metrics/mutate/` is written and where the default test command (`npm test`, nearest `package.json`) and the coverage command (`npm run coverage`) run. Paths in the snapshot are relative to it, so they read `app/domain/offer.ts`.

`--changed` runs `git -C <repo>/web status --porcelain -z --no-renames --untracked-files=all -- app` and keeps paths that still exist as regular files under `web/app`. A deletion is dropped. A rename keeps the new path. When no file is left, the gate exits 0 with `No changed files under web/app.` and does not call mutator.

Mutator skips files whose names mark them as tests (`*.test.ts`, `*.spec.tsx`, and so on). Shop tests live in `web/tests` and are outside this scan.

Vitest runs only `tests/domain/**/*.test.ts` (`web/vite.config.ts`). TSX routes, components, and server modules that no domain test reaches have no Vitest coverage. Their sites are uncovered, are not run, and cannot survive. This gate therefore says nothing about them. The same `include` keeps Vitest from finding the worker overlays under `web/target/mutation-workers`.

Go under `cmd/` and `internal/` is outside this gate. The E2E Interpreter does not run it.

## Baseline

Committed file: `web/mutator-baseline.json`.

Create it once, after the fixture proof, by running a full `mutator` on the current `web/app` and grouping the survivors. Commit that file with the gate. An empty `identities` array is valid when the shop has no survivors.

```json
{
  "tool": "mutator",
  "commit": "264dc965fa79b60942018143e7e323b517635a69",
  "crapperCommit": "fdd0c01387e4211c74b23c2cdd11c06d90883838",
  "source": "web/app",
  "testCommand": "npm test",
  "identities": [
    {
      "file": "app/domain/offer.ts",
      "namespace": "app.domain.offer",
      "form": "defn/priceFor",
      "original": ">",
      "replacement": ">=",
      "count": 1
    }
  ]
}
```

Mutator writes one snapshot per namespace under `web/.metrics/mutate/**/*.edn`. Each `:outcomes` key is a JSON array `[file, namespace, form, start, end, original, mutant]`, and each value is `:killed` or `:survived`. Identity drops `start` and `end`, because an edit above a site moves them and would look like a new survivor.

For each `:survived` outcome:

- Skip it when `file` does not start with `app/` or the file no longer exists under `web/`. Mutator keeps snapshots of deleted files.
- Identity is `(file, namespace, form, original, replacement)`.
- `count` is how many survivors share that identity.

A run is clean when every current identity has a count less than or equal to the baseline count. A missing baseline identity is allowed (the survivor was killed or removed). A missing baseline file, a malformed file, or a count above the baseline is a failure.

The Coder leaves `web/mutator-baseline.json` unchanged. The Architect deletes identities that a clean full or `--all` run lists as absent, and commits that change with the slice. Adding an identity after the initial commit is a maintainer action.

`.metrics/` is already in `.gitignore` and covers `web/.metrics/`. Add `web/coverage/` and `web/target/`, where crapper writes LCOV and mutator builds worker overlays.

## `swarmforge mutate`

Package: `internal/mutate`. Register the subcommand beside `crap` and `dry` in `internal/cli` and `cmd/swarmforge`.

The CLI accepts no argument, `--changed`, or `--all`. Any other argument, more than one argument, or both flags exit 2. Tests call the Go API with a config (repo root, web root, source root, baseline path, mutator executable, mode). The agent commands are:

```bash
./swarmforge mutate --changed   # Coder
./swarmforge mutate             # Architect
./swarmforge mutate --all       # Architect, when web/tests changed
```

Behavior:

| Result | Exit | Stdout |
| --- | --- | --- |
| Every current identity is within the baseline count | 0 | Mutator's report (site lines and the table with the kill rate), then, in full and `--all` modes, `ABSENT` lines for baseline identities this run did not see |
| `--changed` and no changed file under `web/app` | 0 | `No changed files under web/app.` |
| One or more identities are new, or a count rose | 1 | Mutator's report, then `NEW SURVIVED` lines for each offending identity, with the matching mutator site lines |
| `mutator` missing, mutator exit other than 0 or 3, full scan with `No source files to mutate.`, unreadable or malformed snapshot, outcome key that is not a seven-element array, missing or malformed baseline, git failure | 2 | The reason on stderr |

An empty full scan is exit 2. An empty scan must not pass the gate.

Thresholds and runtime limits are fixed at mutator's defaults. The subcommand has no threshold, worker, or timeout flags.

## Agent procedure

Prompts live in `internal/prompt/roles.go`. Update the Architect and the Coder. Leave the E2E Interpreter text as it is.

Coder, during Refactor, after Vitest and Playwright are green, and before a success handoff:

1. From the repo root, run `./swarmforge dry` (rules in `DRYerImplementationSpec.md`).
2. Then run `./swarmforge mutate --changed`.
3. Exit 0: write `agent_context/handoff-to-architect.json` and run `./swarmforge notify 0` with a message that the slice is ready.
4. Exit 1: for each new survivor, write or strengthen a Vitest test under `web/tests/domain` that fails against that mutation and passes on the real code. Change production code only when the site cannot be killed otherwise, for example dead code. Re-run unit tests and E2E tests. They stay green. Run `./swarmforge mutate --changed` again. There is no attempt limit.
5. A survivor that no test can kill (an equivalent mutant): write the identity and the reasoning into the handoff with status blocked, and notify pane 0 that a maintainer decision is needed. That message is not a ready slice.
6. Exit 2: stop and notify pane 0 with the stderr text. Do not treat it as a mutation failure.

Architect, when pane 0 receives a ready notification:

1. Run `cd web && mise exec -- npm run check` (typecheck, lint, unit tests, E2E tests).
2. Run `./swarmforge dry` from the repo root.
3. Run `./swarmforge mutate` from the repo root, or `./swarmforge mutate --all` when `git status -- web/tests` shows changes.
4. Commit the vertical slice only when all three commands exit 0. Before the commit, delete the identities the mutate run listed as `ABSENT` from `web/mutator-baseline.json`, and include that change in the commit.
5. When `swarmforge mutate` exits 1, send the new survivors to the Coder with `./swarmforge notify 2`, and leave the slice uncommitted.
6. On an equivalent-mutant escalation, leave the slice uncommitted and ask the human maintainer. Only the maintainer adds an identity to the baseline.
7. When any command exits 2, leave the slice uncommitted and report the tool failure.

There is no Go intercept on `notify`. The Coder prompt stops an early success message, and the Architect runs the full gate before the commit. Both use the same baseline.

## Durations

Recorded during implementation:

- Fixture proof: dirty 3.5 s, clean 3.3 s, one site each, including the coverage run.
- First full run on `web/app` (2026-12-24, 10 cores): 61 s, exit 3. 173 sites: 68 killed, 17 survived, 88 uncovered, kill rate 80.0%. `app/domain/card.ts` has 47 of the sites.
- Next full `./swarmforge mutate` with that snapshot on disk: 21 s, exit 0.
- Integration test (`TestIntegrationFixtures`, both trees including `npm install`): 14 s.

The initial `web/mutator-baseline.json` holds 14 identities covering those 17 survivors, in `app/domain/card.ts`, `civil-date.ts`, `details.ts`, `estimate.ts`, and `app/server/format.server.ts`. The 88 uncovered sites are mostly TSX routes and server modules no domain test reaches (see "What the gate scans").

A fresh clone has no `web/.metrics/mutate`, so its first `./swarmforge mutate` costs the same as the first full run. Later runs are differential.

## Tests for the later implementation

- CLI usage and dispatch include `mutate`.
- Unknown arguments, two arguments, and `--changed --all` exit 2. A missing `mutator` binary exits 2.
- Mutator exits 1, 2, and other codes map to gate exit 2. Exits 0 and 3 continue to the comparison.
- A full scan that prints `No source files to mutate.` exits 2.
- Snapshot reader: survivors that differ only in start and end positions are one identity with count 2. Killed outcomes are ignored. A survivor in a deleted file or outside `app/` is skipped. Malformed EDN and a bad key shape are errors. A missing snapshot directory has no identities.
- Comparator: a report that is a subset of the baseline exits 0 and lists absent identities. A new identity, or a higher count, exits 1.
- Full mode passes `--source-root app`. `--all` also passes `--mutate-all`.
- `--changed`, in a temporary git repo: modified and untracked `app/` files reach mutator. Deleted files, changes outside `app/`, and the old side of a rename do not. No change exits 0 without calling mutator.
- One integration test copies the fixture trees to a temp directory whose path is not skipped by mutator, runs the real `mutator`, and expects exit 1 on `dirty` with an empty baseline and exit 0 on `clean`. Skip that test when `mutator` or `npm` is not on `PATH`.
- Prompt tests assert the Coder text has `./swarmforge dry` before `./swarmforge mutate --changed`, and both before `notify 0`, with no attempt limit for mutate and with the equivalent-mutant escalation. The Architect text requires `npm run check`, `./swarmforge dry`, and `./swarmforge mutate` before a commit, names `--all` for `web/tests` changes, and includes deleting absent identities.
- Preflight tests expect `mutator` beside `tmux`, `kiro-cli`, `watch`, and `dryer`.

## Implementation order

1. Install and fixture proof. No swarm-forge code. Record durations.
2. Snapshot reader and identities in `internal/mutate`.
3. Baseline parser and comparator.
4. `Run` with a fake mutator: exit mapping, report output, invocation arguments.
5. Changed-file selection for `--changed`.
6. CLI wiring in `internal/cli` and `cmd/swarmforge`, and `mutator` in the start preflight.
7. Shop setup (`@vitest/coverage-v8`, `coverage` script, `.gitignore`), the real baseline, and the integration test.
8. Agent prompts for the Coder and the Architect.

Each step is test-first.

## Out of scope

- Editing `Constitution.md` or `DRYerImplementationSpec.md`.
- Mutating Go, `web/tests`, or a Next.js app.
- Running Playwright per mutant.
- Vendoring mutator or crapper, or committing their virtualenvs.
- Committing `web/.metrics/mutate`.
- Threshold, worker, or timeout flags on `swarmforge mutate`.
- A kill-rate gate.
- Teaching the E2E Interpreter to run mutator.
