const charactersPerPlayer = document.getElementById('characters-per-player');
const players = document.getElementById('players-input');
const characters = document.getElementById('characters-input');
const charactersPreset = document.getElementById('characters-preset-select');
const error = document.getElementById('error');

const generateButton = document.getElementById('generate-characters-button');
const applyCharactersPresetButton = document.getElementById('apply-characters-preset-button');

const playerData = {};

// #region character presets

const presets = {};
loadCharactersPresets();

async function loadCharactersPresets() {
  const response = await fetch('./presets/index.json');
  const files = await response.json();

  for (const file of files) {
    const presetResponse = await (await fetch(`./presets/${file}`)).json();
    presets[await presetResponse['value']] = {'name': await presetResponse['name'], 'characters': await presetResponse['characters']};
  }

  generatePresetOptions();
}

function generatePresetOptions() {
  if (presets.length < 1) {
    showError('Could not load preset options');
    return;
  }

  for (const key in presets) {
    const option = document.createElement('option');
    option.value = key;
    option.textContent = presets[key]['name'];
    charactersPreset.appendChild(option);
  }
}

// #endregion

// #region textarea height syncing

let syncing = false;

function syncHeight(source, target, extraOffset = 0) {
  if (syncing) return;
  if (window.innerWidth / 2 < source.offsetWidth) return

  syncing = true;
  target.style.height = source.offsetHeight + extraOffset + 'px';
  syncing = false;
}

new ResizeObserver(() => {
  syncHeight(players, characters, -charactersPreset.parentElement.offsetHeight);
}).observe(players);

new ResizeObserver(() => {
  syncHeight(characters, players, charactersPreset.parentElement.offsetHeight);
}).observe(characters);

// #endregion

// #region error functions

function showError(message) {
  const line = document.createElement('li');
  line.textContent = message;
  error.appendChild(line);
  error.parentElement.hidden = false;
}

function clearError() {
  error.textContent = '';
  error.parentElement.hidden = true;
}

// #endregion

function readTextarea(area) {
  return area.value
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}

function pickRandomCharacter(player) {
  const characterList = [...playerData[player]['availableCharacters']];
  const character = characterList[Math.floor(Math.random() * characterList.length)];

  playerData[player]['characters'].add(character);
  playerData[player]['availableCharacters'].delete(character);
}

generateButton.addEventListener('click', () => {
  clearError();

  // clears Players on every new run to prevent trash players on reruns
  Object.keys(playerData).forEach(key => delete playerData[key]);

  const playerList = new Set(readTextarea(players));
  const characterList = new Set(readTextarea(characters));
  const charactersPerPlayerNumber = charactersPerPlayer.value;
  
  if (playerList.length < 1) showError('Enter at least one player');
  if (characterList.length < 1) showError('Enter at least one character');
  if (characterList.length < charactersPerPlayerNumber) showError('There are less characters than characters per player');
  if (error.hasChildNodes()) return;

  for (const player of playerList) {
    playerData[player] = {'availableCharacters': new Set(characterList), 'characters': new Set()};

    for (let i = 0; i < charactersPerPlayerNumber; i++) {
      pickRandomCharacter(player);
    }
  }

  console.log(playerData)
});

applyCharactersPresetButton.addEventListener('click', () => {
  const presetValue = charactersPreset.value;

  if (presetValue.length < 1) return;

  characters.value = presets[presetValue]['characters'].join('\n');
});
