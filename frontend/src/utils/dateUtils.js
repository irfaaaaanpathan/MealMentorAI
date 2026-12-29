/**
 * Format a Date (or date-like input) as YYYY-MM-DD in the device's local timezone.
 * Avoids UTC off-by-one-day shifts around midnight in timezones like IST (+05:30).
 */
export function getLocalDateString(input = new Date()) {
  const d = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(d.getTime())) {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  }
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Normalize a meal's date field (string, Firestore Timestamp, or fallback createdAt) to YYYY-MM-DD.
 */
export function normalizeMealDate(meal) {
  if (!meal) return getLocalDateString();
  if (typeof meal.date === 'string' && /^\d{4}-\d{2}-\d{2}/.test(meal.date.trim())) {
    return meal.date.trim().slice(0, 10);
  }
  if (meal.createdAt) {
    if (typeof meal.createdAt === 'object' && typeof meal.createdAt.toDate === 'function') {
      return getLocalDateString(meal.createdAt.toDate());
    }
    if (typeof meal.createdAt === 'object' && typeof meal.createdAt.seconds === 'number') {
      return getLocalDateString(new Date(meal.createdAt.seconds * 1000));
    }
    const parsed = new Date(meal.createdAt);
    if (!Number.isNaN(parsed.getTime())) {
      return getLocalDateString(parsed);
    }
  }
  return getLocalDateString();
}

/**
 * Build the last N days ending today in local time for calendar strips & charts.
 */
export function getRecentDays(count = 7) {
  const dayNames = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
  const shortNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const today = new Date();
  const days = [];

  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const dateStr = getLocalDateString(d);
    const isToday = i === 0;
    days.push({
      dateStr,
      dayNumber: String(d.getDate()),
      dayLabel: isToday ? 'TODAY' : dayNames[d.getDay()],
      shortDay: shortNames[d.getDay()],
      monthLabel: d.toLocaleDateString([], { month: 'short', day: 'numeric' }),
      isToday,
    });
  }

  return days;
}
