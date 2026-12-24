package prompt_test

import (
	"strings"
	"testing"

	"github.com/swarm-forge/swarm-forge/internal/prompt"
)

func TestArchitectInstructionsNotEmpty(t *testing.T) {
	if prompt.ArchitectInstructions == "" {
		t.Fatal("ArchitectInstructions is empty")
	}
}

func TestCoderInstructionsNotEmpty(t *testing.T) {
	if prompt.CoderInstructions == "" {
		t.Fatal("CoderInstructions is empty")
	}
}

func TestE2EInterpreterInstructionsNotEmpty(t *testing.T) {
	if prompt.E2EInterpreterInstructions == "" {
		t.Fatal("E2EInterpreterInstructions is empty")
	}
}

func TestBuildContainsRole(t *testing.T) {
	cfg := prompt.AgentConfig{
		Role:         "Architect",
		Instructions: prompt.ArchitectInstructions,
		Session:      "swarmforge",
		ProjectRoot:  "/project",
	}
	result := prompt.Build(cfg, "Constitution text")
	if !strings.Contains(result, "You are the Architect agent") {
		t.Fatalf("prompt missing role header: %s", result)
	}
}

func TestBuildContainsConstitution(t *testing.T) {
	cfg := prompt.AgentConfig{
		Role:         "Coder",
		Instructions: prompt.CoderInstructions,
		Session:      "swarmforge",
		ProjectRoot:  "/project",
	}
	result := prompt.Build(cfg, "Rule 1: TDD")
	if !strings.Contains(result, "Rule 1: TDD") {
		t.Fatalf("prompt missing constitution")
	}
}

func TestBuildContainsCoordination(t *testing.T) {
	cfg := prompt.AgentConfig{
		Role:         "Coder",
		Instructions: prompt.CoderInstructions,
		Session:      "swarmforge",
		ProjectRoot:  "/project",
	}
	result := prompt.Build(cfg, "")
	if !strings.Contains(result, "./swarmforge notify") {
		t.Fatal("prompt missing ./swarmforge notify")
	}
	if !strings.Contains(result, "./swarmforge log") {
		t.Fatal("prompt missing ./swarmforge log")
	}
	if !strings.Contains(result, "agent_context/") {
		t.Fatal("prompt missing agent_context/")
	}
	if !strings.Contains(result, "Pane 0 = Architect") {
		t.Fatal("prompt missing pane layout")
	}
}

// C1 red tests — E2E-Interpreter owns coverage, not passing.
func TestE2EInterpreterPromptScopesToCoverageOnly(t *testing.T) {
	cfg := prompt.AgentConfig{
		Role:         "E2E-Interpreter",
		Instructions: prompt.E2EInterpreterInstructions,
		Session:      "swarmforge",
		ProjectRoot:  "/project",
	}
	result := prompt.Build(cfg, "Constitution content")

	mustContain := []string{
		"cover every Gherkin scenario with a failing end-to-end test",
		"hand off the failing E2E tests to the Coder",
	}
	for _, s := range mustContain {
		if !strings.Contains(result, s) {
			t.Errorf("E2E-Interpreter prompt missing required phrase %q; got:\n%s", s, result)
		}
	}

	forbidden := "Ensure all Gherkin scenarios pass before any feature is marked complete"
	if strings.Contains(result, forbidden) {
		t.Errorf("E2E-Interpreter prompt still contains forbidden phrase %q; got:\n%s", forbidden, result)
	}
}

// C1 red test — Coder owns making E2E tests pass.
func TestCoderPromptStatesResponsibilityForPassingE2ETests(t *testing.T) {
	cfg := prompt.AgentConfig{
		Role:         "Coder",
		Instructions: prompt.CoderInstructions,
		Session:      "swarmforge",
		ProjectRoot:  "/project",
	}
	result := prompt.Build(cfg, "Constitution content")

	mustContain := []string{
		"receive failing end-to-end tests from the E2E Interpreter",
		"implement the feature until every E2E test passes",
	}
	for _, s := range mustContain {
		if !strings.Contains(result, s) {
			t.Errorf("Coder prompt missing required phrase %q; got:\n%s", s, result)
		}
	}
}

func TestCoderRefactorRunsDryBeforeNotify(t *testing.T) {
	text := prompt.CoderInstructions
	dry := strings.Index(text, "./swarmforge dry")
	notify := strings.Index(text, "notify 0")
	if dry < 0 {
		t.Fatal("CoderInstructions missing ./swarmforge dry")
	}
	if notify < 0 {
		t.Fatal("CoderInstructions missing notify 0")
	}
	if dry >= notify {
		t.Fatalf("./swarmforge dry at %d must come before notify 0 at %d", dry, notify)
	}
}

func TestArchitectReadySliceRequiresCheckAndDry(t *testing.T) {
	text := prompt.ArchitectInstructions
	if !strings.Contains(text, "npm run check") {
		t.Fatal("ArchitectInstructions missing npm run check")
	}
	if !strings.Contains(text, "./swarmforge dry") {
		t.Fatal("ArchitectInstructions missing ./swarmforge dry")
	}
}

func TestCoderRefactorRunsDryThenMutateBeforeNotify(t *testing.T) {
	text := prompt.CoderInstructions
	dry := strings.Index(text, "./swarmforge dry")
	mutate := strings.Index(text, "./swarmforge mutate --changed")
	notify := strings.Index(text, "notify 0")
	if dry < 0 || mutate < 0 || notify < 0 {
		t.Fatalf("CoderInstructions missing a step: dry=%d mutate=%d notify=%d", dry, mutate, notify)
	}
	if !(dry < mutate && mutate < notify) {
		t.Fatalf("order must be dry (%d) < mutate --changed (%d) < notify 0 (%d)", dry, mutate, notify)
	}
}

func TestCoderKillsSurvivorsWithTestsAndEscalatesEquivalentMutants(t *testing.T) {
	text := prompt.CoderInstructions
	for _, s := range []string{
		"web/tests/domain",
		"There is no attempt limit",
		"equivalent mutant",
		"maintainer decision",
		"web/mutator-baseline.json",
	} {
		if !strings.Contains(text, s) {
			t.Errorf("CoderInstructions missing %q", s)
		}
	}
	mutateBlock := text[strings.Index(text, "./swarmforge mutate --changed"):]
	if strings.Contains(mutateBlock, "Three consecutive") {
		t.Error("the mutate steps must not carry an attempt limit")
	}
}

func TestArchitectRequiresAllGatesBeforeCommit(t *testing.T) {
	text := prompt.ArchitectInstructions
	for _, s := range []string{
		"npm run check",
		"./swarmforge dry",
		"./swarmforge mutate",
		"./swarmforge mutate --all",
		"web/tests",
		"ABSENT",
		"web/mutator-baseline.json",
		"maintainer",
	} {
		if !strings.Contains(text, s) {
			t.Errorf("ArchitectInstructions missing %q", s)
		}
	}
	check := strings.Index(text, "npm run check")
	mutate := strings.Index(text, "./swarmforge mutate")
	commit := strings.Index(text, "Commit the vertical slice only when")
	if !(check < mutate && mutate < commit) {
		t.Fatalf("order must be check (%d) < mutate (%d) < commit (%d)", check, mutate, commit)
	}
}

func TestE2EInterpreterDoesNotRunMutator(t *testing.T) {
	if strings.Contains(prompt.E2EInterpreterInstructions, "mutate") {
		t.Fatal("E2E Interpreter must not run the mutation gate")
	}
}
