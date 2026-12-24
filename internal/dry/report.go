package dry

import (
	"fmt"
	"strconv"
	"strings"
)

type side struct {
	file  string
	nodes int
}

type identity struct {
	language string
	score    float64
	left     side
	right    side
	count    int
}

type idKey struct {
	language   string
	score      string
	leftFile   string
	leftNodes  int
	rightFile  string
	rightNodes int
}

// scoreText rounds like dryer's text report (`{score:.2f}`, half to even).
func scoreText(score float64) string {
	return strconv.FormatFloat(score, 'f', 2, 64)
}

// Dryer may list either side first. Order the pair so the identity does not.
func orderSides(a, b side) (side, side) {
	if sideLess(b, a) {
		return b, a
	}
	return a, b
}

func sideLess(a, b side) bool {
	if a.file != b.file {
		return a.file < b.file
	}
	return a.nodes < b.nodes
}

func (c candidate) asIdentity() identity {
	left, right := orderSides(
		side{file: c.left.file, nodes: c.leftNodes},
		side{file: c.right.file, nodes: c.rightNodes},
	)
	return identity{
		language: c.language,
		score:    c.score,
		left:     left,
		right:    right,
		count:    1,
	}
}

func (id identity) key() idKey {
	left, right := orderSides(id.left, id.right)
	return idKey{
		language:   id.language,
		score:      scoreText(id.score),
		leftFile:   left.file,
		leftNodes:  left.nodes,
		rightFile:  right.file,
		rightNodes: right.nodes,
	}
}

func tally(ids []identity) []identity {
	var order []identity
	counts := make(map[idKey]int)
	for _, id := range ids {
		id.left, id.right = orderSides(id.left, id.right)
		k := id.key()
		if _, ok := counts[k]; !ok {
			order = append(order, id)
		}
		counts[k] += id.count
	}
	for i := range order {
		order[i].count = counts[order[i].key()]
	}
	return order
}

func countMap(ids []identity) map[idKey]int {
	m := make(map[idKey]int, len(ids))
	for _, id := range ids {
		m[id.key()] = id.count
	}
	return m
}

func decide(cands []candidate, base []identity) (int, string) {
	cur, baseline := counted(cands, base)
	over := overKeys(cur, baseline)
	if len(over) > 0 {
		return 1, joinBlocks(newBlocks(cands, over))
	}
	return 0, joinBlocks(cleanBlocks(cands, baseline, cur))
}

func counted(cands []candidate, base []identity) (map[idKey]int, []identity) {
	currentIDs := make([]identity, len(cands))
	for i, c := range cands {
		currentIDs[i] = c.asIdentity()
	}
	return countMap(tally(currentIDs)), tally(base)
}

func overKeys(cur map[idKey]int, base []identity) map[idKey]bool {
	baseCounts := countMap(base)
	over := make(map[idKey]bool)
	for k, n := range cur {
		if n > baseCounts[k] {
			over[k] = true
		}
	}
	return over
}

func newBlocks(cands []candidate, over map[idKey]bool) []string {
	var blocks []string
	for _, c := range cands {
		if over[c.asIdentity().key()] {
			blocks = append(blocks, formatDuplicate(c, "NEW "))
		}
	}
	return blocks
}

func cleanBlocks(cands []candidate, base []identity, cur map[idKey]int) []string {
	blocks := duplicateBlocks(cands)
	for _, id := range base {
		if cur[id.key()] == 0 {
			blocks = append(blocks, formatAbsent(id))
		}
	}
	return blocks
}

func duplicateBlocks(cands []candidate) []string {
	if len(cands) == 0 {
		return []string{"No duplicate candidates found."}
	}
	blocks := make([]string, len(cands))
	for i, c := range cands {
		blocks[i] = formatDuplicate(c, "")
	}
	return blocks
}

func formatDuplicate(c candidate, prefix string) string {
	return fmt.Sprintf("%sDUPLICATE score=%s\n  %s:%d-%d\n  %s:%d-%d",
		prefix, scoreText(c.score),
		c.left.file, c.left.startLine, c.left.endLine,
		c.right.file, c.right.startLine, c.right.endLine)
}

func formatAbsent(id identity) string {
	left, right := orderSides(id.left, id.right)
	return fmt.Sprintf("ABSENT score=%s\n  %s nodes=%d\n  %s nodes=%d",
		scoreText(id.score), left.file, left.nodes, right.file, right.nodes)
}

func joinBlocks(blocks []string) string {
	return strings.Join(blocks, "\n\n") + "\n"
}
