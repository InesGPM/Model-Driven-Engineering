(function () {
'use strict';

const STORY = {
  name: "The Hidden Note",
  initialId: "search_study",
  variables: [
    { name: "perception", kind: "int", initialValue: 3, min: 0, max: 6 },
  ],
  states: [
    {
      id: "hidden_note_found",
      label: "A Hidden Note",
      terminal: true,
      outcome: "Success",
      onEntry: [
        { variable: "perception", action: "ADD", value: "1" },
      ]
    },
    {
      id: "left_study",
      label: "Left the Study",
      terminal: true,
      outcome: "Neutral",
      onEntry: [
      ]
    },
    {
      id: "nothing_here",
      label: "Nothing Useful",
      terminal: true,
      outcome: "Neutral",
      onEntry: [
      ]
    },
    {
      id: "search_study",
      label: "Search the Study",
      terminal: false,
      outcome: null,
      onEntry: [
      ]
    },
  ],
  transitions: [
    {
      source: "search_study",
      target: "hidden_note_found",
      kind: "DiceSuccess",
      label: "Perception the bookshelf DC (success)",
      guards: [
      ],
      updates: [
      ]
    },
    {
      source: "search_study",
      target: "nothing_here",
      kind: "DiceFailure",
      label: "Perception the bookshelf DC (failure)",
      guards: [
      ],
      updates: [
      ]
    },
    {
      source: "search_study",
      target: "left_study",
      kind: "Deterministic",
      label: "Leave the study",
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
