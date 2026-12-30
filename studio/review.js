const intervals = [1, 3, 7, 14, 30];

export function reviewDay(offset = 0, now = new Date()) {
  const date = new Date(now);
  date.setDate(date.getDate() + offset);
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
}

export function dueCards(cards, now = new Date()) {
  return cards.filter(card => card.due <= reviewDay(0, now)).sort((a, b) => a.due.localeCompare(b.due));
}

export function gradeCard(card, remembered, now = new Date()) {
  const step = remembered ? Math.min(intervals.length, card.step + 1) : 0;
  return { ...card, step, due: reviewDay(remembered ? intervals[step - 1] : 1, now) };
}
