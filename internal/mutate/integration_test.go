package mutate_test

import (
	"bytes"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"testing"

	"github.com/swarm-forge/swarm-forge/internal/mutate"
)

const calcTS = `export function atLeast(a: number, b: number): boolean {
  return a >= b;
}
`

const dirtyTest = `import { expect, test } from "vitest";
import { atLeast } from "../app/calc";

test("larger is at least smaller", () => {
  expect(atLeast(5, 1)).toBe(true);
});
`

const cleanTest = dirtyTest + `
test("equal is at least", () => {
  expect(atLeast(1, 1)).toBe(true);
});

test("smaller is not at least", () => {
  expect(atLeast(0, 1)).toBe(false);
});
`

const proofPackage = `{
  "name": "mutator-proof",
  "private": true,
  "type": "module",
  "scripts": {
    "test": "vitest run",
    "coverage": "vitest run --coverage --coverage.provider=v8 --coverage.reporter=lcov --coverage.include=app/**"
  },
  "devDependencies": {
    "@vitest/coverage-v8": "5.1.2",
    "vitest": "5.1.2"
  }
}
`

// TestIntegrationFixtures runs the real mutator on the fixture proof trees.
// Each tree is a repo whose web root holds app/calc.ts and a Vitest test.
func TestIntegrationFixtures(t *testing.T) {
	if testing.Short() {
		t.Skip("integration test skipped in -short mode")
	}
	for _, tool := range []string{"mutator", "npm"} {
		if _, err := exec.LookPath(tool); err != nil {
			t.Skipf("%s not on PATH", tool)
		}
	}
	root, err := os.MkdirTemp("/tmp", "mutproof-")
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { os.RemoveAll(root) })

	dirty := proofTree(t, filepath.Join(root, "dirty"), dirtyTest)
	clean := proofTree(t, filepath.Join(root, "clean"), cleanTest)

	code, stdout, stderr := runReal(dirty)
	if code != 1 || !strings.Contains(stdout, "NEW SURVIVED app/calc.ts app.calc defn/atLeast >= -> > (count 1, baseline 0)") ||
		!strings.Contains(stdout, "  SURVIVED  app/calc.ts:2 >= -> >") {
		t.Fatalf("dirty code=%d\nstdout=%s\nstderr=%s", code, stdout, stderr)
	}

	code, stdout, stderr = runReal(clean)
	if code != 0 || !strings.Contains(stdout, "KILLED    app/calc.ts:2 >= -> >") ||
		!strings.HasSuffix(stdout, "No new surviving mutants.\n") {
		t.Fatalf("clean code=%d\nstdout=%s\nstderr=%s", code, stdout, stderr)
	}
}

func proofTree(t *testing.T, repo, testBody string) string {
	t.Helper()
	web := filepath.Join(repo, "web")
	writeFile(t, filepath.Join(web, "package.json"), proofPackage)
	writeFile(t, filepath.Join(web, "app", "calc.ts"), calcTS)
	writeFile(t, filepath.Join(web, "tests", "calc.test.ts"), testBody)
	writeFile(t, filepath.Join(web, "mise.toml"), "[tools]\nnode = \"24\"\n")
	writeBaseline(t, repo, emptyBaseline)
	cmd := exec.Command("npm", "install", "--no-audit", "--no-fund", "--silent")
	cmd.Dir = web
	if out, err := cmd.CombinedOutput(); err != nil {
		t.Skipf("npm install unavailable: %v\n%s", err, out)
	}
	return repo
}

func runReal(repo string) (int, string, string) {
	var stdout, stderr bytes.Buffer
	code := mutate.Run(mutate.Config{
		RepoRoot:     repo,
		WebRoot:      "web",
		SourceRoot:   "app",
		BaselinePath: baselinePath(repo),
		Mutator:      "mutator",
		Mode:         mutate.ModeFull,
		Stdout:       &stdout,
		Stderr:       &stderr,
	})
	return code, stdout.String(), stderr.String()
}
