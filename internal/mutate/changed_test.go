package mutate_test

import (
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"testing"

	"github.com/swarm-forge/swarm-forge/internal/mutate"
)

func TestChangedPassesOnlyExistingAppFiles(t *testing.T) {
	repo := gitRepo(t, "app/keep.ts", "app/edit.ts", "app/drop.ts", "app/old.ts", "vite.config.ts", "tests/domain/a.test.ts")
	writeFile(t, filepath.Join(repo, "web", "app", "edit.ts"), "export const y = 2;\n")
	writeFile(t, filepath.Join(repo, "web", "app", "sub dir", "new.ts"), "export const z = 3;\n")
	writeFile(t, filepath.Join(repo, "web", "vite.config.ts"), "export default {};\n")
	writeFile(t, filepath.Join(repo, "web", "tests", "domain", "a.test.ts"), "// edited\n")
	writeFile(t, filepath.Join(repo, "README.md"), "outside web\n")
	mustRemove(t, filepath.Join(repo, "web", "app", "drop.ts"))
	git(t, repo, "mv", "web/app/old.ts", "web/app/renamed.ts")
	writeBaseline(t, repo, emptyBaseline)
	exe := fakeMutator(t, nil, "ok\n", "", 0)

	code, stdout, stderr := run(t, repo, exe, mutate.ModeChanged)
	if code != 0 || stderr != "" {
		t.Fatalf("code=%d stdout=%q stderr=%q", code, stdout, stderr)
	}
	web := filepath.Join(repo, "web")
	want := "--root\n" + web + "\napp/edit.ts\napp/renamed.ts\napp/sub dir/new.ts\n"
	if got := readFile(t, filepath.Join(web, "invoked-args")); got != want {
		t.Fatalf("args=%q\nwant=%q", got, want)
	}
}

func TestChangedWithNoAppChangesSkipsMutator(t *testing.T) {
	repo := gitRepo(t, "app/a.ts", "vite.config.ts")
	writeFile(t, filepath.Join(repo, "web", "vite.config.ts"), "export default {};\n")
	writeBaseline(t, repo, emptyBaseline)
	exe := fakeMutator(t, nil, "ok\n", "", 0)
	code, stdout, stderr := run(t, repo, exe, mutate.ModeChanged)
	if code != 0 || stderr != "" || stdout != "No changed files under web/app.\n" {
		t.Fatalf("code=%d stdout=%q stderr=%q", code, stdout, stderr)
	}
	if _, err := os.Stat(filepath.Join(repo, "web", "invoked-args")); !os.IsNotExist(err) {
		t.Fatalf("mutator was called: %v", err)
	}
}

func TestChangedComparesOnlyChangedFiles(t *testing.T) {
	repo := gitRepo(t, "app/a.ts", "app/b.ts")
	writeFile(t, filepath.Join(repo, "web", "app", "a.ts"), "export const a = 2;\n")
	writeBaseline(t, repo, baselineDoc(idJSON("app/a.ts", "app.a", "defn/f", ">", ">=", 1)))
	snaps := map[string]string{
		"app.a.edn": snapshot("app.a", survived("app/a.ts", "app.a", "defn/f", 1, 2, ">", ">=")),
		"app.b.edn": snapshot("app.b", survived("app/b.ts", "app.b", "defn/g", 1, 2, ">", ">=")),
	}
	exe := fakeMutator(t, snaps, mutatorReport, "", 3)
	code, stdout, stderr := run(t, repo, exe, mutate.ModeChanged)
	if code != 0 || stderr != "" || strings.Contains(stdout, "NEW ") || strings.Contains(stdout, "ABSENT") {
		t.Fatalf("code=%d stdout=%q stderr=%q", code, stdout, stderr)
	}
}

func TestChangedNoSourceFilesIsClean(t *testing.T) {
	repo := gitRepo(t, "app/a.ts")
	writeFile(t, filepath.Join(repo, "web", "app", "styles.css"), "a {}\n")
	writeBaseline(t, repo, emptyBaseline)
	exe := fakeMutator(t, nil, "No source files to mutate.\n", "", 0)
	code, stdout, stderr := run(t, repo, exe, mutate.ModeChanged)
	if code != 0 || stderr != "" || stdout != "No source files to mutate.\nNo new surviving mutants.\n" {
		t.Fatalf("code=%d stdout=%q stderr=%q", code, stdout, stderr)
	}
}

func TestChangedOutsideGitExits2(t *testing.T) {
	repo := newRepo(t, "app/a.ts")
	writeBaseline(t, repo, emptyBaseline)
	t.Setenv("GIT_CEILING_DIRECTORIES", filepath.Dir(repo))
	exe := fakeMutator(t, nil, "ok\n", "", 0)
	code, stdout, stderr := run(t, repo, exe, mutate.ModeChanged)
	if code != 2 || stdout != "" || !strings.Contains(stderr, "git:") {
		t.Fatalf("code=%d stdout=%q stderr=%q", code, stdout, stderr)
	}
}

func gitRepo(t *testing.T, files ...string) string {
	t.Helper()
	if _, err := exec.LookPath("git"); err != nil {
		t.Skip("git not on PATH")
	}
	repo := newRepo(t, files...)
	git(t, repo, "init", "-q")
	git(t, repo, "add", ".")
	git(t, repo, "-c", "user.email=t@example.com", "-c", "user.name=t", "commit", "-q", "-m", "init")
	return repo
}

func git(t *testing.T, repo string, args ...string) {
	t.Helper()
	cmd := exec.Command("git", append([]string{"-C", repo}, args...)...)
	if out, err := cmd.CombinedOutput(); err != nil {
		t.Fatalf("git %v: %v\n%s", args, err, out)
	}
}

func mustRemove(t *testing.T, path string) {
	t.Helper()
	if err := os.Remove(path); err != nil {
		t.Fatal(err)
	}
}
