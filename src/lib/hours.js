// Opening hours, as the backend saves them: { mon: ['08:00', '17:00'] }. A day that is missing is closed.
export const DAYS = { mon: 'Mon', tue: 'Tue', wed: 'Wed', thu: 'Thu', fri: 'Fri', sat: 'Sat', sun: 'Sun' }

/** "Mon–Fri 08:00–17:00, Sat 08:00–12:00" */
export function hoursText(hours) {
  const groups = []
  for (const day of Object.keys(DAYS)) {
    const time = hours?.[day]?.join('–')
    if (!time) { groups.push(null); continue }
    const last = groups.at(-1)
    if (last?.time === time) last.to = day
    else groups.push({ from: day, to: day, time })
  }
  return groups.filter(Boolean).map((g) => `${DAYS[g.from]}${g.to === g.from ? '' : `–${DAYS[g.to]}`} ${g.time}`).join(', ')
}
