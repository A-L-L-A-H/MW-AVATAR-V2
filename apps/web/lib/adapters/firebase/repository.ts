'use client'

import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  type FieldValue,
} from 'firebase/firestore'
import {
  cleanText,
  generateEntityId,
  generateProjectCode,
  validateProjectCreateInput,
  validateTaskCreateInput,
  type AdminActor,
  type Inquiry,
  type InquiryNote,
  type InquiryNoteCreateInput,
  type InquiryUpdateInput,
  type Project,
  type ProjectActivity,
  type ProjectCreateInput,
  type ProjectTask,
  type ProjectTaskCreateInput,
  type ProjectTaskUpdateInput,
  type ProjectUpdateInput,
  type ValidatedPublicInquiry,
} from '@/lib/domain/operations'
import type { OperationsDataProvider } from '@/lib/repositories/interfaces'
import {
  getFirebaseDb,
  handleFirestoreError,
  OperationType,
  testFirestoreConnection,
} from '@/lib/adapters/firebase/client'

function timestampToIso(value: unknown): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString()
  }
  if (value && typeof value === 'object' && 'toDate' in value && typeof (value as { toDate: () => Date }).toDate === 'function') {
    return (value as { toDate: () => Date }).toDate().toISOString()
  }
  if (typeof value === 'string') return value
  return new Date().toISOString()
}

export class FirebaseOperationsAdapter implements OperationsDataProvider {
  readonly providerName = 'firebase' as const

  constructor() {
    if (typeof window !== 'undefined') {
      void testFirestoreConnection()
    }
  }

  readonly inquiries = {
    createPublicInquiry: async (input: ValidatedPublicInquiry) => {
      const db = getFirebaseDb()
      const path = `inquiries/${input.id}`
      try {
        await setDoc(doc(db, 'inquiries', input.id), {
          referenceCode: input.referenceCode,
          name: input.name,
          email: input.email,
          organization: input.organization,
          category: input.category,
          topic: input.topic,
          projectScope: input.projectScope,
          budgetRange: input.budgetRange,
          timeline: input.timeline,
          message: input.message,
          locale: input.locale,
          status: 'new',
          priority: 'medium',
          assignedTo: '',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
        return { id: input.id, referenceCode: input.referenceCode }
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path)
      }
    },

    listInquiries: async (): Promise<Inquiry[]> => {
      const db = getFirebaseDb()
      const path = 'inquiries'
      try {
        const q = query(collection(db, 'inquiries'), orderBy('createdAt', 'desc'))
        const snap = await getDocs(q)
        return snap.docs.map((item) => {
          const d = item.data()
          return {
            id: item.id,
            referenceCode: String(d.referenceCode ?? ''),
            name: String(d.name ?? ''),
            email: String(d.email ?? ''),
            organization: String(d.organization ?? ''),
            category: d.category,
            topic: String(d.topic ?? ''),
            projectScope: String(d.projectScope ?? ''),
            budgetRange: String(d.budgetRange ?? ''),
            timeline: String(d.timeline ?? ''),
            message: String(d.message ?? ''),
            locale: d.locale === 'id' ? 'id' : 'en',
            status: d.status,
            priority: d.priority,
            assignedTo: String(d.assignedTo ?? ''),
            createdAt: timestampToIso(d.createdAt),
            updatedAt: timestampToIso(d.updatedAt),
          } as Inquiry
        })
      } catch (error) {
        handleFirestoreError(error, OperationType.LIST, path)
      }
    },

    updateInquiry: async (id: string, patch: InquiryUpdateInput): Promise<void> => {
      const db = getFirebaseDb()
      const path = `inquiries/${id}`
      const safePatch: Record<string, FieldValue | string> = { updatedAt: serverTimestamp() }
      if (patch.status !== undefined) safePatch.status = patch.status
      if (patch.priority !== undefined) safePatch.priority = patch.priority
      if (patch.assignedTo !== undefined) safePatch.assignedTo = cleanText(patch.assignedTo, 160)
      if (patch.category !== undefined) safePatch.category = patch.category
      if (patch.topic !== undefined) safePatch.topic = cleanText(patch.topic, 120)
      if (patch.projectScope !== undefined) safePatch.projectScope = cleanText(patch.projectScope, 300)
      if (patch.budgetRange !== undefined) safePatch.budgetRange = cleanText(patch.budgetRange, 80)
      if (patch.timeline !== undefined) safePatch.timeline = cleanText(patch.timeline, 80)
      if (patch.organization !== undefined) safePatch.organization = cleanText(patch.organization, 160)
      try {
        await updateDoc(doc(db, 'inquiries', id), safePatch)
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path)
      }
    },

    archiveInquiry: async (id: string): Promise<void> => {
      await this.inquiries.updateInquiry(id, { status: 'archived' })
    },

    listInquiryNotes: async (inquiryId: string): Promise<InquiryNote[]> => {
      const db = getFirebaseDb()
      const path = `inquiries/${inquiryId}/notes`
      try {
        const q = query(collection(db, 'inquiries', inquiryId, 'notes'), orderBy('createdAt', 'desc'))
        const snap = await getDocs(q)
        return snap.docs.map((item) => {
          const d = item.data()
          return {
            id: item.id,
            inquiryId: String(d.inquiryId ?? inquiryId),
            kind: d.kind,
            content: String(d.content ?? ''),
            dueDate: String(d.dueDate ?? ''),
            completed: Boolean(d.completed),
            authorUid: String(d.authorUid ?? ''),
            authorEmail: String(d.authorEmail ?? ''),
            createdAt: timestampToIso(d.createdAt),
            updatedAt: timestampToIso(d.updatedAt),
          } as InquiryNote
        })
      } catch (error) {
        handleFirestoreError(error, OperationType.LIST, path)
      }
    },

    addInquiryNote: async (
      inquiryId: string,
      input: InquiryNoteCreateInput,
      actor: AdminActor,
    ): Promise<InquiryNote> => {
      const db = getFirebaseDb()
      const noteId = generateEntityId('note')
      const path = `inquiries/${inquiryId}/notes/${noteId}`
      const content = cleanText(input.content, 2000)
      const dueDate = cleanText(input.dueDate, 32)
      const completed = Boolean(input.completed)
      try {
        await setDoc(doc(db, 'inquiries', inquiryId, 'notes', noteId), {
          inquiryId,
          kind: input.kind,
          content,
          dueDate,
          completed,
          authorUid: actor.uid,
          authorEmail: actor.email,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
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
    },

    toggleInquiryNoteComplete: async (
      inquiryId: string,
      noteId: string,
      completed: boolean,
    ): Promise<void> => {
      const db = getFirebaseDb()
      const path = `inquiries/${inquiryId}/notes/${noteId}`
      try {
        await updateDoc(doc(db, 'inquiries', inquiryId, 'notes', noteId), {
          completed,
          updatedAt: serverTimestamp(),
        })
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path)
      }
    },

    deleteInquiryNote: async (inquiryId: string, noteId: string): Promise<void> => {
      const db = getFirebaseDb()
      const path = `inquiries/${inquiryId}/notes/${noteId}`
      try {
        await deleteDoc(doc(db, 'inquiries', inquiryId, 'notes', noteId))
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, path)
      }
    },
  }

  readonly projects = {
    listProjects: async (): Promise<Project[]> => {
      const db = getFirebaseDb()
      const path = 'projects'
      try {
        const q = query(collection(db, 'projects'), orderBy('updatedAt', 'desc'))
        const snap = await getDocs(q)
        return snap.docs.map((item) => {
          const d = item.data()
          return {
            id: item.id,
            code: String(d.code ?? ''),
            title: String(d.title ?? ''),
            clientName: String(d.clientName ?? ''),
            summary: String(d.summary ?? ''),
            discipline: d.discipline,
            status: d.status,
            priority: d.priority,
            ownerName: String(d.ownerName ?? ''),
            ownerUid: String(d.ownerUid ?? ''),
            sourceInquiryId: String(d.sourceInquiryId ?? ''),
            targetDate: String(d.targetDate ?? ''),
            createdAt: timestampToIso(d.createdAt),
            updatedAt: timestampToIso(d.updatedAt),
          } as Project
        })
      } catch (error) {
        handleFirestoreError(error, OperationType.LIST, path)
      }
    },

    createProject: async (input: ProjectCreateInput, actor: AdminActor): Promise<Project> => {
      const validated = validateProjectCreateInput(input)
      if (!validated.ok) throw new Error(validated.error)
      const db = getFirebaseDb()
      const projectId = generateEntityId('prj')
      const code = generateProjectCode()
      const path = `projects/${projectId}`
      const ownerName = validated.data.ownerName || actor.displayName || actor.email
      try {
        await setDoc(doc(db, 'projects', projectId), {
          code,
          title: validated.data.title,
          clientName: validated.data.clientName,
          summary: validated.data.summary,
          discipline: validated.data.discipline,
          status: validated.data.status,
          priority: validated.data.priority,
          ownerName,
          ownerUid: actor.uid,
          sourceInquiryId: validated.data.sourceInquiryId,
          targetDate: validated.data.targetDate,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
        const now = new Date().toISOString()
        return {
          id: projectId,
          code,
          ...validated.data,
          ownerName,
          ownerUid: actor.uid,
          createdAt: now,
          updatedAt: now,
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path)
      }
    },

    updateProject: async (projectId: string, patch: ProjectUpdateInput): Promise<void> => {
      const db = getFirebaseDb()
      const path = `projects/${projectId}`
      const safePatch: Record<string, FieldValue | string> = { updatedAt: serverTimestamp() }
      if (patch.title !== undefined) safePatch.title = cleanText(patch.title, 160)
      if (patch.clientName !== undefined) safePatch.clientName = cleanText(patch.clientName, 160)
      if (patch.summary !== undefined) safePatch.summary = cleanText(patch.summary, 2000)
      if (patch.discipline !== undefined) safePatch.discipline = patch.discipline
      if (patch.status !== undefined) safePatch.status = patch.status
      if (patch.priority !== undefined) safePatch.priority = patch.priority
      if (patch.ownerName !== undefined) safePatch.ownerName = cleanText(patch.ownerName, 120)
      if (patch.sourceInquiryId !== undefined) safePatch.sourceInquiryId = cleanText(patch.sourceInquiryId, 128)
      if (patch.targetDate !== undefined) safePatch.targetDate = cleanText(patch.targetDate, 32)
      try {
        await updateDoc(doc(db, 'projects', projectId), safePatch)
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path)
      }
    },

    listProjectTasks: async (projectId: string): Promise<ProjectTask[]> => {
      const db = getFirebaseDb()
      const path = `projects/${projectId}/tasks`
      try {
        const q = query(collection(db, 'projects', projectId, 'tasks'), orderBy('createdAt', 'asc'))
        const snap = await getDocs(q)
        return snap.docs.map((item) => {
          const d = item.data()
          return {
            id: item.id,
            projectId: String(d.projectId ?? projectId),
            kind: d.kind,
            title: String(d.title ?? ''),
            description: String(d.description ?? ''),
            status: d.status,
            priority: d.priority,
            assignee: String(d.assignee ?? ''),
            dueDate: String(d.dueDate ?? ''),
            ownerUid: String(d.ownerUid ?? ''),
            createdAt: timestampToIso(d.createdAt),
            updatedAt: timestampToIso(d.updatedAt),
          } as ProjectTask
        })
      } catch (error) {
        handleFirestoreError(error, OperationType.LIST, path)
      }
    },

    createProjectTask: async (
      projectId: string,
      input: ProjectTaskCreateInput,
      actor: AdminActor,
    ): Promise<ProjectTask> => {
      const validated = validateTaskCreateInput(input)
      if (!validated.ok) throw new Error(validated.error)
      const db = getFirebaseDb()
      const taskId = generateEntityId('tsk')
      const path = `projects/${projectId}/tasks/${taskId}`
      try {
        await setDoc(doc(db, 'projects', projectId, 'tasks', taskId), {
          projectId,
          kind: validated.data.kind,
          title: validated.data.title,
          description: validated.data.description,
          status: validated.data.status,
          priority: validated.data.priority,
          assignee: validated.data.assignee,
          dueDate: validated.data.dueDate,
          ownerUid: actor.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
        const now = new Date().toISOString()
        return {
          id: taskId,
          projectId,
          ...validated.data,
          ownerUid: actor.uid,
          createdAt: now,
          updatedAt: now,
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path)
      }
    },

    updateProjectTask: async (
      projectId: string,
      taskId: string,
      patch: ProjectTaskUpdateInput,
    ): Promise<void> => {
      const db = getFirebaseDb()
      const path = `projects/${projectId}/tasks/${taskId}`
      const safePatch: Record<string, FieldValue | string> = { updatedAt: serverTimestamp() }
      if (patch.kind !== undefined) safePatch.kind = patch.kind
      if (patch.title !== undefined) safePatch.title = cleanText(patch.title, 200)
      if (patch.description !== undefined) safePatch.description = cleanText(patch.description, 2000)
      if (patch.status !== undefined) safePatch.status = patch.status
      if (patch.priority !== undefined) safePatch.priority = patch.priority
      if (patch.assignee !== undefined) safePatch.assignee = cleanText(patch.assignee, 120)
      if (patch.dueDate !== undefined) safePatch.dueDate = cleanText(patch.dueDate, 32)
      try {
        await updateDoc(doc(db, 'projects', projectId, 'tasks', taskId), safePatch)
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path)
      }
    },

    deleteProjectTask: async (projectId: string, taskId: string): Promise<void> => {
      const db = getFirebaseDb()
      const path = `projects/${projectId}/tasks/${taskId}`
      try {
        await deleteDoc(doc(db, 'projects', projectId, 'tasks', taskId))
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, path)
      }
    },

    listProjectActivity: async (projectId: string): Promise<ProjectActivity[]> => {
      const db = getFirebaseDb()
      const path = `projects/${projectId}/activity`
      try {
        const q = query(collection(db, 'projects', projectId, 'activity'), orderBy('createdAt', 'desc'))
        const snap = await getDocs(q)
        return snap.docs.map((item) => {
          const d = item.data()
          return {
            id: item.id,
            projectId: String(d.projectId ?? projectId),
            message: String(d.message ?? ''),
            authorUid: String(d.authorUid ?? ''),
            authorEmail: String(d.authorEmail ?? ''),
            createdAt: timestampToIso(d.createdAt),
          } as ProjectActivity
        })
      } catch (error) {
        handleFirestoreError(error, OperationType.LIST, path)
      }
    },

    addProjectActivity: async (
      projectId: string,
      message: string,
      actor: AdminActor,
    ): Promise<ProjectActivity> => {
      const cleanMsg = cleanText(message, 1000)
      if (cleanMsg.length < 2) throw new Error('Activity note must be at least 2 characters.')
      const db = getFirebaseDb()
      const entryId = generateEntityId('act')
      const path = `projects/${projectId}/activity/${entryId}`
      try {
        await setDoc(doc(db, 'projects', projectId, 'activity', entryId), {
          projectId,
          message: cleanMsg,
          authorUid: actor.uid,
          authorEmail: actor.email,
          createdAt: serverTimestamp(),
        })
        return {
          id: entryId,
          projectId,
          message: cleanMsg,
          authorUid: actor.uid,
          authorEmail: actor.email,
          createdAt: new Date().toISOString(),
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path)
      }
    },
  }
}
