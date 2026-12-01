import { useEffect, useState } from 'react'

// Bookmarks from the former simple mode open the corresponding full-site page.
const legacyRoutes = { khatar: 'danger', qrib: 'aide', tnffes: 'respirer', aman: 'respirer' }

const read = () => {
  const { hash } = window.location
  if (!hash.startsWith('#/')) return null
  const route = hash.slice(2).split('?')[0]
  return Object.hasOwn(legacyRoutes, route) ? legacyRoutes[route] : route
}

/**
 * In-app links replace the current history entry instead of adding one. The whole visit
 * then takes a single entry in the tab history, so after "Exit" the Back button cannot
 * walk through the pages she read.
 */
function onLinkClick(event) {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
  const link = event.target.closest?.('a[href^="#/"]')
  if (!link || link.target) return
  event.preventDefault()
  navigate(link.getAttribute('href').slice(2))
}

export function navigate(route) {
  const next = `#/${route}`
  if (window.location.hash !== next) window.location.replace(next)
}

export function useRoute() {
  const [route, setRoute] = useState(() => read() ?? '')

  useEffect(() => {
    const onChange = () => {
      const next = read()
      if (next === null) return
      setRoute(next)
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', onChange)
    document.addEventListener('click', onLinkClick)
    return () => {
      window.removeEventListener('hashchange', onChange)
      document.removeEventListener('click', onLinkClick)
    }
  }, [])

  return route
}

export const href = (route) => `#/${route}`
