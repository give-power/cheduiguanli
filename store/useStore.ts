import { create } from "zustand";
import { StoreState, Vehicle, Telemetry, Alert, Ticket } from "@/src/types";

// ==================== 初始化数据 ====================

import { generateVehicles, generateAllInitialTelemetry } from "@/mock/generator";
import { initOfflineTrackers, REFRESH_INTERVAL_MS } from "@/mock/stream";
import { initOverspeedTrackers } from "@/utils/alertRules";

// 生成100辆车
const vehicles = generateVehicles(100);

// 生成初始遥测数据
const telemetryMap = generateAllInitialTelemetry(vehicles);

// 初始化离线跟踪器
initOfflineTrackers(vehicles.map(v => v.vehicle_id));

// 初始化超速跟踪器
initOverspeedTrackers(vehicles.map(v => v.vehicle_id));

// ==================== Store ====================

export const useStore = create<StoreState>((set, get) => ({
  // ==================== State ====================

  vehicles: new Map(vehicles.map(v => [v.vehicle_id, v])),
  telemetry: telemetryMap,
  alerts: [],
  tickets: new Map(),

  // ==================== Actions ====================

  setVehicles: (vehicles: Vehicle[]) => {
    set({
      vehicles: new Map(vehicles.map(v => [v.vehicle_id, v])),
    });
  },

  setTelemetry: (telemetry: Telemetry) => {
    const state = get();

    // 更新遥测数据
    const newTelemetry = new Map(state.telemetry);
    newTelemetry.set(telemetry.vehicle_id, telemetry);

    // 更新车辆状态
    const vehicle = state.vehicles.get(telemetry.vehicle_id);
    if (vehicle) {
      // 这里需要导入calculateVehicleStatus，避免循环引用，暂时简化
      let status: "NORMAL" | "WARNING" | "ACCIDENT" | "OFFLINE";

      if (!telemetry.device_online) {
        status = "OFFLINE";
      } else if (telemetry.collision_detected) {
        status = "ACCIDENT";
      } else if (
        (telemetry.fuel_percent !== null && telemetry.fuel_percent < 15) ||
        (telemetry.soc_percent !== null && telemetry.soc_percent < 15) ||
        telemetry.speed_kmh > 120 ||
        (Date.now() - new Date(telemetry.timestamp).getTime() > 300000)
      ) {
        status = "WARNING";
      } else {
        status = "NORMAL";
      }

      const newVehicles = new Map(state.vehicles);
      newVehicles.set(telemetry.vehicle_id, {
        ...vehicle,
        status,
      });

      set({
        telemetry: newTelemetry,
        vehicles: newVehicles,
      });
    } else {
      set({
        telemetry: newTelemetry,
      });
    }
  },

  addAlert: (alert: Alert) => {
    const state = get();

    // 只保留最新20条
    const newAlerts = [alert, ...state.alerts].slice(0, 20);

    set({
      alerts: newAlerts,
    });
  },

  updateAlertStatus: (alertId: string, newStatus: "UNASSIGNED" | "ASSIGNED" | "IN_PROGRESS" | "DONE", assignee?: string) => {
    const state = get();

    const newAlerts = state.alerts.map(alert =>
      alert.alert_id === alertId
        ? { ...alert, handled_status: newStatus, assignee: assignee || alert.assignee }
        : alert
    );

    set({
      alerts: newAlerts,
    });
  },

  addTicket: (ticket: Ticket) => {
    const state = get();

    const newTickets = new Map(state.tickets);
    newTickets.set(ticket.ticket_id, ticket);

    set({
      tickets: newTickets,
    });
  },

  updateTicketStep: (ticketId: string, newStep: "UNASSIGNED" | "NOTIFIED" | "CONTACTED" | "RESOLVED", note: string, by: string) => {
    const state = get();

    const ticket = state.tickets.get(ticketId);
    if (!ticket) return;

    const newTickets = new Map(state.tickets);
    newTickets.set(ticketId, {
      ...ticket,
      step: newStep,
      notes: [
        {
          at: new Date().toISOString(),
          by,
          text: note,
        },
        ...ticket.notes,
      ],
      updated_at: new Date().toISOString(),
    });

    set({
      tickets: newTickets,
    });
  },

  updateVehicleStatus: (vehicleId: string, status: "NORMAL" | "WARNING" | "ACCIDENT" | "OFFLINE") => {
    const state = get();

    const vehicle = state.vehicles.get(vehicleId);
    if (!vehicle) return;

    const newVehicles = new Map(state.vehicles);
    newVehicles.set(vehicleId, {
      ...vehicle,
      status,
    });

    set({
      vehicles: newVehicles,
    });
  },
}));

// ==================== Selector ====================

export const selectVehicles = (state: StoreState) => Array.from(state.vehicles.values());
export const selectTelemetry = (state: StoreState) => Array.from(state.telemetry.values());
export const selectAlerts = (state: StoreState) => state.alerts;
export const selectTickets = (state: StoreState) => Array.from(state.tickets.values());

// ==================== 工具函数 ====================

export const getVehicle = (vehicleId: string) => {
  return useStore.getState().vehicles.get(vehicleId);
};

export const getTelemetry = (vehicleId: string) => {
  return useStore.getState().telemetry.get(vehicleId);
};

export const getOnlineVehicleCount = () => {
  const state = useStore.getState();
  return Array.from(state.telemetry.values()).filter(t => t.device_online).length;
};

export const getVehicleCountByStatus = (status: "NORMAL" | "WARNING" | "ACCIDENT" | "OFFLINE") => {
  const state = useStore.getState();
  return Array.from(state.vehicles.values()).filter(v => v.status === status).length;
};

export const getTodayAlertCountByType = (type: "ACCIDENT") => {
  const state = useStore.getState();
  const today = new Date().toISOString().split("T")[0];
  return state.alerts.filter(a =>
    a.type === type &&
    a.created_at.startsWith(today)
  ).length;
};

export const getTodayAlertCount = () => {
  const state = useStore.getState();
  const today = new Date().toISOString().split("T")[0];
  return state.alerts.filter(a => a.created_at.startsWith(today)).length;
};
