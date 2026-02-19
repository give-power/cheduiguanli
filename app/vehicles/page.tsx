"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  selectVehicles,
  selectAlerts,
  useStore,
} from "@/store/useStore";
import { VehicleStatus, CityGroup } from "@/src/types";

export default function VehiclesPage() {
  const [mounted, setMounted] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<VehicleStatus | "ALL">("ALL");
  const [cityFilter, setCityFilter] = useState<CityGroup | "ALL">("ALL");
  const [onlineFilter, setOnlineFilter] = useState<"ALL" | "ONLINE" | "OFFLINE">("ALL");

  const vehicles = useStore(selectVehicles);

  useEffect(() => {
    setMounted(true);
  }, []);

  // ==================== 筛选逻辑 ====================

  const filteredVehicles = vehicles.filter(vehicle => {
    // 状态筛选
    if (statusFilter !== "ALL" && vehicle.status !== statusFilter) {
      return false;
    }

    // 区域筛选
    if (cityFilter !== "ALL" && vehicle.city_group !== cityFilter) {
      return false;
    }

    // 在线筛选
    const telemetry = useStore.getState().telemetry.get(vehicle.vehicle_id);
    if (onlineFilter === "ONLINE" && (!telemetry || !telemetry.device_online)) {
      return false;
    }
    if (onlineFilter === "OFFLINE" && telemetry && telemetry.device_online) {
      return false;
    }

    // 搜索
    if (searchQuery && !vehicle.plate_no.toLowerCase().includes(searchQuery.toLowerCase())) {
      return false;
    }

    return true;
  });

  // ==================== 状态颜色 ====================

  const getStatusColor = (status: VehicleStatus) => {
    const colors = {
      NORMAL: "bg-green-500",
      WARNING: "bg-yellow-500",
      ACCIDENT: "bg-red-500",
      OFFLINE: "bg-gray-500",
    };
    return colors[status];
  };

  const getStatusText = (status: VehicleStatus) => {
    const texts = {
      NORMAL: "正常",
      WARNING: "警告",
      ACCIDENT: "事故",
      OFFLINE: "离线",
    };
    return texts[status];
  };

  if (!mounted) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-black flex items-center justify-center">
        <div className="text-white">加载中...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-black p-6">
      {/* 顶部导航 */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-4">
          <Link
            href="/dashboard"
            className="text-gray-400 hover:text-white transition-colors"
          >
            ← 返回Dashboard
          </Link>
          <h1 className="text-2xl font-bold text-white">车辆列表</h1>
        </div>
        <div className="text-gray-400">
          共 {filteredVehicles.length} 辆车
        </div>
      </div>

      {/* 筛选栏 */}
      <div className="bg-gray-800 rounded-xl border border-gray-700 p-4 mb-6">
        <div className="grid grid-cols-4 gap-4">
          {/* 搜索 */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">搜索车牌</label>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="输入车牌号"
              className="w-full px-4 py-2 bg-gray-900 border border-gray-600 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* 状态筛选 */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">状态</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as VehicleStatus | "ALL")}
              className="w-full px-4 py-2 bg-gray-900 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="ALL">全部</option>
              <option value="NORMAL">正常</option>
              <option value="WARNING">警告</option>
              <option value="ACCIDENT">事故</option>
              <option value="OFFLINE">离线</option>
            </select>
          </div>

          {/* 区域筛选 */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">区域</label>
            <select
              value={cityFilter}
              onChange={(e) => setCityFilter(e.target.value as CityGroup | "ALL")}
              className="w-full px-4 py-2 bg-gray-900 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="ALL">全部</option>
              <option value="厦门岛内">厦门岛内</option>
              <option value="厦门岛外">厦门岛外</option>
              <option value="泉州周边">泉州周边</option>
            </select>
          </div>

          {/* 在线筛选 */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">在线状态</label>
            <select
              value={onlineFilter}
              onChange={(e) => setOnlineFilter(e.target.value as "ALL" | "ONLINE" | "OFFLINE")}
              className="w-full px-4 py-2 bg-gray-900 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="ALL">全部</option>
              <option value="ONLINE">在线</option>
              <option value="OFFLINE">离线</option>
            </select>
          </div>
        </div>
      </div>

      {/* 车辆列表 */}
      <div className="bg-gray-800 rounded-xl border border-gray-700 overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-900">
            <tr>
              <th className="px-6 py-4 text-left text-sm font-semibold text-gray-300">车牌号</th>
              <th className="px-6 py-4 text-left text-sm font-semibold text-gray-300">品牌型号</th>
              <th className="px-6 py-4 text-left text-sm font-semibold text-gray-300">区域</th>
              <th className="px-6 py-4 text-left text-sm font-semibold text-gray-300">状态</th>
              <th className="px-6 py-4 text-left text-sm font-semibold text-gray-300">速度</th>
              <th className="px-6 py-4 text-left text-sm font-semibold text-gray-300">操作</th>
            </tr>
          </thead>
          <tbody>
            {filteredVehicles.map(vehicle => {
              const telemetry = useStore.getState().telemetry.get(vehicle.vehicle_id);
              return (
                <tr key={vehicle.vehicle_id} className="border-t border-gray-700 hover:bg-gray-700/50 transition-colors">
                  <td className="px-6 py-4 text-white font-medium">{vehicle.plate_no}</td>
                  <td className="px-6 py-4 text-gray-300">{vehicle.brand_model}</td>
                  <td className="px-6 py-4 text-gray-300">{vehicle.city_group}</td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <div className={`w-2 h-2 rounded-full ${getStatusColor(vehicle.status)}`} />
                      <span className="text-gray-300">{getStatusText(vehicle.status)}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-gray-300">
                    {telemetry ? `${telemetry.speed_kmh} km/h` : "-"}
                  </td>
                  <td className="px-6 py-4">
                    <Link
                      href={`/vehicles/${vehicle.vehicle_id}`}
                      className="text-blue-400 hover:text-blue-300 font-medium transition-colors"
                    >
                      查看详情
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
