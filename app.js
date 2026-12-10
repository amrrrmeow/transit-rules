import { month, sections, scores } from './rules.js';

const byId = id => document.getElementById(id);
function element(tag, text) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  return node;
}
function link(id, title) {
  const anchor = element('a', title);
  anchor.href = '#' + id;
  return anchor;
}
function list(tag, items) {
  const node = element(tag);
  for (const text of items) node.append(element('li', text));
  return node;
}

const entries = [...sections, ['reference', 'Быстрый справочник'], ['calculator', 'Подсчёт очков']];
for (const [id, title] of entries) {
  for (const target of ['contents', 'mobile-contents']) {
    const item = element('li');
    item.append(link(id, title));
    byId(target).append(item);
  }
}
for (const [id, title, paragraphs, format] of sections) {
  const chapter = element('section');
  chapter.id = id;
  chapter.append(element('h2', title));
  if (format === 'ol') chapter.append(list('ol', paragraphs));
  else chapter.append(...paragraphs.map(text => element('p', text)));
  if (format === 'month') chapter.append(list('ol', month));
  byId('chapters').append(chapter);
}
for (const text of month) byId('month-checklist').append(element('li', text));

const normalize = text => text.toLocaleLowerCase('ru').replaceAll('ё', 'е');
const index = entries.map(([id, title]) => ({
  id, title, text: byId(id).textContent.trim().replace(/\s+/g, ' ')
}));
byId('query').addEventListener('input', event => {
  const query = normalize(event.target.value).trim();
  const results = byId('results');
  results.replaceChildren();
  if (!query) return;
  const terms = query.split(/\s+/);
  const hits = element('ul');
  for (const { id, title, text } of index) {
    const haystack = normalize(title + ' ' + text);
    if (!terms.every(term => haystack.includes(term))) continue;
    const match = normalize(text).indexOf(terms[0]);
    const start = Math.max(0, match - 45);
    const item = element('li');
    item.append(link(id, title), element('p', (start ? '…' : '') + text.slice(start, start + 170) + (text.length > start + 170 ? '…' : '')));
    hits.append(item);
  }
  results.append(hits.childElementCount ? hits : element('p', 'Ничего не найдено.'));
});

const storageKey = 'transit-scores-v1';
const countSelect = byId('player-count');
const players = byId('players');
let saved = {};
try {
  saved = JSON.parse(localStorage.getItem(storageKey)) || {};
} catch {
  byId('storage-note').hidden = false;
}
const count = Number(saved.count);
countSelect.value = [2, 3, 4].includes(count) ? count : 2;
const valueOf = input => input.validity.valid && input.value ? input.valueAsNumber : 0;

for (let player = 0; player < 4; player++) {
  const fields = element('fieldset');
  fields.append(element('legend', 'Игрок ' + (player + 1)));
  for (const [key, title, points] of scores) {
    const row = element('div');
    row.className = 'score-row';
    const label = element('label', title);
    const input = element('input');
    input.type = 'number';
    input.inputMode = 'numeric';
    input.min = 0;
    input.max = 99999;
    input.step = 1;
    input.id = key + '-' + player;
    input.value = saved.players?.[player]?.[key] ?? '';
    label.htmlFor = input.id;
    const subtotal = element('output');
    subtotal.htmlFor = input.id;
    subtotal.dataset.points = points;
    row.append(label, input, subtotal);
    fields.append(row);
  }
  const total = element('p');
  total.className = 'total';
  fields.append(total);
  players.append(fields);
}

function calculate() {
  const count = Number(countSelect.value);
  const totals = [];
  const records = [];
  let invalid = false;
  [...players.children].forEach((fields, player) => {
    fields.hidden = player >= count;
    let total = 0;
    let playerInvalid = false;
    const record = {};
    for (const [key] of scores) {
      const input = byId(key + '-' + player);
      const subtotal = input.nextElementSibling;
      const points = valueOf(input) * Number(subtotal.dataset.points);
      playerInvalid ||= !input.validity.valid;
      record[key] = input.value;
      subtotal.value = input.validity.valid ? points + ' ОП' : '0–99 999';
      total += points;
    }
    fields.querySelector('.total').textContent = playerInvalid ? 'Проверьте значения' : 'Итого ' + total + ' ОП';
    if (player < count) {
      invalid ||= playerInvalid;
      totals.push(total);
    }
    records.push(record);
  });
  const standing = byId('standing');
  if (invalid) {
    standing.textContent = 'Введите целые числа от 0 до 99 999.';
  } else if (totals.some(Boolean)) {
    const best = Math.max(...totals);
    const leaders = totals.flatMap((total, index) => total === best ? [index + 1] : []);
    standing.textContent = leaders.length === 1
      ? 'Лидирует игрок ' + leaders[0] + ' · ' + best + ' ОП'
      : 'Равный счёт у игроков ' + leaders.join(', ') + ' · ' + best + ' ОП';
  } else {
    standing.textContent = '';
  }
  try {
    localStorage.setItem(storageKey, JSON.stringify({ count, players: records }));
  } catch {
    byId('storage-note').hidden = false;
  }
}
players.addEventListener('input', calculate);
countSelect.addEventListener('change', calculate);
calculate();

document.querySelector('.compact').addEventListener('click', event => {
  if (event.target.closest('a')) event.currentTarget.querySelector('details').open = false;
});
if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => {
    document.documentElement.dataset.offline = 'unavailable';
  });
}
