import { Telemetry } from "@/src/types";
import { jitterGps, resetToPoiPosition, generateAddress } from "@/utils/geo";

// ==================== 流模拟配置 ====================

const REFRESH_INTERVAL_MS = 3000; // 3秒刷新一次
const OFFLINE_DURATION_MIN = 30000; // 离线30-90秒
const OFFLINE_DURATION_MAX = 90000;

// ==================== 车辆离线状态跟踪 ====================

interface OfflineTracker {
  offlineSince: number | null;
  backOnlineAt: number | null;
}

const offlineTrackers: Map<string, OfflineTracker> = new Map();

// ==================== 初始化离线跟踪器 ====================

export function initOfflineTrackers(vehicleIds: string[]): void {
  vehicleIds.forEach(id => {
    offlineTrackers.set(id, {
      offlineSince: null,
      backOnlineAt: null,
    });
  });
}

// ==================== 刷新单辆车的遥测数据 ====================

export function refreshTelemetry(current: Telemetry): Telemetry {
  const tracker = offlineTrackers.get(current.vehicle_id);
  if (!tracker) return current;

  // ==================== 离线处理 ====================
  if (!current.device_online) {
    const now = Date.now();

    // 如果已经离线，检查是否应该恢复在线
    if (tracker.backOnlineAt && now > tracker.backOnlineAt) {
      // 恢复在线
      tracker.backOnlineAt = null;
      return {
        ...current,
        device_online: true,
        timestamp: new Date().toISOString(),
      };
    }

    // 离线时不更新其他数据
    return current;
  }

  // ==================== 在线处理 ====================

  // 随机让车辆离线（2%概率）
  if (Math.random() < 0.02) {
    const offlineDuration = OFFLINE_DURATION_MIN +
      Math.random() * (OFFLINE_DURATION_MAX - OFFLINE_DURATION_MIN);

    tracker.offlineSince = Date.now();
    tracker.backOnlineAt = Date.now() + offlineDuration;

    return {
      ...current,
      device_online: false,
      timestamp: new Date().toISOString(),
    };
  }

  // ==================== GPS漂移 ====================
  let { lat, lng } = current.gps;
  const [latDrift, lngDrift] = jitterGps(lat, lng, current.speed_kmh);

  // 小概率（1%）"回到网点附近"
  if (Math.random() < 0.01) {
    // 这里需要获取vehicle的home_poi，暂时使用当前位置
    // 实际实现时应该从vehicle数据中获取
    const poiLat = current.gps.lat;
    const poiLng = current.gps.lng;
    const [resetLat, resetLng] = resetToPoiPosition({
      name: "网点",
      area: "未知",
      lat: poiLat,
      lng: poiLng,
    });
    lat = resetLat;
    lng = resetLng;
  } else {
    lat += latDrift;
    lng += lngDrift;
  }

  // 更新地址（根据区域推断）
  const area = current.gps.address.includes("思明区")
    ? "思明区"
    : current.gps.address.includes("湖里区")
    ? "湖里区"
    : current.gps.address.includes("集美区")
    ? "集美区"
    : current.gps.address.includes("海沧区")
    ? "海沧区"
    : current.gps.address.includes("同安区")
    ? "同安区"
    : current.gps.address.includes("翔安区")
    ? "翔安区"
    : current.gps.address.includes("晋江市")
    ? "晋江市"
    : current.gps.address.includes("丰泽区")
    ? "丰泽区"
    : "思明区"; // 默认

  const address = generateAddress(area);

  // ==================== 速度平滑波动 ====================
  let speed = current.speed_kmh;

  if (current.ignition) {
    // 点火时，速度波动
    const speedChange = (Math.random() - 0.5) * 30; // -15 ~ +15
    speed = Math.max(0, Math.min(150, speed + speedChange));
  } else {
    // 熄火时，速度逐步下降到0
    speed = Math.max(0, speed * 0.8);
  }

  // 更新点火状态
  const ignition = speed > 5;

  // ==================== OBD指标变化（更真实）====================

  // 1. 水温变化：与速度和负载相关
  const baseCoolantTemp = 85; // 基础水温
  const speedLoadFactor = speed / 150; // 速度负载因子
  const coolantTemp = baseCoolantTemp + speedLoadFactor * 15 + (Math.random() - 0.5) * 5; // 80-105°C

  // 2. 发动机转速：与速度关联（怠速/巡航/加速）
  let engineRpm: number | null = null;
  if (ignition) {
    if (speed < 5) {
      engineRpm = 800 + Math.random() * 400; // 怠速 800-1200 RPM
    } else if (speed < 60) {
      engineRpm = 2000 + Math.random() * 1500; // 巡航 2000-3500 RPM
    } else {
      engineRpm = 3500 + Math.random() * 2500; // 加速 3500-6000 RPM
    }
  }

  // 3. 节气门开度：与速度和负载相关
  const throttlePosition = ignition
    ? 20 + (speed / 150) * 60 + (Math.random() - 0.5) * 10 // 20-90%
    : 0;

  // 4. 胎压缓慢泄漏模拟（每30次刷新=90秒下降0.01 bar）
  const airPressureDecay = Math.random() < 0.033 ? 0.01 : 0;
  const airPressureFl = Math.max(2.0, current.air_pressure_fl - airPressureDecay);
  const airPressureFr = Math.max(2.0, current.air_pressure_fr - airPressureDecay);
  const airPressureRl = Math.max(2.0, current.air_pressure_rl - airPressureDecay);
  const airPressureRr = Math.max(2.0, current.air_pressure_rr - airPressureDecay);

  // 5. 刹车状态变化
  const brakePressure = ignition ? 5 + Math.random() * 3 : 0; // 踩刹车时5-8 bar
  const parkingBrake = !ignition; // 未点火时手刹可能拉起

  // 6. 机油压力：与转速相关
  const oilPressure = engineRpm
    ? Math.max(2, 2 + (engineRpm / 6000) * 2) // 2-4 bar
    : 0.5;

  // 7. 里程表读数和里程增长
  const odometer = current.odometer || current.mileage_km;
  const mileage = ignition && ignition
    ? current.mileage_km + 0.01 + Math.random() * 0.24
    : current.mileage_km;

  // 8. 油耗变化：与速度和节气门相关（油车才有）
  let fuelConsumption: number | null = null;
  if (current.fuel_consumption !== null) {
    // 瞬时油耗与速度和节气门相关
    const baseFuelConsumption = 6; // 基础油耗
    fuelConsumption = baseFuelConsumption + (speed / 100) * 8 + (throttlePosition / 100) * 4;
    fuelConsumption = Math.min(15, Math.max(5, fuelConsumption + (Math.random() - 0.5) * 2)); // 5-15 L/100km
  }

  // 9. 机油寿命缓慢下降（每小时下降0.1%）
  const oilLifeDecay = Math.random() < 0.0056 ? 0.1 : 0; // 每30次刷新=90秒
  const oilLife = Math.max(0, current.oil_life - oilLifeDecay);

  // ==================== 里程增长 ====================
  // const mileage = ignition && ignition
  //   ? current.mileage_km + 0.01 + Math.random() * 0.24
  //   : current.mileage_km;

  // ==================== 油/电消耗 ====================
  let fuelPercent = current.fuel_percent;
  let socPercent = current.soc_percent;

  // 低概率（每30次刷新=90秒）缓慢下降0~0.2
  if (Math.random() < 0.033 && current.ignition && ignition) {
    if (fuelPercent !== null) {
      fuelPercent = Math.max(0, fuelPercent - Math.random() * 0.2);
    }
    if (socPercent !== null) {
      socPercent = Math.max(0, socPercent - Math.random() * 0.2);
    }
  }

  // ==================== 事件流 ====================

  // 每60~120秒（20~40次刷新）随机触发事故
  if (Math.random() < 0.025) { // ~2.5%概率
    return {
      ...current,
      gps: { lat, lng, address },
      speed_kmh: 0, // 事故后速度归零
      mileage_km: Math.floor(mileage),
      odometer: odometer,
      ignition: false,
      fuel_percent: fuelPercent,
      soc_percent: socPercent,
      coolant_temp_c: current.coolant_temp_c,
      engine_rpm: null,
      throttle_position: null,
      air_pressure_fl: airPressureFl,
      air_pressure_fr: airPressureFr,
      air_pressure_rl: airPressureRl,
      air_pressure_rr: airPressureRr,
      brake_fl: false,
      brake_fr: false,
      brake_rl: false,
      brake_rr: false,
      parking_brake: true,
      brake_pressure: 0,
      oil_pressure: oilPressure,
      fuel_consumption: fuelConsumption,
      oil_life: current.oil_life,
      collision_detected: true,
      timestamp: new Date().toISOString(),
    };
  }

  // 每30~60秒（10~20次刷新）随机触发急刹
  const hardBrake = Math.random() < 0.05; // 5%概率

  // 电池电压波动
  const batteryV = 12 + Math.random() * 2;

  return {
    ...current,
    gps: { lat, lng, address },
    speed_kmh: Math.floor(speed),
    mileage_km: Math.floor(mileage),
    odometer: odometer,
    ignition,
    fuel_percent: fuelPercent,
    soc_percent: socPercent,
    battery_v: parseFloat(batteryV.toFixed(2)),
    coolant_temp_c: current.coolant_temp_c + (coolantTemp - current.coolant_temp_c) * 0.3, // 平滑变化
    engine_rpm,
    throttle_position: throttlePosition ? current.throttle_position + (throttlePosition - current.throttle_position) * 0.3 : null,
    air_pressure_fl: airPressureFl,
    air_pressure_fr: airPressureFr,
    air_pressure_rl: airPressureRl,
    air_pressure_rr: airPressureRr,
    brake_fl: false,
    brake_fr: false,
    brake_rl: false,
    brake_rr: false,
    parking_brake: parkingBrake,
    brake_pressure: brakePressure,
    oil_pressure: oilPressure,
    fuel_consumption: fuelConsumption,
    oil_life: parseFloat(oilLife.toFixed(1)),
    collision_detected: false,
    hard_brake: hardBrake,
    timestamp: new Date().toISOString(),
  };
}

// ==================== STALE失联模拟 ====================

export interface StaleTracker {
  vehicleId: string;
  staleSince: number | null;
}

const staleTrackers: Map<string, StaleTracker> = new Map();

// 随机选一辆车停止更新timestamp（用于触发STALE告警）
export function enableStaleVehicle(vehicleId: string): void {
  staleTrackers.set(vehicleId, {
    staleSince: Date.now(),
  });
}

// 检查是否有车辆STALE（失联）
export function checkStaleVehicle(vehicleId: string): boolean {
  const tracker = staleTrackers.get(vehicleId);
  if (!tracker || !tracker.staleSince) return false;

  // 超过5分钟未更新
  return Date.now() - tracker.staleSince > 300000;
}

// ==================== 导出常量 ====================

export { REFRESH_INTERVAL_MS };
