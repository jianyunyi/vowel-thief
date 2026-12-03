import { createRound, submitVowel, tickRound, simulateFinish } from './game.js';
import { createRenderer } from './render.js';

const params = new URLSearchParams(window.location.search);
const requestedSeed = Number.parseInt(params.get('seed') ?? '1', 10);
const seed = Number.isFinite(requestedSeed) ? requestedSeed >>> 0 : 1;
const shot = params.get('shot');
const renderer = createRenderer();
let state = null;
let screen = 'start';
let lastFrame = 0;
let audioContext = null;
let roundNumber = 0;

function playChime(kind) {
  if (shot) return;
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return;
  try {
    audioContext ??= new Audio();
    if (audioContext.state === 'suspended') audioContext.resume();
    const now = audioContext.currentTime;
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(kind === 'correct' ? 660 : 210, now);
    oscillator.frequency.exponentialRampToValueAtTime(kind === 'correct' ? 990 : 145, now + 0.11);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.055, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
    oscillator.connect(gain);
    gain.connect(audioContext.destination);
    oscillator.start(now);
    oscillator.stop(now + 0.17);
  } catch {
    // Audio is decorative; a browser without WebAudio can still play normally.
  }
}

function startRound() {
  state = createRound((seed + roundNumber) >>> 0);
  roundNumber += 1;
  screen = 'play';
  lastFrame = 0;
  renderer.renderPlay(state);
  requestAnimationFrame(frame);
}

function finishIfNeeded() {
  if (state?.status === 'playing') return false;
  screen = 'end';
  renderer.renderEnd(state);
  return true;
}

function acceptVowel(vowel) {
  if (screen !== 'play' || !state || state.status !== 'playing') return;
  const expected = state.word.vowels[state.filled.length];
  submitVowel(state, vowel);
  if (String(vowel).toUpperCase() === expected) playChime('correct');
  else if ('AEIOU'.includes(String(vowel).toUpperCase())) playChime('wrong');
  renderer.renderPlay(state);
  finishIfNeeded();
}

function frame(timestamp) {
  if (screen !== 'play' || !state) return;
  if (lastFrame !== 0) tickRound(state, Math.min((timestamp - lastFrame) / 1000, 0.1));
  lastFrame = timestamp;
  renderer.renderPlay(state);
  if (!finishIfNeeded()) requestAnimationFrame(frame);
}

function stagePlayShot() {
  const staged = createRound(seed);
  while (staged.status === 'playing' && staged.index < 2) {
    if (staged.index === 2) break;
    const word = staged.word;
    for (const vowel of word.vowels) {
      tickRound(staged, 0.24);
      submitVowel(staged, vowel);
    }
  }
  // One deliberate miss followed by the last vowel of word three gives a real ×2
  // streak on word four; its first correct answer becomes the requested ×3 moment.
  for (const vowel of staged.word.vowels.slice(0, -1)) {
    tickRound(staged, 0.24);
    submitVowel(staged, vowel);
  }
  const lastThirdVowel = staged.word.vowels.at(-1);
  tickRound(staged, 0.24);
  submitVowel(staged, lastThirdVowel === 'A' ? 'E' : 'A');
  tickRound(staged, 0.24);
  submitVowel(staged, lastThirdVowel);
  const half = Math.floor(staged.word.vowels.length / 2);
  for (let index = 0; index < half; index += 1) {
    tickRound(staged, 0.34);
    submitVowel(staged, staged.word.vowels[index]);
  }
  return staged;
}

function runShot() {
  document.body.classList.add('shot-mode');
  if (shot === 'start') {
    renderer.show('start');
  } else if (shot === 'play') {
    state = stagePlayShot();
    screen = 'play';
    renderer.renderPlay(state);
  } else if (shot === 'end') {
    state = simulateFinish(seed);
    screen = 'end';
    renderer.renderEnd(state);
  } else {
    renderer.show('start');
  }
  requestAnimationFrame(() => requestAnimationFrame(() => { window.__shotReady = true; }));
}

function setupControls() {
  document.getElementById('start-button').addEventListener('click', startRound);
  document.getElementById('replay-button').addEventListener('click', startRound);
  document.getElementById('vowel-buttons').addEventListener('click', (event) => {
    const button = event.target.closest('[data-vowel]');
    if (button) acceptVowel(button.dataset.vowel);
  });
  document.addEventListener('keydown', (event) => {
    if (/^[aeiou]$/i.test(event.key)) {
      event.preventDefault();
      acceptVowel(event.key);
    } else if ((event.key === 'Enter' || event.key === ' ') && screen !== 'play') {
      event.preventDefault();
      startRound();
    }
  });
}

setupControls();
if (shot) runShot();
else renderer.show('start');
