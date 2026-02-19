import { Telemetry, Alert, VehicleStatus } from "@/src/types";

// ==================== 连续超速计数器 ====================

interface OverspeedTracker {
  vehicleId: string;
  consecutiveOverspeeds: number;
  lastCheckTime: number;
}

const overspeedTrackers: Map<string, OverspeedTracker> = new Map();

// ==================== 初始化超速跟踪器 ====================

export function initOverspeedTrackers(vehicleIds: string[]): void {
  vehicleIds.forEach(id => {
    overspeedTrackers.set(id, {
      vehicleId: id,
      consecutiveOverspeeds: 0,
      lastCheckTime: Date.now(),
    });
  });
}

// ==================== 告警规则引擎 ====================

export interface AlertContext {
  telemetry: Telemetry;
  vehicleId: string;
  plateNo: string;
  cityGroup: "厦门岛内" | "厦门岛外" | "泉州周边";
}

/**
 * 检查是否应该产生告警
 * @param context - 告警上下文信息
 * @returns Alert对象或null（无需告警）
 */
export function checkAlertRules(context: AlertContext): Alert | null {
  const { telemetry, vehicleId, plateNo, cityGroup } = context;

  // ==================== 1. 事故告警 ====================
  if (telemetry.collision_detected) {
    return {
      alert_id: `A${Date.now()}`,
      type: "ACCIDENT",
      level: "HIGH",
      vehicle_id: vehicleId,
      plate_no: plateNo,
      city_group: cityGroup,
      message: `车辆${plateNo}检测到碰撞事故！位置：${telemetry.gps.address}`,
      created_at: telemetry.timestamp,
      handled_status: "UNASSIGNED",
      assignee: null,
    };
  }

  // ==================== 2. 超速告警 ====================
  if (telemetry.speed_kmh > 120) {
    const tracker = overspeedTrackers.get(vehicleId);
    if (tracker) {
      tracker.consecutiveOverspeeds++;
      tracker.lastCheckTime = Date.now();

      // 连续2次超速
      if (tracker.consecutiveOverspeeds >= 2) {
        return {
          alert_id: `O${Date.now()}`,
          type: "OVERSPEED",
          level: "MEDIUM",
          vehicle_id: vehicleId,
          plate_no: plateNo,
          city_group: cityGroup,
          message: `车辆${plateNo}连续超速！当前速度：${telemetry.speed_kmh} km/h`,
          created_at: telemetry.timestamp,
          handled_status: "UNASSIGNED",
          assignee: null,
        };
      }
    }
  } else {
    // 重置连续超速计数
    const tracker = overspeedTrackers.get(vehicleId);
    if (tracker) {
      tracker.consecutiveOverspeeds = 0;
    }
  }

  // ==================== 3. 离线告警 ====================
  if (!telemetry.device_online) {
    return {
      alert_id: `F${Date.now()}`,
      type: "OFFLINE",
      level: "MEDIUM",
      vehicle_id: vehicleId,
      plate_no: plateNo,
      city_group: cityGroup,
      message: `车辆${plateNo}设备离线`,
      created_at: telemetry.timestamp,
      handled_status: "UNASSIGNED",
      assignee: null,
    };
  }

  // ==================== 4. 低油告警 ====================
  if (telemetry.fuel_percent !== null && telemetry.fuel_percent < 15) {
    return {
      alert_id: `L${Date.now()}`,
      type: "LOW_FUEL",
      level: "LOW",
      vehicle_id: vehicleId,
      plate_no: plateNo,
      city_group: cityGroup,
      message: `车辆${plateNo}燃油不足！当前油量：${telemetry.fuel_percent.toFixed(1)}%`,
      created_at: telemetry.timestamp,
      handled_status: "UNASSIGNED",
      assignee: null,
    };
  }

  // ==================== 5. 低电告警 ====================
  if (telemetry.soc_percent !== null && telemetry.soc_percent < 15) {
    return {
      alert_id: `E${Date.now()}`,
      type: "LOW_SOC",
      level: "LOW",
      vehicle_id: vehicleId,
      plate_no: plateNo,
      city_group: cityGroup,
      message: `车辆${plateNo}电量不足！当前电量：${telemetry.soc_percent.toFixed(1)}%`,
      created_at: telemetry.timestamp,
      handled_status: "UNASSIGNED",
      assignee: null,
    };
  }

  // ==================== 6. 失联告警（STALE）====================

  // 检查timestamp是否超过5分钟
  const telemetryTime = new Date(telemetry.timestamp).getTime();
  const now = Date.now();

  if (now - telemetryTime > 300000) { // 5分钟 = 300000ms
    return {
      alert_id: `S${Date.now()}`,
      type: "STALE",
      level: "MEDIUM",
      vehicle_id: vehicleId,
      plate_no: plateNo,
      city_group: cityGroup,
      message: `车辆${plateNo}数据失联超过5分钟`,
      created_at: telemetry.timestamp,
      handled_status: "UNASSIGNED",
      assignee: null,
    };
  }

  // ==================== 无需告警 ====================

  return null;
}

// ==================== 车辆状态联动规则 ====================

export function calculateVehicleStatus(telemetry: Telemetry): VehicleStatus {
  // 1. 离线优先
  if (!telemetry.device_online) {
    return "OFFLINE";
  }

  // 2. 检查是否有HIGH级别告警
  // 这里需要从全局状态获取，简化实现：检查事故
  if (telemetry.collision_detected) {
    return "ACCIDENT";
  }

  // 3. 检查其他告警情况
  // 低油、低电、超速、失联
  if (
    (telemetry.fuel_percent !== null && telemetry.fuel_percent < 15) ||
    (telemetry.soc_percent !== null && telemetry.soc_percent < 15) ||
    telemetry.speed_kmh > 120 ||
    (Date.now() - new Date(telemetry.timestamp).getTime() > 300000)
  ) {
    return "WARNING";
  }

  // 4. 否则正常
  return "NORMAL";
}
