'use client'

import { FirebaseOperationsAdapter } from '@/lib/adapters/firebase/repository'
import { InMemoryOperationsAdapter } from '@/lib/repositories/memory-adapter'
import type { DatabaseProviderName, OperationsDataProvider } from '@/lib/repositories/interfaces'

let singletonProvider: OperationsDataProvider | null = null

export function getOperationsProvider(): OperationsDataProvider {
  if (singletonProvider) return singletonProvider
  const selected = (process.env.NEXT_PUBLIC_DB_PROVIDER ?? 'firebase').toLowerCase() as DatabaseProviderName
  if (selected === 'memory') {
    singletonProvider = new InMemoryOperationsAdapter()
  } else {
    singletonProvider = new FirebaseOperationsAdapter()
  }
  return singletonProvider
}
