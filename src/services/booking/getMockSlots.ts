/** Temporary mock slots until Goal 6 availability calculation is built */

export interface MockSlot {
  start: string;
  end: string;
  label: string;
}

export function getMockSlotsForClient(): MockSlot[] {
  const slots: MockSlot[] = [];
  const now = new Date();

  for (let dayOffset = 1; dayOffset <= 5; dayOffset++) {
    const date = new Date(now);
    date.setDate(date.getDate() + dayOffset);
    if (date.getDay() === 0 || date.getDay() === 6) continue;

    for (const hour of [10, 11, 14, 15]) {
      const start = new Date(date);
      start.setHours(hour, 0, 0, 0);
      const end = new Date(start);
      end.setMinutes(30);

      slots.push({
        start: start.toISOString(),
        end: end.toISOString(),
        label: start.toLocaleString(undefined, {
          weekday: 'short',
          month: 'short',
          day: 'numeric',
          hour: 'numeric',
          minute: '2-digit',
        }),
      });
    }
  }

  return slots;
}
