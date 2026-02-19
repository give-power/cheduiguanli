"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  selectVehicles,
  selectAlerts,
  useStore,
  getOnlineVehicleCount,
  getVehicleCountByStatus,
  getTodayAlertCountByType,
  getTodayAlertCount,
} from "@/store/useStore";
import { Vehicle, Telemetry } from "@/src/types";
import { REFRESH_INTERVAL_MS } from "@/mock/stream";

export default function DashboardPage() {
  const [mounted, setMounted] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date());

  // ==================== Store Data ====================

  const vehicles = useStore(selectVehicles);
  const alerts = useStore(selectAlerts);
  const addAlert = useStore((state) => state.addAlert);
  const setTelemetry = useStore((state) => state.setTelemetry);
  const updateVehicleStatus = useStore((state) => state.updateVehicleStatus);

  // ==================== KPI计算 ====================

  const totalVehicles = vehicles.length;
  const onlineVehicles = getOnlineVehicleCount();
  const todayAbnormal = getTodayAlertCount() - getTodayAlertCountByType("ACCIDENT");
  const todayAccidents = getTodayAlertCountByType("ACCIDENT");

  const normalCount = getVehicleCountByStatus("NORMAL");
  const warningCount = getVehicleCountByStatus("WARNING");
  const accidentCount = getVehicleCountByStatus("ACCIDENT");
  const offlineCount = getVehicleCountByStatus("OFFLINE");

  const xiamenIsland = vehicles.filter(v => v.city_group === "厦门岛内").length;
  const xiamenOut = vehicles.filter(v => v.city_group === "厦门岛外").length;
  const quanzhou = vehicles.filter(v => v.city_group === "泉州周边").length;

  // ==================== OBD健康指标计算 ====================

  const obdHealthMetrics = (() => {
    let coolantHighCount = 0;
    let tirePressureLowCount = 0;
    let oilPressureLowCount = 0;
    let batteryAbnormalCount = 0;
    let oilLifeLowCount = 0;
    let faultCodeCount = 0;

    vehicles.forEach(vehicle => {
      const telemetry = useStore.getState().telemetry.get(vehicle.vehicle_id);
      if (!telemetry) return;

      // 水温异常 (>100°C)
      if (telemetry.coolant_temp_c > 100) {
        coolantHighCount++;
      }

      // 胎压异常 (任意轮胎 < 2.2 bar)
      if (
        (telemetry.air_pressure_fl || 0) < 2.2 ||
        (telemetry.air_pressure_fr || 0) < 2.2 ||
        (telemetry.air_pressure_rl || 0) < 2.2 ||
        (telemetry.air_pressure_rr || 0) < 2.2
      ) {
        tirePressureLowCount++;
      }

      // 机油压力低 (< 2 bar)
      if (telemetry.oil_pressure < 2) {
        oilPressureLowCount++;
      }

      // 电瓶电压异常 (< 12V 或 > 14.5V)
      if (telemetry.battery_v < 12 || telemetry.battery_v > 14.5) {
        batteryAbnormalCount++;
      }

      // 机油寿命不足 (< 20%)
      if (telemetry.oil_life < 20) {
        oilLifeLowCount++;
      }

      // 故障码
      if (telemetry.dtc_codes && telemetry.dtc_codes.length > 0) {
        faultCodeCount++;
      }
    });

    return {
      coolantHighCount,
      tirePressureLowCount,
      oilPressureLowCount,
      batteryAbnormalCount,
      oilLifeLowCount,
      faultCodeCount,
    };
  })();

  // ==================== 模拟按钮功能 ====================

  const simulateAccident = () => {
    const onlineVehicles = vehicles.filter(v => {
      const telemetry = useStore.getState().telemetry.get(v.vehicle_id);
      return telemetry && telemetry.device_online;
    });

    if (onlineVehicles.length === 0) return;

    const randomVehicle = onlineVehicles[Math.floor(Math.random() * onlineVehicles.length)];

    // 更新车辆状态为事故
    updateVehicleStatus(randomVehicle.vehicle_id, "ACCIDENT");

    // 添加事故告警
    addAlert({
      alert_id: `A${Date.now()}`,
      type: "ACCIDENT",
      level: "HIGH",
      vehicle_id: randomVehicle.vehicle_id,
      plate_no: randomVehicle.plate_no,
      city_group: randomVehicle.city_group,
      message: `车辆${randomVehicle.plate_no}模拟事故！位置：${randomVehicle.home_poi.name}附近`,
      created_at: new Date().toISOString(),
      handled_status: "UNASSIGNED",
      assignee: null,
    });
  };

  const simulateOffline = () => {
    const onlineVehicles = vehicles.filter(v => {
      const telemetry = useStore.getState().telemetry.get(v.vehicle_id);
      return telemetry && telemetry.device_online;
    });

    if (onlineVehicles.length === 0) return;

    const randomVehicle = onlineVehicles[Math.floor(Math.random() * onlineVehicles.length)];

    // 更新车辆状态为离线
    updateVehicleStatus(randomVehicle.vehicle_id, "OFFLINE");

    // 添加离线告警
    addAlert({
      alert_id: `F${Date.now()}`,
      type: "OFFLINE",
      level: "MEDIUM",
      vehicle_id: randomVehicle.vehicle_id,
      plate_no: randomVehicle.plate_no,
      city_group: randomVehicle.city_group,
      message: `车辆${randomVehicle.plate_no}模拟离线`,
      created_at: new Date().toISOString(),
      handled_status: "UNASSIGNED",
      assignee: null,
    });
  };

  // ==================== 实时更新 ====================

  useEffect(() => {
    setMounted(true);

    // 启动定时刷新
    const interval = setInterval(() => {
      setCurrentTime(new Date());

      // 刷新所有车辆的遥测数据
      vehicles.forEach(vehicle => {
        const currentTelemetry = useStore.getState().telemetry.get(vehicle.vehicle_id);
        if (currentTelemetry) {
          // 这里应该调用refreshTelemetry，简化实现
          // 实际项目中应该导入并使用mock/stream中的refreshTelemetry
          const newTelemetry = {
            ...currentTelemetry,
            timestamp: new Date().toISOString(),
          };

          setTelemetry(newTelemetry);
        }
      });
    }, REFRESH_INTERVAL_MS);

    return () => clearInterval(interval);
  }, [vehicles]);

  // ==================== 渲染 ====================

  if (!mounted) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="glass-card p-8 text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gradient-to-br from-[#B2BEC3] to-[#C9B8C9] mb-4 pulse-animation glow-morandi">
            <svg className="w-8 h-8 text-white animate-spin" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12c0 2.346-.615 4.5-1.657 6.241l.083.921H17l.083-.921A7.962 7.962 0 014 5.291z"></path>
            </svg>
          </div>
          <p className="text-[#4A4A4A] font-medium">加载中...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-6 relative overflow-hidden">
      {/* 动态背景 */}
      <div className="absolute inset-0 -z-10 pointer-events-none">
        <div className="absolute top-0 left-1/4 w-[600px] h-[600px] bg-[#B2BEC3]/15 rounded-full blur-[150px]" />
        <div className="absolute bottom-0 right-1/4 w-[500px] h-[500px] bg-[#C9B8C9]/12 rounded-full blur-[120px]" />
        <div className="absolute top-1/2 left-1/2 w-[400px] h-[400px] bg-[#DEC3B7]/10 rounded-full blur-[100px]" />
      </div>

      {/* 顶部标题栏 */}
      <div className="glass-card p-4 mb-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-[#007AFF] to-[#5856D6] glow-morandi">
            <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
          </div>
          <div>
            <h1 className="text-xl font-bold text-[#1D1D1F] gradient-text">
              欣荣·车队智能管理平台
            </h1>
            <p className="text-[#86868B] text-xs mt-0.5">
              企业智能安全运营系统 v1.0
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="glass-input px-4 py-2 rounded-xl text-sm text-[#1D1D1F]">
            <span className="text-[#007AFF] font-semibold">
              {currentTime.toLocaleString("zh-CN")}
            </span>
          </div>
          <Link
            href="/screen"
            className="glass-button py-2 px-4 rounded-xl text-sm font-semibold inline-flex items-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
            </svg>
            进入大屏
          </Link>
          <Link
            href="/"
            className="glass-input px-4 py-2 rounded-xl text-sm text-gray-300 hover:text-white transition-colors inline-flex items-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
            退出
          </Link>
        </div>
      </div>

      {/* KPI卡片 */}
      <div className="grid grid-cols-4 gap-4 mb-6">
        <KPICard
          title="总车辆"
          value={totalVehicles}
          icon="🚗"
          gradient="from-[#007AFF] to-[#0051D5]"
          glow="glow-morandi"
        />
        <KPICard
          title="在线车辆"
          value={onlineVehicles}
          icon="🟢"
          gradient="from-[#34C759] to-[#30B34A]"
        />
        <KPICard
          title="今日异常"
          value={todayAbnormal}
          icon="⚠️"
          gradient="from-[#FF9500] to-[#E68600]"
        />
        <KPICard
          title="今日事故"
          value={todayAccidents}
          icon="🚨"
          gradient="from-[#FF3B30] to-[#D63227]"
        />
      </div>

      {/* OBD健康指标卡片 */}
      <div className="glass-card p-4 mb-6">
        <h3 className="text-[#1D1D1F] font-semibold mb-4 flex items-center gap-2">
          <svg className="w-5 h-5 text-[#5856D6]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          OBD 健康指标
        </h3>
        <div className="grid grid-cols-6 gap-3">
          <HealthCard
            title="水温异常"
            value={obdHealthMetrics.coolantHighCount}
            icon="🌡️"
            color="red"
          />
          <HealthCard
            title="胎压异常"
            value={obdHealthMetrics.tirePressureLowCount}
            icon="🚗"
            color="yellow"
          />
          <HealthCard
            title="机油压力低"
            value={obdHealthMetrics.oilPressureLowCount}
            icon="💧"
            color="orange"
          />
          <HealthCard
            title="电瓶异常"
            value={obdHealthMetrics.batteryAbnormalCount}
            icon="🔋"
            color="yellow"
          />
          <HealthCard
            title="机油寿命低"
            value={obdHealthMetrics.oilLifeLowCount}
            icon="⚙️"
            color="yellow"
          />
          <HealthCard
            title="故障码"
            value={obdHealthMetrics.faultCodeCount}
            icon="⚠️"
            color="red"
          />
        </div>
      </div>

      {/* 主内容区 */}
      <div className="grid grid-cols-3 gap-6">
        {/* 车辆状态墙（占2列） */}
        <div className="col-span-2 glass-card p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-[#1D1D1F] flex items-center gap-2">
              <svg className="w-6 h-6 text-[#007AFF]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
              </svg>
              车辆状态墙
            </h2>
            <div className="text-sm text-[#86868B]">
              共 {totalVehicles} 辆车
            </div>
          </div>
          <div className="grid grid-cols-4 gap-3 max-h-[600px] overflow-y-auto pr-2">
            {vehicles.map(vehicle => {
              const telemetry = useStore.getState().telemetry.get(vehicle.vehicle_id);
              if (!telemetry) return null;

              const statusConfig = {
                NORMAL: { class: "status-normal", text: "正常" },
                WARNING: { class: "status-warning", text: "警告" },
                ACCIDENT: { class: "status-accident", text: "事故" },
                OFFLINE: { class: "status-offline", text: "离线" },
              }[vehicle.status];

              return (
                <Link
                  key={vehicle.vehicle_id}
                  href={`/vehicles/${vehicle.vehicle_id}`}
                  className="vehicle-card"
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="text-[#1D1D1F] font-semibold text-sm">{vehicle.plate_no}</div>
                    <div className={`status-dot ${statusConfig.class}`}></div>
                  </div>
                  <div className="text-[#86868B] text-xs space-y-0.5">
                    <div>区域：{vehicle.city_group}</div>
                    <div>状态：{statusConfig.text}</div>
                    <div>速度：{telemetry.speed_kmh} km/h</div>
                    <div>更新：{new Date(telemetry.timestamp).toLocaleTimeString("zh-CN")}</div>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>

        {/* 右侧栏（占1列） */}
        <div className="space-y-6">
          {/* 区域分布 */}
          <div className="glass-card p-5">
            <h3 className="text-lg font-bold text-[#1D1D1F] mb-4 flex items-center gap-2">
              <svg className="w-5 h-5 text-[#34C759]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              区域分布
            </h3>
            <div className="space-y-3">
              <DistributionBar
                label="厦门岛内"
                count={xiamenIsland}
                total={totalVehicles}
                color="from-[#007AFF] to-[#0051D5]"
              />
              <DistributionBar
                label="厦门岛外"
                count={xiamenOut}
                total={totalVehicles}
                color="from-[#34C759] to-[#30B34A]"
              />
              <DistributionBar
                label="泉州周边"
                count={quanzhou}
                total={totalVehicles}
                color="from-[#5856D6] to-[#AF52DE]"
              />
            </div>
          </div>

          {/* 实时告警栏 */}
          <div className="glass-card p-5">
            <h3 className="text-lg font-bold text-[#1D1D1F] mb-4 flex items-center gap-2">
              <svg className="w-5 h-5 text-[#FF3B30]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
              </svg>
              实时告警
            </h3>
            <div className="space-y-2 max-h-[350px] overflow-y-auto">
              {alerts.length === 0 ? (
                <div className="text-[#86868B] text-center py-8 text-sm">
                  <div className="text-4xl mb-2">✨</div>
                  暂无告警
                </div>
              ) : (
                alerts.slice(0, 20).map(alert => (
                  <AlertCard key={alert.alert_id} alert={alert} />
                ))
              )}
            </div>
          </div>

          {/* 演示按钮 */}
          <div className="glass-card p-5">
            <h3 className="text-lg font-bold text-[#1D1D1F] mb-4 flex items-center gap-2">
              <svg className="w-5 h-5 text-[#FF9500]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
              </svg>
              演示功能
            </h3>
            <div className="space-y-3">
              <button
                onClick={simulateAccident}
                className="w-full bg-gradient-to-r from-[#FF3B30] to-[#D63227] hover:from-[#FF453A] hover:to-[#E63328] text-white py-2.5 px-4 rounded-xl transition-all font-medium text-sm flex items-center justify-center gap-2"
              >
                <span>🚨</span>
                <span>模拟事故</span>
              </button>
              <button
                onClick={simulateOffline}
                className="w-full glass-button text-white py-2.5 px-4 rounded-xl font-medium text-sm flex items-center justify-center gap-2"
              >
                <span>📴</span>
                <span>模拟离线</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ==================== 子组件 ====================

function KPICard({ title, value, icon, gradient, glow }: {
  title: string;
  value: number;
  icon: string;
  gradient: string;
  glow: string;
}) {
  return (
    <div className={`kpi-card p-6 ${glow}`}>
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="text-gray-300 text-sm mb-2">{title}</div>
          <div className={`text-4xl font-bold bg-gradient-to-r ${gradient} bg-clip-text text-transparent`}>
            {value}
          </div>
        </div>
        <div className="text-3xl">{icon}</div>
      </div>
    </div>
  );
}

function HealthCard({ title, value, icon, color }: {
  title: string;
  value: number;
  icon: string;
  color: "red" | "yellow" | "orange" | "blue" | "green";
}) {
  const colorConfig = {
    red: { bg: "from-[#FF3B30]/20 to-[#D63227]/10", text: "text-[#FF3B30]", border: "border-[#FF3B30]/30" },
    yellow: { bg: "from-[#FF9500]/20 to-[#E68600]/10", text: "text-[#FF9500]", border: "border-[#FF9500]/30" },
    orange: { bg: "from-[#FF9500]/20 to-[#E68600]/10", text: "text-[#FF9500]", border: "border-[#FF9500]/30" },
    blue: { bg: "from-[#007AFF]/20 to-[#0051D5]/10", text: "text-[#007AFF]", border: "border-[#007AFF]/30" },
    green: { bg: "from-[#34C759]/20 to-[#30B34A]/10", text: "text-[#34C759]", border: "border-[#34C759]/30" },
  };

  return (
    <div className={`health-card border ${colorConfig[color].border}`}>
      <div className="flex items-center justify-between mb-2">
        <span className="text-2xl">{icon}</span>
        <span className={`text-3xl font-bold ${colorConfig[color].text}`}>
          {value}
        </span>
      </div>
      <div className="text-[#1D1D1F] text-xs font-medium">{title}</div>
    </div>
  );
}

function DistributionBar({ label, count, total, color }: {
  label: string;
  count: number;
  total: number;
  color: string;
}) {
  const percentage = ((count / total) * 100).toFixed(1);

  return (
    <div>
      <div className="flex justify-between items-center mb-1">
        <span className="text-[#86868B] text-sm">{label}</span>
        <span className="text-[#1D1D1F] font-semibold text-sm">{count} 辆</span>
      </div>
      <div className="w-full bg-[#E5E5EA] rounded-full h-2 overflow-hidden">
        <div
          className={`h-2 rounded-full bg-gradient-to-r ${color} transition-all duration-500`}
          style={{ width: `${percentage}%` }}
        />
      </div>
      <div className="text-right text-xs text-[#86868B] mt-1">{percentage}%</div>
    </div>
  );
}

function AlertCard({ alert }: { alert: any }) {
  const levelConfig = {
    HIGH: { bg: "bg-[#FF3B30]", text: "HIGH", class: "from-[#FF3B30]/20 to-[#D63227]/10" },
    MEDIUM: { bg: "bg-[#FF9500]", text: "MEDIUM", class: "from-[#FF9500]/20 to-[#E68600]/10" },
    LOW: { bg: "bg-[#007AFF]", text: "LOW", class: "from-[#007AFF]/20 to-[#0051D5]/10" },
  };

  const typeIcons = {
    ACCIDENT: "🚨",
    OVERSPEED: "⚡",
    OFFLINE: "📴",
    LOW_FUEL: "⛽",
    LOW_SOC: "🔋",
    STALE: "📡",
  };

  const config = levelConfig[alert.level];

  return (
    <div className={`alert-card bg-gradient-to-br ${config.class}`}>
      <div className="flex items-start gap-2 mb-2">
        <div className={`px-2 py-0.5 rounded text-xs font-bold ${config.bg} text-white`}>
          {config.text}
        </div>
        <div className="text-[#86868B] text-xs flex-1 flex items-center gap-1">
          <span>{typeIcons[alert.type]} {alert.type}</span>
          <span className="text-[#C7C7CC]">·</span>
          <span>{new Date(alert.created_at).toLocaleTimeString("zh-CN")}</span>
        </div>
      </div>
      <div className="text-[#1D1D1F] text-sm mb-1">{alert.message}</div>
      <div className="text-[#86868B] text-xs flex items-center gap-2">
        <span>{alert.plate_no}</span>
        <span className="text-[#C7C7CC]">·</span>
        <span>{alert.city_group}</span>
      </div>
    </div>
  );
}
