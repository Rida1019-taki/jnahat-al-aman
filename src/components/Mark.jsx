export default function Mark({ className = 'mark' }) {
  return (
    <svg className={className} viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <g fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
        <path d="M14 26C8 23 4 16 3 7c7 2 11 6 13 12 2-6 6-10 13-12-1 9-5 16-11 19"/>
        <path d="M7 13c4 2 7 6 9 11 2-5 5-9 9-11"/>
      </g>
      <circle cx="16" cy="7" r="2" fill="currentColor" />
    </svg>
  )
}
