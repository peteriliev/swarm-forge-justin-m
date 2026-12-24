package dry

import (
	"bytes"
	"encoding/json"
	"errors"
	"fmt"
)

func parseBaseline(data []byte) ([]identity, error) {
	elems, err := baselineElems(data)
	if err != nil {
		return nil, err
	}
	return identitiesFrom(elems)
}

func baselineElems(data []byte) ([]json.RawMessage, error) {
	top, err := baselineTop(data)
	if err != nil {
		return nil, err
	}
	raw, ok := top["identities"]
	if !ok || isNull(raw) {
		return nil, errors.New("missing identities")
	}
	return decodeElems(raw)
}

func baselineTop(data []byte) (map[string]json.RawMessage, error) {
	var top map[string]json.RawMessage
	if err := json.Unmarshal(data, &top); err != nil {
		return nil, err
	}
	if top == nil {
		return nil, errors.New("missing identities")
	}
	return top, nil
}

func decodeElems(raw json.RawMessage) ([]json.RawMessage, error) {
	var elems []json.RawMessage
	if err := json.Unmarshal(raw, &elems); err != nil {
		return nil, fmt.Errorf("identities: %w", err)
	}
	return elems, nil
}

func identitiesFrom(elems []json.RawMessage) ([]identity, error) {
	out := make([]identity, 0, len(elems))
	for i, elem := range elems {
		id, err := parseIdentity(elem)
		if err != nil {
			return nil, fmt.Errorf("identities[%d]: %w", i, err)
		}
		out = append(out, id)
	}
	return out, nil
}

func parseIdentity(raw json.RawMessage) (identity, error) {
	obj, err := objectFields(raw)
	if err != nil {
		return identity{}, err
	}
	id, err := readIdentity(obj)
	if err != nil {
		return identity{}, err
	}
	return checkIdentity(id)
}

func objectFields(raw json.RawMessage) (map[string]json.RawMessage, error) {
	var obj map[string]json.RawMessage
	if err := json.Unmarshal(raw, &obj); err != nil {
		return nil, err
	}
	if obj == nil {
		return nil, errors.New("missing identity")
	}
	return obj, nil
}

func readIdentity(obj map[string]json.RawMessage) (identity, error) {
	id := identity{}
	if err := readIdentityHead(obj, &id); err != nil {
		return identity{}, err
	}
	if err := readIdentitySides(obj, &id); err != nil {
		return identity{}, err
	}
	return id, nil
}

func readIdentityHead(obj map[string]json.RawMessage, id *identity) error {
	var err error
	if id.language, err = requiredString(obj, "language"); err != nil {
		return err
	}
	if id.score, err = requiredFloat(obj, "score"); err != nil {
		return err
	}
	id.count, err = requiredInt(obj, "count")
	return err
}

func readIdentitySides(obj map[string]json.RawMessage, id *identity) error {
	var err error
	if id.left, err = requiredSide(obj, "left"); err != nil {
		return err
	}
	id.right, err = requiredSide(obj, "right")
	return err
}

func checkIdentity(id identity) (identity, error) {
	if emptyIdentity(id) {
		return identity{}, errors.New("empty field")
	}
	if negativeIdentity(id) {
		return identity{}, errors.New("negative number")
	}
	return id, nil
}

func emptyIdentity(id identity) bool {
	return id.language == "" || id.left.file == "" || id.right.file == ""
}

func negativeIdentity(id identity) bool {
	return id.count < 0 || id.left.nodes < 0 || id.right.nodes < 0
}

func requiredRaw(obj map[string]json.RawMessage, key string) (json.RawMessage, error) {
	raw, ok := obj[key]
	if !ok || isNull(raw) {
		return nil, fmt.Errorf("missing %s", key)
	}
	return raw, nil
}

func requiredString(obj map[string]json.RawMessage, key string) (string, error) {
	raw, err := requiredRaw(obj, key)
	if err != nil {
		return "", err
	}
	var s string
	if err := json.Unmarshal(raw, &s); err != nil {
		return "", fmt.Errorf("%s: %w", key, err)
	}
	return s, nil
}

func requiredFloat(obj map[string]json.RawMessage, key string) (float64, error) {
	raw, err := requiredRaw(obj, key)
	if err != nil {
		return 0, err
	}
	var f float64
	if err := json.Unmarshal(raw, &f); err != nil {
		return 0, fmt.Errorf("%s: %w", key, err)
	}
	return f, nil
}

func requiredInt(obj map[string]json.RawMessage, key string) (int, error) {
	raw, err := requiredRaw(obj, key)
	if err != nil {
		return 0, err
	}
	var n int
	if err := json.Unmarshal(raw, &n); err != nil {
		return 0, fmt.Errorf("%s: %w", key, err)
	}
	return n, nil
}

func requiredSide(obj map[string]json.RawMessage, key string) (side, error) {
	fields, err := sideFields(obj, key)
	if err != nil {
		return side{}, err
	}
	return sideFromFields(fields, key)
}

func sideFields(obj map[string]json.RawMessage, key string) (map[string]json.RawMessage, error) {
	raw, err := requiredRaw(obj, key)
	if err != nil {
		return nil, err
	}
	var fields map[string]json.RawMessage
	if err := json.Unmarshal(raw, &fields); err != nil {
		return nil, fmt.Errorf("%s: %w", key, err)
	}
	if fields == nil {
		return nil, fmt.Errorf("missing %s", key)
	}
	return fields, nil
}

func sideFromFields(fields map[string]json.RawMessage, key string) (side, error) {
	file, err := requiredString(fields, "file")
	if err != nil {
		return side{}, fmt.Errorf("%s: %w", key, err)
	}
	nodes, err := requiredInt(fields, "nodes")
	if err != nil {
		return side{}, fmt.Errorf("%s: %w", key, err)
	}
	return side{file: file, nodes: nodes}, nil
}

func isNull(raw json.RawMessage) bool {
	return string(bytes.TrimSpace(raw)) == "null"
}
