/**
 * DFA Class to handle DFA representation and minimization.
 */
class DFA {
    constructor(states, alphabet, transitions, startState, acceptStates) {
        this.states = states; // Array of state names
        this.alphabet = alphabet; // Array of symbols
        this.transitions = transitions; // Object: { state: { symbol: nextState } }
        this.startState = startState;
        this.acceptStates = new Set(acceptStates || []);
    }

    /**
     * Removes unreachable states from the DFA.
     */
    removeUnreachableStates() {
        const reachable = new Set();
        const stack = [this.startState];
        reachable.add(this.startState);

        while (stack.length > 0) {
            const state = stack.pop();
            for (const symbol of this.alphabet) {
                const nextState = this.transitions[state][symbol];
                if (nextState && !reachable.has(nextState)) {
                    reachable.add(nextState);
                    stack.push(nextState);
                }
            }
        }

        const newStates = this.states.filter(s => reachable.has(s));
        const newTransitions = {};
        newStates.forEach(s => {
            newTransitions[s] = this.transitions[s];
        });
        const newAcceptStates = Array.from(this.acceptStates).filter(s => reachable.has(s));

        return new DFA(newStates, this.alphabet, newTransitions, this.startState, newAcceptStates);
    }

    /**
     * Minimizes the DFA using the Table Filling Algorithm.
     * Returns an object containing steps and the final minimized DFA.
     */
    minimize() {
        // 1. Remove unreachable states first
        const dfa = this.removeUnreachableStates();
        const states = dfa.states;
        const alphabet = dfa.alphabet;
        const transitions = dfa.transitions;
        const acceptStates = dfa.acceptStates;

        const steps = [];
        steps.push({
            title: "Step 1: Remove Unreachable States",
            description: `Reachable states: ${states.join(", ")}`,
            removed: this.states.filter(s => !states.includes(s))
        });

        // 2. Initialize the table for pairs of states
        const table = {};
        const pairs = [];
        for (let i = 0; i < states.length; i++) {
            for (let j = i + 1; j < states.length; j++) {
                const pair = [states[i], states[j]].sort().join("-");
                pairs.push(pair);
                table[pair] = {
                    distinguishable: false,
                    reason: null
                };
            }
        }

        // 3. Mark pairs where one is accept and the other is not
        const initialMarked = [];
        for (const pair of pairs) {
            const [s1, s2] = pair.split("-");
            const isS1Accept = acceptStates.has(s1);
            const isS2Accept = acceptStates.has(s2);

            if (isS1Accept !== isS2Accept) {
                table[pair].distinguishable = true;
                table[pair].reason = "One is final, other is non-final";
                initialMarked.push(pair);
            }
        }

        steps.push({
            title: "Step 2: Initial Marking",
            description: "Mark pairs where one state is an accepting state and the other is not.",
            marked: [...initialMarked],
            table: JSON.parse(JSON.stringify(table))
        });

        // 4. Iteratively mark pairs
        let changed = true;
        let iteration = 1;
        while (changed) {
            changed = false;
            const iterationMarked = [];
            for (const pair of pairs) {
                if (table[pair].distinguishable) continue;

                const [s1, s2] = pair.split("-");
                for (const symbol of alphabet) {
                    const nextS1 = transitions[s1][symbol];
                    const nextS2 = transitions[s2][symbol];

                    if (nextS1 === nextS2) continue;

                    const nextPair = [nextS1, nextS2].sort().join("-");
                    if (table[nextPair] && table[nextPair].distinguishable) {
                        table[pair].distinguishable = true;
                        table[pair].reason = `On symbol '${symbol}', transitions to (${nextS1}, ${nextS2}) which is distinguishable.`;
                        iterationMarked.push(pair);
                        changed = true;
                        break;
                    }
                }
            }
            if (iterationMarked.length > 0) {
                steps.push({
                    title: `Step 3: Iteration ${iteration}`,
                    description: `Marked ${iterationMarked.length} more pairs using the transition dependencies.`,
                    marked: [...iterationMarked],
                    table: JSON.parse(JSON.stringify(table))
                });
            }
            iteration++;
        }

        // 5. Group equivalent states
        const parent = {};
        states.forEach(s => parent[s] = s);
        function find(i) {
            if (parent[i] === i) return i;
            return parent[i] = find(parent[i]);
        }
        function union(i, j) {
            const rootI = find(i);
            const rootJ = find(j);
            if (rootI !== rootJ) parent[rootI] = rootJ;
        }

        for (const pair of pairs) {
            if (!table[pair].distinguishable) {
                const [s1, s2] = pair.split("-");
                union(s1, s2);
            }
        }

        const groups = {};
        states.forEach(s => {
            const root = find(s);
            if (!groups[root]) groups[root] = [];
            groups[root].push(s);
        });

        const mergedStates = Object.values(groups).map(g => g.sort());
        const stateMapping = {};
        mergedStates.forEach(group => {
            const newName = group.join("");
            group.forEach(s => stateMapping[s] = newName);
        });

        steps.push({
            title: "Step 4: Group Equivalent States",
            description: "Unmarked pairs represent equivalent states. Grouping them together:",
            groups: mergedStates
        });

        // 6. Construct minimized DFA
        const minStates = mergedStates.map(g => g.join(""));
        const minAlphabet = alphabet;
        const minTransitions = {};
        const minStartState = stateMapping[dfa.startState];
        const minAcceptStates = new Set();

        minStates.forEach(ms => {
            const originalState = mergedStates.find(g => g.join("") === ms)[0];
            minTransitions[ms] = {};
            minAlphabet.forEach(symbol => {
                const nextOriginal = transitions[originalState][symbol];
                minTransitions[ms][symbol] = stateMapping[nextOriginal];
            });
            if (acceptStates.has(originalState)) {
                minAcceptStates.add(ms);
            }
        });

        const minimizedDFA = new DFA(minStates, minAlphabet, minTransitions, minStartState, Array.from(minAcceptStates));

        return {
            steps,
            minimizedDFA,
            originalDFA: dfa,
            reduction: {
                original: this.states.length,
                minimized: minStates.length
            }
        };
    }
}

// Export for use in UI script
if (typeof module !== 'undefined') module.exports = DFA;
