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
} from '../domain/operations'
import type { OperationsDataProvider } from './interfaces'

export class InMemoryOperationsAdapter implements OperationsDataProvider {
  readonly providerName = 'memory' as const
  private inquiryStore = new Map<string, Inquiry>()
  private notesStore = new Map<string, InquiryNote[]>()
  private projectStore = new Map<string, Project>()
  private taskStore = new Map<string, ProjectTask[]>()
  private activityStore = new Map<string, ProjectActivity[]>()

  readonly inquiries = {
    createPublicInquiry: async (input: ValidatedPublicInquiry) => {
      const now = new Date().toISOString()
      const record: Inquiry = { ...input, createdAt: now, updatedAt: now }
      this.inquiryStore.set(record.id, record)
      return { id: record.id, referenceCode: record.referenceCode }
    },

    listInquiries: async () => {
      return [...this.inquiryStore.values()].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    },

    updateInquiry: async (id: string, patch: InquiryUpdateInput) => {
      const current = this.inquiryStore.get(id)
      if (!current) throw new Error(`Inquiry ${id} not found`)
      this.inquiryStore.set(id, {
        ...current,
        ...patch,
        updatedAt: new Date().toISOString(),
      })
    },

    archiveInquiry: async (id: string) => {
      await this.inquiries.updateInquiry(id, { status: 'archived' })
    },

    listInquiryNotes: async (inquiryId: string) => {
      return [...(this.notesStore.get(inquiryId) ?? [])].sort((a, b) =>
        b.createdAt.localeCompare(a.createdAt),
      )
    },

    addInquiryNote: async (inquiryId: string, input: InquiryNoteCreateInput, actor: AdminActor) => {
      if (!this.inquiryStore.has(inquiryId)) throw new Error(`Inquiry ${inquiryId} not found`)
      const now = new Date().toISOString()
      const note: InquiryNote = {
        id: generateEntityId('note'),
        inquiryId,
        kind: input.kind,
        content: cleanText(input.content, 2000),
        dueDate: cleanText(input.dueDate, 32),
        completed: Boolean(input.completed),
        authorUid: actor.uid,
        authorEmail: actor.email,
        createdAt: now,
        updatedAt: now,
      }
      const list = this.notesStore.get(inquiryId) ?? []
      list.unshift(note)
      this.notesStore.set(inquiryId, list)
      return note
    },

    toggleInquiryNoteComplete: async (inquiryId: string, noteId: string, completed: boolean) => {
      const list = this.notesStore.get(inquiryId) ?? []
      const target = list.find((item) => item.id === noteId)
      if (!target) throw new Error(`Note ${noteId} not found`)
      target.completed = completed
      target.updatedAt = new Date().toISOString()
    },

    deleteInquiryNote: async (inquiryId: string, noteId: string) => {
      const list = this.notesStore.get(inquiryId) ?? []
      this.notesStore.set(
        inquiryId,
        list.filter((item) => item.id !== noteId),
      )
    },
  }

  readonly projects = {
    listProjects: async () => {
      return [...this.projectStore.values()].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    },

    createProject: async (input: ProjectCreateInput, actor: AdminActor) => {
      const validated = validateProjectCreateInput(input)
      if (!validated.ok) throw new Error(validated.error)
      const now = new Date().toISOString()
      const project: Project = {
        id: generateEntityId('prj'),
        code: generateProjectCode(),
        ...validated.data,
        ownerName: validated.data.ownerName || actor.displayName || actor.email,
        ownerUid: actor.uid,
        createdAt: now,
        updatedAt: now,
      }
      this.projectStore.set(project.id, project)
      return project
    },

    updateProject: async (projectId: string, patch: ProjectUpdateInput) => {
      const current = this.projectStore.get(projectId)
      if (!current) throw new Error(`Project ${projectId} not found`)
      this.projectStore.set(projectId, {
        ...current,
        ...patch,
        updatedAt: new Date().toISOString(),
      })
    },

    listProjectTasks: async (projectId: string) => {
      return [...(this.taskStore.get(projectId) ?? [])].sort((a, b) =>
        a.createdAt.localeCompare(b.createdAt),
      )
    },

    createProjectTask: async (projectId: string, input: ProjectTaskCreateInput, actor: AdminActor) => {
      if (!this.projectStore.has(projectId)) throw new Error(`Project ${projectId} not found`)
      const validated = validateTaskCreateInput(input)
      if (!validated.ok) throw new Error(validated.error)
      const now = new Date().toISOString()
      const task: ProjectTask = {
        id: generateEntityId('tsk'),
        projectId,
        ...validated.data,
        ownerUid: actor.uid,
        createdAt: now,
        updatedAt: now,
      }
      const list = this.taskStore.get(projectId) ?? []
      list.push(task)
      this.taskStore.set(projectId, list)
      return task
    },

    updateProjectTask: async (projectId: string, taskId: string, patch: ProjectTaskUpdateInput) => {
      const list = this.taskStore.get(projectId) ?? []
      const idx = list.findIndex((item) => item.id === taskId)
      if (idx === -1) throw new Error(`Task ${taskId} not found`)
      list[idx] = { ...list[idx], ...patch, updatedAt: new Date().toISOString() }
    },

    deleteProjectTask: async (projectId: string, taskId: string) => {
      const list = this.taskStore.get(projectId) ?? []
      this.taskStore.set(
        projectId,
        list.filter((item) => item.id !== taskId),
      )
    },

    listProjectActivity: async (projectId: string) => {
      return [...(this.activityStore.get(projectId) ?? [])].sort((a, b) =>
        b.createdAt.localeCompare(a.createdAt),
      )
    },

    addProjectActivity: async (projectId: string, message: string, actor: AdminActor) => {
      if (!this.projectStore.has(projectId)) throw new Error(`Project ${projectId} not found`)
      const cleanMsg = cleanText(message, 1000)
      if (cleanMsg.length < 2) throw new Error('Activity message must be at least 2 characters.')
      const entry: ProjectActivity = {
        id: generateEntityId('act'),
        projectId,
        message: cleanMsg,
        authorUid: actor.uid,
        authorEmail: actor.email,
        createdAt: new Date().toISOString(),
      }
      const list = this.activityStore.get(projectId) ?? []
      list.unshift(entry)
      this.activityStore.set(projectId, list)
      return entry
    },
  }
}
