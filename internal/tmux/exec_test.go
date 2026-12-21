package tmux_test

import (
	"fmt"
	"os"
	"os/exec"
	"strings"
	"testing"

	"github.com/swarm-forge/swarm-forge/internal/tmux"
)

func TestExecCommanderSatisfiesInterface(t *testing.T) {
	var cmd tmux.Commander = tmux.NewExecCommander()
	if cmd == nil {
		t.Fatal("NewExecCommander returned nil")
	}
}

func TestExecCommanderRunIsCallable(t *testing.T) {
	cmd := tmux.NewExecCommander()
	// list-sessions may fail if tmux isn't running — that's fine,
	// we just verify the method exists and is callable
	_ = cmd.Run("list-sessions")
}

func TestExecCommanderRunIncludesTmuxStderr(t *testing.T) {
	if _, err := exec.LookPath("tmux"); err != nil {
		t.Skip("tmux not installed")
	}
	cmd := tmux.NewExecCommander()
	err := cmd.Run("split-window", "-t", "no-such-session:swarm.0")
	if err == nil {
		t.Fatal("expected tmux to fail")
	}
	if !strings.Contains(err.Error(), "exit status") {
		t.Fatalf("error should wrap the exit status, got: %v", err)
	}
	if !strings.Contains(strings.ToLower(err.Error()), "session") {
		t.Fatalf("error should include tmux's message, got: %v", err)
	}
}

func TestCreateSessionSplitGridWithPaneBaseIndexOne(t *testing.T) {
	if _, err := exec.LookPath("tmux"); err != nil {
		t.Skip("tmux not installed")
	}
	cmd := tmux.NewExecCommander()
	session := fmt.Sprintf("sf-pane-base-%d", os.Getpid())
	_ = cmd.Run("kill-session", "-t", session)
	if err := tmux.CreateSession(cmd, session, "swarm"); err != nil {
		t.Fatalf("CreateSession: %v", err)
	}
	t.Cleanup(func() { _ = cmd.Run("kill-session", "-t", session) })
	if err := tmux.SplitGrid(cmd, session, "swarm"); err != nil {
		t.Fatalf("SplitGrid: %v", err)
	}
	out, err := exec.Command("tmux", "list-panes", "-t", session, "-F", "#{pane_index}").Output()
	if err != nil {
		t.Fatalf("list-panes: %v", err)
	}
	got := strings.Fields(string(out))
	want := []string{"0", "1", "2", "3"}
	if strings.Join(got, ",") != strings.Join(want, ",") {
		t.Fatalf("panes = %v, want %v", got, want)
	}
}

func TestExecCommanderHasSessionReturnsFalse(t *testing.T) {
	cmd := tmux.NewExecCommander()
	// nonexistent session should return false
	if cmd.HasSession("nonexistent-session-xyzzy-12345") {
		t.Fatal("HasSession should return false for nonexistent session")
	}
}
