import questions from '../data/questions.json';
import { SaveSystem } from './SaveSystem.js';

function matchesFilter(q, filter) {
  if (!filter) return true;
  if (filter.phase !== undefined) {
    if (q.phase !== filter.phase && q.phase !== 'any') return false;
  }
  if (filter.topic && q.topic !== filter.topic) return false;
  if (filter.difficulty && q.difficulty !== filter.difficulty) return false;
  return true;
}

function pickRandom(pool) {
  if (!pool.length) return null;
  return pool[Math.floor(Math.random() * pool.length)];
}

export const QuizSystem = {
  all() {
    return questions;
  },

  count(filter) {
    return questions.filter((q) => matchesFilter(q, filter)).length;
  },

  draw(filter) {
    const pool = questions.filter((q) => matchesFilter(q, filter));
    if (!pool.length) return null;

    const seen = new Set(SaveSystem.load().quiz.seenIds);
    const fresh = pool.filter((q) => !seen.has(q.id));
    return pickRandom(fresh.length ? fresh : pool);
  },

  byId(id) {
    return questions.find((q) => q.id === id) || null;
  },
};
