import { useEffect } from 'react'
import { useStore } from 'react-redux'
import { PUBLIC_API } from '@/lib/config'
import { useSessionStatus } from '@/store/hooks'
import { renewLogin } from './api'
import { wholesaleApi } from './wholesale'

/** Asks for what is newer than the last message of a chat that is open now. */
export async function loadNews(store, id) {
  for (let turn = 0; turn < 20; turn++) { // after a long break there can be more than one page
    const now = wholesaleApi.endpoints.messages.select(id)(store.getState()).data
    if (!now) return
    const { data } = await store.dispatch(wholesaleApi.endpoints.loadMessages.initiate({ id, after: now.items.at(-1)?.seq ?? 0 }, { track: false }))
    if (!data || data.length < 50) return
  }
}

const about = (id) => [{ type: 'Chat', id }, { type: 'Quotes', id }]
/**
 * The live connection. The backend sends only IDs, and each page then asks for the text in the normal way.
 * It ends together with the access token (15 minutes), so it starts again with a new one.
 */
export function useChatLive(on) {
  const store = useStore()
  const user = useSessionStatus() === 'user'
  useEffect(() => {
    if (!on || !user) return
    let [socket, timer, stopped, fails] = [null, null, false, 0]
    const news = (...tags) => store.dispatch(wholesaleApi.util.invalidateTags(tags))
    const openChats = () => Object.values(store.getState().api.queries).filter((q) => q?.endpointName === 'messages' && q.data).map((q) => q.originalArgs)
    const again = async () => {
      if (stopped) return
      if (fails && !(await renewLogin(store))) return // logged out, or no internet: the next page asks again
      if (!stopped) socket.connect()
    }
    import('socket.io-client').then(({ io }) => {
      if (stopped) return
      const url = new URL(PUBLIC_API)
      socket = io(`${url.origin}/chat`, { path: `${url.pathname.replace(/\/$/, '')}/socket.io`, transports: ['websocket'], auth: (send) => send({ token: store.getState().session.token }) })
      socket.on('connect', () => {
        fails = 0
        for (const id of openChats()) loadNews(store, id)
        news('Chats', 'Wholesale', ...openChats().flatMap(about))
      })
      socket.on('message', ({ conversationId: id }) => { loadNews(store, id); news('Chats', ...about(id)) })
      socket.on('read', ({ conversationId: id }) => news('Chats', { type: 'Chat', id }))
      socket.on('order', () => news('Wholesale'))
      // Socket.IO comes back by itself after a broken line, but not after the backend said no.
      const refused = () => { fails += 1; clearTimeout(timer); timer = setTimeout(again, Math.min(60_000, 1000 * 2 ** (fails - 1))) }
      socket.on('disconnect', (why) => { if (why === 'io server disconnect') refused() })
      socket.on('connect_error', () => { if (!socket.active) refused() })
    }).catch(() => { /* the pages still ask every 30 seconds */ })
    return () => { stopped = true; clearTimeout(timer); socket?.disconnect() }
  }, [on, user, store])
}
