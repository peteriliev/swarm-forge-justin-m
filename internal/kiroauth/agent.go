package kiroauth

import "fmt"

// FormatAgent builds a Kiro CLI V3 agent file. The body is the SwarmForge
// prompt. tools and the allow-all rule, together with the launch flag
// --trust-all-tools, approve read, write, and shell calls for the session
// instead of asking before each one. MCP servers from the workspace are
// left out so an unrelated server cannot open its own sign-in.
func FormatAgent(role, prompt string) string {
	return fmt.Sprintf(`---
name: %q
description: %q
tools:
  - "*"
includeMcpJson: false
permissions:
  rules:
    - capability: all
      effect: allow
---
%s`, role, "SwarmForge "+role, prompt)
}
