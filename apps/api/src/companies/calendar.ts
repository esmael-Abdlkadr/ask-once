const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];

export function lastFullWeek(now: Date, timeZone: string): Temporal.PlainDate {
  const today = Temporal.Instant.fromEpochMilliseconds(now.getTime())
    .toZonedDateTimeISO(timeZone)
    .toPlainDate();
  const thisMonday = today.subtract({ days: today.dayOfWeek - 1 });
  return today.dayOfWeek >= 6 ? thisMonday : thisMonday.subtract({ weeks: 1 });
}

export function weekBefore(now: Date, weeks: number, timeZone: string): Temporal.PlainDate {
  const today = Temporal.Instant.fromEpochMilliseconds(now.getTime())
    .toZonedDateTimeISO(timeZone)
    .toPlainDate();
  return today.subtract({ days: today.dayOfWeek - 1 }).subtract({ weeks });
}

export function momentIn(monday: Temporal.PlainDate, moment: string, timeZone: string): Date {
  const [weekday = '', clock = ''] = moment.split(' ');
  const date = monday.add({ days: weekdays.indexOf(weekday) });
  return dateOf(date.toZonedDateTime({ timeZone, plainTime: Temporal.PlainTime.from(clock) }));
}

export function dayFrom(now: Date, days: number, clock: string, timeZone: string): Date {
  const date = Temporal.Instant.fromEpochMilliseconds(now.getTime())
    .toZonedDateTimeISO(timeZone)
    .toPlainDate()
    .add({ days });
  return dateOf(date.toZonedDateTime({ timeZone, plainTime: Temporal.PlainTime.from(clock) }));
}

export function startOf(monday: Temporal.PlainDate, timeZone: string): Date {
  return dateOf(monday.toZonedDateTime(timeZone));
}

export function monthsBefore(monday: Temporal.PlainDate, months: number, timeZone: string): Date {
  return startOf(monday.subtract({ months }).with({ day: 1 }), timeZone);
}

export function weeksBefore(startsAt: Date, weeks: number, timeZone: string): Date {
  return dateOf(
    Temporal.Instant.fromEpochMilliseconds(startsAt.getTime())
      .toZonedDateTimeISO(timeZone)
      .subtract({ weeks }),
  );
}

export function endOfMonthAfter(now: Date, months: number, timeZone: string): Date {
  const month = Temporal.Instant.fromEpochMilliseconds(now.getTime())
    .toZonedDateTimeISO(timeZone)
    .toPlainDate()
    .add({ months })
    .toPlainYearMonth();
  const nextMonth = month.add({ months: 1 }).toPlainDate({ day: 1 });
  return new Date(dateOf(nextMonth.toZonedDateTime(timeZone)).getTime() - 1_000);
}

export function isTimeZone(timeZone: string): boolean {
  try {
    Temporal.Now.zonedDateTimeISO(timeZone);
    return true;
  } catch {
    return false;
  }
}

function dateOf(moment: Temporal.ZonedDateTime): Date {
  return new Date(moment.epochMilliseconds);
}
