function parseDateKey(dateKey) {
  if (dateKey instanceof Date) {
    return new Date(dateKey.getFullYear(), dateKey.getMonth(), dateKey.getDate(), 12, 0, 0);
  }

  return new Date(`${dateKey}T12:00:00`);
}

function toDateKey(date = new Date()) {
  const parsed = parseDateKey(date);
  const year = parsed.getFullYear();
  const month = String(parsed.getMonth() + 1).padStart(2, "0");
  const day = String(parsed.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function addDays(dateKey, amount) {
  const date = parseDateKey(dateKey);
  date.setDate(date.getDate() + amount);
  return toDateKey(date);
}

function dayOfWeek(dateKey) {
  return parseDateKey(dateKey).getDay();
}

function isWeekend(dateKey) {
  const day = dayOfWeek(dateKey);
  return day === 0 || day === 6;
}

function specialEventForDate(dateKey) {
  const date = parseDateKey(dateKey);
  const month = date.getMonth() + 1;
  const day = date.getDate();

  if ((month === 1 && day >= 10 && day <= 24) || (month === 5 && day >= 15 && day <= 29)) {
    return "Exam Week";
  }

  if (month === 3 && day >= 1 && day <= 7) {
    return "Spring Orientation";
  }

  if (month === 12 && day >= 15 && day <= 22) {
    return "Holiday Program";
  }

  return null;
}

function dateTimeForSale(dateKey, hour, minute, second = 0) {
  return `${dateKey} ${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}:${String(second).padStart(2, "0")}`;
}

function daysBetween(startDateKey, endDateKey) {
  const start = parseDateKey(startDateKey);
  const end = parseDateKey(endDateKey);
  return Math.round((end - start) / 86400000);
}

module.exports = {
  parseDateKey,
  toDateKey,
  addDays,
  dayOfWeek,
  isWeekend,
  specialEventForDate,
  dateTimeForSale,
  daysBetween,
};
