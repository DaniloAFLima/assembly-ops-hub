import type { PhotoAnnotation } from '@/types/assembly'

export interface OrderedInstructionPhoto {
  filename: string
  figureNumber: number // 1, 2, 3...
  figureLabel: string // "Figure 1", "Figure 2"...
  url: string
  caption: string
  annotations: PhotoAnnotation[]
}

/**
 * Normalizes an instruction's photos applying `photo_order`, `photo_captions`,
 * and `photo_annotations`, giving each an automatic sequential figure number.
 */
export function getOrderedInstructionPhotos(
  instruction: import('@/types/assembly').WorkInstruction,
  getUrlFn: (inst: import('@/types/assembly').WorkInstruction, filename: string) => string,
): OrderedInstructionPhoto[] {
  const rawPhotos = Array.isArray(instruction.photos) ? [...instruction.photos] : []
  if (rawPhotos.length === 0) return []

  // If photo_order is defined, order rawPhotos according to photo_order
  let orderedFilenames: string[] = []
  if (Array.isArray(instruction.photo_order) && instruction.photo_order.length > 0) {
    // Keep items in photo_order that exist in rawPhotos
    for (const fname of instruction.photo_order) {
      if (rawPhotos.includes(fname) && !orderedFilenames.includes(fname)) {
        orderedFilenames.push(fname)
      }
    }
    // Append any rawPhotos not in photo_order (in case new photos were added without re-ordering)
    for (const fname of rawPhotos) {
      if (!orderedFilenames.includes(fname)) {
        orderedFilenames.push(fname)
      }
    }
  } else {
    orderedFilenames = rawPhotos
  }

  // Parse captions
  const captionsRaw = instruction.photo_captions
  const captionsMap: Record<string, string> = {}
  if (captionsRaw) {
    if (Array.isArray(captionsRaw)) {
      captionsRaw.forEach((c, idx) => {
        captionsMap[String(idx)] = c || ''
      })
    } else if (typeof captionsRaw === 'object') {
      Object.entries(captionsRaw).forEach(([k, v]) => {
        captionsMap[k] = typeof v === 'string' ? v : ''
      })
    }
  }

  // Parse annotations
  const annotationsRaw = instruction.photo_annotations || {}

  return orderedFilenames.map((fname, index) => {
    const figNum = index + 1
    // Resolve caption by fname or raw index
    const caption = captionsMap[fname] || captionsMap[String(index)] || ''
    // Resolve annotations by fname or index
    let annotations: PhotoAnnotation[] = []
    if (annotationsRaw[fname] && Array.isArray(annotationsRaw[fname])) {
      annotations = annotationsRaw[fname]
    } else if (annotationsRaw[String(index)] && Array.isArray(annotationsRaw[String(index)])) {
      annotations = annotationsRaw[String(index)]
    }

    return {
      filename: fname,
      figureNumber: figNum,
      figureLabel: `Figure ${figNum}`,
      url: getUrlFn(instruction, fname),
      caption,
      annotations,
    }
  })
}

/**
 * Regex matching Figure references like:
 * "Figure 1", "Figure 12", "Fig. 1", "Fig 1", "fig. 2", "figure 3", "as per Figure 2", etc.
 */
export const FIGURE_REF_REGEX = /\b(?:as per\s+)?(?:Figure|Fig\.?)\s+(\d+)\b/gi

export interface StepTextToken {
  type: 'text' | 'figure_ref'
  raw: string
  figureNumber?: number
}

/**
 * Tokenizes step text into regular text and figure references.
 */
export function parseStepTokens(text: string): StepTextToken[] {
  if (!text) return []
  const tokens: StepTextToken[] = []
  let lastIndex = 0

  const regex = new RegExp(FIGURE_REF_REGEX.source, 'gi')
  let match: RegExpExecArray | null

  while ((match = regex.exec(text)) !== null) {
    const matchIndex = match.index
    const matchLength = match[0].length

    if (matchIndex > lastIndex) {
      tokens.push({
        type: 'text',
        raw: text.slice(lastIndex, matchIndex),
      })
    }

    const figNum = parseInt(match[1], 10)
    tokens.push({
      type: 'figure_ref',
      raw: match[0],
      figureNumber: isNaN(figNum) ? undefined : figNum,
    })

    lastIndex = matchIndex + matchLength
  }

  if (lastIndex < text.length) {
    tokens.push({
      type: 'text',
      raw: text.slice(lastIndex),
    })
  }

  return tokens
}

/**
 * Extracts unique figure numbers referenced in a step text (e.g. [1, 2]).
 */
export function getReferencedFigureNumbers(text: string): number[] {
  if (!text) return []
  const tokens = parseStepTokens(text)
  const nums: number[] = []
  for (const t of tokens) {
    if (t.type === 'figure_ref' && typeof t.figureNumber === 'number' && !isNaN(t.figureNumber)) {
      if (!nums.includes(t.figureNumber)) {
        nums.push(t.figureNumber)
      }
    }
  }
  return nums
}

/**
 * Finds all OrderedInstructionPhoto objects referenced in a step text in order of appearance.
 */
export function getReferencedFigures(
  text: string,
  availableFigures: OrderedInstructionPhoto[],
): OrderedInstructionPhoto[] {
  const nums = getReferencedFigureNumbers(text)
  const results: OrderedInstructionPhoto[] = []
  for (const num of nums) {
    const found = availableFigures.find((f) => f.figureNumber === num)
    if (found && !results.some((r) => r.figureNumber === num)) {
      results.push(found)
    }
  }
  return results
}
