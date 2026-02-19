"use client";

import { useParams, useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import Link from "next/link";
import {
  useStore,
  selectAlerts,
} from "@/store/useStore";
import { TicketStep, AlertLevel, AlertType } from "@/src/types";

export default function AlertDetailPage() {
  const params = useParams();
  const router = useRouter();
  const alertId = params.id as string;
  const [mounted, setMounted] = useState(false);
  const [noteText, setNoteText] = useState("");
  const [assignee, setAssignee] = useState("");

  const alert = useStore((state) => state.alerts.find(a => a.alert_id === alertId));
  const ticket = useStore((state) =>
    state.tickets.get(state.alerts.find(a => a.alert_id === alertId)?.ticket_id || "")
  );
  const updateTicketStep = useStore((state) => state.updateTicketStep);
  const updateAlertStatus = useStore((state) => state.updateAlertStatus);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-black flex items-center justify-center">
        <div className="text-white">加载中...</div>
      </div>
    );
  }

  if (!alert) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-black flex items-center justify-center">
        <div className="text-white">告警不存在</div>
      </div>
    );
  }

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

  const levelLabels: Record<AlertLevel, string> = {
    HIGH: "高",
    MEDIUM: "中",
    LOW: "低",
  };

  const stepLabels: Record<TicketStep, string> = {
    UNASSIGNED: "未分配",
    NOTIFIED: "已通知",
    CONTACTED: "已联系",
    RESOLVED: "已解决",
  };

  const stepColors: Record<TicketStep, string> = {
    UNASSIGNED: "bg-gray-600",
    NOTIFIED: "bg-blue-600",
    CONTACTED: "bg-yellow-600",
    RESOLVED: "bg-green-600",
  };

  // ==================== 工单流转 ====================

  const handleStepChange = (newStep: TicketStep) => {
    if (!ticket) {
      // 创建工单
      const newTicketId = `T${Date.now()}`;
      updateAlertStatus(alertId, newStep, assignee);
      updateTicketStep(newTicketId, newStep, `创建工单，分配给${assignee || "未指定"}`, "系统");
    } else {
      // 更新工单
      updateTicketStep(ticket.ticket_id, newStep, noteText || `更新状态为${stepLabels[newStep]}`, assignee || "操作人");
      setNoteText("");
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-black p-6">
      {/* 顶部导航 */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-4">
          <Link
            href="/alerts"
            className="text-gray-400 hover:text-white transition-colors"
          >
            ← 返回列表
          </Link>
          <h1 className="text-2xl font-bold text-white">告警详情</h1>
        </div>
        <Link
          href="/dashboard"
          className="text-gray-400 hover:text-white transition-colors"
        >
          返回Dashboard
        </Link>
      </div>

      <div className="grid grid-cols-3 gap-6">
        {/* 左侧：告警信息和工单流转 */}
        <div className="col-span-2 space-y-6">
          {/* 告警信息 */}
          <div className="bg-gray-800 rounded-xl border border-gray-700 p-6">
            <h2 className="text-xl font-bold text-white mb-4">告警信息</h2>
            <div className="grid grid-cols-2 gap-4">
              <div className="flex items-center gap-2">
                <span className="text-gray-400">级别：</span>
                <div className={`px-3 py-1 rounded ${levelColors[alert.level]}`}>
                  <span className="text-white font-semibold">{levelLabels[alert.level]}</span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-gray-400">类型：</span>
                <span className="text-white font-semibold">{typeLabels[alert.type]}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-gray-400">车牌号：</span>
                <span className="text-white font-semibold">{alert.plate_no}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-gray-400">区域：</span>
                <span className="text-white">{alert.city_group}</span>
              </div>
              <div className="col-span-2">
                <span className="text-gray-400">告警信息：</span>
                <p className="text-white mt-1">{alert.message}</p>
              </div>
              <div>
                <span className="text-gray-400">创建时间：</span>
                <span className="text-white">{new Date(alert.created_at).toLocaleString("zh-CN")}</span>
              </div>
              <div>
                <span className="text-gray-400">处理状态：</span>
                <span className="text-white">{alert.handled_status}</span>
              </div>
              {alert.assignee && (
                <div>
                  <span className="text-gray-400">处理人：</span>
                  <span className="text-white">{alert.assignee}</span>
                </div>
              )}
            </div>
          </div>

          {/* 工单流转 */}
          {ticket && (
            <div className="bg-gray-800 rounded-xl border border-gray-700 p-6">
              <h2 className="text-xl font-bold text-white mb-4">工单流转</h2>
              <div className="space-y-4">
                {/* 当前步骤 */}
                <div>
                  <span className="text-gray-400">当前步骤：</span>
                  <div className={`inline-block px-4 py-2 rounded-lg ${stepColors[ticket.step]} mt-2`}>
                    <span className="text-white font-semibold">{stepLabels[ticket.step]}</span>
                  </div>
                </div>

                {/* 步骤流转 */}
                <div className="grid grid-cols-4 gap-3">
                  <StepButton
                    step="UNASSIGNED"
                    label="未分配"
                    currentStep={ticket.step}
                    onClick={() => handleStepChange("UNASSIGNED")}
                  />
                  <StepButton
                    step="NOTIFIED"
                    label="已通知"
                    currentStep={ticket.step}
                    onClick={() => handleStepChange("NOTIFIED")}
                  />
                  <StepButton
                    step="CONTACTED"
                    label="已联系"
                    currentStep={ticket.step}
                    onClick={() => handleStepChange("CONTACTED")}
                  />
                  <StepButton
                    step="RESOLVED"
                    label="已解决"
                    currentStep={ticket.step}
                    onClick={() => handleStepChange("RESOLVED")}
                  />
                </div>

                {/* 添加备注 */}
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">添加备注</label>
                  <textarea
                    value={noteText}
                    onChange={(e) => setNoteText(e.target.value)}
                    placeholder="输入备注信息..."
                    rows={3}
                    className="w-full px-4 py-3 bg-gray-900 border border-gray-600 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                  />
                </div>

                {/* 分配人 */}
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">分配给</label>
                  <input
                    type="text"
                    value={assignee}
                    onChange={(e) => setAssignee(e.target.value)}
                    placeholder="输入处理人姓名"
                    className="w-full px-4 py-3 bg-gray-900 border border-gray-600 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                {/* 历史备注 */}
                {ticket.notes.length > 0 && (
                  <div>
                    <h3 className="text-lg font-semibold text-white mb-2">历史备注</h3>
                    <div className="space-y-2 max-h-[300px] overflow-y-auto">
                      {ticket.notes.map((note, index) => (
                        <div key={index} className="bg-gray-900 rounded-lg p-3 border border-gray-700">
                          <div className="flex justify-between items-center mb-1">
                            <span className="text-gray-300 text-sm">
                              {new Date(note.at).toLocaleString("zh-CN")}
                            </span>
                            <span className="text-gray-400 text-xs">{note.by}</span>
                          </div>
                          <p className="text-white text-sm">{note.text}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {!ticket && (
            <div className="bg-gray-800 rounded-xl border border-gray-700 p-6">
              <h2 className="text-xl font-bold text-white mb-4">工单操作</h2>
              <div className="space-y-3">
                <button
                  onClick={() => handleStepChange("UNASSIGNED")}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3 px-4 rounded-lg transition-colors font-medium"
                >
                  创建工单
                </button>
              </div>
            </div>
          )}
        </div>

        {/* 右侧：车辆信息和操作 */}
        <div className="space-y-6">
          <div className="bg-gray-800 rounded-xl border border-gray-700 p-6">
            <h2 className="text-xl font-bold text-white mb-4">关联车辆</h2>
            <div className="space-y-2">
              <InfoRow label="车牌号" value={alert.plate_no} />
              <InfoRow label="车辆ID" value={alert.vehicle_id} />
              <InfoRow label="区域" value={alert.city_group} />
              <Link
                href={`/vehicles/${alert.vehicle_id}`}
                className="block w-full bg-gray-600 hover:bg-gray-700 text-white py-3 px-4 rounded-lg transition-colors font-medium text-center mt-4"
              >
                查看车辆详情
              </Link>
            </div>
          </div>

          <Link
            href="/vehicles"
            className="block bg-gray-800 rounded-xl border border-gray-700 p-4 text-center text-gray-400 hover:text-white transition-colors"
          >
            查看车辆列表
          </Link>
        </div>
      </div>
    </div>
  );
}

// ==================== 子组件 ====================

function InfoRow({ label, value }: { label: string; value: string | number }) {
  return (
    <div>
      <span className="text-gray-400">{label}：</span>
      <span className="text-white">{value}</span>
    </div>
  );
}

function StepButton({
  step,
  label,
  currentStep,
  onClick
}: {
  step: TicketStep;
  label: string;
  currentStep: TicketStep;
  onClick: () => void;
}) {
  const stepColors: Record<TicketStep, string> = {
    UNASSIGNED: "bg-gray-600",
    NOTIFIED: "bg-blue-600",
    CONTACTED: "bg-yellow-600",
    RESOLVED: "bg-green-600",
  };

  const isActive = step === currentStep;

  return (
    <button
      onClick={onClick}
      disabled={isActive}
      className={`py-2 px-3 rounded-lg transition-colors font-medium ${
        isActive
          ? `${stepColors[step]} text-white`
          : "bg-gray-700 text-gray-300 hover:bg-gray-600 hover:text-white"
      }`}
    >
      {label}
    </button>
  );
}
