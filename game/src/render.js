import { finishRound, MAX_LANTERNS, ROUND_LENGTH, VOWELS } from './game.js';

const $ = (id) => document.getElementById(id);

/** Creates the DOM renderer only when called, so the game rules remain importable in Node. */
export function createRenderer() {
  const screens = {
    start: $('start-screen'),
    play: $('play-screen'),
    end: $('end-screen'),
  };
  let renderedWord = '';
  let tileNodes = [];
  let previousFilled = 0;

  function show(screen) {
    for (const [name, element] of Object.entries(screens)) element.hidden = name !== screen;
    document.body.dataset.screen = screen;
  }

  function renderTiles(state) {
    const word = state.word?.word ?? '';
    const container = $('word-tiles');
    if (word !== renderedWord) {
      renderedWord = word;
      tileNodes = [];
      container.replaceChildren();
      let vowelIndex = 0;
      for (const letter of word) {
        const tile = document.createElement('span');
        tile.className = 'letter-tile';
        tile.setAttribute('aria-hidden', 'true');
        if (VOWELS.includes(letter)) {
          tile.classList.add('is-blank');
          tile.dataset.vowelIndex = String(vowelIndex);
          vowelIndex += 1;
        } else {
          tile.textContent = letter;
        }
        tileNodes.push(tile);
        container.append(tile);
      }
      previousFilled = 0;
    }

    let vowelIndex = 0;
    const blanks = [];
    for (let index = 0; index < word.length; index += 1) {
      const letter = word[index];
      if (!VOWELS.includes(letter)) continue;
      const tile = tileNodes[index];
      const isFilled = vowelIndex < state.filled.length;
      tile.classList.toggle('is-blank', !isFilled);
      tile.classList.toggle('is-revealed', isFilled);
      tile.classList.toggle('is-current', !isFilled && vowelIndex === state.filled.length);
      tile.classList.toggle('is-wrong', !isFilled && state.lastEvent === 'wrong' && vowelIndex === state.filled.length);
      tile.textContent = isFilled ? state.filled[vowelIndex] : '';
      if (!isFilled) blanks.push(tile);
      vowelIndex += 1;
    }
    if (state.filled.length > previousFilled) {
      const revealed = tileNodes.find((tile) => tile.dataset.vowelIndex === String(state.filled.length - 1));
      if (revealed) {
        revealed.classList.remove('just-revealed');
        void revealed.offsetWidth;
        revealed.classList.add('just-revealed');
      }
    }
    previousFilled = state.filled.length;
    container.setAttribute('aria-label', word ? `${word.length} letter word, ${blanks.length} vowels left` : 'Round finished');
  }

  function renderHud(state) {
    $('score-value').textContent = String(state.score).padStart(5, '0');
    $('streak-value').textContent = String(state.streak);
    $('word-number').textContent = `${Math.min(state.index + 1, ROUND_LENGTH)} / ${ROUND_LENGTH}`;
    $('case-number').textContent = String(Math.min(state.index + 1, ROUND_LENGTH)).padStart(3, '0');
    $('word-clue').textContent = state.word?.clue ?? 'Round complete';
    $('play-message').textContent = state.message;
    $('play-message').classList.toggle('is-good', state.lastEvent === 'correct');
    $('play-message').classList.toggle('is-bad', state.lastEvent === 'wrong' || state.lastEvent === 'timeout');
    const timerFill = $('timer-fill');
    timerFill.style.width = `${Math.max(0, Math.min(100, state.timeLeft / state.timeMax * 100))}%`;
    timerFill.classList.toggle('is-low', state.timeLeft / state.timeMax < 0.28);
    $('timer-track').setAttribute('aria-valuenow', String(Math.round(state.timeLeft)));
    $('timer-track').setAttribute('aria-valuemax', String(Math.round(state.timeMax)));
    $('timer-text').textContent = `${state.timeLeft.toFixed(1)}s`;
    $('timer-track').classList.toggle('is-low', state.timeLeft / state.timeMax < 0.28);

    const lanterns = $('lanterns');
    lanterns.replaceChildren();
    for (let index = 0; index < MAX_LANTERNS; index += 1) {
      const icon = document.createElement('span');
      icon.className = `lantern${index < state.lanterns ? ' lit' : ' is-out'}`;
      icon.setAttribute('aria-hidden', 'true');
      lanterns.append(icon);
    }
    lanterns.setAttribute('aria-label', `${state.lanterns} of ${MAX_LANTERNS} lanterns remain`);
  }

  function renderEnd(state) {
    const summary = finishRound(state);
    $('end-score').textContent = summary.score.toLocaleString('en-US');
    $('end-words').textContent = `${summary.recovered} / ${ROUND_LENGTH}`;
    $('end-streak').textContent = `×${summary.bestStreak}`;
    $('rank-title').textContent = summary.rank;
    $('rank-message').textContent = summary.recovered === ROUND_LENGTH
      ? 'Not a vowel left behind. The city will never be the same.'
      : `${summary.recovered} words made it home. The next heist is yours.`;
    const lanterns = $('end-lanterns');
    lanterns.replaceChildren();
    for (let index = 0; index < MAX_LANTERNS; index += 1) {
      const icon = document.createElement('span');
      icon.className = `lantern${index < summary.lanterns ? ' lit' : ' is-out'}`;
      icon.setAttribute('aria-hidden', 'true');
      lanterns.append(icon);
    }
  }

  return {
    show,
    renderPlay(state) {
      renderTiles(state);
      renderHud(state);
      show('play');
    },
    renderEnd(state) {
      renderEnd(state);
      show('end');
    },
  };
}
