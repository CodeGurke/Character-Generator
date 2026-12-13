const charactersPerPlayer = document.getElementById('characters-per-player');
const uniqueCharacters = document.getElementById('unique-characters');
const players = document.getElementById('players-input');
const characters = document.getElementById('characters-input');
const charactersPreset = document.getElementById('characters-preset-select');
const error = document.getElementById('error');
const result = document.getElementById('result')

const generateButton = document.getElementById('generate-characters-button');
const applyCharactersPresetButton = document.getElementById('apply-characters-preset-button');
const copyResultsButton = document.getElementById('copy-results-button');

// format: 'Player Name': {'availableCharacters': [], 'characters': []}
const playerData = {};
let uniqueCharacterPool = new Set();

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
  const characterPool = uniqueCharacters.checked ? uniqueCharacterPool : playerData[player]['availableCharacters'];
  const characterList = [...characterPool];
  const character = characterList[Math.floor(Math.random() * characterList.length)];

  playerData[player]['characters'].add(character);
  characterPool.delete(character);
}

function rerollCharacter(player, oldCharacter) {
  const characterPool = uniqueCharacters.checked ? uniqueCharacterPool : playerData[player]['availableCharacters'];
  const characterList = [...characterPool];
  const currentCharacters = [...playerData[player]['characters']];
  const newCharacter = characterList[Math.floor(Math.random() * characterList.length)];

  // this is necessary because just removing and adding to set will move all other characters up
  // this instead keeps all characters at their old position
  currentCharacters[currentCharacters.indexOf(oldCharacter)] = newCharacter;
  playerData[player]['characters'] = new Set(currentCharacters);
  
  if (uniqueCharacters.checked) characterPool.add(oldCharacter);
  characterPool.delete(newCharacter);
}

function displayResults() {
  result.textContent = '';

  for (const player of Object.keys(playerData)) {
    const hasRemainingCharacters = uniqueCharacters.checked ? uniqueCharacterPool.size > 0 : playerData[player]['availableCharacters'].size > 0;

    const container = document.createElement('div');
    container.className = 'panel result';

    const playerName = document.createElement('p');
    playerName.style.marginBottom = '8px';
    playerName.textContent = player;
    container.appendChild(playerName);
    
    const characterList = document.createElement('ul');
    for (const character of playerData[player]['characters']) {
      const characterRow = document.createElement('div');
      characterRow.className = 'bar';
      characterRow.style = 'padding-left: 16px; margin-top: 8px;'

      const characterEntry = document.createElement('li');
      characterEntry.textContent = character;
      characterRow.appendChild(characterEntry);

      const rerollButton = document.createElement('button');
      rerollButton.textContent = '⟳';
      rerollButton.className = 'reroll-button';
      rerollButton.disabled = !hasRemainingCharacters;
      rerollButton.addEventListener('click', () => {
        rerollCharacter(player, character);
        displayResults();
      });
      characterRow.appendChild(rerollButton);

      container.appendChild(characterRow);
    }

    container.appendChild(characterList);
    result.appendChild(container);
  }
  
  result.parentElement.hidden = false;
}

generateButton.addEventListener('click', () => {
  clearError();
  result.parentElement.hidden = true;

  // clears Players on every new run to prevent trash players on reruns
  Object.keys(playerData).forEach(key => delete playerData[key]);

  const playerList = new Set(readTextarea(players));
  const characterList = new Set(readTextarea(characters));
  const charactersPerPlayerNumber = charactersPerPlayer.value;
  const uniqueCharactersChecked = uniqueCharacters.checked;
  
  if (playerList.size < 1) showError('Enter at least one player');
  if (characterList.size < 1) showError('Enter at least one character');
  if (characterList.size < charactersPerPlayerNumber) showError('There are less characters than characters per player');
  if (uniqueCharactersChecked && playerList.size > characterList.size * charactersPerPlayerNumber) showError('There are not enough unique characters for every player');
  if (error.hasChildNodes()) return;

  if (uniqueCharactersChecked) uniqueCharacterPool = new Set(characterList);

  for (const player of playerList) {
    uniqueCharactersChecked ? playerData[player] = {'characters': new Set()} : playerData[player] = {'availableCharacters': new Set(characterList), 'characters': new Set()};

    for (let i = 0; i < charactersPerPlayerNumber; i++) {
      pickRandomCharacter(player);
    }
  }

  displayResults();
});

applyCharactersPresetButton.addEventListener('click', () => {
  const presetValue = charactersPreset.value;

  if (presetValue.length < 1) return;

  characters.value = presets[presetValue]['characters'].join('\n');
});

copyResultsButton.addEventListener('click', () => {
  let resultText = '';
  const playerList = new Set(readTextarea(players));

  for (const player of playerList) {
    resultText += `**__${player}__**\n`;

    for (const character of playerData[player]['characters']) {
      resultText += `- ${character}\n`;
    }
  }

  navigator.clipboard.writeText(resultText.trim());
});
