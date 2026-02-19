import { Vehicle, Telemetry } from "@/src/types";
import { POIS, POI_BY_GROUP } from "./pois";
import { generateAddress, generateInitialPosition } from "@/utils/geo";

// ==================== 车型品牌配置 ====================

const VEHICLE_BRANDS = {
  // 电车
  electric: ["比亚迪秦EV", "特斯拉Model 3", "小鹏P7", "蔚来ES6", "理想ONE"],
  // 油车
  fuel: ["丰田凯美瑞", "大众帕萨特", "本田雅阁", "日产天籁", "福特蒙迪欧"],
};

// ==================== 车牌号生成 ====================

export function generatePlateNo(): string {
  // 厦门车牌格式：闽D + 5位数字/字母
  const letters = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  const digits = "0123456789";

  const suffix = Array(5)
    .fill(0)
    .map(() => {
      return Math.random() > 0.5
        ? digits[Math.floor(Math.random() * digits.length)]
        : letters[Math.floor(Math.random() * letters.length)];
    })
    .join("");

  return `闽D${suffix}`;
}

// ==================== 车辆类型（电车/油车）====================

export type VehicleType = "electric" | "fuel";

export function generateVehicleType(): VehicleType {
  return Math.random() > 0.5 ? "electric" : "fuel";
}

export function generateBrandModel(type: VehicleType): string {
  const brands = type === "electric" ? VEHICLE_BRANDS.electric : VEHICLE_BRANDS.fuel;
  return brands[Math.floor(Math.random() * brands.length)];
}

// ==================== 生成单辆车 ====================

export function generateVehicle(index: number): Vehicle {
  // 确定区域（按权重）
  const groupRoll = Math.random() * 100;
  let cityGroup: "厦门岛内" | "厦门岛外" | "泉州周边";

  if (groupRoll < 45) {
    cityGroup = "厦门岛内";
  } else if (groupRoll < 80) {
    cityGroup = "厦门岛外";
  } else {
    cityGroup = "泉州周边";
  }

  // 选择home_poi（从对应区域的POI中随机选择）
  const pois = POI_BY_GROUP[cityGroup];
  const homePoi = pois[Math.floor(Math.random() * pois.length)];

  // 确定车辆类型
  const type = generateVehicleType();

  // 生成初始GPS位置
  const [lat, lng] = generateInitialPosition(homePoi);

  // 生成地址
  const address = generateAddress(homePoi.area, homePoi.name);

  return {
    vehicle_id: `V${String(index + 1).padStart(3, "0")}`,
    plate_no: generatePlateNo(),
    brand_model: generateBrandModel(type),
    city_group: cityGroup,
    home_poi: homePoi,
    status: "NORMAL",
  };
}

// ==================== 生成车辆列表 ====================

export function generateVehicles(count: number = 100): Vehicle[] {
  return Array.from({ length: count }, (_, i) => generateVehicle(i));
}

// ==================== 生成初始遥测数据 ====================

export function generateInitialTelemetry(vehicle: Vehicle): Telemetry {
  const isElectric = VEHICLE_BRANDS.electric.some(b => vehicle.brand_model.includes(b));

  // 随机在线状态（98%在线）
  const deviceOnline = Math.random() > 0.02;

  // 初始速度
  const speed = Math.floor(Math.random() * 80); // 0-80 km/h
  const ignition = speed > 5;

  // 初始里程（5000-50000 km）
  const mileage = 5000 + Math.random() * 45000;
  const odometer = mileage;

  // 初始油/电
  let fuelPercent: number | null = null;
  let socPercent: number | null = null;

  if (isElectric) {
    socPercent = 40 + Math.random() * 55; // 40-95%
    fuelPercent = null;
  } else {
    fuelPercent = 30 + Math.random() * 65; // 30-95%
    socPercent = null;
  }

  // 电池电压
  const batteryV = 12 + Math.random() * 2; // 12-14V

  // ==================== OBD指标生成（更真实）====================

  // 水温：正常范围 80-105°C，高温会触发告警
  const coolantTemp = 80 + Math.random() * 25; // 80-105°C

  // 发动机转速：怠速 800-1200 RPM，行驶 1500-6000 RPM
  const engineRpm = ignition
    ? 1500 + Math.random() * 4500 // 行驶中
    : 800 + Math.random() * 400; // 怠速

  // 节气门开度：0-100%，与速度和负载相关
  const throttlePosition = ignition
    ? 20 + Math.random() * 60 // 行驶中 20-80%
    : 0 + Math.random() * 5; // 怠速 0-5%

  // 胎压：正常范围 2.3-3.2 bar
  const airPressureFl = 2.3 + Math.random() * 0.9; // 2.3-3.2 bar
  const airPressureFr = 2.3 + Math.random() * 0.9;
  const airPressureRl = 2.3 + Math.random() * 0.9;
  const airPressureRr = 2.3 + Math.random() * 0.9;

  // 刹车状态：行驶中刹车可能激活
  const brakeFl = false;
  const brakeFr = false;
  const brakeRl = false;
  const brakeRr = false;
  const parkingBrake = !ignition; // 未点火时手刹可能拉起

  // 刹车压力：正常范围 5-8 bar（踩刹车时）
  const brakePressure = ignition
    ? 5 + Math.random() * 3 // 刹车压力
    : 0; // 未踩刹车

  // 机油压力：正常范围 2-4 bar
  const oilPressure = ignition
    ? 2 + Math.random() * 2 // 运行中
    : 0.5; // 怠速

  // 瞬时油耗：5-15 L/100km，油车才有
  const fuelConsumption = !isElectric
    ? 5 + Math.random() * 10 // 5-15 L/100km
    : null;

  // 机油寿命：80-100%
  const oilLife = 80 + Math.random() * 20;

  // DTC故障码（10%概率有）
  const dtcCodes = Math.random() > 0.9
    ? [`P${1000 + Math.floor(Math.random() * 1000)}`]
    : [];

  return {
    vehicle_id: vehicle.vehicle_id,
    device_online: deviceOnline,
    timestamp: new Date().toISOString(),
    gps: {
      lat: vehicle.home_poi.lat,
      lng: vehicle.home_poi.lng,
      address: generateAddress(vehicle.home_poi.area, vehicle.home_poi.name),
    },
    speed_kmh: speed,
    mileage_km: Math.floor(mileage),
    ignition: ignition,
    fuel_percent: fuelPercent,
    soc_percent: socPercent,
    battery_v: parseFloat(batteryV.toFixed(2)),

    // OBD指标
    coolant_temp_c: parseFloat(coolantTemp.toFixed(1)),
    engine_rpm: Math.floor(engineRpm),
    throttle_position: parseFloat(throttlePosition.toFixed(1)),

    // 胎压
    air_pressure_fl: parseFloat(airPressureFl.toFixed(2)),
    air_pressure_fr: parseFloat(airPressureFr.toFixed(2)),
    air_pressure_rl: parseFloat(airPressureRl.toFixed(2)),
    air_pressure_rr: parseFloat(airPressureRr.toFixed(2)),

    // 刹车状态
    brake_fl: brakeFl,
    brake_fr: brakeFr,
    brake_rl: brakeRl,
    brake_rr: brakeRr,
    parking_brake: parkingBrake,
    brake_pressure: parseFloat(brakePressure.toFixed(1)),

    // 其他指标
    oil_pressure: parseFloat(oilPressure.toFixed(2)),
    fuel_consumption: fuelConsumption ? parseFloat(fuelConsumption.toFixed(1)) : null,
    odometer: parseFloat(odometer.toFixed(1)),
    oil_life: parseFloat(oilLife.toFixed(1)),

    dtc_codes: dtcCodes,
    collision_detected: false,
    hard_brake: false,
  };
}

// ==================== 生成所有车辆初始遥测 ====================

export function generateAllInitialTelemetry(vehicles: Vehicle[]): Map<string, Telemetry> {
  const telemetryMap = new Map<string, Telemetry>();

  vehicles.forEach(vehicle => {
    telemetryMap.set(vehicle.vehicle_id, generateInitialTelemetry(vehicle));
  });

  return telemetryMap;
}
