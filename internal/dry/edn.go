package dry

import (
	"fmt"
	"strconv"
	"strings"
)

type span struct {
	file      string
	startLine int
	endLine   int
}

type candidate struct {
	score      float64
	language   string
	left       span
	right      span
	leftNodes  int
	rightNodes int
}

const (
	kindMap = iota
	kindVec
	kindStr
	kindNum
)

type node struct {
	kind    int
	str     string
	num     float64
	integer bool
	kids    []*node
	pairs   []pair
}

type pair struct {
	key string
	val *node
}

type parser struct {
	s string
	i int
}

func parseEDN(data []byte) ([]candidate, error) {
	p := &parser{s: string(data)}
	n, err := p.parseValue()
	if err != nil {
		return nil, err
	}
	p.skip()
	if !p.eof() {
		return nil, p.errorf("trailing input")
	}
	return candidatesFrom(n)
}

func candidatesFrom(n *node) ([]candidate, error) {
	raw, err := candidateVector(n)
	if err != nil {
		return nil, err
	}
	return candidatesFromVec(raw)
}

func candidateVector(n *node) (*node, error) {
	if n.kind != kindMap {
		return nil, fmt.Errorf("expected map")
	}
	raw, err := n.lookup("candidates")
	if err != nil {
		return nil, err
	}
	if raw.kind != kindVec {
		return nil, fmt.Errorf("candidates: expected vector")
	}
	return raw, nil
}

func candidatesFromVec(raw *node) ([]candidate, error) {
	out := make([]candidate, 0, len(raw.kids))
	for i, kid := range raw.kids {
		c, err := candidateFrom(kid)
		if err != nil {
			return nil, fmt.Errorf("candidates[%d]: %w", i, err)
		}
		out = append(out, c)
	}
	return out, nil
}

func candidateFrom(n *node) (candidate, error) {
	if n.kind != kindMap {
		return candidate{}, fmt.Errorf("expected map")
	}
	c := candidate{}
	if err := fillCandidate(n, &c); err != nil {
		return candidate{}, err
	}
	if err := validateCandidate(c); err != nil {
		return candidate{}, err
	}
	return c, nil
}

func fillCandidate(n *node, c *candidate) error {
	if err := fillScoreLang(n, c); err != nil {
		return err
	}
	if err := fillSpans(n, c); err != nil {
		return err
	}
	return fillNodes(n, c)
}

func fillScoreLang(n *node, c *candidate) error {
	var err error
	if c.score, err = mapFloat(n, "score"); err != nil {
		return err
	}
	c.language, err = mapString(n, "language")
	return err
}

func fillSpans(n *node, c *candidate) error {
	var err error
	if c.left, err = mapSpan(n, "left"); err != nil {
		return err
	}
	c.right, err = mapSpan(n, "right")
	return err
}

func fillNodes(n *node, c *candidate) error {
	var err error
	if c.leftNodes, err = mapInt(n, "left-nodes"); err != nil {
		return err
	}
	c.rightNodes, err = mapInt(n, "right-nodes")
	return err
}

func mapFloat(n *node, key string) (float64, error) {
	raw, err := n.lookup(key)
	if err != nil {
		return 0, err
	}
	v, err := raw.asFloat()
	if err != nil {
		return 0, fmt.Errorf("%s: %w", key, err)
	}
	return v, nil
}

func mapString(n *node, key string) (string, error) {
	raw, err := n.lookup(key)
	if err != nil {
		return "", err
	}
	v, err := raw.asString()
	if err != nil {
		return "", fmt.Errorf("%s: %w", key, err)
	}
	return v, nil
}

func mapInt(n *node, key string) (int, error) {
	raw, err := n.lookup(key)
	if err != nil {
		return 0, err
	}
	v, err := raw.asInt()
	if err != nil {
		return 0, fmt.Errorf("%s: %w", key, err)
	}
	return v, nil
}

func mapSpan(n *node, key string) (span, error) {
	raw, err := n.lookup(key)
	if err != nil {
		return span{}, err
	}
	s, err := spanFrom(raw)
	if err != nil {
		return span{}, fmt.Errorf("%s: %w", key, err)
	}
	return s, nil
}

func validateCandidate(c candidate) error {
	if emptyCandidate(c) {
		return fmt.Errorf("empty field")
	}
	if c.leftNodes < 0 || c.rightNodes < 0 {
		return fmt.Errorf("negative node count")
	}
	return nil
}

func emptyCandidate(c candidate) bool {
	return c.language == "" || c.left.file == "" || c.right.file == ""
}

func spanFrom(n *node) (span, error) {
	if n.kind != kindMap {
		return span{}, fmt.Errorf("expected map")
	}
	file, err := mapString(n, "file")
	if err != nil {
		return span{}, err
	}
	return spanLines(n, file)
}

func spanLines(n *node, file string) (span, error) {
	start, err := mapInt(n, "start-line")
	if err != nil {
		return span{}, err
	}
	end, err := mapInt(n, "end-line")
	if err != nil {
		return span{}, err
	}
	return span{file: file, startLine: start, endLine: end}, nil
}

func (n *node) lookup(key string) (*node, error) {
	found, err := n.findPair(key)
	if err != nil {
		return nil, err
	}
	if found == nil {
		return nil, fmt.Errorf("missing key %s", key)
	}
	return found, nil
}

func (n *node) findPair(key string) (*node, error) {
	var found *node
	for _, pair := range n.pairs {
		if pair.key != key {
			continue
		}
		if found != nil {
			return nil, fmt.Errorf("duplicate key %s", key)
		}
		found = pair.val
	}
	return found, nil
}

func (n *node) asString() (string, error) {
	if n.kind != kindStr {
		return "", fmt.Errorf("expected string")
	}
	return n.str, nil
}

func (n *node) asFloat() (float64, error) {
	if n.kind != kindNum {
		return 0, fmt.Errorf("expected number")
	}
	return n.num, nil
}

func (n *node) asInt() (int, error) {
	if n.kind != kindNum || !n.integer {
		return 0, fmt.Errorf("expected integer")
	}
	v, err := strconv.Atoi(n.str)
	if err != nil {
		return 0, err
	}
	return v, nil
}

func (p *parser) parseValue() (*node, error) {
	p.skip()
	if p.eof() {
		return nil, p.errorf("unexpected end")
	}
	return p.parseToken()
}

func (p *parser) parseToken() (*node, error) {
	n, ok, err := p.parseOpen()
	if ok || err != nil {
		return n, err
	}
	return p.parseNumberOrError()
}

func (p *parser) parseOpen() (*node, bool, error) {
	n, ok, err := p.parseCollection()
	if ok || err != nil {
		return n, ok, err
	}
	return p.parseScalarOpen()
}

func (p *parser) parseCollection() (*node, bool, error) {
	switch p.s[p.i] {
	case '{':
		n, err := p.parseMap()
		return n, true, err
	case '[':
		n, err := p.parseVector()
		return n, true, err
	default:
		return nil, false, nil
	}
}

func (p *parser) parseScalarOpen() (*node, bool, error) {
	if p.s[p.i] != '"' {
		return nil, false, nil
	}
	n, err := p.parseString()
	return n, true, err
}

func (p *parser) parseNumberOrError() (*node, error) {
	if isNumberStart(p.s[p.i]) {
		return p.parseNumber()
	}
	return nil, p.errorf("unexpected %q", p.s[p.i])
}

func isNumberStart(c byte) bool {
	return c == '-' || isDigit(c)
}

func (p *parser) parseMap() (*node, error) {
	if !p.take('{') {
		return nil, p.errorf("expected map")
	}
	return p.scanMap()
}

func (p *parser) scanMap() (*node, error) {
	n := &node{kind: kindMap}
	for {
		done, err := p.mapStep(n)
		if err != nil {
			return nil, err
		}
		if done {
			return n, nil
		}
	}
}

func (p *parser) mapStep(n *node) (bool, error) {
	p.skip()
	if p.eof() {
		return false, p.errorf("unterminated map")
	}
	if p.take('}') {
		return true, nil
	}
	return false, p.readPair(n)
}

func (p *parser) readPair(n *node) error {
	key, err := p.parseKeyword()
	if err != nil {
		return err
	}
	val, err := p.parseValue()
	if err != nil {
		return err
	}
	n.pairs = append(n.pairs, pair{key: key, val: val})
	return nil
}

func (p *parser) parseVector() (*node, error) {
	if !p.take('[') {
		return nil, p.errorf("expected vector")
	}
	return p.scanVector()
}

func (p *parser) scanVector() (*node, error) {
	n := &node{kind: kindVec}
	for {
		done, err := p.vectorStep(n)
		if err != nil {
			return nil, err
		}
		if done {
			return n, nil
		}
	}
}

func (p *parser) vectorStep(n *node) (bool, error) {
	p.skip()
	if p.eof() {
		return false, p.errorf("unterminated vector")
	}
	if p.take(']') {
		return true, nil
	}
	return p.appendValue(n)
}

func (p *parser) appendValue(n *node) (bool, error) {
	val, err := p.parseValue()
	if err != nil {
		return false, err
	}
	n.kids = append(n.kids, val)
	return false, nil
}

func (p *parser) parseString() (*node, error) {
	if !p.take('"') {
		return nil, p.errorf("expected string")
	}
	s, err := p.scanString()
	if err != nil {
		return nil, err
	}
	return &node{kind: kindStr, str: s}, nil
}

func (p *parser) scanString() (string, error) {
	var b strings.Builder
	for !p.eof() {
		done, err := p.readStringChar(&b)
		if err != nil {
			return "", err
		}
		if done {
			return b.String(), nil
		}
	}
	return "", p.errorf("unterminated string")
}

func (p *parser) readStringChar(b *strings.Builder) (bool, error) {
	c := p.s[p.i]
	p.i++
	if c == '"' {
		return true, nil
	}
	if c != '\\' {
		b.WriteByte(c)
		return false, nil
	}
	return false, p.appendEscape(b)
}

func (p *parser) appendEscape(b *strings.Builder) error {
	if p.eof() {
		return p.errorf("unterminated string")
	}
	esc := p.s[p.i]
	p.i++
	if esc != '\\' && esc != '"' {
		return p.errorf("bad escape")
	}
	b.WriteByte(esc)
	return nil
}

func (p *parser) parseKeyword() (string, error) {
	if !p.take(':') {
		return "", p.errorf("expected keyword")
	}
	start := p.i
	p.consumeKeyword()
	if p.i == start {
		return "", p.errorf("expected keyword")
	}
	return p.s[start:p.i], nil
}

func (p *parser) consumeKeyword() {
	for p.i < len(p.s) && isKeywordChar(p.s[p.i]) {
		p.i++
	}
}

func (p *parser) parseNumber() (*node, error) {
	start := p.i
	integer, err := p.scanNumber()
	if err != nil {
		return nil, err
	}
	return p.numberNode(start, integer)
}

func (p *parser) scanNumber() (bool, error) {
	p.take('-')
	if err := p.requireDigits(); err != nil {
		return false, err
	}
	return p.scanFraction()
}

func (p *parser) scanFraction() (bool, error) {
	if !p.take('.') {
		return true, nil
	}
	if err := p.requireDigits(); err != nil {
		return false, err
	}
	return false, nil
}

func (p *parser) numberNode(start int, integer bool) (*node, error) {
	text := p.s[start:p.i]
	f, err := strconv.ParseFloat(text, 64)
	if err != nil {
		return nil, p.errorf("invalid number")
	}
	return &node{kind: kindNum, str: text, num: f, integer: integer}, nil
}

func (p *parser) requireDigits() error {
	if !p.hasDigit() {
		return p.errorf("invalid number")
	}
	p.consumeDigits()
	return nil
}

func (p *parser) hasDigit() bool {
	return !p.eof() && isDigit(p.s[p.i])
}

func (p *parser) consumeDigits() {
	for p.hasDigit() {
		p.i++
	}
}

func (p *parser) take(c byte) bool {
	if !p.peek(c) {
		return false
	}
	p.i++
	return true
}

func (p *parser) skip() {
	for p.i < len(p.s) && isSpace(p.s[p.i]) {
		p.i++
	}
}

func isSpace(c byte) bool {
	switch c {
	case ' ', '\n', '\r', '\t', ',':
		return true
	default:
		return false
	}
}

func (p *parser) peek(c byte) bool {
	return p.i < len(p.s) && p.s[p.i] == c
}

func (p *parser) eof() bool {
	return p.i >= len(p.s)
}

func (p *parser) errorf(format string, args ...any) error {
	return fmt.Errorf("at byte %d: %s", p.i, fmt.Sprintf(format, args...))
}

func isDigit(c byte) bool {
	return c >= '0' && c <= '9'
}

func isKeywordChar(c byte) bool {
	switch c {
	case ' ', '\n', '\r', '\t', ',', '{', '}', '[', ']', '"', ';':
		return false
	default:
		return true
	}
}
