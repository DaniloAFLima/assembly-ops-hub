import React, { useState, useEffect } from 'react'
import { Bike } from 'lucide-react'
import { cn } from '@/lib/utils'
import { getCleanBikeImage, normalizeBikeImageUrl } from '@/lib/imageProcessing'

interface ProductImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  src?: string | null
  alt: string
  /**
   * Extra wrapper classes for the outer container
   */
  containerClassName?: string
  /**
   * Class name for fallback icon when image fails or is missing
   */
  fallbackIconClassName?: string
  /**
   * Remove background using border-connected flood-fill on canvas.
   * Defaults to true.
   */
  removeBackground?: boolean
  /**
   * Color distance tolerance for flood-fill (default: 34)
   */
  tolerance?: number
  /**
   * Display a clean subtle neutral background behind bike (e.g. gray-50/white)
   * Defaults to true
   */
  neutralBackdrop?: boolean
}

export function ProductImage({
  src,
  alt,
  className,
  containerClassName,
  fallbackIconClassName,
  removeBackground = true,
  tolerance,
  neutralBackdrop = false,
  ...rest
}: ProductImageProps) {
  const [displaySrc, setDisplaySrc] = useState<string>('')
  const [isLoading, setIsLoading] = useState<boolean>(true)
  const [hasError, setHasError] = useState<boolean>(false)

  useEffect(() => {
    let isCancelled = false

    if (!src) {
      setDisplaySrc('')
      setIsLoading(false)
      setHasError(false)
      return
    }

    const highResUrl = normalizeBikeImageUrl(src)
    setIsLoading(true)
    setHasError(false)

    if (!removeBackground) {
      setDisplaySrc(highResUrl)
      setIsLoading(false)
      return
    }

    getCleanBikeImage(highResUrl, { tolerance })
      .then((processed) => {
        if (!isCancelled) {
          setDisplaySrc(processed || highResUrl)
          setIsLoading(false)
        }
      })
      .catch(() => {
        if (!isCancelled) {
          setDisplaySrc(highResUrl)
          setIsLoading(false)
        }
      })

    return () => {
      isCancelled = true
    }
  }, [src, removeBackground, tolerance])

  if (!src || hasError) {
    return (
      <div
        className={cn(
          'w-full h-full flex items-center justify-center bg-gray-50/80 rounded-lg text-gray-300',
          neutralBackdrop && 'bg-gray-50/60',
          containerClassName,
        )}
      >
        <Bike className={cn('w-8 h-8 text-gray-300', fallbackIconClassName)} />
      </div>
    )
  }

  return (
    <div
      className={cn(
        'relative w-full h-full flex items-center justify-center overflow-hidden',
        neutralBackdrop && 'bg-gradient-to-b from-gray-50/80 via-white to-gray-50/50',
        containerClassName,
      )}
    >
      {/* Skeleton / placeholder loader while processing/loading */}
      {isLoading && (
        <div className="absolute inset-0 bg-gray-100/60 animate-pulse flex items-center justify-center z-0">
          <Bike className="w-6 h-6 text-gray-300/60" />
        </div>
      )}

      {displaySrc && (
        <img
          src={displaySrc}
          alt={alt}
          onError={() => {
            // If the processed or high res fails, try fallback or show error icon
            if (displaySrc !== src) {
              setDisplaySrc(src)
            } else {
              setHasError(true)
            }
          }}
          className={cn(
            'object-contain transition-opacity duration-300 relative z-1',
            isLoading ? 'opacity-0' : 'opacity-100',
            className,
          )}
          {...rest}
        />
      )}
    </div>
  )
}
export default ProductImage
