import { ImageResponse } from 'next/og'

export const alt = 'AVATAR — Independent Systems Workshop | A-L-L-A-H.COM X AVATAR.NET.ID'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          backgroundColor: '#171816',
          color: '#eae7dd',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '48px 60px',
          fontFamily: 'sans-serif',
        }}
      >
        {/* Top editorial hairline kicker */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            borderBottom: '1px solid rgba(234,231,221,0.22)',
            paddingBottom: '18px',
            fontSize: '18px',
            letterSpacing: '0.12em',
            color: '#b4b1a6',
          }}
        >
          <span>INDEPENDENT SYSTEMS WORKSHOP // 06°S</span>
          <span>UTC+7 // FIELD-BUILT</span>
        </div>

        {/* Center composition: Bold typography + Split-A SVG */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '40px',
            marginTop: '12px',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', maxWidth: '720px' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '14px',
                fontSize: '24px',
                fontWeight: 700,
                letterSpacing: '0.1em',
                color: '#d7f04b',
                marginBottom: '18px',
              }}
            >
              <span>AVATAR.</span>
              <span style={{ color: '#e04a26' }}>/</span>
              <span style={{ color: '#eae7dd' }}>CHEEKY STYLE. CLEAN CODE.</span>
            </div>
            <div
              style={{
                fontSize: '74px',
                fontWeight: 900,
                lineHeight: 0.92,
                letterSpacing: '-0.03em',
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              <span>WE BUILD THE STUFF</span>
              <span style={{ color: '#e04a26' }}>THAT ACTUALLY WORKS.</span>
            </div>
            <div
              style={{
                marginTop: '24px',
                fontSize: '22px',
                lineHeight: 1.45,
                color: '#c9c6bc',
              }}
            >
              Networks, servers, software, automation & RADAR — slightly rogue, properly raised.
            </div>
          </div>

          {/* Split-A Monolith Plate */}
          <div
            style={{
              width: '250px',
              height: '250px',
              border: '1px solid rgba(234,231,221,0.28)',
              backgroundColor: '#1f211d',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '24px',
            }}
          >
            <svg width="190" height="190" viewBox="0 0 220 220" fill="none">
              <path d="M36 186 L104 34 H136 L68 186 H36 Z" fill="#EAE7DD" />
              <path d="M114 34 H148 L194 186 H160 L114 34 Z" fill="#EAE7DD" />
              <path d="M68 126 H166 V154 H56 L68 126 Z" fill="#D7F04B" />
              <rect x="172" y="176" width="12" height="12" fill="#E04A26" />
            </svg>
          </div>
        </div>

        {/* Bottom collab signature bar */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            borderTop: '1px solid rgba(234,231,221,0.22)',
            paddingTop: '20px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px', fontSize: '26px', fontWeight: 900, letterSpacing: '0.08em' }}>
            <span>A-L-L-A-H.COM</span>
            <span
              style={{
                backgroundColor: '#d7f04b',
                color: '#171816',
                padding: '2px 10px',
                fontSize: '20px',
                fontWeight: 900,
              }}
            >
              X
            </span>
            <span>AVATAR.NET.ID</span>
          </div>
          <span style={{ fontSize: '16px', letterSpacing: '0.1em', color: '#a5a297' }}>
            22° SPLIT // CLEAN INTENT
          </span>
        </div>
      </div>
    ),
    { ...size },
  )
}
