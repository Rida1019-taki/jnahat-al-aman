/**
 * Two wings that close into a shield shape around a person: protection, freedom, someone held.
 * Drawn on a 32-unit grid so it stays crisp at favicon size.
 */
export default function Mark({ className = 'mark' }) {
  return (
    <svg className={className} viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <g fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        <path d="M16 29C9.6 26.4 4.6 20.6 4 10.5c3.4 2.3 7 3.9 10.6 4.5" />
        <path d="M16 29c6.4-2.6 11.4-8.4 12-18.5-3.4 2.3-7 3.9-10.6 4.5" />
        <path d="M8.2 16.6c1.8 1.6 3.9 2.6 6.1 3.1M23.8 16.6c-1.8 1.6-3.9 2.6-6.1 3.1" opacity="0.55" />
        <path d="M12.2 24.2c1.2-2.6 2.5-3.9 3.8-3.9s2.6 1.3 3.8 3.9" />
      </g>
      <circle cx="16" cy="8.4" r="2.9" fill="currentColor" />
    </svg>
  )
}
