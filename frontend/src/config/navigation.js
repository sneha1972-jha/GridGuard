import {
  LayoutDashboard,
  Boxes,
  Activity,
  AlertTriangle,
  BrainCircuit,
  Wrench,
  Settings,
} from "lucide-react";

export const NAV_GROUPS = [
  {
    label: "Monitor",
    items: [
      { id: "overview", label: "Overview", icon: LayoutDashboard },
      { id: "sensors", label: "Sensor Monitoring", icon: Activity },
      { id: "alerts", label: "Alerts", icon: AlertTriangle, badge: "activeAlerts" },
      { id: "ai", label: "AI Analytics", icon: BrainCircuit },
    ],
  },
  {
    label: "Operate",
    items: [
      { id: "assets", label: "Assets", icon: Boxes },
      { id: "maintenance", label: "Maintenance", icon: Wrench },
    ],
  },
  {
    label: "System",
    items: [{ id: "settings", label: "Settings", icon: Settings }],
  },
];

export const NAV_ITEMS = NAV_GROUPS.flatMap((group) => group.items);

export const ROUTE_IDS = NAV_ITEMS.map((item) => item.id);

export const DEFAULT_ROUTE = "overview";

export const PAGE_META = {
  overview: {
    title: "Operations Overview",
    description: "Fleet health, live telemetry and open work across all assets",
  },
  sensors: {
    title: "Sensor Monitoring",
    description: "Live readings and stored AI assessments for each sensor",
  },
  alerts: {
    title: "Alerts",
    description: "Monitor and resolve automatically generated alerts",
  },
  ai: {
    title: "AI Analytics",
    description: "Isolation Forest anomaly detection on sensor readings",
  },
  assets: {
    title: "Assets",
    description: "Register, update and retire monitored equipment",
  },
  maintenance: {
    title: "Maintenance",
    description: "Schedule inspections and track maintenance activities",
  },
  settings: {
    title: "Settings",
    description: "Frontend preferences for this workstation",
  },
};
