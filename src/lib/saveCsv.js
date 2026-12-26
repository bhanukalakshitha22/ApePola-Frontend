/** Saves a list as a file for Excel. The first letter tells Excel that Sinhala and Tamil letters may come. The browser takes it away while reading. */
export function saveCsv(text, name) {
  const url = URL.createObjectURL(new Blob(['\uFEFF', text.replace(/^\uFEFF/, '')], { type: 'text/csv' }))
  Object.assign(document.createElement('a'), { href: url, download: name }).click()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}
