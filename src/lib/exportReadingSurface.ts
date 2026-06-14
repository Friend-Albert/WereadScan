import html2canvas from 'html2canvas'

interface ExportReadingSurfaceOptions {
  filename?: string
}

interface SafeColor {
  hex: string
  rgb: [number, number, number]
}

const HTML2CANVAS_SAFE_TAILWIND_COLORS: Record<string, SafeColor> = {
  '--color-red-700': { hex: '#b91c1c', rgb: [185, 28, 28] },
  '--color-amber-500': { hex: '#f59e0b', rgb: [245, 158, 11] },
  '--color-rose-600': { hex: '#e11d48', rgb: [225, 29, 72] },
  '--color-stone-200': { hex: '#e7e5e4', rgb: [231, 229, 228] },
  '--color-stone-300': { hex: '#d6d3d1', rgb: [214, 211, 209] },
  '--color-stone-400': { hex: '#a8a29e', rgb: [168, 162, 158] },
  '--color-stone-500': { hex: '#78716c', rgb: [120, 113, 108] },
  '--color-stone-600': { hex: '#57534e', rgb: [87, 83, 78] },
  '--color-stone-700': { hex: '#44403c', rgb: [68, 64, 60] },
  '--color-stone-800': { hex: '#292524', rgb: [41, 37, 36] },
  '--color-stone-900': { hex: '#1c1917', rgb: [28, 25, 23] },
  '--color-stone-950': { hex: '#0c0a09', rgb: [12, 10, 9] },
  '--color-white': { hex: '#ffffff', rgb: [255, 255, 255] },
  '--color-black': { hex: '#000000', rgb: [0, 0, 0] },
}

const HTML2CANVAS_SAFE_OPACITY_UTILITIES = `
  *::placeholder {
    color: rgba(168,162,158,0.5) !important;
  }

  .border-stone-200\\/70 { border-color: rgba(231,229,228,0.70) !important; }
  .border-stone-200\\/80 { border-color: rgba(231,229,228,0.80) !important; }
  .border-stone-200\\/90 { border-color: rgba(231,229,228,0.90) !important; }
  .border-stone-300\\/65 { border-color: rgba(214,211,209,0.65) !important; }
  .border-stone-300\\/70 { border-color: rgba(214,211,209,0.70) !important; }
  .border-stone-300\\/75 { border-color: rgba(214,211,209,0.75) !important; }
  .border-stone-300\\/80 { border-color: rgba(214,211,209,0.80) !important; }

  .bg-stone-950\\/18 { background-color: rgba(12,10,9,0.18) !important; }
  .bg-white\\/5 { background-color: rgba(255,255,255,0.05) !important; }
  .bg-white\\/34 { background-color: rgba(255,255,255,0.34) !important; }
  .bg-white\\/45 { background-color: rgba(255,255,255,0.45) !important; }
  .bg-white\\/70 { background-color: rgba(255,255,255,0.70) !important; }
  .bg-white\\/72 { background-color: rgba(255,255,255,0.72) !important; }
  .bg-white\\/75 { background-color: rgba(255,255,255,0.75) !important; }
  .bg-white\\/80 { background-color: rgba(255,255,255,0.80) !important; }
  .bg-white\\/84 { background-color: rgba(255,255,255,0.84) !important; }
  .bg-white\\/85 { background-color: rgba(255,255,255,0.85) !important; }
  .bg-white\\/95 { background-color: rgba(255,255,255,0.95) !important; }

  .text-stone-500\\/16 { color: rgba(120,113,108,0.16) !important; }
  .text-stone-500\\/92 { color: rgba(120,113,108,0.92) !important; }
`

function getElementExportSize(element: HTMLElement) {
  const rect = element.getBoundingClientRect()
  const width = Math.ceil(Math.max(
    element.scrollWidth,
    element.offsetWidth,
    element.clientWidth,
    rect.width,
  ))
  const height = Math.ceil(Math.max(
    element.scrollHeight,
    element.offsetHeight,
    element.clientHeight,
    rect.height,
  ))

  return { width, height }
}

function toCssRgb([red, green, blue]: SafeColor['rgb'], opacity?: number) {
  if (typeof opacity === 'number' && opacity < 1) {
    return `rgba(${red}, ${green}, ${blue}, ${Number(opacity.toFixed(3))})`
  }

  return `rgb(${red}, ${green}, ${blue})`
}

function clampColorChannel(value: number) {
  return Math.max(0, Math.min(255, Math.round(value)))
}

function convertLinearSrgbChannelToSrgb(value: number) {
  const clampedValue = Math.max(0, Math.min(1, value))

  if (clampedValue <= 0.0031308) {
    return 12.92 * clampedValue
  }

  return (1.055 * (clampedValue ** (1 / 2.4))) - 0.055
}

function oklchToRgb(lightness: number, chroma: number, hue: number): SafeColor['rgb'] {
  const hueRadians = (hue * Math.PI) / 180
  const labA = chroma * Math.cos(hueRadians)
  const labB = chroma * Math.sin(hueRadians)
  const long = lightness + 0.3963377774 * labA + 0.2158037573 * labB
  const medium = lightness - 0.1055613458 * labA - 0.0638541728 * labB
  const short = lightness - 0.0894841775 * labA - 1.2914855480 * labB
  const longLinear = long ** 3
  const mediumLinear = medium ** 3
  const shortLinear = short ** 3
  const redLinear = 4.0767416621 * longLinear - 3.3077115913 * mediumLinear + 0.2309699292 * shortLinear
  const greenLinear = -1.2684380046 * longLinear + 2.6097574011 * mediumLinear - 0.3413193965 * shortLinear
  const blueLinear = -0.0041960863 * longLinear - 0.7034186147 * mediumLinear + 1.7076147010 * shortLinear

  return [
    clampColorChannel(convertLinearSrgbChannelToSrgb(redLinear) * 255),
    clampColorChannel(convertLinearSrgbChannelToSrgb(greenLinear) * 255),
    clampColorChannel(convertLinearSrgbChannelToSrgb(blueLinear) * 255),
  ]
}

function parseOpacity(opacity: string | undefined) {
  if (!opacity) {
    return undefined
  }

  const numericOpacity = Number(opacity)

  if (!Number.isFinite(numericOpacity)) {
    return undefined
  }

  return Math.max(0, Math.min(1, numericOpacity / 100))
}

function parseAlpha(alpha: string | undefined) {
  if (!alpha) {
    return undefined
  }

  const trimmedAlpha = alpha.trim()

  if (trimmedAlpha.endsWith('%')) {
    return parseOpacity(trimmedAlpha.slice(0, -1))
  }

  const numericAlpha = Number(trimmedAlpha)

  if (!Number.isFinite(numericAlpha)) {
    return undefined
  }

  return Math.max(0, Math.min(1, numericAlpha))
}

function parseOklchColor(rawColor: string) {
  const [rawChannels, rawAlpha] = rawColor.split('/').map((part) => part.trim())
  const [rawLightness, rawChroma, rawHue] = rawChannels.split(/\s+/)

  if (!rawLightness || !rawChroma || !rawHue || rawHue === 'none') {
    return null
  }

  const lightness = rawLightness.endsWith('%')
    ? Number(rawLightness.slice(0, -1)) / 100
    : Number(rawLightness)
  const chroma = Number(rawChroma)
  const hue = Number(rawHue.replace(/deg$/u, ''))

  if (!Number.isFinite(lightness) || !Number.isFinite(chroma) || !Number.isFinite(hue)) {
    return null
  }

  return toCssRgb(oklchToRgb(lightness, chroma, hue), parseAlpha(rawAlpha))
}

function sanitizeUnsupportedColorFunctions(value: string) {
  return value
    .replace(/color-mix\(in oklab,\s*var\((--color-[^)]+)\)\s+([0-9.]+)%,\s*transparent\)/gu, (_, variableName: string, opacity: string) => {
      const color = HTML2CANVAS_SAFE_TAILWIND_COLORS[variableName]

      if (!color) {
        return 'transparent'
      }

      return toCssRgb(color.rgb, parseOpacity(opacity))
    })
    .replace(/color-mix\(in oklab,\s*currentcolor\s+([0-9.]+)%,\s*transparent\)/gu, (_, opacity: string) => {
      return toCssRgb(HTML2CANVAS_SAFE_TAILWIND_COLORS['--color-stone-500'].rgb, parseOpacity(opacity))
    })
    .replace(/oklch\(([^)]+)\)/gu, (match, color: string) => {
      return parseOklchColor(color) ?? match
    })
}

function getSafeColorFromClassName(className: string) {
  const match = /^(text|bg|border|fill|stroke)-(white|black|stone|red|rose|amber)(?:-(\d{3}|950))?(?:\/(\d{1,3}))?$/.exec(className)

  if (!match) {
    return null
  }

  const [, utility, colorName, shade, opacity] = match
  const variableName = colorName === 'white' || colorName === 'black'
    ? `--color-${colorName}`
    : `--color-${colorName}-${shade}`
  const color = HTML2CANVAS_SAFE_TAILWIND_COLORS[variableName]

  if (!color) {
    return null
  }

  return {
    color: toCssRgb(color.rgb, parseOpacity(opacity)),
    utility,
  }
}

function isStyleableElement(element: Element): element is Element & {
  style: CSSStyleDeclaration
} {
  return typeof (element as Element & { style?: CSSStyleDeclaration }).style?.setProperty === 'function'
}

function applySafeColorUtilityClass(element: Element) {
  if (!isStyleableElement(element)) {
    return
  }

  element.classList.forEach((className) => {
    const declaration = getSafeColorFromClassName(className)

    if (!declaration) {
      return
    }

    if (declaration.utility === 'text') {
      element.style.color = declaration.color
      return
    }

    if (declaration.utility === 'bg') {
      element.style.backgroundColor = declaration.color
      return
    }

    if (declaration.utility === 'border') {
      element.style.borderColor = declaration.color
      return
    }

    element.style.setProperty(declaration.utility, declaration.color)
  })
}

function sanitizeStyleText(clonedDocument: Document) {
  clonedDocument.querySelectorAll('style').forEach((style) => {
    style.textContent = sanitizeUnsupportedColorFunctions(style.textContent ?? '')
  })

  clonedDocument.querySelectorAll('[style]').forEach((element) => {
    const styleAttribute = element.getAttribute('style')

    if (styleAttribute) {
      element.setAttribute('style', sanitizeUnsupportedColorFunctions(styleAttribute))
    }
  })
}

function applyComputedColorFallbacks(clonedDocument: Document) {
  const view = clonedDocument.defaultView
  const colorProperties = [
    'background-color',
    'border-bottom-color',
    'border-left-color',
    'border-right-color',
    'border-top-color',
    'caret-color',
    'color',
    'fill',
    'outline-color',
    'stroke',
    'text-decoration-color',
  ]

  if (!view) {
    return
  }

  clonedDocument.querySelectorAll('*').forEach((element) => {
    if (!isStyleableElement(element)) {
      return
    }

    const computedStyle = view.getComputedStyle(element)

    colorProperties.forEach((property) => {
      const value = computedStyle.getPropertyValue(property)

      if (!value) {
        return
      }

      const safeValue = sanitizeUnsupportedColorFunctions(value)

      if (safeValue !== value) {
        element.style.setProperty(property, safeValue)
      }
    })
  })
}

function prepareClonedDocumentForExport(clonedDocument: Document) {
  const root = clonedDocument.documentElement

  Object.entries(HTML2CANVAS_SAFE_TAILWIND_COLORS).forEach(([name, value]) => {
    root.style.setProperty(name, value.hex)
  })

  const style = clonedDocument.createElement('style')
  style.textContent = `
    html, body {
      background: #f6f1e7 !important;
    }

    *, *::before, *::after {
      animation: none !important;
      backdrop-filter: none !important;
      -webkit-backdrop-filter: none !important;
      transition: none !important;
    }

    ${HTML2CANVAS_SAFE_OPACITY_UTILITIES}
  `
  clonedDocument.head.appendChild(style)

  sanitizeStyleText(clonedDocument)
  clonedDocument.querySelectorAll('*').forEach(applySafeColorUtilityClass)
  applyComputedColorFallbacks(clonedDocument)
}

export async function exportReadingSurfaceAsPng(
  element: HTMLElement,
  options: ExportReadingSurfaceOptions = {},
) {
  const { width, height } = getElementExportSize(element)
  const scale = Math.min(window.devicePixelRatio || 1, 2)

  const canvas = await html2canvas(element, {
    allowTaint: false,
    backgroundColor: '#f6f1e7',
    height,
    ignoreElements: (node) => {
      return node.nodeType === 1 && (node as HTMLElement).dataset?.exportExclude === 'true'
    },
    logging: false,
    onclone: prepareClonedDocumentForExport,
    scale,
    scrollX: 0,
    scrollY: 0,
    useCORS: true,
    width,
    windowHeight: height,
    windowWidth: width,
  })

  const downloadLink = document.createElement('a')
  downloadLink.download = options.filename ?? 'weread-reading-surface.png'
  downloadLink.href = canvas.toDataURL('image/png')
  downloadLink.click()
}
