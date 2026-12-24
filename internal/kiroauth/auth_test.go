package kiroauth

import (
	"errors"
	"strings"
	"testing"
)

func TestEnsureSkipsLoginWhenSignedIn(t *testing.T) {
	var calls [][]string
	err := Ensure(func(args ...string) error {
		calls = append(calls, args)
		if len(args) == 1 && args[0] == "whoami" {
			return nil
		}
		return errors.New("unexpected")
	})
	if err != nil {
		t.Fatal(err)
	}
	if len(calls) != 1 || calls[0][0] != "whoami" {
		t.Fatalf("calls = %v", calls)
	}
}

func TestEnsureLogsInOnceThenRechecks(t *testing.T) {
	whoami := 0
	var calls [][]string
	err := Ensure(func(args ...string) error {
		calls = append(calls, append([]string(nil), args...))
		if args[0] == "whoami" {
			whoami++
			if whoami == 1 {
				return errors.New("signed out")
			}
			return nil
		}
		joined := strings.Join(args, " ")
		if !strings.Contains(joined, startURL) || !strings.Contains(joined, region) {
			t.Fatalf("login args = %v", args)
		}
		if !strings.Contains(joined, "--use-device-flow") {
			t.Fatalf("login args = %v", args)
		}
		if strings.Contains(joined, "--license") {
			t.Fatalf("login must not force a license: %v", args)
		}
		return nil
	})
	if err != nil {
		t.Fatal(err)
	}
	if len(calls) != 3 || calls[0][0] != "whoami" || calls[1][0] != "login" || calls[2][0] != "whoami" {
		t.Fatalf("calls = %v", calls)
	}
}

func TestEnsureStopsWhenLoginFails(t *testing.T) {
	err := Ensure(func(args ...string) error {
		if args[0] == "whoami" {
			return errors.New("signed out")
		}
		return errors.New("cancelled")
	})
	if err == nil || !strings.Contains(err.Error(), "kiro-cli login") {
		t.Fatalf("err = %v", err)
	}
}

func TestEnsureStopsWhenStillSignedOut(t *testing.T) {
	err := Ensure(func(args ...string) error {
		if args[0] == "whoami" {
			return errors.New("signed out")
		}
		return nil
	})
	if err == nil || !strings.Contains(err.Error(), "kiro-cli whoami") {
		t.Fatalf("err = %v", err)
	}
}

func TestFormatAgentUsesPromptAsBody(t *testing.T) {
	const prompt = "You are the Architect agent.\n"
	got := FormatAgent("Architect", prompt)
	if !strings.HasSuffix(got, prompt) {
		t.Fatalf("body missing prompt: %q", got)
	}
	for _, want := range []string{
		`name: "Architect"`,
		"capability: all",
		"effect: allow",
		"- \"*\"",
		"includeMcpJson: false",
	} {
		if !strings.Contains(got, want) {
			t.Fatalf("missing %q in %q", want, got)
		}
	}
}
