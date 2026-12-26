import { textParts } from '@/lib/policies'

/** Shows a text from an administrator. It is never used as HTML, so it cannot bring a script into the page. */
export function PlainText({ text, lang }) {
  return (
    <div lang={lang} className="space-y-4 break-words leading-relaxed text-slate-700">
      {textParts(text).map((p, i) => {
        if (p.type === 'h2') return <h2 key={i} className="pt-4 text-xl font-bold text-slate-900">{p.text}</h2>
        if (p.type === 'h3') return <h3 key={i} className="pt-2 font-bold text-slate-900">{p.text}</h3>
        if (p.type === 'p') return <p key={i} className="whitespace-pre-line">{p.text}</p>
        const List = p.type
        return <List key={i} start={p.start} className={`space-y-1 pl-6 ${List === 'ol' ? 'list-decimal' : 'list-disc'}`}>{p.items.map((x, j) => <li key={j}>{x}</li>)}</List>
      })}
    </div>
  )
}
