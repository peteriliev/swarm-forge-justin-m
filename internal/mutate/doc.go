// Package mutate implements the `swarmforge mutate` subcommand. It runs
// Uncle Bob's mutator over web/app, reads the snapshots mutator writes under
// web/.metrics/mutate, and compares the surviving mutants with the committed
// baseline in web/mutator-baseline.json.
//
// Exit 0 means every survivor is allowed by the baseline. Exit 1 means a
// survivor is new or appears more often than the baseline allows. Exit 2
// means the tool, its output, the baseline, or git cannot be trusted.
// See MutationImplementationSpec.md.
package mutate
