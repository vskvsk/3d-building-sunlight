/**
 * 全局配置文件
 * Global Configuration
 * 
 * @description 统一管理项目中的常量和配置项
 * @author Building Sunlight Simulator Team
 * @version 3.0.0
 */

export const CONFIG = {
  // 应用信息
  APP: {
    NAME: 'Building Sunlight Simulator',
    VERSION: '3.0.0',
    AUTHOR: 'seanwong17'
  },

  // 默认值
  DEFAULTS: {
    LATITUDE: 36.65,           // 默认纬度（济南）
    CITY: '济南',              // 默认城市
    FLOORS: 18,                // 默认层数
    FLOOR_HEIGHT: 3,           // 默认层高（米）
    UNITS_PER_FLOOR: 2,        // 默认每层户数
    IS_THIS_COMMUNITY: true,   // 默认标记为本小区
    SCALE_DISTANCE: 50,        // 默认比例尺距离（米）
    TIME_HOUR: 10,             // 默认时间（小时）
    SEASON: 'winter'           // 默认季节（冬至）
  },

  // 太阳赤纬角
  SOLAR_DECLINATION: {
    WINTER_SOLSTICE: -23.44,   // 冬至
    EQUINOX: 0,                // 春分/秋分
    SUMMER_SOLSTICE: 23.44     // 夏至
  },

  // 节气日期（近似值，用于显示）
  SOLAR_TERMS_DATES: {
    WINTER_SOLSTICE: '12-22',  // 冬至
    SPRING_EQUINOX: '03-20',   // 春分
    AUTUMN_EQUINOX: '09-23',   // 秋分
    SUMMER_SOLSTICE: '06-21'   // 夏至
  },

  // 时间范围
  TIME: {
    MIN_HOUR: 6,               // 最小时间（早上6点）
    MAX_HOUR: 18,              // 最大时间（晚上6点）
    STEP: 0.5                  // 时间步长（30分钟）
  },

  // 场景配置
  SCENE: {
    BACKGROUND_COLOR: 0xf0f8ff,    // 背景色
    FOG_COLOR: 0xf0f8ff,           // 雾颜色
    FOG_NEAR: 100,                 // 雾近点
    FOG_FAR: 1000,                 // 雾远点
    GRID_SIZE: 2000,               // 网格大小
    GRID_DIVISIONS: 100            // 网格分割数
  },

  // 材质配置
  MATERIALS: {
    GROUND_COLOR: 0xe8f5e8,        // 地面颜色
    ROOF_COLOR: 0x8b7355,          // 屋顶颜色
    BUILDING_OPACITY: 0.9,         // 建筑透明度
    SHADOW_OPACITY: 0.4,           // 阴影透明度
    EDGE_COLOR: 0x435061,          // 边缘线颜色
    EDGE_OPACITY: 0.5              // 边缘线透明度
  },

  // 热力图配置
  HEATMAP: {
    MIN_COLOR: 0xff0000,           // 最小值颜色（红色）
    MID_COLOR: 0xffff00,           // 中间值颜色（黄色）
    MAX_COLOR: 0x00ff00,           // 最大值颜色（绿色）
    POINT_SIZE: 1,                 // 热力点大小
    OPACITY: 0.7                   // 热力图透明度
  },

  // 罗盘配置
  COMPASS: {
    RADIUS: 20,                    // 罗盘半径
    POSITION: { x: 0, y: 0.5, z: 180 }, // 罗盘位置
    SCALE: 12                      // 罗盘缩放
  },

  // 编辑器配置
  EDITOR: {
    CLOSE_EPSILON: 8,              // 闭合误差（像素）
    SANITIZE_EPSILON: 2,           // 净化误差（像素）
    MIN_POLYGON_POINTS: 3,         // 最小多边形点数
    MAX_POLYGON_POINTS: 100,       // 最大多边形点数
    GRID_SNAP: false,              // 网格吸附
    GRID_SIZE: 10                  // 网格大小
  },

  // 分析配置
  ANALYSIS: {
    SAMPLING_GRID_SIZE: 5,         // 采样网格大小（米）
    MIN_SUNLIGHT_HOURS: 2,         // 最小日照小时数
    MAX_SUNLIGHT_HOURS: 8,         // 最大日照小时数
    RAYCAST_RECURSION: 100,        // 射线检测递归深度
    SHADOW_ACCURACY: 0.1           // 阴影精度
  },

  // 性能配置
  PERFORMANCE: {
    MAX_BUILDINGS: 100,            // 最大建筑数量
    MAX_FLOORS: 100,               // 最大楼层数
    RENDER_QUALITY: 'high',        // 渲染质量
    USE_WORKERS: true,             // 使用Web Workers
    SHADOW_MAP_SIZE: 2048          // 阴影贴图大小
  }
}

export default CONFIG