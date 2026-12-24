// Package kiroauth signs in to kiro-cli once per start, then lets every
// pane reuse the saved token.
package kiroauth

import (
	"fmt"
	"os"
	"os/exec"
)

const (
	// startURL is the organization's IAM Identity Center portal.
	startURL = "https://d-9367052e24.awsapps.com/start"
	// region is the AWS region that hosts that Identity Center directory.
	region = "eu-west-1"
)

// Runner executes one kiro-cli invocation. args are the subcommand and its
// flags, without the binary name. A nil Runner in Ensure uses Exec.
type Runner func(args ...string) error

// Exec runs kiro-cli in the foreground and inherits the user's terminal so
// a device-code login can print its code and wait.
func Exec(args ...string) error {
	cmd := exec.Command("kiro-cli", args...)
	cmd.Stdin = os.Stdin
	cmd.Stdout = os.Stdout
	cmd.Stderr = os.Stderr
	return cmd.Run()
}

// Ensure returns nil when kiro-cli whoami succeeds. Otherwise it runs one
// organization login and checks whoami again. The browser approval still
// happens the first time and whenever the saved token expires.
func Ensure(run Runner) error {
	if run == nil {
		run = Exec
	}
	if err := run("whoami"); err == nil {
		return nil
	}
	err := run(
		"login",
		"--identity-provider", startURL,
		"--region", region,
		"--use-device-flow",
	)
	if err != nil {
		return fmt.Errorf("kiro-cli login: %w", err)
	}
	if err := run("whoami"); err != nil {
		return fmt.Errorf("kiro-cli whoami: %w", err)
	}
	return nil
}

// SignedIn is a Runner that reports an existing session. Tests use it so
// they never execute kiro-cli.
func SignedIn(args ...string) error {
	if len(args) == 1 && args[0] == "whoami" {
		return nil
	}
	return fmt.Errorf("kiro-cli %s", joinArgs(args))
}

func joinArgs(args []string) string {
	if len(args) == 0 {
		return ""
	}
	out := args[0]
	for _, a := range args[1:] {
		out += " " + a
	}
	return out
}
