'use client'

import { useState } from 'react'
import { motion } from 'motion/react'
import type { Locale } from '@/lib/i18n'

const MONOLITH_STAMPS = {
  id: ['MERAH NYALI · PERAK NIAT', 'NAKAL GAYA · ADEM HATI', 'SANTAI · TAPI KELAR'],
  en: ['RED NERVE · PEARL INTENT', 'ROGUE STYLE · CLEAN HEART', 'CHILL · STILL SHIPS'],
} as const

/**
 * Interactive Sang Saka Merah + Perak Kapur Split-A specimen plate for the Home hero.
 * Top half: Indonesian Flag Crimson (#CE1126). Bottom half: Warm Pearl-Silver (#E6E2D8)
 * reflecting Putih with sculptural paper presence. Click to stamp workshop mottos.
 */
export function SplitAMonolith({ locale }: { locale: Locale }) {
  const [stampIdx, setStampIdx] = useState(0)
  const [kicks, setKicks] = useState(0)
  const stamps = MONOLITH_STAMPS[locale]

  function handleKick() {
    setStampIdx((prev) => (prev + 1) % stamps.length)
    setKicks((prev) => prev + 1)
  }

  return (
    <motion.figure
      className="split-monolith"
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay: 0.14, ease: [0.16, 1, 0.3, 1] }}
      aria-label={
        locale === 'id'
          ? 'Pelat geometri Split-A Merah dan Perak Kapur AVATAR'
          : 'AVATAR Merah and Pearl-Silver Split-A identity plate'
      }
    >
      <div className="split-monolith-head">
        <span>06°S · WIB</span>
        <span>MERAH / PERAK</span>
      </div>
      <motion.button
        type="button"
        className="split-monolith-trigger"
        onClick={handleKick}
        whileHover="hover"
        whileTap={{ scale: 0.985 }}
        aria-label={
          locale === 'id'
            ? 'Klik pelat Split-A untuk mengganti cap motto AVATAR'
            : 'Click Split-A plate to cycle AVATAR workshop motto'
        }
      >
        <motion.div
          key={kicks}
          className="split-monolith-frame"
          initial={kicks > 0 ? { scale: 0.97, rotate: -1.2 } : false}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: 'spring', stiffness: 460, damping: 24 }}
        >
          <svg viewBox="0 0 220 220" fill="none" role="img" aria-hidden="true">
            <defs>
              <clipPath id="mp-top-half">
                <rect x="0" y="0" width="220" height="110" />
              </clipPath>
              <clipPath id="mp-bottom-half">
                <rect x="0" y="110" width="220" height="110" />
              </clipPath>
            </defs>

            {/* Top half: Sang Saka Merah; Bottom half: Warm Perak Kapur (reflecting Putih) */}
            <rect x="0" y="0" width="220" height="110" fill="#CE1126" />
            <rect x="0" y="110" width="220" height="110" fill="#E6E2D8" />
            <line x1="0" y1="110" x2="220" y2="110" stroke="#111214" strokeOpacity="0.22" strokeWidth="1" />

            {/* Architectural datum guides */}
            <line x1="18" y1="34" x2="202" y2="34" stroke="#F4F1EA" strokeOpacity="0.3" strokeWidth="1" />
            <line x1="18" y1="186" x2="202" y2="186" stroke="#111214" strokeOpacity="0.2" strokeWidth="1" />
            <line x1="110" y1="14" x2="110" y2="110" stroke="#F4F1EA" strokeOpacity="0.24" strokeDasharray="3 4" strokeWidth="1" />
            <line x1="110" y1="110" x2="110" y2="206" stroke="#111214" strokeOpacity="0.18" strokeDasharray="3 4" strokeWidth="1" />

            {/* Upper Split-A on Merah field (Warm Pearl-Chalk) */}
            <g clipPath="url(#mp-top-half)">
              <path d="M36 186 L104 34 H136 L68 186 H36 Z" fill="#F4F1EA" />
              <path d="M114 34 H148 L194 186 H160 L114 34 Z" fill="#F4F1EA" />
            </g>

            {/* Lower Split-A on Perak Kapur field (Deep Obsidian Ink) */}
            <g clipPath="url(#mp-bottom-half)">
              <path d="M36 186 L104 34 H136 L68 186 H36 Z" fill="#111214" />
              <path d="M114 34 H148 L194 186 H160 L114 34 Z" fill="#111214" />
            </g>

            {/* Signature 22deg kinetic bolt crossbar */}
            <motion.g
              variants={{ hover: { x: 6 } }}
              transition={{ type: 'spring', stiffness: 420, damping: 24 }}
            >
              <path d="M68 128 H166 V154 H56 L68 128 Z" fill="#CE1126" />
            </motion.g>
            <rect x="174" y="176" width="10" height="10" fill="#CE1126" />
          </svg>
        </motion.div>
      </motion.button>
      <figcaption className="split-monolith-foot">
        <span>{stamps[stampIdx]}</span>
        <span>22° SPLIT</span>
      </figcaption>
    </motion.figure>
  )
}

/**
 * Swiss-punk editorial schematic for RADAR in Obsidian, Perak Kapur, and Merah Bendera.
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
          ? 'Skema cara kerja RADAR tanpa mengintip privasi'
          : 'RADAR privacy-respecting network map schematic'
      }
    >
      <div className="schematic-bar">
        <span>RADAR · FILE 001</span>
        <span>{locale === 'id' ? 'TAU POLANYA · NGGAK KEPO ISINYA' : 'READS PATTERNS · NEVER SNOOPS'}</span>
      </div>

      <div className="schematic-canvas">
        <svg viewBox="0 0 460 250" fill="none" role="img" aria-hidden="true">
          <line x1="20" y1="42" x2="440" y2="42" stroke="#ECE8DF" strokeOpacity="0.12" strokeWidth="1" />
          <line x1="20" y1="125" x2="440" y2="125" stroke="#ECE8DF" strokeOpacity="0.2" strokeWidth="1" />
          <line x1="20" y1="208" x2="440" y2="208" stroke="#ECE8DF" strokeOpacity="0.12" strokeWidth="1" />

          {/* Split-A 22-degree structural diagonals */}
          <line x1="158" y1="18" x2="94" y2="232" stroke="#ECE8DF" strokeOpacity="0.24" strokeWidth="1" />
          <line x1="286" y1="18" x2="350" y2="232" stroke="#ECE8DF" strokeOpacity="0.24" strokeWidth="1" />
          <rect x="114" y="121" width="232" height="8" fill="#CE1126" />

          {/* Left: Router edge node */}
          <rect x="26" y="96" width="84" height="58" stroke="#ECE8DF" strokeOpacity="0.45" strokeWidth="1" fill="#111214" />
          <rect x="26" y="96" width="84" height="14" fill="#CE1126" />
          <text x="34" y="106" fill="#FFFFFF" fontSize="7.5" fontWeight="600" fontFamily="IBM Plex Mono, monospace" letterSpacing="0.06em">
            ROUTER LO
          </text>
          <text x="34" y="126" fill="#ECE8DF" fontSize="9" fontFamily="IBM Plex Mono, monospace">
            MIKROTIK
          </text>
          <text x="34" y="142" fill="#B5B7BD" fontSize="7.5" fontFamily="IBM Plex Mono, monospace">
            LAN → WAN
          </text>

          {/* Center: Observable clues vs private boundary */}
          <rect x="168" y="54" width="124" height="44" stroke="#ECE8DF" strokeOpacity="0.34" strokeWidth="1" fill="#18191D" />
          <text x="178" y="72" fill="#ECE8DF" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">
            DNS / SNI / DHCP
          </text>
          <text x="178" y="88" fill="#B5B7BD" fontSize="7.5" fontFamily="IBM Plex Mono, monospace">
            JEJAK TERBUKA
          </text>

          <rect x="168" y="152" width="124" height="44" stroke="#FF4D5E" strokeOpacity="0.9" strokeWidth="1" fill="#18191D" />
          <text x="178" y="170" fill="#FF5A6A" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">
            CHAT &amp; HTTPS
          </text>
          <text x="178" y="186" fill="#ECE8DF" fontSize="7.5" fontFamily="IBM Plex Mono, monospace">
            HARAM DIBONGKAR
          </text>

          {/* Connector ticks */}
          <line x1="230" y1="98" x2="230" y2="121" stroke="#ECE8DF" strokeWidth="1.5" />
          <line x1="230" y1="129" x2="230" y2="152" stroke="#FF4D5E" strokeDasharray="2 3" strokeWidth="1" />

          {/* Right: Local Go engine outputs */}
          <rect x="350" y="62" width="88" height="126" stroke="#ECE8DF" strokeOpacity="0.45" strokeWidth="1" fill="#111214" />
          <rect x="350" y="62" width="88" height="16" fill="#E6E2D8" />
          <text x="358" y="73" fill="#111214" fontSize="7.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
            RADAR GO
          </text>
          <text x="358" y="96" fill="#ECE8DF" fontSize="8" fontFamily="IBM Plex Mono, monospace">
            01 SIAPA AKTIF
          </text>
          <line x1="358" y1="106" x2="430" y2="106" stroke="#ECE8DF" strokeOpacity="0.16" />
          <text x="358" y="122" fill="#ECE8DF" fontSize="8" fontFamily="IBM Plex Mono, monospace">
            02 KE MANA AJA
          </text>
          <line x1="358" y1="132" x2="430" y2="132" stroke="#ECE8DF" strokeOpacity="0.16" />
          <text x="358" y="148" fill="#ECE8DF" fontSize="8" fontFamily="IBM Plex Mono, monospace">
            03 SEDOT KUOTA
          </text>
          <line x1="358" y1="158" x2="430" y2="158" stroke="#ECE8DF" strokeOpacity="0.16" />
          <text x="358" y="174" fill="#FF5A6A" fontSize="8" fontWeight="600" fontFamily="IBM Plex Mono, monospace">
            04 LAPORAN
          </text>
        </svg>
      </div>

      <figcaption className="schematic-foot">
        <span>{locale === 'id' ? 'INTERNET LO NGGAK SEPOLOS ITU.' : 'YOUR INTERNET IS NOT THAT INNOCENT.'}</span>
        <span>LOKAL · 06°S</span>
      </figcaption>
    </figure>
  )
}

/**
 * Merah + Perak Kapur print-sheet Split-A graphic for the Home Workshop section.
 */
export function WorkshopPlate({ locale }: { locale: Locale }) {
  return (
    <figure className="workshop-print">
      <div className="print-crop" aria-hidden="true">
        <span className="print-serial">MEJA OPREK · 01</span>
        <svg viewBox="0 0 220 220" fill="none">
          <defs>
            <clipPath id="wp-top-half">
              <rect x="0" y="0" width="220" height="110" />
            </clipPath>
            <clipPath id="wp-bottom-half">
              <rect x="0" y="110" width="220" height="110" />
            </clipPath>
          </defs>

          <line x1="16" y1="16" x2="32" y2="16" stroke="#F4F1EA" strokeWidth="1.2" />
          <line x1="16" y1="16" x2="16" y2="32" stroke="#F4F1EA" strokeWidth="1.2" />
          <line x1="204" y1="204" x2="188" y2="204" stroke="#111214" strokeWidth="1.2" />
          <line x1="204" y1="204" x2="204" y2="188" stroke="#111214" strokeWidth="1.2" />

          <g clipPath="url(#wp-top-half)">
            <path d="M40 182 L103 38 H134 L71 182 H40 Z" fill="#F4F1EA" />
            <path d="M113 38 H144 L186 182 H154 L113 38 Z" fill="#F4F1EA" />
          </g>
          <g clipPath="url(#wp-bottom-half)">
            <path d="M40 182 L103 38 H134 L71 182 H40 Z" fill="#111214" />
            <path d="M113 38 H144 L186 182 H154 L113 38 Z" fill="#111214" />
          </g>
          <path d="M68 124 H160 V148 H57 L68 124 Z" fill="#CE1126" />
        </svg>
        <span className="print-index">06°S · WIB</span>
      </div>
      <figcaption className="print-caption">
        {locale === 'id' ? (
          <>
            BONGKAR. PAHAMI. BERESIN.
            <br />
            NAKAL DI GAYA, ADEM DI HATI.
          </>
        ) : (
          <>
            BREAK IT. OWN IT. SHIP IT.
            <br />
            CHEEKY OUTSIDE, CLEAN INSIDE.
          </>
        )}
      </figcaption>
    </figure>
  )
}

/**
 * Custom AVATAR 22-degree schematic showing how E-ISP sits on top of RADAR:
 * MikroTik POP Routers -> RADAR Reader -> E-ISP Portable Billing + QRIS -> Execute Anytime.
 */
export function EispSchematic({ locale, large = false }: { locale: Locale; large?: boolean }) {
  const isId = locale === 'id'
  return (
    <figure
      className={`radar-schematic ${large ? 'radar-schematic-large' : ''}`}
      aria-label={
        isId
          ? 'Skema arsitektur portabel E-ISP yang bekerja di atas RADAR'
          : 'Portable E-ISP architecture schematic powered by RADAR'
      }
    >
      <div className="schematic-bar">
        <span>E-ISP · FILE 002</span>
        <span>{isId ? 'BUTUH RADAR · PORTABEL' : 'REQUIRES RADAR · PORTABLE'}</span>
      </div>
      <div className="schematic-canvas">
        <svg viewBox="0 0 640 310" fill="none" aria-hidden="true">
          <line x1="16" y1="155" x2="624" y2="155" stroke="#ECE8DF" strokeOpacity="0.1" />
          <line x1="210" y1="22" x2="210" y2="288" stroke="#ECE8DF" strokeOpacity="0.08" />
          <line x1="428" y1="22" x2="428" y2="288" stroke="#ECE8DF" strokeOpacity="0.08" />

          {/* Column 1: Multi-Router MikroTik POPs */}
          <rect x="24" y="54" width="154" height="58" stroke="#ECE8DF" strokeOpacity="0.65" />
          <text x="38" y="78" fill="#ECE8DF" fontFamily="var(--mono)" fontSize="11" fontWeight="600">
            POP-UTARA · RB4011
          </text>
          <text x="38" y="98" fill="#B5B2A8" fontFamily="var(--mono)" fontSize="10">
            PPPoE / DHCP / QUEUE
          </text>

          <rect x="24" y="128" width="154" height="58" stroke="#ECE8DF" strokeOpacity="0.5" />
          <text x="38" y="152" fill="#ECE8DF" fontFamily="var(--mono)" fontSize="11" fontWeight="600">
            POP-SELATAN · hAP
          </text>
          <text x="38" y="172" fill="#B5B2A8" fontFamily="var(--mono)" fontSize="10">
            HOTSPOT / HYBRID
          </text>

          <rect x="24" y="202" width="154" height="56" stroke="#CE1126" strokeOpacity="0.85" />
          <text x="38" y="226" fill="#FF5A6A" fontFamily="var(--mono)" fontSize="10" fontWeight="600">
            {isId ? 'RADAR (MATA ROUTER)' : 'RADAR (ROUTER EYES)'}
          </text>
          <text x="38" y="244" fill="#ECE8DF" fontFamily="var(--mono)" fontSize="10">
            {isId ? 'BACA KLIEN OTOMATIS' : 'AUTO-READS CLIENTS'}
          </text>

          {/* Feed arrows into E-ISP Core */}
          <path d="M178 83 H210 V132 H234" stroke="#ECE8DF" strokeWidth="1.5" />
          <path d="M178 157 H234" stroke="#ECE8DF" strokeWidth="1.5" />
          <path d="M178 230 H210 V178 H234" stroke="#CE1126" strokeWidth="1.8" />
          <polygon points="234,152 246,157 234,162" fill="#CE1126" />

          {/* Column 2: E-ISP Portable Kasir Core */}
          <rect x="246" y="64" width="168" height="186" fill="#18191D" stroke="#ECE8DF" strokeWidth="1.5" />
          <rect x="246" y="64" width="168" height="32" fill="#CE1126" />
          <text x="260" y="84" fill="#FFFFFF" fontFamily="var(--mono)" fontSize="11" fontWeight="700">
            E-ISP PORTABLE GO
          </text>
          <text x="260" y="122" fill="#ECE8DF" fontFamily="var(--mono)" fontSize="10.5">
            {isId ? '01 TARIK PELANGGAN' : '01 SYNC SUBSCRIBERS'}
          </text>
          <text x="260" y="148" fill="#ECE8DF" fontFamily="var(--mono)" fontSize="10.5">
            {isId ? '02 TAGIHAN BULANAN' : '02 MONTHLY INVOICES'}
          </text>
          <text x="260" y="174" fill="#FF5A6A" fontFamily="var(--mono)" fontSize="10.5" fontWeight="600">
            {isId ? '03 KASIR QRIS EMVCo' : '03 EMVCo QRIS PAY'}
          </text>
          <text x="260" y="200" fill="#ECE8DF" fontFamily="var(--mono)" fontSize="10.5">
            {isId ? '04 STRUK WA BERADAB' : '04 POLITE WA RECEIPT'}
          </text>
          <text x="260" y="232" fill="#B5B2A8" fontFamily="var(--mono)" fontSize="9.5">
            JSON LEDGER · NO VPS
          </text>

          {/* 22-degree Split-A Execution Slash to Column 3 */}
          <path d="M414 157 H452" stroke="#CE1126" strokeWidth="2.2" />
          <polygon points="452,151 464,157 452,163" fill="#CE1126" />

          {/* Column 3: Execute Anytime Output */}
          <rect x="464" y="64" width="152" height="84" fill="#ECE8DF" />
          <text x="478" y="88" fill="#CE1126" fontFamily="var(--mono)" fontSize="10.5" fontWeight="700">
            {isId ? 'QRIS LUNAS' : 'QRIS SETTLED'}
          </text>
          <text x="478" y="110" fill="#111214" fontFamily="var(--mono)" fontSize="11" fontWeight="700">
            {isId ? 'AUTO-BUKA JALUR' : 'AUTO-UNISOLATE'}
          </text>
          <text x="478" y="130" fill="#4A4C52" fontFamily="var(--mono)" fontSize="9.5">
            /ppp secret set ...
          </text>

          <rect x="464" y="166" width="152" height="84" stroke="#CE1126" strokeWidth="1.5" />
          <text x="478" y="190" fill="#FF5A6A" fontFamily="var(--mono)" fontSize="10.5" fontWeight="700">
            {isId ? 'EKSEKUSI KAPAN SAJA' : 'EXECUTE ANYTIME'}
          </text>
          <text x="478" y="212" fill="#ECE8DF" fontFamily="var(--mono)" fontSize="10">
            {isId ? 'ISOLIR HALUS / .RSC' : 'HUMANE ISOLIR / .RSC'}
          </text>
          <text x="478" y="232" fill="#B5B2A8" fontFamily="var(--mono)" fontSize="9.5">
            {isId ? 'JALAN DI LAPTOP / STB' : 'LAPTOP / MINI PC / STB'}
          </text>
        </svg>
      </div>
      <div className="schematic-foot">
        <span>
          {isId ? 'COLOK LAPTOP · BACA ROUTER · TAGIHAN BERES.' : 'PLUG IN · READ ROUTERS · COLLECT CLEAN.'}
        </span>
        <span>06°S · MERAH / PERAK</span>
      </div>
    </figure>
  )
}

/**
 * Custom AVATAR 22-degree schematic showing how CALO routes one public guest key
 * through a zero-dependency Go gateway (RPM/Daily limiter + auto-failover) into 5 tongkrongan aliases.
 */
export function CaloSchematic({ locale, large = false }: { locale: Locale; large?: boolean }) {
  const isId = locale === 'id'
  return (
    <figure
      className={`radar-schematic ${large ? 'radar-schematic-large' : ''}`}
      aria-label={
        isId
          ? 'Skema arsitektur gerbang AI publik AVATAR CALO dengan lima alias model dan failover otomatis'
          : 'AVATAR CALO public AI gateway schematic showing five model aliases and automatic failover'
      }
    >
      <div className="schematic-bar">
        <span>CALO · FILE 003</span>
        <span>{isId ? 'GERBANG AI PUBLIK · GRATIS ADA JATAH' : 'PUBLIC AI GATEWAY · FAIR FREE QUOTA'}</span>
      </div>
      <div className="schematic-canvas">
        <svg viewBox="0 0 640 310" fill="none" aria-hidden="true">
          <line x1="16" y1="155" x2="624" y2="155" stroke="#ECE8DF" strokeOpacity="0.1" />
          <line x1="204" y1="22" x2="204" y2="288" stroke="#ECE8DF" strokeOpacity="0.08" />
          <line x1="432" y1="22" x2="432" y2="288" stroke="#ECE8DF" strokeOpacity="0.08" />

          {/* Column 1: Public Caller & Guest Key */}
          <rect x="24" y="64" width="152" height="76" stroke="#ECE8DF" strokeOpacity="0.65" fill="#111214" />
          <rect x="24" y="64" width="152" height="22" fill="#E6E2D8" />
          <text x="36" y="79" fill="#111214" fontFamily="var(--mono)" fontSize="10" fontWeight="700">
            {isId ? '1 KUNCI TAMU' : '1 GUEST KEY'}
          </text>
          <text x="36" y="106" fill="#ECE8DF" fontFamily="var(--mono)" fontSize="10">
            calo-guest-xxxx
          </text>
          <text x="36" y="126" fill="#B5B2A8" fontFamily="var(--mono)" fontSize="9.5">
            OPENAI SDK / cURL
          </text>

          <rect x="24" y="166" width="152" height="76" stroke="#CE1126" strokeOpacity="0.85" fill="#111214" />
          <text x="36" y="190" fill="#FF5A6A" fontFamily="var(--mono)" fontSize="10" fontWeight="700">
            {isId ? 'JATAH ADIL PUBLIK' : 'FAIR PUBLIC CAP'}
          </text>
          <text x="36" y="210" fill="#ECE8DF" fontFamily="var(--mono)" fontSize="10.5">
            6 RPM · 30 / DAY
          </text>
          <text x="36" y="228" fill="#B5B2A8" fontFamily="var(--mono)" fontSize="9">
            {isId ? '429 + RETRY-AFTER' : '429 + RETRY-AFTER'}
          </text>

          {/* Feed arrows into CALO Go Gateway */}
          <path d="M176 102 H204 V142 H228" stroke="#ECE8DF" strokeWidth="1.5" />
          <path d="M176 204 H204 V168 H228" stroke="#CE1126" strokeWidth="1.8" />
          <polygon points="228,150 240,155 228,160" fill="#CE1126" />

          {/* Column 2: CALO Go Router Core */}
          <rect x="240" y="54" width="174" height="202" fill="#18191D" stroke="#ECE8DF" strokeWidth="1.5" />
          <rect x="240" y="54" width="174" height="32" fill="#CE1126" />
          <text x="254" y="74" fill="#FFFFFF" fontFamily="var(--mono)" fontSize="11" fontWeight="700">
            CALO GO GATEWAY
          </text>
          <text x="254" y="112" fill="#ECE8DF" fontFamily="var(--mono)" fontSize="10">
            {isId ? '01 CEK JATAH SLIDING' : '01 SLIDING RATE LIMIT'}
          </text>
          <text x="254" y="138" fill="#ECE8DF" fontFamily="var(--mono)" fontSize="10">
            {isId ? '02 PETA ALIAS NAKAL' : '02 ALIAS ROUTING MAP'}
          </text>
          <text x="254" y="164" fill="#FF5A6A" fontFamily="var(--mono)" fontSize="10" fontWeight="700">
            {isId ? '03 AUTO-FAILOVER LANE' : '03 AUTO-FAILOVER LANE'}
          </text>
          <text x="254" y="190" fill="#ECE8DF" fontFamily="var(--mono)" fontSize="10">
            {isId ? '04 HEADER TRANSPARAN' : '04 TRANSPARENT TRACE'}
          </text>
          <text x="254" y="236" fill="#B5B2A8" fontFamily="var(--mono)" fontSize="9.5">
            /api/calo/v1 · ZERO DEPS
          </text>

          {/* 22-deg execution slash into 5 aliases */}
          <path d="M414 155 H448" stroke="#CE1126" strokeWidth="2.2" />
          <polygon points="448,149 460,155 448,161" fill="#CE1126" />

          {/* Column 3: 5 Absurd Tongkrongan Aliases */}
          <rect x="460" y="38" width="156" height="40" fill="#111214" stroke="#ECE8DF" strokeOpacity="0.45" />
          <text x="472" y="56" fill="#ECE8DF" fontFamily="var(--mono)" fontSize="10.5" fontWeight="700">
            01 calo-kilat
          </text>
          <text x="472" y="70" fill="#B5B2A8" fontFamily="var(--mono)" fontSize="8.5">
            flash-lite → hydrogen
          </text>

          <rect x="460" y="86" width="156" height="40" fill="#111214" stroke="#ECE8DF" strokeOpacity="0.45" />
          <text x="472" y="104" fill="#ECE8DF" fontFamily="var(--mono)" fontSize="10.5" fontWeight="700">
            02 joki-naskah
          </text>
          <text x="472" y="118" fill="#B5B2A8" fontFamily="var(--mono)" fontSize="8.5">
            anti-robot copywriter
          </text>

          <rect x="460" y="134" width="156" height="40" fill="#111214" stroke="#ECE8DF" strokeOpacity="0.45" />
          <text x="472" y="152" fill="#ECE8DF" fontFamily="var(--mono)" fontSize="10.5" fontWeight="700">
            03 dukun-kode
          </text>
          <text x="472" y="166" fill="#B5B2A8" fontFamily="var(--mono)" fontSize="8.5">
            2 AM bug exorcist
          </text>

          <rect x="460" y="182" width="156" height="40" fill="#111214" stroke="#ECE8DF" strokeOpacity="0.45" />
          <text x="472" y="200" fill="#ECE8DF" fontFamily="var(--mono)" fontSize="10.5" fontWeight="700">
            04 adem-adab
          </text>
          <text x="472" y="214" fill="#B5B2A8" fontFamily="var(--mono)" fontSize="8.5">
            calm manners guard
          </text>

          <rect x="460" y="230" width="156" height="44" fill="#ECE8DF" stroke="#CE1126" strokeWidth="1.5" />
          <text x="472" y="248" fill="#CE1126" fontFamily="var(--mono)" fontSize="10.5" fontWeight="700">
            05 penipu-halu
          </text>
          <text x="472" y="264" fill="#111214" fontFamily="var(--mono)" fontSize="8.5" fontWeight="600">
            {isId ? 'SATIRE DETEKTOR NGIBUL' : 'BS & HYPE DETECTOR'}
          </text>
        </svg>
      </div>
      <div className="schematic-foot">
        <span>
          {isId ? 'NAMA BOLEH NAKAL · ROUTING TETAP LURUS.' : 'CHEEKY ALIASES · HONEST ROUTING.'}
        </span>
        <span>06°S · MERAH / PERAK</span>
      </div>
    </figure>
  )
}


