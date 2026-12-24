package dry_test

import (
	"bytes"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"testing"

	"github.com/swarm-forge/swarm-forge/internal/dry"
)

const alphaTS = `export function chargeCard(amount: number, currency: string): number {
  const rate = lookupRate(currency);
  const fee = applyFee(amount, rate);
  const tax = applyTax(fee, currency);
  const total = add(fee, tax);
  const capped = cap(total, maxCharge(currency));
  const logged = audit(capped, currency);
  const settled = settle(logged, rate);
  return finalize(settled, currency);
}
`

const betaTS = `export function refundCard(value: number, code: string): number {
  const ratio = lookupRate(code);
  const cost = applyFee(value, ratio);
  const duty = applyTax(cost, code);
  const sum = add(cost, duty);
  const limited = cap(sum, maxCharge(code));
  const recorded = audit(limited, code);
  const closed = settle(recorded, ratio);
  return finalize(closed, code);
}
`

func TestIntegrationFixtures(t *testing.T) {
	if _, err := exec.LookPath("dryer"); err != nil {
		t.Skip("dryer not on PATH")
	}
	root, err := os.MkdirTemp("/tmp", "dryproof-")
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { os.RemoveAll(root) })

	dirty := filepath.Join(root, "dirty")
	clean := filepath.Join(root, "clean")
	writeSrc(t, dirty, "alpha.ts", alphaTS)
	writeSrc(t, dirty, "beta.ts", betaTS)
	writeSrc(t, clean, "alpha.ts", alphaTS)
	baseline := filepath.Join(root, "baseline.json")
	if err := os.WriteFile(baseline, []byte(`{"identities":[]}`), 0o644); err != nil {
		t.Fatal(err)
	}

	code, stdout, stderr := runTree(t, dirty, baseline)
	if code != 1 || stderr != "" || !strings.Contains(stdout, "NEW DUPLICATE score=1.00") ||
		!strings.Contains(stdout, "alpha.ts") || !strings.Contains(stdout, "beta.ts") {
		t.Fatalf("dirty code=%d\nstdout=%s\nstderr=%q", code, stdout, stderr)
	}

	code, stdout, stderr = runTree(t, clean, baseline)
	if code != 0 || stderr != "" || stdout != "No duplicate candidates found.\n" {
		t.Fatalf("clean code=%d\nstdout=%q\nstderr=%q", code, stdout, stderr)
	}
}

func runTree(t *testing.T, repo, baseline string) (int, string, string) {
	t.Helper()
	var stdout, stderr bytes.Buffer
	code := dry.Run(dry.Config{
		RepoRoot:     repo,
		SourceRoot:   ".",
		BaselinePath: baseline,
		Dryer:        "dryer",
		Stdout:       &stdout,
		Stderr:       &stderr,
	})
	return code, stdout.String(), stderr.String()
}

func writeSrc(t *testing.T, dir, name, body string) {
	t.Helper()
	if err := os.MkdirAll(dir, 0o755); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(dir, name), []byte(body), 0o644); err != nil {
		t.Fatal(err)
	}
}
