/* ============================================================
   REGEX → MINIMIZED DFA SIMULATOR — APPLICATION LOGIC
   Contains: Parser, Thompson's, Subset, Hopcroft's, Visualization
   ============================================================ */

// ==================== SECTION 1: CONSTANTS ====================

const EXAMPLES = [
    { label: '(a|b)*abb', regex: '(a|b)*abb', desc: 'Strings ending in abb' },
    { label: 'a*b*', regex: 'a*b*', desc: 'Zero+ a\'s then zero+ b\'s' },
    { label: '(ab|ba)*', regex: '(ab|ba)*', desc: 'Alternating ab and ba' },
    { label: 'a(a|b)*b', regex: 'a(a|b)*b', desc: 'Starts with a, ends with b' },
    { label: '(a|b)*', regex: '(a|b)*', desc: 'Any string of a\'s and b\'s' },
    { label: 'ab|cd', regex: 'ab|cd', desc: 'Exactly ab or cd' },
    { label: '(0|1)*10', regex: '(0|1)*10', desc: 'Binary strings ending in 10' },
    { label: 'a+b+', regex: 'a+b+', desc: 'One+ a\'s then one+ b\'s' },
    { label: '(aa|bb)*', regex: '(aa|bb)*', desc: 'Pairs of same letter' },
    { label: 'a?b+c', regex: 'a?b+c', desc: 'Optional a, one+ b\'s, then c' },
];

const NODE_COLORS = {
    'parse-tree': { bg: '#faf5ff', border: '#c026d3', highlight: '#e879f9', font: '#4a044e' },
    'nfa': { bg: '#ecfeff', border: '#0891b2', highlight: '#22d3ee', font: '#164e63' },
    'dfa': { bg: '#ecfdf5', border: '#059669', highlight: '#34d399', font: '#064e3b' },
    'min-dfa': { bg: '#fffbeb', border: '#d97706', highlight: '#fbbf24', font: '#78350f' },
};

const ALGORITHM_INFO = {
    'parse-tree': {
        title: 'Regex Parsing',
        content: `<div class="algo-section"><h4>Recursive Descent Parser</h4>
        <p>The regex string is first <strong>tokenized</strong> into a sequence of tokens, then implicit concatenation operators are inserted. A <strong>recursive descent parser</strong> builds an Abstract Syntax Tree (AST) following this grammar:</p>
        <ul>
            <li><code>expr → term ('|' term)*</code> — Union</li>
            <li><code>term → factor ('·' factor)*</code> — Concatenation</li>
            <li><code>factor → atom ('*'|'+'|'?')*</code> — Quantifiers</li>
            <li><code>atom → CHAR | '(' expr ')'</code> — Base cases</li>
        </ul>
        <p>Operator precedence (highest to lowest): <code>* + ?</code> → <code>·</code> (concat) → <code>|</code> (union)</p></div>`
    },
    'nfa': {
        title: "Thompson's Construction",
        content: `<div class="algo-section"><h4>AST → ε-NFA</h4>
        <p>Each AST node is converted into an NFA <strong>fragment</strong> with exactly one start state and one accept state, using these rules:</p>
        <ul>
            <li><strong>Character c:</strong> start —<em>c</em>→ accept</li>
            <li><strong>Concatenation (r₁·r₂):</strong> Connect r₁'s accept to r₂'s start via ε</li>
            <li><strong>Union (r₁|r₂):</strong> New start with ε to both fragments; both accepts ε to new accept</li>
            <li><strong>Kleene Star (r*):</strong> New start ε to inner start & new accept; inner accept ε back to inner start & to new accept</li>
            <li><strong>Plus (r+):</strong> Like star but no ε from new start to new accept (must match at least once)</li>
            <li><strong>Optional (r?):</strong> Like union with ε (match zero or one time)</li>
        </ul></div>`
    },
    'dfa': {
        title: 'Subset Construction',
        content: `<div class="algo-section"><h4>ε-NFA → DFA (Powerset Construction)</h4>
        <p>Each DFA state represents a <strong>set of NFA states</strong>. The algorithm computes:</p>
        <ul>
            <li><strong>ε-closure(S):</strong> All states reachable from set S via ε-transitions only</li>
            <li><strong>move(S, a):</strong> All states reachable from S on input symbol <em>a</em></li>
            <li><strong>Start state:</strong> ε-closure({q₀})</li>
            <li><strong>Transitions:</strong> δ(S, a) = ε-closure(move(S, a))</li>
            <li><strong>Accepting:</strong> Any DFA state containing an NFA accept state</li>
        </ul>
        <p>In the worst case, the DFA can have <strong>2ⁿ</strong> states for an NFA with n states.</p></div>`
    },
    'min-dfa': {
        title: "Hopcroft's Minimization",
        content: `<div class="algo-section"><h4>DFA → Minimized DFA</h4>
        <p>Produces the <strong>smallest DFA</strong> that recognizes the same language, using <strong>partition refinement</strong>:</p>
        <ul>
            <li><strong>Initial partition:</strong> {accepting states} and {non-accepting states}</li>
            <li><strong>Refinement:</strong> For each group, check if all states transition to the same group on each symbol. If not, split the group.</li>
            <li><strong>Repeat</strong> until no group can be split further</li>
            <li><strong>Merge:</strong> All states within the same final partition are equivalent and can be merged into one state</li>
        </ul>
        <p>The result is the <strong>unique minimal DFA</strong> (up to isomorphism) for the given regular language.</p></div>`
    }
};

// ==================== SECTION 2: REGEX TOKENIZER ====================

const TType = {
    CHAR: 'CHAR', STAR: 'STAR', PLUS: 'PLUS', QUESTION: 'QUESTION',
    UNION: 'UNION', LPAREN: 'LPAREN', RPAREN: 'RPAREN', CONCAT: 'CONCAT'
};

class Token {
    constructor(type, value) { this.type = type; this.value = value; }
}

function tokenize(regex) {
    if (!regex || regex.length === 0) throw new Error('Empty regex');
    const tokens = [];
    for (let i = 0; i < regex.length; i++) {
        const c = regex[i];
        switch (c) {
            case '(': tokens.push(new Token(TType.LPAREN, c)); break;
            case ')': tokens.push(new Token(TType.RPAREN, c)); break;
            case '*': tokens.push(new Token(TType.STAR, c)); break;
            case '+': tokens.push(new Token(TType.PLUS, c)); break;
            case '?': tokens.push(new Token(TType.QUESTION, c)); break;
            case '|': tokens.push(new Token(TType.UNION, c)); break;
            default:
                if (/[a-zA-Z0-9]/.test(c)) {
                    tokens.push(new Token(TType.CHAR, c));
                } else {
                    throw new Error(`Invalid character '${c}' at position ${i + 1}`);
                }
        }
    }
    return tokens;
}

function insertConcats(tokens) {
    const result = [];
    const canPrecede = new Set([TType.CHAR, TType.STAR, TType.PLUS, TType.QUESTION, TType.RPAREN]);
    const canFollow = new Set([TType.CHAR, TType.LPAREN]);
    for (let i = 0; i < tokens.length; i++) {
        result.push(tokens[i]);
        if (i < tokens.length - 1 && canPrecede.has(tokens[i].type) && canFollow.has(tokens[i + 1].type)) {
            result.push(new Token(TType.CONCAT, '·'));
        }
    }
    return result;
}

// ==================== SECTION 3: REGEX PARSER (AST) ====================

const NType = { CHAR: 'CHAR', CONCAT: 'CONCAT', UNION: 'UNION', STAR: 'STAR', PLUS: 'PLUS', QUESTION: 'QUESTION' };

class ASTNode {
    constructor(type, value, left, right) {
        this.type = type;
        this.value = value || null;
        this.left = left || null;
        this.right = right || null;
    }
}

class RegexParser {
    constructor(tokens) { this.tokens = tokens; this.pos = 0; }
    peek() { return this.pos < this.tokens.length ? this.tokens[this.pos] : null; }
    consume(type) {
        const t = this.peek();
        if (!t || t.type !== type) throw new Error(`Expected ${type} but got ${t ? t.type : 'end of input'}`);
        this.pos++;
        return t;
    }
    parse() {
        if (this.tokens.length === 0) throw new Error('Empty expression');
        const ast = this.parseExpr();
        if (this.pos < this.tokens.length) throw new Error(`Unexpected '${this.tokens[this.pos].value}' after valid expression`);
        return ast;
    }
    parseExpr() {
        let node = this.parseTerm();
        while (this.peek() && this.peek().type === TType.UNION) {
            this.consume(TType.UNION);
            node = new ASTNode(NType.UNION, '|', node, this.parseTerm());
        }
        return node;
    }
    parseTerm() {
        let node = this.parseFactor();
        while (this.peek() && this.peek().type === TType.CONCAT) {
            this.consume(TType.CONCAT);
            node = new ASTNode(NType.CONCAT, '·', node, this.parseFactor());
        }
        return node;
    }
    parseFactor() {
        let node = this.parseAtom();
        while (this.peek() && [TType.STAR, TType.PLUS, TType.QUESTION].includes(this.peek().type)) {
            const op = this.peek();
            this.pos++;
            if (op.type === TType.STAR) node = new ASTNode(NType.STAR, '*', node);
            else if (op.type === TType.PLUS) node = new ASTNode(NType.PLUS, '+', node);
            else node = new ASTNode(NType.QUESTION, '?', node);
        }
        return node;
    }
    parseAtom() {
        const t = this.peek();
        if (!t) throw new Error('Unexpected end of expression');
        if (t.type === TType.CHAR) { this.pos++; return new ASTNode(NType.CHAR, t.value); }
        if (t.type === TType.LPAREN) {
            this.consume(TType.LPAREN);
            const node = this.parseExpr();
            this.consume(TType.RPAREN);
            return node;
        }
        throw new Error(`Unexpected '${t.value}'`);
    }
}

// ==================== SECTION 4: THOMPSON'S CONSTRUCTION ====================

let nfaStateId = 0;

class NFAState {
    constructor() {
        this.id = nfaStateId++;
        this.transitions = {};
        this.epsilonTransitions = [];
    }
    on(symbol, target) {
        if (!this.transitions[symbol]) this.transitions[symbol] = [];
        this.transitions[symbol].push(target);
    }
    epsilon(target) { this.epsilonTransitions.push(target); }
}

class NFAFragment {
    constructor(start, accept) { this.start = start; this.accept = accept; }
}

function buildThompsonNFA(ast) {
    nfaStateId = 0;
    const frag = buildFragment(ast);
    return frag;
}

function buildFragment(node) {
    switch (node.type) {
        case NType.CHAR: {
            const s = new NFAState(), a = new NFAState();
            s.on(node.value, a);
            return new NFAFragment(s, a);
        }
        case NType.CONCAT: {
            const l = buildFragment(node.left), r = buildFragment(node.right);
            l.accept.epsilon(r.start);
            return new NFAFragment(l.start, r.accept);
        }
        case NType.UNION: {
            const s = new NFAState(), a = new NFAState();
            const l = buildFragment(node.left), r = buildFragment(node.right);
            s.epsilon(l.start); s.epsilon(r.start);
            l.accept.epsilon(a); r.accept.epsilon(a);
            return new NFAFragment(s, a);
        }
        case NType.STAR: {
            const s = new NFAState(), a = new NFAState();
            const inner = buildFragment(node.left);
            s.epsilon(inner.start); s.epsilon(a);
            inner.accept.epsilon(inner.start); inner.accept.epsilon(a);
            return new NFAFragment(s, a);
        }
        case NType.PLUS: {
            const s = new NFAState(), a = new NFAState();
            const inner = buildFragment(node.left);
            s.epsilon(inner.start);
            inner.accept.epsilon(inner.start); inner.accept.epsilon(a);
            return new NFAFragment(s, a);
        }
        case NType.QUESTION: {
            const s = new NFAState(), a = new NFAState();
            const inner = buildFragment(node.left);
            s.epsilon(inner.start); s.epsilon(a);
            inner.accept.epsilon(a);
            return new NFAFragment(s, a);
        }
        default: throw new Error(`Unknown AST node type: ${node.type}`);
    }
}

// ==================== SECTION 5: SUBSET CONSTRUCTION ====================

function collectNFAStates(nfa) {
    const states = [], visited = new Set(), queue = [nfa.start];
    while (queue.length > 0) {
        const s = queue.shift();
        if (visited.has(s.id)) continue;
        visited.add(s.id);
        states.push(s);
        Object.values(s.transitions).forEach(arr => arr.forEach(t => queue.push(t)));
        s.epsilonTransitions.forEach(t => queue.push(t));
    }
    return states.sort((a, b) => a.id - b.id);
}

function getAlphabet(nfa) {
    const alpha = new Set();
    collectNFAStates(nfa).forEach(s => Object.keys(s.transitions).forEach(sym => alpha.add(sym)));
    return Array.from(alpha).sort();
}

function epsilonClosure(states) {
    const closure = new Map();
    states.forEach(s => closure.set(s.id, s));
    const stack = [...states];
    while (stack.length > 0) {
        const s = stack.pop();
        for (const t of s.epsilonTransitions) {
            if (!closure.has(t.id)) { closure.set(t.id, t); stack.push(t); }
        }
    }
    return Array.from(closure.values()).sort((a, b) => a.id - b.id);
}

function move(states, symbol) {
    const result = new Map();
    for (const s of states) {
        if (s.transitions[symbol]) {
            s.transitions[symbol].forEach(t => result.set(t.id, t));
        }
    }
    return Array.from(result.values());
}

function stateSetKey(states) { return states.map(s => s.id).sort((a, b) => a - b).join(','); }

function subsetConstruction(nfa) {
    const alphabet = getAlphabet(nfa);
    const startClosure = epsilonClosure([nfa.start]);
    const startKey = stateSetKey(startClosure);

    const dfaStates = new Map();
    let dfaId = 0;
    const queue = [startClosure];

    dfaStates.set(startKey, {
        id: dfaId++,
        nfaStateIds: startClosure.map(s => s.id),
        transitions: {},
        isAccepting: startClosure.some(s => s.id === nfa.accept.id)
    });

    while (queue.length > 0) {
        const current = queue.shift();
        const currentKey = stateSetKey(current);
        const currentDFA = dfaStates.get(currentKey);

        for (const sym of alphabet) {
            const moved = move(current, sym);
            if (moved.length === 0) continue;
            const closure = epsilonClosure(moved);
            const closureKey = stateSetKey(closure);

            if (!dfaStates.has(closureKey)) {
                dfaStates.set(closureKey, {
                    id: dfaId++,
                    nfaStateIds: closure.map(s => s.id),
                    transitions: {},
                    isAccepting: closure.some(s => s.id === nfa.accept.id)
                });
                queue.push(closure);
            }
            currentDFA.transitions[sym] = dfaStates.get(closureKey).id;
        }
    }

    return { states: Array.from(dfaStates.values()), startId: 0, alphabet };
}

// ==================== SECTION 6: HOPCROFT'S MINIMIZATION ====================

function minimizeDFA(dfa) {
    const statesArr = dfa.states;
    const alphabet = dfa.alphabet;
    const byId = {};
    statesArr.forEach(s => byId[s.id] = s);

    const accepting = statesArr.filter(s => s.isAccepting).map(s => s.id);
    const nonAccepting = statesArr.filter(s => !s.isAccepting).map(s => s.id);

    let P = [];
    if (nonAccepting.length > 0) P.push(new Set(nonAccepting));
    if (accepting.length > 0) P.push(new Set(accepting));
    if (P.length === 0) return { states: [], startId: 0, alphabet, partitions: [] };

    function findGroup(stateId) {
        for (let i = 0; i < P.length; i++) { if (P[i].has(stateId)) return i; }
        return -1;
    }

    let changed = true;
    const partitionHistory = [P.map(g => Array.from(g))];

    while (changed) {
        changed = false;
        const newP = [];
        for (const group of P) {
            if (group.size <= 1) { newP.push(group); continue; }
            const arr = Array.from(group);
            const subs = new Map();
            for (const sid of arr) {
                const sig = alphabet.map(sym => {
                    const t = byId[sid].transitions[sym];
                    return t !== undefined ? findGroup(t) : -1;
                }).join(',');
                if (!subs.has(sig)) subs.set(sig, []);
                subs.get(sig).push(sid);
            }
            for (const states of subs.values()) newP.push(new Set(states));
            if (subs.size > 1) changed = true;
        }
        P = newP;
        partitionHistory.push(P.map(g => Array.from(g)));
    }

    // Build minimized DFA
    const startGroup = findGroup(dfa.startId);
    const renumber = {};
    renumber[startGroup] = 0;
    let nextId = 1;
    P.forEach((_, idx) => { if (idx !== startGroup) renumber[idx] = nextId++; });

    const minStates = [];
    P.forEach((group, idx) => {
        const rep = byId[Array.from(group)[0]];
        const transitions = {};
        for (const sym of alphabet) {
            const t = rep.transitions[sym];
            if (t !== undefined) transitions[sym] = renumber[findGroup(t)];
        }
        const origDFAIds = Array.from(group);
        const nfaStateIds = [];
        origDFAIds.forEach(did => { if (byId[did].nfaStateIds) nfaStateIds.push(...byId[did].nfaStateIds); });

        minStates.push({
            id: renumber[idx],
            originalDFAStates: origDFAIds,
            nfaStateIds: [...new Set(nfaStateIds)].sort((a, b) => a - b),
            transitions,
            isAccepting: rep.isAccepting
        });
    });

    minStates.sort((a, b) => a.id - b.id);

    return {
        states: minStates,
        startId: 0,
        alphabet,
        partitions: P.map((g, i) => ({ id: renumber[i], states: Array.from(g) })),
        partitionHistory
    };
}

// ==================== SECTION 7: VISUALIZATION ====================

let currentNetwork = null;

function destroyNetwork() {
    if (currentNetwork) { currentNetwork.destroy(); currentNetwork = null; }
}

function renderParseTree(ast) {
    destroyNetwork();
    const container = document.getElementById('graph-container');
    const nodes = [], edges = [];
    let nodeId = 0;

    function walk(node, parentId) {
        const id = nodeId++;
        let label, color, shape;
        if (node.type === NType.CHAR) {
            label = node.value;
            color = { background: '#faf5ff', border: '#c026d3', highlight: { background: '#f5d0fe', border: '#a21caf' } };
            shape = 'circle';
        } else {
            const opLabels = { CONCAT: '·', UNION: '|', STAR: '*', PLUS: '+', QUESTION: '?' };
            label = opLabels[node.type] || node.type;
            color = { background: '#f3e8ff', border: '#9333ea', highlight: { background: '#e9d5ff', border: '#7e22ce' } };
            shape = 'box';
        }
        nodes.push({
            id, label, shape, color,
            font: { color: '#4a044e', size: 18, face: 'JetBrains Mono', bold: true },
            borderWidth: 2.5, size: 30,
            shapeProperties: { borderRadius: shape === 'box' ? 8 : 0 }
        });
        if (parentId !== null) {
            edges.push({ from: parentId, to: id, color: { color: '#9333ea', opacity: 0.5 }, width: 2.5 });
        }
        if (node.left) walk(node.left, id);
        if (node.right) walk(node.right, id);
    }

    walk(ast, null);

    const data = { nodes: new vis.DataSet(nodes), edges: new vis.DataSet(edges) };
    const options = {
        layout: { hierarchical: { direction: 'UD', sortMethod: 'directed', levelSeparation: 80, nodeSpacing: 100, treeSpacing: 120 } },
        edges: { smooth: { type: 'cubicBezier' }, arrows: { to: false }, width: 2.5 },
        physics: false,
        interaction: { dragNodes: true, zoomView: false, dragView: true }
    };
    currentNetwork = new vis.Network(container, data, options);
    currentNetwork.fit({ animation: { duration: 400, easingFunction: 'easeInOutQuad' }, maxZoomLevel: 2.5 });
}

function buildAutomataGraph(statesData, startId, isNFA, colorScheme) {
    const nodes = [], edges = [];
    const edgeMap = {};

    // Invisible start arrow node
    nodes.push({
        id: 'start_arrow', label: '', shape: 'dot', size: 1,
        color: { background: 'transparent', border: 'transparent' },
        fixed: false, physics: true
    });
    edges.push({
        from: 'start_arrow', to: startId, label: 'start',
        color: { color: '#059669' }, width: 2.5,
        font: { color: '#059669', size: 13, face: 'Inter', bold: true, strokeWidth: 3, strokeColor: '#ffffff' },
        arrows: { to: { enabled: true, scaleFactor: 1.0 } },
        smooth: { type: 'straightCross' },
        dashes: false,
        length: 80
    });

    for (const state of statesData) {
        const isStart = state.id === startId;
        const isAccept = state.isAccepting;

        let label = `q${state.id}`;
        if (state.nfaStateIds && !isNFA) {
            label = `D${state.id}`;
        }
        if (state.originalDFAStates) {
            label = `M${state.id}`;
        }

        const borderW = isAccept ? 5 : 2;
        const bgColor = isAccept
            ? '#fffdf5'
            : colorScheme.bg;
        const borderColor = isAccept ? '#d97706' : colorScheme.border;

        let title = '';
        if (state.nfaStateIds && !isNFA) {
            title = `NFA states: {${state.nfaStateIds.join(', ')}}`;
        }
        if (state.originalDFAStates) {
            title = `DFA states: {D${state.originalDFAStates.join(', D')}}`;
        }

        nodes.push({
            id: state.id, label, title: title || undefined,
            shape: 'circle', size: 38,
            color: {
                background: bgColor, border: borderColor,
                highlight: { background: colorScheme.highlight, border: borderColor },
                hover: { background: colorScheme.bg, border: colorScheme.highlight }
            },
            font: { color: colorScheme.font, size: 16, face: 'JetBrains Mono', bold: isAccept },
            borderWidth: borderW,
            shadow: isAccept ? { enabled: true, color: 'rgba(251,191,36,0.3)', size: 14 } : { enabled: true, color: 'rgba(0,0,0,0.3)', size: 6 }
        });

        // Regular transitions
        if (isNFA) {
            for (const [sym, targets] of Object.entries(state.transitions)) {
                for (const target of targets) {
                    const tid = target.id !== undefined ? target.id : target;
                    const key = `${state.id}→${tid}|regular`;
                    if (!edgeMap[key]) edgeMap[key] = { from: state.id, to: tid, labels: [], isEpsilon: false };
                    if (!edgeMap[key].labels.includes(sym)) edgeMap[key].labels.push(sym);
                }
            }
            for (const target of (state.epsilonTransitions || [])) {
                const tid = target.id !== undefined ? target.id : target;
                const key = `${state.id}→${tid}|epsilon`;
                if (!edgeMap[key]) edgeMap[key] = { from: state.id, to: tid, labels: ['ε'], isEpsilon: true };
            }
        } else {
            for (const [sym, tid] of Object.entries(state.transitions)) {
                const key = `${state.id}→${tid}|regular`;
                if (!edgeMap[key]) edgeMap[key] = { from: state.id, to: tid, labels: [], isEpsilon: false };
                if (!edgeMap[key].labels.includes(sym)) edgeMap[key].labels.push(sym);
            }
        }
    }

    // Build vis edges from map
    for (const e of Object.values(edgeMap)) {
        const isSelf = e.from === e.to;
        edges.push({
            from: e.from, to: e.to,
            label: e.labels.join(', '),
            color: { color: e.isEpsilon ? '#9333ea' : colorScheme.border, opacity: 0.8 },
            width: e.isEpsilon ? 1.8 : 2.5,
            dashes: e.isEpsilon ? [6, 4] : false,
            font: { color: e.isEpsilon ? '#7e22ce' : colorScheme.font, size: 15, face: 'JetBrains Mono', strokeWidth: 4, strokeColor: '#ffffff', bold: true },
            arrows: { to: { enabled: true, scaleFactor: 1.0 } },
            smooth: isSelf
                ? { enabled: true, type: 'curvedCW', roundness: 0.5 }
                : { enabled: true, type: 'curvedCW', roundness: 0.18 },
            selfReference: isSelf ? { size: 30, angle: Math.PI / 4 } : undefined
        });
    }

    return { nodes: new vis.DataSet(nodes), edges: new vis.DataSet(edges) };
}

function renderAutomata(statesData, startId, isNFA, colorKey) {
    destroyNetwork();
    const container = document.getElementById('graph-container');
    const colorScheme = NODE_COLORS[colorKey];
    const data = buildAutomataGraph(statesData, startId, isNFA, colorScheme);

    // Scale physics based on number of states for optimal layout
    const n = statesData.length;
    const springLen = n <= 4 ? 200 : n <= 8 ? 160 : n <= 14 ? 130 : 110;
    const gravity = n <= 4 ? -4000 : n <= 8 ? -5000 : n <= 14 ? -6000 : -8000;
    const springConst = n <= 8 ? 0.05 : 0.06;

    const options = {
        physics: {
            enabled: true,
            barnesHut: {
                gravitationalConstant: gravity,
                springLength: springLen,
                springConstant: springConst,
                damping: 0.2,
                avoidOverlap: 0.5
            },
            stabilization: { iterations: 300, fit: true }
        },
        edges: { smooth: { type: 'curvedCW', roundness: 0.18 } },
        interaction: {
            hover: true, tooltipDelay: 150,
            dragNodes: true, zoomView: false, dragView: true,
            keyboard: false
        },
        nodes: { shadow: { enabled: true, color: 'rgba(0,0,0,0.3)', size: 8 } }
    };

    currentNetwork = new vis.Network(container, data, options);
    currentNetwork.once('stabilizationIterationsDone', () => {
        currentNetwork.setOptions({ physics: { enabled: false } });
        currentNetwork.fit({ animation: { duration: 500, easingFunction: 'easeInOutQuad' }, maxZoomLevel: 2.0, minZoomLevel: 0.3 });
    });
}

// ==================== SECTION 8: TRANSITION TABLES ====================

function buildNFATable(nfa) {
    const states = collectNFAStates(nfa);
    const alphabet = getAlphabet(nfa);
    const cols = ['State', 'ε', ...alphabet];

    let html = '<table class="trans-table"><thead><tr>';
    cols.forEach(c => html += `<th>${c}</th>`);
    html += '</tr></thead><tbody>';

    for (const s of states) {
        const isStart = s.id === nfa.start.id;
        const isAccept = s.id === nfa.accept.id;
        const prefix = (isStart ? '→' : '') + (isAccept ? '*' : '');
        const cls = isStart && isAccept ? 'state-both' : isStart ? 'state-start' : isAccept ? 'state-accept' : '';

        html += `<tr><td class="state-label-cell ${cls}">${prefix}q${s.id}</td>`;
        // Epsilon
        const eps = s.epsilonTransitions.map(t => `q${t.id}`);
        html += `<td>${eps.length > 0 ? '{' + eps.join(', ') + '}' : '∅'}</td>`;
        // Symbols
        for (const sym of alphabet) {
            const targets = (s.transitions[sym] || []).map(t => `q${t.id}`);
            html += `<td>${targets.length > 0 ? '{' + targets.join(', ') + '}' : '∅'}</td>`;
        }
        html += '</tr>';
    }

    html += '</tbody></table>';
    return html;
}

function buildDFATable(dfa, prefix = 'D') {
    const cols = ['State', 'NFA States', ...dfa.alphabet];
    let html = '<table class="trans-table"><thead><tr>';
    cols.forEach(c => html += `<th>${c}</th>`);
    html += '</tr></thead><tbody>';

    for (const s of dfa.states) {
        const isStart = s.id === dfa.startId;
        const marker = (isStart ? '→' : '') + (s.isAccepting ? '*' : '');
        const cls = isStart && s.isAccepting ? 'state-both' : isStart ? 'state-start' : s.isAccepting ? 'state-accept' : '';

        html += `<tr><td class="state-label-cell ${cls}">${marker}${prefix}${s.id}</td>`;
        html += `<td>{${(s.nfaStateIds || []).join(', ')}}</td>`;
        for (const sym of dfa.alphabet) {
            const t = s.transitions[sym];
            html += `<td>${t !== undefined ? prefix + t : '—'}</td>`;
        }
        html += '</tr>';
    }

    html += '</tbody></table>';
    return html;
}

function buildMinDFATable(minDfa) {
    const cols = ['State', 'DFA States', ...minDfa.alphabet];
    let html = '<table class="trans-table"><thead><tr>';
    cols.forEach(c => html += `<th>${c}</th>`);
    html += '</tr></thead><tbody>';

    for (const s of minDfa.states) {
        const isStart = s.id === minDfa.startId;
        const marker = (isStart ? '→' : '') + (s.isAccepting ? '*' : '');
        const cls = isStart && s.isAccepting ? 'state-both' : isStart ? 'state-start' : s.isAccepting ? 'state-accept' : '';

        html += `<tr><td class="state-label-cell ${cls}">${marker}M${s.id}</td>`;
        html += `<td>{D${(s.originalDFAStates || []).join(', D')}}</td>`;
        for (const sym of minDfa.alphabet) {
            const t = s.transitions[sym];
            html += `<td>${t !== undefined ? 'M' + t : '—'}</td>`;
        }
        html += '</tr>';
    }

    html += '</tbody></table>';
    return html;
}

// ==================== SECTION 9: STRING TESTING ====================

function testString(dfa, input) {
    let current = dfa.startId;
    const trace = [{ state: current, symbol: null }];

    for (let i = 0; i < input.length; i++) {
        const sym = input[i];
        const state = dfa.states.find(s => s.id === current);
        if (!state || state.transitions[sym] === undefined) {
            return { accepted: false, trace, stuck: true, stuckAt: i, stuckChar: sym };
        }
        current = state.transitions[sym];
        trace.push({ state: current, symbol: sym });
    }

    const finalState = dfa.states.find(s => s.id === current);
    return { accepted: finalState ? finalState.isAccepting : false, trace, stuck: false };
}

let traceInterval = null;

function stopTrace() {
    if (traceInterval) { clearInterval(traceInterval); traceInterval = null; }
    document.getElementById('stop-trace-btn').classList.add('hidden');
}

function runTrace(dfa, input, colorKey, prefix) {
    stopTrace();
    const result = testString(dfa, input);
    const display = document.getElementById('trace-display');
    const stopBtn = document.getElementById('stop-trace-btn');
    display.classList.remove('hidden');
    stopBtn.classList.remove('hidden');

    display.innerHTML = '<span class="trace-state active">' + prefix + result.trace[0].state + '</span>';

    let step = 1;
    traceInterval = setInterval(() => {
        if (step >= result.trace.length) {
            clearInterval(traceInterval);
            traceInterval = null;
            stopBtn.classList.add('hidden');

            // Show result
            const last = result.trace[result.trace.length - 1];
            const finalState = dfa.states.find(s => s.id === last.state);
            const accepted = finalState ? finalState.isAccepting : false;
            display.innerHTML += `<span style="margin-left:12px;font-weight:700;color:${accepted ? 'var(--accent-green)' : 'var(--accent-red)'}"> → ${accepted ? '✓ ACCEPTED' : '✗ REJECTED'}</span>`;

            // Highlight node in graph
            if (currentNetwork) {
                try { currentNetwork.selectNodes([last.state]); } catch (e) {}
            }
            return;
        }

        const t = result.trace[step];
        display.innerHTML += `<span class="trace-arrow">—<span class="trace-symbol">${t.symbol}</span>→</span><span class="trace-state active">${prefix}${t.state}</span>`;

        // Highlight node
        if (currentNetwork) {
            try { currentNetwork.selectNodes([t.state]); } catch (e) {}
        }

        step++;
    }, 600);

    // Handle stuck case
    if (result.stuck) {
        const totalDelay = result.trace.length * 600;
        setTimeout(() => {
            display.innerHTML += `<span class="trace-arrow">—<span class="trace-symbol">${result.stuckChar}</span>→</span><span style="color:var(--accent-red);font-weight:700">STUCK (no transition) → ✗ REJECTED</span>`;
            stopBtn.classList.add('hidden');
        }, totalDelay);
    }
}

// ==================== SECTION 10: UI CONTROLLER ====================

let appState = {
    ast: null,
    nfa: null,
    dfa: null,
    minDfa: null,
    currentStep: 'parse-tree'
};

function showError(msg) {
    const el = document.getElementById('regex-error');
    el.textContent = msg;
    el.classList.remove('hidden');
}
function hideError() {
    document.getElementById('regex-error').classList.add('hidden');
}

function switchStep(step) {
    appState.currentStep = step;

    // Update tabs
    document.querySelectorAll('.step-tab').forEach(t => t.classList.remove('active'));
    document.querySelector(`.step-tab[data-step="${step}"]`).classList.add('active');

    // Update viz title
    const titles = { 'parse-tree': 'Parse Tree (AST)', 'nfa': 'ε-NFA (Thompson\'s Construction)', 'dfa': 'DFA (Subset Construction)', 'min-dfa': 'Minimized DFA (Hopcroft\'s)' };
    document.getElementById('viz-title').textContent = titles[step];

    // Update badges
    const statesBadge = document.getElementById('states-badge');
    const transBadge = document.getElementById('transitions-badge');

    // Update legend
    const legend = document.getElementById('graph-legend');

    // Update graph & table
    const tableContent = document.getElementById('table-content');
    const algoContent = document.getElementById('algorithm-content');

    algoContent.innerHTML = ALGORITHM_INFO[step].content;

    stopTrace();

    switch (step) {
        case 'parse-tree':
            statesBadge.classList.add('hidden');
            transBadge.classList.add('hidden');
            legend.classList.add('hidden');
            renderParseTree(appState.ast);
            tableContent.innerHTML = '<p style="color:var(--text-muted);font-size:0.85rem;padding:12px;">The parse tree shows the hierarchical structure of the regex. Internal nodes are operators, leaf nodes are characters.</p>';
            break;
        case 'nfa': {
            const nfaStates = collectNFAStates(appState.nfa);
            let transCount = 0;
            nfaStates.forEach(s => {
                transCount += s.epsilonTransitions.length;
                Object.values(s.transitions).forEach(arr => transCount += arr.length);
            });
            statesBadge.textContent = `${nfaStates.length} states`;
            transBadge.textContent = `${transCount} transitions`;
            statesBadge.classList.remove('hidden');
            transBadge.classList.remove('hidden');
            legend.classList.remove('hidden');
            renderAutomata(nfaStates, appState.nfa.start.id, true, 'nfa');
            tableContent.innerHTML = buildNFATable(appState.nfa);
            break;
        }
        case 'dfa': {
            let transCount = 0;
            appState.dfa.states.forEach(s => transCount += Object.keys(s.transitions).length);
            statesBadge.textContent = `${appState.dfa.states.length} states`;
            transBadge.textContent = `${transCount} transitions`;
            statesBadge.classList.remove('hidden');
            transBadge.classList.remove('hidden');
            legend.classList.remove('hidden');
            renderAutomata(appState.dfa.states, appState.dfa.startId, false, 'dfa');
            tableContent.innerHTML = buildDFATable(appState.dfa);
            break;
        }
        case 'min-dfa': {
            let transCount = 0;
            appState.minDfa.states.forEach(s => transCount += Object.keys(s.transitions).length);
            statesBadge.textContent = `${appState.minDfa.states.length} states`;
            transBadge.textContent = `${transCount} transitions`;
            statesBadge.classList.remove('hidden');
            transBadge.classList.remove('hidden');
            legend.classList.remove('hidden');
            renderAutomata(appState.minDfa.states, appState.minDfa.startId, false, 'min-dfa');
            tableContent.innerHTML = buildMinDFATable(appState.minDfa);
            break;
        }
    }
}

function runConversion(regex) {
    hideError();
    stopTrace();

    try {
        // Step 1: Parse
        const tokens = tokenize(regex);
        const withConcats = insertConcats(tokens);
        const parser = new RegexParser(withConcats);
        const ast = parser.parse();
        appState.ast = ast;

        // Step 2: Thompson's Construction
        const nfa = buildThompsonNFA(ast);
        appState.nfa = nfa;

        // Step 3: Subset Construction
        const dfa = subsetConstruction(nfa);
        appState.dfa = dfa;

        // Step 4: Hopcroft's Minimization
        const minDfa = minimizeDFA(dfa);
        appState.minDfa = minDfa;

        // Show main content
        document.getElementById('main-content').classList.remove('hidden');

        // Update stats
        const nfaCount = collectNFAStates(nfa).length;
        const dfaCount = dfa.states.length;
        const minCount = minDfa.states.length;
        document.getElementById('stat-nfa-states').textContent = nfaCount;
        document.getElementById('stat-dfa-states').textContent = dfaCount;
        document.getElementById('stat-min-states').textContent = minCount;
        const reduction = dfaCount > 0 ? Math.round((1 - minCount / dfaCount) * 100) : 0;
        document.getElementById('stat-reduction-val').textContent = reduction + '%';

        // Switch to parse tree
        switchStep('parse-tree');

        // Scroll to content
        document.getElementById('main-content').scrollIntoView({ behavior: 'smooth', block: 'start' });

    } catch (err) {
        showError('Error: ' + err.message);
    }
}

// ==================== SECTION 11: EVENT HANDLERS ====================

document.addEventListener('DOMContentLoaded', () => {
    const regexInput = document.getElementById('regex-input');
    const convertBtn = document.getElementById('convert-btn');
    const examplesBtn = document.getElementById('examples-btn');
    const examplesDropdown = document.getElementById('examples-dropdown');
    const fitBtn = document.getElementById('fit-btn');
    const testBtn = document.getElementById('test-btn');
    const traceBtn = document.getElementById('trace-btn');
    const stopTraceBtn = document.getElementById('stop-trace-btn');
    const testStringInput = document.getElementById('test-string');
    const testResult = document.getElementById('test-result');

    // Populate examples dropdown
    EXAMPLES.forEach(ex => {
        const btn = document.createElement('button');
        btn.className = 'dropdown-item';
        btn.textContent = ex.label;
        btn.title = ex.desc;
        btn.addEventListener('click', () => {
            regexInput.value = ex.regex;
            examplesDropdown.classList.remove('open');
            runConversion(ex.regex);
        });
        examplesDropdown.appendChild(btn);
    });

    // Convert
    convertBtn.addEventListener('click', () => {
        const regex = regexInput.value.trim();
        if (regex) runConversion(regex);
    });
    regexInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            const regex = regexInput.value.trim();
            if (regex) runConversion(regex);
        }
    });

    // Examples dropdown toggle
    examplesBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        examplesDropdown.classList.toggle('open');
    });
    document.addEventListener('click', () => examplesDropdown.classList.remove('open'));

    // Step tabs
    document.querySelectorAll('.step-tab').forEach(tab => {
        tab.addEventListener('click', () => {
            if (appState.ast) switchStep(tab.dataset.step);
        });
    });

    // Info tabs
    document.querySelectorAll('.info-tab').forEach(tab => {
        tab.addEventListener('click', () => {
            document.querySelectorAll('.info-tab').forEach(t => t.classList.remove('active'));
            document.querySelectorAll('.info-pane').forEach(p => p.classList.remove('active'));
            tab.classList.add('active');
            document.getElementById(tab.dataset.info + '-content').classList.add('active');
        });
    });

    // Zoom toggle & fit
    const zoomToggleBtn = document.getElementById('zoom-toggle-btn');
    let zoomEnabled = false;

    zoomToggleBtn.addEventListener('click', () => {
        zoomEnabled = !zoomEnabled;
        zoomToggleBtn.classList.toggle('active', zoomEnabled);
        zoomToggleBtn.textContent = zoomEnabled ? '🔍 Zoom ON' : '🔍 Zoom';
        if (currentNetwork) {
            currentNetwork.setOptions({ interaction: { zoomView: zoomEnabled } });
        }
    });
    fitBtn.addEventListener('click', () => {
        if (currentNetwork) currentNetwork.fit({ animation: { duration: 400, easingFunction: 'easeInOutQuad' } });
    });

    // String tester
    function getActiveDFA() {
        const step = appState.currentStep;
        if (step === 'min-dfa' && appState.minDfa) return { dfa: appState.minDfa, prefix: 'M', colorKey: 'min-dfa' };
        if (step === 'dfa' && appState.dfa) return { dfa: appState.dfa, prefix: 'D', colorKey: 'dfa' };
        // Default to min-dfa
        if (appState.minDfa) return { dfa: appState.minDfa, prefix: 'M', colorKey: 'min-dfa' };
        return null;
    }

    testBtn.addEventListener('click', () => {
        const input = testStringInput.value;
        const target = getActiveDFA();
        if (!target) return;

        const result = testString(target.dfa, input);
        testResult.classList.remove('hidden', 'accepted', 'rejected');
        testResult.classList.add(result.accepted ? 'accepted' : 'rejected');
        testResult.textContent = result.accepted
            ? `✓ ACCEPTED — "${input}" is in the language`
            : `✗ REJECTED — "${input}" is NOT in the language` + (result.stuck ? ` (no transition on '${result.stuckChar}' from state ${target.prefix}${result.trace[result.trace.length - 1].state})` : '');
        document.getElementById('trace-display').classList.add('hidden');
    });

    traceBtn.addEventListener('click', () => {
        const input = testStringInput.value;
        const target = getActiveDFA();
        if (!target) return;
        testResult.classList.add('hidden');

        // Ensure we're viewing the right automaton
        if (appState.currentStep !== 'min-dfa' && appState.currentStep !== 'dfa') {
            switchStep('min-dfa');
        }

        runTrace(target.dfa, input, target.colorKey, target.prefix);
    });

    stopTraceBtn.addEventListener('click', stopTrace);

    testStringInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') testBtn.click();
    });

    // Load default example
    regexInput.value = '(a|b)*abb';
});
