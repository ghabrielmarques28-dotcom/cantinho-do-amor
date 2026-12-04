export interface RelationshipDuration {
  years: number;
  months: number;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  totalDays: number;
}

export function calculateRelationshipDuration(
  startInput: Date | string,
  now: Date = new Date()
): RelationshipDuration {
  const startDate = typeof startInput === 'string' ? new Date(startInput) : startInput;
  if (Number.isNaN(startDate.getTime()) || now.getTime() <= startDate.getTime()) {
    return { years: 0, months: 0, days: 0, hours: 0, minutes: 0, seconds: 0, totalDays: 0 };
  }

  let years = now.getFullYear() - startDate.getFullYear();
  let months = now.getMonth() - startDate.getMonth();
  let days = now.getDate() - startDate.getDate();
  let hours = now.getHours() - startDate.getHours();
  let minutes = now.getMinutes() - startDate.getMinutes();
  let seconds = now.getSeconds() - startDate.getSeconds();

  if (seconds < 0) {
    seconds += 60;
    minutes -= 1;
  }
  if (minutes < 0) {
    minutes += 60;
    hours -= 1;
  }
  if (hours < 0) {
    hours += 24;
    days -= 1;
  }
  if (days < 0) {
    const prevMonthLastDay = new Date(now.getFullYear(), now.getMonth(), 0).getDate();
    days += prevMonthLastDay;
    months -= 1;
  }
  if (months < 0) {
    months += 12;
    years -= 1;
  }

  const totalDays = Math.floor((now.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
  return { years, months, days, hours, minutes, seconds, totalDays };
}

export function getDateCountdownInfo(eventDateStr: string, isRecurring: boolean, now: Date = new Date()) {
  const original = new Date(eventDateStr);
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const origDay = new Date(original.getFullYear(), original.getMonth(), original.getDate());

  const msPerDay = 1000 * 60 * 60 * 24;
  const elapsedDays = Math.floor((todayStart.getTime() - origDay.getTime()) / msPerDay);

  let target = origDay;
  if (isRecurring && origDay.getTime() < todayStart.getTime()) {
    target = new Date(now.getFullYear(), original.getMonth(), original.getDate());
    if (target.getTime() < todayStart.getTime()) {
      target = new Date(now.getFullYear() + 1, original.getMonth(), original.getDate());
    }
  }

  const daysUntil = Math.ceil((target.getTime() - todayStart.getTime()) / msPerDay);
  const isFutureOneTime = !isRecurring && origDay.getTime() > todayStart.getTime();

  return {
    original,
    nextOccurrence: target,
    daysUntil,
    elapsedDays,
    isFuture: daysUntil > 0 || isFutureOneTime,
    isToday: daysUntil === 0,
  };
}
