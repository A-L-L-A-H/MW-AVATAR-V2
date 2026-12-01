import { NextResponse } from 'next/server'
import { CALO_ALIASES } from '@/lib/calo-engine'
import { getActiveCaloMode } from '@/lib/calo-server'

export async function GET() {
  const mode = getActiveCaloMode()
  return NextResponse.json(
    {
      object: 'list',
      data: CALO_ALIASES.map((alias) => ({
        id: alias.id,
        object: 'model',
        created: 1764547200,
        owned_by: 'avatar-calo',
        meta: {
          title_id: alias.streetTitleId,
          title_en: alias.streetTitleEn,
          primary_upstream: alias.primaryUpstream,
          fallback_upstream: alias.fallbackUpstream,
        },
      })),
    },
    {
      headers: {
        'Cache-Control': 'no-store, max-age=0',
        'X-Calo-Mode': mode,
      },
    },
  )
}
