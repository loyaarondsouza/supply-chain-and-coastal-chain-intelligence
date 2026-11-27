/** IMO numbers: 7 digits where the last is a weighted check digit. */
export function isValidImo(value) {
  const s = String(value).trim().replace(/^IMO\s*/i, '');
  if (!/^\d{7}$/.test(s)) return false;
  const total = [...s.slice(0, 6)].reduce((a, d, i) => a + Number(d) * (7 - i), 0);
  return total % 10 === Number(s[6]);
}
export function makeImo(six) {
  const s = String(six).padStart(6, '0');
  return s + ([...s].reduce((a, d, i) => a + Number(d) * (7 - i), 0) % 10);
}
