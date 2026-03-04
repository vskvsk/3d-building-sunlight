<template>
  <div class="editor-container">
    <!-- 侧边栏 -->
    <div class="sidebar">
      <div class="sidebar-header">
        <h3>🛠️ {{ t('editor.pageTitle') }}</h3>
        <div class="lang-switcher">
          <button 
            class="lang-btn" 
            :class="{ active: appStore.language === 'zh' }"
            @click="appStore.setLanguage('zh')"
          >
            中文
          </button>
          <button 
            class="lang-btn" 
            :class="{ active: appStore.language === 'en' }"
            @click="appStore.setLanguage('en')"
          >
            EN
          </button>
        </div>
      </div>

      <!-- 上传区域 -->
      <div class="step-section" id="step-upload">
        <label>{{ t('editor.step1Title') }}</label>
        <div class="file-upload-area">
          <input 
            type="file" 
            id="fileInput" 
            accept="image/*" 
            @change="handleImageUpload"
            :disabled="imageLoaded"
          >
          <div class="upload-placeholder" v-if="!imageLoaded">
            <div class="upload-icon">📷</div>
            <p>{{ t('editor.step1Hint') }}</p>
            <button class="btn btn-primary" @click="triggerFileInput">
              {{ t('editor.selectImage') }}
            </button>
          </div>
          <div class="upload-preview" v-else>
            <img :src="imagePreview" alt="预览">
            <button class="btn btn-secondary" @click="removeImage">
              {{ t('editor.removeImage') }}
            </button>
          </div>
        </div>
      </div>

      <!-- 比例尺标定 -->
      <div class="step-section" id="step-scale" v-if="imageLoaded">
        <label>{{ t('editor.step2Title') }}</label>
        <div class="scale-status">
          <span>{{ t('editor.scaleStatus') }}:</span>
          <span :class="{ 'status-set': scaleSet, 'status-unset': !scaleSet }">
            {{ scaleSet ? t('editor.scaleSet') : t('editor.scaleNotSet') }}
          </span>
        </div>
        <button 
          id="btnStartScale" 
          class="btn btn-primary"
          :disabled="!imageLoaded || currentMode === 'scaling'"
          @click="startScaleMode"
        >
          {{ t('editor.startScale') }}
        </button>
        <div class="scale-input-area" v-if="currentMode === 'scaling'">
          <label>{{ t('editor.realDistance') }}</label>
          <div class="input-group">
            <input 
              type="number" 
              id="realDistance" 
              v-model.number="realDistance"
              step="0.01" 
              min="0"
              class="input"
            >
            <span class="input-unit">米</span>
          </div>
          <button id="btnConfirmScale" class="btn btn-secondary" @click="confirmScale">
            {{ t('editor.confirmScale') }}
          </button>
        </div>
      </div>

      <!-- 建筑绘制 -->
      <div class="step-section" id="step-draw" v-if="imageLoaded && scaleSet">
        <label>{{ t('editor.step3Title') }}</label>
        <div class="draw-controls">
          <button 
            class="btn btn-primary"
            :class="{ active: currentMode === 'drawing' }"
            @click="toggleDrawMode"
          >
            {{ t('editor.startDraw') }}
          </button>
          <button 
            class="btn btn-secondary"
            @click="finishPolygon"
            :disabled="currentPoly.length < 3"
          >
            {{ t('editor.finishDraw') }}
          </button>
          <button 
            class="btn btn-danger"
            @click="cancelDrawing"
            :disabled="currentPoly.length === 0"
          >
            {{ t('editor.cancelDraw') }}
          </button>
        </div>
        <div class="draw-hint" v-if="currentMode === 'drawing'">
          {{ t('editor.drawHint') }}
        </div>
      </div>

      <!-- 默认参数设置 -->
      <div class="step-section" id="step-defaults" v-if="buildings.length > 0">
        <label>{{ t('editor.step4Title') }}</label>
        <div class="default-params">
          <div class="param-row">
            <label>{{ t('editor.defaultFloors') }}</label>
            <input 
              type="number" 
              id="defFloors" 
              v-model.number="defaultFloors"
              min="1" 
              max="100"
              class="input"
            >
          </div>
          <div class="param-row">
            <label>{{ t('editor.defaultFloorHeight') }}</label>
            <input 
              type="number" 
              id="defFloorHeight" 
              v-model.number="defaultFloorHeight"
              step="0.1" 
              min="2" 
              max="6"
              class="input"
            >
          </div>
          <div class="param-row">
            <label>{{ t('editor.defaultUnits') }}</label>
            <input 
              type="number" 
              id="defUnits" 
              v-model.number="defaultUnits"
              min="1" 
              max="10"
              class="input"
            >
          </div>
          <div class="param-row checkbox-row">
            <label class="checkbox-label">
              <input 
                type="checkbox" 
                id="defIsThisCommunity" 
                v-model="defaultIsThisCommunity"
              >
              {{ t('editor.isThisCommunity') }}
            </label>
          </div>
          <button id="btnApplyDefaultsAll" class="btn btn-secondary" @click="applyDefaultsToAll">
            {{ t('editor.applyDefaults') }}
          </button>
        </div>
      </div>

      <!-- 位置配置 -->
      <div class="step-section" id="step-location">
        <label>{{ t('editor.locationTitle') }}</label>
        <div class="location-config">
          <div class="param-row">
            <label>{{ t('editor.cityLabel') }}</label>
            <select id="citySelect" v-model="selectedCity" @change="updateCity">
              <option value="">{{ t('editor.selectCity') }}</option>
              <option v-for="city in cities" :key="city.name" :value="city.name" :data-lat="city.lat">
                {{ city.name }} ({{ city.lat }}°)
              </option>
            </select>
          </div>
          <div class="param-row">
            <label>{{ t('editor.latitude') }}</label>
            <input 
              type="number" 
              id="projectLat" 
              v-model.number="projectLatitude"
              step="0.01" 
              min="-90" 
              max="90"
              class="input"
            >
          </div>
        </div>
      </div>

      <!-- 导出按钮 -->
      <div class="step-section" v-if="buildings.length > 0">
        <button id="btnExport" class="btn btn-success" @click="exportData">
          {{ t('editor.exportData') }}
        </button>
      </div>
    </div>

    <!-- 画布区域 -->
    <div class="canvas-area">
      <div id="canvas-wrapper" ref="canvasWrapper">
        <div id="empty-tip" v-if="!imageLoaded">
          {{ t('editor.emptyTip') }}
        </div>
        <canvas 
          id="editorCanvas" 
          ref="canvas"
          :style="{ cursor: currentCursor }"
          @mousedown="handleMouseDown"
          @mousemove="handleMouseMove"
          @mouseup="handleMouseUp"
          @wheel="handleWheel"
          v-show="imageLoaded"
        ></canvas>
        <div id="zoom-info" v-if="imageLoaded">
          {{ t('editor.zoomInfo') }}: {{ Math.round(viewScale * 100) }}%
        </div>
      </div>
    </div>

    <!-- 建筑列表表格 -->
    <div class="table-panel" v-if="buildings.length > 0" :style="{ height: tableHeight + 'px' }">
      <div class="table-header">
        <h4>{{ t('editor.buildingList') }}</h4>
        <button class="btn btn-sm btn-secondary" @click="toggleTable">
          {{ tableCollapsed ? t('editor.expand') : t('editor.collapse') }}
        </button>
      </div>
      <div class="table-content" v-show="!tableCollapsed">
        <table class="building-table">
          <thead>
            <tr>
              <th>{{ t('editor.buildingName') }}</th>
              <th>{{ t('editor.floors') }}</th>
              <th>{{ t('editor.floorHeight') }}</th>
              <th>{{ t('editor.units') }}</th>
              <th>{{ t('editor.isThisCommunity') }}</th>
              <th>{{ t('editor.actions') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(building, index) in buildings" :key="index">
              <td>
                <input 
                  type="text" 
                  v-model="building.name" 
                  class="input-sm"
                  :placeholder="t('editor.building') + (index + 1)"
                >
              </td>
              <td>
                <input 
                  type="number" 
                  v-model.number="building.floors" 
                  class="input-sm"
                  min="1"
                  max="100"
                >
              </td>
              <td>
                <input 
                  type="number" 
                  v-model.number="building.floorHeight" 
                  class="input-sm"
                  step="0.1"
                  min="2"
                  max="6"
                >
              </td>
              <td>
                <input 
                  type="number" 
                  v-model.number="building.unitsPerFloor" 
                  class="input-sm"
                  min="1"
                  max="10"
                >
              </td>
              <td>
                <input 
                  type="checkbox" 
                  v-model="building.isThisCommunity"
                >
              </td>
              <td>
                <button 
                  class="btn btn-sm btn-danger"
                  @click="removeBuilding(index)"
                >
                  {{ t('editor.delete') }}
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, computed } from 'vue'
import { useAppStore } from '../stores/app'
import { cities } from '../data/cities'
import { CONFIG } from '../config'

// Store
const appStore = useAppStore()

// 响应式数据
const canvasWrapper = ref(null)
const canvas = ref(null)
const ctx = ref(null)

// 状态变量
const imageLoaded = ref(false)
const imagePreview = ref('')
const scaleSet = ref(false)
const currentMode = ref('idle') // 'idle', 'scaling', 'drawing'
const viewScale = ref(1.0)
const viewX = ref(0)
const viewY = ref(0)
const isDragging = ref(false)
const lastMouseX = ref(0)
const lastMouseY = ref(0)
const currentPoly = ref([])
const scalePoints = ref([])
const realDistance = ref(50)
const selectedCity = ref('')
const projectLatitude = ref(36.65)
const tableHeight = ref(200)
const tableCollapsed = ref(false)

// 默认参数
const defaultFloors = ref(CONFIG.DEFAULTS.FLOORS)
const defaultFloorHeight = ref(CONFIG.DEFAULTS.FLOOR_HEIGHT)
const defaultUnits = ref(CONFIG.DEFAULTS.UNITS_PER_FLOOR)
const defaultIsThisCommunity = ref(CONFIG.DEFAULTS.IS_THIS_COMMUNITY)

// 建筑数据
const buildings = ref([])

// 图片对象
let image = null

// 翻译函数
const t = (key) => {
  const translations = {
    zh: {
      'editor.pageTitle': '楼盘数据配置',
      'editor.step1Title': '1. 上传规划图/总平图',
      'editor.step1Hint': '支持拖拽、缩放、绘制多边形表示楼栋轮廓。',
      'editor.selectImage': '选择图片',
      'editor.removeImage': '移除图片',
      'editor.step2Title': '2. 标定比例尺',
      'editor.scaleStatus': '状态',
      'editor.scaleSet': '已标定',
      'editor.scaleNotSet': '未标定',
      'editor.startScale': '开始标定 (点击两点)',
      'editor.realDistance': '两点间实际距离 (米):',
      'editor.confirmScale': '确认比例',
      'editor.step3Title': '3. 绘制楼栋轮廓',
      'editor.startDraw': '开始绘制',
      'editor.finishDraw': '完成绘制',
      'editor.cancelDraw': '取消绘制',
      'editor.drawHint': '点击画布绘制多边形，右键完成绘制',
      'editor.step4Title': '4. 设置默认参数',
      'editor.defaultFloors': '默认楼层数:',
      'editor.defaultFloorHeight': '默认层高 (米):',
      'editor.defaultUnits': '默认每层户数:',
      'editor.isThisCommunity': '是否为本小区',
      'editor.applyDefaults': '应用到所有建筑',
      'editor.locationTitle': '项目位置',
      'editor.cityLabel': '城市:',
      'editor.selectCity': '选择城市',
      'editor.latitude': '纬度:',
      'editor.exportData': '导出数据',
      'editor.buildingList': '建筑列表',
      'editor.expand': '展开',
      'editor.collapse': '收起',
      'editor.buildingName': '建筑名称',
      'editor.floors': '楼层',
      'editor.floorHeight': '层高',
      'editor.units': '户数',
      'editor.isThisCommunity': '本小区',
      'editor.actions': '操作',
      'editor.building': '建筑',
      'editor.delete': '删除',
      'editor.emptyTip': '请在右侧上传图片开始规划'
    },
    en: {
      'editor.pageTitle': 'Building Data Configuration',
      'editor.step1Title': '1. Upload Master Plan',
      'editor.step1Hint': 'Support drag, zoom, draw polygons to represent building outlines.',
      'editor.selectImage': 'Select Image',
      'editor.removeImage': 'Remove Image',
      'editor.step2Title': '2. Calibrate Scale',
      'editor.scaleStatus': 'Status',
      'editor.scaleSet': 'Calibrated',
      'editor.scaleNotSet': 'Not Calibrated',
      'editor.startScale': 'Start Calibration (Click Two Points)',
      'editor.realDistance': 'Real Distance Between Points (m):',
      'editor.confirmScale': 'Confirm Scale',
      'editor.step3Title': '3. Draw Building Outlines',
      'editor.startDraw': 'Start Drawing',
      'editor.finishDraw': 'Finish Drawing',
      'editor.cancelDraw': 'Cancel Drawing',
      'editor.drawHint': 'Click canvas to draw polygon, right-click to finish',
      'editor.step4Title': '4. Set Default Parameters',
      'editor.defaultFloors': 'Default Floors:',
      'editor.defaultFloorHeight': 'Default Floor Height (m):',
      'editor.defaultUnits': 'Default Units per Floor:',
      'editor.isThisCommunity': 'Is This Community',
      'editor.applyDefaults': 'Apply to All Buildings',
      'editor.locationTitle': 'Project Location',
      'editor.cityLabel': 'City:',
      'editor.selectCity': 'Select City',
      'editor.latitude': 'Latitude:',
      'editor.exportData': 'Export Data',
      'editor.buildingList': 'Building List',
      'editor.expand': 'Expand',
      'editor.collapse': 'Collapse',
      'editor.buildingName': 'Building Name',
      'editor.floors': 'Floors',
      'editor.floorHeight': 'Floor Height',
      'editor.units': 'Units',
      'editor.isThisCommunity': 'This Community',
      'editor.actions': 'Actions',
      'editor.building': 'Building',
      'editor.delete': 'Delete',
      'editor.emptyTip': 'Please upload image on the right to start planning'
    }
  }
  
  const lang = appStore.language
  return translations[lang]?.[key] || key
}

// 计算属性
const currentCursor = computed(() => {
  if (currentMode.value === 'drawing') return 'crosshair'
  if (currentMode.value === 'scaling') return 'crosshair'
  if (isDragging.value) return 'grabbing'
  return 'grab'
})

// 初始化画布
const initCanvas = () => {
  if (!canvas.value) return
  
  ctx.value = canvas.value.getContext('2d')
  
  // 设置画布大小
  resizeCanvas()
  
  // 绑定事件
  canvas.value.addEventListener('contextmenu', (e) => {
    e.preventDefault()
    if (currentMode.value === 'drawing' && currentPoly.value.length >= 3) {
      finishPolygon()
    }
  })
}

// 调整画布大小
const resizeCanvas = () => {
  if (!canvas.value || !canvasWrapper.value) return
  
  const wrapper = canvasWrapper.value
  canvas.value.width = wrapper.clientWidth
  canvas.value.height = wrapper.clientHeight
  
  draw()
}

// 触发文件输入
const triggerFileInput = () => {
  const fileInput = document.getElementById('fileInput')
  if (fileInput) {
    fileInput.click()
  }
}

// 处理图片上传
const handleImageUpload = (event) => {
  const file = event.target.files[0]
  if (!file) return
  
  const reader = new FileReader()
  reader.onload = (e) => {
    image = new Image()
    image.onload = () => {
      imageLoaded.value = true
      imagePreview.value = e.target.result
      
      // 重置视图
      resetView()
      draw()
    }
    image.src = e.target.result
  }
  reader.readAsDataURL(file)
}

// 移除图片
const removeImage = () => {
  imageLoaded.value = false
  imagePreview.value = ''
  image = null
  buildings.value = []
  scaleSet.value = false
  currentMode.value = 'idle'
  
  if (ctx.value && canvas.value) {
    ctx.value.clearRect(0, 0, canvas.value.width, canvas.value.height)
  }
}

// 重置视图
const resetView = () => {
  if (!image || !canvas.value) return
  
  const padding = 40
  const wrapper = canvasWrapper.value
  const wRatio = (wrapper.clientWidth - padding) / image.width
  const hRatio = (wrapper.clientHeight - padding) / image.height
  
  viewScale.value = Math.min(wRatio, hRatio, 1)
  viewX.value = (wrapper.clientWidth - image.width * viewScale.value) / 2
  viewY.value = (wrapper.clientHeight - image.height * viewScale.value) / 2
  
  updateTransform()
}

// 更新变换
const updateTransform = () => {
  if (!canvas.value) return
  draw()
}

// 绘制函数
const draw = () => {
  if (!ctx.value || !canvas.value) return
  
  const context = ctx.value
  context.clearRect(0, 0, canvas.value.width, canvas.value.height)
  
  context.save()
  context.translate(viewX.value, viewY.value)
  context.scale(viewScale.value, viewScale.value)
  
  // 绘制图片
  if (image) {
    context.drawImage(image, 0, 0)
  }
  
  // 绘制建筑
  buildings.value.forEach((building, index) => {
    if (building.points && building.points.length > 0) {
      const color = index === selectedBuilding.value ? '#ff6b6b' : '#4ecdc4'
      drawPolygon(building.points, 'rgba(78, 205, 196, 0.3)', color)
      
      // 绘制建筑标签
      if (building.points.length >= 3) {
        const center = getPolygonCenter(building.points)
        context.fillStyle = '#333'
        context.font = '14px Arial'
        context.textAlign = 'center'
        context.fillText(building.name || `建筑${index + 1}`, center.x, center.y)
      }
    }
  })
  
  // 绘制当前多边形
  if (currentPoly.value.length > 0) {
    drawPolygon(currentPoly.value, 'rgba(255, 107, 107, 0.3)', '#ff6b6b')
    
    // 绘制顶点
    currentPoly.value.forEach(point => {
      drawPoint(point, '#ff6b6b')
    })
  }
  
  // 绘制比例尺点
  if (scalePoints.value.length > 0) {
    scalePoints.value.forEach(point => {
      drawPoint(point, '#ffd93d')
    })
    
    if (scalePoints.value.length === 2) {
      context.strokeStyle = '#ffd93d'
      context.lineWidth = 2 / viewScale.value
      context.beginPath()
      context.moveTo(scalePoints.value[0].x, scalePoints.value[0].y)
      context.lineTo(scalePoints.value[1].x, scalePoints.value[1].y)
      context.stroke()
    }
  }
  
  context.restore()
}

// 绘制点
const drawPoint = (p, color) => {
  if (!ctx.value) return
  
  const context = ctx.value
  context.fillStyle = color
  context.beginPath()
  context.arc(p.x, p.y, 4 / viewScale.value, 0, Math.PI * 2)
  context.fill()
  
  context.strokeStyle = '#fff'
  context.lineWidth = 2 / viewScale.value
  context.stroke()
}

// 绘制多边形
const drawPolygon = (points, fillColor, strokeColor) => {
  if (!ctx.value || points.length < 3) return
  
  const context = ctx.value
  
  context.fillStyle = fillColor
  context.strokeStyle = strokeColor
  context.lineWidth = 2 / viewScale.value
  
  context.beginPath()
  context.moveTo(points[0].x, points[0].y)
  
  for (let i = 1; i < points.length; i++) {
    context.lineTo(points[i].x, points[i].y)
  }
  
  context.closePath()
  context.fill()
  context.stroke()
}

// 获取多边形中心
const getPolygonCenter = (points) => {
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

// 获取画布坐标
const getCanvasCoordinates = (e) => {
  if (!canvas.value) return { x: 0, y: 0 }
  
  const rect = canvas.value.getBoundingClientRect()
  const x = (e.clientX - rect.left - viewX.value) / viewScale.value
  const y = (e.clientY - rect.top - viewY.value) / viewScale.value
  
  return { x, y }
}

// 鼠标事件处理
const handleMouseDown = (e) => {
  if (!imageLoaded.value) return
  
  const coords = getCanvasCoordinates(e)
  
  if (e.button === 0) { // 左键
    if (currentMode.value === 'drawing') {
      currentPoly.value.push(coords)
      draw()
    } else if (currentMode.value === 'scaling') {
      scalePoints.value.push(coords)
      if (scalePoints.value.length === 2) {
        // 自动计算距离
        const distance = Math.hypot(
          scalePoints.value[1].x - scalePoints.value[0].x,
          scalePoints.value[1].y - scalePoints.value[0].y
        )
        // 这里可以根据需要设置默认的实际距离
      }
      draw()
    } else {
      // 开始拖拽
      isDragging.value = true
      lastMouseX.value = e.clientX
      lastMouseY.value = e.clientY
    }
  }
}

const handleMouseMove = (e) => {
  if (!imageLoaded.value) return
  
  if (isDragging.value) {
    const deltaX = e.clientX - lastMouseX.value
    const deltaY = e.clientY - lastMouseY.value
    
    viewX.value += deltaX
    viewY.value += deltaY
    
    lastMouseX.value = e.clientX
    lastMouseY.value = e.clientY
    
    draw()
  }
}

const handleMouseUp = (e) => {
  isDragging.value = false
}

const handleWheel = (e) => {
  if (!imageLoaded.value) return
  
  e.preventDefault()
  
  const scaleFactor = e.deltaY > 0 ? 0.9 : 1.1
  const newScale = Math.max(0.1, Math.min(5, viewScale.value * scaleFactor))
  
  // 以鼠标位置为中心缩放
  const rect = canvas.value.getBoundingClientRect()
  const mouseX = e.clientX - rect.left
  const mouseY = e.clientY - rect.top
  
  viewX.value = mouseX - (mouseX - viewX.value) * (newScale / viewScale.value)
  viewY.value = mouseY - (mouseY - viewY.value) * (newScale / viewScale.value)
  viewScale.value = newScale
  
  draw()
}

// 开始比例尺模式
const startScaleMode = () => {
  currentMode.value = 'scaling'
  scalePoints.value = []
}

// 确认比例尺
const confirmScale = () => {
  if (scalePoints.value.length !== 2) {
    alert('请先点击两个点来确定比例尺')
    return
  }
  
  if (realDistance.value <= 0) {
    alert('请输入有效的距离值')
    return
  }
  
  const pixelDistance = Math.hypot(
    scalePoints.value[1].x - scalePoints.value[0].x,
    scalePoints.value[1].y - scalePoints.value[0].y
  )
  
  const scaleRatio = realDistance.value / pixelDistance
  
  appStore.setScaleRatio(scaleRatio)
  scaleSet.value = true
  currentMode.value = 'idle'
  
  draw()
}

// 切换绘制模式
const toggleDrawMode = () => {
  if (currentMode.value === 'drawing') {
    currentMode.value = 'idle'
    currentPoly.value = []
  } else {
    currentMode.value = 'drawing'
    currentPoly.value = []
  }
  draw()
}

// 完成多边形
const finishPolygon = () => {
  if (currentPoly.value.length < 3) {
    alert('多边形至少需要3个点')
    return
  }
  
  // 净化多边形
  const sanitizedPoints = sanitizePolygon(currentPoly.value)
  
  if (sanitizedPoints.length < 3) {
    alert('绘制的多边形无效')
    return
  }
  
  // 创建新建筑
  const newBuilding = {
    name: '',
    points: sanitizedPoints,
    floors: defaultFloors.value,
    floorHeight: defaultFloorHeight.value,
    unitsPerFloor: defaultUnits.value,
    isThisCommunity: defaultIsThisCommunity.value
  }
  
  buildings.value.push(newBuilding)
  appStore.addBuilding(newBuilding)
  
  // 重置绘制状态
  currentMode.value = 'idle'
  currentPoly.value = []
  
  draw()
}

// 取消绘制
const cancelDrawing = () => {
  currentMode.value = 'idle'
  currentPoly.value = []
  draw()
}

// 净化多边形
const sanitizePolygon = (rawPoints, epsPx = 5) => {
  if (!Array.isArray(rawPoints)) return []
  const eps = Math.max(1e-6, epsPx)
  let pts = rawPoints.slice()
  
  // 移除首尾重复点
  if (pts.length >= 2 && pointsEqual(pts[0], pts[pts.length - 1], eps)) {
    pts.pop()
  }
  if (pts.length < 3) return pts
  
  // 去重相邻点
  const dedup = []
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i]
    const q = dedup[dedup.length - 1]
    if (!q || !pointsEqual(p, q, eps)) {
      dedup.push({ x: p.x, y: p.y })
    }
  }
  
  if (dedup.length >= 2 && pointsEqual(dedup[0], dedup[dedup.length - 1], eps)) {
    dedup.pop()
  }
  if (dedup.length < 3) return dedup
  
  // 移除过短边
  const shortThresh = eps
  let clean = dedup.slice()
  let changed = true
  
  const edgeLen = (i, j) => Math.hypot(clean[i].x - clean[j].x, clean[i].y - clean[j].y)
  const mod = (n, m) => ((n % m) + m) % m
  
  while (changed && clean.length > 3) {
    changed = false
    for (let i = 0; i < clean.length; i++) {
      const j = mod(i + 1, clean.length)
      if (edgeLen(i, j) < shortThresh) {
        clean.splice(j, 1)
        changed = true
        break
      }
    }
  }
  
  if (clean.length < 3) return clean
  
  // 移除共线点
  const result = []
  const n = clean.length
  for (let i = 0; i < n; i++) {
    const p0 = clean[mod(i - 1, n)]
    const p1 = clean[i]
    const p2 = clean[mod(i + 1, n)]
    const v1x = p1.x - p0.x, v1y = p1.y - p0.y
    const v2x = p2.x - p1.x, v2y = p2.y - p1.y
    const cross = Math.abs(v1x * v2y - v1y * v2x)
    const len1 = Math.hypot(v1x, v1y)
    const len2 = Math.hypot(v2x, v2y)
    if (cross > eps * (len1 + len2)) result.push(p1)
  }
  
  return result.length >= 3 ? result : clean
}

// 检查点是否相等
const pointsEqual = (a, b, epsilon = 0) => {
  if (!a || !b) return false
  if (epsilon > 0) {
    return Math.hypot(a.x - b.x, a.y - b.y) <= epsilon
  }
  return a.x === b.x && a.y === b.y
}

// 应用默认参数到所有建筑
const applyDefaultsToAll = () => {
  buildings.value.forEach(building => {
    building.floors = defaultFloors.value
    building.floorHeight = defaultFloorHeight.value
    building.unitsPerFloor = defaultUnits.value
    building.isThisCommunity = defaultIsThisCommunity.value
  })
}

// 删除建筑
const removeBuilding = (index) => {
  if (confirm('确定要删除这个建筑吗？')) {
    buildings.value.splice(index, 1)
    appStore.removeBuilding(index)
    draw()
  }
}

// 城市更新
const updateCity = () => {
  if (selectedCity.value) {
    const city = cities.find(c => c.name === selectedCity.value)
    if (city) {
      projectLatitude.value = city.lat
    }
  }
}

// 表格切换
const toggleTable = () => {
  tableCollapsed.value = !tableCollapsed.value
  if (tableCollapsed.value) {
    tableHeight.value = 40
  } else {
    tableHeight.value = Math.min(300, buildings.value.length * 40 + 60)
  }
}

// 导出数据
const exportData = () => {
  if (buildings.value.length === 0) {
    alert('没有建筑数据可以导出')
    return
  }
  
  const exportData = {
    version: "1.0",
    timestamp: new Date().toISOString(),
    config: {
      latitude: projectLatitude.value,
      city: selectedCity.value,
      scaleRatio: appStore.config.scaleRatio
    },
    buildings: buildings.value.map((building, index) => ({
      name: building.name || `建筑${index + 1}`,
      points: building.points,
      floors: building.floors,
      floorHeight: building.floorHeight,
      unitsPerFloor: building.unitsPerFloor,
      isThisCommunity: building.isThisCommunity
    }))
  }
  
  const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(exportData, null, 2))
  const downloadAnchorNode = document.createElement('a')
  downloadAnchorNode.setAttribute("href", dataStr)
  downloadAnchorNode.setAttribute("download", "building_data.json")
  document.body.appendChild(downloadAnchorNode)
  downloadAnchorNode.click()
  downloadAnchorNode.remove()
}

// 选中的建筑
const selectedBuilding = ref(-1)

// 生命周期
onMounted(() => {
  initCanvas()
  
  // 监听窗口大小变化
  window.addEventListener('resize', resizeCanvas)
  
  // 如果有保存的项目数据，加载它
  if (appStore.projectData) {
    buildings.value = appStore.buildings
    if (appStore.config) {
      projectLatitude.value = appStore.config.latitude
      selectedCity.value = appStore.config.city
    }
  }
})

onUnmounted(() => {
  window.removeEventListener('resize', resizeCanvas)
})
</script>

<style scoped>
.editor-container {
  display: flex;
  width: 100%;
  height: 100vh;
  overflow: hidden;
}

.sidebar {
  width: 350px;
  background-color: white;
  border-right: 1px solid #e0e0e0;
  padding: 20px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
}

.sidebar-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
  padding-bottom: 10px;
  border-bottom: 1px solid #eee;
}

.sidebar-header h3 {
  font-size: 16px;
  color: #333;
  margin: 0;
}

.step-section {
  margin-bottom: 20px;
  padding: 15px;
  background-color: #f8f9fa;
  border-radius: 6px;
}

.step-section label {
  display: block;
  font-weight: 600;
  color: #555;
  margin-bottom: 10px;
  font-size: 14px;
}

.file-upload-area {
  position: relative;
  border: 2px dashed #ddd;
  border-radius: 6px;
  padding: 20px;
  text-align: center;
  transition: border-color 0.2s;
}

.file-upload-area:hover {
  border-color: #007bff;
}

.upload-placeholder {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
}

.upload-icon {
  font-size: 32px;
  opacity: 0.6;
}

.upload-placeholder p {
  color: #666;
  font-size: 12px;
  margin: 0;
}

.upload-preview {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
}

.upload-preview img {
  max-width: 100%;
  max-height: 100px;
  border-radius: 4px;
}

#fileInput {
  position: absolute;
  opacity: 0;
  width: 100%;
  height: 100%;
  cursor: pointer;
}

.scale-status {
  display: flex;
  gap: 8px;
  margin-bottom: 10px;
  font-size: 12px;
}

.status-set {
  color: #28a745;
  font-weight: 600;
}

.status-unset {
  color: #dc3545;
  font-weight: 600;
}

.scale-input-area {
  margin-top: 10px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.input-group {
  display: flex;
  align-items: center;
  gap: 8px;
}

.input-unit {
  font-size: 12px;
  color: #666;
}

.draw-controls {
  display: flex;
  gap: 8px;
  margin-bottom: 10px;
}

.draw-hint {
  font-size: 12px;
  color: #666;
  font-style: italic;
}

.default-params {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.param-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
}

.param-row label {
  margin: 0;
  font-size: 12px;
  min-width: 100px;
}

.checkbox-row {
  justify-content: flex-start;
}

.checkbox-label {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  font-weight: normal !important;
}

.location-config {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.canvas-area {
  flex: 1;
  position: relative;
  background-color: #f5f5f5;
}

#canvas-wrapper {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  overflow: hidden;
}

#editorCanvas {
  position: absolute;
  top: 0;
  left: 0;
  display: block;
}

#empty-tip {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  color: #999;
  font-size: 16px;
  text-align: center;
}

#zoom-info {
  position: absolute;
  bottom: 10px;
  left: 10px;
  background-color: rgba(0,0,0,0.7);
  color: white;
  padding: 4px 8px;
  border-radius: 4px;
  font-size: 12px;
}

.table-panel {
  position: absolute;
  bottom: 0;
  left: 350px;
  right: 0;
  background-color: white;
  border-top: 1px solid #e0e0e0;
  transition: height 0.3s ease;
  z-index: 10;
}

.table-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 15px;
  background-color: #f8f9fa;
  border-bottom: 1px solid #e0e0e0;
}

.table-header h4 {
  margin: 0;
  font-size: 14px;
  color: #333;
}

.table-content {
  padding: 15px;
  overflow-y: auto;
  max-height: calc(100% - 50px);
}

.building-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 12px;
}

.building-table th,
.building-table td {
  padding: 8px 4px;
  text-align: left;
  border-bottom: 1px solid #eee;
}

.building-table th {
  background-color: #f8f9fa;
  font-weight: 600;
  color: #555;
}

.input {
  padding: 6px 8px;
  border: 1px solid #ddd;
  border-radius: 4px;
  font-size: 12px;
  width: 100%;
}

.input-sm {
  padding: 4px 6px;
  font-size: 11px;
}

.input:focus {
  outline: none;
  border-color: #007bff;
}

select {
  padding: 6px 8px;
  border: 1px solid #ddd;
  border-radius: 4px;
  font-size: 12px;
  width: 100%;
  background-color: white;
}

.btn {
  padding: 8px 16px;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 12px;
  transition: all 0.2s;
  font-weight: 500;
}

.btn:hover {
  opacity: 0.9;
}

.btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.btn-primary {
  background-color: #007bff;
  color: white;
}

.btn-primary.active {
  background-color: #0056b3;
}

.btn-secondary {
  background-color: #6c757d;
  color: white;
}

.btn-success {
  background-color: #28a745;
  color: white;
}

.btn-danger {
  background-color: #dc3545;
  color: white;
}

.btn-sm {
  padding: 4px 8px;
  font-size: 11px;
}

.lang-switcher {
  display: flex;
  gap: 4px;
}

.lang-btn {
  padding: 4px 8px;
  border: 1px solid #ddd;
  background-color: white;
  border-radius: 4px;
  cursor: pointer;
  font-size: 11px;
  transition: all 0.2s;
}

.lang-btn:hover {
  background-color: #f8f9fa;
}

.lang-btn.active {
  background-color: #007bff;
  color: white;
  border-color: #007bff;
}
</style>