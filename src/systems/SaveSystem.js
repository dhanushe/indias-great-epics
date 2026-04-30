const STORAGE_KEY = 'ige-save-v1';

const DEFAULT_STATE = {
  currentPhase: 1,
  phase1: { defeatedNpcs: [], reachedSita: false },
  phase2: { segmentsCompleted: 0 },
  phase3: { bestWave: 0, unlockedAllies: [] },
  quiz: { seenIds: [], correctCount: 0, wrongCount: 0 },
  audio: { music: 0.6, sfx: 0.8 },
};

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function deepMerge(base, override) {
  const out = clone(base);
  for (const key of Object.keys(override || {})) {
    const v = override[key];
    if (v && typeof v === 'object' && !Array.isArray(v) && typeof out[key] === 'object' && !Array.isArray(out[key])) {
      out[key] = deepMerge(out[key], v);
    } else {
      out[key] = v;
    }
  }
  return out;
}

export const SaveSystem = {
  load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return clone(DEFAULT_STATE);
      const parsed = JSON.parse(raw);
      return deepMerge(DEFAULT_STATE, parsed);
    } catch {
      return clone(DEFAULT_STATE);
    }
  },

  save(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // localStorage can throw in private mode / quota — non-fatal.
    }
  },

  hasSave() {
    return localStorage.getItem(STORAGE_KEY) !== null;
  },

  reset() {
    localStorage.removeItem(STORAGE_KEY);
  },

  markQuizSeen(id, wasCorrect) {
    const state = this.load();
    // Only count first-time answers — repeat encounters of the same question
    // (which happens once the unseen pool is exhausted) shouldn't inflate the
    // tallies.
    if (state.quiz.seenIds.includes(id)) return;
    state.quiz.seenIds.push(id);
    if (wasCorrect) state.quiz.correctCount += 1;
    else state.quiz.wrongCount += 1;
    this.save(state);
  },

  markNpcDefeated(npcId) {
    const state = this.load();
    if (!state.phase1.defeatedNpcs.includes(npcId)) {
      state.phase1.defeatedNpcs.push(npcId);
      this.save(state);
    }
  },

  setPhase(phase) {
    const state = this.load();
    state.currentPhase = phase;
    this.save(state);
  },

  setReachedSita() {
    const state = this.load();
    state.phase1.reachedSita = true;
    this.save(state);
  },
};
