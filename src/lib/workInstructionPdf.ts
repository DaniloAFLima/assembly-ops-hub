import { workInstructionsService, instructionStepsService } from '@/services/assembly'
import type {
  WorkInstruction,
  InstructionStep,
  BikeModel,
  Workstation,
  PhotoAnnotation,
} from '@/types/assembly'
import { getOrderedInstructionPhotos, getReferencedFigures } from './workInstructionFigures'

interface GeneratePdfOptions {
  instruction: WorkInstruction
  steps: InstructionStep[]
  model?: BikeModel
  station?: Workstation
}

function renderSvgAnnotations(annotations: PhotoAnnotation[]): string {
  if (!annotations || annotations.length === 0) return ''

  const svgItems = annotations
    .map((ann) => {
      const colorHex = ann.color === 'green' ? '#16a34a' : '#000000'
      const strokeContrast = '#ffffff'

      if (ann.type === 'circle') {
        return `
          <g filter="drop-shadow(0px 1px 1.5px rgba(0,0,0,0.8))">
            <circle cx="${ann.x}" cy="${ann.y}" r="4.2" fill="none" stroke="${strokeContrast}" stroke-width="1.2" vector-effect="non-scaling-stroke" />
            <circle cx="${ann.x}" cy="${ann.y}" r="4.2" fill="${
              ann.color === 'green' ? 'rgba(22, 163, 74, 0.25)' : 'rgba(0, 0, 0, 0.25)'
            }" stroke="${colorHex}" stroke-width="0.8" vector-effect="non-scaling-stroke" />
            <circle cx="${ann.x}" cy="${ann.y}" r="0.8" fill="${colorHex}" stroke="${strokeContrast}" stroke-width="0.3" vector-effect="non-scaling-stroke" />
          </g>
        `
      }

      // Arrow
      const startX = Math.max(1, ann.x - 7)
      const startY = Math.max(1, ann.y - 7)
      const endX = ann.x
      const endY = ann.y

      return `
        <g filter="drop-shadow(0px 1px 1.5px rgba(0,0,0,0.8))">
          <line x1="${startX}" y1="${startY}" x2="${endX}" y2="${endY}" stroke="${strokeContrast}" stroke-width="1.4" stroke-linecap="round" vector-effect="non-scaling-stroke" />
          <line x1="${startX}" y1="${startY}" x2="${endX}" y2="${endY}" stroke="${colorHex}" stroke-width="0.8" stroke-linecap="round" vector-effect="non-scaling-stroke" />
          <polygon points="${endX},${endY} ${endX - 2.8},${endY - 0.7} ${endX - 2.2},${endY - 2.2} ${endX - 0.7},${endY - 2.8}" fill="${colorHex}" stroke="${strokeContrast}" stroke-width="0.3" vector-effect="non-scaling-stroke" />
        </g>
      `
    })
    .join('')

  return `
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" style="position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; z-index: 10;">
      ${svgItems}
    </svg>
  `
}

export function printWorkInstructionPdf({
  instruction,
  steps,
  model,
  station,
}: GeneratePdfOptions) {
  const modelName = model?.name || 'All Compatible E-Bike Models'
  const modelYear = model?.year ? `(${model.year})` : ''
  const stationName = station?.name || 'General Assembly Workstation'
  const videoUrl = instruction.video ? workInstructionsService.getVideoUrl(instruction) : ''

  // Ordered photos with sequential figure numbers and annotations
  const orderedPhotos = getOrderedInstructionPhotos(instruction, (inst, fname) =>
    workInstructionsService.getPhotoUrl(inst, fname),
  )

  // Sort steps by step_number
  const sortedSteps = [...steps].sort((a, b) => (a.step_number || 0) - (b.step_number || 0))

  const printWindow = window.open('', '_blank', 'width=1000,height=900')
  if (!printWindow) {
    alert('Please allow popups for this site to open and print the Work Instruction PDF.')
    return
  }

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>SOP: ${instruction.title} — Eco Bike TWI Standard</title>
  <style>
    @page {
      size: A4 portrait;
      margin: 10mm 10mm 10mm 25mm;
    }
    *, *::before, *::after {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }
    html, body {
      background: #ffffff;
      color: #0a0a0a;
    }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      line-height: 1.35;
      font-size: 10.5pt;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }

    /* Screen preview canvas — mimics A4 page with 25mm left binding margin and 10mm other margins */
    @media screen {
      body {
        background: #e5e5e5;
      }
      .page-canvas {
        width: 210mm;
        min-height: 297mm;
        margin: 20px auto;
        background: #ffffff;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
        padding-top: 10mm;
        padding-right: 10mm;
        padding-bottom: 10mm;
        padding-left: 25mm;
        box-sizing: border-box;
      }
    }
    .mono {
      font-family: "SFMono-Regular", Consolas, "Liberation Mono", Menlo, Courier, monospace;
    }

    /* Print Header Banner */
    .header {
      border: 2px solid #000000;
      padding: 12px 14px;
      margin-bottom: 14px;
      background: #ffffff;
    }
    .header-top {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      border-bottom: 1.5px solid #000000;
      padding-bottom: 8px;
      margin-bottom: 8px;
    }
    .brand {
      display: flex;
      flex-direction: column;
    }
    .brand-title {
      font-size: 14pt;
      font-weight: 900;
      letter-spacing: -0.5px;
      text-transform: uppercase;
    }
    .brand-sub {
      font-size: 7.5pt;
      font-family: "SFMono-Regular", Consolas, monospace;
      color: #404040;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    .doc-meta {
      text-align: right;
      font-family: "SFMono-Regular", Consolas, monospace;
      font-size: 7.5pt;
      line-height: 1.3;
    }
    .doc-meta strong {
      font-weight: 700;
      color: #000000;
    }

    .doc-title-row {
      margin-top: 4px;
    }
    .doc-sop-badge {
      display: inline-block;
      background: #000000;
      color: #ffffff;
      font-family: "SFMono-Regular", Consolas, monospace;
      font-size: 7.5pt;
      font-weight: 700;
      padding: 2px 6px;
      text-transform: uppercase;
      margin-bottom: 4px;
      letter-spacing: 0.5px;
    }
    .doc-title {
      font-size: 15pt;
      font-weight: 800;
      color: #000000;
      line-height: 1.15;
    }

    /* Target Specs Grid */
    .specs-grid {
      display: grid;
      grid-template-columns: 2fr 2fr 1fr;
      border: 1.5px solid #000000;
      background: #f5f5f5;
      margin-bottom: 14px;
      page-break-inside: avoid;
    }
    .spec-cell {
      padding: 6px 10px;
      border-right: 1.5px solid #000000;
    }
    .spec-cell:last-child {
      border-right: none;
    }
    .spec-label {
      font-family: "SFMono-Regular", Consolas, monospace;
      font-size: 7pt;
      text-transform: uppercase;
      color: #525252;
      font-weight: 700;
      letter-spacing: 0.5px;
      display: block;
      margin-bottom: 2px;
    }
    .spec-value {
      font-size: 9.5pt;
      font-weight: 700;
      color: #000000;
    }

    /* Overall TWI Key Point Callout */
    .critical-callout {
      border: 2px solid #000000;
      background: #ffffff;
      padding: 8px 12px;
      margin-bottom: 14px;
      display: flex;
      gap: 10px;
      align-items: flex-start;
      page-break-inside: avoid;
    }
    .callout-badge {
      background: #000000;
      color: #ffffff;
      font-family: "SFMono-Regular", Consolas, monospace;
      font-size: 7pt;
      font-weight: 800;
      padding: 3px 6px;
      text-transform: uppercase;
      white-space: nowrap;
      margin-top: 1px;
    }
    .callout-body {
      flex: 1;
    }
    .callout-label {
      font-family: "SFMono-Regular", Consolas, monospace;
      font-size: 7.5pt;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      display: block;
      color: #000000;
      margin-bottom: 2px;
    }
    .callout-text {
      font-size: 9.5pt;
      font-weight: 600;
      line-height: 1.25;
      color: #000000;
    }

    /* Overview description */
    .overview-box {
      border: 1px solid #737373;
      padding: 8px 10px;
      margin-bottom: 14px;
      font-size: 8.5pt;
      color: #262626;
      line-height: 1.35;
      background: #fafafa;
      page-break-inside: avoid;
    }
    .overview-title {
      font-family: "SFMono-Regular", Consolas, monospace;
      font-size: 7pt;
      font-weight: 800;
      text-transform: uppercase;
      color: #000000;
      margin-bottom: 3px;
      display: block;
    }

    /* Media link block (Video link / QR indicator) */
    .video-ref-bar {
      border: 1px dashed #000000;
      padding: 6px 10px;
      margin-bottom: 14px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-family: "SFMono-Regular", Consolas, monospace;
      font-size: 7.5pt;
      background: #ffffff;
      page-break-inside: avoid;
    }
    .video-ref-title {
      font-weight: 700;
      text-transform: uppercase;
    }
    .video-ref-url {
      color: #000000;
      text-decoration: underline;
      max-width: 480px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    /* TWI Steps Section */
    .section-title {
      font-family: "SFMono-Regular", Consolas, monospace;
      font-size: 9pt;
      font-weight: 900;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      border-bottom: 2px solid #000000;
      padding-bottom: 4px;
      margin-bottom: 10px;
      display: flex;
      justify-content: space-between;
      align-items: baseline;
    }
    .section-sub {
      font-size: 7.5pt;
      font-weight: 500;
      color: #525252;
    }

    /* TWI Table layout */
    .twi-table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 14px;
      page-break-inside: auto;
    }
    .twi-table thead {
      display: table-header-group;
      break-inside: avoid;
      page-break-inside: avoid;
    }
    .twi-table tbody {
      page-break-inside: auto;
    }
    .twi-table th {
      font-family: "SFMono-Regular", Consolas, monospace;
      font-size: 7pt;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      background: #000000;
      color: #ffffff;
      padding: 5px 8px;
      text-align: left;
      border: 1px solid #000000;
    }
    .twi-table td {
      border: 1px solid #737373;
      padding: 8px 8px;
      vertical-align: top;
      font-size: 8.5pt;
      break-inside: avoid;
      page-break-inside: avoid;
    }
    .twi-table tr {
      break-inside: avoid;
      page-break-inside: avoid;
    }
    .step-num-cell {
      text-align: center;
      width: 34px;
      min-width: 34px;
      background: #f5f5f5;
    }
    .step-num {
      display: inline-block;
      width: 22px;
      height: 22px;
      line-height: 22px;
      border-radius: 4px;
      background: #000000;
      color: #ffffff;
      font-family: "SFMono-Regular", Consolas, monospace;
      font-weight: 900;
      font-size: 8.5pt;
      text-align: center;
    }
    .step-act-col {
      width: 46%;
      min-width: 226px;
    }
    .step-act-text {
      font-weight: 700;
      font-size: 9pt;
      color: #000000;
      line-height: 1.25;
    }
    .step-key-col {
      width: 30%;
      background: #fafafa;
    }
    .key-badge {
      display: inline-block;
      background: #000000;
      color: #ffffff;
      font-family: "SFMono-Regular", Consolas, monospace;
      font-size: 6pt;
      font-weight: 800;
      padding: 1px 4px;
      border-radius: 2px;
      text-transform: uppercase;
      margin-bottom: 3px;
      letter-spacing: 0.5px;
    }
    .key-text {
      font-weight: 700;
      color: #000000;
      line-height: 1.2;
      font-size: 8.5pt;
    }
    .step-rsn-col {
      width: 24%;
    }
    .rsn-label {
      font-family: "SFMono-Regular", Consolas, monospace;
      font-size: 6.5pt;
      font-weight: 700;
      text-transform: uppercase;
      color: #525252;
      display: block;
      margin-bottom: 2px;
    }
    .rsn-text {
      font-style: italic;
      color: #262626;
      line-height: 1.25;
      font-size: 8pt;
    }

    /* Step visual photo column */
    .step-photo-container {
      margin-top: 6px;
      display: flex;
      flex-direction: column;
      gap: 6px;
      width: 210px;
    }
    .step-photo-item {
      display: flex;
      flex-direction: column;
      width: 210px;
      break-inside: avoid;
      page-break-inside: avoid;
    }
    .step-photo-frame {
      position: relative;
      width: 210px;
      height: 210px;
      background: #ffffff;
      border: 1px solid #000000;
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
      box-sizing: border-box;
    }
    .step-photo-thumb {
      max-width: 100%;
      max-height: 100%;
      width: auto;
      height: auto;
      object-fit: contain;
      display: block;
      margin: auto;
    }
    .step-fig-badge {
      position: absolute;
      top: 2px;
      left: 2px;
      background: #000000;
      color: #ffffff;
      font-family: "SFMono-Regular", Consolas, monospace;
      font-size: 6pt;
      font-weight: 800;
      padding: 1px 3px;
      border-radius: 2px;
      text-transform: uppercase;
      z-index: 20;
      line-height: 1.1;
      letter-spacing: 0.3px;
    }
    .step-caption {
      font-size: 6.5pt;
      color: #525252;
      margin-top: 2px;
      line-height: 1.15;
      word-break: break-word;
      width: 210px;
    }

    /* Visual Reference Gallery */
    .gallery-section {
      margin-top: 14px;
      break-inside: auto;
      page-break-inside: auto;
    }
    .gallery-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 10px;
      margin-bottom: 14px;
      align-items: start;
    }
    .gallery-item {
      border: 1.5px solid #000000;
      padding: 6px;
      background: #ffffff;
      break-inside: avoid;
      page-break-inside: avoid;
      display: flex;
      flex-direction: column;
    }
    .gallery-badge {
      display: inline-block;
      background: #000000;
      color: #ffffff;
      font-family: "SFMono-Regular", Consolas, monospace;
      font-size: 7.5pt;
      font-weight: 800;
      padding: 2px 6px;
      border-radius: 2px;
      margin-bottom: 4px;
      text-transform: uppercase;
      align-self: flex-start;
    }
    .gallery-img-wrapper {
      position: relative;
      width: 100%;
      height: 260px;
      background: #ffffff;
      border: 1px solid #737373;
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
      box-sizing: border-box;
    }
    .gallery-img-container {
      position: relative;
      display: inline-block;
      max-width: 100%;
      max-height: 100%;
      line-height: 0;
    }
    .gallery-img {
      max-width: 100%;
      max-height: 260px;
      width: auto;
      height: auto;
      object-fit: contain;
      display: block;
      margin: auto;
    }
    .gallery-caption {
      font-family: "SFMono-Regular", Consolas, monospace;
      font-size: 7.5pt;
      color: #000000;
      padding: 5px 2px 2px 2px;
      line-height: 1.25;
      word-break: break-word;
    }

    /* Footer Sign-off Block */
    .footer-signoff {
      border-top: 2px solid #000000;
      padding-top: 10px;
      margin-top: 16px;
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 16px;
      font-family: "SFMono-Regular", Consolas, monospace;
      font-size: 7.5pt;
      page-break-inside: avoid;
    }
    .signoff-box {
      border-bottom: 1px solid #000000;
      padding-bottom: 28px;
      position: relative;
    }
    .signoff-label {
      text-transform: uppercase;
      font-weight: 700;
      color: #525252;
      font-size: 6.5pt;
      display: block;
      margin-bottom: 2px;
    }
    .signoff-note {
      position: absolute;
      bottom: 2px;
      left: 0;
      font-size: 6.5pt;
      color: #737373;
    }

    /* Print control toolbar (hidden in print) */
    .no-print {
      background: #171717;
      color: #ffffff;
      padding: 10px 16px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      position: sticky;
      top: 0;
      z-index: 999;
      box-shadow: 0 2px 6px rgba(0,0,0,0.2);
    }
    .no-print button {
      background: #ffffff;
      color: #000000;
      font-family: "SFMono-Regular", Consolas, monospace;
      font-weight: 800;
      font-size: 9pt;
      border: none;
      padding: 6px 14px;
      cursor: pointer;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    .no-print button:hover {
      background: #e5e5e5;
    }

    /* Print media rules */
    @media print {
      html, body {
        margin: 0 !important;
        padding: 0 !important;
        background: #ffffff !important;
        width: auto !important;
      }
      .page-canvas {
        margin: 0 !important;
        padding: 0 !important;
        width: 100% !important;
        min-height: auto !important;
        box-shadow: none !important;
        background: transparent !important;
      }
      .no-print {
        display: none !important;
      }
      .header,
      .specs-grid,
      .critical-callout,
      .overview-box,
      .video-ref-bar,
      .section-title,
      .footer-signoff {
        break-inside: avoid;
        page-break-inside: avoid;
      }
      .twi-table tr {
        break-inside: avoid;
        page-break-inside: avoid;
      }
      .gallery-item {
        break-inside: avoid;
        page-break-inside: avoid;
      }
    }
  </style>
</head>
<body>
  <!-- Print Controls Toolbar -->
  <div class="no-print">
    <div style="font-family: 'SFMono-Regular', Consolas, monospace; font-size: 9pt;">
      <strong>Eco Bike Work Instruction Sheet</strong> — Standard Work Combination Sheet (TWI)
    </div>
    <div>
      <button onclick="window.print()">Print / Save as PDF</button>
      <button onclick="window.close()" style="background: transparent; color: #fff; margin-left: 8px; border: 1px solid #525252;">Close</button>
    </div>
  </div>

  <!-- A4 Page Container (Screen preview padding + print margins) -->
  <div class="page-canvas">

  <!-- Header Banner -->
  <header class="header">
    <div class="header-top">
      <div class="brand">
        <span class="brand-title">Eco Bike AB</span>
        <span class="brand-sub">Gothenburg Assembly Plant • Quality Management System</span>
      </div>
      <div class="doc-meta">
        <div>DOC: <strong>SOP-TWI-${instruction.id.slice(-6).toUpperCase()}</strong></div>
        <div>REV: <strong>2026.1</strong></div>
        <div>DATE: <strong>${new Date().toLocaleDateString('en-GB')}</strong></div>
        <div>STATUS: <strong>RELEASED / ACTIVE</strong></div>
      </div>
    </div>

    <div class="doc-title-row">
      <span class="doc-sop-badge">Standard Operating Procedure • TWI Job Instruction</span>
      <h1 class="doc-title">${escapeHtml(instruction.title)}</h1>
    </div>
  </header>

  <!-- Key Target Specifications Grid -->
  <section class="specs-grid">
    <div class="spec-cell">
      <span class="spec-label">Target E-Bike Model</span>
      <div class="spec-value">${escapeHtml(modelName)} ${escapeHtml(modelYear)}</div>
    </div>
    <div class="spec-cell">
      <span class="spec-label">Workstation</span>
      <div class="spec-value">${escapeHtml(stationName)}</div>
    </div>
    <div class="spec-cell">
      <span class="spec-label">Standard Pace</span>
      <div class="spec-value mono">${instruction.duration_seconds ? formatDuration(instruction.duration_seconds) : 'Standard Pace'}</div>
    </div>
  </section>

  <!-- Instruction-level TWI Key Point Callout -->
  ${
    instruction.key_point
      ? `
  <section class="critical-callout">
    <span class="callout-badge">Safety & Quality Critical</span>
    <div class="callout-body">
      <span class="callout-label">TWI Key Point (Critical Attention Focus):</span>
      <div class="callout-text">${escapeHtml(instruction.key_point)}</div>
    </div>
  </section>`
      : ''
  }

  <!-- Description / Procedure Checkpoints -->
  ${
    instruction.description
      ? `
  <section class="overview-box">
    <span class="overview-title">Process Scope & Pre-requisites</span>
    <p>${escapeHtml(instruction.description).replace(/\n/g, '<br>')}</p>
  </section>`
      : ''
  }

  <!-- Video SOP Reference Bar -->
  ${
    videoUrl
      ? `
  <div class="video-ref-bar">
    <div>
      <span class="video-ref-title">Digital Video Reference:</span>
      <span style="color: #525252; margin-left: 4px;">Direct training clip available on workstation terminal</span>
    </div>
    <div class="video-ref-url mono">${escapeHtml(videoUrl)}</div>
  </div>`
      : ''
  }

  <!-- TWI STEPS SEQUENCE TABLE -->
  <section>
    <div class="section-title">
      <span>Assembly Execution Steps (TWI Standard Sequence)</span>
      <span class="section-sub">${sortedSteps.length} Sequential Execution ${sortedSteps.length === 1 ? 'Step' : 'Steps'}</span>
    </div>

    ${
      sortedSteps.length > 0
        ? `
    <table class="twi-table">
      <thead>
        <tr>
          <th style="width: 34px; text-align: center;">#</th>
          <th class="step-act-col">1. Important Step (What to do)</th>
          <th class="step-key-col">2. Key Point (How to do it — Quality &amp; Safety)</th>
          <th class="step-rsn-col">3. Reason (Why it matters)</th>
        </tr>
      </thead>
      <tbody>
        ${sortedSteps
          .map((st) => {
            const stepPhotoUrl = st.photo ? instructionStepsService.getPhotoUrl(st) : ''

            // Matched figure from instruction photos if step photo points to one
            const matchedInstructionPhoto = st.photo
              ? orderedPhotos.find((f) => f.filename === st.photo)
              : undefined

            const stepAnnotations = matchedInstructionPhoto?.annotations || []

            // Figures referenced inside step text ("as per Figure N", "Figure 2", etc.)
            const referencedFigures = getReferencedFigures(st.text || '', orderedPhotos)

            // Collect all visual items to display inside this step's photo column:
            // 1. Dedicated step photo (if exists)
            // 2. Referenced figures that are not identical to step photo
            const visualItems: Array<{
              url: string
              figureLabel?: string
              caption?: string
              annotations: PhotoAnnotation[]
              alt: string
            }> = []

            if (stepPhotoUrl) {
              visualItems.push({
                url: stepPhotoUrl,
                figureLabel: matchedInstructionPhoto?.figureLabel,
                caption: st.photo_caption || matchedInstructionPhoto?.caption || '',
                annotations: stepAnnotations,
                alt: st.photo_caption || `Step ${st.step_number}`,
              })
            }

            for (const fig of referencedFigures) {
              if (st.photo && matchedInstructionPhoto?.figureNumber === fig.figureNumber) {
                continue
              }
              visualItems.push({
                url: fig.url,
                figureLabel: fig.figureLabel,
                caption: fig.caption || '',
                annotations: fig.annotations || [],
                alt: fig.caption || fig.figureLabel,
              })
            }

            return `
        <tr>
          <td class="step-num-cell">
            <span class="step-num">${st.step_number || 1}</span>
          </td>
          <td class="step-act-col">
            <div class="step-act-text">${escapeHtml(st.text || 'Perform assembly step')}</div>
            ${
              visualItems.length > 0
                ? `
              <div class="step-photo-container">
                ${visualItems
                  .map(
                    (vItem) => `
                  <div class="step-photo-item">
                    <div class="step-photo-frame">
                      <div class="gallery-img-container">
                        <img src="${escapeHtml(vItem.url)}" alt="${escapeHtml(vItem.alt)}" class="step-photo-thumb" loading="eager" />
                        ${renderSvgAnnotations(vItem.annotations)}
                      </div>
                      ${
                        vItem.figureLabel
                          ? `<span class="step-fig-badge">${escapeHtml(vItem.figureLabel)}</span>`
                          : ''
                      }
                    </div>
                    ${
                      vItem.caption
                        ? `<div class="step-caption mono">${escapeHtml(vItem.caption)}</div>`
                        : ''
                    }
                  </div>`,
                  )
                  .join('')}
              </div>`
                : ''
            }
          </td>
          <td class="step-key-col">
            ${
              st.key_point
                ? `
              <div>
                <span class="key-badge">Key Point</span>
                <div class="key-text">${escapeHtml(st.key_point)}</div>
              </div>`
                : '<span style="color: #888;">—</span>'
            }
          </td>
          <td class="step-rsn-col">
            ${
              st.reason
                ? `
              <div>
                <span class="rsn-label">Reason:</span>
                <div class="rsn-text">${escapeHtml(st.reason)}</div>
              </div>`
                : '<span style="color: #888;">—</span>'
            }
          </td>
        </tr>`
          })
          .join('')}
      </tbody>
    </table>`
        : `
    <div class="overview-box" style="text-align: center; color: #525252;">
      <em>No numbered TWI steps recorded yet. Follow overall procedural description above.</em>
    </div>`
    }
  </section>

  <!-- Visual Reference Gallery (Photos attached to work instruction) -->
  ${
    orderedPhotos.length > 0
      ? `
  <section class="gallery-section">
    <div class="section-title">
      <span>Numbered Reference Figures & Technical Details</span>
      <span class="section-sub">${orderedPhotos.length} Technical Figures (Figure 1 – Figure ${orderedPhotos.length})</span>
    </div>
    <div class="gallery-grid">
      ${orderedPhotos
        .map((fig) => {
          return `
        <div class="gallery-item">
          <span class="gallery-badge">${escapeHtml(fig.figureLabel)}</span>
          <div class="gallery-img-wrapper">
            <div class="gallery-img-container">
              <img src="${escapeHtml(fig.url)}" alt="${escapeHtml(fig.figureLabel)}" class="gallery-img" loading="eager" />
              ${renderSvgAnnotations(fig.annotations)}
            </div>
          </div>
          ${
            fig.caption
              ? `<div class="gallery-caption"><strong>${escapeHtml(fig.figureLabel)}:</strong> ${escapeHtml(fig.caption)}</div>`
              : `<div class="gallery-caption" style="color: #666;">${escapeHtml(fig.figureLabel)}</div>`
          }
        </div>`
        })
        .join('')}
    </div>
  </section>`
      : ''
  }

  <!-- Footer Sign-off Block for Station Compliance -->
  <footer class="footer-signoff">
    <div class="signoff-box">
      <span class="signoff-label">Operator Verification</span>
      <span class="signoff-note">Sign & Date on completion</span>
    </div>
    <div class="signoff-box">
      <span class="signoff-label">Team Lead / Supervisor Audit</span>
      <span class="signoff-note">Torque / QC validation</span>
    </div>
    <div class="signoff-box">
      <span class="signoff-label">Plant Quality Assurance</span>
      <span class="signoff-note">Eco Bike Gothenburg Line 01</span>
    </div>
  </footer>

  </div><!-- /.page-canvas -->

  <script>
    // Automatically trigger print dialog once images finish loading
    window.addEventListener('load', function() {
      var images = Array.prototype.slice.call(document.images);
      var pending = images.length;
      if (pending === 0) {
        setTimeout(function() { window.print(); }, 250);
        return;
      }
      var done = false;
      function checkDone() {
        if (done) return;
        pending--;
        if (pending <= 0) {
          done = true;
          setTimeout(function() { window.print(); }, 250);
        }
      }
      images.forEach(function(img) {
        if (img.complete) {
          checkDone();
        } else {
          img.addEventListener('load', checkDone);
          img.addEventListener('error', checkDone);
        }
      });
      // Fallback timeout in case some image hangs
      setTimeout(function() {
        if (!done) {
          done = true;
          window.print();
        }
      }, 1500);
    });
  </script>
</body>
</html>`

  printWindow.document.open()
  printWindow.document.write(html)
  printWindow.document.close()
}

function escapeHtml(str: string): string {
  if (!str) return ''
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function formatDuration(seconds?: number): string {
  if (!seconds || seconds <= 0) return '0:00'
  const m = Math.floor(seconds / 60)
  const s = Math.floor(seconds % 60)
  return `${m}:${s.toString().padStart(2, '0')}`
}
