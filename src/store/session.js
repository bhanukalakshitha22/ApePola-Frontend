import { createSlice } from '@reduxjs/toolkit'

// Who is logged in. The access token lives only in memory: a page script can't find it in the browser's storage.
// The long-lived refresh token is in a cookie that scripts cannot read at all.
const session = createSlice({
  name: 'session',
  initialState: { status: 'starting', token: null }, // starting | guest | user
  reducers: {
    loggedIn: (s, { payload }) => { s.status = 'user'; s.token = payload },
    loggedOut: (s) => { s.status = 'guest'; s.token = null },
  },
})
export const { loggedIn, loggedOut } = session.actions
export default session.reducer
