/**
 * Normalizes e-bike image URLs from a product image CDN (or similar) to request high resolution & quality (w=1400&q=85).
 * Kept for backwards compatibility with legacy ecoride.com URLs already stored in the database.
 */
export function normalizeBikeImageUrl(
  url?: string | null,
  options?: { width?: number; quality?: number },
): string {
  if (!url || typeof url !== 'string') return ''
  const trimmed = url.trim()
  if (!trimmed) return ''

  const width = options?.width ?? 1400
  const quality = options?.quality ?? 85

  try {
    // If it's a full URL
    if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
      const parsed = new URL(trimmed)
      if (parsed.hostname.includes('ecoride.com') || parsed.hostname.includes('ecoride.se')) {
        parsed.searchParams.set('auto', 'format')
        parsed.searchParams.set('w', String(width))
        parsed.searchParams.set('q', String(quality))
        return parsed.toString()
      }
      return trimmed
    }
  } catch {
    // Fallback if URL constructor fails
  }

  // If query string exists on relative or plain path with a known CDN host
  if (trimmed.includes('ecoride.com')) {
    const base = trimmed.split('?')[0]
    return `${base}?auto=format&w=${width}&q=${quality}`
  }

  return trimmed
}

// In-memory cache for processed transparent data URLs to avoid reprocessing per render
const processedImageCache = new Map<string, string>()

export interface RemoveBackgroundOptions {
  /**
   * Color distance tolerance between 0 and 255.
   * Default: 32 (allows slight studio lighting / compression artifacts on solid white or solid black).
   */
  tolerance?: number
  /**
   * Edge smoothing radius in pixels (feathering) - default: 1
   */
  feather?: boolean
}

/**
 * Calculates color Euclidean distance in RGB space.
 */
function colorDistance(
  r1: number,
  g1: number,
  b1: number,
  r2: number,
  g2: number,
  b2: number,
): number {
  const dr = r1 - r2
  const dg = g1 - g2
  const db = b1 - b2
  return Math.sqrt(dr * dr + dg * dg + db * db)
}

/**
 * Process an HTMLImageElement on a canvas:
 * Detects edge background color and performs border-connected flood-fill to make the solid background transparent.
 * Keeps internal bike parts (even if they share color with the background) intact.
 */
export function removeStudioBackground(
  img: HTMLImageElement,
  options: RemoveBackgroundOptions = {},
): string | null {
  const tolerance = options.tolerance ?? 34

  // Limit processing canvas dimensions to reasonable size for performance & crispness
  // If original is huge (e.g. 1400px), canvas works fine, but let's cap at max 1200px width for fast flood-fill
  const maxDim = 1200
  let width = img.naturalWidth || img.width
  let height = img.naturalHeight || img.height

  if (!width || !height) return null

  if (width > maxDim || height > maxDim) {
    const ratio = Math.min(maxDim / width, maxDim / height)
    width = Math.round(width * ratio)
    height = Math.round(height * ratio)
  }

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) return null

  ctx.drawImage(img, 0, 0, width, height)

  let imgData: ImageData
  try {
    imgData = ctx.getImageData(0, 0, width, height)
  } catch (err) {
    // Canvas tainted (CORS violation)
    console.warn(
      'Cannot read image pixels (CORS restriction), falling back to original image:',
      err,
    )
    return null
  }

  const data = imgData.data
  const totalPixels = width * height

  // 1. Sample edge/corner pixels to find the dominant background color
  const samplePoints: Array<[number, number]> = [
    // Corners
    [0, 0],
    [width - 1, 0],
    [0, height - 1],
    [width - 1, height - 1],
    // Edge centers
    [Math.floor(width / 2), 0],
    [Math.floor(width / 2), height - 1],
    [0, Math.floor(height / 2)],
    [width - 1, Math.floor(height / 2)],
    // Inset corners
    [Math.min(5, width - 1), Math.min(5, height - 1)],
    [Math.max(0, width - 6), Math.min(5, height - 1)],
    [Math.min(5, width - 1), Math.max(0, height - 6)],
    [Math.max(0, width - 6), Math.max(0, height - 6)],
  ]

  let avgR = 0
  let avgG = 0
  let avgB = 0
  let sampleCount = 0

  for (const [x, y] of samplePoints) {
    const idx = (y * width + x) * 4
    if (data[idx + 3] > 0) {
      avgR += data[idx]
      avgG += data[idx + 1]
      avgB += data[idx + 2]
      sampleCount++
    }
  }

  if (sampleCount === 0) return null

  avgR = Math.round(avgR / sampleCount)
  avgG = Math.round(avgG / sampleCount)
  avgB = Math.round(avgB / sampleCount)

  // Determine if corners have roughly similar color (standard studio backdrop)
  // Check corner variance
  let maxDev = 0
  for (const [x, y] of samplePoints) {
    const idx = (y * width + x) * 4
    const dist = colorDistance(data[idx], data[idx + 1], data[idx + 2], avgR, avgG, avgB)
    if (dist > maxDev) maxDev = dist
  }

  // Dynamic tolerance based on background:
  // Black studio backgrounds often have compression noise or gradient (up to 45 dist)
  // White studio backgrounds are usually very uniform
  const effectiveTolerance = Math.max(tolerance, maxDev > 60 ? 45 : tolerance)

  // 2. Flood Fill starting from all perimeter edge pixels
  // Visited array: Uint8Array of size totalPixels (0 = unvisited, 1 = background/visited, 2 = non-background)
  const visited = new Uint8Array(totalPixels)
  // We use a typed array queue for speed without array resize overhead
  const queue = new Int32Array(totalPixels)
  let head = 0
  let tail = 0

  const isBgPixel = (idx: number): boolean => {
    // If already transparent
    if (data[idx + 3] === 0) return true
    const dist = colorDistance(data[idx], data[idx + 1], data[idx + 2], avgR, avgG, avgB)
    return dist <= effectiveTolerance
  }

  // Push all outer border pixels to queue if they match the background
  // Top and Bottom rows
  for (let x = 0; x < width; x++) {
    // Top
    const topIdx = (0 * width + x) * 4
    if (isBgPixel(topIdx)) {
      visited[x] = 1
      queue[tail++] = x
    }
    // Bottom
    const botP = (height - 1) * width + x
    const botIdx = botP * 4
    if (isBgPixel(botIdx) && !visited[botP]) {
      visited[botP] = 1
      queue[tail++] = botP
    }
  }

  // Left and Right columns
  for (let y = 1; y < height - 1; y++) {
    // Left
    const leftP = y * width
    const leftIdx = leftP * 4
    if (isBgPixel(leftIdx) && !visited[leftP]) {
      visited[leftP] = 1
      queue[tail++] = leftP
    }
    // Right
    const rightP = y * width + (width - 1)
    const rightIdx = rightP * 4
    if (isBgPixel(rightIdx) && !visited[rightP]) {
      visited[rightP] = 1
      queue[tail++] = rightP
    }
  }

  // BFS / Flood-fill connected component
  while (head < tail) {
    const p = queue[head++]
    const px = p % width
    const py = Math.floor(p / width)

    // Check 4-connected neighbors
    // Up
    if (py > 0) {
      const np = p - width
      if (!visited[np]) {
        if (isBgPixel(np * 4)) {
          visited[np] = 1
          queue[tail++] = np
        } else {
          visited[np] = 2
        }
      }
    }
    // Down
    if (py < height - 1) {
      const np = p + width
      if (!visited[np]) {
        if (isBgPixel(np * 4)) {
          visited[np] = 1
          queue[tail++] = np
        } else {
          visited[np] = 2
        }
      }
    }
    // Left
    if (px > 0) {
      const np = p - 1
      if (!visited[np]) {
        if (isBgPixel(np * 4)) {
          visited[np] = 1
          queue[tail++] = np
        } else {
          visited[np] = 2
        }
      }
    }
    // Right
    if (px < width - 1) {
      const np = p + 1
      if (!visited[np]) {
        if (isBgPixel(np * 4)) {
          visited[np] = 1
          queue[tail++] = np
        } else {
          visited[np] = 2
        }
      }
    }
  }

  // If flood-fill covered less than 5% of pixels, it might not be a plain studio background,
  // or if it covered 100%, the image might be empty.
  const bgCount = tail
  if (bgCount < totalPixels * 0.05) {
    // Minimal background detected, don't alter
    return null
  }

  // 3. Clear all connected background pixels to alpha = 0
  // Apply a subtle anti-aliased edge smoothing for edge transition pixels
  for (let p = 0; p < totalPixels; p++) {
    if (visited[p] === 1) {
      data[p * 4 + 3] = 0
    }
  }

  // Optional: 1-pixel feathering along boundary between visited=1 and visited!=1
  // to remove jagged edges
  const boundaryAlphaSteps: Array<{ p: number; alpha: number }> = []
  for (let p = 0; p < totalPixels; p++) {
    if (visited[p] === 2) {
      const px = p % width
      const py = Math.floor(p / width)
      // Count how many background neighbors it has
      let bgNeighbors = 0
      if (py > 0 && visited[p - width] === 1) bgNeighbors++
      if (py < height - 1 && visited[p + width] === 1) bgNeighbors++
      if (px > 0 && visited[p - 1] === 1) bgNeighbors++
      if (px < width - 1 && visited[p + 1] === 1) bgNeighbors++

      if (bgNeighbors > 0) {
        // Pixel is on the immediate border: blend alpha slightly according to color distance
        const idx = p * 4
        const dist = colorDistance(data[idx], data[idx + 1], data[idx + 2], avgR, avgG, avgB)
        // If it's close to the background color, fade it smoothly
        if (dist < effectiveTolerance * 1.5) {
          const ratio = Math.max(
            0.2,
            Math.min(1, (dist - effectiveTolerance * 0.4) / (effectiveTolerance * 1.1)),
          )
          boundaryAlphaSteps.push({ p, alpha: Math.round(data[idx + 3] * ratio) })
        }
      }
    }
  }

  for (const step of boundaryAlphaSteps) {
    data[step.p * 4 + 3] = step.alpha
  }

  ctx.putImageData(imgData, 0, 0)
  return canvas.toDataURL('image/png')
}

/**
 * Loads an image with CORS anonymous, processes background removal, and caches the result.
 */
export async function getCleanBikeImage(
  rawUrl: string,
  options: RemoveBackgroundOptions = {},
): Promise<string> {
  const normalized = normalizeBikeImageUrl(rawUrl)
  if (!normalized) return ''

  if (processedImageCache.has(normalized)) {
    return processedImageCache.get(normalized)!
  }

  return new Promise<string>((resolve) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'

    img.onload = () => {
      try {
        const transparentDataUrl = removeStudioBackground(img, options)
        if (transparentDataUrl) {
          processedImageCache.set(normalized, transparentDataUrl)
          resolve(transparentDataUrl)
          return
        }
      } catch (err) {
        console.warn('Background removal failed, fallback to original:', err)
      }
      // If flood-fill returned null or failed, resolve normalized original
      processedImageCache.set(normalized, normalized)
      resolve(normalized)
    }

    img.onerror = () => {
      // If crossOrigin failed or request errored, resolve original without CORS
      processedImageCache.set(normalized, normalized)
      resolve(normalized)
    }

    img.src = normalized
  })
}
