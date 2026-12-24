package dry_test

import (
	"bytes"
	"fmt"
	"io"
	"os"
	"path/filepath"
	"strings"
	"testing"

	"github.com/swarm-forge/swarm-forge/internal/dry"
)

func TestParseArgsRejectsExtraArguments(t *testing.T) {
	for _, args := range [][]string{{"extra"}, {"--threshold", "0.9"}} {
		var stderr bytes.Buffer
		_, err := dry.ParseArgs(args, &stderr)
		if err == nil {
			t.Fatalf("ParseArgs(%v) succeeded", args)
		}
		if !strings.Contains(stderr.String(), "unexpected arguments") {
			t.Fatalf("stderr = %q", stderr.String())
		}
	}
}

func TestParseArgsDefaults(t *testing.T) {
	cwd, err := os.Getwd()
	if err != nil {
		t.Fatal(err)
	}
	cfg, err := dry.ParseArgs(nil, io.Discard)
	if err != nil {
		t.Fatal(err)
	}
	if cfg.RepoRoot != cwd || cfg.SourceRoot != "web/app" ||
		cfg.BaselinePath != "web/dryer-baseline.json" || cfg.Dryer != "dryer" {
		t.Fatalf("defaults = %+v", cfg)
	}
}

func TestMissingDryer(t *testing.T) {
	repo := t.TempDir()
	code, stdout, stderr := runDry(t, repo, "dryer-not-installed-xyz", repo+"/baseline.json", "web/app")
	if code != 2 || stdout != "" || !strings.Contains(stderr, "executable not found") {
		t.Fatalf("code=%d stdout=%q stderr=%q", code, stdout, stderr)
	}
}

func TestSubsetOfBaselineExits0(t *testing.T) {
	edn := `{:candidates [
 {:score 1.0
  :language "typescript"
  :left {:file "a.ts", :start-line 1, :end-line 10}
  :right {:file "b.ts", :start-line 2, :end-line 11}
  :left-nodes 40
  :right-nodes 42}
]}`
	base := baselineDoc(
		idJSON("typescript", "1.00", "a.ts", 40, "b.ts", 42, 1),
		idJSON("typescript", "0.89", "web/app/a.tsx", 40, "web/app/b.tsx", 42, 1),
	)
	code, stdout, stderr := runEDN(t, edn, base, "web/app")
	want := "DUPLICATE score=1.00\n  a.ts:1-10\n  b.ts:2-11\n\nABSENT score=0.89\n  web/app/a.tsx nodes=40\n  web/app/b.tsx nodes=42\n"
	if code != 0 || stdout != want || stderr != "" {
		t.Fatalf("code=%d\nstdout=%q\nstderr=%q\nwant=%q", code, stdout, stderr, want)
	}
}

func TestNewIdentityExits1(t *testing.T) {
	edn := `{:candidates [
 {:score 1.0
  :language "typescript"
  :left {:file "a.ts", :start-line 1, :end-line 10}
  :right {:file "b.ts", :start-line 1, :end-line 10}
  :left-nodes 40
  :right-nodes 42}
 {:score 0.872727272727
  :language "typescript"
  :left {:file "c.ts", :start-line 1, :end-line 8}
  :right {:file "d.ts", :start-line 1, :end-line 8}
  :left-nodes 30
  :right-nodes 31}
]}`
	base := baselineDoc(idJSON("typescript", "1.00", "a.ts", 40, "b.ts", 42, 1))
	code, stdout, stderr := runEDN(t, edn, base, "web/app")
	want := "NEW DUPLICATE score=0.87\n  c.ts:1-8\n  d.ts:1-8\n"
	if code != 1 || stdout != want || stderr != "" {
		t.Fatalf("code=%d\nstdout=%q\nstderr=%q", code, stdout, stderr)
	}
}

func TestHigherCountExits1(t *testing.T) {
	edn := `{:candidates [
 {:score 1.0
  :language "typescript"
  :left {:file "a.ts", :start-line 1, :end-line 4}
  :right {:file "a.ts", :start-line 10, :end-line 14}
  :left-nodes 54
  :right-nodes 54}
 {:score 1.0
  :language "typescript"
  :left {:file "a.ts", :start-line 20, :end-line 24}
  :right {:file "a.ts", :start-line 30, :end-line 34}
  :left-nodes 54
  :right-nodes 54}
]}`
	wantFail := "NEW DUPLICATE score=1.00\n  a.ts:1-4\n  a.ts:10-14\n\nNEW DUPLICATE score=1.00\n  a.ts:20-24\n  a.ts:30-34\n"
	code, stdout, stderr := runEDN(t, edn, baselineDoc(idJSON("typescript", "1.00", "a.ts", 54, "a.ts", 54, 1)), "web/app")
	if code != 1 || stdout != wantFail || stderr != "" {
		t.Fatalf("above: code=%d\nstdout=%q\nstderr=%q", code, stdout, stderr)
	}
	wantOK := "DUPLICATE score=1.00\n  a.ts:1-4\n  a.ts:10-14\n\nDUPLICATE score=1.00\n  a.ts:20-24\n  a.ts:30-34\n"
	code, stdout, stderr = runEDN(t, edn, baselineDoc(idJSON("typescript", "1.00", "a.ts", 54, "a.ts", 54, 2)), "web/app")
	if code != 0 || stdout != wantOK || stderr != "" {
		t.Fatalf("equal: code=%d\nstdout=%q\nstderr=%q", code, stdout, stderr)
	}
}

func TestLowerCountStaysClean(t *testing.T) {
	edn := `{:candidates [
 {:score 1.0
  :language "typescript"
  :left {:file "a.ts", :start-line 1, :end-line 4}
  :right {:file "a.ts", :start-line 10, :end-line 14}
  :left-nodes 54
  :right-nodes 54}
]}`
	code, stdout, stderr := runEDN(t, edn, baselineDoc(idJSON("typescript", "1.00", "a.ts", 54, "a.ts", 54, 3)), "web/app")
	want := "DUPLICATE score=1.00\n  a.ts:1-4\n  a.ts:10-14\n"
	if code != 0 || stdout != want || stderr != "" {
		t.Fatalf("code=%d\nstdout=%q\nstderr=%q", code, stdout, stderr)
	}
}

func TestLineNumbersDoNotChangeIdentity(t *testing.T) {
	base := baselineDoc(idJSON("typescript", "1.00", "a.ts", 40, "b.ts", 42, 1))
	first := pairEDN("a.ts", 1, 10, "b.ts", 2, 11, 40, 42, "1.0")
	second := pairEDN("a.ts", 50, 60, "b.ts", 70, 80, 40, 42, "1.0")
	code, stdout, stderr := runEDN(t, first, base, "web/app")
	if code != 0 || stderr != "" || strings.Contains(stdout, "NEW ") || strings.Contains(stdout, "ABSENT") {
		t.Fatalf("first code=%d\nstdout=%q\nstderr=%q", code, stdout, stderr)
	}
	if !strings.Contains(stdout, "a.ts:1-10") {
		t.Fatalf("stdout=%q", stdout)
	}
	code, stdout, stderr = runEDN(t, second, base, "web/app")
	if code != 0 || stderr != "" || strings.Contains(stdout, "NEW ") || strings.Contains(stdout, "ABSENT") {
		t.Fatalf("second code=%d\nstdout=%q\nstderr=%q", code, stdout, stderr)
	}
	if !strings.Contains(stdout, "a.ts:50-60") || strings.Contains(stdout, "a.ts:1-10") {
		t.Fatalf("stdout=%q", stdout)
	}
}

func TestSwappedSidesStayClean(t *testing.T) {
	edn := `{:candidates [
 {:score 0.872727272727
  :language "typescript"
  :left {:file "b.ts", :start-line 4, :end-line 14}
  :right {:file "a.ts", :start-line 3, :end-line 13}
  :left-nodes 42
  :right-nodes 40}
]}`
	base := baselineDoc(idJSON("typescript", "0.87", "a.ts", 40, "b.ts", 42, 1))
	code, stdout, stderr := runEDN(t, edn, base, "web/app")
	want := "DUPLICATE score=0.87\n  b.ts:4-14\n  a.ts:3-13\n"
	if code != 0 || stdout != want || stderr != "" {
		t.Fatalf("code=%d\nstdout=%q\nstderr=%q", code, stdout, stderr)
	}
}

func TestSameFileOrdersByNodeCount(t *testing.T) {
	edn := `{:candidates [
 {:score 1.0
  :language "typescript"
  :left {:file "a.ts", :start-line 1, :end-line 8}
  :right {:file "a.ts", :start-line 20, :end-line 28}
  :left-nodes 50
  :right-nodes 40}
]}`
	base := baselineDoc(idJSON("typescript", "1.00", "a.ts", 50, "a.ts", 40, 1))
	code, stdout, stderr := runEDN(t, edn, base, "web/app")
	want := "DUPLICATE score=1.00\n  a.ts:1-8\n  a.ts:20-28\n"
	if code != 0 || stdout != want || stderr != "" {
		t.Fatalf("code=%d\nstdout=%q\nstderr=%q", code, stdout, stderr)
	}
}

func TestEmptyReportPrintsAbsent(t *testing.T) {
	base := baselineDoc(idJSON("typescript", "0.89", "web/app/a.tsx", 40, "web/app/b.tsx", 42, 1))
	code, stdout, stderr := runEDN(t, "{:candidates []}\n", base, "web/app")
	want := "No duplicate candidates found.\n\nABSENT score=0.89\n  web/app/a.tsx nodes=40\n  web/app/b.tsx nodes=42\n"
	if code != 0 || stdout != want || stderr != "" {
		t.Fatalf("code=%d\nstdout=%q\nstderr=%q", code, stdout, stderr)
	}
}

func TestEmptyBaselineAndEmptyReport(t *testing.T) {
	code, stdout, stderr := runEDN(t, "{:candidates []}\n", `{"identities":[]}`, "web/app")
	if code != 0 || stdout != "No duplicate candidates found.\n" || stderr != "" {
		t.Fatalf("code=%d\nstdout=%q\nstderr=%q", code, stdout, stderr)
	}
}

func TestNoSourceFilesExits2(t *testing.T) {
	repo := t.TempDir()
	script := `#!/bin/sh
mkdir -p "$2/.metrics"
printf '%s\n' '{:candidates []}' > "$2/.metrics/dry.edn"
echo "No source files to analyze."
exit 0
`
	dryer := writeExe(t, script)
	base := writeBaseline(t, repo, `{"identities":[]}`)
	code, stdout, stderr := runDry(t, repo, dryer, base, "web/app")
	if code != 2 || stdout != "" || !strings.Contains(stderr, "No source files to analyze.") {
		t.Fatalf("code=%d stdout=%q stderr=%q", code, stdout, stderr)
	}
}

func TestMalformedBaselineExits2(t *testing.T) {
	cases := []string{
		`{`,
		`{"identities":"no"}`,
		`{"identities":[{"language":"typescript","score":1}]}`,
		`{"identities":[{"language":"typescript","score":"1.00","left":{"file":"a.ts","nodes":1},"right":{"file":"b.ts","nodes":1},"count":1}]}`,
	}
	edn := "{:candidates []}\n"
	for _, in := range cases {
		code, stdout, stderr := runEDN(t, edn, in, "web/app")
		if code != 2 || stdout != "" || !strings.Contains(stderr, "malformed") {
			t.Fatalf("baseline %q: code=%d stdout=%q stderr=%q", in, code, stdout, stderr)
		}
	}
}

func TestUnparsableEDNExits2(t *testing.T) {
	base := `{"identities":[]}`
	for _, edn := range []string{"not edn", "{:candidates", "{:candidates []} trailing"} {
		code, stdout, stderr := runEDN(t, edn, base, "web/app")
		if code != 2 || stdout != "" || !strings.Contains(stderr, "edn:") {
			t.Fatalf("edn %q: code=%d stdout=%q stderr=%q", edn, code, stdout, stderr)
		}
	}
}

func TestMissingMetricsAndBaseline(t *testing.T) {
	repo := t.TempDir()
	dryer := writeExe(t, "#!/bin/sh\necho ok\nexit 0\n")
	code, stdout, stderr := runDry(t, repo, dryer, filepath.Join(repo, "missing.json"), "web/app")
	if code != 2 || stdout != "" || !strings.Contains(stderr, "metrics:") {
		t.Fatalf("metrics: code=%d stdout=%q stderr=%q", code, stdout, stderr)
	}
	dryer = writeExe(t, ednStub("{:candidates []}\n"))
	code, stdout, stderr = runDry(t, repo, dryer, filepath.Join(repo, "missing.json"), "web/app")
	if code != 2 || stdout != "" || !strings.Contains(stderr, "baseline:") {
		t.Fatalf("baseline: code=%d stdout=%q stderr=%q", code, stdout, stderr)
	}
}

func TestDryerNonZeroExit(t *testing.T) {
	repo := t.TempDir()
	dryer := writeExe(t, "#!/bin/sh\necho 'usage error' >&2\nexit 1\n")
	code, stdout, stderr := runDry(t, repo, dryer, filepath.Join(repo, "baseline.json"), "web/app")
	if code != 2 || stdout != "" || !strings.Contains(stderr, "exit status 1") {
		t.Fatalf("code=%d stdout=%q stderr=%q", code, stdout, stderr)
	}
}

func TestEscapedEDNString(t *testing.T) {
	edn := "{:candidates [\n {:score 1.0\n  :language \"typescript\"\n  :left {:file \"a\\\"b.ts\", :start-line 1, :end-line 4}\n  :right {:file \"c.ts\", :start-line 1, :end-line 4}\n  :left-nodes 20\n  :right-nodes 21}\n]}\n"
	base := baselineDoc(idJSON("typescript", "1.00", "a\"b.ts", 20, "c.ts", 21, 1))
	code, stdout, stderr := runEDN(t, edn, base, "web/app")
	want := "DUPLICATE score=1.00\n  a\"b.ts:1-4\n  c.ts:1-4\n"
	if code != 0 || stdout != want || stderr != "" {
		t.Fatalf("code=%d\nstdout=%q\nstderr=%q", code, stdout, stderr)
	}
}

func TestInvocationAndShopGrouping(t *testing.T) {
	base := baselineDoc(
		idJSON("typescript", "1.00", "web/app/domain/place-order.ts", 48, "web/app/domain/place-order.ts", 48, 1),
		idJSON("typescript", "1.00", "web/app/routes/checkout-details.tsx", 61, "web/app/routes/checkout-payment.tsx", 61, 1),
		idJSON("typescript", "1.00", "web/app/routes/checkout-details.tsx", 61, "web/app/routes/checkout-review.tsx", 61, 1),
		idJSON("typescript", "1.00", "web/app/routes/checkout-payment.tsx", 61, "web/app/routes/checkout-review.tsx", 61, 1),
		idJSON("typescript", "1.00", "web/app/server/adapters.server.ts", 70, "web/app/server/adapters.server.ts", 70, 1),
		idJSON("typescript", "1.00", "web/app/server/configure.server.ts", 54, "web/app/server/configure.server.ts", 54, 3),
		idJSON("typescript", "0.87", "web/app/routes/dashboard.tsx", 177, "web/app/routes/configure-type.tsx", 114, 1),
	)
	repo := t.TempDir()
	dryer := writeExe(t, ednStub(shopEDN))
	path := writeBaseline(t, repo, base)
	code, stdout, stderr := runDry(t, repo, dryer, path, "web/app")
	if code != 0 || stderr != "" {
		t.Fatalf("code=%d\nstdout=%s\nstderr=%q", code, stdout, stderr)
	}
	if strings.Count(stdout, "DUPLICATE score=") != 9 || strings.Contains(stdout, "ABSENT") || strings.Contains(stdout, "NEW ") {
		t.Fatalf("stdout=%s", stdout)
	}
	if !strings.HasPrefix(stdout, "DUPLICATE score=1.00\n  web/app/domain/place-order.ts:185-192\n  web/app/domain/place-order.ts:194-201\n") {
		t.Fatalf("prefix=%q", stdout)
	}
	if !strings.Contains(stdout, "DUPLICATE score=0.87\n  web/app/routes/configure-type.tsx:28-35\n  web/app/routes/dashboard.tsx:18-29\n") {
		t.Fatalf("missing rounded pair\n%s", stdout)
	}
	args, err := os.ReadFile(filepath.Join(repo, "invoked-args"))
	if err != nil {
		t.Fatal(err)
	}
	wantArgs := "--root\n" + repo + "\n--source-root\nweb/app\n--edn\n"
	if string(args) != wantArgs {
		t.Fatalf("args=%q", args)
	}

	raised := baselineDoc(
		idJSON("typescript", "1.00", "web/app/domain/place-order.ts", 48, "web/app/domain/place-order.ts", 48, 1),
		idJSON("typescript", "1.00", "web/app/routes/checkout-details.tsx", 61, "web/app/routes/checkout-payment.tsx", 61, 1),
		idJSON("typescript", "1.00", "web/app/routes/checkout-details.tsx", 61, "web/app/routes/checkout-review.tsx", 61, 1),
		idJSON("typescript", "1.00", "web/app/routes/checkout-payment.tsx", 61, "web/app/routes/checkout-review.tsx", 61, 1),
		idJSON("typescript", "1.00", "web/app/server/adapters.server.ts", 70, "web/app/server/adapters.server.ts", 70, 1),
		idJSON("typescript", "1.00", "web/app/server/configure.server.ts", 54, "web/app/server/configure.server.ts", 54, 2),
		idJSON("typescript", "0.87", "web/app/routes/configure-type.tsx", 114, "web/app/routes/dashboard.tsx", 177, 1),
	)
	code, stdout, stderr = runEDN(t, shopEDN, raised, "web/app")
	if code != 1 || stderr != "" || strings.Count(stdout, "NEW DUPLICATE") != 3 || strings.Contains(stdout, "place-order") || strings.Contains(stdout, "ABSENT") {
		t.Fatalf("raised code=%d\nstdout=%s\nstderr=%q", code, stdout, stderr)
	}
}

func pairEDN(left string, ls, le int, right string, rs, re, ln, rn int, score string) string {
	return fmt.Sprintf("{:candidates [\n {:score %s\n  :language \"typescript\"\n  :left {:file \"%s\", :start-line %d, :end-line %d}\n  :right {:file \"%s\", :start-line %d, :end-line %d}\n  :left-nodes %d\n  :right-nodes %d}\n]}\n",
		score, left, ls, le, right, rs, re, ln, rn)
}

func baselineDoc(identities ...string) string {
	return `{"tool":"dryer","commit":"ad371d460854b937039410d2c3889a4da94a753a","source":"web/app","threshold":0.82,"minLines":4,"minNodes":20,"identities":[` +
		strings.Join(identities, ",") + `]}`
}

func idJSON(lang, score, leftFile string, leftNodes int, rightFile string, rightNodes, count int) string {
	return fmt.Sprintf(`{"language":%q,"score":%s,"left":{"file":%q,"nodes":%d},"right":{"file":%q,"nodes":%d},"count":%d}`,
		lang, score, leftFile, leftNodes, rightFile, rightNodes, count)
}

func runEDN(t *testing.T, edn, baseline, source string) (int, string, string) {
	t.Helper()
	repo := t.TempDir()
	dryer := writeExe(t, ednStub(edn))
	path := writeBaseline(t, repo, baseline)
	return runDry(t, repo, dryer, path, source)
}

func runDry(t *testing.T, repo, dryer, baseline, source string) (int, string, string) {
	t.Helper()
	var stdout, stderr bytes.Buffer
	code := dry.Run(dry.Config{
		RepoRoot:     repo,
		SourceRoot:   source,
		BaselinePath: baseline,
		Dryer:        dryer,
		Stdout:       &stdout,
		Stderr:       &stderr,
	})
	return code, stdout.String(), stderr.String()
}

func writeExe(t *testing.T, body string) string {
	t.Helper()
	path := filepath.Join(t.TempDir(), "dryer")
	if err := os.WriteFile(path, []byte(body), 0o755); err != nil {
		t.Fatal(err)
	}
	return path
}

func writeBaseline(t *testing.T, dir, body string) string {
	t.Helper()
	path := filepath.Join(dir, "baseline.json")
	if err := os.WriteFile(path, []byte(body), 0o644); err != nil {
		t.Fatal(err)
	}
	return path
}

func ednStub(edn string) string {
	return strings.ReplaceAll(`#!/bin/sh
if [ "$1" != "--root" ] || [ "$3" != "--source-root" ] || [ "$5" != "--edn" ] || [ "$#" -ne 5 ]; then
  echo "bad args: $*" >&2
  exit 1
fi
mkdir -p "$2/.metrics"
printf '%s\n' "$@" > "$2/invoked-args"
cat > "$2/.metrics/dry.edn" << 'END_EDN'
@@EDN@@
END_EDN
exit 0
`, "@@EDN@@", strings.TrimRight(edn, "\n"))
}

const shopEDN = `{:candidates [
 {:score 1.0
  :language "typescript"
  :left {:file "web/app/domain/place-order.ts", :start-line 185, :end-line 192}
  :right {:file "web/app/domain/place-order.ts", :start-line 194, :end-line 201}
  :left-nodes 48
  :right-nodes 48}
 {:score 1.0
  :language "typescript"
  :left {:file "web/app/routes/checkout-details.tsx", :start-line 52, :end-line 57}
  :right {:file "web/app/routes/checkout-payment.tsx", :start-line 29, :end-line 34}
  :left-nodes 61
  :right-nodes 61}
 {:score 1.0
  :language "typescript"
  :left {:file "web/app/routes/checkout-details.tsx", :start-line 52, :end-line 57}
  :right {:file "web/app/routes/checkout-review.tsx", :start-line 51, :end-line 56}
  :left-nodes 61
  :right-nodes 61}
 {:score 1.0
  :language "typescript"
  :left {:file "web/app/routes/checkout-payment.tsx", :start-line 29, :end-line 34}
  :right {:file "web/app/routes/checkout-review.tsx", :start-line 51, :end-line 56}
  :left-nodes 61
  :right-nodes 61}
 {:score 1.0
  :language "typescript"
  :left {:file "web/app/server/adapters.server.ts", :start-line 86, :end-line 95}
  :right {:file "web/app/server/adapters.server.ts", :start-line 98, :end-line 107}
  :left-nodes 70
  :right-nodes 70}
 {:score 1.0
  :language "typescript"
  :left {:file "web/app/server/configure.server.ts", :start-line 86, :end-line 90}
  :right {:file "web/app/server/configure.server.ts", :start-line 92, :end-line 96}
  :left-nodes 54
  :right-nodes 54}
 {:score 1.0
  :language "typescript"
  :left {:file "web/app/server/configure.server.ts", :start-line 86, :end-line 90}
  :right {:file "web/app/server/configure.server.ts", :start-line 98, :end-line 102}
  :left-nodes 54
  :right-nodes 54}
 {:score 1.0
  :language "typescript"
  :left {:file "web/app/server/configure.server.ts", :start-line 92, :end-line 96}
  :right {:file "web/app/server/configure.server.ts", :start-line 98, :end-line 102}
  :left-nodes 54
  :right-nodes 54}
 {:score 0.872727272727
  :language "typescript"
  :left {:file "web/app/routes/configure-type.tsx", :start-line 28, :end-line 35}
  :right {:file "web/app/routes/dashboard.tsx", :start-line 18, :end-line 29}
  :left-nodes 114
  :right-nodes 177}
]}
`
