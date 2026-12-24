package mutate

import (
	"bytes"
	"fmt"
	"os/exec"
	"path/filepath"
	"sort"
	"strings"
)

// changedFiles lists added and modified files under <web>/<sourceRoot>, as
// paths relative to web. Deletions and the old side of a rename are dropped.
// Mutator's own --changed is not used: it ignores --source-root.
func changedFiles(web, sourceRoot string) ([]string, error) {
	top, err := gitOutput(web, "rev-parse", "--show-toplevel")
	if err != nil {
		return nil, err
	}
	status, err := gitOutput(web, "status", "--porcelain", "-z", "--no-renames", "--untracked-files=all", "--", sourceRoot)
	if err != nil {
		return nil, err
	}
	return statusFiles(strings.TrimSpace(top), web, sourceRoot, status), nil
}

func statusFiles(top, web, sourceRoot, status string) []string {
	realWeb := resolved(web)
	var out []string
	for _, entry := range strings.Split(status, "\x00") {
		if rel, ok := statusEntry(top, realWeb, sourceRoot, entry); ok {
			out = append(out, rel)
		}
	}
	sort.Strings(out)
	return out
}

func statusEntry(top, web, sourceRoot, entry string) (string, bool) {
	if len(entry) <= 3 {
		return "", false
	}
	abs := filepath.Join(top, entry[3:])
	rel, err := filepath.Rel(web, abs)
	if err != nil {
		return "", false
	}
	rel = filepath.ToSlash(rel)
	return rel, underSource(rel, sourceRoot) && isRegular(abs)
}

func resolved(p string) string {
	if real, err := filepath.EvalSymlinks(p); err == nil {
		return real
	}
	return p
}

func gitOutput(dir string, args ...string) (string, error) {
	cmd := exec.Command("git", append([]string{"-C", dir}, args...)...)
	var stdout, stderr bytes.Buffer
	cmd.Stdout = &stdout
	cmd.Stderr = &stderr
	if err := cmd.Run(); err != nil {
		return "", fmt.Errorf("git: %v: %s", err, strings.TrimSpace(stderr.String()))
	}
	return stdout.String(), nil
}
