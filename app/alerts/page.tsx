"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  selectAlerts,
  useStore,
} from "@/store/useStore";
import { AlertType, AlertLevel, AlertStatus } from "@/src/types";

export default function AlertsPage() {
  const [mounted, setMounted] = useState(false);
  const [typeFilter, setTypeFilter] = useState<AlertType | "ALL">("ALL");
  const [levelFilter, setLevelFilter] = useState<AlertLevel | "ALL">("ALL");
  const [statusFilter, setStatusFilter] = useState<AlertStatus | "ALL">("ALL");

  const alerts = useStore(selectAlerts);

  useEffect(() => {
    setMounted(true);
  }, []);

  // ==================== 筛选逻辑 ====================

  const filteredAlerts = alerts.filter(alert => {
    if (typeFilter !== "ALL" && alert.type !== typeFilter) {
      return false;
    }
    if (levelFilter !== "ALL" && alert.level !== levelFilter) {
      return false;
    }
    if (statusFilter !== "ALL" && alert.handled_status !== statusFilter) {
      return false;
    }
    return true;
  });

  // ==================== 类型映射 ====================

  const typeLabels: Record<AlertType, string> = {
    ACCIDENT: "事故",
    OVERSPEED: "超速",
    OFFLINE: "离线",
    LOW_FUEL: "低油",
    LOW_SOC: "低电",
    STALE: "失联",
  };

  const levelColors: Record<AlertLevel, string> = {
    HIGH: "bg-red-500",
    MEDIUM: "bg-yellow-500",
    LOW: "bg-blue-500",
  };

  const statusLabels: Record<AlertStatus, string> = {
    UNASSIGNED: "未分配",
    ASSIGNED: "已分配",
    IN_PROGRESS: "处理中",
    DONE: "已完成",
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
          <h1 className="text-2xl font-bold text-white">告警中心</h1>
        </div>
        <div className="text-gray-400">
          共 {filteredAlerts.length} 条告警
        </div>
      </div>

      {/* 筛选栏 */}
      <div className="bg-gray-800 rounded-xl border border-gray-700 p-4 mb-6">
        <div className="grid grid-cols-3 gap-4">
          {/* 类型筛选 */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">告警类型</label>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as AlertType | "ALL")}
              className="w-full px-4 py-2 bg-gray-900 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="ALL">全部</option>
              <option value="ACCIDENT">事故</option>
              <option value="OVERSPEED">超速</option>
              <option value="OFFLINE">离线</option>
              <option value="LOW_FUEL">低油</option>
              <option value="LOW_SOC">低电</option>
              <option value="STALE">失联</option>
            </select>
          </div>

          {/* 级别筛选 */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">告警级别</label>
            <select
              value={levelFilter}
              onChange={(e) => setLevelFilter(e.target.value as AlertLevel | "ALL")}
              className="w-full px-4 py-2 bg-gray-900 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="ALL">全部</option>
              <option value="HIGH">高</option>
              <option value="MEDIUM">中</option>
              <option value="LOW">低</option>
            </select>
          </div>

          {/* 状态筛选 */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">处理状态</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as AlertStatus | "ALL")}
              className="w-full px-4 py-2 bg-gray-900 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="ALL">全部</option>
              <option value="UNASSIGNED">未分配</option>
              <option value="ASSIGNED">已分配</option>
              <option value="IN_PROGRESS">处理中</option>
              <option value="DONE">已完成</option>
            </select>
          </div>
        </div>
      </div>

      {/* 告警表格 */}
      <div className="bg-gray-800 rounded-xl border border-gray-700 overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-900">
            <tr>
              <th className="px-6 py-4 text-left text-sm font-semibold text-gray-300">级别</th>
              <th className="px-6 py-4 text-left text-sm font-semibold text-gray-300">类型</th>
              <th className="px-6 py-4 text-left text-sm font-semibold text-gray-300">车牌号</th>
              <th className="px-6 py-4 text-left text-sm font-semibold text-gray-300">区域</th>
              <th className="px-6 py-4 text-left text-sm font-semibold text-gray-300">告警信息</th>
              <th className="px-6 py-4 text-left text-sm font-semibold text-gray-300">状态</th>
              <th className="px-6 py-4 text-left text-sm font-semibold text-gray-300">时间</th>
              <th className="px-6 py-4 text-left text-sm font-semibold text-gray-300">操作</th>
            </tr>
          </thead>
          <tbody>
            {filteredAlerts.map(alert => (
              <tr key={alert.alert_id} className="border-t border-gray-700 hover:bg-gray-700/50 transition-colors">
                <td className="px-6 py-4">
                  <div className={`w-6 h-6 rounded-full ${levelColors[alert.level]}`}></div>
                </td>
                <td className="px-6 py-4 text-gray-300">{typeLabels[alert.type]}</td>
                <td className="px-6 py-4 text-white font-medium">{alert.plate_no}</td>
                <td className="px-6 py-4 text-gray-300">{alert.city_group}</td>
                <td className="px-6 py-4 text-white max-w-xs truncate">{alert.message}</td>
                <td className="px-6 py-4">
                  <span className="text-gray-300">{statusLabels[alert.handled_status]}</span>
                </td>
                <td className="px-6 py-4 text-gray-400 text-sm">
                  {new Date(alert.created_at).toLocaleString("zh-CN")}
                </td>
                <td className="px-6 py-4">
                  <Link
                    href={`/alerts/${alert.alert_id}`}
                    className="text-blue-400 hover:text-blue-300 font-medium transition-colors"
                  >
                    查看详情
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
