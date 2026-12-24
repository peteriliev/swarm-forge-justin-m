package mutate

import (
	"encoding/json"
	"errors"
	"fmt"
	"os"
)

type baselineEntry struct {
	key   key
	count int
}

type baselineDoc struct {
	Identities *[]*baselineJSON `json:"identities"`
}

type baselineJSON struct {
	File        *string `json:"file"`
	Namespace   *string `json:"namespace"`
	Form        *string `json:"form"`
	Original    *string `json:"original"`
	Replacement *string `json:"replacement"`
	Count       *int    `json:"count"`
}

func readBaseline(p string) ([]baselineEntry, error) {
	data, err := os.ReadFile(p)
	if err != nil {
		return nil, fmt.Errorf("baseline: %s: %v", p, err)
	}
	entries, err := parseBaseline(data)
	if err != nil {
		return nil, fmt.Errorf("baseline: malformed: %v", err)
	}
	return entries, nil
}

func parseBaseline(data []byte) ([]baselineEntry, error) {
	var doc baselineDoc
	if err := json.Unmarshal(data, &doc); err != nil {
		return nil, err
	}
	if doc.Identities == nil {
		return nil, errors.New("missing identities")
	}
	return baselineEntries(*doc.Identities)
}

func baselineEntries(raw []*baselineJSON) ([]baselineEntry, error) {
	out := make([]baselineEntry, 0, len(raw))
	for i, r := range raw {
		e, err := baselineEntryFrom(r)
		if err != nil {
			return nil, fmt.Errorf("identities[%d]: %v", i, err)
		}
		out = append(out, e)
	}
	return out, nil
}

func baselineEntryFrom(r *baselineJSON) (baselineEntry, error) {
	if r == nil {
		return baselineEntry{}, errors.New("missing identity")
	}
	if missingField(r) {
		return baselineEntry{}, errors.New("missing or empty field")
	}
	if *r.Count < 0 {
		return baselineEntry{}, errors.New("negative count")
	}
	k := key{file: *r.File, namespace: *r.Namespace, form: *r.Form, original: *r.Original, replacement: *r.Replacement}
	return baselineEntry{key: k, count: *r.Count}, nil
}

// missingField reports an absent field or an empty required string. The
// replacement may be empty, because a deletion mutant has no text.
func missingField(r *baselineJSON) bool {
	if r.Replacement == nil || r.Count == nil {
		return true
	}
	return anyEmpty(r.File, r.Namespace, r.Form, r.Original)
}

func anyEmpty(values ...*string) bool {
	for _, v := range values {
		if v == nil || *v == "" {
			return true
		}
	}
	return false
}
