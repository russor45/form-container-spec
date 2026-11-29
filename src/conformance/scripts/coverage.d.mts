interface CatalogEntry {
  readonly id: string
  readonly level: string
  readonly summary: string
  readonly check: string
}

export function analyse(
  catalog: ReadonlyArray<CatalogEntry>,
  sources: ReadonlyArray<{ file: string; text: string }>,
): { problems: string[]; tests: Map<string, string[]> }

export function coverageMarkdown(
  catalog: ReadonlyArray<CatalogEntry & { section: string }>,
  tests: Map<string, string[]>,
): string
