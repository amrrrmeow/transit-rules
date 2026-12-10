export const ids = [
  'game', 'pieces', 'setup', 'geography', 'table', 'year', 'actions',
  'travel', 'visas', 'tickets', 'economy', 'research', 'collections',
  'skills', 'equipment', 'effects', 'expeditions', 'achievements',
  'events', 'exchange', 'finish', 'faq'
];

export const categories = ['Пресса', 'Валюта', 'Транспорт', 'Культура', 'Природа'];
export const artifactTypes = [['Обычный', 3], ['Уникальный', 7], ['Мировая находка', 4]];
export const bonuses = [
  'Экспедиции', 'Достижения', 'Дополнительные ОП из паспорта',
  'Итоговые эффекты, ещё не учтённые в других суммах'
];
export const collectionTypes = [
  { title: 'Тематическая', maximum: 13, same: 'category', distinct: 'region' },
  { title: 'Географическая', maximum: 5, same: 'region', distinct: 'category' }
];

export function calculateCollection(type, items) {
  const { same, distinct, maximum } = type;
  if (items.length < 2 || items.length > maximum) return null;
  if (items.some(item => !item[same] || !item[distinct])) return null;
  if (new Set(items.map(item => item[same])).size !== 1) return null;
  if (new Set(items.map(item => item[distinct])).size !== items.length) return null;
  return items.length * 2;
}

export function leadersFor(totals) {
  const points = Math.max(...totals.map(total => total.points));
  const top = totals.filter(total => total.points === points);
  const items = Math.max(...top.map(total => total.items));
  return top.filter(total => total.items === items);
}
