/**
 * A tiny WebGL 2 stage for one round. No library: the shapes are all turned parts and
 * grains, so two shaders and a few matrices are enough.
 */
import { buildRound, Material, Part, Round } from './parts'
import { grainMesh, turnedMesh, TURNED_STRIDE } from './mesh'
import { FRAGMENT, GRAIN_VERTEX, TURNED_VERTEX } from './shaders'

/** colour is reflectance for metals, linear light */
const MATERIALS: { [m in Material]: { color: number[]; metal: number; rough: number; brushed: number } } = {
  brass: { color: [0.83, 0.5, 0.15], metal: 1, rough: 0.2, brushed: 1 },
  copper: { color: [0.84, 0.36, 0.18], metal: 1, rough: 0.17, brushed: 0.35 },
  lead: { color: [0.25, 0.27, 0.3], metal: 0.7, rough: 0.52, brushed: 0 },
  nickel: { color: [0.74, 0.74, 0.72], metal: 1, rough: 0.16, brushed: 0.5 },
  hull: { color: [0.6, 0.03, 0.025], metal: 0, rough: 0.3, brushed: 0 },
  wad: { color: [0.6, 0.61, 0.56], metal: 0, rough: 0.55, brushed: 0 },
  priming: { color: [0.2, 0.34, 0.1], metal: 0, rough: 0.8, brushed: 0 },
  powder: { color: [0.075, 0.08, 0.07], metal: 0, rough: 0.42, brushed: 0 },
  shot: { color: [0.42, 0.44, 0.46], metal: 0.85, rough: 0.36, brushed: 0 },
}
const HULLS: { [hull: string]: number[] } = {
  red: [0.6, 0.03, 0.025],
  green: [0.03, 0.3, 0.14],
  yellow: [0.82, 0.52, 0.02],
  violet: [0.2, 0.1, 0.46],
  paper: [0.58, 0.42, 0.22],
}
const CUT = 1.75 // how wide the wedge opens, radians
const FOV = 0.4

export interface Anchor {
  id: Part['id']
  /** centre of the part and its two edges across the axis, in css pixels */
  x: number
  y: number
  near: number
  far: number
}
export interface StageOptions {
  onFrame?: (anchors: Anchor[], explode: number, vertical: boolean) => void
  onLost?: () => void
  /** share of the canvas kept clear around the round */
  margin?: { along: number; across: number }
  /** move the round sideways, as a share of half the width */
  shift?: number
  still?: boolean
}

type Mat = Float32Array
const multiply = (a: Mat, b: Mat): Mat => {
  const out = new Float32Array(16)
  for (let c = 0; c < 4; c++) {
    for (let r = 0; r < 4; r++) {
      out[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]
    }
  }
  return out
}
const rotation = (axis: 'x' | 'y' | 'z', angle: number): Mat => {
  const [c, s] = [Math.cos(angle), Math.sin(angle)]
  if (axis === 'x') return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1])
  if (axis === 'y') return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1])
  return new Float32Array([c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1])
}
const apply = (m: Mat, [x, y, z]: number[]) => [0, 1, 2, 3].map((r) => m[r] * x + m[4 + r] * y + m[8 + r] * z + m[12 + r])
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const smooth = (t: number) => {
  const x = Math.min(Math.max(t, 0), 1)
  return x * x * (3 - 2 * x)
}

interface Drawable {
  part: Part
  material: Material
  vao: WebGLVertexArrayObject
  count: number
  instances?: number
  size?: number
  cut: number
  stamp: boolean
  slits: number
  crimp: boolean
}

export class Stage {
  private gl: WebGL2RenderingContext
  private turned: { program: WebGLProgram; at: (name: string) => WebGLUniformLocation }
  private grain: { program: WebGLProgram; at: (name: string) => WebGLUniformLocation }
  private round: Round = null
  private drawables: Drawable[] = []
  private buffers: WebGLBuffer[] = []
  private stampTexture: WebGLTexture
  private rest: { [id: string]: number } = {}
  private spread: { [id: string]: number } = {}
  private spreadLength = 1
  private explode = 0
  private target = 0
  private yaw = 0
  private pitch = 0
  private yawTarget = -0.32
  private pitchTarget = 0.42
  private focus: string = null
  private frame = 0
  private last = 0
  private started = 0
  private visible = true
  private dirty = true

  constructor(private canvas: HTMLCanvasElement, public options: StageOptions = {}) {
    const gl = canvas.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true })
    if (!gl) {
      throw new Error('webgl2 is not available')
    }
    this.gl = gl
    this.turned = this.program(TURNED_VERTEX)
    this.grain = this.program(GRAIN_VERTEX)
    this.stampTexture = gl.createTexture()
    this.yaw = this.yawTarget
    this.pitch = this.pitchTarget
    canvas.addEventListener('webglcontextlost', this.lost)
  }

  private lost = (e: Event) => {
    e.preventDefault()
    this.destroy()
    this.options.onLost && this.options.onLost()
  }

  private program(vertex: string) {
    const { gl } = this
    const program = gl.createProgram()
    ;[
      [gl.VERTEX_SHADER, vertex],
      [gl.FRAGMENT_SHADER, FRAGMENT],
    ].forEach(([type, source]) => {
      const shader = gl.createShader(type as number)
      gl.shaderSource(shader, source as string)
      gl.compileShader(shader)
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        throw new Error(gl.getShaderInfoLog(shader))
      }
      gl.attachShader(program, shader)
    })
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(program))
    }
    const cache: { [name: string]: WebGLUniformLocation } = {}
    return { program, at: (name: string) => (cache[name] = cache[name] || gl.getUniformLocation(program, name)) }
  }

  private buffer(data: Float32Array | Uint16Array, target: number) {
    const buffer = this.gl.createBuffer()
    this.buffers.push(buffer)
    this.gl.bindBuffer(target, buffer)
    this.gl.bufferData(target, data, this.gl.STATIC_DRAW)
    return buffer
  }

  private attributes(program: WebGLProgram, stride: number, list: [string, number][], divisor = 0) {
    const { gl } = this
    let offset = 0
    list.forEach(([name, size]) => {
      const at = gl.getAttribLocation(program, name)
      if (at >= 0) {
        gl.enableVertexAttribArray(at)
        gl.vertexAttribPointer(at, size, gl.FLOAT, false, stride * 4, offset * 4)
        gl.vertexAttribDivisor(at, divisor)
      }
      offset += size
    })
  }

  /** put a round on the stage; the label is what gets stamped into its base */
  load(name: string, label: string) {
    const { gl } = this
    const round = buildRound(name)
    if (!round) {
      return
    }
    this.release()
    this.round = round
    round.parts.forEach((part) => {
      part.turned.forEach((t) => {
        const vao = gl.createVertexArray()
        gl.bindVertexArray(vao)
        const mesh = turnedMesh(t.outline, t.opened)
        this.buffer(mesh.data, gl.ARRAY_BUFFER)
        this.attributes(this.turned.program, TURNED_STRIDE, [
          ['aPoint', 2],
          ['aNormal', 2],
          ['aPointOpen', 2],
          ['aNormalOpen', 2],
          ['aTurn', 3],
        ])
        this.buffer(mesh.index, gl.ELEMENT_ARRAY_BUFFER)
        this.drawables.push({
          part,
          material: t.material,
          vao,
          count: mesh.index.length,
          cut: t.cut || 0,
          stamp: !!t.stamp,
          slits: t.slits || 0,
          crimp: !!t.opened,
        })
      })
      if (part.grains) {
        const { grains } = part
        const vao = gl.createVertexArray()
        gl.bindVertexArray(vao)
        const mesh = grainMesh(grains.shape)
        this.buffer(mesh, gl.ARRAY_BUFFER)
        this.attributes(this.grain.program, 6, [
          ['aPosition', 3],
          ['aNormal', 3],
        ])
        const instances = grains.positions.length / 3
        const data = new Float32Array(instances * 7)
        for (let i = 0; i < instances; i++) {
          const h = (k: number) => {
            const v = Math.sin((i + 1) * k) * 43758.5453
            return v - Math.floor(v)
          }
          const axis = [h(12.9898) - 0.5, h(78.233) - 0.5, h(37.719) - 0.5]
          const len = Math.hypot(axis[0], axis[1], axis[2]) || 1
          data.set([...Array.from(grains.positions.subarray(i * 3, i * 3 + 3)), ...axis.map((v) => v / len), h(4.137)], i * 7)
        }
        this.buffer(data, gl.ARRAY_BUFFER)
        this.attributes(
          this.grain.program,
          7,
          [
            ['aCenter', 3],
            ['aSpin', 4],
          ],
          1
        )
        this.drawables.push({
          part,
          material: grains.material,
          vao,
          count: mesh.length / 6,
          instances,
          size: grains.size,
          cut: 0,
          stamp: false,
          slits: 0,
          crimp: false,
        })
      }
    })
    gl.bindVertexArray(null)

    // ---- where every part goes when the round comes apart
    const openTop = (p: Part) => (p.id === 'hull' ? p.top + p.radius * 0.8 : p.top)
    const gap = Math.max(round.length * 0.13, 5)
    const total = round.parts.reduce((sum, p) => sum + openTop(p) - p.bottom, 0) + gap * (round.parts.length - 1)
    let y = total / 2
    this.rest = {}
    this.spread = {}
    round.parts.forEach((p) => {
      const height = openTop(p) - p.bottom
      this.rest[p.id] = -round.length / 2
      this.spread[p.id] = y - height - p.bottom
      y -= height + gap
    })
    this.spreadLength = total
    this.engrave(label)
    this.wake()
  }

  /** letters go round the primer, as on a real headstamp */
  private engrave(label: string) {
    const { gl } = this
    const size = 512
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = size
    const g = canvas.getContext('2d')
    g.fillStyle = '#000'
    g.fillRect(0, 0, size, size)
    g.translate(size / 2, size / 2)
    g.scale(1, -1)
    g.fillStyle = '#fff'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    const text = `${label.toUpperCase()} ★ AMMOBIN ★ `.replace(/×/g, 'X')
    const fontSize = Math.min(58, 1080 / text.length)
    g.font = `800 ${fontSize}px Overpass, sans-serif`
    const step = (Math.PI * 2) / text.length
    text.split('').forEach((letter, i) => {
      g.save()
      g.rotate(i * step)
      g.translate(0, -size * 0.355)
      g.fillText(letter, 0, 0)
      g.restore()
    })
    gl.bindTexture(gl.TEXTURE_2D, this.stampTexture)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas)
    gl.generateMipmap(gl.TEXTURE_2D)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  }

  /** 0 is loaded, 1 is fully apart */
  setExplode(value: number, now = false) {
    this.target = Math.min(Math.max(value, 0), 1)
    if (now || this.options.still) {
      this.explode = this.target
    }
    this.wake()
  }
  setFocus(id: string | null) {
    this.focus = id
    this.wake()
  }
  turn(yaw: number, pitch: number) {
    this.yawTarget += yaw
    this.pitchTarget += pitch
    this.wake()
  }
  face(yaw: number, pitch: number, now = false) {
    this.yawTarget = yaw
    this.pitchTarget = pitch
    if (now) {
      this.yaw = yaw
      this.pitch = pitch
    }
    this.wake()
  }
  setVisible(visible: boolean) {
    this.visible = visible
    if (visible) {
      this.wake()
    }
  }
  wake() {
    this.dirty = true
    if (!this.frame && this.visible && this.round) {
      this.last = 0
      this.frame = requestAnimationFrame(this.tick)
    }
  }

  private tick = (time: number) => {
    this.frame = 0
    if (!this.round || !this.visible) {
      return
    }
    this.started = this.started || time
    const dt = Math.min(this.last ? (time - this.last) / 1000 : 1 / 60, 0.05)
    this.last = time
    const ease = this.options.still ? 1 : 1 - Math.exp(-dt * 7)
    this.explode += (this.target - this.explode) * ease
    this.yaw += (this.yawTarget - this.yaw) * ease
    this.pitch += (this.pitchTarget - this.pitch) * ease
    const moving =
      Math.abs(this.target - this.explode) + Math.abs(this.yawTarget - this.yaw) + Math.abs(this.pitchTarget - this.pitch) > 1e-4
    this.draw((time - this.started) / 1000)
    this.dirty = false
    // powder and shot keep drifting while the round is apart
    if (moving || (this.explode > 0.02 && !this.options.still)) {
      this.frame = requestAnimationFrame(this.tick)
    }
  }

  private draw(time: number) {
    const { gl, canvas, round } = this
    const box = canvas.getBoundingClientRect()
    if (!box.width || !box.height) {
      return
    }
    const ratio = Math.min(window.devicePixelRatio || 1, 2)
    const [w, h] = [Math.round(box.width * ratio), Math.round(box.height * ratio)]
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w
      canvas.height = h
    }
    const aspect = w / h
    const vertical = aspect < 1.05
    const e = this.explode
    const margin = this.options.margin || { along: 0.06, across: 0.1 }

    // ---- camera: back off until both the length and the thickness fit
    const halfLength = mix(round.length, this.spreadLength, smooth(e)) / 2
    const tan = Math.tan(FOV / 2)
    const [along, across] = vertical ? [tan, tan * aspect] : [tan * aspect, tan]
    const distance =
      Math.max(halfLength / (along * (1 - margin.along * 2)), (round.radius * 1.15) / (across * (1 - margin.across * 2))) +
      round.radius
    const [near, far] = [distance * 0.1, distance * 5]
    const projection = new Float32Array([1 / (tan * aspect), 0, 0, 0, 0, 1 / tan, 0, 0, 0, 0, (far + near) / (near - far), -1, 0, 0, (2 * far * near) / (near - far), 0])
    const camera = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, -distance, 1])
    // lying down, dragging up and down rolls the round about its own axis, so it stays level
    const model = vertical
      ? multiply(rotation('x', this.pitch), rotation('y', this.yaw))
      : multiply(
          rotation('z', 0.05),
          multiply(rotation('y', this.yaw), multiply(rotation('x', this.pitch), rotation('z', -Math.PI / 2)))
        )

    // perspective makes the near end longer: measure both ends, then centre and fit them
    let view = multiply(projection, camera)
    let reach = distance
    let nearest = distance
    for (let pass = 0; pass < 3; pass++) {
      const ends = [halfLength, -halfLength].map((y) => {
        const c = apply(view, apply(model, [0, y, 0]).slice(0, 3))
        return [c[0] / c[3], c[1] / c[3], c[3]]
      })
      nearest = Math.max(Math.min(ends[0][2], ends[1][2]), round.radius * 2)
      const middle = [(ends[0][0] + ends[1][0]) / 2, (ends[0][1] + ends[1][1]) / 2]
      const span = Math.max(
        (Math.abs(ends[0][0] - ends[1][0]) / 2 + (vertical ? 0 : round.radius / nearest / tan / aspect)) / (1 - margin.along * 2 * (vertical ? 0 : 1)),
        (Math.abs(ends[0][1] - ends[1][1]) / 2 + (vertical ? round.radius / nearest / tan : 0)) / (1 - margin.along * 2 * (vertical ? 1 : 0)),
        (round.radius * 1.2) / nearest / across / (1 - margin.across * 2)
      )
      reach *= span
      camera[14] = -reach
      projection[8] += middle[0] + (pass === 2 ? this.options.shift || 0 : 0)
      projection[9] += middle[1]
      view = multiply(projection, camera)
    }

    gl.viewport(0, 0, w, h)
    gl.clearColor(0, 0, 0, 0)
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    gl.enable(gl.DEPTH_TEST)

    const order = round.parts.length
    const shiftOf = (part: Part) => {
      // parts leave one after the other, starting from the nose
      const lag = (round.parts.indexOf(part) / order) * 0.22
      return mix(this.rest[part.id], this.spread[part.id], smooth((e - lag * (1 - e)) / 1))
    }
    const wedge = smooth((e - 0.3) / 0.6) * CUT

    this.drawables.forEach((d) => {
      if (d.instances && e < 0.02) {
        return // sealed inside
      }
      const { program, at } = d.instances ? this.grain : this.turned
      const m = MATERIALS[d.material]
      const color = d.material === 'hull' ? HULLS[round.hull] || m.color : m.color
      gl.useProgram(program)
      gl.uniformMatrix4fv(at('uView'), false, view)
      gl.uniformMatrix4fv(at('uModel'), false, model)
      gl.uniform1f(at('uShift'), shiftOf(d.part))
      gl.uniform3f(at('uEye'), 0, 0, reach)
      gl.uniform1f(at('uUpright'), vertical ? 1 : 0)
      gl.uniform3fv(at('uColor'), color)
      gl.uniform1f(at('uMetal'), m.metal)
      gl.uniform1f(at('uRough'), m.rough)
      gl.uniform1f(at('uBrushed'), m.brushed)
      gl.uniform1f(at('uAlpha'), 1)
      gl.uniform1f(at('uDim'), this.focus && this.focus !== d.part.id ? 0.32 : 1)
      const glow = this.focus === d.part.id ? 0.1 : 0
      gl.uniform3f(at('uFocusGlow'), glow, glow * 0.8, glow * 0.5)
      gl.uniform1f(at('uSlits'), d.slits * (e > 0.05 ? 1 : 0))
      gl.uniform1f(at('uCrimp'), d.crimp ? 1 - smooth(e * 1.6) : 0)
      gl.uniform2f(at('uCupSpan'), d.crimp ? 0 : d.part.bottom + (d.part.top - d.part.bottom) * 0.35, d.part.top)
      gl.uniform1f(at('uAnneal'), d.part.id === 'case' && round.shoulder ? round.shoulder : 0)
      gl.uniform1f(at('uStampRadius'), d.stamp ? round.radius : 0)
      gl.bindVertexArray(d.vao)
      if (d.instances) {
        gl.uniform1f(at('uSize'), d.size)
        gl.uniform1f(at('uLoose'), smooth((e - 0.45) / 0.55))
        gl.uniform2f(at('uSpan'), d.part.bottom, d.part.top)
        gl.uniform1f(at('uTime'), this.options.still ? 0 : time)
        gl.drawArraysInstanced(gl.TRIANGLES, 0, d.count, d.instances)
      } else {
        gl.activeTexture(gl.TEXTURE0)
        gl.bindTexture(gl.TEXTURE_2D, this.stampTexture)
        gl.uniform1i(at('uStamp'), 0)
        gl.uniform1f(at('uWedge'), wedge * d.cut)
        gl.uniform1f(at('uOpen'), d.crimp ? smooth(e * 1.5 - 0.05) : 0)
        gl.drawElements(gl.TRIANGLES, d.count, gl.UNSIGNED_SHORT, 0)
      }
    })
    gl.bindVertexArray(null)

    if (this.options.onFrame) {
      const toScreen = (p: number[]) => {
        const c = apply(view, p)
        return [((c[0] / c[3]) * 0.5 + 0.5) * box.width, (0.5 - (c[1] / c[3]) * 0.5) * box.height]
      }
      const anchors = round.parts.map((part) => {
        const c = apply(model, [0, (part.bottom + part.top) / 2 + shiftOf(part), 0])
        const r = part.radius * 1.12
        const [x, y] = toScreen(c)
        const a = toScreen(vertical ? [c[0] - r, c[1], c[2]] : [c[0], c[1] + r, c[2]])
        const b = toScreen(vertical ? [c[0] + r, c[1], c[2]] : [c[0], c[1] - r, c[2]])
        return { id: part.id, x, y, near: vertical ? a[0] : a[1], far: vertical ? b[0] : b[1] }
      })
      this.options.onFrame(anchors, e, vertical)
    }
  }

  private release() {
    this.drawables.forEach((d) => this.gl.deleteVertexArray(d.vao))
    this.buffers.forEach((b) => this.gl.deleteBuffer(b))
    this.drawables = []
    this.buffers = []
  }

  destroy() {
    cancelAnimationFrame(this.frame)
    this.frame = 0
    this.canvas.removeEventListener('webglcontextlost', this.lost)
    this.release()
    this.round = null
  }
}
