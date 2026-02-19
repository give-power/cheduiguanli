"use client";

import { useState, useEffect } from "react";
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
import { REFRESH_INTERVAL_MS } from "@/mock/stream";

export default function ScreenPage() {
  const [mounted, setMounted] = useState(false);
  const [showAlertModal, setShowAlertModal] = useState(false);
  const [highAlert, setHighAlert] = useState<any>(null);
  const [currentTime, setCurrentTime] = useState(new Date());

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

  const highAlerts = alerts.filter(a => a.level === "HIGH");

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
      if (telemetry.fault_codes && telemetry.fault_codes.length > 0) {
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

  // ==================== 检测HIGH告警并弹出 ====================

  useEffect(() => {
    if (highAlerts.length > 0 && !showAlertModal) {
      const latestHighAlert = highAlerts[0];
      setHighAlert(latestHighAlert);
      setShowAlertModal(true);
    }
  }, [highAlerts]);

  // ==================== 渲染 ====================

  if (!mounted) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-black flex items-center justify-center">
        <div className="text-white">加载中...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-black p-4">
      {/* 顶部标题栏 */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-3xl font-bold text-white">
            🚗 欣荣 - 潦队智能管理平台 - 总部大屏
          </h1>
          <div className="text-gray-400 text-lg mt-2">
            当前时间：{currentTime.toLocaleString("zh-CN")}
          </div>
        </div>
        <Link
          href="/dashboard"
          className="bg-gray-700 hover:bg-gray-600 text-white px-4 py-2 rounded-lg transition-colors"
        >
          返回Dashboard
        </Link>
      </div>

      {/* KPI卡片 */}
      <div className="grid grid-cols-4 gap-4 mb-4">
        <KPICardLarge title="总车辆" value={totalVehicles} color="blue" />
        <KPICardLarge title="在线车辆" value={onlineVehicles} color="green" />
        <KPICardLarge title="今日异常" value={todayAbnormal} color="yellow" />
        <KPICardLarge title="今日事故" value={todayAccidents} color="red" />
      </div>

      {/* OBD健康指标卡片 */}
      <div className="grid grid-cols-6 gap-3 mb-4">
        <OBDHealthCardLarge
          title="水温异常"
          value={obdHealthMetrics.coolantHighCount}
          icon="🌡️"
          color="red"
        />
        <OBDHealthCardLarge
          title="胎压异常"
          value={obdHealthMetrics.tirePressureLowCount}
          icon="🚗"
          color="yellow"
        />
        <OBDHealthCardLarge
          title="机油压力低"
          value={obdHealthMetrics.oilPressureLowCount}
          icon="💧"
          color="orange"
        />
        <OBDHealthCardLarge
          title="电瓶异常"
          value={obdHealthMetrics.batteryAbnormalCount}
          icon="🔋"
          color="yellow"
        />
        <OBDHealthCardLarge
          title="机油寿命低"
          value={obdHealthMetrics.oilLifeLowCount}
          icon="⚙️"
          color="yellow"
        />
        <OBDHealthCardLarge
          title="故障码"
          value={obdHealthMetrics.faultCodeCount}
          icon="⚠️"
          color="red"
        />
      </div>

      {/* 主内容区 */}
      <div className="grid grid-cols-4 gap-4 h-[calc(100vh-280px)]">
        {/* 车辆状态墙（占3列） */}
        <div className="col-span-3 bg-gray-800 rounded-xl border border-gray-700 p-4 overflow-hidden">
          <h2 className="text-2xl font-bold text-white mb-4">车辆实时监控</h2>
          <div className="grid grid-cols-6 gap-2 h-[calc(100%-3rem)] overflow-y-auto">
            {vehicles.map(vehicle => {
              const telemetry = useStore.getState().telemetry.get(vehicle.vehicle_id);
              if (!telemetry) return null;

              const statusColor = {
                NORMAL: "bg-green-500",
                WARNING: "bg-yellow-500",
                ACCIDENT: "bg-red-500",
                OFFLINE: "bg-gray-500",
              }[vehicle.status];

              return (
                <Link
                  key={vehicle.vehicle_id}
                  href={`/vehicles/${vehicle.vehicle_id}`}
                  className="bg-gray-900 rounded-lg p-3 border border-gray-700 flex flex-col hover:border-blue-500 hover:bg-gray-800 transition-all cursor-pointer"
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="text-white font-bold text-lg">{vehicle.plate_no}</div>
                    <div className={`w-3 h-3 rounded-full ${statusColor}`}></div>
                  </div>
                  <div className="text-gray-400 text-xs space-y-1 flex-1">
                    <div>区域：{vehicle.city_group}</div>
                    <div>速度：{telemetry.speed_kmh} km/h</div>
                    <div>里程：{telemetry.mileage_km.toFixed(1)} km</div>
                    <div>状态：{vehicle.status}</div>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>

        {/* 右侧栏（占1列） */}
        <div className="space-y-4">
          {/* HIGH告警置顶 */}
          <div className="bg-gray-800 rounded-xl border border-gray-700 p-4">
            <h2 className="text-xl font-bold text-white mb-3 flex items-center gap-2">
              <span>🚨 高级告警</span>
              <span className="text-sm font-normal text-gray-400">({highAlerts.length})</span>
            </h2>
            <div className="space-y-2 max-h-[250px] overflow-y-auto">
              {highAlerts.length === 0 ? (
                <div className="text-gray-400 text-center py-8">暂无高级告警</div>
              ) : (
                highAlerts.map(alert => (
                  <AlertCardLarge key={alert.alert_id} alert={alert} />
                ))
              )}
            </div>
          </div>

          {/* 区域分布 */}
          <div className="bg-gray-800 rounded-xl border border-gray-700 p-4">
            <h2 className="text-xl font-bold text-white mb-3">区域分布</h2>
            <div className="space-y-3">
              {["厦门岛内", "厦门岛外", "泉州周边"].map(region => {
                const count = vehicles.filter(v => v.city_group === region).length;
                const percentage = ((count / totalVehicles) * 100).toFixed(1);
                const color = region === "厦门岛内" ? "blue" : region === "厦门岛外" ? "green" : "purple";

                return (
                  <div key={region}>
                    <div className="flex justify-between items-center mb-1">
                      <span className="text-gray-300">{region}</span>
                      <span className="text-white font-semibold">{count} 辆 ({percentage}%)</span>
                    </div>
                    <div className="w-full bg-gray-700 rounded-full h-3">
                      <div
                        className={`bg-${color}-500 h-3 rounded-full transition-all`}
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 状态分布 */}
          <div className="bg-gray-800 rounded-xl border border-gray-700 p-4">
            <h2 className="text-xl font-bold text-white mb-3">状态分布</h2>
            <div className="space-y-3">
              {[
                { label: "正常", count: normalCount, color: "green" },
                { label: "警告", count: warningCount, color: "yellow" },
                { label: "事故", count: accidentCount, color: "red" },
                { label: "离线", count: offlineCount, color: "gray" },
              ].map(({ label, count, color }) => {
                const percentage = ((count / totalVehicles) * 100).toFixed(1);

                return (
                  <div key={label}>
                    <div className="flex justify-between items-center mb-1">
                      <span className="text-gray-300">{label}</span>
                      <span className="text-white font-semibold">{count} 辆 ({percentage}%)</span>
                    </div>
                    <div className="w-full bg-gray-700 rounded-full h-3">
                      <div
                        className={`bg-${color}-500 h-3 rounded-full transition-all`}
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* HIGH告警弹窗 */}
      {showAlertModal && highAlert && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50">
          <div className="bg-red-600 rounded-2xl shadow-2xl p-6 max-w-2xl w-full mx-4 border-4 border-red-400">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-3xl font-bold text-white flex items-center gap-3">
                <span>🚨</span>
                <span>高级告警</span>
              </h2>
              <button
                onClick={() => setShowAlertModal(false)}
                className="text-white/80 hover:text-white transition-colors text-4xl font-bold"
              >
                ×
              </button>
            </div>

            <div className="bg-red-700/50 rounded-xl p-4 mb-4">
              <p className="text-white text-xl font-semibold">{highAlert.message}</p>
            </div>

            <div className="space-y-3">
              <div className="flex justify-between text-white">
                <span className="text-red-200">车牌号：</span>
                <span className="font-semibold">{highAlert.plate_no}</span>
              </div>
              <div className="flex justify-between text-white">
                <span className="text-red-200">区域：</span>
                <span>{highAlert.city_group}</span>
              </div>
              <div className="flex justify-between text-white">
                <span className="text-red-200">时间：</span>
                <span>{new Date(highAlert.created_at).toLocaleString("zh-CN")}</span>
              </div>
              <div className="flex justify-between text-white">
                <span className="text-red-200">类型：</span>
                <span>{highAlert.type}</span>
              </div>
              <div className="flex justify-between text-white">
                <span className="text-red-200">处理状态：</span>
                <span>{highAlert.handled_status}</span>
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <Link
                href={`/alerts/${highAlert.alert_id}`}
                className="flex-1 bg-white hover:bg-gray-100 text-red-600 py-3 px-4 rounded-lg transition-colors font-semibold text-center"
              >
                查看详情
              </Link>
              <button
                onClick={() => setShowAlertModal(false)}
                className="flex-1 bg-red-800 hover:bg-red-900 text-white py-3 px-4 rounded-lg transition-colors font-semibold"
              >
                关闭
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ==================== 子组件 ====================

function KPICardLarge({ title, value, color }: { title: string; value: number; color: string }) {
  const colorClasses = {
    blue: "from-blue-600 to-blue-700",
    green: "from-green-600 to-green-700",
    yellow: "from-yellow-600 to-yellow-700",
    red: "from-red-600 to-red-700",
  };

  return (
    <div className={`bg-gradient-to-br ${colorClasses[color as keyof typeof colorClasses]} rounded-xl p-6 shadow-lg`}>
      <div className="text-white/80 text-sm mb-1">{title}</div>
      <div className="text-white text-5xl font-bold">{value}</div>
    </div>
  );
}

function OBDHealthCardLarge({ title, value, icon, color }: { title: string; value: number; icon: string; color: string }) {
  const colorClasses = {
    red: "border-red-500 bg-red-500/10",
    yellow: "border-yellow-500 bg-yellow-500/10",
    orange: "border-orange-500 bg-orange-500/10",
    blue: "border-blue-500 bg-blue-500/10",
    green: "border-green-500 bg-green-500/10",
  };

  const textClasses = {
    red: "text-red-400",
    yellow: "text-yellow-400",
    orange: "text-orange-400",
    blue: "text-blue-400",
    green: "text-green-400",
  };

  return (
    <div className={`rounded-xl border-2 ${colorClasses[color as keyof typeof colorClasses]} p-4 shadow-lg`}>
      <div className="flex items-center justify-between mb-2">
        <span className="text-3xl">{icon}</span>
        <span className={`text-4xl font-bold ${textClasses[color as keyof typeof textClasses]}`}>
          {value}
        </span>
      </div>
      <div className="text-white text-base font-medium">{title}</div>
    </div>
  );
}

function AlertCardLarge({ alert }: { alert: any }) {
  const levelColors = {
    HIGH: "bg-red-500",
    MEDIUM: "bg-yellow-500",
    LOW: "bg-blue-500",
  };

  const typeLabels = {
    ACCIDENT: "🚨 事故",
    OVERSPEED: "⚡ 超速",
    OFFLINE: "📴 离线",
    LOW_FUEL: "⛽ 低油",
    LOW_SOC: "🔋 低电",
    STALE: "📡 失联",
  };

  return (
    <div className="bg-gray-900 rounded-lg p-3 border border-gray-700">
      <div className="flex items-start gap-2 mb-2">
        <div className={`px-2 py-1 rounded text-xs font-bold ${levelColors[alert.level]}`}>
          {alert.level}
        </div>
        <div className="text-gray-300 text-xs flex-1">
          {typeLabels[alert.type]} · {new Date(alert.created_at).toLocaleTimeString("zh-CN")}
        </div>
      </div>
      <div className="text-white text-sm mb-1">{alert.message}</div>
      <div className="text-gray-500 text-xs">
        {alert.plate_no} · {alert.city_group}
      </div>
    </div>
  );
}
