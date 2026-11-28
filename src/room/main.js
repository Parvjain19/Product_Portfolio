import * as THREE from 'three'
import './room.css'

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
const body = document.body
const sections = [...document.querySelectorAll('section[data-view]')]
const navLinks = [...document.querySelectorAll('#nav nav a')]

// Panels rise in as they arrive.
const seen = new IntersectionObserver(
  (items) => items.forEach((i) => i.isIntersecting && i.target.classList.add('in')),
  { threshold: 0.04 },
)
document.querySelectorAll('.panel').forEach((p) => seen.observe(p))

let startTour = () => body.classList.remove('locked')
document.getElementById('enter').addEventListener('click', () => startTour())
// A link straight to a section skips the door.
if (location.hash) body.classList.remove('locked')

try {
  buildRoom()
} catch (error) {
  console.warn('3D room unavailable', error)
  body.classList.add('no-webgl')
}

function buildRoom() {
  const canvas = document.getElementById('room')
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap
  renderer.outputColorSpace = THREE.SRGBColorSpace

  const scene = new THREE.Scene()
  scene.background = new THREE.Color('#1b2333')
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100)
  const loader = new THREE.TextureLoader()
  const clickable = []

  const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...extra })
  function add(geometry, material, x, y, z, parent = scene) {
    const mesh = new THREE.Mesh(geometry, material)
    mesh.position.set(x, y, z)
    mesh.castShadow = mesh.receiveShadow = true
    parent.add(mesh)
    return mesh
  }
  const box = (w, h, d, color, x, y, z, parent) => add(new THREE.BoxGeometry(w, h, d), mat(color), x, y, z, parent)

  function canvasTexture(w, h, draw) {
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    draw(c.getContext('2d'), w, h)
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    t.anisotropy = 8
    return t
  }
  const label = (text, w, h, { bg = null, color = '#17202e', size = 80, weight = 700 } = {}) =>
    canvasTexture(w, h, (g) => {
      if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h) }
      g.fillStyle = color
      g.font = `${weight} ${size}px system-ui, sans-serif`
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      text.split('\n').forEach((line, i, all) => g.fillText(line, w / 2, h / 2 + (i - (all.length - 1) / 2) * size * 1.2))
    })
  const flat = (texture, w, h, x, y, z, parent = scene) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: texture, transparent: true, toneMapped: false }))
    m.position.set(x, y, z)
    parent.add(m)
    return m
  }
  // Pictures keep their proportions by cropping from the top.
  function picture(url, w, h) {
    return loader.load(url, (t) => {
      const have = t.image.width / t.image.height
      const want = w / h
      if (have > want) { t.repeat.set(want / have, 1); t.offset.set((1 - want / have) / 2, 0) }
      else { t.repeat.set(1, have / want); t.offset.set(0, 1 - have / want) }
      t.colorSpace = THREE.SRGBColorSpace
      t.anisotropy = 8
      t.needsUpdate = true
    })
  }

  // ---------------------------------------------------------------- shell
  const planks = canvasTexture(1024, 1024, (g, w, h) => {
    const tones = ['#b98a5e', '#c2956a', '#af8056', '#bd9064']
    for (let i = 0; i < 12; i++) {
      let y = -((i * 173) % 400)
      while (y < h) {
        g.fillStyle = tones[(i + Math.floor((y + 400) / 400)) % 4]
        g.fillRect((i * w) / 12, y, w / 12 - 2, 396)
        y += 400
      }
    }
  })
  add(new THREE.PlaneGeometry(14, 14), mat('#ffffff', { map: planks }), 0, 0, 0).rotation.x = -Math.PI / 2
  box(14, 6, 0.2, '#e8dfcf', 0, 3, -5.1)
  box(0.2, 6, 12, '#2c4a7c', -6.1, 3, 0.9)
  box(0.2, 6, 12, '#d9cfbd', 6.1, 3, 0.9)
  // front wall with a doorway
  box(5, 6, 0.3, '#24324f', -3.75, 3, 6)
  box(5, 6, 0.3, '#24324f', 3.75, 3, 6)
  box(2.5, 2.4, 0.3, '#24324f', 0, 4.8, 6)
  box(0.12, 3.66, 0.4, '#f4eee2', -1.29, 1.8, 6)
  box(0.12, 3.66, 0.4, '#f4eee2', 1.29, 1.8, 6)
  box(2.7, 0.12, 0.4, '#f4eee2', 0, 3.63, 6)
  const door = new THREE.Group()
  door.position.set(-1.22, 0, 6.05)
  scene.add(door)
  box(2.44, 3.56, 0.12, '#e8633f', 1.22, 1.78, 0, door)
  flat(label('Parv’s room\nproduct in progress', 700, 300, { bg: '#fffdf9', size: 66 }), 1.5, 0.64, 1.22, 2.45, 0.07, door)
  add(new THREE.SphereGeometry(0.09, 20, 20), mat('#f2c14e', { metalness: 0.6, roughness: 0.3 }), 2.15, 1.65, 0.13, door)

  const porch = new THREE.PointLight('#ffd9ad', 14, 8, 2)
  porch.position.set(0, 4.2, 8.2)
  scene.add(porch)

  // ---------------------------------------------------------------- desk
  box(4.6, 0.14, 1.6, '#f1e7d6', 0.2, 1.25, -3.9)
  ;[[-1.9, -4.55], [2.3, -4.55], [-1.9, -3.25], [2.3, -3.25]].forEach(([x, z]) => box(0.1, 1.2, 0.1, '#202a3d', x, 0.6, z))
  box(2.35, 1.5, 0.09, '#171d29', -0.25, 2.42, -4.35)
  const screen = flat(picture('/work/img/roampilot.jpg', 2.24, 1.4), 2.24, 1.4, -0.25, 2.42, -4.29)
  screen.userData.url = 'https://roampilot-client.vercel.app/'
  clickable.push(screen)
  box(0.14, 0.4, 0.1, '#171d29', -0.25, 1.52, -4.4)
  box(0.8, 0.04, 0.4, '#171d29', -0.25, 1.34, -4.4)
  box(1.15, 0.05, 0.38, '#2d374c', -0.3, 1.35, -3.55)
  add(new THREE.CylinderGeometry(0.12, 0.1, 0.26, 24), mat('#2450d6'), -1.55, 1.45, -3.6)
  const resume = flat(picture('/work/img/Parv_Jain_Resume.jpg', 0.72, 1.02), 0.72, 1.02, 1.25, 1.9, -3.75)
  resume.rotation.set(-0.18, -0.15, 0)
  resume.userData.url = '/work/files/Parv_Jain_Resume.pdf'
  clickable.push(resume)
  // lamp
  add(new THREE.CylinderGeometry(0.2, 0.24, 0.05, 24), mat('#202a3d'), 2.38, 1.35, -4.2)
  box(0.05, 1.1, 0.05, '#202a3d', 2.38, 1.9, -4.2)
  add(new THREE.ConeGeometry(0.3, 0.34, 24, 1, true), mat('#e8633f', { side: THREE.DoubleSide }), 2.38, 2.55, -4.2)
  const lamp = new THREE.PointLight('#ffc98a', 9, 7, 2)
  lamp.position.set(2.38, 2.35, -4.0)
  scene.add(lamp)
  // chair
  box(1, 0.14, 0.95, '#2450d6', -1.1, 0.82, -2.35)
  box(1, 1.05, 0.14, '#2450d6', -1.1, 1.4, -1.9)
  box(0.1, 0.75, 0.1, '#202a3d', -1.1, 0.4, -2.35)
  box(0.8, 0.06, 0.12, '#202a3d', -1.1, 0.06, -2.35)
  box(0.12, 0.06, 0.8, '#202a3d', -1.1, 0.06, -2.35)

  flat(label('PARV JAIN', 1200, 220, { size: 150, weight: 800 }), 3.4, 0.62, -0.2, 4.35, -4.98)
  flat(label('watch · explain · choose · prove', 1200, 100, { color: '#2450d6', size: 54, weight: 600 }), 3.4, 0.28, -0.2, 3.86, -4.98)

  // ---------------------------------------------------------------- experience board
  box(2.7, 2.3, 0.08, '#a8764d', -3.9, 2.65, -4.96)
  const notes = [['Helium\nvoice bot 0→1', '#ffd166', -4.5, 3.15, 0.05], ['ICICI Pru\naffluence score', '#9fd8cb', -3.25, 3.2, -0.06], ['Spotify\nacademic', '#f4a38c', -4.45, 2.15, -0.04], ['39K+ monthly\ncheckouts', '#b9c9ff', -3.25, 2.15, 0.06]]
  notes.forEach(([text, bg, x, y, r]) => { flat(label(text, 440, 340, { bg, size: 52 }), 1.0, 0.78, x, y, -4.9).rotation.z = r })

  // ---------------------------------------------------------------- deck wall (left)
  const names = ['bluestone-lenskart', 'hilabs-carelens', 'meesho-dice', 'giva-ship-from-store', 'dawaroute-funnel', 'groww-voice-app', 'sharechat-quicktv', 'kuku-promo-finder']
  names.forEach((name, i) => {
    const poster = new THREE.Group()
    poster.position.set(-5.96, 3.35 - (i % 2) * 1.25, 2.5 - Math.floor(i / 2) * 1.9)
    poster.rotation.y = Math.PI / 2
    scene.add(poster)
    box(1.72, 1.1, 0.06, '#fffdf9', 0, 0, 0, poster)
    const art = flat(picture(`/work/img/${name}.jpg`, 1.62, 1.0), 1.62, 1.0, 0, 0, 0.04, poster)
    art.userData = { url: `/work/files/${name}.pdf`, group: poster }
    clickable.push(art)
  })
  const title = flat(label('DECKS', 600, 160, { color: '#fffdf9', size: 120, weight: 800 }), 1.8, 0.48, -5.97, 4.4, -0.35)
  title.rotation.y = Math.PI / 2

  // ---------------------------------------------------------------- window, shelf, rug, plant
  box(2.0, 2.0, 0.08, '#fffdf9', 4.25, 3.1, -4.96)
  flat(canvasTexture(256, 256, (g) => {
    const sky = g.createLinearGradient(0, 0, 0, 256)
    sky.addColorStop(0, '#6f9bea'); sky.addColorStop(1, '#ffd9b0')
    g.fillStyle = sky; g.fillRect(0, 0, 256, 256)
    g.fillStyle = '#fff3cf'; g.beginPath(); g.arc(180, 150, 30, 0, 7); g.fill()
    g.fillStyle = '#31456b'
    ;[[0, 190, 50], [55, 215, 40], [100, 175, 45], [150, 205, 60], [215, 185, 41]].forEach(([x, y, w]) => g.fillRect(x, y, w, 256 - y))
  }), 1.82, 1.82, 4.25, 3.1, -4.9)
  box(0.06, 1.82, 0.04, '#fffdf9', 4.25, 3.1, -4.87)
  ;[1.5, 2.5, 3.5].forEach((y) => {
    box(0.6, 0.08, 2.6, '#f1e7d6', 5.7, y, -2.2)
    for (let i = 0; i < 9; i++) {
      const h = 0.45 + ((i * 7 + y * 3) % 4) * 0.09
      box(0.4, h, 0.16, ['#2450d6', '#e8633f', '#f2c14e', '#2f8f83', '#202a3d'][(i + Math.floor(y)) % 5], 5.68, y + 0.04 + h / 2, -3.2 + i * 0.22)
    }
  })
  add(new THREE.CircleGeometry(2.2, 48), mat('#31558f'), 0, 0.012, -0.6).rotation.x = -Math.PI / 2
  add(new THREE.CircleGeometry(1.6, 48), mat('#e9dfcd'), 0, 0.018, -0.6).rotation.x = -Math.PI / 2
  add(new THREE.CylinderGeometry(0.42, 0.3, 0.7, 24), mat('#e8633f'), 4.5, 0.35, -3.9)
  const leaves = new THREE.Group()
  leaves.position.set(4.5, 0.7, -3.9)
  scene.add(leaves)
  for (let i = 0; i < 14; i++) {
    const a = i * 2.4
    const leaf = add(new THREE.SphereGeometry(0.26, 12, 10), mat(i % 2 ? '#2f8f63' : '#3fa878'), Math.cos(a) * 0.3, 0.25 + i * 0.08, Math.sin(a) * 0.3, leaves)
    leaf.scale.set(1, 0.45, 0.7)
    leaf.rotation.set(Math.sin(a) * 0.5, a, 0.4)
  }

  // hanging light and drifting dust
  const hanging = new THREE.Group()
  hanging.position.set(0, 6, -1)
  scene.add(hanging)
  box(0.02, 1.2, 0.02, '#202a3d', 0, -0.6, 0, hanging)
  add(new THREE.SphereGeometry(0.24, 24, 24), new THREE.MeshBasicMaterial({ color: '#ffe9bd' }), 0, -1.3, 0, hanging).castShadow = false
  const bulb = new THREE.PointLight('#ffe2b0', 14, 12, 2)
  bulb.position.y = -1.65
  hanging.add(bulb)
  const positions = new Float32Array(240 * 3)
  for (let i = 0; i < 240; i++) positions.set([Math.random() * 11 - 5.5, Math.random() * 5, Math.random() * 10 - 4.5], i * 3)
  const dustGeometry = new THREE.BufferGeometry()
  dustGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  const dust = new THREE.Points(dustGeometry, new THREE.PointsMaterial({ color: '#fff1cc', size: 0.025, transparent: true, opacity: 0.6 }))
  scene.add(dust)

  scene.add(new THREE.HemisphereLight('#fff6e8', '#4a5670', 1.7))
  const sun = new THREE.DirectionalLight('#fff0d6', 1.5)
  sun.position.set(3, 8, 4)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9 })
  sun.shadow.bias = -0.0005
  sun.shadow.normalBias = 0.03
  // the front wall must not shade the room
  sun.position.set(2, 10, 2)
  scene.add(sun)

  // ---------------------------------------------------------------- camera
  const v = (x, y, z) => new THREE.Vector3(x, y, z)
  // position, target, width that must stay visible
  const VIEWS = {
    door: { p: v(0, 2.1, 12.2), t: v(0, 1.9, 6), w: 3.4 },
    desk: { p: v(0.4, 2.9, 2.4), t: v(0, 2.3, -4.5), w: 6.4 },
    screen: { p: v(-0.25, 2.55, -1.3), t: v(-0.25, 2.35, -4.4), w: 2.7 },
    wall: { p: v(1.2, 2.8, -0.3), t: v(-6, 2.7, -0.35), w: 7.8 },
    board: { p: v(-3.4, 2.75, -0.6), t: v(-3.9, 2.6, -5), w: 3.1 },
    paper: { p: v(0.8, 2.35, -1.2), t: v(1.25, 1.9, -3.75), w: 1.9 },
  }
  let mobile = false
  function place(view) {
    // Space left free beside (or above) the panel decides how far back to stand.
    const free = mobile ? 1 : view === VIEWS.wall ? 0.4 : view === VIEWS.door ? 1 : 0.6
    const offset = view.p.clone().sub(view.t)
    const halfTan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))
    const need = view.w / (2 * halfTan * camera.aspect * free)
    const distance = Math.max(offset.length(), need)
    const p = view.t.clone().add(offset.setLength(distance))
    // stay inside the walls once through the door
    if (view !== VIEWS.door) { p.x = Math.min(p.x, 5.6); p.z = Math.min(p.z, 5.6); p.y = Math.min(p.y, 5.5) }
    const wide = THREE.MathUtils.radToDeg(2 * Math.atan(view.w / (2 * camera.aspect * free * p.distanceTo(view.t))))
    const fov = view === VIEWS.door ? camera.fov : THREE.MathUtils.clamp(wide, 50, 82)
    const shift = view === VIEWS.door ? 0 : (1 - free) / 2
    return { p, t: view.t, fov, x: mobile ? 0 : shift, y: mobile && view !== VIEWS.door ? 0.2 : 0 }
  }
  const state = { p: v(0, 0, 0), t: v(0, 0, 0), fov: 50, x: 0, y: 0 }
  const copy = (s) => { state.p.copy(s.p); state.t.copy(s.t); state.fov = s.fov; state.x = s.x; state.y = s.y }
  const mix = (a, b, k) => ({ p: a.p.clone().lerp(b.p, k), t: a.t.clone().lerp(b.t, k), fov: a.fov + (b.fov - a.fov) * k, x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k })
  const ease = (k) => k * k * (3 - 2 * k)

  // Hold still while a section fills the screen; travel in the gap to the next.
  function scrollTarget() {
    const y = scrollY
    const h = innerHeight
    for (let i = 0; i < sections.length; i++) {
      const s = sections[i]
      const next = sections[i + 1]
      const leave = s.offsetTop + s.offsetHeight - h
      if (!next || y <= leave) return { goal: place(VIEWS[s.dataset.view]), index: i }
      if (y < next.offsetTop) {
        const k = (y - leave) / (next.offsetTop - leave)
        return { goal: mix(place(VIEWS[s.dataset.view]), place(VIEWS[next.dataset.view]), ease(k)), index: k > 0.5 ? i + 1 : i }
      }
    }
  }

  function resize() {
    mobile = innerWidth <= 860
    renderer.setSize(innerWidth, innerHeight, false)
    camera.aspect = innerWidth / innerHeight
    camera.fov = 50
    camera.updateProjectionMatrix()
  }
  resize()
  addEventListener('resize', resize)

  let entry = null
  let inside = !body.classList.contains('locked')
  door.rotation.y = inside ? -1.85 : 0
  copy(inside ? scrollTarget().goal : place(VIEWS.door))
  startTour = () => {
    if (entry !== null || inside) return
    scrollTo(0, 0)
    if (reduce) { inside = true; door.rotation.y = -1.85; body.classList.remove('locked'); return }
    body.classList.add('entering')
    entry = performance.now()
  }

  const pointer = new THREE.Vector2(9, 9)
  const ray = new THREE.Raycaster()
  let hovered = null
  const overUi = (target) => target.closest && target.closest('.panel, #nav, #intro')
  function pick(event) {
    pointer.set((event.clientX / innerWidth) * 2 - 1, -(event.clientY / innerHeight) * 2 + 1)
    if (!inside || overUi(event.target)) return null
    ray.setFromCamera(pointer, camera)
    return ray.intersectObjects(clickable)[0]?.object ?? null
  }
  addEventListener('pointermove', (e) => { hovered = pick(e); body.style.cursor = hovered ? 'pointer' : '' })
  addEventListener('click', (e) => {
    const hit = pick(e)
    if (hit) window.open(hit.userData.url, '_blank', 'noopener')
  })

  const timer = new THREE.Clock()
  renderer.setAnimationLoop(() => {
    const dt = Math.min(timer.getDelta(), 0.1)
    const time = timer.elapsedTime
    if (entry !== null) {
      // door swings, then we walk through it
      const k = (performance.now() - entry) / 3400
      door.rotation.y = -1.85 * ease(THREE.MathUtils.clamp(k / 0.45, 0, 1))
      const walk = ease(THREE.MathUtils.clamp((k - 0.28) / 0.72, 0, 1))
      const from = place(VIEWS.door)
      const to = place(VIEWS.desk)
      const threshold = { p: v(0, 2.2, 5.2), t: v(0, 2.2, -4.5), fov: 55, x: 0, y: 0 }
      copy(walk < 0.5 ? mix(from, threshold, walk * 2) : mix(threshold, to, walk * 2 - 1))
      if (k >= 1) { entry = null; inside = true; body.classList.remove('locked', 'entering') }
    } else if (inside) {
      const { goal, index } = scrollTarget()
      copy(mix(state, goal, reduce ? 1 : 1 - Math.exp(-dt * 5)))
      const current = '#' + sections[index].id
      navLinks.forEach((a) => a.classList.toggle('on', a.getAttribute('href') === current))
    } else copy(place(VIEWS.door))

    const sway = reduce || mobile ? 0 : 1
    camera.position.copy(state.p)
    camera.position.x += (Math.abs(pointer.x) <= 1 ? pointer.x : 0) * 0.08 * sway
    camera.position.y += (Math.abs(pointer.y) <= 1 ? pointer.y : 0) * 0.05 * sway
    camera.lookAt(state.t)
    camera.fov = state.fov
    camera.setViewOffset(innerWidth, innerHeight, state.x * innerWidth, state.y * innerHeight, innerWidth, innerHeight)

    if (!reduce) {
      hanging.rotation.z = Math.sin(time * 0.8) * 0.03
      leaves.rotation.z = Math.sin(time * 0.9) * 0.025
      dust.position.y = Math.sin(time * 0.25) * 0.15
      dust.rotation.y = Math.sin(time * 0.05) * 0.04
    }
    clickable.forEach((m) => {
      const g = m.userData.group
      if (g) g.scale.setScalar(THREE.MathUtils.lerp(g.scale.x, m === hovered ? 1.09 : 1, 0.15))
    })
    renderer.render(scene, camera)
  })
}
