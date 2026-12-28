const TYPES: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  gif: 'image/gif',
  webp: 'image/webp',
  avif: 'image/avif',
  bmp: 'image/bmp',
  ico: 'image/x-icon',
  svg: 'image/svg+xml',
}

/** The type of a picture Chrome can show, by its name. GitHub serves an SVG as plain text, so its answer can't say. */
export const imageType = (filename: string): string | null => TYPES[filename.split('.').pop()!.toLowerCase()] ?? null
