/**
 * Client-side image compression and format normalization utility.
 *
 * Requirements:
 * 1. Automatically resize images exceeding max dimension (~2000px) down to fit, preserving aspect ratio.
 * 2. Convert / re-encode to JPEG (quality ~0.85).
 * 3. Handle Apple iPhone HEIC/HEIF photos by converting them to standard JPEG before upload.
 *    - Uses browser native HEIC decode when available (Safari 17+ on iOS/macOS).
 *    - Gracefully falls back to dynamically loading heic2any from CDN when native decode is not available.
 * 4. Small enough images (< 2000px and under modest size in standard web formats like JPG/PNG/WebP)
 *    do not undergo unnecessary re-processing.
 */

const MAX_WIDTH_OR_HEIGHT = 2000
const JPEG_QUALITY = 0.85
const SMALL_IMAGE_THRESHOLD_BYTES = 1024 * 1024 // 1MB

/**
 * Checks whether a given file is a HEIC or HEIF image based on MIME type or extension.
 */
export function isHeicFile(file: File | Blob): boolean {
  const type = file.type?.toLowerCase() || ''
  if (type.includes('heic') || type.includes('heif')) {
    return true
  }
  if ('name' in file && typeof file.name === 'string') {
    const ext = file.name.split('.').pop()?.toLowerCase() || ''
    return ext === 'heic' || ext === 'heif'
  }
  return false
}

/**
 * Lazy loads heic2any script from CDN if needed and caches the promise.
 */
let heic2anyLoaderPromise: Promise<unknown> | null = null
function loadHeic2Any(): Promise<unknown> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Window not available'))
  }
  const win = window as unknown as { heic2any?: unknown }
  if (win.heic2any) {
    return Promise.resolve(win.heic2any)
  }
  if (heic2anyLoaderPromise) {
    return heic2anyLoaderPromise
  }

  heic2anyLoaderPromise = new Promise((resolve, reject) => {
    // Check if script tag already exists
    const existing = document.querySelector('script[data-lib="heic2any"]')
    if (existing) {
      existing.addEventListener('load', () =>
        resolve((window as unknown as { heic2any?: unknown }).heic2any),
      )
      existing.addEventListener('error', (e) => reject(e))
      return
    }

    const script = document.createElement('script')
    script.src = 'https://cdn.jsdelivr.net/npm/heic2any@0.0.4/dist/heic2any.min.js'
    script.setAttribute('data-lib', 'heic2any')
    script.async = true
    script.onload = () => {
      resolve((window as unknown as { heic2any?: unknown }).heic2any)
    }
    script.onerror = () => {
      // Fallback mirror if jsdelivr fails
      const fallbackScript = document.createElement('script')
      fallbackScript.src = 'https://unpkg.com/heic2any@0.0.4/dist/heic2any.min.js'
      fallbackScript.async = true
      fallbackScript.onload = () => {
        resolve((window as unknown as { heic2any?: unknown }).heic2any)
      }
      fallbackScript.onerror = () => {
        reject(new Error('Failed to load HEIC converter library.'))
      }
      document.head.appendChild(fallbackScript)
    }
    document.head.appendChild(script)
  })

  return heic2anyLoaderPromise
}

/**
 * Converts a HEIC/HEIF file into a standard JPEG blob.
 * First tries native Safari decoding via createImageBitmap / Image element.
 * If that fails (or on Chrome/Firefox where HEIC is not natively supported), falls back to heic2any.
 */
async function convertHeicToJpegBlob(file: File): Promise<Blob> {
  // Attempt 1: Native browser decode (Safari / iOS 17+)
  if (typeof window !== 'undefined' && 'createImageBitmap' in window) {
    try {
      const bitmap = await createImageBitmap(file)
      const canvas = document.createElement('canvas')
      canvas.width = bitmap.width
      canvas.height = bitmap.height
      const ctx = canvas.getContext('2d')
      if (ctx) {
        ctx.drawImage(bitmap, 0, 0)
        bitmap.close()
        const blob = await new Promise<Blob | null>((resolve) => {
          canvas.toBlob((b) => resolve(b), 'image/jpeg', JPEG_QUALITY)
        })
        if (blob) {
          return blob
        }
      }
    } catch {
      // Native decode failed, continue to fallback
    }
  }

  // Attempt 2: Fallback to heic2any via dynamic load
  await loadHeic2Any()
  const win = window as unknown as {
    heic2any?: (options: { blob: Blob; toType: string; quality?: number }) => Promise<Blob | Blob[]>
  }
  if (!win.heic2any) {
    throw new Error('HEIC conversion is not available in this browser.')
  }

  const result = await win.heic2any({
    blob: file,
    toType: 'image/jpeg',
    quality: JPEG_QUALITY,
  })

  if (Array.isArray(result)) {
    return result[0]
  }
  return result
}

/**
 * Loads a Blob or File into an HTMLImageElement for canvas drawing.
 */
function loadImageFromBlob(blob: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob)
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(url)
      resolve(img)
    }
    img.onerror = (err) => {
      URL.revokeObjectURL(url)
      reject(new Error('Failed to decode image data: ' + String(err)))
    }
    img.src = url
  })
}

export interface CompressImageOptions {
  maxDimension?: number
  quality?: number
}

/**
 * Main compression and normalization function for client-side uploads.
 *
 * Rules:
 * - If the file is HEIC/HEIF: always converts to JPG.
 * - If the image is large (>2000px in either dimension or file size > 1MB):
 *   resizes down to max 2000px and converts to JPG with 0.85 quality.
 * - Small standard images (e.g. 800x600 JPG/PNG < 1MB) are preserved as-is without unnecessary re-encoding.
 * - Output File retains a sanitized .jpg filename.
 */
export async function compressAndNormalizeImage(
  file: File,
  options?: CompressImageOptions,
): Promise<File> {
  const maxDim = options?.maxDimension ?? MAX_WIDTH_OR_HEIGHT
  const quality = options?.quality ?? JPEG_QUALITY

  let sourceBlob: Blob = file
  const isHeic = isHeicFile(file)

  // Step 1: If it's a HEIC file, convert to JPEG blob first
  if (isHeic) {
    sourceBlob = await convertHeicToJpegBlob(file)
  }

  // Step 2: Load into Image element to inspect dimensions
  const img = await loadImageFromBlob(sourceBlob)
  const origWidth = img.naturalWidth || img.width
  const origHeight = img.naturalHeight || img.height

  const needsResize = origWidth > maxDim || origHeight > maxDim
  const isTooLargeFile = file.size > SMALL_IMAGE_THRESHOLD_BYTES
  const isNonStandardFormat =
    isHeic ||
    (!file.type.includes('jpeg') && !file.type.includes('png') && !file.type.includes('webp'))

  // If already small and in standard format, don't reprocess unnecessarily
  if (!isHeic && !needsResize && !isTooLargeFile && !isNonStandardFormat) {
    return file
  }

  // Step 3: Compute target dimensions preserving aspect ratio
  let targetWidth = origWidth
  let targetHeight = origHeight

  if (needsResize) {
    if (origWidth >= origHeight) {
      targetWidth = maxDim
      targetHeight = Math.round((origHeight * maxDim) / origWidth)
    } else {
      targetHeight = maxDim
      targetWidth = Math.round((origWidth * maxDim) / origHeight)
    }
  }

  // Step 4: Draw onto canvas and export to JPEG
  const canvas = document.createElement('canvas')
  canvas.width = targetWidth
  canvas.height = targetHeight
  const ctx = canvas.getContext('2d')

  if (!ctx) {
    throw new Error('Canvas 2D context not available')
  }

  // Use crisp image smoothing
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(img, 0, 0, targetWidth, targetHeight)

  const outputBlob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob((b) => resolve(b), 'image/jpeg', quality)
  })

  if (!outputBlob) {
    throw new Error('Failed to generate compressed JPEG blob')
  }

  // Build clean .jpg filename
  const baseName = file.name.replace(/\.[^/.]+$/, '') || 'photo'
  const newFilename = `${baseName}.jpg`

  return new File([outputBlob], newFilename, {
    type: 'image/jpeg',
    lastModified: Date.now(),
  })
}
