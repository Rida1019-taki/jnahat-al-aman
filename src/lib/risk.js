// Risk factors for intimate-partner femicide (Campbell et al., 2003; Glass et al., 2008).
// "critical" factors are the strongest predictors in that research.
export const FACTORS = [
  { id: 'strangle', critical: true },
  { id: 'kill', critical: true },
  { id: 'weapon', critical: true },
  { id: 'believe', critical: true },
  { id: 'escalate' },
  { id: 'leave' },
  { id: 'control' },
  { id: 'stalk' },
  { id: 'sex' },
  { id: 'pregnant' },
  { id: 'children' },
  { id: 'suicide' },
  { id: 'substances' },
]

export const LEVELS = ['some', 'high', 'severe']

/** Deliberately cautious: one critical factor is always at least "high". */
export function riskLevel(answers) {
  const flags = FACTORS.filter((f) => answers[f.id] === 'yes')
  const critical = flags.filter((f) => f.critical).length
  if (critical >= 2 || (critical >= 1 && flags.length >= 4)) return 'severe'
  if (critical >= 1 || flags.length >= 4) return 'high'
  if (flags.length >= 1) return 'some'
  return 'none'
}
