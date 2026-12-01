'use client'

import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
  type FieldValue,
  type Firestore,
} from 'firebase/firestore'
import {
  cleanText,
  filterInquiries,
  generateEntityId,
  isValidEntityId,
  type AdminActor,
  type Inquiry,
  type InquiryNote,
  type InquiryNoteCreateInput,
  type InquiryQueryFilter,
  type InquiryUpdateInput,
  type ValidatedPublicInquiry,
} from '../../domain/operations'
import type {
  InquiryRepository,
  OperationsDataProvider,
  ProjectRepository,
} from '../../repository'
import {
  configureFirebaseAdapter,
  getFirebaseDb,
  handleFirestoreError,
  OperationType,
  testFirestoreConnection,
  type FirebaseAdapterConfig,
} from './client'
import {
  FIRESTORE_COLLECTIONS,
  mapFirestoreDocToInquiry,
  mapFirestoreDocToInquiryNote,
  mapInquiryNoteToFirestoreCreate,
  mapInquiryPatchToFirestoreUpdate,
  mapInquiryToFirestoreCreate,
} from './mappers'
import { FirebaseProjectRepository } from './project-repository'

/**
 * Firestore-backed implementation of the `InquiryRepository` CRUD interface.
 *
 * Collection mapping:
 * - Inquiry domain records  -> `inquiries/{inquiryId}`
 * - Private internal notes  -> `inquiries/{inquiryId}/notes/{noteId}`
 */
export class FirebaseInquiryRepository implements InquiryRepository {
  private readonly getDb: () => Firestore

  constructor(dbProvider: () => Firestore = getFirebaseDb) {
    this.getDb = dbProvider
  }

  private inquiryDocRef(inquiryId: string) {
    return doc(this.getDb(), FIRESTORE_COLLECTIONS.inquiries, inquiryId)
  }

  private notesCollectionRef(inquiryId: string) {
    return collection(
      this.getDb(),
      FIRESTORE_COLLECTIONS.inquiries,
      inquiryId,
      FIRESTORE_COLLECTIONS.inquiryNotes,
    )
  }

  private noteDocRef(inquiryId: string, noteId: string) {
    return doc(
      this.getDb(),
      FIRESTORE_COLLECTIONS.inquiries,
      inquiryId,
      FIRESTORE_COLLECTIONS.inquiryNotes,
      noteId,
    )
  }

  async create(input: ValidatedPublicInquiry): Promise<Inquiry> {
    if (!isValidEntityId(input.id)) {
      throw new Error(`Invalid inquiry id: ${input.id}`)
    }
    const path = `${FIRESTORE_COLLECTIONS.inquiries}/${input.id}`
    const payload = mapInquiryToFirestoreCreate<FieldValue>(input, serverTimestamp())
    try {
      await setDoc(this.inquiryDocRef(input.id), payload)
      const now = new Date().toISOString()
      return {
        ...input,
        status: 'new',
        priority: 'medium',
        assignedTo: '',
        createdAt: now,
        updatedAt: now,
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path)
    }
  }

  async createPublicInquiry(
    input: ValidatedPublicInquiry,
  ): Promise<{ id: string; referenceCode: string }> {
    const created = await this.create(input)
    return { id: created.id, referenceCode: created.referenceCode }
  }

  async getById(id: string): Promise<Inquiry | null> {
    if (!isValidEntityId(id)) return null
    const path = `${FIRESTORE_COLLECTIONS.inquiries}/${id}`
    try {
      const snap = await getDoc(this.inquiryDocRef(id))
      if (!snap.exists()) return null
      return mapFirestoreDocToInquiry(snap.id, snap.data() as Record<string, unknown>)
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, path)
    }
  }

  async list(filter?: InquiryQueryFilter): Promise<Inquiry[]> {
    const path = FIRESTORE_COLLECTIONS.inquiries
    try {
      const q = query(
        collection(this.getDb(), FIRESTORE_COLLECTIONS.inquiries),
        orderBy('createdAt', 'desc'),
      )
      const snap = await getDocs(q)
      const items = snap.docs.map((item) =>
        mapFirestoreDocToInquiry(item.id, item.data() as Record<string, unknown>),
      )
      return filter ? filterInquiries(items, filter) : items
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path)
    }
  }

  async listInquiries(filter?: InquiryQueryFilter): Promise<Inquiry[]> {
    return this.list(filter)
  }

  async update(id: string, patch: InquiryUpdateInput): Promise<void> {
    if (!isValidEntityId(id)) {
      throw new Error(`Invalid inquiry id: ${id}`)
    }
    const path = `${FIRESTORE_COLLECTIONS.inquiries}/${id}`
    const safePatch = mapInquiryPatchToFirestoreUpdate<FieldValue>(patch, serverTimestamp())
    try {
      await updateDoc(this.inquiryDocRef(id), safePatch)
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path)
    }
  }

  async updateInquiry(id: string, patch: InquiryUpdateInput): Promise<void> {
    await this.update(id, patch)
  }

  async archiveInquiry(id: string): Promise<void> {
    await this.update(id, { status: 'archived' })
  }

  async delete(id: string): Promise<void> {
    if (!isValidEntityId(id)) {
      throw new Error(`Invalid inquiry id: ${id}`)
    }
    const path = `${FIRESTORE_COLLECTIONS.inquiries}/${id}`
    try {
      const notesSnap = await getDocs(this.notesCollectionRef(id))
      if (notesSnap.empty) {
        await deleteDoc(this.inquiryDocRef(id))
        return
      }
      const batch = writeBatch(this.getDb())
      for (const noteDoc of notesSnap.docs) {
        batch.delete(noteDoc.ref)
      }
      batch.delete(this.inquiryDocRef(id))
      await batch.commit()
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path)
    }
  }

  async deleteInquiry(id: string): Promise<void> {
    await this.delete(id)
  }

  async listInquiryNotes(inquiryId: string): Promise<InquiryNote[]> {
    if (!isValidEntityId(inquiryId)) return []
    const path = `${FIRESTORE_COLLECTIONS.inquiries}/${inquiryId}/${FIRESTORE_COLLECTIONS.inquiryNotes}`
    try {
      const q = query(this.notesCollectionRef(inquiryId), orderBy('createdAt', 'desc'))
      const snap = await getDocs(q)
      return snap.docs.map((item) =>
        mapFirestoreDocToInquiryNote(
          item.id,
          inquiryId,
          item.data() as Record<string, unknown>,
        ),
      )
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path)
    }
  }

  async addInquiryNote(
    inquiryId: string,
    input: InquiryNoteCreateInput,
    actor: AdminActor,
  ): Promise<InquiryNote> {
    if (!isValidEntityId(inquiryId)) {
      throw new Error(`Invalid inquiry id: ${inquiryId}`)
    }
    const noteId = generateEntityId('note')
    const path = `${FIRESTORE_COLLECTIONS.inquiries}/${inquiryId}/${FIRESTORE_COLLECTIONS.inquiryNotes}/${noteId}`
    const content = cleanText(input.content, 2000)
    const dueDate = cleanText(input.dueDate, 32)
    const completed = Boolean(input.completed)
    const payload = mapInquiryNoteToFirestoreCreate<FieldValue>(
      inquiryId,
      { kind: input.kind, content, dueDate, completed },
      actor,
      serverTimestamp(),
    )
    try {
      await setDoc(this.noteDocRef(inquiryId, noteId), payload)
      const now = new Date().toISOString()
      return {
        id: noteId,
        inquiryId,
        kind: input.kind,
        content,
        dueDate,
        completed,
        authorUid: actor.uid,
        authorEmail: actor.email,
        createdAt: now,
        updatedAt: now,
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path)
    }
  }

  async toggleInquiryNoteComplete(
    inquiryId: string,
    noteId: string,
    completed: boolean,
  ): Promise<void> {
    if (!isValidEntityId(inquiryId) || !isValidEntityId(noteId)) {
      throw new Error('Invalid inquiry or note id.')
    }
    const path = `${FIRESTORE_COLLECTIONS.inquiries}/${inquiryId}/${FIRESTORE_COLLECTIONS.inquiryNotes}/${noteId}`
    try {
      await updateDoc(this.noteDocRef(inquiryId, noteId), {
        completed,
        updatedAt: serverTimestamp(),
      })
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path)
    }
  }

  async deleteInquiryNote(inquiryId: string, noteId: string): Promise<void> {
    if (!isValidEntityId(inquiryId) || !isValidEntityId(noteId)) {
      throw new Error('Invalid inquiry or note id.')
    }
    const path = `${FIRESTORE_COLLECTIONS.inquiries}/${inquiryId}/${FIRESTORE_COLLECTIONS.inquiryNotes}/${noteId}`
    try {
      await deleteDoc(this.noteDocRef(inquiryId, noteId))
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path)
    }
  }
}

export function createFirebaseInquiryRepository(
  config?: FirebaseAdapterConfig,
): InquiryRepository {
  if (config) {
    configureFirebaseAdapter(config)
  }
  if (typeof window !== 'undefined') {
    void testFirestoreConnection()
  }
  return new FirebaseInquiryRepository(getFirebaseDb)
}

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
export { FirebaseProjectRepository } from './project-repository'
