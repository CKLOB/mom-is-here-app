const pad = (n: number) => String(n).padStart(2, '0');

export const dateKey = (d: Date) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export const timeKey = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;

export const parseDate = (date: string, time = '00:00', addDays = 0) => {
  const [y, m, d] = date.split('-').map(Number);
  const [h, mi] = time.split(':').map(Number);
  return new Date(y, m - 1, d + addDays, h, mi);
};

export const isMidnight = (d: Date) => d.getHours() === 0 && d.getMinutes() === 0;
