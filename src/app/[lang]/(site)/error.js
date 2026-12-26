'use client'
import { useEffect } from 'react'

/** The backend did not answer, or something else broke. The menu stays on the screen. */
export default function PageError({ error, retry }) {
  useEffect(() => { console.error(error) }, [error])
  return (
    <div className="container-x grid min-h-[50vh] place-items-center py-16 text-center">
      <div>
        <div className="text-6xl">🌧️</div>
        <h1 className="mt-4 text-2xl font-extrabold text-slate-900">We can&apos;t show this page now</h1>
        <p className="mt-2 text-slate-500">Something is not working on our side. Please try again in a minute.</p>
        <button className="btn-primary mt-6" onClick={() => retry()}>Try again</button>
      </div>
    </div>
  )
}
