import type { Submission, SubmissionNote } from '@/types'
import submissionsData from './data/submissions.json'
import submissionNotesData from './data/submission-notes.json'

// Backed by data/*.json — see taxonomy.ts for why.
export const mockSubmissions = submissionsData as Submission[]
export const mockSubmissionNotes = submissionNotesData as SubmissionNote[]
