package dry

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

// Config is one gate run. Tests set the fields directly. ParseArgs fills
// the defaults the CLI uses.
type Config struct {
	RepoRoot     string
	SourceRoot   string
	BaselinePath string
	Dryer        string
	Stdout       io.Writer
	Stderr       io.Writer
}

// ParseArgs rejects any arguments. The agent command is `swarmforge dry`.
func ParseArgs(args []string, stderr io.Writer) (Config, error) {
	if len(args) > 0 {
		fmt.Fprintf(stderr, "swarmforge dry: unexpected arguments: %s\n", strings.Join(args, " "))
		return Config{}, errors.New("unexpected arguments")
	}
	root, err := os.Getwd()
	if err != nil {
		fmt.Fprintf(stderr, "swarmforge dry: %v\n", err)
		return Config{}, err
	}
	return Config{
		RepoRoot:     root,
		SourceRoot:   "web/app",
		BaselinePath: "web/dryer-baseline.json",
		Dryer:        "dryer",
	}, nil
}

// Run executes the gate and returns the process exit code.
func Run(cfg Config) int {
	stdout, stderr := writers(cfg)
	out, errBuf, err := runDryer(cfg)
	if err != nil {
		writeDryerErr(stderr, cfg.Dryer, errBuf, err)
		return 2
	}
	if strings.TrimSpace(out) == "No source files to analyze." {
		fmt.Fprintln(stderr, "No source files to analyze.")
		return 2
	}
	return finishRun(cfg, stdout, stderr)
}

func writers(cfg Config) (io.Writer, io.Writer) {
	stdout, stderr := cfg.Stdout, cfg.Stderr
	if stdout == nil {
		stdout = io.Discard
	}
	if stderr == nil {
		stderr = io.Discard
	}
	return stdout, stderr
}

func finishRun(cfg Config, stdout, stderr io.Writer) int {
	cands, base, err := loadReport(cfg)
	if err != nil {
		fmt.Fprintln(stderr, err.Error())
		return 2
	}
	code, report := decide(cands, base)
	if _, err := io.WriteString(stdout, report); err != nil {
		fmt.Fprintf(stderr, "stdout: %v\n", err)
		return 2
	}
	return code
}

func loadReport(cfg Config) ([]candidate, []identity, error) {
	metricsData, err := readMetrics(cfg)
	if err != nil {
		return nil, nil, err
	}
	base, err := readBaseline(cfg.BaselinePath)
	if err != nil {
		return nil, nil, err
	}
	cands, err := parseEDN(metricsData)
	if err != nil {
		return nil, nil, fmt.Errorf("edn: %v", err)
	}
	return cands, base, nil
}

func readMetrics(cfg Config) ([]byte, error) {
	metrics := filepath.Join(cfg.RepoRoot, ".metrics", "dry.edn")
	data, err := os.ReadFile(metrics)
	if err != nil {
		return nil, fmt.Errorf("metrics: %s: %v", metrics, err)
	}
	return data, nil
}

func readBaseline(path string) ([]identity, error) {
	data, err := os.ReadFile(path)
	if err != nil {
		return nil, fmt.Errorf("baseline: %s: %v", path, err)
	}
	base, err := parseBaseline(data)
	if err != nil {
		return nil, fmt.Errorf("baseline: malformed: %v", err)
	}
	return base, nil
}

func runDryer(cfg Config) (string, string, error) {
	if cfg.Dryer == "" {
		return "", "", exec.ErrNotFound
	}
	cmd := exec.Command(cfg.Dryer, "--root", cfg.RepoRoot, "--source-root", cfg.SourceRoot, "--edn")
	var stdout, stderr bytes.Buffer
	cmd.Stdout = &stdout
	cmd.Stderr = &stderr
	err := cmd.Run()
	return stdout.String(), stderr.String(), err
}

func writeDryerErr(stderr io.Writer, name, dryerStderr string, err error) {
	if errors.Is(err, exec.ErrNotFound) || errors.Is(err, os.ErrNotExist) {
		writeMissingDryer(stderr, name)
		return
	}
	var exitErr *exec.ExitError
	if errors.As(err, &exitErr) {
		writeDryerStatus(stderr, exitErr.ExitCode(), dryerStderr)
		return
	}
	fmt.Fprintf(stderr, "dryer: %v\n", err)
}

func writeMissingDryer(stderr io.Writer, name string) {
	if name == "" {
		fmt.Fprintln(stderr, "dryer: executable not found")
		return
	}
	fmt.Fprintf(stderr, "dryer: executable not found: %s\n", name)
}

func writeDryerStatus(stderr io.Writer, code int, dryerStderr string) {
	fmt.Fprintf(stderr, "dryer: exit status %d\n", code)
	if msg := strings.TrimSpace(dryerStderr); msg != "" {
		fmt.Fprintln(stderr, msg)
	}
}
