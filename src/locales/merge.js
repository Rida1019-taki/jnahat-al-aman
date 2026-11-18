/** The Stories & Solutions texts live in their own files (hub.*.js) and are merged into each dictionary. */
export const withHub = (base, hub) => ({
  ...base,
  hub,
  nav: { ...base.nav, ...hub.nav, groups: { ...base.nav.groups, ...hub.nav.groups } },
})
