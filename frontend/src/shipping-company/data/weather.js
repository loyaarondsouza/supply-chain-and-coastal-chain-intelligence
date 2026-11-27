import { buildRoutes } from './geo'
const weather = {
  'Ratnagiri offshore': { wind: 27, wave: 2.8, warning: 'Strong wind warning' },
  'Cape Comorin': { wind: 29, wave: 3.1, warning: 'Rough seas at the Cape' },
  'Pondicherry offshore': { wind: 38, wave: 4.2, warning: 'Cyclonic circulation advisory' },
  Chennai: { wind: 31, wave: 2.9, warning: 'Squally weather' },
  'Machilipatnam offshore': { wind: 22, wave: 2.2 }
}
export const wx = (n) => ({ wind: 14, wave: 1.2, ...weather[n] })
export const severity = (w) => w.wind >= 35 || w.wave >= 4 ? 'High' : w.wind >= 25 || w.wave >= 2.5 ? 'Medium' : 'Low'
export function alertsFor(voyages) {
  return voyages.filter(v => !['Completed', 'Cancelled'].includes(v.status)).flatMap(v =>
    (buildRoutes(v.from, v.to)[0]?.pts || []).map(p => ({ p, w: wx(p.name) })).filter(x => severity(x.w) !== 'Low').map(({ p, w }) => {
      const sev = severity(w)
      return { id: `${v.id}|${p.name}`, voyage: v.id, vessel: v.vessel, location: p.name, wind: w.wind, wave: w.wave, severity: sev,
        warning: w.warning || (sev === 'High' ? 'Severe sea state' : 'Rough sea state'), delayH: sev === 'High' ? 18 : 6,
        action: sev === 'High' ? 'Hold at the nearest port or switch to the sheltered lee route. Update the ETA and notify the cargo owner.' : 'Reduce speed and monitor the forecast. Consider the sheltered lee route.' } }))
}
