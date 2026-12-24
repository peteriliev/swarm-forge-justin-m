package mutate

import (
	"fmt"
	"strings"
)

type newSurvivor struct {
	key      key
	count    int
	baseline int
}

type verdict struct {
	fresh  []newSurvivor
	absent []baselineEntry
}

// tally counts identities in first-seen order.
func tally(keys []key) ([]key, map[key]int) {
	var order []key
	counts := make(map[key]int)
	for _, k := range keys {
		if counts[k] == 0 {
			order = append(order, k)
		}
		counts[k]++
	}
	return order, counts
}

// mergeBaseline sums duplicate baseline identities, keeping file order.
func mergeBaseline(entries []baselineEntry) ([]baselineEntry, map[key]int) {
	var order []baselineEntry
	counts := make(map[key]int)
	for _, e := range entries {
		if _, seen := counts[e.key]; !seen {
			order = append(order, e)
		}
		counts[e.key] += e.count
	}
	return order, counts
}

func decide(current []key, base []baselineEntry) verdict {
	order, counts := tally(current)
	baseOrder, baseCounts := mergeBaseline(base)
	return verdict{
		fresh:  freshSurvivors(order, counts, baseCounts),
		absent: absentEntries(baseOrder, baseCounts, counts),
	}
}

func freshSurvivors(order []key, counts, base map[key]int) []newSurvivor {
	var out []newSurvivor
	for _, k := range order {
		if counts[k] > base[k] {
			out = append(out, newSurvivor{key: k, count: counts[k], baseline: base[k]})
		}
	}
	return out
}

func absentEntries(order []baselineEntry, base, counts map[key]int) []baselineEntry {
	var out []baselineEntry
	for _, e := range order {
		if counts[e.key] == 0 {
			out = append(out, baselineEntry{key: e.key, count: base[e.key]})
		}
	}
	return out
}

func describe(k key) string {
	return fmt.Sprintf("%s %s %s %s -> %s", k.file, k.namespace, k.form, k.original, k.replacement)
}

func formatFresh(n newSurvivor, mutatorOut string) string {
	var b strings.Builder
	fmt.Fprintf(&b, "NEW SURVIVED %s (count %d, baseline %d)\n", describe(n.key), n.count, n.baseline)
	for _, line := range siteLines(mutatorOut, n.key) {
		fmt.Fprintf(&b, "  %s\n", line)
	}
	return b.String()
}

func formatAbsent(e baselineEntry) string {
	return fmt.Sprintf("ABSENT %s (baseline %d)\n", describe(e.key), e.count)
}

// siteLines finds mutator's "SURVIVED  <file>:<line> <orig> -> <repl>" lines.
func siteLines(out string, k key) []string {
	var found []string
	for _, line := range strings.Split(out, "\n") {
		if isSiteLine(line, k) {
			found = append(found, line)
		}
	}
	return found
}

func isSiteLine(line string, k key) bool {
	return strings.HasPrefix(line, "SURVIVED ") &&
		strings.Contains(line, " "+k.file+":") &&
		strings.HasSuffix(line, " "+k.original+" -> "+k.replacement)
}

func cleanReport(v verdict, listAbsent bool) string {
	var b strings.Builder
	b.WriteString("No new surviving mutants.\n")
	if !listAbsent {
		return b.String()
	}
	for _, e := range v.absent {
		b.WriteString(formatAbsent(e))
	}
	return b.String()
}

func failReport(v verdict, mutatorOut string) string {
	var b strings.Builder
	for _, n := range v.fresh {
		b.WriteString(formatFresh(n, mutatorOut))
	}
	return b.String()
}

func withNewline(s string) string {
	if s == "" || strings.HasSuffix(s, "\n") {
		return s
	}
	return s + "\n"
}

func lastLines(s string, n int) string {
	lines := strings.Split(strings.TrimRight(s, "\n"), "\n")
	if len(lines) > n {
		lines = lines[len(lines)-n:]
	}
	return strings.Join(lines, "\n")
}

func hasLine(s, want string) bool {
	for _, line := range strings.Split(s, "\n") {
		if strings.TrimSpace(line) == want {
			return true
		}
	}
	return false
}
