import { POI, GPS } from "@/src/types";
import { ROAD_NAMES } from "@/mock/pois";

// ==================== GPS漂移函数 ====================

/**
 * 根据速度计算GPS漂移范围
 * @param speed - 当前速度 km/h
 * @returns [lat漂移范围, lng漂移范围]
 */
export function calculateDriftRange(speed: number): [number, number] {
  if (speed <= 3) {
    // 停车几乎不动
    return [0.0003, 0.0003];
  } else if (speed <= 40) {
    return [0.0010, 0.0010];
  } else if (speed <= 80) {
    return [0.0018, 0.0018];
  } else {
    // 高速
    return [0.0025, 0.0025];
  }
}

/**
 * 应用GPS漂移（Random Walk算法）
 * @param currentLat - 当前纬度
 * @param currentLng - 当前经度
 * @param speed - 当前速度 km/h
 * @returns 漂移后的 [lat, lng]
 */
export function jitterGps(
  currentLat: number,
  currentLng: number,
  speed: number
): [number, number] {
  const [latRange, lngRange] = calculateDriftRange(speed);

  // 随机漂移（双向）
  const latJitter = (Math.random() - 0.5) * 2 * latRange;
  const lngJitter = (Math.random() - 0.5) * 2 * lngRange;

  return [currentLat + latJitter, currentLng + lngJitter];
}

/**
 * 随机生成地址门牌号
 */
function generateHouseNumber(): string {
  return Math.floor(Math.random() * 500 + 1).toString();
}

/**
 * 生成地址字符串
 * @param area - 区域（如"思明区"）
 * @param nearbyPoi - 靠近的POI名称
 * @returns 完整地址字符串
 */
export function generateAddress(area: string, nearbyPoi?: string): string {
  // 获取该区域的道路列表
  const roads = ROAD_NAMES[area] || ["未知道路"];
  const road = roads[Math.floor(Math.random() * roads.length)];
  const houseNumber = generateHouseNumber();

  // 基础地址
  const baseAddress = `厦门市${area}${road}${houseNumber}号`;

  // 如果有POI信息，添加"靠近POI"
  if (nearbyPoi) {
    return `${baseAddress}（靠近${nearbyPoi}）`;
  }

  return baseAddress;
}

/**
 * 根据POI生成初始GPS坐标（±0.01范围内随机散布）
 * @param poi - POI信息
 * @returns [lat, lng]
 */
export function generateInitialPosition(poi: POI): [number, number] {
  const latJitter = (Math.random() - 0.5) * 0.02;
  const lngJitter = (Math.random() - 0.5) * 0.02;

  return [poi.lat + latJitter, poi.lng + lngJitter];
}

/**
 * 重置车辆到POI附近（模拟取还车/回停车场）
 * @param homePoi - 车辆的home_poi
 * @returns [lat, lng]
 */
export function resetToPoiPosition(homePoi: POI): [number, number] {
  return generateInitialPosition(homePoi);
}

// ==================== 工具函数 ====================

/**
 * 计算两点之间的距离（Haversine公式）
 * @returns 距离（米）
 */
export function calculateDistance(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371000; // 地球半径（米）
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function toRad(degrees: number): number {
  return degrees * (Math.PI / 180);
}
