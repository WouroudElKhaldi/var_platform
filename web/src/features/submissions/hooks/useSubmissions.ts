import { useQuery } from '@tanstack/react-query'
import { mockSubmissions, mockSubmissionNotes } from '@/mocks'

export function useSubmissions() {
  return useQuery({
    queryKey: ['submissions'],
    queryFn: async () => mockSubmissions,
  })
}

export function useSubmission(id: string) {
  return useQuery({
    queryKey: ['submissions', id],
    queryFn: async () => ({
      submission: mockSubmissions.find((s) => s.id === id),
      notes: mockSubmissionNotes.filter((n) => n.submissionId === id),
    }),
  })
}
