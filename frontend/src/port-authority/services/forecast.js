/** Linear trend with day-of-week factors. A transparent baseline, to be replaced by a model service. */
import { DAY, avg, dayKey, sum } from '../utils/format.js';
import { CARGO_CATEGORIES } from '../data/reference.js';

export const DWELL_DAYS = { Containers: 5, 'Dry Bulk': 8, 'Liquid Bulk': 7, 'Break Bulk': 9, Vehicles: 4 };
export const GRANULARITY = { daily: { size: 1, past: 30, ahead: 14 }, weekly: { size: 7, past: 12, ahead: 8 }, monthly: { size: 30, past: 9, ahead: 3 } };

export const volumeOf = (row, category) => (category === 'All' ? sum(CARGO_CATEGORIES, (c) => row.volumes[c] || 0) : row.volumes[category] || 0);
const weekdayOf = (date) => new Date(`${date}T12:00:00`).getDay();

export function fit(points) {
  const recent = points.slice(-180);
  const mean = avg(recent, (p) => p.value) || 1;
  const factors = [0, 1, 2, 3, 4, 5, 6].map((d) => {
    const same = recent.filter((p) => weekdayOf(p.date) === d);
    return same.length ? avg(same, (p) => p.value) / mean : 1;
  });
  const train = recent.slice(-120).map((p, i) => ({ x: i, y: p.value / (factors[weekdayOf(p.date)] || 1) }));
  const mx = avg(train, (p) => p.x), my = avg(train, (p) => p.y);
  const slope = sum(train, (p) => (p.x - mx) * (p.y - my)) / (sum(train, (p) => (p.x - mx) ** 2) || 1);
  const n = train.length;
  /** step 1 = first day after the training data */
  return (date, step) => Math.max(0, (my + slope * (n - 1 + step - mx)) * factors[weekdayOf(date)]);
}

/** history: stored daily rows (complete days only). */
export function forecast(history, category = 'All', granularity = 'daily') {
  const { size, past, ahead } = GRANULARITY[granularity];
  const points = history.map((h) => ({ date: h.date, value: volumeOf(h, category) }));
  if (points.length < 30) return null;
  // rolling back-test: each past period is predicted using only the data before it
  const periods = Math.min(past, Math.floor((points.length - 90) / size));
  const tested = [];
  for (let k = periods; k >= 1; k--) {
    const start = points.length - k * size;
    const predictThen = fit(points.slice(0, start));
    points.slice(start, start + size).forEach((p, i) => tested.push({ ...p, predicted: predictThen(p.date, i + 1) }));
  }
  const predict = fit(points);
  const last = new Date(`${points[points.length - 1].date}T12:00:00`).getTime();
  const future = Array.from({ length: ahead * size }, (_, i) => {
    const date = dayKey(last + (i + 1) * DAY);
    return { date, predicted: predict(date, i + 1) };
  });
  const bucket = (rows, keys) => {
    const out = [];
    for (let end = rows.length; end - size >= 0; end -= size) {
      const part = rows.slice(end - size, end);
      out.unshift({ date: part[0].date, ...Object.fromEntries(keys.map((k) => [k, Math.round(sum(part, (r) => r[k]))])) });
    }
    return out;
  };
  const actual = bucket(tested, ['value', 'predicted']).map((b) => ({ date: b.date, actual: b.value, predicted: b.predicted }));
  const upcoming = [];
  for (let i = 0; i < future.length; i += size) upcoming.push({ date: future[i].date, predicted: Math.round(sum(future.slice(i, i + size), (r) => r.predicted)) });
  const mape = avg(actual.filter((a) => a.actual > 0), (a) => Math.abs(a.actual - a.predicted) / a.actual) * 100;
  const mean = avg(upcoming, (u) => u.predicted);
  const peaks = [...upcoming].sort((a, b) => b.predicted - a.predicted).slice(0, 3).filter((u) => u.predicted > mean);
  return { actual, upcoming, mape, mean, peaks, total: sum(upcoming, (u) => u.predicted) };
}

/** Average daily forecast over the next `days` days. */
export function dailyDemand(history, category, days) {
  const points = history.map((h) => ({ date: h.date, value: volumeOf(h, category) }));
  const predict = fit(points);
  const last = new Date(`${points[points.length - 1].date}T12:00:00`).getTime();
  return avg(Array.from({ length: days }, (_, i) => predict(dayKey(last + (i + 1) * DAY), i + 1)));
}
export const storageRequirement = (history, category, days) => dailyDemand(history, category, days) * DWELL_DAYS[category];
