"use client";

import { useParams, useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import Link from "next/link";
import {
  useStore,
  selectAlerts,
} from "@/store/useStore";
import { Telemetry } from "@/src/types";

export default function VehicleDetailPage() {
  const params = useParams();
  const router = useRouter();
  const vehicleId = params.id as string;
  const [mounted, setMounted] = useState(false);

  const vehicle = useStore((state) => state.vehicles.get(vehicleId));
  const telemetry = useStore((state) => state.telemetry.get(vehicleId));
  const alerts = useStore((state) =>
    state.alerts.filter(a => a.vehicle_id === vehicleId)
  );
  const addTicket = useStore((state) => state.addTicket);

  // ==================== 状态时间线 ====================

  const [telemetryHistory, setTelemetryHistory] = useState<Telemetry[]>([]);

  useEffect(() => {
    setMounted(true);

    // 模拟最近10条状态历史
    if (telemetry) {
      const history: Telemetry[] = [];
      for (let i = 0; i < 10; i++) {
        const timestamp = new Date(Date.now() - i * 60000).toISOString();
        history.push({
          ...telemetry,
          timestamp,
        });
      }
      setTelemetryHistory(history);
    }
  }, [telemetry]);

  if (!mounted) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-black flex items-center justify-center">
        <div className="text-white">加载中...</div>
      </div>
    );
  }

  if (!vehicle) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-black flex items-center justify-center">
        <div className="text-white">车辆不存在</div>
      </div>
    );
  }

  // ==================== 一键通知客服 ====================

  const handleNotify = () => {
    const ticketId = `T${Date.now()}`;

    addTicket({
      ticket_id: ticketId,
      alert_id: "",
      step: "UNASSIGNED",
      notes: [],
      updated_at: new Date().toISOString(),
    });

    alert("已创建工单并通知客服！");
  };

  // ==================== 返回上一页 ====================

  const handleGoBack = () => {
    router.back();
  };

  // ==================== 状态颜色和文本 ====================

  const statusColor = {
    NORMAL: "bg-green-500",
    WARNING: "bg-yellow-500",
    ACCIDENT: "bg-red-500",
    OFFLINE: "bg-gray-500",
  };

  const statusText = {
    NORMAL: "正常",
    WARNING: "警告",
    ACCIDENT: "事故",
    OFFLINE: "离线",
  };

  // ==================== OBD数据异常检测 ====================

  const isCoolantHigh = telemetry && telemetry.coolant_temp_c > 100;
  const isEngineRpmHigh = telemetry && telemetry.engine_rpm && telemetry.engine_rpm > 5000;
  const isTirePressureLow = telemetry && (
    (telemetry.air_pressure_fl || 0) < 2.2 ||
    (telemetry.air_pressure_fr || 0) < 2.2 ||
    (telemetry.air_pressure_rl || 0) < 2.2 ||
    (telemetry.air_pressure_rr || 0) < 2.2
  );
  const isOilPressureLow = telemetry && telemetry.oil_pressure < 2;

  // ==================== 渲染 ====================

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-black p-6">
      {/* 顶部导航 */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-4">
          <button
            onClick={handleGoBack}
            className="text-gray-400 hover:text-white transition-colors flex items-center gap-1"
          >
            ← 返回
          </button>
          <h1 className="text-2xl font-bold text-white">车辆详情 - {vehicle.plate_no}</h1>
        </div>
        <div className="flex items-center gap-4">
          <Link
            href="/dashboard"
            className="text-gray-400 hover:text-white transition-colors"
          >
            返回Dashboard
          </Link>
          <Link
            href="/screen"
            className="text-gray-400 hover:text-white transition-colors"
          >
            返回大屏
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-6">
        {/* 左侧：基本信息（占1列） */}
        <div className="space-y-6">
          {/* 车辆信息 */}
          <div className="bg-gray-800 rounded-xl border border-gray-700 p-4">
            <h2 className="text-lg font-bold text-white mb-3">基本信息</h2>
            <div className="space-y-2 text-sm">
              <InfoRow label="车牌号" value={vehicle.plate_no} />
              <InfoRow label="品牌型号" value={vehicle.brand_model} />
              <InfoRow label="车辆ID" value={vehicle.vehicle_id} />
              <InfoRow label="区域" value={vehicle.city_group} />
              <InfoRow label="网点POI" value={vehicle.home_poi.name} />
              <InfoRow label="POI区域" value={vehicle.home_poi.area} />
              <div className="flex items-center gap-2">
                <span className="text-gray-400">状态：</span>
                <div className={`w-3 h-3 rounded-full ${statusColor[vehicle.status]}`} />
                <span className="text-white font-semibold">{statusText[vehicle.status]}</span>
              </div>
            </div>
          </div>

          {/* 快速状态概览 */}
          <div className="bg-gray-800 rounded-xl border border-gray-700 p-4">
            <h2 className="text-lg font-bold text-white mb-3">快速状态概览</h2>
            <div className="grid grid-cols-2 gap-3">
              <StatusCard
                label="设备在线"
                value={telemetry?.device_online ? "在线" : "离线"}
                active={telemetry?.device_online || false}
              />
              <StatusCard
                label="点火状态"
                value={telemetry?.ignition ? "已点火" : "未点火"}
                active={telemetry?.ignition || false}
              />
            </div>
          </div>
        </div>

        {/* 中间：OBD仪表盘（占2列） */}
        <div className="col-span-2 space-y-6">
          {/* 发动机系统 */}
          {telemetry && (
            <div className="bg-gray-800 rounded-xl border border-gray-700 p-4">
              <h2 className="text-lg font-bold text-white mb-3">发动机系统</h2>
              <div className="grid grid-cols-2 gap-4">
                {/* 水温表 */}
                <GaugeCard
                  title="水温"
                  value={telemetry.coolant_temp_c || 0}
                  unit="°C"
                  min={60}
                  max={120}
                  normalRange={[80, 105]}
                  isHigh={isCoolantHigh}
                />

                {/* 转速表 */}
                <GaugeCard
                  title="转速"
                  value={telemetry.engine_rpm || 0}
                  unit="RPM"
                  min={800}
                  max={6500}
                  normalRange={[1000, 4000]}
                  isHigh={isEngineRpmHigh}
                />
              </div>
            </div>
          )}

          {/* 轮胎与制动系统 */}
          {telemetry && (
            <div className="bg-gray-800 rounded-xl border border-gray-700 p-4">
              <h2 className="text-lg font-bold text-white mb-3">轮胎与制动系统</h2>
              <div className="space-y-3">
                {/* 胎压 */}
                <TirePressureCard telemetry={telemetry} isLow={isTirePressureLow} />

                {/* 刹车状态 */}
                <BrakeStatusCard telemetry={telemetry} />

                {/* 节气门 */}
                <ProgressBarCard
                  title="节气门开度"
                  value={telemetry.throttle_position || 0}
                  unit="%"
                  min={0}
                  max={100}
                />
              </div>
            </div>
          )}

          {/* 电气与燃油系统 */}
          {telemetry && (
            <div className="bg-gray-800 rounded-xl border border-gray-700 p-4">
              <h2 className="text-lg font-bold text-white mb-3">电气与燃油系统</h2>
              <div className="space-y-3">
                {/* 电瓶电压 */}
                <GaugeCard
                  title="电瓶电压"
                  value={telemetry.battery_v || 0}
                  unit="V"
                  min={11}
                  max={15}
                  normalRange={[12, 14]}
                />

                {/* 瞬时油耗 */}
                {telemetry.fuel_consumption !== null && (
                  <ValueCard
                    title="瞬时油耗"
                    value={telemetry.fuel_consumption}
                    unit="L/100km"
                  />
                )}

                {/* 油量/电量 */}
                {telemetry.fuel_percent !== null && (
                  <ValueCard
                    title="燃油剩余"
                    value={telemetry.fuel_percent}
                    unit="%"
                  />
                )}
                {telemetry.soc_percent !== null && (
                  <ValueCard
                    title="电量剩余"
                    value={telemetry.soc_percent}
                    unit="%"
                  />
                )}
              </div>
            </div>
          )}
        </div>

        {/* 右侧：详细数据（占1列） */}
        <div className="space-y-6">
          {/* OBD详细数据 */}
          {telemetry && (
            <div className="bg-gray-800 rounded-xl border border-gray-700 p-4">
              <h2 className="text-lg font-bold text-white mb-3">OBD详细数据</h2>
              <div className="space-y-3 text-sm">
                <InfoRow label="机油压力" value={`${telemetry.oil_pressure?.toFixed(2) || "-"} bar`} />
                <InfoRow label="机油寿命" value={`${telemetry.oil_life?.toFixed(1) || "-"} %`} />
                <InfoRow label="里程表读数" value={`${telemetry.odometer?.toFixed(1) || "-"} km`} />
                <InfoRow label="累计里程" value={`${telemetry.mileage_km.toFixed(2)} km`} />
                <InfoRow label="最后更新" value={new Date(telemetry.timestamp).toLocaleString("zh-CN")} />
              </div>
            </div>
          )}

          {/* GPS位置 */}
          {telemetry && (
            <div className="bg-gray-800 rounded-xl border border-gray-700 p-4">
              <h2 className="text-lg font-bold text-white mb-3">GPS位置</h2>
              <div className="space-y-2 text-sm">
                <InfoRow label="纬度" value={telemetry.gps.lat.toFixed(6)} />
                <InfoRow label="经度" value={telemetry.gps.lng.toFixed(6)} />
                <InfoRow label="地址" value={telemetry.gps.address} />
              </div>
            </div>
          )}

          {/* 历史趋势图表 */}
          {telemetry && (
            <div className="bg-gray-800 rounded-xl border border-gray-700 p-4">
              <h2 className="text-lg font-bold text-white mb-3">近期趋势</h2>
              <TrendChart telemetryHistory={telemetryHistory} />
            </div>
          )}

          {/* 操作 */}
          <div className="bg-gray-800 rounded-xl border border-gray-700 p-4">
            <h2 className="text-lg font-bold text-white mb-3">操作</h2>
            <div className="space-y-3">
              <button
                onClick={handleNotify}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3 px-4 rounded-lg transition-colors font-medium flex items-center justify-center gap-2"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2v3a2 2 0 012 2H5a2 2 0 012-2H4a2 2 0 002V13a2 2 0 002 2H5a2 2 0 012 2v3a2 2 0 012-2H13a2 2 0 012-2v-3a2 2 0 012-2h-3.03a2 2 0 012-2V4.5a2 2 0 002-2H15c2 2 0 012-2V17a2 2 0 012-2v3a2 2 0 012 2H17.5a2 2 0 012-2H19a2 2 0 012-2z" />
                </svg>
                一键通知客服
              </button>
              <Link
                href="/alerts"
                className="w-full bg-gray-600 hover:bg-gray-700 text-white py-3 px-4 rounded-lg transition-colors font-medium flex items-center justify-center gap-2"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 018-12-2V9a2 2 0 012 2v3a2 2 0 002-2H5a2 2 0 012 2v4a2 2 0 002 2H9a2 2 0 002 2V19a2 2 0 002-2h-3.03a2 2 0 012-2v3a2 2 0 012 2H17a2 2 0 012-2v-3a2 2 0 012-2H19a2 2 0 012 2z" />
                </svg>
                查看告警中心
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* 关联告警 */}
      {alerts.length > 0 && (
        <div className="mt-6 bg-gray-800 rounded-xl border border-gray-700 p-6">
          <h2 className="text-xl font-bold text-white mb-4">关联告警</h2>
          <div className="space-y-2 max-h-[300px] overflow-y-auto">
            {alerts.map(alert => (
              <div key={alert.alert_id} className="bg-gray-900 rounded-lg p-3 border border-gray-700">
                <div className="flex items-start gap-2 mb-2">
                  <span className="text-gray-400 text-xs">
                    {new Date(alert.created_at).toLocaleString("zh-CN")}
                  </span>
                  <div className={`px-2 py-1 rounded text-xs font-bold ${
                    alert.level === "HIGH" ? "bg-red-500" :
                    alert.level === "MEDIUM" ? "bg-yellow-500" :
                    "bg-blue-500"
                  }`}>
                    {alert.level}
                  </div>
                </div>
                <div className="text-white text-sm mb-1">{alert.message}</div>
                <div className="text-gray-500 text-xs">
                  状态：{alert.handled_status} · 处理人：{alert.assignee || "未分配"}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ==================== 子组件 ====================

function InfoRow({ label, value, alert = false }: { label: string; value: string | number; alert?: boolean }) {
  return (
    <div>
      <span className="text-gray-400">{label}：</span>
      <span className={`text-white ${alert ? "text-red-400" : ""}`}>
        {value}
      </span>
    </div>
  );
}

function StatusCard({ label, value, active }: { label: string; value: string; active: boolean }) {
  return (
    <div className={`p-3 rounded-lg border border-gray-700 ${active ? "bg-green-500/20" : "bg-gray-900"}`}>
      <div className="text-gray-400 text-xs mb-1">{label}</div>
      <div className={`text-lg font-bold ${active ? "text-green-400" : "text-white"}`}>
        {value}
      </div>
    </div>
  );
}

function GaugeCard({ title, value, unit, min, max, normalRange, isHigh }: {
  title: string;
  value: number;
  unit: string;
  min: number;
  max: number;
  normalRange: [number, number];
  isHigh: boolean;
}) {
  const percentage = ((value - min) / (max - min)) * 100;

  const isLow = value < normalRange[0];
  const isNormal = value >= normalRange[0] && value <= normalRange[1];

  let barColor = "bg-green-500";
  if (isHigh) barColor = "bg-red-500";
  else if (isLow) barColor = "bg-yellow-500";
  else if (isNormal) barColor = "bg-green-500";

  return (
    <div className={`p-3 rounded-lg border border-gray-700 ${isHigh ? "border-red-500" : ""}`}>
      <div className="flex justify-between items-center mb-2">
        <span className="text-gray-400 text-xs">{title}</span>
        <span className={`text-xl font-bold ${isHigh ? "text-red-400" : "text-white"}`}>
          {value.toFixed(1)}
        </span>
        <span className="text-gray-400 text-xs">{unit}</span>
      </div>
      {/* 进度条 */}
      <div className="w-full bg-gray-700 rounded-full h-2">
        <div
          className={`h-2 rounded-full transition-all ${barColor}`}
          style={{ width: `${Math.min(100, Math.max(0, percentage))}%` }}
        />
      </div>
      {/* 正常范围标记 */}
      <div className="flex justify-between text-xs text-gray-500 mt-1">
        <span>正常：{normalRange[0]}-{normalRange[1]}{unit}</span>
        <span className={isHigh ? "text-red-400" : isLow ? "text-yellow-400" : "text-gray-400"}>
          {isHigh ? "高温！" : isLow ? "偏低" : "正常"}
        </span>
      </div>
    </div>
  );
}

function TirePressureCard({ telemetry, isLow }: { telemetry: Telemetry; isLow: boolean }) {
  return (
    <div className="grid grid-cols-4 gap-3">
      <TireInfo label="前左" pressure={telemetry.air_pressure_fl || 0} isLow={isLow} />
      <TireInfo label="前右" pressure={telemetry.air_pressure_fr || 0} isLow={isLow} />
      <TireInfo label="后左" pressure={telemetry.air_pressure_rl || 0} isLow={isLow} />
      <TireInfo label="后右" pressure={telemetry.air_pressure_rr || 0} isLow={isLow} />
    </div>
  );
}

function TireInfo({ label, pressure, isLow }: { label: string; pressure: number; isLow: boolean }) {
  return (
    <div className={`p-3 rounded-lg border ${isLow ? "border-yellow-500" : "border-gray-700"}`}>
      <div className="text-gray-400 text-xs mb-2">{label}</div>
      <div className={`text-lg font-bold ${isLow ? "text-yellow-400" : "text-white"}`}>
        {pressure.toFixed(2)} bar
      </div>
    </div>
  );
}

function BrakeStatusCard({ telemetry }: { telemetry: Telemetry }) {
  return (
    <div className="space-y-3">
      <div className="flex justify-between items-center">
        <span className="text-gray-400">前刹车</span>
        <div className="flex gap-2">
          <BrakeIndicator label="左" active={telemetry.brake_fl || false} />
          <BrakeIndicator label="右" active={telemetry.brake_fr || false} />
        </div>
      </div>
      <div className="flex justify-between items-center">
        <span className="text-gray-400">后刹车</span>
        <div className="flex gap-2">
          <BrakeIndicator label="左" active={telemetry.brake_rl || false} />
          <BrakeIndicator label="右" active={telemetry.brake_rr || false} />
        </div>
      </div>
      <div className="flex justify-between items-center">
        <span className="text-gray-400">手刹</span>
        <div className="px-3 py-1 rounded text-sm font-semibold text-white">
          {telemetry.parking_brake ? "拉起" : "松开"}
        </div>
      </div>
      <div className="flex justify-between items-center">
        <span className="text-gray-400">刹车压力</span>
        <div className="text-lg font-bold text-white">
          {telemetry.brake_pressure?.toFixed(1) || "-"} bar
        </div>
      </div>
    </div>
  );
}

function BrakeIndicator({ label, active }: { label: string; active: boolean }) {
  return (
    <div className={`px-3 py-1 rounded text-xs ${active ? "bg-green-500 text-white" : "bg-gray-700 text-gray-400"}`}>
      {label}
    </div>
  );
}

function ProgressBarCard({ title, value, unit, min, max }: {
  title: string;
  value: number;
  unit: string;
  min: number;
  max: number;
}) {
  const percentage = ((value - min) / (max - min)) * 100;

  return (
    <div className="p-3 rounded-lg border border-gray-700">
      <div className="flex justify-between items-center mb-2">
        <span className="text-gray-400 text-xs">{title}</span>
        <span className="text-white text-lg font-bold">
          {value.toFixed(1)} {unit}
        </span>
      </div>
      <div className="w-full bg-gray-700 rounded-full h-2">
        <div
          className="h-2 rounded-full bg-blue-500 transition-all"
          style={{ width: `${Math.min(100, Math.max(0, percentage))}%` }}
        />
      </div>
    </div>
  );
}

function ValueCard({ title, value, unit }: { title: string; value: number; unit: string }) {
  return (
    <div className="p-3 rounded-lg border border-gray-700">
      <div className="flex justify-between items-center">
        <span className="text-gray-400 text-xs">{title}</span>
        <span className="text-white text-lg font-bold">
          {value} {unit}
        </span>
      </div>
    </div>
  );
}

function TrendChart({ telemetryHistory }: { telemetryHistory: Telemetry[] }) {
  return (
    <div className="h-[200px]">
      {/* 速度趋势 */}
      <div className="mb-4">
        <h3 className="text-sm font-semibold text-white mb-2">速度趋势</h3>
        <svg className="w-full h-32" viewBox="0 0 100 50" preserveAspectRatio="none">
          <defs>
            <linearGradient id="speedGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#22c55e" />
              <stop offset="100%" stopColor="#0ea5e9" />
            </linearGradient>
          </defs>
          <polyline
            fill="url(#speedGradient)"
            points={telemetryHistory.map((item, i) => {
              const x = (i / (telemetryHistory.length - 1)) * 100;
              const y = 50 - (item.speed_kmh / 150) * 50;
              return `${x},${y}`;
            }).join(" ")}
            fill="none"
            strokeWidth="2"
            stroke="#22c55e"
          />
        </svg>
        <div className="text-xs text-gray-400 text-center mt-2">最近10次刷新</div>
      </div>

      {/* 水温趋势 */}
      {telemetryHistory[0].coolant_temp_c && (
        <div className="mb-4">
          <h3 className="text-sm font-semibold text-white mb-2">水温趋势</h3>
          <svg className="w-full h-32" viewBox="0 0 100 50" preserveAspectRatio="none">
            <defs>
              <linearGradient id="tempGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#22c55e" />
                <stop offset="100%" stopColor="#ff6b6b" />
              </linearGradient>
            </defs>
            <polyline
              fill="url(#tempGradient)"
              points={telemetryHistory.map((item, i) => {
                const x = (i / (telemetryHistory.length - 1)) * 100;
                const y = 50 - ((item.coolant_temp_c || 80) - 60) / 60 * 50;
                return `${x},${y}`;
              }).join(" ")}
              fill="none"
              strokeWidth="2"
              stroke="#22c55e"
            />
          </svg>
          <div className="text-xs text-gray-400 text-center mt-2">最近10次刷新</div>
        </div>
      )}

      {/* 转速趋势 */}
      {telemetryHistory[0].engine_rpm && (
        <div>
          <h3 className="text-sm font-semibold text-white mb-2">转速趋势</h3>
          <svg className="w-full h-32" viewBox="0 0 100 50" preserveAspectRatio="none">
            <defs>
              <linearGradient id="rpmGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#22c55e" />
                <stop offset="100%" stopColor="#7c3aed" />
              </linearGradient>
            </defs>
            <polyline
              fill="url(#rpmGradient)"
              points={telemetryHistory.map((item, i) => {
                const x = (i / (telemetryHistory.length - 1)) * 100;
                const y = 50 - ((item.engine_rpm || 1000) / 6000) * 50;
                return `${x},${y}`;
              }).join(" ")}
              fill="none"
              strokeWidth="2"
              stroke="#22c55e"
            />
          </svg>
          <div className="text-xs text-gray-400 text-center mt-2">最近10次刷新</div>
        </div>
      )}
    </div>
  );
}
