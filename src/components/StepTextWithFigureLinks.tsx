import React from 'react'
import { parseStepTokens, type OrderedInstructionPhoto } from '@/lib/workInstructionFigures'
import { Eye } from 'lucide-react'

interface StepTextWithFigureLinksProps {
  text: string
  availableFigures: OrderedInstructionPhoto[]
  onOpenFigure: (fig: OrderedInstructionPhoto) => void
  className?: string
}

export const StepTextWithFigureLinks: React.FC<StepTextWithFigureLinksProps> = ({
  text,
  availableFigures,
  onOpenFigure,
  className = '',
}) => {
  const tokens = parseStepTokens(text)

  return (
    <span className={className}>
      {tokens.map((token, idx) => {
        if (token.type === 'text') {
          return <React.Fragment key={idx}>{token.raw}</React.Fragment>
        }

        // Figure reference token
        const targetFig = availableFigures.find((f) => f.figureNumber === token.figureNumber)

        if (!targetFig) {
          // If figure doesn't exist, show normal unclickable text without breaking anything
          return (
            <span key={idx} className="font-semibold text-neutral-800">
              {token.raw}
            </span>
          )
        }

        // Figure exists: render clickable chip / social-media-style tag
        return (
          <button
            key={idx}
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              onOpenFigure(targetFig)
            }}
            title={`View ${targetFig.figureLabel}${targetFig.caption ? `: ${targetFig.caption}` : ''}`}
            className="inline-flex items-center gap-1 mx-1 px-2 py-0.5 rounded-full bg-black text-white hover:bg-neutral-800 transition text-[11px] font-mono font-bold align-baseline shadow-2xs hover:scale-105 active:scale-95 focus:outline-none focus:ring-1 focus:ring-black cursor-pointer"
          >
            <Eye className="w-3 h-3 shrink-0" />
            <span>{token.raw}</span>
            {targetFig.annotations.length > 0 && (
              <span className="w-1.5 h-1.5 rounded-full bg-green-400 shrink-0" title="Has marker" />
            )}
          </button>
        )
      })}
    </span>
  )
}
