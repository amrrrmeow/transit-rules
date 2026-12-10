import { ids, categories, artifactTypes, bonuses, collectionTypes, calculateCollection, leadersFor } from './rules.js';

const byId = id => document.getElementById(id);
function element(tag, value) {
  const node = document.createElement(tag);
  if (value !== undefined) node.textContent = value;
  return node;
}
function link(id, title) {
  const anchor = element('a', title);
  anchor.href = '#' + id;
  return anchor;
}
function field(label, input) {
  const wrapper = element('label', label);
  wrapper.append(input);
  return wrapper;
}
function choices(items, selected, placeholder) {
  const select = element('select');
  const options = items.map((item, index) => {
    const option = element('option', item);
    option.value = placeholder ? item : index;
    return option;
  });
  if (placeholder) {
    const option = element('option', placeholder);
    option.value = '';
    select.append(option);
  }
  select.append(...options);
  if (selected !== undefined) select.value = selected;
  return select;
}
const normalize = text => text.toLocaleLowerCase('ru').replaceAll('ё', 'е');
function inline(node, value) {
  value.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/).forEach(part => {
    if (part.startsWith('**')) node.append(element('strong', part.slice(2, -2)));
    else if (/^\*[^*]+\*$/.test(part)) node.append(element('em', part.slice(1, -1)));
    else node.append(part);
  });
  return node;
}
function cells(line) {
  return line.trim().slice(1, -1).split('|').map(cell => cell.trim());
}
function writeTable(lines) {
  const wrap = element('div');
  wrap.className = 'table-wrap';
  const table = element('table');
  const header = table.createTHead().insertRow();
  for (const title of cells(lines[0])) {
    const th = element('th', title);
    th.scope = 'col';
    header.append(th);
  }
  const body = table.createTBody();
  for (const line of lines.slice(2)) {
    const row = body.insertRow();
    cells(line).forEach((value, index) => {
      const cell = inline(element(index === 0 ? 'th' : 'td'), value);
      if (index === 0) cell.scope = 'row';
      row.append(cell);
    });
  }
  wrap.append(table);
  return wrap;
}

function renderRules(markdown) {
  const blocks = markdown
    .replace(/^# [^\n]+\n/, '')
    .replace(/\r/g, '')
    .trim()
    .split(/\n(?=## )/);
  const intro = element('section');
  intro.id = 'edition';
  intro.append(...blocks.shift().trim().split(/\n\s*\n/).map(line => inline(element('p'), line)));
  byId('chapters').append(intro);
  const chapters = blocks.map((block, index) => {
    const chapter = element('section');
    chapter.id = ids[index];
    const [heading, ...lines] = block.split('\n');
    chapter.append(element('h2', heading.slice(3)));
    for (let i = 0; i < lines.length;) {
      const line = lines[i].trim();
      if (!line) { i++; continue; }
      if (line.startsWith('|')) {
        const start = i;
        while (lines[i]?.trim().startsWith('|')) i++;
        chapter.append(writeTable(lines.slice(start, i)));
        continue;
      }
      if (/^(\d+\. |[-] )/.test(line)) {
        const ordered = /^\d/.test(line);
        const marker = ordered ? /^\d+\. / : /^- /;
        const list = element(ordered ? 'ol' : 'ul');
        while (marker.test(lines[i]?.trim() ?? '')) {
          list.append(inline(element('li'), lines[i].trim().replace(marker, '')));
          i++;
        }
        chapter.append(list);
        continue;
      }
      const faq = chapter.id === 'faq' && line.match(/^\*\*(.+?)\*\*\s+(.+)$/);
      if (faq) {
        const details = element('details');
        details.append(element('summary', faq[1]), inline(element('p'), faq[2]));
        chapter.append(details);
      } else if (line.startsWith('### ')) {
        chapter.append(element('h3', line.slice(4)));
      } else if (line === '---') {
        chapter.append(element('hr'));
      } else {
        const paragraph = [line];
        while (lines[i + 1]?.trim() && !/^(?:#|\||- |---|\d+\. )/.test(lines[i + 1].trim())) {
          paragraph.push(lines[++i].trim());
        }
        chapter.append(inline(element('p'), paragraph.join(' ')));
      }
      i++;
    }
    byId('chapters').append(chapter);
    return chapter;
  });
  return chapters;
}

function quickReference() {
  const target = byId('quick-reference');
  const month = byId('year').querySelector('ol');
  target.append(element('h3', 'Начало месяца'), month.cloneNode(true));
  for (const [id, title] of [['actions', 'Стоимость действий'], ['travel', 'Транспортные тарифы'], ['visas', 'Визовые режимы']]) {
    const section = element('div');
    section.append(element('h3', title), byId(id).querySelector('.table-wrap').cloneNode(true));
    target.append(section);
  }
  const restrictions = [
    ['Основное действие', 'Одно за ход, в том числе за 0 ЕВ', 'year'],
    ['Билеты', 'Один резерв за свой ход, два на руках, один на поездку', 'tickets'],
    ['Активные контракты', 'До двух', 'economy'],
    ['Активные навыки', 'До трёх', 'skills'],
    ['Оборудование', 'До трёх независимо от навыков', 'equipment'],
    ['Коллекции', 'Тематическая: 2–13. Географическая: 2–5', 'collections']
  ];
  const table = writeTable(['| Ограничение | Быстрая проверка |', '|---|---|', ...restrictions.map(([name, value]) => '| ' + name + ' | ' + value + ' |')]);
  [...table.querySelectorAll('tbody th')].forEach((cell, index) => cell.replaceChildren(link(restrictions[index][2], cell.textContent)));
  target.append(element('h3', 'Основные ограничения'), table);
}

function navigation(chapters) {
  const entries = [
    byId('reference'),
    ...chapters,
    byId('calculator')
  ];
  for (const chapter of entries) {
    for (const target of ['contents', 'mobile-contents']) {
      const item = element('li');
      item.append(link(chapter.id, chapter.querySelector('h2').textContent));
      byId(target).append(item);
    }
  }
  const index = chapters.flatMap(chapter => {
    const title = chapter.querySelector('h2').textContent;
    return [...chapter.children].map(node => ({
      title, chapter, node,
      text: node.innerText || node.textContent
    }));
  });
  byId('query').addEventListener('input', event => {
    const query = normalize(event.target.value).trim();
    const results = byId('results');
    results.replaceChildren();
    if (!query) return;
    const terms = query.split(/\s+/);
    const hits = element('ul');
    for (const chapter of chapters) {
      const blocks = index.filter(entry => entry.chapter === chapter);
      const full = normalize(blocks.map(entry => entry.text).join(' '));
      if (!terms.every(term => full.includes(term))) continue;
      const best = blocks.toSorted((a, b) => terms.filter(term => normalize(b.text).includes(term)).length - terms.filter(term => normalize(a.text).includes(term)).length)[0];
      const hit = element('li');
      const match = normalize(best.text).indexOf(terms[0]);
      const start = Math.max(0, match - 45);
      hit.append(link(chapter.id, best.title), element('p', (start ? '…' : '') + best.text.slice(start, start + 175) + (best.text.length > start + 175 ? '…' : '')));
      hits.append(hit);
    }
    results.append(hits.childElementCount ? hits : element('p', 'Ничего не найдено.'));
  });
  document.querySelector('.compact').addEventListener('click', event => {
    if (event.target.closest('a')) event.currentTarget.querySelector('details').open = false;
  });
}

function setupCalculator(regions) {
  const key = 'transit-scores-v2';
  const select = byId('player-count');
  const target = byId('players');
  const standing = byId('standing');
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(key)) || {}; }
  catch { byId('storage-note').hidden = false; }
  select.value = [2, 3, 4].includes(Number(saved.count)) ? saved.count : 2;
  const players = [];

  function number(value, maximum = 99999) {
    const input = element('input');
    input.type = 'number';
    input.inputMode = 'numeric';
    input.min = 0;
    input.max = maximum;
    input.value = value ?? '';
    return input;
  }

  function addArtifact(player, data = {}) {
    const row = element('fieldset');
    row.className = 'artifact';
    const name = element('legend', 'Артефакт ' + (player.rows.length + 1));
    const type = choices(artifactTypes.map(item => item[0]), data.type);
    const region = choices(regions, data.region, 'Выберите регион');
    const category = choices(categories, data.category, 'Выберите категорию');
    const groupFields = collectionTypes.map((collection, index) => number(data.groups?.[index], 140));
    groupFields.forEach(input => { input.min = 1; input.placeholder = '—'; });
    const remove = element('button', 'Удалить артефакт');
    remove.type = 'button';
    const record = { row, name, type, region, category, groupFields };
    remove.addEventListener('click', () => {
      const index = player.rows.indexOf(record);
      player.rows.splice(index, 1);
      row.remove();
      player.rows.forEach((artifact, i) => { artifact.name.textContent = 'Артефакт ' + (i + 1); });
      (player.rows[index]?.type || player.add).focus();
      calculate();
    });
    row.append(name, field('Тип', type), field('Макрорегион', region), field('Категория', category),
      ...groupFields.map((input, index) => field(collectionTypes[index].title + ' коллекция №', input)), remove);
    player.rows.push(record);
    player.inventory.append(row);
    return type;
  }

  function calculate() {
    const count = Number(select.value);
    const totals = [];
    let invalid = false;
    let any = false;
    const records = players.map((player, index) => {
      const visible = index < count;
      player.fields.hidden = !visible;
      const added = player.rows.map(item => ({
        type: item.type.value, region: item.region.value, category: item.category.value,
        groups: item.groupFields.map(input => input.value)
      }));
      let playerInvalid = player.bonusFields.some(input => !input.validity.valid);
      const manual = player.bonusFields.map(input => input.value);
      const base = added.reduce((sum, item) => sum + artifactTypes[Number(item.type)][1], 0);
      const groupScores = collectionTypes.map((type, typeIndex) => {
        const groups = new Map();
        added.forEach((item, itemIndex) => {
          const number = player.rows[itemIndex].groupFields[typeIndex];
          if (!number.validity.valid) { playerInvalid = true; return; }
          if (!number.value) return;
          const group = groups.get(number.valueAsNumber) || [];
          group.push(item);
          groups.set(number.valueAsNumber, group);
        });
        let points = 0;
        const rejected = [];
        for (const [id, items] of groups) {
          const result = calculateCollection(type, items);
          if (result === null) rejected.push(id);
          else points += result;
        }
        if (rejected.length) playerInvalid = true;
        return [points, rejected];
      });
      const score = base + groupScores.reduce((sum, [points]) => sum + points, 0)
        + manual.reduce((sum, value) => sum + Number(value || 0), 0);
      player.breakdown.replaceChildren(
        element('li', 'Базовые ОП за артефакты: ' + base),
        ...groupScores.map(([points, rejected], i) => element('li', collectionTypes[i].title + ': ' + points + ' ОП'
          + (rejected.length ? '. Проверьте наборы № ' + rejected.join(', ') : ''))),
        ...manual.map((value, i) => element('li', bonuses[i] + ': ' + Number(value || 0) + ' ОП'))
      );
      player.total.textContent = playerInvalid ? 'Проверьте значения и состав коллекций' : 'Итого ' + score + ' ОП';
      player.add.disabled = player.rows.length >= 140;
      if (visible) {
        invalid ||= playerInvalid;
        any ||= added.length > 0 || manual.some(Boolean);
        totals.push({ points: score, items: added.length, player: index + 1 });
      }
      return { added, manual };
    });
    const leaders = leadersFor(totals);
    standing.textContent = invalid ? 'Исправьте данные, чтобы сравнить результаты.'
      : !any ? ''
      : leaders.length === 1 ? 'Побеждает игрок ' + leaders[0].player + ' · ' + leaders[0].points + ' ОП'
      : 'Общая победа: игроки ' + leaders.map(item => item.player).join(', ') + ' · ' + leaders[0].points + ' ОП';
    try { localStorage.setItem(key, JSON.stringify({ count, players: records })); }
    catch { byId('storage-note').hidden = false; }
  }

  for (let index = 0; index < 4; index++) {
    const fields = element('fieldset');
    const inventory = element('div');
    inventory.className = 'inventory';
    const breakdown = element('ul');
    const total = element('p');
    total.className = 'total';
    const add = element('button', 'Добавить артефакт');
    add.type = 'button';
    const record = saved.players?.[index];
    const bonusFields = bonuses.map((_, i) => number(record?.manual?.[i]));
    const player = { fields, add, inventory, rows: [], breakdown, total, bonusFields };
    players.push(player);
    fields.append(element('legend', 'Игрок ' + (index + 1)), inventory, add,
      ...bonuses.map((title, i) => field(title + ', ОП', bonusFields[i])), breakdown, total);
    (record?.added || []).slice(0, 140).forEach(item => addArtifact(player, item));
    add.addEventListener('click', () => { addArtifact(player).focus(); calculate(); });
    target.append(fields);
  }
  target.addEventListener('input', calculate);
  select.addEventListener('change', calculate);
  calculate();
}

async function start() {
  const response = await fetch('./TRANSIT_RULES.md');
  if (!response.ok) throw Error('Rules could not load');
  const chapters = renderRules(await response.text());
  quickReference();
  navigation(chapters);
  const regions = [...byId('geography').querySelectorAll('tbody th')].map(cell => cell.textContent);
  setupCalculator(regions);
  if (location.hash) byId(location.hash.slice(1))?.scrollIntoView();
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {
      document.documentElement.dataset.offline = 'unavailable';
    });
  }
}
start().catch(error => {
  const notice = element('p', 'Не удалось загрузить книгу правил. Обновите страницу или повторите попытку после подключения к сети.');
  notice.setAttribute('role', 'alert');
  byId('rules').append(notice);
  console.error(error);
});
