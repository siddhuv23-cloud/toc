document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const statesInput = document.getElementById('states');
    const alphabetInput = document.getElementById('alphabet');
    const startStateInput = document.getElementById('startState');
    const acceptStatesInput = document.getElementById('acceptStates');
    const transitionsInput = document.getElementById('transitions');
    
    const minimizeBtn = document.getElementById('minimizeBtn');
    const loadExampleBtn = document.getElementById('loadExampleBtn');
    const resetBtn = document.getElementById('resetBtn');

    const originalTableContainer = document.getElementById('originalTableContainer');
    const minimizedTableContainer = document.getElementById('minimizedTableContainer');
    const processSteps = document.getElementById('processSteps');
    const summaryContent = document.getElementById('summaryContent');
    const resultsSection = document.getElementById('resultsSection');

    /**
     * Parse inputs into a DFA object
     */
    function parseDFA() {
        const states = statesInput.value.split(',').map(s => s.trim()).filter(s => s);
        const alphabet = alphabetInput.value.split(',').map(s => s.trim()).filter(s => s);
        const startState = startStateInput.value.trim();
        const acceptStates = acceptStatesInput.value.split(',').map(s => s.trim()).filter(s => s);
        
        const transitionsLines = transitionsInput.value.split('\n').filter(line => line.trim());
        const transitions = {};

        // Initialize transitions object
        states.forEach(s => {
            transitions[s] = {};
            alphabet.forEach(a => {
                transitions[s][a] = null;
            });
        });

        transitionsLines.forEach(line => {
            // Format: state,symbol=nextState
            const match = line.match(/^\s*(.+?),(.+?)=(.+)\s*$/);
            if (match) {
                const [_, from, symbol, to] = match;
                if (transitions[from.trim()]) {
                    transitions[from.trim()][symbol.trim()] = to.trim();
                }
            }
        });

        if (states.length === 0 || alphabet.length === 0 || !startState) return null;

        return new DFA(states, alphabet, transitions, startState, acceptStates);
    }

    /**
     * Render a transition table to a container
     */
    function renderTable(dfa, container) {
        if (!dfa) return;

        let html = `<table>
            <thead>
                <tr>
                    <th>State</th>
                    ${dfa.alphabet.map(a => `<th>${a}</th>`).join('')}
                </tr>
            </thead>
            <tbody>`;

        dfa.states.forEach(state => {
            let stateClass = '';
            let prefix = '';
            if (state === dfa.startState) prefix = '→ ';
            if (dfa.acceptStates.has(state)) stateClass = 'state-accept';

            html += `<tr>
                <td class="${stateClass}">${prefix}${state}</td>
                ${dfa.alphabet.map(a => `<td>${dfa.transitions[state][a] || '-'}</td>`).join('')}
            </tr>`;
        });

        html += `</tbody></table>`;
        container.innerHTML = html;
    }

    /**
     * Render the minimization steps
     */
    function renderSteps(steps) {
        processSteps.innerHTML = '';
        steps.forEach((step, index) => {
            const stepEl = document.createElement('div');
            stepEl.className = 'step fade-in';
            stepEl.style.animationDelay = `${index * 0.1}s`;

            let detailHtml = '';
            if (step.marked) {
                detailHtml = `<p style="margin-top: 0.5rem; color: var(--text-secondary);">Marked pairs in this step: ${step.marked.length > 0 ? step.marked.join(', ') : 'None'}</p>`;
            }
            if (step.groups) {
                detailHtml = `<p style="margin-top: 0.5rem;">Resulting groups of equivalent states: <br> ${step.groups.map(g => `{${g.join(', ')}}`).join(', ')}</p>`;
            }

            stepEl.innerHTML = `
                <div class="step-title">${step.title}</div>
                <div class="step-desc">${step.description}</div>
                ${detailHtml}
            `;
            processSteps.appendChild(stepEl);
        });
    }

    /**
     * Render summary details
     */
    function renderSummary(data) {
        const { reduction, minimizedDFA } = data;
        const percent = Math.round((1 - reduction.minimized / reduction.original) * 100);

        summaryContent.innerHTML = `
            <div style="margin-bottom: 1.5rem;">
                <p>Original States: <span class="stats-badge badge-blue">${reduction.original}</span></p>
                <p>Minimized States: <span class="stats-badge badge-purple">${reduction.minimized}</span></p>
                <p style="margin-top: 0.5rem; font-weight: 600; color: var(--success-color);">
                    Reduction: ${percent}% fewer states
                </p>
            </div>
            <div>
                <p><strong>Merged Result:</strong></p>
                <p style="font-size: 0.9rem; color: var(--text-secondary);">
                    The states were combined into ${reduction.minimized} partitions. Any input sequence will behave identically to the original DFA.
                </p>
            </div>
        `;
    }

    // Event Listeners
    minimizeBtn.addEventListener('click', () => {
        const dfa = parseDFA();
        if (!dfa) {
            alert("Please fill in all DFA components correctly.");
            return;
        }

        const result = dfa.minimize();
        
        // Show results
        resultsSection.style.display = 'block';
        renderTable(result.minimizedDFA, minimizedTableContainer);
        renderSteps(result.steps);
        renderSummary(result);
        
        // Scroll to results
        resultsSection.scrollIntoView({ behavior: 'smooth' });
    });

    loadExampleBtn.addEventListener('click', () => {
        // Sample DFA (Example from many TOC textbooks)
        statesInput.value = "A, B, C, D, E, F";
        alphabetInput.value = "0, 1";
        startStateInput.value = "A";
        acceptStatesInput.value = "C, D, E";
        transitionsInput.value = 
            "A,0=B\nA,1=C\n" +
            "B,0=A\nB,1=D\n" +
            "C,0=E\nC,1=F\n" +
            "D,0=E\nD,1=F\n" +
            "E,0=E\nE,1=F\n" +
            "F,0=F\nF,1=F";
        
        // Trigger live preview
        renderTable(parseDFA(), originalTableContainer);
    });

    resetBtn.addEventListener('click', () => {
        if (confirm("Clear all inputs?")) {
            statesInput.value = '';
            alphabetInput.value = '';
            startStateInput.value = '';
            acceptStatesInput.value = '';
            transitionsInput.value = '';
            originalTableContainer.innerHTML = '<p style="text-align: center; color: var(--text-secondary); padding: 2rem;">Enter DFA components to see the transition table.</p>';
            resultsSection.style.display = 'none';
        }
    });

    // Handle live preview on input change
    [statesInput, alphabetInput, startStateInput, acceptStatesInput, transitionsInput].forEach(el => {
        el.addEventListener('input', () => {
            const dfa = parseDFA();
            if (dfa) renderTable(dfa, originalTableContainer);
        });
    });
});
