// Common misspellings of district names people type into Google → canonical URL (permanent).
const aliases = { rathnapura: 'ratnapura', rathnapure: 'ratnapura', kegalla: 'kegalle', mathale: 'matale', badula: 'badulla', nuwaraeliya: 'nuwara-eliya' }

/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  ...(process.env.STANDALONE && { output: 'standalone' }), // a small copy for the Docker image
  async redirects() {
    const out = []
    for (const [from, to] of Object.entries(aliases)) {
      for (const prefix of ['', '/si', '/ta']) {
        out.push({ source: `${prefix}/${from}`, destination: `${prefix}/${to}`, permanent: true })
        out.push({ source: `${prefix}/${from}/:path*`, destination: `${prefix}/${to}/:path*`, permanent: true })
      }
    }
    // Old prototype URLs
    out.push({ source: '/store/:slug', destination: '/stores/:slug', permanent: true })
    return out
  },
}

export default nextConfig
