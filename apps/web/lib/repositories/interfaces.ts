import type {
  AdminActor,
  Inquiry,
  InquiryNote,
  InquiryNoteCreateInput,
  InquiryUpdateInput,
  Project,
  ProjectActivity,
  ProjectCreateInput,
  ProjectTask,
  ProjectTaskCreateInput,
  ProjectTaskUpdateInput,
  ProjectUpdateInput,
  ValidatedPublicInquiry,
} from '../domain/operations'

export type DatabaseProviderName = 'firebase' | 'memory'

export interface InquiryRepository {
  createPublicInquiry(input: ValidatedPublicInquiry): Promise<{ id: string; referenceCode: string }>
  listInquiries(): Promise<Inquiry[]>
  updateInquiry(id: string, patch: InquiryUpdateInput): Promise<void>
  archiveInquiry(id: string): Promise<void>
  listInquiryNotes(inquiryId: string): Promise<InquiryNote[]>
  addInquiryNote(inquiryId: string, input: InquiryNoteCreateInput, actor: AdminActor): Promise<InquiryNote>
  toggleInquiryNoteComplete(inquiryId: string, noteId: string, completed: boolean): Promise<void>
  deleteInquiryNote(inquiryId: string, noteId: string): Promise<void>
}

export interface ProjectRepository {
  listProjects(): Promise<Project[]>
  createProject(input: ProjectCreateInput, actor: AdminActor): Promise<Project>
  updateProject(projectId: string, patch: ProjectUpdateInput): Promise<void>
  listProjectTasks(projectId: string): Promise<ProjectTask[]>
  createProjectTask(projectId: string, input: ProjectTaskCreateInput, actor: AdminActor): Promise<ProjectTask>
  updateProjectTask(projectId: string, taskId: string, patch: ProjectTaskUpdateInput): Promise<void>
  deleteProjectTask(projectId: string, taskId: string): Promise<void>
  listProjectActivity(projectId: string): Promise<ProjectActivity[]>
  addProjectActivity(projectId: string, message: string, actor: AdminActor): Promise<ProjectActivity>
}

export interface OperationsDataProvider {
  readonly providerName: DatabaseProviderName
  readonly inquiries: InquiryRepository
  readonly projects: ProjectRepository
}
