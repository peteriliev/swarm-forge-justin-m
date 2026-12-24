package mutate

import (
	"fmt"
	"strings"
)

// The EDN subset mutator writes: maps with any keys, vectors, strings,
// keywords, and atoms (numbers, nil, true, false). Atoms keep their text.

type ednKind int

const (
	ednMap ednKind = iota
	ednVec
	ednStr
	ednKw
	ednAtom
)

type ednNode struct {
	kind ednKind
	text string
	// kids holds vector elements, or map keys and values alternately.
	kids []*ednNode
}

type ednParser struct {
	s string
	i int
}

var ednEscapes = map[byte]byte{'n': '\n', 't': '\t', 'r': '\r', '"': '"', '\\': '\\'}

func parseEDN(data []byte) (*ednNode, error) {
	p := &ednParser{s: string(data)}
	n, err := p.value()
	if err != nil {
		return nil, err
	}
	p.skip()
	if !p.eof() {
		return nil, p.errorf("trailing input")
	}
	return n, nil
}

// get returns the value of keyword key in a map node, or nil.
func (n *ednNode) get(key string) *ednNode {
	for i := 0; i+1 < len(n.kids); i += 2 {
		if isKeyword(n.kids[i], key) {
			return n.kids[i+1]
		}
	}
	return nil
}

func isKeyword(n *ednNode, name string) bool {
	return n.kind == ednKw && n.text == name
}

func (p *ednParser) value() (*ednNode, error) {
	p.skip()
	if p.eof() {
		return nil, p.errorf("unexpected end")
	}
	return p.token()
}

func (p *ednParser) token() (*ednNode, error) {
	switch p.s[p.i] {
	case '{':
		return p.parseMap()
	case '[':
		return p.collection(ednVec, ']')
	default:
		return p.scalar()
	}
}

func (p *ednParser) scalar() (*ednNode, error) {
	switch p.s[p.i] {
	case '"':
		return p.parseString()
	case ':':
		return p.parseKeyword()
	default:
		return p.parseAtom()
	}
}

func (p *ednParser) parseMap() (*ednNode, error) {
	n, err := p.collection(ednMap, '}')
	if err != nil {
		return nil, err
	}
	if len(n.kids)%2 != 0 {
		return nil, p.errorf("map has an odd number of forms")
	}
	return n, nil
}

func (p *ednParser) collection(kind ednKind, closing byte) (*ednNode, error) {
	p.i++
	n := &ednNode{kind: kind}
	for {
		done, err := p.collectionStep(n, closing)
		if err != nil || done {
			return n, err
		}
	}
}

func (p *ednParser) collectionStep(n *ednNode, closing byte) (bool, error) {
	p.skip()
	if p.eof() {
		return false, p.errorf("unterminated collection")
	}
	if p.take(closing) {
		return true, nil
	}
	kid, err := p.value()
	n.kids = append(n.kids, kid)
	return false, err
}

func (p *ednParser) parseString() (*ednNode, error) {
	p.i++
	var b strings.Builder
	for !p.eof() {
		done, err := p.stringChar(&b)
		if err != nil {
			return nil, err
		}
		if done {
			return &ednNode{kind: ednStr, text: b.String()}, nil
		}
	}
	return nil, p.errorf("unterminated string")
}

func (p *ednParser) stringChar(b *strings.Builder) (bool, error) {
	c := p.s[p.i]
	p.i++
	if c == '"' {
		return true, nil
	}
	if c != '\\' {
		b.WriteByte(c)
		return false, nil
	}
	return false, p.escape(b)
}

func (p *ednParser) escape(b *strings.Builder) error {
	if p.eof() {
		return p.errorf("unterminated string")
	}
	c, ok := ednEscapes[p.s[p.i]]
	if !ok {
		return p.errorf("bad escape")
	}
	p.i++
	b.WriteByte(c)
	return nil
}

func (p *ednParser) parseKeyword() (*ednNode, error) {
	p.i++
	text := p.symbol()
	if text == "" {
		return nil, p.errorf("empty keyword")
	}
	return &ednNode{kind: ednKw, text: text}, nil
}

func (p *ednParser) parseAtom() (*ednNode, error) {
	text := p.symbol()
	if text == "" {
		return nil, p.errorf("unexpected %q", p.s[p.i])
	}
	return &ednNode{kind: ednAtom, text: text}, nil
}

func (p *ednParser) symbol() string {
	start := p.i
	for !p.eof() && isSymbolChar(p.s[p.i]) {
		p.i++
	}
	return p.s[start:p.i]
}

func (p *ednParser) skip() {
	for !p.eof() {
		if !p.skipOne() {
			return
		}
	}
}

func (p *ednParser) skipOne() bool {
	c := p.s[p.i]
	if c == ';' {
		p.skipComment()
		return true
	}
	if isEDNSpace(c) {
		p.i++
		return true
	}
	return false
}

func (p *ednParser) skipComment() {
	for !p.eof() && p.s[p.i] != '\n' {
		p.i++
	}
}

func (p *ednParser) take(c byte) bool {
	if p.eof() || p.s[p.i] != c {
		return false
	}
	p.i++
	return true
}

func (p *ednParser) eof() bool {
	return p.i >= len(p.s)
}

func (p *ednParser) errorf(format string, args ...any) error {
	return fmt.Errorf("at byte %d: %s", p.i, fmt.Sprintf(format, args...))
}

func isEDNSpace(c byte) bool {
	return strings.IndexByte(" \t\r\n,", c) >= 0
}

func isSymbolChar(c byte) bool {
	return strings.IndexByte(" \t\r\n,{}[]()\"\\;#", c) < 0
}
