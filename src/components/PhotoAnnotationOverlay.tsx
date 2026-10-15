import React from 'react'
import type { PhotoAnnotation } from '@/types/assembly'

interface PhotoAnnotationOverlayProps {
  annotations: PhotoAnnotation[]
  onAddAnnotation?: (annotation: Omit<PhotoAnnotation, 'id'>) => void
  onRemoveAnnotation?: (id: string) => void
  isEditable?: boolean
  selectedType?: 'arrow' | 'circle'
  selectedColor?: 'black' | 'green'
  className?: string
}

export const PhotoAnnotationOverlay: React.FC<PhotoAnnotationOverlayProps> = ({
  annotations,
  onAddAnnotation,
  onRemoveAnnotation,
  isEditable = false,
  selectedType = 'arrow',
  selectedColor = 'green',
  className = '',
}) => {
  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isEditable || !onAddAnnotation) return
    const rect = e.currentTarget.getBoundingClientRect()
    const x = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100))
    const y = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100))

    onAddAnnotation({
      type: selectedType,
      color: selectedColor,
      x: Number(x.toFixed(2)),
      y: Number(y.toFixed(2)),
    })
  }

  return (
    <div
      onClick={handleClick}
      className={`absolute inset-0 pointer-events-auto select-none ${
        isEditable ? 'cursor-crosshair' : 'pointer-events-none'
      } ${className}`}
    >
      <svg
        className="w-full h-full pointer-events-none"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
      >
        <defs>
          <filter id="annotation-shadow" x="-30%" y="-30%" width="160%" height="160%">
            <feDropShadow
              dx="0"
              dy="0.5"
              stdDeviation="0.6"
              floodColor="#000000"
              floodOpacity="0.8"
            />
          </filter>
        </defs>

        {annotations.map((ann) => {
          const colorHex = ann.color === 'green' ? '#16a34a' : '#000000'
          const strokeContrast = ann.color === 'green' ? '#ffffff' : '#ffffff'

          if (ann.type === 'circle') {
            return (
              <g key={ann.id} filter="url(#annotation-shadow)">
                {/* Outer contrast stroke */}
                <circle
                  cx={ann.x}
                  cy={ann.y}
                  r="4.2"
                  fill="none"
                  stroke={strokeContrast}
                  strokeWidth="1.2"
                  vectorEffect="non-scaling-stroke"
                />
                {/* Main themed circle */}
                <circle
                  cx={ann.x}
                  cy={ann.y}
                  r="4.2"
                  fill={ann.color === 'green' ? 'rgba(22, 163, 74, 0.2)' : 'rgba(0, 0, 0, 0.2)'}
                  stroke={colorHex}
                  strokeWidth="0.8"
                  vectorEffect="non-scaling-stroke"
                />
                {/* Center focus cross / dot */}
                <circle
                  cx={ann.x}
                  cy={ann.y}
                  r="0.8"
                  fill={colorHex}
                  stroke={strokeContrast}
                  strokeWidth="0.3"
                  vectorEffect="non-scaling-stroke"
                />
              </g>
            )
          }

          // Arrow pointing directly at (x, y)
          // The arrow originates from (x - 7, y - 7) and points at (x, y)
          const startX = Math.max(1, ann.x - 7)
          const startY = Math.max(1, ann.y - 7)
          const endX = ann.x
          const endY = ann.y

          return (
            <g key={ann.id} filter="url(#annotation-shadow)">
              {/* White contrast outline for arrow shaft */}
              <line
                x1={startX}
                y1={startY}
                x2={endX}
                y2={endY}
                stroke={strokeContrast}
                strokeWidth="1.4"
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
              />
              {/* Main colored arrow shaft */}
              <line
                x1={startX}
                y1={startY}
                x2={endX}
                y2={endY}
                stroke={colorHex}
                strokeWidth="0.8"
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
              />
              {/* Arrowhead pointing exactly at (endX, endY) */}
              <polygon
                points={`
                  ${endX},${endY}
                  ${endX - 2.8},${endY - 0.7}
                  ${endX - 2.2},${endY - 2.2}
                  ${endX - 0.7},${endY - 2.8}
                `}
                fill={colorHex}
                stroke={strokeContrast}
                strokeWidth="0.3"
                vectorEffect="non-scaling-stroke"
              />
            </g>
          )
        })}
      </svg>

      {/* Delete badges if in edit mode */}
      {isEditable &&
        onRemoveAnnotation &&
        annotations.map((ann) => (
          <button
            key={`btn-${ann.id}`}
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              onRemoveAnnotation(ann.id)
            }}
            style={{ left: `${ann.x}%`, top: `${ann.y}%` }}
            title="Remove marker"
            className="absolute -translate-x-1/2 -translate-y-1/2 z-20 w-4 h-4 rounded-full bg-red-600 text-white text-[9px] font-bold flex items-center justify-center shadow hover:scale-125 transition pointer-events-auto border border-white"
          >
            ×
          </button>
        ))}
    </div>
  )
}
