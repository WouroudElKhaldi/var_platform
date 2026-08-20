import type { AppUser } from '@/types'
import usersData from './data/users.json'

// Display-only mock authors for fact-check/article mock content — distinct
// from the real seeded Better Auth demo accounts (trainee@var.org etc., see
// OPERATIONS.md) used to actually log into the dashboard. Backed by
// data/users.json — see taxonomy.ts for why.
export const mockUsers = usersData as AppUser[]
