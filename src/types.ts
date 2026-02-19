// ==================== 车辆类型 ====================

export type CityGroup = "厦门岛内" | "厦门岛外" | "泉州周边";

export type VehicleStatus = "NORMAL" | "WARNING" | "ACCIDENT" | "OFFLINE";

export interface POI {
  name: string;
  area: string;
  lat: number;
  lng: number;
}

export interface Vehicle {
  vehicle_id: string;
  plate_no: string;
  brand_model: string;
  city_group: CityGroup;
  home_poi: POI;
  status: VehicleStatus;
}

// ==================== 遥测类型 ====================

export interface GPS {
  lat: number;
  lng: number;
  address: string;
}

export interface Telemetry {
  vehicle_id: string;
  device_online: boolean;
  timestamp: string; // ISO string
  gps: GPS;
  speed_kmh: number;
  mileage_km: number;
  ignition: boolean;
  fuel_percent: number | null; // 油车
  soc_percent: number | null; // 电车
  battery_v: number | null; // 电瓶电压

  // ==================== OBD指标 ====================
  coolant_temp_c: number | null; // 水温（摄氏度）
  engine_rpm: number | null; // 发动机转速（RPM）
  throttle_position: number | null; // 节气门开度（0-100%）

  // ==================== 胎压（前后左右4个）====================
  air_pressure_fl: number | null; // 前左胎压（bar）
  air_pressure_fr: number | null; // 前右胎压（bar）
  air_pressure_rl: number | null; // 后左胎压（bar）
  air_pressure_rr: number | null; // 后右胎压（bar）

  // ==================== 刹车系统 ====================
  brake_fl: boolean | null; // 前左刹车状态
  brake_fr: boolean | null; // 前右刹车状态
  brake_rl: boolean | null; // 后左刹车状态
  brake_rr: boolean | null; // 后右刹车状态
  parking_brake: boolean | null; // 手刹状态
  brake_pressure: number | null; // 刹车压力（bar）

  // ==================== 其他指标 ====================
  oil_pressure: number | null; // 机油压力（bar）
  fuel_consumption: number | null; // 瞬时油耗（L/100km）
  odometer: number | null; // 里程表读数（km）
  oil_life: number | null; // 机油寿命（%）

  // ==================== 原有字段 ====================
  dtc_codes: string[];
  collision_detected: boolean;
  hard_brake: boolean;
}

// ==================== 告警类型 ====================

export type AlertType = "ACCIDENT" | "OVERSPEED" | "OFFLINE" | "LOW_FUEL" | "LOW_SOC" | "STALE";

export type AlertLevel = "HIGH" | "MEDIUM" | "LOW";

export type AlertStatus = "UNASSIGNED" | "ASSIGNED" | "IN_PROGRESS" | "DONE";

export interface Alert {
  alert_id: string;
  type: AlertType;
  level: AlertLevel;
  vehicle_id: string;
  plate_no: string;
  city_group: CityGroup;
  message: string;
  created_at: string; // ISO string
  handled_status: AlertStatus;
  assignee: string | null;
}

// ==================== 工单类型 ====================

export type TicketStep = "UNASSIGNED" | "NOTIFIED" | "CONTACTED" | "RESOLVED";

export interface TicketNote {
  at: string; // ISO string
  by: string;
  text: string;
}

export interface Ticket {
  ticket_id: string;
  alert_id: string;
  step: TicketStep;
  notes: TicketNote[];
  updated_at: string; // ISO string
}

// ==================== Store类型 ====================

export interface StoreState {
  vehicles: Map<string, Vehicle>;
  telemetry: Map<string, Telemetry>;
  alerts: Alert[];
  tickets: Map<string, Ticket>;

  // Actions
  setVehicles: (vehicles: Vehicle[]) => void;
  setTelemetry: (telemetry: Telemetry) => void;
  addAlert: (alert: Alert) => void;
  updateAlertStatus: (alertId: string, status: AlertStatus, assignee?: string) => void;
  addTicket: (ticket: Ticket) => void;
  updateTicketStep: (ticketId: string, step: TicketStep, note: string, by: string) => void;
  updateVehicleStatus: (vehicleId: string, status: VehicleStatus) => void;
}
