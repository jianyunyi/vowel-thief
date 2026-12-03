import { WORD_GROUPS } from './words.js';
import { createRng, shuffleWithRng } from './rng.js';

export const ROUND_LENGTH = 10;
export const MAX_LANTERNS = 3;
export const MAX_STREAK = 5;
export const VOWELS = 'AEIOU';

const DIFFICULTIES = ['easy', 'medium', 'tricky', 'expert'];

function difficultyFor(index) {
  return Math.min(DIFFICULTIES.length - 1, Math.floor(index * DIFFICULTIES.length / ROUND_LENGTH));
}

function vowelsIn(word) {
  return [...word].filter((letter) => VOWELS.includes(letter));
}

function durationFor(difficulty) {
  return 11 - DIFFICULTIES.indexOf(difficulty) * 1.15;
}

function pickQueue(seed) {
  const random = createRng(seed);
  const shuffled = Object.fromEntries(DIFFICULTIES.map((name) => [name, shuffleWithRng(WORD_GROUPS[name], random)]));
  const used = Object.fromEntries(DIFFICULTIES.map((name) => [name, 0]));
  return Array.from({ length: ROUND_LENGTH }, (_, index) => {
    const difficulty = DIFFICULTIES[difficultyFor(index)];
    const word = shuffled[difficulty][used[difficulty]];
    used[difficulty] += 1;
    return { ...word, difficulty, vowels: vowelsIn(word.word) };
  });
}

export function createRound(seed = 1) {
  const queue = pickQueue(seed);
  const first = queue[0];
  return {
    seed: Number(seed) >>> 0,
    queue,
    index: 0,
    word: first,
    filled: [],
    score: 0,
    recovered: 0,
    lanterns: MAX_LANTERNS,
    streak: 1,
    bestStreak: 1,
    timeLeft: durationFor(first.difficulty),
    timeMax: durationFor(first.difficulty),
    mistakes: 0,
    status: 'playing',
    message: 'Restore the vowels in order.',
    lastEvent: null,
  };
}

function moveNext(state) {
  state.index += 1;
  state.filled = [];
  if (state.index >= ROUND_LENGTH) {
    state.word = null;
    state.status = 'complete';
    state.message = 'Every word is back in one piece!';
    return;
  }
  state.word = state.queue[state.index];
  state.timeMax = durationFor(state.word.difficulty);
  state.timeLeft = state.timeMax;
}

function loseLantern(state, message, event) {
  state.lanterns -= 1;
  state.mistakes += 1;
  state.streak = 1;
  state.lastEvent = event;
  if (state.lanterns <= 0) {
    state.lanterns = 0;
    state.status = 'over';
    state.message = 'The thief slipped away with the vowels.';
    return;
  }
  state.message = message;
  if (event === 'timeout') moveNext(state);
}

export function submitVowel(state, value) {
  if (!state || state.status !== 'playing' || !state.word) return state;
  const vowel = String(value).toUpperCase();
  if (!VOWELS.includes(vowel)) return state;
  const expected = state.word.vowels[state.filled.length];
  if (vowel !== expected) {
    loseLantern(state, `Not quite — the next vowel is ${expected}.`, 'wrong');
    return state;
  }
  state.filled.push(vowel);
  state.streak = Math.min(MAX_STREAK, state.streak + 1);
  state.bestStreak = Math.max(state.bestStreak, state.streak);
  state.lastEvent = 'correct';
  state.message = state.filled.length === state.word.vowels.length ? 'Word recovered!' : 'Aha! Keep going.';
  if (state.filled.length === state.word.vowels.length) {
    state.score += state.word.word.length * 10 * state.streak;
    state.recovered += 1;
    moveNext(state);
  }
  return state;
}

export function tickRound(state, elapsedSeconds) {
  if (!state || state.status !== 'playing' || !Number.isFinite(elapsedSeconds) || elapsedSeconds <= 0) return state;
  state.timeLeft = Math.max(0, state.timeLeft - elapsedSeconds);
  if (state.timeLeft === 0) loseLantern(state, 'The lantern flickered out. The thief escaped!', 'timeout');
  return state;
}

export function finishRound(state) {
  const ratio = state.recovered / ROUND_LENGTH;
  const rank = ratio === 1 && state.score >= 4500
    ? 'Master Word Bandit'
    : ratio >= 0.8
      ? 'Vowel Vaultbreaker'
      : ratio >= 0.5
        ? 'Clever Letter Lifter'
        : ratio > 0
          ? 'Rookie Word Sleuth'
          : 'The Thief’s Favorite';
  return {
    score: state.score,
    recovered: state.recovered,
    bestStreak: state.bestStreak,
    lanterns: state.lanterns,
    mistakes: state.mistakes,
    rank,
  };
}

/** The fixed input script used by the end screenshot; it exercises the live state machine. */
export function simulateFinish(seed = 1) {
  const state = createRound(seed);
  const scriptedMistakes = new Set([4, 8]);
  const plantedMistakes = new Set();
  while (state.status === 'playing') {
    const remaining = state.word.vowels.slice(state.filled.length);
    for (const vowel of remaining) {
      if (scriptedMistakes.has(state.index) && !plantedMistakes.has(state.index)) {
        submitVowel(state, vowel === 'A' ? 'E' : 'A');
        plantedMistakes.add(state.index);
      }
      if (state.status !== 'playing') break;
      submitVowel(state, vowel);
      if (state.status !== 'playing') break;
    }
    if (state.status === 'playing') tickRound(state, 0.8);
  }
  return state;
}
