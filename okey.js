/**
 * Okey Engine (Single + Pair ready scaffold, we implement Single now)
 * Rules:
 * - Start score selected, points go down.
 * - <=0 eliminated (single).
 * - Actions (single):
 *   - BITTER: others -2
 *   - OKEY: others -4
 *   - GOSTERGE: others -1 (but if a target has 1, it doesn't apply to them)
 *   - CEZA: target -1 (stackable)
 * - History snapshots for undo.
 */
export function createSingleGame(startScore, names) {
  const players = names.map(n => ({ name: n, score: startScore, eliminated: false }));
  const state = {
    mode: "single",
    startScore,
    players,
    history: [],
    activeIndex: 0,
    hand: 0,
  };
  pushHistory(state, { type: "START", label: `Başlangıç: ${startScore}` });
  return state;
}

export function applyActionSingle(state, action) {
  // action: {type, byIndex?, targetIndex?}
  if (!state || state.mode !== "single") return;

  const players = state.players;

  // mark active for UI
  if (typeof action.byIndex === "number") state.activeIndex = action.byIndex;

  const deltas = new Array(players.length).fill(0);

  if (action.type === "BITTER") {
    for (let i=0;i<players.length;i++){
      if (i !== action.byIndex && !players[i].eliminated) deltas[i] -= 2;
    }
    state.hand += 1;
    pushHistory(state, { type: "BITTER", by: action.byIndex, deltas });
    commitDeltas(state, deltas);
    return;
  }

  if (action.type === "OKEY") {
    for (let i=0;i<players.length;i++){
      if (i !== action.byIndex && !players[i].eliminated) deltas[i] -= 4;
    }
    state.hand += 1;
    pushHistory(state, { type: "OKEY", by: action.byIndex, deltas });
    commitDeltas(state, deltas);
    return;
  }

  if (action.type === "GOSTERGE") {
    for (let i=0;i<players.length;i++){
      if (i !== action.byIndex && !players[i].eliminated) {
        if (players[i].score === 1) continue; // rule: can't drop 1 to 0
        deltas[i] -= 1;
      }
    }
    pushHistory(state, { type: "GOSTERGE", by: action.byIndex, deltas });
    commitDeltas(state, deltas);
    return;
  }

  if (action.type === "CEZA") {
    const t = action.targetIndex;
    if (typeof t !== "number") return;
    if (players[t].eliminated) return;
    deltas[t] -= 1;
    pushHistory(state, { type: "CEZA", target: t, deltas });
    commitDeltas(state, deltas);
    return;
  }
}

export function undo(state) {
  if (!state || !state.history || state.history.length <= 1) return; // keep START
  state.history.pop(); // remove last
  const snap = state.history[state.history.length - 1].snapshot;
  restoreSnapshot(state, snap);
}

function commitDeltas(state, deltas) {
  for (let i=0;i<state.players.length;i++){
    if (state.players[i].eliminated) continue;
    state.players[i].score += deltas[i];
    if (state.players[i].score <= 0) {
      state.players[i].eliminated = true;
    }
  }
}

function pushHistory(state, meta) {
  const snapshot = makeSnapshot(state);
  state.history.push({
    at: Date.now(),
    meta,
    snapshot
  });
}

function makeSnapshot(state) {
  return {
    startScore: state.startScore,
    mode: state.mode,
    players: state.players.map(p => ({...p})),
    activeIndex: state.activeIndex,
    hand: state.hand,
  };
}

function restoreSnapshot(state, snap) {
  state.startScore = snap.startScore;
  state.mode = snap.mode;
  state.players = snap.players.map(p => ({...p}));
  state.activeIndex = snap.activeIndex;
  state.hand = snap.hand;
}