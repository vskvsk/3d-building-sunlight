import { defineStore } from 'pinia'

export const useAppStore = defineStore('app', {
  state: () => ({
    // 应用状态
    language: 'zh',
    currentView: 'viewer',
    
    // 项目数据
    projectData: null,
    buildings: [],
    
    // 配置参数
    config: {
      latitude: 36.65,
      city: '济南',
      season: 'winter',
      time: 10,
      scaleRatio: 0
    },
    
    // 编辑器状态
    editor: {
      imageLoaded: false,
      currentMode: 'idle',
      scalePoints: [],
      buildings: []
    },
    
    // 查看器状态
    viewer: {
      sceneLoaded: false,
      sunPosition: { x: 0, y: 0, z: 0 },
      shadowsVisible: true
    }
  }),

  getters: {
    isProjectLoaded: (state) => !!state.projectData,
    buildingCount: (state) => state.buildings.length,
    
    currentLanguage: (state) => state.language,
    
    solarDeclination: (state) => {
      const declinations = {
        winter: -23.44,
        spring: 0,
        summer: 23.44,
        autumn: 0
      }
      return declinations[state.config.season] || -23.44
    }
  },

  actions: {
    // 语言切换
    setLanguage(lang) {
      this.language = lang
      localStorage.setItem('language', lang)
    },
    
    // 项目数据管理
    loadProjectData(data) {
      this.projectData = data
      this.buildings = data.buildings || []
      if (data.config) {
        this.config = { ...this.config, ...data.config }
      }
    },
    
    // 建筑管理
    addBuilding(building) {
      this.buildings.push(building)
    },
    
    updateBuilding(index, building) {
      if (index >= 0 && index < this.buildings.length) {
        this.buildings[index] = building
      }
    },
    
    removeBuilding(index) {
      this.buildings.splice(index, 1)
    },
    
    // 配置更新
    updateConfig(newConfig) {
      this.config = { ...this.config, ...newConfig }
    },
    
    // 编辑器状态
    setEditorMode(mode) {
      this.editor.currentMode = mode
    },
    
    setImageLoaded(loaded) {
      this.editor.imageLoaded = loaded
    },
    
    setScalePoints(points) {
      this.editor.scalePoints = points
    },
    
    setScaleRatio(ratio) {
      this.config.scaleRatio = ratio
    },
    
    // 查看器状态
    setSceneLoaded(loaded) {
      this.viewer.sceneLoaded = loaded
    },
    
    setSunPosition(position) {
      this.viewer.sunPosition = position
    },
    
    toggleShadows() {
      this.viewer.shadowsVisible = !this.viewer.shadowsVisible
    }
  }
})