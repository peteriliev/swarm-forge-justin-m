// Package dry implements the `swarmforge dry` subcommand. It runs dryer
// on a source tree and compares the report with a committed baseline.
// The gate fails when a pair is new or an identity's count rises.
package dry
