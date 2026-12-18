import { CanvasTexture, SRGBColorSpace } from 'three'

type Brush = CanvasRenderingContext2D

export function paint(w: number, h: number, draw: (ctx: Brush) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  draw(canvas.getContext('2d')!)
  const tex = new CanvasTexture(canvas)
  tex.colorSpace = SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

function gradient(ctx: Brush, colors: string[], horizontal = false) {
  const grad = ctx.createLinearGradient(
    0,
    0,
    horizontal ? ctx.canvas.width : 0,
    horizontal ? 0 : ctx.canvas.height,
  )
  colors.forEach((color, i) => grad.addColorStop(i / (colors.length - 1), color))
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height)
}

// Sheets, recessed joints, brushed aluminium and the factory livery are drawn once per model.
export function side(logo: HTMLImageElement | null) {
  return paint(2048, 896, (c) => {
    gradient(c, ['#bdd1e4', '#f5faff', '#ffffff', '#e9f1f8', '#d2dfec'])
    gradient(c, ['#627fa33a', '#ffffff0d', '#ffffff18', '#5b88a622'], true)
    for (let i = 1; i < 8; i++) {
      c.fillStyle = '#59799836'
      c.fillRect(i * 256, 0, 2, 896)
      c.fillStyle = '#ffffffbd'
      c.fillRect(i * 256 + 2, 0, 3, 896)
    }
    // The artwork belongs to the existing MG site.
    if (logo) {
      c.globalCompositeOperation = 'multiply'
      c.drawImage(logo, 36, 94, 201, 78, 514, 166, 1030, 400)
      c.globalCompositeOperation = 'source-over'
    }
    c.beginPath()
    c.moveTo(0, 763)
    c.bezierCurveTo(690, 866, 1270, 779, 2048, 445)
    c.lineTo(2048, 896)
    c.lineTo(0, 896)
    c.fillStyle = '#12368b'
    c.fill()
    c.beginPath()
    c.moveTo(650, 896)
    c.quadraticCurveTo(1520, 809, 2048, 554)
    c.lineTo(2048, 837)
    c.fillStyle = '#2368d5'
    c.fill()
    c.beginPath()
    c.moveTo(860, 775)
    c.quadraticCurveTo(1770, 621, 2048, 260)
    c.lineTo(2048, 407)
    c.quadraticCurveTo(1650, 669, 860, 775)
    c.fillStyle = '#cb203e'
    c.fill()
    for (let y = 16; y < 885; y += 863)
      for (let x = 26; x < 2040; x += 74) {
        c.fillStyle = '#54638098'
        c.beginPath()
        c.arc(x, y, 3.1, 0, Math.PI * 2)
        c.fill()
        c.fillStyle = 'white'
        c.fillRect(x - 2, y + 1, 4, 2)
      }
  })
}

export function wall(front = false) {
  return paint(1024, 512, (c) => {
    gradient(c, ['#476786', '#b0d2ec', '#ebf6ff', '#c5dfef', '#acccdf', '#65839b'])
    gradient(c, ['#1e456677', '#bdd8f500', '#ffffff1c', '#c2deff0f', '#36547666'], true)
    for (let x = 42; x < 1024; x += front ? 117 : 48) {
      c.fillStyle = '#577da338'
      c.fillRect(x, 0, 2, 512)
      c.fillStyle = '#f0fcff75'
      c.fillRect(x + 2, 0, 1, 512)
    }
    for (let y = 465; y < 505; y += 6) {
      c.fillStyle = '#52697e'
      c.fillRect(0, y, 1024, 2)
      c.fillStyle = '#c1d7eb'
      c.fillRect(0, y + 2, 1024, 2)
    }
  })
}

export function tread() {
  return paint(512, 1024, (c) => {
    gradient(c, ['#24384a', '#6591ab', '#b4d4e7', '#7e9db8', '#4d687d'])
    for (let x = 0; x < 512; x += 16) {
      c.fillStyle = '#142637bf'
      c.fillRect(x, 0, 6, 1024)
      c.fillStyle = '#eaf9ffca'
      c.fillRect(x + 6, 0, 2, 1024)
      c.fillStyle = '#a9bdcf'
      c.fillRect(x + 8, 0, 4, 1024)
      c.fillStyle = '#2c3e56bb'
      c.fillRect(x + 14, 0, 1, 1024)
    }
    gradient(c, ['#0b233a88', '#95b3d930', '#e0f7ff55', '#95b3d930', '#0b233a88'], true)
  })
}

export function brushed() {
  return paint(256, 256, (c) => {
    gradient(c, ['#304558', '#5b728c', '#f3fbff', '#829cb6', '#31475b', '#b2cadd', '#f2f9ff', '#738497'])
    gradient(c, ['#16284544', '#ffffff50', '#0d253d22', '#ffffff80', '#061b3030'], true)
  })
}

export function fan() {
  return paint(384, 384, (c) => {
    c.translate(192, 192)
    function ring(r: number, w: number, stroke: string) {
      c.strokeStyle = stroke
      c.lineWidth = w
      c.beginPath()
      c.arc(0, 0, r, 0, Math.PI * 2)
      c.stroke()
    }
    ring(94, 188, '#081522')
    for (let i = 0; i < 7; i++) {
      c.rotate((2 * Math.PI) / 7)
      c.beginPath()
      c.moveTo(8, -12)
      c.bezierCurveTo(80, -101, 154, -90, 160, -41)
      c.lineTo(159, 25)
      c.quadraticCurveTo(99, 0, 15, 17)
      c.fillStyle = '#324552'
      c.fill()
    }
    for (let i = 0; i < 14; i++) {
      c.rotate(Math.PI / 7)
      c.fillStyle = '#030f17'
      c.fillRect(0, -3, 186, 6)
    }
    for (let r = 44; r <= 178; r += 12) {
      ring(r, 6, '#07151e')
      ring(r + 2, 1, '#6f8899')
    }
    ring(22, 43, '#142432')
    ring(40, 4, '#070f1a')
    ring(181, 9, '#495865')
    ring(187, 7, '#bdcedf')
  })
}

export function haze() {
  return paint(256, 256, (c) => {
    const g = c.createRadialGradient(128, 128, 0, 128, 128, 128)
    g.addColorStop(0, '#ffffff')
    g.addColorStop(0.45, '#ffffff99')
    g.addColorStop(0.8, '#ffffff1f')
    g.addColorStop(1, '#ffffff00')
    c.fillStyle = g
    c.fillRect(0, 0, 256, 256)
  })
}
