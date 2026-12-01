import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'

export default function NotFound() {
  return (
    <main className="not-found-page">
      <div className="section-kicker">
        <span>ERROR / 404 — DEAD ROUTE</span>
        <span>UTC+7 // 06°S</span>
      </div>

      <div className="not-found-grid">
        <div className="not-found-copy">
          <span className="mono-label">STATUS 404 / HALAMAN NGGAK KETEMU</span>
          <h1>
            RUTE BUNTU.
            <br />
            YANG NYASAR
            <br />
            <em className="split-highlight">JANGAN BAPER.</em>
          </h1>
          <p>
            Halaman yang dicari lagi nggak ada di rak — entah salah ketik URL atau memang belum kami bangun.
            <br />
            <span className="not-found-en">
              Dead link or unexplored route. No drama — pick a real door back to the workshop.
            </span>
          </p>
          <div className="not-found-actions">
            <Link className="button button-dark" href="/id">
              Balik ke Beranda (ID)
              <ArrowUpRight size={16} />
            </Link>
            <Link className="text-link" href="/en">
              Back to Home (EN)
              <ArrowUpRight size={15} />
            </Link>
            <Link className="text-link" href="/id/products/radar">
              Buka RADAR
              <ArrowUpRight size={15} />
            </Link>
          </div>
        </div>

        <figure className="split-monolith" aria-hidden="true">
          <div className="split-monolith-head">
            <span>ERR—404</span>
            <span>NO SIGNAL</span>
          </div>
          <div className="split-monolith-frame">
            <svg viewBox="0 0 220 220" fill="none">
              <line x1="20" y1="186" x2="200" y2="186" stroke="currentColor" strokeOpacity="0.16" strokeWidth="1" />
              <line x1="20" y1="34" x2="200" y2="34" stroke="currentColor" strokeOpacity="0.16" strokeWidth="1" />
              <path d="M36 186 L104 34 H136 L68 186 H36 Z" fill="currentColor" opacity="0.35" />
              <path d="M114 34 H148 L194 186 H160 L114 34 Z" fill="currentColor" opacity="0.35" />
              <path d="M68 126 H166 V154 H56 L68 126 Z" fill="#E04A26" />
            </svg>
          </div>
          <figcaption className="split-monolith-foot">
            <span>NIAT LURUS / RUTE SALAH</span>
            <span>22° SPLIT</span>
          </figcaption>
        </figure>
      </div>
    </main>
  )
}
