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
import type { InquiryRepository } from '../../repository'
import {
  getFirebaseDb,
  handleFirestoreError,
  OperationType,
} from './client'
import {
  FIRESTORE_COLLECTIONS,
  mapFirestoreDocToInquiry,
  mapFirestoreDocToInquiryNote,
  mapInquiryNoteToFirestoreCreate,
  mapInquiryPatchToFirestoreUpdate,
  mapInquiryToFirestoreCreate,
} from './mappers'

export class FirebaseInquiryRepository implements InquiryRepository {
  private readonly getDb: () => Firestore

  constructor(dbProvider: () => Firestore = getFirebaseDb) {
    this.getDb = dbProvider
  }

  async create(input: ValidatedPublicInquiry): Promise<Inquiry> {
    if (!isValidEntityId(input.id)) {
      throw new Error(`Invalid inquiry id: ${input.id}`)
    }
    const db = this.getDb()
    const path = `${FIRESTORE_COLLECTIONS.inquiries}/${input.id}`
    const payload = mapInquiryToFirestoreCreate<FieldValue>(input, serverTimestamp())
    try {
      await setDoc(doc(db, FIRESTORE_COLLECTIONS.inquiries, input.id), payload)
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
    const db = this.getDb()
    const path = `${FIRESTORE_COLLECTIONS.inquiries}/${id}`
    try {
      const snap = await getDoc(doc(db, FIRESTORE_COLLECTIONS.inquiries, id))
      if (!snap.exists()) return null
      return mapFirestoreDocToInquiry(snap.id, snap.data() as Record<string, unknown>)
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, path)
    }
  }

  async list(filter?: InquiryQueryFilter): Promise<Inquiry[]> {
    const db = this.getDb()
    const path = FIRESTORE_COLLECTIONS.inquiries
    try {
      const q = query(
        collection(db, FIRESTORE_COLLECTIONS.inquiries),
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
    const db = this.getDb()
    const path = `${FIRESTORE_COLLECTIONS.inquiries}/${id}`
    const safePatch = mapInquiryPatchToFirestoreUpdate<FieldValue>(patch, serverTimestamp())
    try {
      await updateDoc(doc(db, FIRESTORE_COLLECTIONS.inquiries, id), safePatch)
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
    const db = this.getDb()
    const path = `${FIRESTORE_COLLECTIONS.inquiries}/${id}`
    try {
      await deleteDoc(doc(db, FIRESTORE_COLLECTIONS.inquiries, id))
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path)
    }
  }

  async deleteInquiry(id: string): Promise<void> {
    await this.delete(id)
  }

  async listInquiryNotes(inquiryId: string): Promise<InquiryNote[]> {
    if (!isValidEntityId(inquiryId)) return []
    const db = this.getDb()
    const path = `${FIRESTORE_COLLECTIONS.inquiries}/${inquiryId}/${FIRESTORE_COLLECTIONS.inquiryNotes}`
    try {
      const q = query(
        collection(
          db,
          FIRESTORE_COLLECTIONS.inquiries,
          inquiryId,
          FIRESTORE_COLLECTIONS.inquiryNotes,
        ),
        orderBy('createdAt', 'desc'),
      )
      const snap = await getDocs(q)
      return snap.docs.map((item) =>
        mapFirestoreDocToInquiryNote(item.id, inquiryId, item.data() as Record<string, unknown>),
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
    const db = this.getDb()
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
      await setDoc(
        doc(
          db,
          FIRESTORE_COLLECTIONS.inquiries,
          inquiryId,
          FIRESTORE_COLLECTIONS.inquiryNotes,
          noteId,
        ),
        payload,
      )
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
    const db = this.getDb()
    const path = `${FIRESTORE_COLLECTIONS.inquiries}/${inquiryId}/${FIRESTORE_COLLECTIONS.inquiryNotes}/${noteId}`
    try {
      await updateDoc(
        doc(
          db,
          FIRESTORE_COLLECTIONS.inquiries,
          inquiryId,
          FIRESTORE_COLLECTIONS.inquiryNotes,
          noteId,
        ),
        {
          completed,
          updatedAt: serverTimestamp(),
        },
      )
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path)
    }
  }

  async deleteInquiryNote(inquiryId: string, noteId: string): Promise<void> {
    if (!isValidEntityId(inquiryId) || !isValidEntityId(noteId)) {
      throw new Error('Invalid inquiry or note id.')
    }
    const db = this.getDb()
    const path = `${FIRESTORE_COLLECTIONS.inquiries}/${inquiryId}/${FIRESTORE_COLLECTIONS.inquiryNotes}/${noteId}`
    try {
      await deleteDoc(
        doc(
          db,
          FIRESTORE_COLLECTIONS.inquiries,
          inquiryId,
          FIRESTORE_COLLECTIONS.inquiryNotes,
          noteId,
        ),
      )
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path)
    }
  }
}
