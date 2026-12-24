package mutate

import (
	"encoding/json"
	"errors"
	"fmt"
	"io/fs"
	"os"
	"path"
	"path/filepath"
	"strings"
)

// key is a survivor identity. Positions are left out, because an edit above
// a site moves them.
type key struct {
	file        string
	namespace   string
	form        string
	original    string
	replacement string
}

type outcome struct {
	key      key
	survived bool
}

// readSurvivors returns every survived outcome in <web>/.metrics/mutate whose
// file is under sourceRoot and still exists.
func readSurvivors(web, sourceRoot string) ([]key, error) {
	files, err := snapshotFiles(filepath.Join(web, ".metrics", "mutate"))
	if err != nil {
		return nil, fmt.Errorf("snapshot: %v", err)
	}
	var out []key
	for _, f := range files {
		keys, err := snapshotSurvivors(f)
		if err != nil {
			return nil, fmt.Errorf("snapshot: %s: %v", f, err)
		}
		out = append(out, kept(keys, web, sourceRoot)...)
	}
	return out, nil
}

func snapshotFiles(dir string) ([]string, error) {
	if _, err := os.Stat(dir); errors.Is(err, fs.ErrNotExist) {
		return nil, nil
	}
	var files []string
	err := filepath.WalkDir(dir, func(p string, d fs.DirEntry, err error) error {
		if err == nil && isSnapshot(p, d) {
			files = append(files, p)
		}
		return err
	})
	return files, err
}

func isSnapshot(p string, d fs.DirEntry) bool {
	return !d.IsDir() && filepath.Ext(p) == ".edn"
}

func snapshotSurvivors(file string) ([]key, error) {
	data, err := os.ReadFile(file)
	if err != nil {
		return nil, err
	}
	n, err := parseEDN(data)
	if err != nil {
		return nil, err
	}
	return survivorsIn(n)
}

func survivorsIn(n *ednNode) ([]key, error) {
	outcomes, err := outcomesNode(n)
	if err != nil {
		return nil, err
	}
	var out []key
	for i := 0; i < len(outcomes.kids); i += 2 {
		o, err := parseOutcome(outcomes.kids[i], outcomes.kids[i+1])
		if err != nil {
			return nil, err
		}
		out = appendSurvivor(out, o)
	}
	return out, nil
}

func appendSurvivor(out []key, o outcome) []key {
	if o.survived {
		return append(out, o.key)
	}
	return out
}

func outcomesNode(n *ednNode) (*ednNode, error) {
	if n.kind != ednMap {
		return nil, errors.New("expected map")
	}
	outcomes := n.get("outcomes")
	if outcomes == nil || outcomes.kind != ednMap {
		return nil, errors.New(":outcomes: expected map")
	}
	return outcomes, nil
}

func parseOutcome(k, v *ednNode) (outcome, error) {
	survived, err := outcomeStatus(v)
	if err != nil {
		return outcome{}, err
	}
	if k.kind != ednStr {
		return outcome{}, errors.New("outcome key: expected string")
	}
	id, err := decodeKey(k.text)
	if err != nil {
		return outcome{}, fmt.Errorf("outcome key %q: %v", k.text, err)
	}
	return outcome{key: id, survived: survived}, nil
}

func outcomeStatus(v *ednNode) (bool, error) {
	if isKeyword(v, "survived") {
		return true, nil
	}
	if isKeyword(v, "killed") {
		return false, nil
	}
	return false, errors.New("outcome value: expected :killed or :survived")
}

// decodeKey reads mutator's [file, namespace, form, start, end, original, mutant].
func decodeKey(text string) (key, error) {
	var parts []json.RawMessage
	if err := json.Unmarshal([]byte(text), &parts); err != nil {
		return key{}, err
	}
	if len(parts) != 7 {
		return key{}, fmt.Errorf("expected 7 elements, got %d", len(parts))
	}
	if err := checkPositions(parts[3], parts[4]); err != nil {
		return key{}, err
	}
	return keyStrings(parts)
}

func checkPositions(start, end json.RawMessage) error {
	var a, b int
	if json.Unmarshal(start, &a) != nil || json.Unmarshal(end, &b) != nil {
		return errors.New("start and end must be integers")
	}
	return nil
}

func keyStrings(parts []json.RawMessage) (key, error) {
	idx := []int{0, 1, 2, 5, 6}
	s := make([]string, len(idx))
	for i, j := range idx {
		if err := json.Unmarshal(parts[j], &s[i]); err != nil {
			return key{}, fmt.Errorf("element %d must be a string", j)
		}
	}
	return key{file: s[0], namespace: s[1], form: s[2], original: s[3], replacement: s[4]}, nil
}

func kept(keys []key, web, sourceRoot string) []key {
	var out []key
	for _, k := range keys {
		if underSource(k.file, sourceRoot) && isRegular(filepath.Join(web, k.file)) {
			out = append(out, k)
		}
	}
	return out
}

func underSource(file, sourceRoot string) bool {
	return strings.HasPrefix(path.Clean(file), sourceRoot+"/")
}

func isRegular(p string) bool {
	info, err := os.Stat(p)
	return err == nil && info.Mode().IsRegular()
}
