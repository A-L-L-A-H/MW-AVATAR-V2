import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'AVATAR — Independent Systems Workshop',
    short_name: 'AVATAR',
    description:
      'Agak nakal di gaya, niat lurus di kode. Networks, servers, software, automation, and RADAR.',
    start_url: '/id',
    display: 'standalone',
    background_color: '#eae7dd',
    theme_color: '#171816',
    icons: [
      {
        src: '/brand/favicon.svg',
        sizes: 'any',
        type: 'image/svg+xml',
      },
      {
        src: '/apple-icon.png',
        sizes: '180x180',
        type: 'image/png',
      },
    ],
  }
}
