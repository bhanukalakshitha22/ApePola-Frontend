/** The texts that administrators write, in the order of the list and the footer. */
export const POLICIES = {
  terms: ['Terms of service', 'For everyone who uses ApePola. People accept it when they register and when they order.'],
  privacy: ['Privacy policy', 'Which personal details you keep, why, and for how long.'],
  returns: ['Return policy', 'When customers can send something back, and how they get their money.'],
  delivery: ['Delivery policy', 'How parcels come, what it costs, and what happens when nobody is at home.'],
  'seller-terms': ['Seller terms', 'Commission, payouts and rules for shops. Every seller accepts it before the application is sent.'],
  about: ['About ApePola', 'Who you are, and how to reach you.'],
}

/** Plain text to simple parts: "# Title", "- point", "1. step". Everything else is a paragraph. */
export function textParts(text = '') {
  const parts = []
  let last = null // the part that the next line can still belong to
  for (const raw of text.replace(/\r/g, '').split('\n')) {
    const line = raw.trim()
    const [, marks, title] = line.match(/^(#{1,3})\s+(.+)$/) ?? []
    const [, sign, item] = line.match(/^([-*•]|\d{1,3}[.)])\s+(.+)$/) ?? []
    if (!line) { if (last?.type === 'p') last = null; continue }
    if (title) { parts.push({ type: marks.length === 1 ? 'h2' : 'h3', text: title }); last = null; continue }
    if (item) {
      const type = /\d/.test(sign) ? 'ol' : 'ul'
      if (last?.type !== type) parts.push((last = { type, start: parseInt(sign, 10) || undefined, items: [] }))
      last.items.push(item)
      continue
    }
    if (last?.type === 'p') last.text += `\n${line}`
    else parts.push((last = { type: 'p', text: line }))
  }
  return parts
}
