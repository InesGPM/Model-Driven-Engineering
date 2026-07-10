(function () {
'use strict';

const STORY = {
  name: "The Haunted Mansion",
  initialId: "entrance",
  variables: [
    { name: "courage", kind: "int", initialValue: 2, min: 0, max: 5 },
    { name: "perception", kind: "int", initialValue: 1, min: 0, max: 5 },
    { name: "clues_found", kind: "int", initialValue: 0, min: 0, max: 3 },
    { name: "silver_key", kind: "bool", initialValue: false },
    { name: "lantern", kind: "bool", initialValue: false },
  ],
  states: [
    {
      id: "captured",
      label: "Captured!",
      terminal: true,
      outcome: "Failure",
      onEntry: [
      ]
    },
    {
      id: "corridor",
      label: "Dark Corridor",
      terminal: false,
      outcome: null,
      onEntry: [
      ]
    },
    {
      id: "dawn",
      label: "Dawn Breaks",
      terminal: true,
      outcome: "Neutral",
      onEntry: [
      ]
    },
    {
      id: "entrance",
      label: "Grand Entrance",
      terminal: false,
      outcome: null,
      onEntry: [
      ]
    },
    {
      id: "escaped",
      label: "Escaped!",
      terminal: true,
      outcome: "Success",
      onEntry: [
      ]
    },
    {
      id: "garden",
      label: "Moonlit Garden",
      terminal: false,
      outcome: null,
      onEntry: [
        { variable: "courage", action: "ADD", value: "1" },
      ]
    },
    {
      id: "library",
      label: "The Library",
      terminal: false,
      outcome: null,
      onEntry: [
        { variable: "perception", action: "ADD", value: "1" },
      ]
    },
    {
      id: "lost",
      label: "Lost in the Dark",
      terminal: true,
      outcome: "Failure",
      onEntry: [
      ]
    },
    {
      id: "mystery_solved",
      label: "Mystery Solved",
      terminal: true,
      outcome: "Success",
      onEntry: [
      ]
    },
    {
      id: "study",
      label: "The Study",
      terminal: false,
      outcome: null,
      onEntry: [
      ]
    },
  ],
  transitions: [
    {
      source: "entrance",
      target: "garden",
      kind: "Deterministic",
      label: "Explore the garden",
      guards: [
      ],
      updates: [
      ]
    },
    {
      source: "entrance",
      target: "corridor",
      kind: "Deterministic",
      label: "Enter the corridor",
      guards: [
      ],
      updates: [
      ]
    },
    {
      source: "entrance",
      target: "dawn",
      kind: "Deterministic",
      label: "Wait outside till dawn",
      guards: [
      ],
      updates: [
      ]
    },
    {
      source: "entrance",
      target: "study",
      kind: "Deterministic",
      label: "Go straight to the study",
      guards: [
      ],
      updates: [
      ]
    },
    {
      source: "garden",
      target: "library",
      kind: "Deterministic",
      label: "Enter the library",
      guards: [
      ],
      updates: [
      ]
    },
    {
      source: "library",
      target: "mystery_solved",
      kind: "Deterministic",
      label: "Reveal the mystery",
      guards: [
        { variable: "clues_found", operator: "GE", value: "2" },
      ],
      updates: [
      ]
    },
    {
      source: "corridor",
      target: "library",
      kind: "Deterministic",
      label: "Use the Lantern to reveal the entrance",
      guards: [
        { variable: "lantern", operator: "EQ", value: "1" },
      ],
      updates: [
      ]
    },
    {
      source: "corridor",
      target: "lost",
      kind: "Deterministic",
      label: "Wander in the dark",
      guards: [
      ],
      updates: [
      ]
    },
    {
      source: "study",
      target: "escaped",
      kind: "DiceSuccess",
      label: "Courage DC - Escape through the window (success)",
      guards: [
      ],
      updates: [
      ]
    },
    {
      source: "study",
      target: "captured",
      kind: "DiceFailure",
      label: "Courage DC - Escape through the window (failure)",
      guards: [
      ],
      updates: [
      ]
    },
  ]
};

// ---------------------------------------------------------------------------
// Runtime - minimal, deterministic, no dependencies.
// Dice transitions in pivot encode dice as a non-deterministic Success/Failure
// branch pair (TransitionKind enum: Deterministic | DiceSuccess | DiceFailure).
// The runtime resolves a paired (DiceSuccess, DiceFailure) with a 50/50 coin
// flip - dice parameters (sides, difficulty, modifier) live in the high-level
// model only and are intentionally dropped by ETL (decision P1).
// ---------------------------------------------------------------------------

const state = Object.create(null);
function resetState() {
  for (const k of Object.keys(state)) delete state[k];
  for (const v of STORY.variables) state[v.name] = v.initialValue;
}
resetState();

function htmlEsc(s) {
  return String(s).replace(/&/g, '&amp;')
                  .replace(/</g, '&lt;')
                  .replace(/>/g, '&gt;')
                  .replace(/"/g, '&quot;')
                  .replace(/'/g, '&#39;');
}

function parseValue(raw, isBool) {
  if (isBool) return (raw === '1' || raw === 'true' || raw === 'True');
  return parseInt(raw, 10);
}

function applyUpdate(u) {
  const cur = state[u.variable];
  const isBool = (typeof cur === 'boolean');
  const v = parseValue(u.value, isBool);
  if (u.action === 'SET') {
    state[u.variable] = v;
  } else if (u.action === 'ADD') {
    state[u.variable] = (typeof cur === 'number' ? cur : 0) + (typeof v === 'number' ? v : (v ? 1 : 0));
  } else if (u.action === 'SUBTRACT') {
    state[u.variable] = (typeof cur === 'number' ? cur : 0) - (typeof v === 'number' ? v : (v ? 1 : 0));
  }
}

function guardOk(g) {
  const cur = state[g.variable];
  const isBool = (typeof cur === 'boolean');
  const v = parseValue(g.value, isBool);
  switch (g.operator) {
    case 'EQ':  return cur === v;
    case 'NEQ': return cur !== v;
    case 'LT':  return cur <  v;
    case 'LE':  return cur <= v;
    case 'GT':  return cur >  v;
    case 'GE':  return cur >= v;
  }
  return false;
}

function allGuardsOk(t) {
  return t.guards.every(guardOk);
}

function transitionsFrom(sid) {
  return STORY.transitions.filter(t => t.source === sid);
}

function groupChoices(outgoing) {
  // Pair DiceSuccess with the next unmatched DiceFailure from the same source.
  // ETL emits success-then-failure per dice Choice, so iteration order pairs
  // intent-faithfully without parsing the label.
  const groups = [];
  const used = new Set();
  for (let i = 0; i < outgoing.length; i++) {
    if (used.has(i)) continue;
    const t = outgoing[i];
    if (t.kind === 'Deterministic') {
      groups.push({ kind: 'det', label: t.label, transition: t });
    } else if (t.kind === 'DiceSuccess') {
      let pair = -1;
      for (let j = i + 1; j < outgoing.length; j++) {
        if (!used.has(j) && outgoing[j].kind === 'DiceFailure') { pair = j; break; }
      }
      if (pair >= 0) {
        used.add(pair);
        groups.push({ kind: 'dice', label: t.label, success: t, failure: outgoing[pair] });
      } else {
        groups.push({ kind: 'error', label: 'Unpaired DiceSuccess: ' + t.label });
      }
    } else if (t.kind === 'DiceFailure') {
      groups.push({ kind: 'error', label: 'Unpaired DiceFailure: ' + t.label });
    } else {
      groups.push({ kind: 'error', label: 'Unknown transition kind: ' + t.kind });
    }
  }
  return groups;
}

function enterState(sid) {
  const s = STORY.states.find(x => x.id === sid);
  if (!s) {
    document.getElementById('app').innerHTML =
      '<p class="error">Missing state: ' + htmlEsc(sid) + '</p>';
    return;
  }
  s.onEntry.forEach(applyUpdate);
  render(s);
}

function takeTransition(t) {
  t.updates.forEach(applyUpdate);
  enterState(t.target);
}

function varSummary() {
  if (STORY.variables.length === 0) return '';
  return STORY.variables
    .map(v => htmlEsc(v.name) + '=' + htmlEsc(state[v.name]))
    .join(' | ');
}

function render(s) {
  const root = document.getElementById('app');
  let html = '<h1>' + htmlEsc(STORY.name) + '</h1>';
  html += '<h2>' + htmlEsc(s.label || s.id) + '</h2>';

  if (s.terminal) {
    const oc = s.outcome || 'End';
    html += '<p>Ending: <span class="outcome ' + htmlEsc(oc) + '">' + htmlEsc(oc) + '</span></p>';
    html += '<p><a href="#" id="restart">Restart</a></p>';
    const vs = varSummary();
    if (vs) html += '<p class="vars" title="State variables (debug)">' + vs + '</p>';
    root.innerHTML = html;
    const r = document.getElementById('restart');
    if (r) r.addEventListener('click', e => { e.preventDefault(); restart(); });
    return;
  }

  const choices = groupChoices(transitionsFrom(s.id));
  if (choices.length === 0) {
    html += '<p class="error">No outgoing choices and not terminal - model inconsistency.</p>';
  } else {
    html += '<ul class="choices">';
    choices.forEach((c, idx) => {
      if (c.kind === 'det') {
        const ok = allGuardsOk(c.transition);
        html += '<li><button data-i="' + idx + '"' + (ok ? '' : ' disabled') + '>'
              + htmlEsc(c.label) + '</button></li>';
      } else if (c.kind === 'dice') {
        const ok = allGuardsOk(c.success) && allGuardsOk(c.failure);
        html += '<li><button data-i="' + idx + '"' + (ok ? '' : ' disabled') + '>'
              + htmlEsc(c.label) + ' [dice]</button></li>';
      } else {
        html += '<li class="error">' + htmlEsc(c.label) + '</li>';
      }
    });
    html += '</ul>';
  }

  const vs = varSummary();
  if (vs) html += '<p class="vars" title="State variables (debug)">' + vs + '</p>';
  root.innerHTML = html;

  root.querySelectorAll('button[data-i]').forEach(btn => {
    btn.addEventListener('click', () => {
      const c = choices[parseInt(btn.dataset.i, 10)];
      if (c.kind === 'det') {
        takeTransition(c.transition);
      } else if (c.kind === 'dice') {
        const success = Math.random() < 0.5;
        takeTransition(success ? c.success : c.failure);
      }
    });
  });
}

function restart() { resetState(); enterState(STORY.initialId); }

document.addEventListener('DOMContentLoaded', () => {
  try { enterState(STORY.initialId); }
  catch (e) {
    document.getElementById('app').innerHTML =
      '<p class="error">Runtime error: ' + htmlEsc(e.message) + '</p>';
  }
});

})();
