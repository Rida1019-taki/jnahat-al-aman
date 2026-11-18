// One small, consistent set of line illustrations (same stroke, same three tints).
// Motifs are taken from everyday Moroccan life rather than generic icons:
// tea glasses for a conversation, an arched door, a lantern, a kite.
// Decorative only: every illustration sits next to a real heading.

const ART = {
  // Conversation, support: two glasses of mint tea.
  tea: (
    <>
      <path className="ill-a" d="M43 70 46.2 98c4 3 20 3 24 0L73 70Z" />
      <path className="ill-b" d="M89 74 92.2 102c4 3 20 3 24 0L119 74Z" />
      <path className="ill-line" d="M40 48 46 98c4 4 20 4 24 0l6-50M41.5 60h33M86 52l6 50c4 4 20 4 24 0l6-50M87.5 64h33" />
      <path className="ill-line ill-soft" d="M52 38c-4-5 4-8 0-14M64 36c-4-5 4-8 0-14M99 42c-4-5 4-8 0-14M111 40c-4-5 4-8 0-14" />
      <path className="ill-line" d="M118 52c4-7 12-8 16-4-4 6-11 8-16 4Z" />
      <path className="ill-line ill-soft" d="M24 108h112" />
    </>
  ),
  // Understanding: an arched door, half open, light on the floor.
  door: (
    <>
      <path className="ill-c" d="M58 104 80 104 112 116 46 116Z" />
      <path className="ill-line" d="M50 104V52a30 30 0 0 1 60 0v52" />
      <path className="ill-a" d="M58 104V55a22 22 0 0 1 22-22v71Z" />
      <path className="ill-line" d="M58 104V55a22 22 0 0 1 22-22M80 33v71M80 104l18 6V44" />
      <circle className="ill-dot" cx="93" cy="74" r="2" />
      <path className="ill-line ill-soft" d="M30 104h100" />
    </>
  ),
  // Warning signs, seeing clearly: a Moroccan lantern.
  lantern: (
    <>
      <path className="ill-b" d="M66 44h28l8 22-8 30H66l-8-30Z" />
      <path className="ill-line" d="M80 18v10M72 28h16l6 16H66ZM66 44h28l8 22-8 30H66l-8-30ZM70 96l4 10h12l4-10" />
      <path className="ill-line ill-soft" d="M58 66h44M66 44l14 52M94 44 80 96" />
      <path className="ill-line ill-soft" d="M36 62h-10M134 62h-10M44 36l-7-7M116 36l7-7M44 92l-7 7M116 92l7 7" />
    </>
  ),
  // Planning: a folded map with a path to a safe place.
  map: (
    <>
      <path className="ill-c" d="M30 34 64 26l32 8 34-8v62l-34 8-32-8-34 8Z" />
      <path className="ill-a" d="M64 26l32 8v62l-32-8Z" />
      <path className="ill-line" d="M30 34 64 26l32 8 34-8v62l-34 8-32-8-34 8ZM64 26v62M96 34v62" />
      <path className="ill-line ill-dash" d="M42 80c10-4 12-18 26-18s16 12 30 6 10-18 16-22" />
      <path className="ill-line" d="M114 46c0-6 9-6 9 0 0 5-4.5 9-4.5 9s-4.5-4-4.5-9Z" />
    </>
  ),
  // Stories: two written pages with a small seal.
  letters: (
    <>
      <path className="ill-c" d="M52 26h60v74H52Z" transform="rotate(-6 82 63)" />
      <path className="ill-line" d="M52 26h60v74H52Z" transform="rotate(-6 82 63)" />
      <path className="ill-b" d="M40 34h60v76H40Z" />
      <path className="ill-line" d="M40 34h60v76H40ZM50 50h40M50 60h40M50 70h32M50 80h38M50 90h24" />
      <path className="ill-line" d="m88 92 3 4 5-1-1 5 4 3-4 3 1 5-5-1-3 4-3-4-5 1 1-5-4-3 4-3-1-5 5 1Z" />
    </>
  ),
  // Verified professionals: a rosette with a check.
  badge: (
    <>
      <circle className="ill-a" cx="80" cy="54" r="26" />
      <path className="ill-line" d="M80 22a32 32 0 1 1 0 64 32 32 0 0 1 0-64Z" />
      <circle className="ill-line ill-soft" cx="80" cy="54" r="26" />
      <path className="ill-line" d="m68 54 8 8 16-17M64 82l-6 26 12-7 6 12 6-21M96 82l6 26-12-7-6 12-6-21" />
    </>
  ),
  // Digital safety: a phone holding a small shield.
  phone: (
    <>
      <rect className="ill-c" x="56" y="18" width="48" height="88" rx="9" />
      <rect className="ill-line" x="56" y="18" width="48" height="88" rx="9" />
      <path className="ill-line ill-soft" d="M74 26h12M76 98h8" />
      <path className="ill-a" d="M80 44c6 4 12 5 16 5 0 16-6 26-16 31-10-5-16-15-16-31 4 0 10-1 16-5Z" />
      <path className="ill-line" d="M80 44c6 4 12 5 16 5 0 16-6 26-16 31-10-5-16-15-16-31 4 0 10-1 16-5Z" />
      <circle className="ill-dot" cx="80" cy="60" r="3" />
      <path className="ill-line" d="M80 63v7" />
    </>
  ),
  // Health: care, not alarm. A rounded cross with a mint sprig.
  care: (
    <>
      <path className="ill-a" d="M70 30h20v22h22v20H90v22H70V72H48V52h22Z" />
      <path className="ill-line" d="M70 30h20v22h22v20H90v22H70V72H48V52h22Z" />
      <path className="ill-line" d="M114 96c-6-14 0-28 14-32 2 14-4 26-14 32ZM114 96c2-10 6-18 12-26" />
      <path className="ill-line ill-soft" d="M30 106h100" />
    </>
  ),
  // Young people: a kite on a calm day.
  kite: (
    <>
      <path className="ill-b" d="M86 16 110 40 86 76 62 40Z" />
      <path className="ill-line" d="M86 16 110 40 86 76 62 40ZM62 40h48M86 16v60" />
      <path className="ill-line ill-soft" d="M86 76c-6 10 6 14 0 24s-10 10-18 10" />
      <path className="ill-line" d="m80 88 6-3-1 7ZM70 104l7-1-3 6Z" />
      <path className="ill-line ill-soft" d="M30 50h14M24 64h10M126 70h12" />
    </>
  ),
  // Rights: an open book.
  book: (
    <>
      <path className="ill-c" d="M80 38c-12-8-30-10-46-8v66c16-2 34 0 46 8Z" />
      <path className="ill-a" d="M80 38c12-8 30-10 46-8v66c-16-2-34 0-46 8Z" />
      <path className="ill-line" d="M80 38c-12-8-30-10-46-8v66c16-2 34 0 46 8 12-8 30-10 46-8V30c-16-2-34 0-46 8Zv66" />
      <path className="ill-line ill-soft" d="M44 46c10-1 20 0 28 4M44 58c10-1 20 0 28 4M44 70c10-1 20 0 28 4M88 50c8-4 18-5 28-4M88 62c8-4 18-5 28-4" />
    </>
  ),
}

export default function Illustration({ name, className = '' }) {
  return (
    <svg className={`ill ${className}`} viewBox="0 0 160 120" aria-hidden="true" focusable="false">
      {ART[name]}
    </svg>
  )
}
