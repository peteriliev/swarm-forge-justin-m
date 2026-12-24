package mutate_test

import (
	"bytes"
	"fmt"
	"io"
	"os"
	"path/filepath"
	"sort"
	"strings"
	"testing"

	"github.com/swarm-forge/swarm-forge/internal/mutate"
)

// ── ParseArgs ─────────────────────────────────────────────────────

func TestParseArgsDefaults(t *testing.T) {
	cwd, err := os.Getwd()
	if err != nil {
		t.Fatal(err)
	}
	cfg, err := mutate.ParseArgs(nil, io.Discard)
	if err != nil {
		t.Fatal(err)
	}
	if cfg.RepoRoot != cwd || cfg.WebRoot != "web" || cfg.SourceRoot != "app" ||
		cfg.BaselinePath != "web/mutator-baseline.json" || cfg.Mutator != "mutator" ||
		cfg.Mode != mutate.ModeFull {
		t.Fatalf("defaults = %+v", cfg)
	}
}

func TestParseArgsModes(t *testing.T) {
	cases := map[string]mutate.Mode{"--changed": mutate.ModeChanged, "--all": mutate.ModeAll}
	for arg, want := range cases {
		cfg, err := mutate.ParseArgs([]string{arg}, io.Discard)
		if err != nil || cfg.Mode != want {
			t.Fatalf("ParseArgs(%s) = %v, %v", arg, cfg.Mode, err)
		}
	}
}

func TestParseArgsRejects(t *testing.T) {
	for _, args := range [][]string{{"--bogus"}, {"--changed", "--all"}, {"--all", "--all"}, {"app/x.ts"}, {"--max-workers", "2"}} {
		var stderr bytes.Buffer
		if _, err := mutate.ParseArgs(args, &stderr); err == nil {
			t.Fatalf("ParseArgs(%v) succeeded", args)
		}
		if !strings.Contains(stderr.String(), "swarmforge mutate:") {
			t.Fatalf("stderr = %q", stderr.String())
		}
	}
}

// ── Tool failures ─────────────────────────────────────────────────

func TestMissingMutator(t *testing.T) {
	repo := newRepo(t, "app/a.ts")
	writeBaseline(t, repo, emptyBaseline)
	code, stdout, stderr := run(t, repo, "mutator-not-installed-xyz", mutate.ModeFull)
	if code != 2 || stdout != "" || !strings.Contains(stderr, "executable not found") {
		t.Fatalf("code=%d stdout=%q stderr=%q", code, stdout, stderr)
	}
}

func TestMutatorFailureExitsMapTo2(t *testing.T) {
	for _, status := range []int{1, 2, 4, 128} {
		repo := newRepo(t, "app/a.ts")
		writeBaseline(t, repo, emptyBaseline)
		exe := fakeMutator(t, nil, "Running tests\nbaseline line\n", "Baseline tests failed.", status)
		code, stdout, stderr := run(t, repo, exe, mutate.ModeFull)
		want := fmt.Sprintf("mutator: exit status %d", status)
		if code != 2 || stdout != "" || !strings.Contains(stderr, want) || !strings.Contains(stderr, "Baseline tests failed.") {
			t.Fatalf("status %d: code=%d stdout=%q stderr=%q", status, code, stdout, stderr)
		}
		if !strings.Contains(stderr, "baseline line") {
			t.Fatalf("status %d: stdout tail missing from stderr: %q", status, stderr)
		}
	}
}

func TestEmptyFullScanExits2(t *testing.T) {
	for _, mode := range []mutate.Mode{mutate.ModeFull, mutate.ModeAll} {
		repo := newRepo(t, "app/a.ts")
		writeBaseline(t, repo, emptyBaseline)
		exe := fakeMutator(t, nil, "No source files to mutate.\n", "", 0)
		code, stdout, stderr := run(t, repo, exe, mode)
		if code != 2 || stdout != "" || !strings.Contains(stderr, "No source files to mutate.") {
			t.Fatalf("mode %v: code=%d stdout=%q stderr=%q", mode, code, stdout, stderr)
		}
	}
}

func TestMissingAndMalformedBaselineExit2(t *testing.T) {
	repo := newRepo(t, "app/a.ts")
	exe := fakeMutator(t, nil, "ok\n", "", 0)
	code, stdout, stderr := run(t, repo, exe, mutate.ModeFull)
	if code != 2 || stdout != "" || !strings.Contains(stderr, "baseline:") {
		t.Fatalf("missing: code=%d stdout=%q stderr=%q", code, stdout, stderr)
	}
	cases := []string{
		`{`,
		`[]`,
		`{"tool":"mutator"}`,
		`{"identities":null}`,
		`{"identities":"no"}`,
		`{"identities":[null]}`,
		`{"identities":[{"file":"app/a.ts","namespace":"app.a","form":"defn/f","original":">"}]}`,
		`{"identities":[{"file":"app/a.ts","namespace":"app.a","form":"defn/f","original":">","replacement":">=","count":-1}]}`,
		`{"identities":[{"file":"","namespace":"app.a","form":"defn/f","original":">","replacement":">=","count":1}]}`,
		`{"identities":[{"file":"app/a.ts","namespace":"app.a","form":"defn/f","original":">","replacement":">=","count":"1"}]}`,
		`{"identities":[{"file":"app/a.ts","namespace":"app.a","form":"defn/f","original":">","replacement":">=","count":1.5}]}`,
	}
	for _, body := range cases {
		writeBaseline(t, repo, body)
		code, stdout, stderr := run(t, repo, exe, mutate.ModeFull)
		if code != 2 || stdout != "" || !strings.Contains(stderr, "baseline: malformed") {
			t.Fatalf("baseline %q: code=%d stdout=%q stderr=%q", body, code, stdout, stderr)
		}
	}
}

func TestMalformedSnapshotExits2(t *testing.T) {
	cases := []string{
		`not edn`,
		`{:outcomes`,
		`{:outcomes {}} trailing`,
		`{:outcomes []}`,
		`[]`,
		`{:outcomes {"[\"app/a.ts\",\"app.a\",\"defn/f\",1,2,\">\"]" :survived}}`,
		`{:outcomes {"not json" :survived}}`,
		`{:outcomes {"[\"app/a.ts\",\"app.a\",\"defn/f\",\"1\",2,\">\",\">=\"]" :survived}}`,
		`{:outcomes {"[\"app/a.ts\",\"app.a\",7,1,2,\">\",\">=\"]" :killed}}`,
		`{:outcomes {:key :survived}}`,
		`{:outcomes {"[\"app/a.ts\",\"app.a\",\"defn/f\",1,2,\">\",\">=\"]" "survived"}}`,
		`{:outcomes {"bad \q escape" :survived}}`,
		`{:outcomes {"unterminated :survived}}`,
		`{:outcomes #{}}`,
		`{:outcomes {"k"}}`,
		`{: 1 :outcomes {}}`,
		`{:outcomes {"x\`,
		`{:outcomes {} :x`,
		`{:outcomes {} :x (1)}`,
		`{:version 1}`,
		``,
	}
	for _, edn := range cases {
		repo := newRepo(t, "app/a.ts")
		writeBaseline(t, repo, emptyBaseline)
		exe := fakeMutator(t, map[string]string{"app.a.edn": edn}, "ok\n", "", 0)
		code, stdout, stderr := run(t, repo, exe, mutate.ModeFull)
		if code != 2 || stdout != "" || !strings.Contains(stderr, "snapshot:") {
			t.Fatalf("edn %q: code=%d stdout=%q stderr=%q", edn, code, stdout, stderr)
		}
	}
}

// ── Comparison ────────────────────────────────────────────────────

func TestCleanSnapshotEmptyBaseline(t *testing.T) {
	repo := newRepo(t, "app/a.ts")
	writeBaseline(t, repo, emptyBaseline)
	snap := snapshot("app.a", killed("app/a.ts", "app.a", "defn/f", 10, 11, ">", ">="))
	exe := fakeMutator(t, map[string]string{"app.a.edn": snap}, mutatorReport, "", 0)
	code, stdout, stderr := run(t, repo, exe, mutate.ModeFull)
	if code != 0 || stderr != "" || stdout != mutatorReport+"No new surviving mutants.\n" {
		t.Fatalf("code=%d\nstdout=%q\nstderr=%q", code, stdout, stderr)
	}
}

func TestSurvivorsWithinBaselineExit0AndListAbsent(t *testing.T) {
	repo := newRepo(t, "app/a.ts", "app/b.ts")
	writeBaseline(t, repo, baselineDoc(
		idJSON("app/a.ts", "app.a", "defn/f", ">", ">=", 2),
		idJSON("app/b.ts", "app.b", "defn-/g", "&&", "||", 1),
	))
	snap := snapshot("app.a",
		survived("app/a.ts", "app.a", "defn/f", 10, 11, ">", ">="),
		killed("app/a.ts", "app.a", "defn/f", 20, 21, "true", "false"),
	)
	exe := fakeMutator(t, map[string]string{"app.a.edn": snap}, mutatorReport, "", 3)
	code, stdout, stderr := run(t, repo, exe, mutate.ModeFull)
	want := mutatorReport + "No new surviving mutants.\n" +
		"ABSENT app/b.ts app.b defn-/g && -> || (baseline 1)\n"
	if code != 0 || stderr != "" || stdout != want {
		t.Fatalf("code=%d\nstdout=%q\nstderr=%q", code, stdout, stderr)
	}
}

func TestPositionsDoNotChangeIdentity(t *testing.T) {
	repo := newRepo(t, "app/a.ts")
	writeBaseline(t, repo, baselineDoc(idJSON("app/a.ts", "app.a", "defn/f", ">", ">=", 2)))
	snap := snapshot("app.a",
		survived("app/a.ts", "app.a", "defn/f", 110, 111, ">", ">="),
		survived("app/a.ts", "app.a", "defn/f", 400, 401, ">", ">="),
	)
	exe := fakeMutator(t, map[string]string{"app.a.edn": snap}, mutatorReport, "", 3)
	code, stdout, stderr := run(t, repo, exe, mutate.ModeFull)
	if code != 0 || stderr != "" || strings.Contains(stdout, "NEW ") || strings.Contains(stdout, "ABSENT") {
		t.Fatalf("code=%d\nstdout=%q\nstderr=%q", code, stdout, stderr)
	}
}

func TestNewIdentityExits1(t *testing.T) {
	repo := newRepo(t, "app/a.ts")
	writeBaseline(t, repo, baselineDoc(idJSON("app/a.ts", "app.a", "defn/f", ">", ">=", 1)))
	snap := snapshot("app.a",
		survived("app/a.ts", "app.a", "defn/f", 10, 11, ">", ">="),
		survived("app/a.ts", "app.a", "defn/f", 30, 32, "===", "!=="),
	)
	report := "SURVIVED  app/a.ts:2 > -> >=\nSURVIVED  app/a.ts:5 === -> !==\nKILLED    app/a.ts:7 true -> false\n" + mutatorTable
	exe := fakeMutator(t, map[string]string{"app.a.edn": snap}, report, "", 3)
	code, stdout, stderr := run(t, repo, exe, mutate.ModeFull)
	want := report + "NEW SURVIVED app/a.ts app.a defn/f === -> !== (count 1, baseline 0)\n" +
		"  SURVIVED  app/a.ts:5 === -> !==\n"
	if code != 1 || stderr != "" || stdout != want {
		t.Fatalf("code=%d\nstdout=%q\nwant  =%q\nstderr=%q", code, stdout, want, stderr)
	}
}

func TestHigherCountExits1(t *testing.T) {
	repo := newRepo(t, "app/a.ts")
	snap := snapshot("app.a",
		survived("app/a.ts", "app.a", "defn/f", 10, 11, ">", ">="),
		survived("app/a.ts", "app.a", "defn/f", 40, 41, ">", ">="),
	)
	exe := fakeMutator(t, map[string]string{"app.a.edn": snap}, mutatorReport, "", 3)
	writeBaseline(t, repo, baselineDoc(idJSON("app/a.ts", "app.a", "defn/f", ">", ">=", 1)))
	code, stdout, stderr := run(t, repo, exe, mutate.ModeFull)
	if code != 1 || stderr != "" || !strings.Contains(stdout, "NEW SURVIVED app/a.ts app.a defn/f > -> >= (count 2, baseline 1)\n") {
		t.Fatalf("above: code=%d\nstdout=%q\nstderr=%q", code, stdout, stderr)
	}
	writeBaseline(t, repo, baselineDoc(idJSON("app/a.ts", "app.a", "defn/f", ">", ">=", 3)))
	code, stdout, stderr = run(t, repo, exe, mutate.ModeFull)
	if code != 0 || stderr != "" || strings.Contains(stdout, "NEW ") {
		t.Fatalf("below: code=%d\nstdout=%q\nstderr=%q", code, stdout, stderr)
	}
}

func TestSurvivorsOutsideAppOrDeletedAreSkipped(t *testing.T) {
	repo := newRepo(t, "app/a.ts", "vite.config.ts")
	writeBaseline(t, repo, emptyBaseline)
	snaps := map[string]string{
		"app.gone.edn": snapshot("app.gone", survived("app/gone.ts", "app.gone", "defn/f", 1, 2, ">", ">=")),
		"vite.edn":     snapshot("vite.config", survived("vite.config.ts", "vite.config", "defn/f", 1, 2, ">", ">=")),
		"up.edn":       snapshot("up", survived("../app/a.ts", "up", "defn/f", 1, 2, ">", ">=")),
		"nested/app.a.edn": snapshot("app.a",
			killed("app/a.ts", "app.a", "defn/f", 1, 2, ">", ">=")),
	}
	exe := fakeMutator(t, snaps, mutatorReport, "", 3)
	code, stdout, stderr := run(t, repo, exe, mutate.ModeFull)
	if code != 0 || stderr != "" || strings.Contains(stdout, "NEW ") {
		t.Fatalf("code=%d\nstdout=%q\nstderr=%q", code, stdout, stderr)
	}
}

func TestSnapshotWithEscapesCommentsAndOtherValues(t *testing.T) {
	repo := newRepo(t, "app/a.ts")
	writeBaseline(t, repo, baselineDoc(idJSON("app/a.ts", "app.a", "defn/f", "!", "", 1)))
	snap := "; comment line\n{:version 1, :tested-at \"2026-12-24T10:45:35+02:00\" :flag true :none nil :ratio -1.5 " +
		":tags [:a \"b\\\\c\" \"tab\\t\" \"nl\\n\" \"cr\\r\"] " +
		`:outcomes {"[\"app/a.ts\",\"app.a\",\"defn/f\",3,4,\"!\",\"\"]" :survived} ` +
		`:forms [{:id "defn/f" :killed 0}]}`
	exe := fakeMutator(t, map[string]string{"app.a.edn": snap}, mutatorReport, "", 3)
	code, stdout, stderr := run(t, repo, exe, mutate.ModeFull)
	if code != 0 || stderr != "" || strings.Contains(stdout, "NEW ") || strings.Contains(stdout, "ABSENT") {
		t.Fatalf("code=%d\nstdout=%q\nstderr=%q", code, stdout, stderr)
	}
}

func TestOutputWithoutTrailingNewlineAndLongFailureTail(t *testing.T) {
	repo := newRepo(t, "app/a.ts")
	writeBaseline(t, repo, emptyBaseline)
	exe := fakeMutator(t, nil, "no newline", "", 0)
	code, stdout, _ := run(t, repo, exe, mutate.ModeFull)
	if code != 0 || stdout != "no newline\nNo new surviving mutants.\n" {
		t.Fatalf("code=%d stdout=%q", code, stdout)
	}
	var long strings.Builder
	for i := 1; i <= 30; i++ {
		fmt.Fprintf(&long, "line %02d\n", i)
	}
	exe = fakeMutator(t, nil, long.String(), "", 2)
	code, _, stderr := run(t, repo, exe, mutate.ModeFull)
	if code != 2 || strings.Contains(stderr, "line 10\n") || !strings.Contains(stderr, "line 11\n") || !strings.Contains(stderr, "line 30") {
		t.Fatalf("code=%d stderr=%q", code, stderr)
	}
}

func TestMissingSnapshotDirectoryHasNoSurvivors(t *testing.T) {
	repo := newRepo(t, "app/a.ts")
	writeBaseline(t, repo, baselineDoc(idJSON("app/a.ts", "app.a", "defn/f", ">", ">=", 1)))
	exe := fakeMutator(t, nil, "nothing\n", "", 0)
	code, stdout, stderr := run(t, repo, exe, mutate.ModeFull)
	want := "nothing\nNo new surviving mutants.\nABSENT app/a.ts app.a defn/f > -> >= (baseline 1)\n"
	if code != 0 || stderr != "" || stdout != want {
		t.Fatalf("code=%d\nstdout=%q\nstderr=%q", code, stdout, stderr)
	}
}

func TestSnapshotDirectoryUnreadableExits2(t *testing.T) {
	repo := newRepo(t, "app/a.ts")
	writeBaseline(t, repo, emptyBaseline)
	dir := filepath.Join(repo, "web", ".metrics", "mutate")
	if err := os.MkdirAll(filepath.Join(dir, "plain.edn.d"), 0o755); err != nil {
		t.Fatal(err)
	}
	if err := os.Symlink(filepath.Join(dir, "missing-target"), filepath.Join(dir, "broken.edn")); err != nil {
		t.Fatal(err)
	}
	exe := fakeMutator(t, nil, "ok\n", "", 0)
	code, _, stderr := run(t, repo, exe, mutate.ModeFull)
	if code != 2 || !strings.Contains(stderr, "snapshot:") {
		t.Fatalf("code=%d stderr=%q", code, stderr)
	}
}

// ── Invocation ────────────────────────────────────────────────────

func TestInvocationArguments(t *testing.T) {
	cases := map[mutate.Mode]string{
		mutate.ModeFull: "--root\n@WEB@\n--source-root\napp\n",
		mutate.ModeAll:  "--root\n@WEB@\n--source-root\napp\n--mutate-all\n",
	}
	for mode, want := range cases {
		repo := newRepo(t, "app/a.ts")
		writeBaseline(t, repo, emptyBaseline)
		exe := fakeMutator(t, nil, "ok\n", "", 0)
		if code, _, stderr := run(t, repo, exe, mode); code != 0 {
			t.Fatalf("mode %v: code=%d stderr=%q", mode, code, stderr)
		}
		web := filepath.Join(repo, "web")
		got := readFile(t, filepath.Join(web, "invoked-args"))
		if got != strings.ReplaceAll(want, "@WEB@", web) {
			t.Fatalf("mode %v: args=%q", mode, got)
		}
	}
}

func TestRelativeBaselinePathResolvesFromRepoRoot(t *testing.T) {
	repo := newRepo(t, "app/a.ts")
	writeBaseline(t, repo, emptyBaseline)
	exe := fakeMutator(t, nil, "ok\n", "", 0)
	var stdout, stderr bytes.Buffer
	code := mutate.Run(mutate.Config{
		RepoRoot: repo, WebRoot: "web", SourceRoot: "app",
		BaselinePath: "web/mutator-baseline.json", Mutator: exe,
		Mode: mutate.ModeFull, Stdout: &stdout, Stderr: &stderr,
	})
	if code != 0 {
		t.Fatalf("code=%d stderr=%q", code, stderr.String())
	}
}

func TestNilWritersDoNotPanic(t *testing.T) {
	repo := newRepo(t, "app/a.ts")
	writeBaseline(t, repo, emptyBaseline)
	code := mutate.Run(mutate.Config{
		RepoRoot: repo, WebRoot: "web", SourceRoot: "app",
		BaselinePath: baselinePath(repo), Mutator: "", Mode: mutate.ModeFull,
	})
	if code != 2 {
		t.Fatalf("code=%d", code)
	}
}

// ── Helpers ───────────────────────────────────────────────────────

const emptyBaseline = `{"tool":"mutator","identities":[]}`

const mutatorTable = "Function Namespace Killed Survived Uncovered Sites Score\nTotal 1 1 0 2 50.0%\n"

const mutatorReport = "SURVIVED  app/a.ts:2 > -> >=\n" + mutatorTable

func newRepo(t *testing.T, files ...string) string {
	t.Helper()
	repo := t.TempDir()
	for _, f := range files {
		writeFile(t, filepath.Join(repo, "web", f), "export const x = 1;\n")
	}
	return repo
}

func baselinePath(repo string) string {
	return filepath.Join(repo, "web", "mutator-baseline.json")
}

func writeBaseline(t *testing.T, repo, body string) {
	t.Helper()
	writeFile(t, baselinePath(repo), body)
}

func baselineDoc(ids ...string) string {
	return `{"tool":"mutator","commit":"264dc965fa79b60942018143e7e323b517635a69","source":"web/app","testCommand":"npm test","identities":[` +
		strings.Join(ids, ",") + `]}`
}

func idJSON(file, ns, form, orig, repl string, count int) string {
	return fmt.Sprintf(`{"file":%q,"namespace":%q,"form":%q,"original":%q,"replacement":%q,"count":%d}`,
		file, ns, form, orig, repl, count)
}

func outcomeKey(file, ns, form string, start, end int, orig, repl string) string {
	raw := fmt.Sprintf(`[%q,%q,%q,%d,%d,%q,%q]`, file, ns, form, start, end, orig, repl)
	raw = strings.ReplaceAll(raw, `\`, `\\`)
	return `"` + strings.ReplaceAll(raw, `"`, `\"`) + `"`
}

func survived(file, ns, form string, start, end int, orig, repl string) string {
	return outcomeKey(file, ns, form, start, end, orig, repl) + " :survived"
}

func killed(file, ns, form string, start, end int, orig, repl string) string {
	return outcomeKey(file, ns, form, start, end, orig, repl) + " :killed"
}

func snapshot(ns string, outcomes ...string) string {
	return fmt.Sprintf(`{:version 1 :source "x" :namespace %q :outcomes {%s} :forms []}`, ns, strings.Join(outcomes, " "))
}

// fakeMutator writes a shell script that records its arguments, writes the
// given snapshots under <root>/.metrics/mutate, prints stdout and stderr,
// and exits with status.
func fakeMutator(t *testing.T, snaps map[string]string, stdout, stderr string, status int) string {
	t.Helper()
	dir := t.TempDir()
	var b strings.Builder
	b.WriteString("#!/bin/sh\nset -e\nroot=\"$2\"\nprintf '%s\\n' \"$@\" > \"$root/invoked-args\"\n")
	names := make([]string, 0, len(snaps))
	for name := range snaps {
		names = append(names, name)
	}
	sort.Strings(names)
	for i, name := range names {
		src := filepath.Join(dir, fmt.Sprintf("snap%d", i))
		writeFile(t, src, snaps[name])
		dst := "$root/.metrics/mutate/" + name
		fmt.Fprintf(&b, "mkdir -p \"$(dirname \"%s\")\"\ncp '%s' \"%s\"\n", dst, src, dst)
	}
	out := filepath.Join(dir, "stdout")
	errOut := filepath.Join(dir, "stderr")
	writeFile(t, out, stdout)
	writeFile(t, errOut, stderr)
	fmt.Fprintf(&b, "cat '%s'\ncat '%s' >&2\nexit %d\n", out, errOut, status)
	exe := filepath.Join(dir, "mutator")
	if err := os.WriteFile(exe, []byte(b.String()), 0o755); err != nil {
		t.Fatal(err)
	}
	return exe
}

func run(t *testing.T, repo, exe string, mode mutate.Mode) (int, string, string) {
	t.Helper()
	var stdout, stderr bytes.Buffer
	code := mutate.Run(mutate.Config{
		RepoRoot:     repo,
		WebRoot:      "web",
		SourceRoot:   "app",
		BaselinePath: baselinePath(repo),
		Mutator:      exe,
		Mode:         mode,
		Stdout:       &stdout,
		Stderr:       &stderr,
	})
	return code, stdout.String(), stderr.String()
}

func writeFile(t *testing.T, path, body string) {
	t.Helper()
	if err := os.MkdirAll(filepath.Dir(path), 0o755); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(path, []byte(body), 0o644); err != nil {
		t.Fatal(err)
	}
}

func readFile(t *testing.T, path string) string {
	t.Helper()
	data, err := os.ReadFile(path)
	if err != nil {
		t.Fatal(err)
	}
	return string(data)
}
