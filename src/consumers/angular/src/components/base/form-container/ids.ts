let count = 0

/** Unique in the document, also between separately bundled applications on one page (§8.1). */
export const nextId = (): string => `fc-${Math.random().toString(36).slice(2, 8)}-${++count}`
