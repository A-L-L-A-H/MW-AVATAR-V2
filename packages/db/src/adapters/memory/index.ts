import {
  cleanText,
  filterInquiries,
  generateEntityId,
  generateProjectCode,
  isValidEntityId,
  validateProjectCreateInput,
  validateTaskCreateInput,
  type AdminActor,
  type Inquiry,
  type InquiryNote,
  type InquiryNoteCreateInput,
  type InquiryQueryFilter,
  type InquiryUpdateInput,
  type Project,
  type ProjectActivity,
  type ProjectCreateInput,
  type ProjectTask,
  type ProjectTaskCreateInput,
  type ProjectTaskUpdateInput,
  type ProjectUpdateInput,
  type ValidatedPublicInquiry,
} from '../../domain/operations'
import type {
  InquiryRepository,
  OperationsDataProvider,
  ProjectRepository,
} from '../../repository'

export class InMemoryInquiryRepository implements InquiryRepository {
  private readonly inquiryStore = new Map<string, Inquiry>()
  private readonly notesStore = new Map<string, InquiryNote[]>()

  async create(input: ValidatedPublicInquiry): Promise<Inquiry> {
    if (!isValidEntityId(input.id)) {
      throw new Error(`Invalid inquiry id: ${input.id}`)
    }
    const now = new Date().toISOString()
    const record: Inquiry = {
      ...input,
      status: 'new',
      priority: 'medium',
      assignedTo: '',
      createdAt: now,
      updatedAt: now,
    }
    this.inquiryStore.set(record.id, record)
    return { ...record }
  }

  async createPublicInquiry(
    input: ValidatedPublicInquiry,
  ): Promise<{ id: string; referenceCode: string }> {
    const created = await this.create(input)
    return { id: created.id, referenceCode: created.referenceCode }
  }

  async getById(id: string): Promise<Inquiry | null> {
    if (!isValidEntityId(id)) return null
    const found = this.inquiryStore.get(id)
    return found ? { ...found } : null
  }

  async list(filter?: InquiryQueryFilter): Promise<Inquiry[]> {
    const sorted = [...this.inquiryStore.values()].sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt),
    )
    const result = filter ? filterInquiries(sorted, filter) : sorted
    return result.map((item) => ({ ...item }))
  }

  async listInquiries(filter?: InquiryQueryFilter): Promise<Inquiry[]> {
    return this.list(filter)
  }

  async update(id: string, patch: InquiryUpdateInput): Promise<void> {
    if (!isValidEntityId(id)) throw new Error(`Invalid inquiry id: ${id}`)
    const current = this.inquiryStore.get(id)
    if (!current) throw new Error(`Inquiry ${id} not found`)
    this.inquiryStore.set(id, {
      ...current,
      ...(patch.status !== undefined ? { status: patch.status } : {}),
      ...(patch.priority !== undefined ? { priority: patch.priority } : {}),
      ...(patch.assignedTo !== undefined ? { assignedTo: cleanText(patch.assignedTo, 160) } : {}),
      ...(patch.category !== undefined ? { category: patch.category } : {}),
      ...(patch.topic !== undefined ? { topic: cleanText(patch.topic, 120) } : {}),
      ...(patch.projectScope !== undefined
        ? { projectScope: cleanText(patch.projectScope, 300) }
        : {}),
      ...(patch.budgetRange !== undefined ? { budgetRange: cleanText(patch.budgetRange, 80) } : {}),
      ...(patch.timeline !== undefined ? { timeline: cleanText(patch.timeline, 80) } : {}),
      ...(patch.organization !== undefined
        ? { organization: cleanText(patch.organization, 160) }
        : {}),
      updatedAt: new Date().toISOString(),
    })
  }

  async updateInquiry(id: string, patch: InquiryUpdateInput): Promise<void> {
    await this.update(id, patch)
  }

  async archiveInquiry(id: string): Promise<void> {
    await this.update(id, { status: 'archived' })
  }

  async delete(id: string): Promise<void> {
    if (!isValidEntityId(id)) throw new Error(`Invalid inquiry id: ${id}`)
    this.inquiryStore.delete(id)
    this.notesStore.delete(id)
  }

  async deleteInquiry(id: string): Promise<void> {
    await this.delete(id)
  }

  async listInquiryNotes(inquiryId: string): Promise<InquiryNote[]> {
    return [...(this.notesStore.get(inquiryId) ?? [])]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((item) => ({ ...item }))
  }

  async addInquiryNote(
    inquiryId: string,
    input: InquiryNoteCreateInput,
    actor: AdminActor,
  ): Promise<InquiryNote> {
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
    return { ...note }
  }

  async toggleInquiryNoteComplete(
    inquiryId: string,
    noteId: string,
    completed: boolean,
  ): Promise<void> {
    const list = this.notesStore.get(inquiryId) ?? []
    const target = list.find((item) => item.id === noteId)
    if (!target) throw new Error(`Note ${noteId} not found`)
    target.completed = completed
    target.updatedAt = new Date().toISOString()
  }

  async deleteInquiryNote(inquiryId: string, noteId: string): Promise<void> {
    const list = this.notesStore.get(inquiryId) ?? []
    this.notesStore.set(
      inquiryId,
      list.filter((item) => item.id !== noteId),
    )
  }
}

export class InMemoryOperationsAdapter implements OperationsDataProvider {
  readonly providerName = 'memory' as const
  readonly inquiries: InquiryRepository = new InMemoryInquiryRepository()

  private readonly projectStore = new Map<string, Project>()
  private readonly taskStore = new Map<string, ProjectTask[]>()
  private readonly activityStore = new Map<string, ProjectActivity[]>()

  readonly projects: ProjectRepository = {
    listProjects: async () => {
      return [...this.projectStore.values()].sort((a, b) =>
        b.updatedAt.localeCompare(a.updatedAt),
      )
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

    createProjectTask: async (
      projectId: string,
      input: ProjectTaskCreateInput,
      actor: AdminActor,
    ) => {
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

    updateProjectTask: async (
      projectId: string,
      taskId: string,
      patch: ProjectTaskUpdateInput,
    ) => {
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
