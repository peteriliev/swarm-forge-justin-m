# Implementation Plan: UML Viewer for TypeScript and Next.js

The tool itself is built in a separate repo (e.g. `uml-viewer-ts`); copy this spec into it.

## Problem statement
Build own version of unclebob/uml-viewer: a tool run by hand against a TypeScript codebase (Next.js is the main target). It shows structure as drillable UML-style diagrams, colors by complexity/coverage/CRAP, flags architecture violations, and exchanges messages with an agent assistant. Agents build the target code base through orchestration; the tool lets the user see what they produce.

## Decisions
- Input: any TS project, with Next.js awareness. This repo's web/ (Vite + React Router, Vitest, lcov coverage via `npm run coverage`) is the test target since no Next.js code exists here.
- Technology: local Node/TypeScript server + browser UI. React + SVG drawing, ELK.js layout.
- Repository: separate repo. Spec is copied into it. This workspace's swarm does not build it unless a swarm is started there.
- Hierarchy: directories = components (nestable); files = classes; exported symbols = members. Next.js route segments under app/ become components.
- Analyzer: ts-morph. Resolves barrels, re-exports, tsconfig path aliases. Type-only imports = dashed edges.
- Metrics: read-only overlay. lcov coverage, complexity computed by analyzer, CRAP derived, mutator-baseline.json survivors, optional .metrics/dry.edn. Viewer never runs these tools.
- Violations: uml-viewer.config.json lists layers outermost to innermost (starter for web/: ui, routes, server, domain). Edge from inner layer to outer is red. Cycles flagged in a second color.
- Next.js v1: App Router conventions (page, layout, route, loading, error, (group), [param], @slot); "use client"/"use server" boundary with violation when server-only file imported from client file; path aliases. Pages Router and monorepos later.
- v1 scope: view only (drill down to source, metrics, violations). No proposals/what-if.
- Agent coupling: file mailbox first; transport-neutral versioned JSON messages so an MCP server can be added later.
- Quality bar: full Constitution (TDD, Vitest, Playwright-BDD Gherkin, CRAP, mutation gate with baseline, lint zero warnings).

## Architecture
Target project + uml-viewer.config.json -> Analyzer (ts-morph) -> .uml-viewer/ir.json (topology). Metrics (lcov, mutator-baseline.json, complexity) merged at load by file path + symbol name. Node server serves UI and /api/ir, watches files, pushes events. Browser UI (React+SVG+ELK) writes .uml-viewer/to-agent.json; agent writes .uml-viewer/to-viewer.json; server watches it.
Messages: id, ts, type, payload, inReplyTo; append-only; processed once by id; unknown types ignored; versioned schema. IR has "version": 1. Viewer never edits source.

## Agent coupling (include in README)
1. Viewer->agent: right-click "Refresh metrics"/"Ask agent" appends e.g. {type:"refresh-metrics",payload:{path}} or {type:"discuss",payload:{selection,note}}; a `context` message is written on selection change.
2. Agent watches to-agent.json (poll or tmux watch); the Architect pane prompt tells it to act (run npm run coverage, swarmforge mutate, uml-viewer analyze, edit code).
3. Agent->viewer: appends reload, focus (open component/file), notice (inspector text) to to-viewer.json; server pushes to browser. Server also watches ir.json and metric files so a plain `uml-viewer analyze` refreshes the screen.
4. Files chosen so any agent (kiro-cli, Claude, Grok) works with no integration code; later MCP server exposes same operations (get_selection, focus, refresh).

## Tasks
Task 1: Save spec; scaffold repo (TS, Vitest, ESLint zero warnings, Playwright-BDD, `check` script mirroring web/, `uml-viewer --help` stub). Tests: CLI parser. Demo: `npx uml-viewer --help`, `npm run check` passes.
Task 2: Analyzer core: files, imports (barrels, re-exports, type-only, tsconfig paths), directory tree, IR. Fixture projects. Demo: `uml-viewer analyze ../web` writes ir.json.
Task 3: Exported symbols per file (function, class, interface, type, React component) and cyclomatic complexity per function. Fixtures with known complexity. Demo: ir.json lists symbols/complexity for web/app/domain.
Task 4: Metrics overlay: parse lcov, mutator-baseline.json, optional dry.edn; CRAP from complexity+coverage; join by path+symbol; configurable thresholds; missing data = "no data". Demo: CRAP report per file for web/.
Task 5: Config + layer rules + cycles; starter config for web/. Fixtures. Demo: analyze reports violations/cycles.
Task 6: Next.js awareness: roles, route groups/dynamic/slots as route-labeled components, use client/server markers, boundary violations. Small App Router fixture. Demo: fixture shows routes and red boundary violation.
Task 7: Server + browser shell: `uml-viewer <path>` serves UI and /api/ir, analyzes on start, watches files; first-level components with ELK layout. Gherkin: open viewer, see top-level components. Demo: web/app components with arrows in browser.
Task 8: Drill-down (double-click open, Esc/back up), class cards, arrow hover listing bundled pairs, click file/symbol to show source at line in inspector, metric colors, red violations. Gherkin: drill-down, source click-through.
Task 9: Declutter modes, zoom, pan, reload key (R), view state persisted across reloads.
Task 10: Agent mailbox: versioned schemas; write context/refresh requests; read reload/focus/notice with id dedup; right-click Refresh metrics / Ask agent. Gherkin: focus message focuses a component. Demo: echo a focus message and viewer jumps.
Task 11: Agent wiring: generated .uml-viewer/AGENT.md with watch/respond instructions, Architect prompt snippet, --no-agent mode. Snapshot test. Demo: with kiro-cli agent, Refresh metrics updates coverage.
Task 12: Quality gates on the tool (CRAP, mutation gate with baseline, lint); README with usage steps; verify from clean clone.

## Usage steps (README, Task 12)
1. Clone tool repo; npm install && npm run build; npm link (or npx).
2. In inspected project run npm run coverage (optionally the mutation gate).
3. Copy starter uml-viewer.config.json; edit layer order.
4. Run `uml-viewer /path/to/project`; opens http://localhost:<port>.
5. Double-click drill down, Esc up, hover arrows, click file for source; red = violations; colors = CRAP/mutation.
6. After code changes run `uml-viewer analyze` or press R; page also reloads on file change.
7. Connect agent: point it at .uml-viewer/AGENT.md; right-click -> Ask agent / Refresh metrics.

## Out of scope for v1
Proposals/what-if, viewer running metric tools, Pages Router, monorepos, MCP server.

## Best practices
Versioned IR; analyzer free of UI imports and the tool applies its own layer rules to itself; fixtures with known answers for every rule; cap large graphs (collapsed edges first, symbols on demand).

## Implementation notes (2026-12-24)

Built in `~/Projects/uml-viewer-ts`. Where the build differs from the plan above:

- **Mailbox files are JSON Lines**, `.uml-viewer/to-agent.jsonl` and `.uml-viewer/to-viewer.jsonl`, not `.json`. An agent can append with `echo '{...}' >> file`, which a JSON array does not allow. Only `type` is required when writing by hand. A missing `id` becomes `line-<n>`.
- **Starter layers for `web/` are `routes, ui, server, domain`**, not `ui, routes, server, domain`. In `web/app`, `routes` imports `ui` (22 edges), so the original order would flag every route.
- **View state is stored on the server** in `.uml-viewer/session.json`, not in `localStorage`, because the port changes between runs.
- **Generated agent files:** the viewer writes `.uml-viewer/AGENT.md` and `.uml-viewer/architect-prompt.md` on start unless `--no-agent` is given.
- **Extra commands:** `uml-viewer metrics`, `uml-viewer analyze --strict`, and `uml-viewer gate` (a ratchet on complexity and CRAP).
- **Quality gates on the tool.** The tool does not yet meet Constitution Rule 3 everywhere: 43 functions have complexity above 4 and 7 have CRAP of 30 or more, mostly untested React components. `quality-baseline.json` records them and `npm run quality` fails on any new offender or any recorded one that gets worse. The baseline only shrinks.
- **Mutation gate is a changed-files run** (`npm run mutate`, which calls `mutator --root . --source-root src --changed`). Each mutant reruns the whole unit suite, so 8 mutants in `src/metrics/crap.ts` took 3 minutes and a full-tree run is impractical. No mutation baseline is committed. The 8 mutants in `crap.ts` were all killed.
- **Not verified here:** a live kiro-cli agent answering "Refresh metrics". An integration test simulates the agent through the mailbox files instead.
- **Not built:** Pages Router, monorepos, proposals, an MCP server (as planned).
