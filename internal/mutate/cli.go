package mutate

import (
	"bytes"
	"errors"
	"fmt"
	"io"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
)

// Mode selects which sites the gate runs.
type Mode int

const (
	// ModeFull runs mutator over all of web/app (differential once a snapshot exists).
	ModeFull Mode = iota
	// ModeChanged runs mutator on added and modified web/app files only.
	ModeChanged
	// ModeAll runs every covered site in web/app, including ones already killed.
	ModeAll
)

var modeFlags = map[string]Mode{"--changed": ModeChanged, "--all": ModeAll}

const noSources = "No source files to mutate."

// Config is one gate run. Tests set the fields directly. ParseArgs fills
// the defaults the CLI uses.
type Config struct {
	RepoRoot     string
	WebRoot      string
	SourceRoot   string
	BaselinePath string
	Mutator      string
	Mode         Mode
	Stdout       io.Writer
	Stderr       io.Writer
}

type invocation struct {
	web   string
	args  []string
	files map[string]bool
}

// ParseArgs accepts no argument, --changed, or --all.
func ParseArgs(args []string, stderr io.Writer) (Config, error) {
	mode, err := parseMode(args)
	if err != nil {
		fmt.Fprintf(stderr, "swarmforge mutate: %v\n", err)
		return Config{}, err
	}
	root, err := os.Getwd()
	if err != nil {
		fmt.Fprintf(stderr, "swarmforge mutate: %v\n", err)
		return Config{}, err
	}
	return Config{
		RepoRoot:     root,
		WebRoot:      "web",
		SourceRoot:   "app",
		BaselinePath: "web/mutator-baseline.json",
		Mutator:      "mutator",
		Mode:         mode,
	}, nil
}

func parseMode(args []string) (Mode, error) {
	if len(args) == 0 {
		return ModeFull, nil
	}
	mode, ok := modeFlags[args[0]]
	if !ok || len(args) > 1 {
		return ModeFull, fmt.Errorf("unexpected arguments: %s (use --changed or --all)", strings.Join(args, " "))
	}
	return mode, nil
}

// Run executes the gate and returns the process exit code.
func Run(cfg Config) int {
	cfg = withWriters(cfg)
	inv, code, done := prepare(cfg)
	if done {
		return code
	}
	out, ok := invoke(cfg, inv)
	if !ok {
		return 2
	}
	return judge(cfg, inv, out)
}

func withWriters(cfg Config) Config {
	if cfg.Stdout == nil {
		cfg.Stdout = io.Discard
	}
	if cfg.Stderr == nil {
		cfg.Stderr = io.Discard
	}
	return cfg
}

func prepare(cfg Config) (invocation, int, bool) {
	web, err := filepath.Abs(filepath.Join(cfg.RepoRoot, cfg.WebRoot))
	if err != nil {
		fmt.Fprintln(cfg.Stderr, err)
		return invocation{}, 2, true
	}
	if cfg.Mode == ModeChanged {
		return prepareChanged(cfg, web)
	}
	return fullInvocation(cfg, web), 0, false
}

func fullInvocation(cfg Config, web string) invocation {
	args := []string{"--root", web, "--source-root", cfg.SourceRoot}
	if cfg.Mode == ModeAll {
		args = append(args, "--mutate-all")
	}
	return invocation{web: web, args: args}
}

func prepareChanged(cfg Config, web string) (invocation, int, bool) {
	files, err := changedFiles(web, cfg.SourceRoot)
	if err != nil {
		fmt.Fprintln(cfg.Stderr, err)
		return invocation{}, 2, true
	}
	if len(files) == 0 {
		fmt.Fprintf(cfg.Stdout, "No changed files under %s.\n", slashJoin(cfg.WebRoot, cfg.SourceRoot))
		return invocation{}, 0, true
	}
	return changedInvocation(web, files), 0, false
}

func changedInvocation(web string, files []string) invocation {
	set := make(map[string]bool, len(files))
	for _, f := range files {
		set[f] = true
	}
	return invocation{web: web, args: append([]string{"--root", web}, files...), files: set}
}

func slashJoin(parts ...string) string {
	return filepath.ToSlash(filepath.Join(parts...))
}

// invoke runs mutator. Exit 0 and 3 continue to the comparison.
func invoke(cfg Config, inv invocation) (string, bool) {
	out, errOut, err := runMutator(cfg.Mutator, inv.args)
	if mutatorFailed(err) {
		writeMutatorErr(cfg, out, errOut, err)
		return "", false
	}
	if emptyScan(cfg.Mode, out) {
		fmt.Fprintln(cfg.Stderr, noSources)
		return "", false
	}
	return out, true
}

// mutatorFailed is true for any outcome other than exit 0 or exit 3 (survivors).
func mutatorFailed(err error) bool {
	return err != nil && exitCode(err) != 3
}

// emptyScan is a full or --all run that found nothing to mutate.
func emptyScan(mode Mode, out string) bool {
	return mode != ModeChanged && hasLine(out, noSources)
}

func runMutator(name string, args []string) (string, string, error) {
	if name == "" {
		return "", "", exec.ErrNotFound
	}
	cmd := exec.Command(name, args...)
	var stdout, stderr bytes.Buffer
	cmd.Stdout = &stdout
	cmd.Stderr = &stderr
	err := cmd.Run()
	return stdout.String(), stderr.String(), err
}

func exitCode(err error) int {
	var exitErr *exec.ExitError
	if errors.As(err, &exitErr) {
		return exitErr.ExitCode()
	}
	return -1
}

func writeMutatorErr(cfg Config, out, errOut string, err error) {
	if errors.Is(err, exec.ErrNotFound) || errors.Is(err, os.ErrNotExist) {
		fmt.Fprintf(cfg.Stderr, "mutator: executable not found: %s\n", cfg.Mutator)
		return
	}
	fmt.Fprintf(cfg.Stderr, "mutator: %v\n", err)
	writeTrimmed(cfg.Stderr, errOut)
	writeTrimmed(cfg.Stderr, lastLines(out, 20))
}

func writeTrimmed(w io.Writer, s string) {
	if msg := strings.TrimSpace(s); msg != "" {
		fmt.Fprintln(w, msg)
	}
}

func judge(cfg Config, inv invocation, out string) int {
	v, err := compare(cfg, inv)
	if err != nil {
		fmt.Fprintln(cfg.Stderr, err)
		return 2
	}
	io.WriteString(cfg.Stdout, withNewline(out))
	if len(v.fresh) > 0 {
		io.WriteString(cfg.Stdout, failReport(v, out))
		return 1
	}
	io.WriteString(cfg.Stdout, cleanReport(v, cfg.Mode != ModeChanged))
	return 0
}

func compare(cfg Config, inv invocation) (verdict, error) {
	base, err := readBaseline(baselineFile(cfg))
	if err != nil {
		return verdict{}, err
	}
	survivors, err := readSurvivors(inv.web, cfg.SourceRoot)
	if err != nil {
		return verdict{}, err
	}
	return decide(onlyFiles(survivors, inv.files), base), nil
}

func baselineFile(cfg Config) string {
	if filepath.IsAbs(cfg.BaselinePath) {
		return cfg.BaselinePath
	}
	return filepath.Join(cfg.RepoRoot, cfg.BaselinePath)
}

// onlyFiles keeps survivors in the given files. A nil set keeps everything.
func onlyFiles(keys []key, files map[string]bool) []key {
	if files == nil {
		return keys
	}
	var out []key
	for _, k := range keys {
		if files[k.file] {
			out = append(out, k)
		}
	}
	return out
}
