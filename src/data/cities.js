/**
 * 城市数据
 * City Data
 * 
 * @description 包含中国主要城市的经纬度信息
 * @author Building Sunlight Simulator Team
 * @version 1.0.0
 */

export const cities = [
  { name: '北京', lat: 39.9042, lng: 116.4074 },
  { name: '上海', lat: 31.2304, lng: 121.4737 },
  { name: '广州', lat: 23.1291, lng: 113.2644 },
  { name: '深圳', lat: 22.5431, lng: 114.0579 },
  { name: '天津', lat: 39.3434, lng: 117.3616 },
  { name: '重庆', lat: 29.5630, lng: 106.5516 },
  { name: '哈尔滨', lat: 45.8038, lng: 126.5350 },
  { name: '长春', lat: 43.8171, lng: 125.3235 },
  { name: '沈阳', lat: 41.8057, lng: 123.4315 },
  { name: '石家庄', lat: 38.0428, lng: 114.5149 },
  { name: '太原', lat: 37.8706, lng: 112.5489 },
  { name: '呼和浩特', lat: 40.8183, lng: 111.6708 },
  { name: '西安', lat: 34.3416, lng: 108.9398 },
  { name: '兰州', lat: 36.0611, lng: 103.8343 },
  { name: '银川', lat: 38.4664, lng: 106.2325 },
  { name: '西宁', lat: 36.6171, lng: 101.7789 },
  { name: '乌鲁木齐', lat: 43.8256, lng: 87.6168 },
  { name: '成都', lat: 30.5728, lng: 104.0668 },
  { name: '贵阳', lat: 26.5783, lng: 106.7074 },
  { name: '昆明', lat: 25.0389, lng: 102.7183 },
  { name: '拉萨', lat: 29.6500, lng: 91.1000 },
  { name: '南京', lat: 32.0603, lng: 118.7969 },
  { name: '杭州', lat: 30.2741, lng: 120.1551 },
  { name: '合肥', lat: 31.8206, lng: 117.2272 },
  { name: '福州', lat: 26.0745, lng: 119.2965 },
  { name: '南昌', lat: 28.6829, lng: 115.8582 },
  { name: '济南', lat: 36.6512, lng: 117.1201 },
  { name: '郑州', lat: 34.7466, lng: 113.6254 },
  { name: '武汉', lat: 30.5928, lng: 114.3055 },
  { name: '长沙', lat: 28.2282, lng: 112.9388 },
  { name: '南宁', lat: 22.8170, lng: 108.3665 },
  { name: '海口', lat: 20.0444, lng: 110.1983 },
  { name: '台北', lat: 25.0330, lng: 121.5654 },
  { name: '香港', lat: 22.3193, lng: 114.1694 },
  { name: '澳门', lat: 22.1987, lng: 113.5439 }
]

/**
 * 根据城市名称获取纬度
 * @param {string} cityName - 城市名称
 * @returns {number|null} 城市纬度，如果未找到则返回null
 */
export function getLatitudeByCity(cityName) {
  const city = cities.find(c => c.name === cityName)
  return city ? city.lat : null
}

/**
 * 根据纬度获取最近的城市
 * @param {number} latitude - 纬度
 * @returns {Object|null} 最近的城市对象，如果未找到则返回null
 */
export function getCityByLatitude(latitude) {
  let closestCity = null
  let minDiff = Infinity
  
  cities.forEach(city => {
    const diff = Math.abs(city.lat - latitude)
    if (diff < minDiff) {
      minDiff = diff
      closestCity = city
    }
  })
  
  return closestCity
}

/**
 * 生成城市选择选项的HTML
 * @param {string} selectedCity - 默认选中的城市
 * @returns {string} HTML选项字符串
 */
export function generateCityOptions(selectedCity = '') {
  let html = '<option value="">选择城市</option>'
  
  cities.forEach(city => {
    const selected = city.name === selectedCity ? ' selected' : ''
    html += `<option value="${city.name}" data-lat="${city.lat}" data-lng="${city.lng}"${selected}>${city.name} (${city.lat}°)</option>`
  })
  
  return html
}