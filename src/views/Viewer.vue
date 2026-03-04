<template>
  <div class="viewer-container">
    <!-- 控制面板 -->
    <div class="control-panel" :class="{ collapsed: sidebarCollapsed }">
      <button class="sidebar-toggle" @click="toggleSidebar" :title="sidebarCollapsed ? '展开' : '收起'">
        <span v-if="sidebarCollapsed">→</span>
        <span v-else>←</span>
      </button>
      
      <div class="panel-content" v-show="!sidebarCollapsed">
        <div class="control-header">
          <h2>{{ t('viewer.pageTitle') }}</h2>
        </div>

        <div class="control-group" id="statusBlock">
          <label>{{ t('viewer.statusLabel') }}</label>
          <div class="status-info">
            <span>{{ t('viewer.statusCoord') }}</span><br>
            <span>{{ t('viewer.statusOrientation') }}</span>
            <span class="north-indicator" data-i18n="viewer.statusNorth">↑ {{ t('viewer.statusNorth') }}</span>
          </div>
        </div>

        <div class="control-group">
          <label>{{ t('viewer.step1') }}</label>
          <div class="file-upload">
            <label for="jsonInput" class="file-upload-btn">📂 {{ t('viewer.selectJson') }}</label>
            <input type="file" id="jsonInput" accept=".json" @change="handleFileUpload">
          </div>
        </div>

        <div class="control-group">
          <label>{{ t('viewer.step2') }}</label>
          <div class="location-config">
            <div class="location-row">
              <label>{{ t('viewer.cityLabel') }}</label>
              <select id="citySelect" v-model="selectedCity" @change="updateLocation">
                <option value="">{{ t('viewer.selectCity') }}</option>
                <option v-for="city in cities" :key="city.name" :value="city.name">
                  {{ city.name }} ({{ city.lat }}°)
                </option>
              </select>
            </div>
            <div class="location-row">
              <label>{{ t('viewer.latitudeLabel') }}</label>
              <input type="number" id="projectLat" v-model.number="latitude" 
                     step="0.01" min="-90" max="90" @change="updateLocation">
            </div>
          </div>
        </div>

        <div class="control-group">
          <label>{{ t('viewer.step3') }}</label>
          <div class="season-selector">
            <button 
              v-for="season in seasons" 
              :key="season.value"
              class="season-btn"
              :class="{ active: currentSeason === season.value }"
              @click="setSeason(season.value)"
            >
              {{ t(season.label) }}
            </button>
          </div>
        </div>

        <div class="control-group">
          <label>{{ t('viewer.step4') }}</label>
          <div class="time-controls">
            <input type="range" id="timeSlider" min="6" max="18" step="0.1" 
                   v-model.number="currentTime" @input="updateTime">
            <div class="time-display">
              <span id="timeText">{{ formatTime(currentTime) }}</span>
            </div>
          </div>
        </div>

        <div class="control-group" v-if="sunlightResults">
          <label>{{ t('viewer.analysisResults') }}</label>
          <div class="results-panel">
            <button class="btn btn-secondary" @click="toggleHeatmap">
              {{ showHeatmap ? t('viewer.hideHeatmap') : t('viewer.showHeatmap') }}
            </button>
            <div class="stats-info" v-html="sunlightStats"></div>
          </div>
        </div>

        <div class="control-group">
          <div class="checkbox-group">
            <label class="checkbox-label">
              <input type="checkbox" id="showOwnOnly" v-model="showOwnOnly" @change="updateVisibility">
              {{ t('viewer.showOwnOnly') }}
            </label>
          </div>
        </div>
      </div>
    </div>

    <!-- 3D 场景容器 -->
    <div id="canvas-container" ref="canvasContainer"></div>

    <!-- 加载状态 -->
    <div v-if="loading" class="loading-overlay">
      <div class="loading-spinner"></div>
      <p>{{ loadingText }}</p>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, computed } from 'vue'
import { useAppStore } from '../stores/app'
import * as THREE from 'three'
import { CONFIG } from '../config'
import { cities } from '../data/cities'

// Store
const appStore = useAppStore()

// 响应式数据
const canvasContainer = ref(null)
const loading = ref(false)
const loadingText = ref('')
const sidebarCollapsed = ref(false)
const selectedCity = ref('')
const latitude = ref(36.65)
const currentTime = ref(10)
const currentSeason = ref('winter')
const showOwnOnly = ref(false)
const showHeatmap = ref(false)
const sunlightResults = ref(null)
const sunlightStats = ref('')

// 场景相关变量
let scene, camera, renderer, controls
let buildingsGroup, heatmapGroup, compass
let raycaster, mouse
let animationId

// 季节选项
const seasons = [
  { value: 'winter', label: 'viewer.winter' },
  { value: 'spring', label: 'viewer.spring' },
  { value: 'summer', label: 'viewer.summer' },
  { value: 'autumn', label: 'viewer.autumn' }
]

// 翻译函数
const t = (key) => {
  // 这里可以实现完整的国际化逻辑
  const translations = {
    zh: {
      'viewer.pageTitle': '☀️ 楼盘采光模拟',
      'viewer.statusLabel': '当前状态',
      'viewer.statusCoord': '坐标对齐规划图',
      'viewer.statusOrientation': '方位：',
      'viewer.statusNorth': '↑ 上北下南',
      'viewer.step1': '1. 导入数据',
      'viewer.selectJson': '选择 JSON 文件',
      'viewer.step2': '2. 项目位置',
      'viewer.cityLabel': '城市',
      'viewer.selectCity': '选择城市',
      'viewer.latitudeLabel': '纬度',
      'viewer.step3': '3. 季节选择',
      'viewer.step4': '4. 时间控制',
      'viewer.winter': '冬至',
      'viewer.spring': '春分',
      'viewer.summer': '夏至',
      'viewer.autumn': '秋分',
      'viewer.analysisResults': '分析结果',
      'viewer.showHeatmap': '显示热力图',
      'viewer.hideHeatmap': '隐藏热力图',
      'viewer.showOwnOnly': '只显示本小区',
      'viewer.loading': '加载中...'
    },
    en: {
      'viewer.pageTitle': '☀️ Building Sunlight Simulation',
      'viewer.statusLabel': 'Status',
      'viewer.statusCoord': 'Coordinates aligned with plan',
      'viewer.statusOrientation': 'Orientation: ',
      'viewer.statusNorth': '↑ North Up',
      'viewer.step1': '1. Import Data',
      'viewer.selectJson': 'Select JSON File',
      'viewer.step2': '2. Location',
      'viewer.cityLabel': 'City',
      'viewer.selectCity': 'Select City',
      'viewer.latitudeLabel': 'Latitude',
      'viewer.step3': '3. Season',
      'viewer.step4': '4. Time Control',
      'viewer.winter': 'Winter Solstice',
      'viewer.spring': 'Spring Equinox',
      'viewer.summer': 'Summer Solstice',
      'viewer.autumn': 'Autumn Equinox',
      'viewer.analysisResults': 'Analysis Results',
      'viewer.showHeatmap': 'Show Heatmap',
      'viewer.hideHeatmap': 'Hide Heatmap',
      'viewer.showOwnOnly': 'Show Own Community Only',
      'viewer.loading': 'Loading...'
    }
  }
  
  const lang = appStore.language
  return translations[lang]?.[key] || key
}

// 初始化 Three.js 场景
const initScene = () => {
  // 场景设置
  scene = new THREE.Scene()
  scene.background = new THREE.Color(CONFIG.SCENE.BACKGROUND_COLOR)
  scene.fog = new THREE.Fog(CONFIG.SCENE.FOG_COLOR, CONFIG.SCENE.FOG_NEAR, CONFIG.SCENE.FOG_FAR)

  // 相机设置
  camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 1, 5000)
  camera.position.set(200, 260, 320)

  // 渲染器设置
  renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.setSize(window.innerWidth, window.innerHeight)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap
  
  canvasContainer.value.appendChild(renderer.domElement)

  // 控制器设置
  controls = new THREE.OrbitControls(camera, renderer.domElement)
  controls.enableDamping = true
  controls.maxPolarAngle = Math.PI / 2 - 0.1

  // 地面
  const planeGeometry = new THREE.PlaneGeometry(4000, 4000)
  const planeMaterial = new THREE.MeshStandardMaterial({ 
    color: CONFIG.MATERIALS.GROUND_COLOR, 
    roughness: 0.95, 
    metalness: 0.0 
  })
  const plane = new THREE.Mesh(planeGeometry, planeMaterial)
  plane.rotation.x = -Math.PI / 2
  plane.receiveShadow = true
  scene.add(plane)

  // 网格
  const gridHelper = new THREE.GridHelper(2000, 100, 0xcfd8e3, 0xe9eff5)
  scene.add(gridHelper)

  // 罗盘
  compass = createCompass()
  scene.add(compass)

  // 建筑组
  buildingsGroup = new THREE.Group()
  scene.add(buildingsGroup)

  // 热力图层组
  heatmapGroup = new THREE.Group()
  scene.add(heatmapGroup)

  // 光照设置
  const ambientLight = new THREE.AmbientLight(0xffffff, 0.6)
  scene.add(ambientLight)

  const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8)
  directionalLight.position.set(100, 200, 100)
  directionalLight.castShadow = true
  directionalLight.shadow.mapSize.width = 2048
  directionalLight.shadow.mapSize.height = 2048
  scene.add(directionalLight)

  // 射线检测
  raycaster = new THREE.Raycaster()
  mouse = new THREE.Vector2()

  // 事件监听
  renderer.domElement.addEventListener('click', onCanvasClick)
  window.addEventListener('resize', onWindowResize)
}

// 创建罗盘
const createCompass = () => {
  const compassGroup = new THREE.Group()
  
  // 罗盘底座
  const baseGeometry = new THREE.CylinderGeometry(20, 20, 0.5, 32)
  const baseMaterial = new THREE.MeshStandardMaterial({ 
    color: 0xffffff, 
    roughness: 0.3, 
    metalness: 0.1 
  })
  const base = new THREE.Mesh(baseGeometry, baseMaterial)
  base.position.y = 0.25
  compassGroup.add(base)
  
  // 罗盘刻度盘
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 512
  const ctx = canvas.getContext('2d')
  
  // 背景
  ctx.fillStyle = '#f8f9fa'
  ctx.beginPath()
  ctx.arc(256, 256, 256, 0, Math.PI * 2)
  ctx.fill()
  
  // 外圈
  ctx.strokeStyle = '#2c3e50'
  ctx.lineWidth = 4
  ctx.beginPath()
  ctx.arc(256, 256, 250, 0, Math.PI * 2)
  ctx.stroke()
  
  // 刻度和方位
  const directions = [
    { angle: 0, label: 'N', color: '#e74c3c', size: 48 },
    { angle: 90, label: 'E', color: '#34495e', size: 36 },
    { angle: 180, label: 'S', color: '#34495e', size: 36 },
    { angle: 270, label: 'W', color: '#34495e', size: 36 }
  ]
  
  // 绘制刻度
  for (let i = 0; i < 360; i += 10) {
    const angle = (i - 90) * Math.PI / 180
    const isMain = i % 30 === 0
    const length = isMain ? 30 : 15
    const width = isMain ? 3 : 1
    
    const x1 = 256 + Math.cos(angle) * 220
    const y1 = 256 + Math.sin(angle) * 220
    const x2 = 256 + Math.cos(angle) * (220 - length)
    const y2 = 256 + Math.sin(angle) * (220 - length)
    
    ctx.strokeStyle = '#34495e'
    ctx.lineWidth = width
    ctx.beginPath()
    ctx.moveTo(x1, y1)
    ctx.lineTo(x2, y2)
    ctx.stroke()
  }
  
  // 绘制方位文字
  directions.forEach(dir => {
    const angle = (dir.angle - 90) * Math.PI / 180
    const x = 256 + Math.cos(angle) * 170
    const y = 256 + Math.sin(angle) * 170
    
    ctx.fillStyle = dir.color
    ctx.font = `bold ${dir.size}px Arial`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(dir.label, x, y)
  })
  
  // 中心装饰
  ctx.fillStyle = '#34495e'
  ctx.beginPath()
  ctx.arc(256, 256, 15, 0, Math.PI * 2)
  ctx.fill()
  
  const texture = new THREE.CanvasTexture(canvas)
  const discGeometry = new THREE.CircleGeometry(19.5, 64)
  const discMaterial = new THREE.MeshStandardMaterial({ 
    map: texture, 
    roughness: 0.4,
    metalness: 0.1
  })
  const disc = new THREE.Mesh(discGeometry, discMaterial)
  disc.rotation.x = -Math.PI / 2
  disc.position.y = 0.6
  compassGroup.add(disc)
  
  // 指北针 - 红色箭头
  const arrowShape = new THREE.Shape()
  arrowShape.moveTo(0, 12)
  arrowShape.lineTo(-2, 0)
  arrowShape.lineTo(0, -1)
  arrowShape.lineTo(2, 0)
  arrowShape.closePath()
  
  const arrowGeometry = new THREE.ExtrudeGeometry(arrowShape, {
    depth: 1,
    bevelEnabled: false
  })
  const arrowMaterial = new THREE.MeshStandardMaterial({ 
    color: 0xe74c3c,
    roughness: 0.3,
    metalness: 0.2
  })
  const arrow = new THREE.Mesh(arrowGeometry, arrowMaterial)
  arrow.rotation.x = -Math.PI / 2
  arrow.position.y = 1.2
  compassGroup.add(arrow)
  
  compassGroup.position.set(0, 0.5, 180)
  return compassGroup
}

// 文件上传处理
const handleFileUpload = async (event) => {
  const file = event.target.files[0]
  if (!file) return
  
  loading.value = true
  loadingText.value = '正在加载项目数据...'
  
  try {
    const text = await file.text()
    const data = JSON.parse(text)
    
    appStore.loadProjectData(data)
    loadBuildings(data)
    
    // 更新界面状态
    if (data.config) {
      latitude.value = data.config.latitude || 36.65
      selectedCity.value = data.config.city || ''
    }
    
  } catch (error) {
    console.error('加载文件失败:', error)
    alert('文件加载失败，请检查文件格式')
  } finally {
    loading.value = false
  }
}

// 加载建筑数据
const loadBuildings = (data) => {
  clearGroup(buildingsGroup)
  
  if (!data || !data.buildings) return
  
  data.buildings.forEach((building, index) => {
    if (!building.points || building.points.length < 3) return
    
    const shape = new THREE.Shape()
    const points = building.points
    
    shape.moveTo(points[0].x, points[0].y)
    for (let i = 1; i < points.length; i++) {
      shape.lineTo(points[i].x, points[i].y)
    }
    shape.lineTo(points[0].x, points[0].y)
    
    const height = building.floors * building.floorHeight
    const extrudeSettings = {
      depth: height,
      bevelEnabled: false
    }
    
    const geometry = new THREE.ExtrudeGeometry(shape, extrudeSettings)
    
    // 创建纹理
    const unitsPerFloor = building.unitsPerFloor || CONFIG.DEFAULTS.UNITS_PER_FLOOR
    const texture = createFacadeTexture(building.floors, unitsPerFloor)
    
    const material = new THREE.MeshStandardMaterial({ 
      map: texture,
      roughness: 0.8,
      metalness: 0.1
    })
    
    const mesh = new THREE.Mesh(geometry, material)
    mesh.position.set(0, 0, 0)
    mesh.castShadow = true
    mesh.receiveShadow = true
    mesh.userData = {
      type: 'building',
      buildingData: building,
      buildingIndex: index
    }
    
    buildingsGroup.add(mesh)
    
    // 添加边缘线
    const edges = createEdgeLines(geometry)
    mesh.add(edges)
    
    // 添加标签
    const center = getBuildingCenter(building)
    const label = createLabel(building.name || `建筑${index + 1}`, center.x, height + 2, center.y)
    if (label) {
      buildingsGroup.add(label)
    }
  })
  
  // 调整视角
  fitViewToBuildings()
  
  // 计算日照分析
  if (data.buildings.length > 0) {
    calculateSunlightAnalysis()
  }
}

// 创建建筑纹理
const createFacadeTexture = (floors, unitsPerFloor) => {
  const floorPx = 28
  const width = 512
  const height = Math.max(floors * floorPx, 4)
  
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  
  const grd = ctx.createLinearGradient(0, 0, 0, canvas.height)
  grd.addColorStop(0, '#b1bfd1')
  grd.addColorStop(1, '#a2b2c7')
  ctx.fillStyle = grd
  ctx.fillRect(0, 0, width, canvas.height)
  
  for (let f = 0; f < floors; f++) {
    const y0 = Math.floor(f * floorPx)
    const y1 = Math.floor((f + 1) * floorPx)
    const bandH = y1 - y0
    
    const nUnits = Math.max(1, unitsPerFloor[f] || 1)
    if (nUnits > 1) {
      const step = width / nUnits
      for (let i = 1; i < nUnits; i++) {
        const x = Math.round(i * step)
        ctx.fillStyle = 'rgba(35,45,60,0.6)'
        ctx.fillRect(x - 1, y0, 2, bandH)
        ctx.fillStyle = 'rgba(255,255,255,0.22)'
        ctx.fillRect(x + 1, y0, 1, bandH)
      }
    }
    
    if (f < floors - 1) {
      ctx.fillStyle = 'rgba(35,45,60,0.55)'
      ctx.fillRect(0, y1 - 1, width, 2)
      ctx.fillStyle = 'rgba(255,255,255,0.25)'
      ctx.fillRect(0, y1 + 1, width, 1)
    }
  }
  
  const tex = new THREE.CanvasTexture(canvas)
  tex.wrapS = THREE.ClampToEdgeWrapping
  tex.wrapT = THREE.ClampToEdgeWrapping
  tex.anisotropy = 8
  tex.needsUpdate = true
  return tex
}

// 创建边缘线
const createEdgeLines = (geometry, color = 0x435061, opacity = 0.5) => {
  const edges = new THREE.EdgesGeometry(geometry, 15)
  const line = new THREE.LineSegments(
    edges,
    new THREE.LineBasicMaterial({ color, linewidth: 1, transparent: true, opacity })
  )
  return line
}

// 创建标签
const createLabel = (text, x, y, z) => {
  const t = (text ?? '').toString().trim()
  if (!t) return null
  
  const canvas = document.createElement('canvas')
  const size = 256
  canvas.width = size
  canvas.height = size / 2
  const ctx = canvas.getContext('2d')
  
  const r = 28, w = size - 24, h = (size / 2) - 24, x0 = 12, y0 = 12
  ctx.fillStyle = "rgba(0, 0, 0, 0.6)"
  ctx.beginPath()
  ctx.moveTo(x0 + r, y0)
  ctx.arcTo(x0 + w, y0, x0 + w, y0 + h, r)
  ctx.arcTo(x0 + w, y0 + h, x0, y0 + h, r)
  ctx.arcTo(x0, y0 + h, x0, y0, r)
  ctx.arcTo(x0, y0, x0 + r, y0, r)
  ctx.closePath()
  ctx.fill()
  
  ctx.font = "bold 72px Arial, Helvetica, sans-serif"
  ctx.fillStyle = "#ffffff"
  ctx.textAlign = "center"
  ctx.textBaseline = "middle"
  ctx.fillText(t, size / 2, (size / 4) + 2)
  
  const tex = new THREE.CanvasTexture(canvas)
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ 
    map: tex, 
    depthTest: false, 
    depthWrite: false, 
    transparent: true 
  }))
  sprite.scale.set(12, 6, 1)
  sprite.position.set(x, y + 4, z)
  sprite.userData.type = 'label'
  return sprite
}

// 获取建筑中心点
const getBuildingCenter = (building) => {
  const points = building.points
  if (!points || points.length === 0) return { x: 0, y: 0 }
  
  let sumX = 0, sumY = 0
  points.forEach(point => {
    sumX += point.x
    sumY += point.y
  })
  
  return {
    x: sumX / points.length,
    y: sumY / points.length
  }
}

// 计算日照分析
const calculateSunlightAnalysis = async () => {
  loading.value = true
  loadingText.value = '正在计算日照分析...'
  
  try {
    const results = await calculateSunlightDuration((progress) => {
      loadingText.value = `计算进度: ${Math.round(progress * 100)}%`
    })
    
    sunlightResults.value = results
    showSunlightStats(results)
    
  } catch (error) {
    console.error('日照分析计算失败:', error)
    alert('日照分析计算失败')
  } finally {
    loading.value = false
  }
}

// 计算日照时长
const calculateSunlightDuration = async (progressCallback) => {
  const buildingMeshes = collectBuildingMeshes()
  const raycaster = new THREE.Raycaster()
  
  const results = []
  const buildings = appStore.buildings
  
  for (let i = 0; i < buildings.length; i++) {
    const building = buildings[i]
    const samplingPoints = calculateSamplingPoints(building, i)
    
    const pointResults = []
    
    for (const point of samplingPoints) {
      let totalSunlight = 0
      
      // 从早上6点到晚上6点，每30分钟计算一次
      for (let hour = 6; hour <= 18; hour += 0.5) {
        const sunDirection = calculateSunDirection(hour, latitude.value, getSolarDeclination())
        
        if (checkSunlight(point, sunDirection, buildingMeshes, raycaster)) {
          totalSunlight += 0.5
        }
      }
      
      pointResults.push({
        point: point,
        sunlightHours: totalSunlight
      })
    }
    
    results.push({
      buildingIndex: i,
      building: building,
      points: pointResults
    })
    
    if (progressCallback) {
      progressCallback((i + 1) / buildings.length)
    }
  }
  
  return results
}

// 获取太阳赤纬角
const getSolarDeclination = () => {
  const declinations = {
    winter: -23.44,
    spring: 0,
    summer: 23.44,
    autumn: 0
  }
  return declinations[currentSeason.value] || -23.44
}

// 计算太阳方向
const calculateSunDirection = (hour, latitude, declination) => {
  const hourAngle = (hour - 12) * 15 // 度
  const latRad = latitude * Math.PI / 180
  const decRad = declination * Math.PI / 180
  const hourRad = hourAngle * Math.PI / 180
  
  // 计算太阳高度角和方位角
  const elevation = Math.asin(
    Math.sin(latRad) * Math.sin(decRad) + 
    Math.cos(latRad) * Math.cos(decRad) * Math.cos(hourRad)
  )
  
  const azimuth = Math.atan2(
    Math.sin(hourRad),
    Math.cos(hourRad) * Math.sin(latRad) - Math.tan(decRad) * Math.cos(latRad)
  )
  
  // 转换为方向向量
  return new THREE.Vector3(
    Math.cos(elevation) * Math.sin(azimuth),
    Math.sin(elevation),
    Math.cos(elevation) * Math.cos(azimuth)
  ).normalize()
}

// 检查日照
const checkSunlight = (point, sunDirection, buildingMeshes, raycaster) => {
  raycaster.set(point, sunDirection)
  const intersects = raycaster.intersectObjects(buildingMeshes)
  
  // 如果没有交集，说明有日照
  return intersects.length === 0
}

// 计算采样点
const calculateSamplingPoints = (building, buildingIndex) => {
  const points = []
  const vertices = building.points
  
  if (!vertices || vertices.length < 3) return points
  
  // 在建筑顶部创建采样点网格
  const bounds = getBounds(vertices)
  const gridSize = 5 // 米
  
  for (let x = bounds.minX; x <= bounds.maxX; x += gridSize) {
    for (let z = bounds.minY; z <= bounds.maxY; z += gridSize) {
      const point = new THREE.Vector3(x, building.floors * building.floorHeight, z)
      
      // 检查点是否在建筑内部
      if (isPointInPolygon(point, vertices)) {
        points.push(point)
      }
    }
  }
  
  return points
}

// 获取边界
const getBounds = (points) => {
  let minX = Infinity, maxX = -Infinity
  let minY = Infinity, maxY = -Infinity
  
  points.forEach(point => {
    minX = Math.min(minX, point.x)
    maxX = Math.max(maxX, point.x)
    minY = Math.min(minY, point.y)
    maxY = Math.max(maxY, point.y)
  })
  
  return { minX, maxX, minY, maxY }
}

// 检查点是否在多边形内
const isPointInPolygon = (point, vertices) => {
  let inside = false
  const x = point.x, z = point.z
  
  for (let i = 0, j = vertices.length - 1; i < vertices.length; j = i++) {
    const xi = vertices[i].x, zi = vertices[i].y
    const xj = vertices[j].x, zj = vertices[j].y
    
    if (((zi > z) !== (zj > z)) && (x < (xj - xi) * (z - zi) / (zj - zi) + xi)) {
      inside = !inside
    }
  }
  
  return inside
}

// 收集建筑网格
const collectBuildingMeshes = () => {
  const meshes = []
  buildingsGroup.traverse((child) => {
    if (child.isMesh && child.userData.type === 'building') {
      meshes.push(child)
    }
  })
  return meshes
}

// 显示日照统计
const showSunlightStats = (results) => {
  let totalHours = 0
  let totalPoints = 0
  
  results.forEach(result => {
    result.points.forEach(point => {
      totalHours += point.sunlightHours
      totalPoints++
    })
  })
  
  const avgHours = totalPoints > 0 ? (totalHours / totalPoints).toFixed(1) : 0
  
  sunlightStats.value = `
    <div class="stats-item">
      <span>总采样点:</span>
      <span>${totalPoints}</span>
    </div>
    <div class="stats-item">
      <span>平均日照:</span>
      <span>${avgHours} 小时</span>
    </div>
  `
}

// 切换热力图
const toggleHeatmap = () => {
  showHeatmap.value = !showHeatmap.value
  
  if (showHeatmap.value && sunlightResults.value) {
    createHeatmapLayer(sunlightResults.value)
  } else {
    clearGroup(heatmapGroup)
  }
}

// 创建热力图层
const createHeatmapLayer = (results) => {
  clearGroup(heatmapGroup)
  
  results.forEach(result => {
    result.points.forEach(pointData => {
      const { point, sunlightHours } = pointData
      const color = getSunlightColor(sunlightHours)
      
      // 创建热力点
      const geometry = new THREE.SphereGeometry(1, 8, 8)
      const material = new THREE.MeshBasicMaterial({ 
        color: color,
        transparent: true,
        opacity: 0.7
      })
      
      const sphere = new THREE.Mesh(geometry, material)
      sphere.position.copy(point)
      heatmapGroup.add(sphere)
    })
  })
}

// 获取日照颜色
const getSunlightColor = (hours, maxHours = 8) => {
  const ratio = Math.min(hours / maxHours, 1)
  
  if (ratio < 0.3) {
    return new THREE.Color(0xff0000) // 红色 - 日照不足
  } else if (ratio < 0.6) {
    return new THREE.Color(0xffff00) // 黄色 - 日照一般
  } else {
    return new THREE.Color(0x00ff00) // 绿色 - 日照充足
  }
}

// 画布点击事件
const onCanvasClick = (event) => {
  if (!scene || !camera) return
  
  const rect = renderer.domElement.getBoundingClientRect()
  mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1
  mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1
  
  raycaster.setFromCamera(mouse, camera)
  
  const intersects = raycaster.intersectObjects(buildingsGroup.children, true)
  
  if (intersects.length > 0) {
    const intersected = intersects[0].object
    if (intersected.userData.type === 'building') {
      showBuildingInfo(intersected.userData.buildingData)
    }
  }
}

// 显示建筑信息
const showBuildingInfo = (building) => {
  const info = `
    建筑名称: ${building.name || '未命名'}
    楼层数: ${building.floors} 层
    层高: ${building.floorHeight} 米
    总高度: ${building.floors * building.floorHeight} 米
  `
  alert(info)
}

// 窗口大小调整
const onWindowResize = () => {
  if (!camera || !renderer) return
  
  camera.aspect = window.innerWidth / window.innerHeight
  camera.updateProjectionMatrix()
  renderer.setSize(window.innerWidth, window.innerHeight)
}

// 动画循环
const animate = () => {
  animationId = requestAnimationFrame(animate)
  
  if (controls) {
    controls.update()
  }
  
  if (renderer && scene && camera) {
    renderer.render(scene, camera)
  }
}

// 侧边栏切换
const toggleSidebar = () => {
  sidebarCollapsed.value = !sidebarCollapsed.value
}

// 位置更新
const updateLocation = () => {
  appStore.updateConfig({
    latitude: latitude.value,
    city: selectedCity.value
  })
  
  if (appStore.buildings.length > 0) {
    calculateSunlightAnalysis()
  }
}

// 季节设置
const setSeason = (season) => {
  currentSeason.value = season
  appStore.updateConfig({ season })
  
  if (appStore.buildings.length > 0) {
    calculateSunlightAnalysis()
  }
}

// 时间更新
const updateTime = () => {
  appStore.updateConfig({ time: currentTime.value })
  updateSun()
}

// 更新太阳位置
const updateSun = () => {
  if (!scene) return
  
  const sunDirection = calculateSunDirection(currentTime.value, latitude.value, getSolarDeclination())
  
  // 更新太阳位置（简化显示）
  const sunPosition = sunDirection.clone().multiplyScalar(500)
  appStore.setSunPosition(sunPosition)
}

// 可见性更新
const updateVisibility = () => {
  // 这里可以实现只显示本小区的逻辑
  console.log('更新可见性:', showOwnOnly.value)
}

// 格式化时间
const formatTime = (hour) => {
  const h = Math.floor(hour)
  const m = Math.round((hour - h) * 60)
  return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`
}

// 清空组
const clearGroup = (group) => {
  while (group.children.length > 0) {
    const child = group.children[0]
    group.remove(child)
    if (child.geometry) child.geometry.dispose()
    if (child.material) {
      if (Array.isArray(child.material)) {
        child.material.forEach(mat => mat.dispose())
      } else {
        child.material.dispose()
      }
    }
  }
}

// 调整视角到建筑
const fitViewToBuildings = (padding = 1.3) => {
  if (!buildingsGroup.children.length || !camera || !controls) return
  
  const box = new THREE.Box3().setFromObject(buildingsGroup)
  const center = box.getCenter(new THREE.Vector3())
  const size = box.getSize(new THREE.Vector3())
  
  const maxDim = Math.max(size.x, size.y, size.z)
  const distance = maxDim * padding
  
  camera.position.set(center.x + distance, center.y + distance, center.z + distance)
  camera.lookAt(center)
  controls.target.copy(center)
  controls.update()
}

// 生命周期
onMounted(() => {
  initScene()
  animate()
  
  // 如果有项目数据，加载它
  if (appStore.projectData) {
    loadBuildings(appStore.projectData)
  }
})

onUnmounted(() => {
  if (animationId) {
    cancelAnimationFrame(animationId)
  }
  
  if (renderer) {
    renderer.dispose()
  }
  
  window.removeEventListener('resize', onWindowResize)
})
</script>

<style scoped>
.viewer-container {
  position: relative;
  width: 100%;
  height: 100%;
  display: flex;
}

.control-panel {
  width: 320px;
  background-color: white;
  box-shadow: 2px 0 10px rgba(0,0,0,0.1);
  padding: 20px;
  overflow-y: auto;
  position: relative;
  transition: width 0.3s ease;
}

.control-panel.collapsed {
  width: 40px;
  padding: 20px 8px;
}

.sidebar-toggle {
  position: absolute;
  top: 20px;
  right: 10px;
  background: none;
  border: none;
  font-size: 16px;
  cursor: pointer;
  padding: 4px;
  border-radius: 4px;
  transition: background-color 0.2s;
}

.sidebar-toggle:hover {
  background-color: #f0f0f0;
}

.control-header {
  margin-bottom: 20px;
  padding-bottom: 10px;
  border-bottom: 1px solid #eee;
}

.control-header h2 {
  font-size: 18px;
  color: #333;
  margin: 0;
}

.control-group {
  margin-bottom: 20px;
  padding: 15px;
  background-color: #f8f9fa;
  border-radius: 6px;
}

.control-group label {
  display: block;
  font-weight: 600;
  color: #555;
  margin-bottom: 8px;
  font-size: 14px;
}

.status-info {
  font-size: 13px;
  color: #666;
  line-height: 1.5;
}

.north-indicator {
  color: #e74c3c;
  font-weight: 800;
}

.location-config {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.location-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
}

.location-row label {
  margin: 0;
  font-size: 12px;
  min-width: 60px;
}

.location-row select,
.location-row input {
  flex: 1;
  padding: 6px 8px;
  border: 1px solid #ddd;
  border-radius: 4px;
  font-size: 12px;
}

.season-selector {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}

.season-btn {
  padding: 8px 12px;
  border: 1px solid #ddd;
  background-color: white;
  border-radius: 4px;
  cursor: pointer;
  font-size: 12px;
  transition: all 0.2s;
}

.season-btn:hover {
  background-color: #f8f9fa;
}

.season-btn.active {
  background-color: #007bff;
  color: white;
  border-color: #007bff;
}

.time-controls {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.time-controls input[type="range"] {
  width: 100%;
  margin: 0;
}

.time-display {
  text-align: center;
  font-size: 14px;
  font-weight: 600;
  color: #007bff;
}

.results-panel {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.stats-info {
  font-size: 12px;
  color: #666;
}

.stats-item {
  display: flex;
  justify-content: space-between;
  margin-bottom: 4px;
}

.checkbox-group {
  display: flex;
  align-items: center;
}

.checkbox-label {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  font-weight: normal !important;
  margin: 0 !important;
}

#canvas-container {
  flex: 1;
  position: relative;
  overflow: hidden;
}

.loading-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-color: rgba(0,0,0,0.5);
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  z-index: 1000;
}

.loading-spinner {
  width: 40px;
  height: 40px;
  border: 4px solid #f3f3f3;
  border-top: 4px solid #007bff;
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin-bottom: 16px;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

.loading-overlay p {
  color: white;
  font-size: 14px;
}

.file-upload {
  position: relative;
}

.file-upload-btn {
  display: inline-block;
  padding: 8px 16px;
  background-color: #28a745;
  color: white;
  border-radius: 4px;
  cursor: pointer;
  font-size: 12px;
  transition: background-color 0.2s;
}

.file-upload-btn:hover {
  background-color: #218838;
}

.file-upload input[type="file"] {
  position: absolute;
  opacity: 0;
  width: 100%;
  height: 100%;
  cursor: pointer;
}
</style>