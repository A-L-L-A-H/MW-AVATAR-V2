'use client'

import type {
  InquiryRepository,
  OperationsDataProvider,
  ProjectRepository,
} from '../../repository'
import {
  configureFirebaseAdapter,
  getFirebaseDb,
  testFirestoreConnection,
  type FirebaseAdapterConfig,
} from './client'
import { FirebaseInquiryRepository } from './inquiry-repository'
import { FirebaseProjectRepository } from './project-repository'

export class FirebaseOperationsAdapter implements OperationsDataProvider {
  readonly providerName = 'firebase' as const
  readonly inquiries: InquiryRepository
  readonly projects: ProjectRepository

  constructor(config?: FirebaseAdapterConfig) {
    if (config) {
      configureFirebaseAdapter(config)
    }
    this.inquiries = new FirebaseInquiryRepository(getFirebaseDb)
    this.projects = new FirebaseProjectRepository(getFirebaseDb)
    if (typeof window !== 'undefined') {
      void testFirestoreConnection()
    }
  }
}

export * from './client'
export * from './mappers'
export { FirebaseInquiryRepository } from './inquiry-repository'
export { FirebaseProjectRepository } from './project-repository'
