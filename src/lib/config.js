/** The address of the backend that browsers use. The website's own server can use a shorter way: API_URL. */
export const PUBLIC_API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api'
