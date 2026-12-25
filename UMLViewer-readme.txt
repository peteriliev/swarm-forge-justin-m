The viewer is built and working. It lives in `~/Projects/uml-viewer-ts`, and the plan, with notes on where the build differs from it, is saved to `UMLViewerImplementationSpec.md`.

A fresh clone passes `npm ci`, `npm run build` and `npm run check`. That covers 283 unit tests, 21 Gherkin scenarios in Chromium, lint, and the quality gate.

One side effect in your repo: your swarm committed `web/.uml-viewer/ir.json` (in commit `9b0fb13`), a file my test runs generated. I restored it. You'll probably want to `git rm` it and add `.uml-viewer/` to `.gitignore`.

## Where it differs from the plan
- **Mailbox files are JSON Lines.** They are `to-agent.jsonl` and `to-viewer.jsonl`, so an agent can append with `echo '{...}' >> file`.
- **Layer order for `web/` is `routes, ui, server, domain`.** Your `routes` import `ui` in 22 places, so the order I first proposed would have flagged every route.
- **The tool doesn't yet meet its own Constitution limits.** 43 functions have complexity above 4 and 7 have CRAP of 30 or more, mostly the untested React components. `quality-baseline.json` records them, and the gate fails on any new offender or any recorded one that gets worse.
- **Mutation testing runs on changed files only.** Each mutant reruns the whole suite, so 8 mutants took 3 minutes. Those 8 were all killed. There is no committed mutation baseline.
- **Not verified:** a live kiro-cli agent answering "Refresh metrics". A test simulates the agent through the mailbox files instead.
- **Not built, as planned:** Pages Router, monorepos, proposals and an MCP server.

## How to use it

1. **Install it.**
   ```bash
   cd ~/Projects/uml-viewer-ts && npm install && npm run build && npm link
   ```
2. **Produce metrics in the project you want to inspect.** This is optional, and missing data shows as "n/a".
   ```bash
   cd ~/Projects/swarm-forge/web && npm run coverage
   ```
3. **Add the layer config.**
   ```bash
   cp ~/Projects/uml-viewer-ts/examples/uml-viewer.config.web.json uml-viewer.config.json
   ```
4. **Start the viewer.**
   ```bash
   uml-viewer ~/Projects/swarm-forge/web
   ```
   It prints a local URL and opens your browser. `--port N`, `--no-open` and `--no-agent` are available.
5. **Look around.**

   | Action | Effect |
   |---|---|
   | Double-click a component | Open the next level |
   | Esc or `← up` | Go up |
   | Double-click a file | Class card |
   | Click a member | Source at that line |
   | Hover an arrow | List of the imports it bundles |
   | Declutter button | Cycle display modes |
   | `Ctrl`+`=` / `Ctrl`+`-` / `Ctrl`+`0` | Zoom |
   | `R` | Analyze again |

   Red arrows break your layer order, violet ones are import cycles, and box color shows CRAP.
6. **Refresh after code changes.** Run `uml-viewer analyze <path>` or press `R`. The page also reloads when `ir.json` or a metrics file changes.
7. **Command-line checks.**
   ```bash
   uml-viewer analyze <path> --strict
   uml-viewer metrics <path>
   uml-viewer gate <path>
   ```
   `--strict` exits 1 on violations or cycles. `metrics` prints a per-file table of CRAP, coverage, survivors and duplicates.

Add `.uml-viewer/` to the inspected project's `.gitignore`. `README.md` in the tool repo has the full reference.

## How the viewer is "coupled to an agent assistant"
The viewer and an agent never call each other. They share two append-only files in `<project>/.uml-viewer/`, with one JSON message per line.

- **Viewer to agent** (`to-agent.jsonl`):
  - `context`: what you are looking at. It is written on every navigation or selection.
  - `refresh-metrics`: sent from right-click, "Refresh metrics".
  - `discuss`: sent from right-click, "Ask agent…", with your note.
- **Agent to viewer** (`to-viewer.jsonl`):
  - `focus`: for example `{"target":"app/server"}` or `{"target":"app/server/a.ts","line":12}`.
  - `notice`: shows a banner with the agent's text.
  - `reload`: re-reads the analysis and metrics from disk.
  - Example: `echo '{"type":"focus","payload":{"target":"app/server"}}' >> .uml-viewer/to-viewer.jsonl`. The viewer jumps there.
- **Agent wiring.** On start the viewer writes `.uml-viewer/AGENT.md` with full instructions for any agent, and `architect-prompt.md`. Paste the second into `.swarmforge/prompts/Architect.md`. The Architect then watches `to-agent.jsonl`. It runs `npm run coverage`, `swarmforge mutate`, `uml-viewer analyze` or edits code, and answers through `to-viewer.jsonl`.
- **Simplest loop.** After any code change, a plain `uml-viewer analyze` refreshes the diagram with no message at all.
- **MCP later.** Messages are versioned JSON, so an MCP server can expose the same operations as tools (`get_selection`, `focus`, `refresh`).
