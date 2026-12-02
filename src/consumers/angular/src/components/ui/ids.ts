let count = 0

/** A page-unique id prefix for a screen's labels and descriptions. */
export const uniqueId = (prefix: string): string => `${prefix}-${++count}`
