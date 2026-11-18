// Shared by the browser and the server (Stories & Solutions).

export const STORY_CATEGORIES = ['psychological', 'physical', 'sexual', 'economic', 'harassment', 'cyber', 'control', 'other']
export const STORY_KINDS = ['found', 'seeking', 'helping']
export const EXPERT_CATEGORIES = ['psychologist', 'doctor', 'lawyer', 'social', 'association', 'cyber', 'other']
export const CONTRIBUTION_TYPES = ['solution', 'plan', 'resource']
export const RESOURCE_KINDS = ['article', 'checklist', 'guide', 'rights', 'digital', 'health']
export const REPORT_REASONS = ['identifying', 'unsafe', 'incorrect', 'other']

// Every box must be ticked by a human before anything is published.
export const STORY_CHECKS = ['consent', 'identity', 'metadata']
export const CONTRIBUTION_CHECKS = ['general', 'references', 'safety']

export const LIMITS = {
  title: 120,
  text: 3000,
  field: 1000,
  solution: 1500,
  minTotal: 40,
  cTitle: 140,
  cSummary: 400,
  cBody: 8000,
  cField: 1500,
  steps: 15,
  stepText: 800,
  references: 10,
  bio: 800,
  qualifications: 600,
  areas: 8,
  verification: 600,
  password: 12,
}
