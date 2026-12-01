import type { Locale } from '@/lib/i18n'

/**
 * Architectural Split-A specimen plate for the Home hero.
 * Uses the exact 22deg Split-A geometry and acid route bar with clean negative space.
 */
export function SplitAMonolith({ locale }: { locale: Locale }) {
  return (
    <figure
      className="split-monolith"
      aria-label={locale === 'id' ? 'Geometri identitas Split-A AVATAR' : 'AVATAR Split-A identity geometry'}
    >
      <div className="split-monolith-head">
        <span>AV—01</span>
        <span>UTC+7 // 06°S</span>
      </div>
      <div className="split-monolith-frame">
        <svg viewBox="0 0 220 220" fill="none" role="img" aria-hidden="true">
          {/* Subtle architectural construction guides */}
          <line x1="20" y1="186" x2="200" y2="186" stroke="currentColor" strokeOpacity="0.16" strokeWidth="1" />
          <line x1="20" y1="34" x2="200" y2="34" stroke="currentColor" strokeOpacity="0.16" strokeWidth="1" />
          <line x1="110" y1="14" x2="110" y2="206" stroke="currentColor" strokeOpacity="0.12" strokeDasharray="3 4" strokeWidth="1" />

          {/* Split-A left upright */}
          <path d="M36 186 L104 34 H136 L68 186 H36 Z" fill="currentColor" />
          {/* Split-A right upright */}
          <path d="M114 34 H148 L194 186 H160 L114 34 Z" fill="currentColor" />
          {/* Signature acid cut-through route bar */}
          <path d="M68 126 H166 V154 H56 L68 126 Z" fill="#D7F04B" />
          {/* Signal orange routing pivot */}
          <rect x="172" y="176" width="10" height="10" fill="#F15A38" />
        </svg>
      </div>
      <figcaption className="split-monolith-foot">
        <span>{locale === 'id' ? 'NIAT LURUS / KODE RAPI' : 'CLEAN INTENT / SHARP CODE'}</span>
        <span>22° SPLIT</span>
      </figcaption>
    </figure>
  )
}

/**
 * Swiss technical schematic for RADAR (replaces generic glowing radar sweep).
 * Flat vector lines built on AVATAR's Split-A diagonal route geometry.
 */
export function RadarSchematic({
  locale,
  large = false,
}: {
  locale: Locale
  large?: boolean
}) {
  return (
    <figure
      className={large ? 'radar-schematic radar-schematic-large' : 'radar-schematic'}
      aria-label={
        locale === 'id'
          ? 'Skema observasi metadata jaringan RADAR'
          : 'RADAR network metadata observation schematic'
      }
    >
      <div className="schematic-bar">
        <span>RADAR / FILE 001</span>
        <span>{locale === 'id' ? 'METADATA SAJA // TANPA NGINTIP' : 'METADATA ONLY // NO SNOOPING'}</span>
      </div>

      <div className="schematic-canvas">
        <svg viewBox="0 0 460 250" fill="none" role="img" aria-hidden="true">
          {/* Technical horizontal datum rules */}
          <line x1="20" y1="42" x2="440" y2="42" stroke="#EAE7DD" strokeOpacity="0.12" strokeWidth="1" />
          <line x1="20" y1="125" x2="440" y2="125" stroke="#EAE7DD" strokeOpacity="0.18" strokeWidth="1" />
          <line x1="20" y1="208" x2="440" y2="208" stroke="#EAE7DD" strokeOpacity="0.12" strokeWidth="1" />

          {/* Split-A 22-degree structural diagonals cutting the observation field */}
          <line x1="158" y1="18" x2="94" y2="232" stroke="#EAE7DD" strokeOpacity="0.22" strokeWidth="1" />
          <line x1="286" y1="18" x2="350" y2="232" stroke="#EAE7DD" strokeOpacity="0.22" strokeWidth="1" />
          {/* Acid horizontal route bar across the Split-A frame */}
          <rect x="114" y="121" width="232" height="8" fill="#D7F04B" />

          {/* Left: RouterOS edge node */}
          <rect x="26" y="96" width="84" height="58" stroke="#EAE7DD" strokeOpacity="0.45" strokeWidth="1" fill="#171816" />
          <rect x="26" y="96" width="84" height="14" fill="#242621" />
          <text x="34" y="106" fill="#D7F04B" fontSize="7.5" fontFamily="IBM Plex Mono, monospace" letterSpacing="0.06em">
            ROUTEROS
          </text>
          <text x="34" y="126" fill="#EAE7DD" fontSize="9" fontFamily="IBM Plex Mono, monospace">
            RB5009
          </text>
          <text x="34" y="142" fill="#9E9C93" fontSize="7.5" fontFamily="IBM Plex Mono, monospace">
            LAN → WAN
          </text>

          {/* Center: Observable metadata channels (no payload decryption) */}
          <rect x="168" y="54" width="124" height="44" stroke="#EAE7DD" strokeOpacity="0.3" strokeWidth="1" fill="#1E201C" />
          <text x="178" y="72" fill="#EAE7DD" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">
            DNS / SNI / DHCP
          </text>
          <text x="178" y="88" fill="#9E9C93" fontSize="7.5" fontFamily="IBM Plex Mono, monospace">
            METADATA ONLY
          </text>

          <rect x="168" y="152" width="124" height="44" stroke="#F15A38" strokeOpacity="0.85" strokeWidth="1" fill="#1E201C" />
          <text x="178" y="170" fill="#F15A38" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">
            HTTPS PAYLOAD
          </text>
          <text x="178" y="186" fill="#EAE7DD" fontSize="7.5" fontFamily="IBM Plex Mono, monospace">
            NEVER DECRYPTED
          </text>

          {/* Connector ticks */}
          <line x1="230" y1="98" x2="230" y2="121" stroke="#D7F04B" strokeWidth="1.5" />
          <line x1="230" y1="129" x2="230" y2="152" stroke="#F15A38" strokeDasharray="2 3" strokeWidth="1" />

          {/* Right: Local Go engine & Ledger outputs */}
          <rect x="350" y="62" width="88" height="126" stroke="#EAE7DD" strokeOpacity="0.45" strokeWidth="1" fill="#171816" />
          <rect x="350" y="62" width="88" height="16" fill="#D7F04B" />
          <text x="358" y="73" fill="#171816" fontSize="7.5" fontWeight="600" fontFamily="IBM Plex Mono, monospace">
            GO ENGINE
          </text>
          <text x="358" y="96" fill="#EAE7DD" fontSize="8" fontFamily="IBM Plex Mono, monospace">
            01 DEVICES
          </text>
          <line x1="358" y1="106" x2="430" y2="106" stroke="#EAE7DD" strokeOpacity="0.16" />
          <text x="358" y="122" fill="#EAE7DD" fontSize="8" fontFamily="IBM Plex Mono, monospace">
            02 DOMAINS
          </text>
          <line x1="358" y1="132" x2="430" y2="132" stroke="#EAE7DD" strokeOpacity="0.16" />
          <text x="358" y="148" fill="#EAE7DD" fontSize="8" fontFamily="IBM Plex Mono, monospace">
            03 RX / TX
          </text>
          <line x1="358" y1="158" x2="430" y2="158" stroke="#EAE7DD" strokeOpacity="0.16" />
          <text x="358" y="174" fill="#D7F04B" fontSize="8" fontFamily="IBM Plex Mono, monospace">
            04 REPORT
          </text>
        </svg>
      </div>

      <figcaption className="schematic-foot">
        <span>{locale === 'id' ? 'INTERNET LO NGGAK SEPOLOS ITU.' : 'YOUR INTERNET IS NOT THAT INNOCENT.'}</span>
        <span>OFFLINE-FIRST</span>
      </figcaption>
    </figure>
  )
}

/**
 * Print-sheet Split-A graphic for the Home Workshop section.
 */
export function WorkshopPlate({ locale }: { locale: Locale }) {
  return (
    <figure className="workshop-print">
      <div className="print-crop" aria-hidden="true">
        <span className="print-serial">WORKSHOP / PLATE 01</span>
        <svg viewBox="0 0 220 220" fill="none">
          <line x1="16" y1="16" x2="32" y2="16" stroke="#171816" strokeWidth="1" />
          <line x1="16" y1="16" x2="16" y2="32" stroke="#171816" strokeWidth="1" />
          <line x1="204" y1="204" x2="188" y2="204" stroke="#171816" strokeWidth="1" />
          <line x1="204" y1="204" x2="204" y2="188" stroke="#171816" strokeWidth="1" />

          {/* Split-A in deep ink on acid print plate, with warm paper route bar */}
          <path d="M40 182 L103 38 H134 L71 182 H40 Z" fill="#171816" />
          <path d="M113 38 H144 L186 182 H154 L113 38 Z" fill="#171816" />
          <path d="M68 124 H160 V148 H57 L68 124 Z" fill="#EAE7DD" />
        </svg>
        <span className="print-index">STAY HUMBLE // 06°S</span>
      </div>
      <figcaption className="print-caption">
        {locale === 'id' ? (
          <>
            BONGKAR. PAHAMI. RAKIT ULANG.
            <br />
            GAYA SANTAI, AMANAH TETAP DIPEGANG.
          </>
        ) : (
          <>
            BREAK IT. LEARN IT. BUILD IT RIGHT.
            <br />
            STAY CHEEKY. KEEP CLEAN HANDS.
          </>
        )}
      </figcaption>
    </figure>
  )
}
