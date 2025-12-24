import { useState, useEffect, useCallback, useRef, type ReactNode } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  AreaChart, Area,
  XAxis, YAxis, Tooltip, ResponsiveContainer, LineChart, Line
} from 'recharts';
import {
  Activity, AlertTriangle, ArrowRight, BarChart3, Building2,
  Calendar, CheckCircle2, ChevronRight, Clock, FileWarning,
  Gauge, HardHat, Layers, LayoutDashboard, Monitor, Moon,
  ShieldAlert, Sun, Target, TrendingDown, TrendingUp, Users,
  X, Zap, ClipboardList, Package, AlertCircle, MapPin
} from 'lucide-react';

// ============================================================================
// TYPES
// ============================================================================
type Mode = 'exec' | 'ops' | 'dept' | 'incident';
type Department = 'QC' | 'HSE' | 'PCM';
type RAG = 'green' | 'amber' | 'red';
type Trend = 'up' | 'down' | 'stable';

interface Zone {
  zone: string;
  pct: number;
  blockers: number;
}

interface Milestone {
  name: string;
  due: string;
  status: 'completed' | 'on-track' | 'at-risk' | 'overdue';
}

interface Constraint {
  id: string;
  description: string;
  severity: 'high' | 'medium' | 'low';
  owner: string;
  eta: string;
}

interface ActionItem {
  id: string;
  ownerDept: Department;
  action: string;
  eta: string;
  status: 'open' | 'in-progress' | 'closed';
}

interface DeptKPI {
  value: number;
  target: number;
  trend: Trend;
  unit?: string;
}

interface ProjectDeptKPIs {
  QC: {
    openNCRs: DeptKPI;
    itpPassRate: DeptKPI;
    wirAgingDays: DeptKPI;
    reworkCostPct: DeptKPI;
  };
  HSE: {
    nearMiss: DeptKPI;
    lti: DeptKPI;
    ptwCompliancePct: DeptKPI;
    obsClosurePct: DeptKPI;
  };
  PCM: {
    rfiPending: DeptKPI;
    submittalsOnTrackPct: DeptKPI;
    longLeadEtaDays: DeptKPI;
    deliveriesToday: DeptKPI;
  };
}

interface Project {
  id: string;
  name: string;
  city: string;
  client: string;
  phase: string;
  statusRAG: RAG;
  scheduleVarianceDays: number;
  costVariancePct: number;
  safetyIndex: number;
  qualityIndex: number;
  healthScore: number;
  weeklyHealth: { week: string; health: number; schedule: number; cost: number }[];
  zones: Zone[];
  milestones: Milestone[];
  constraints: Constraint[];
  actionBoard: ActionItem[];
  departmentKpis: ProjectDeptKPIs;
  riskCount: number;
  openActions: number;
}

interface Risk {
  id: string;
  projectId: string;
  dept: Department;
  description: string;
  severity: 'high' | 'medium' | 'low';
  mitigation: string;
}

interface Decision {
  id: string;
  projectId: string;
  dept: Department;
  description: string;
  deadline: string;
  impact: 'high' | 'medium' | 'low';
}

interface Incident {
  id: string;
  projectId: string;
  severity: 'critical' | 'major' | 'minor';
  category: string;
  time: string;
  description: string;
  status: 'active' | 'contained' | 'resolved';
  timeline: { time: string; event: string; owner?: string }[];
  responseActions: { action: string; owner: string; status: 'pending' | 'in-progress' | 'done' }[];
}

interface Program {
  name: string;
  region: string;
  date: string;
  overallHealth: number;
  totals: {
    projects: number;
    openRisks: number;
    openActions: number;
    budget: string;
    spent: string;
  };
}

// ============================================================================
// DEMO DATA
// ============================================================================
const PROJECTS: Project[] = [
  {
    id: 'p1',
    name: 'Al Marjan Tower',
    city: 'Dubai',
    client: 'Emirates Dev Corp',
    phase: 'Construction',
    statusRAG: 'green',
    scheduleVarianceDays: 2,
    costVariancePct: -1.2,
    safetyIndex: 94,
    qualityIndex: 91,
    healthScore: 92,
    weeklyHealth: [
      { week: 'W1', health: 88, schedule: 85, cost: 90 },
      { week: 'W2', health: 89, schedule: 87, cost: 91 },
      { week: 'W3', health: 90, schedule: 88, cost: 92 },
      { week: 'W4', health: 91, schedule: 90, cost: 91 },
      { week: 'W5', health: 92, schedule: 91, cost: 93 },
      { week: 'W6', health: 92, schedule: 92, cost: 92 },
    ],
    zones: [
      { zone: 'A', pct: 78, blockers: 0 },
      { zone: 'B', pct: 65, blockers: 1 },
      { zone: 'C', pct: 42, blockers: 0 },
    ],
    milestones: [
      { name: 'Foundation Complete', due: '2024-01-15', status: 'completed' },
      { name: 'Structure L1-10', due: '2024-03-20', status: 'completed' },
      { name: 'MEP Rough-in', due: '2024-05-10', status: 'on-track' },
      { name: 'Facade Start', due: '2024-06-01', status: 'on-track' },
    ],
    constraints: [
      { id: 'c1', description: 'Crane capacity limitation Zone B', severity: 'medium', owner: 'Site Manager', eta: '2024-05-15' },
    ],
    actionBoard: [
      { id: 'a1', ownerDept: 'QC', action: 'Complete ITP for MEP rough-in', eta: '2024-05-08', status: 'in-progress' },
      { id: 'a2', ownerDept: 'HSE', action: 'Safety audit Zone C', eta: '2024-05-12', status: 'open' },
    ],
    departmentKpis: {
      QC: {
        openNCRs: { value: 3, target: 5, trend: 'down' },
        itpPassRate: { value: 96, target: 95, trend: 'up', unit: '%' },
        wirAgingDays: { value: 2.1, target: 3, trend: 'stable' },
        reworkCostPct: { value: 0.8, target: 1.5, trend: 'down', unit: '%' },
      },
      HSE: {
        nearMiss: { value: 2, target: 0, trend: 'down' },
        lti: { value: 0, target: 0, trend: 'stable' },
        ptwCompliancePct: { value: 98, target: 95, trend: 'up', unit: '%' },
        obsClosurePct: { value: 92, target: 90, trend: 'up', unit: '%' },
      },
      PCM: {
        rfiPending: { value: 8, target: 10, trend: 'down' },
        submittalsOnTrackPct: { value: 94, target: 90, trend: 'up', unit: '%' },
        longLeadEtaDays: { value: 12, target: 14, trend: 'stable' },
        deliveriesToday: { value: 3, target: 5, trend: 'stable' },
      },
    },
    riskCount: 2,
    openActions: 4,
  },
  {
    id: 'p2',
    name: 'King Abdullah Port',
    city: 'Jeddah',
    client: 'Saudi Ports Authority',
    phase: 'Commissioning',
    statusRAG: 'amber',
    scheduleVarianceDays: -8,
    costVariancePct: 3.5,
    safetyIndex: 88,
    qualityIndex: 85,
    healthScore: 78,
    weeklyHealth: [
      { week: 'W1', health: 82, schedule: 78, cost: 85 },
      { week: 'W2', health: 80, schedule: 76, cost: 84 },
      { week: 'W3', health: 79, schedule: 74, cost: 83 },
      { week: 'W4', health: 78, schedule: 73, cost: 82 },
      { week: 'W5', health: 77, schedule: 72, cost: 81 },
      { week: 'W6', health: 78, schedule: 74, cost: 82 },
    ],
    zones: [
      { zone: 'A', pct: 95, blockers: 0 },
      { zone: 'B', pct: 88, blockers: 2 },
      { zone: 'C', pct: 72, blockers: 1 },
    ],
    milestones: [
      { name: 'Quay Wall Complete', due: '2024-02-01', status: 'completed' },
      { name: 'Crane Installation', due: '2024-04-15', status: 'at-risk' },
      { name: 'Systems Integration', due: '2024-05-30', status: 'at-risk' },
      { name: 'Operational Readiness', due: '2024-07-01', status: 'on-track' },
    ],
    constraints: [
      { id: 'c2', description: 'Crane delivery delayed 2 weeks', severity: 'high', owner: 'Procurement', eta: '2024-04-28' },
      { id: 'c3', description: 'Integration testing resources', severity: 'medium', owner: 'Tech Lead', eta: '2024-05-20' },
    ],
    actionBoard: [
      { id: 'a3', ownerDept: 'PCM', action: 'Expedite crane shipment', eta: '2024-04-20', status: 'in-progress' },
      { id: 'a4', ownerDept: 'QC', action: 'Pre-commissioning checklist review', eta: '2024-05-01', status: 'open' },
      { id: 'a5', ownerDept: 'HSE', action: 'Commissioning safety plan', eta: '2024-05-15', status: 'open' },
    ],
    departmentKpis: {
      QC: {
        openNCRs: { value: 7, target: 5, trend: 'up' },
        itpPassRate: { value: 89, target: 95, trend: 'down', unit: '%' },
        wirAgingDays: { value: 4.2, target: 3, trend: 'up' },
        reworkCostPct: { value: 2.1, target: 1.5, trend: 'up', unit: '%' },
      },
      HSE: {
        nearMiss: { value: 4, target: 0, trend: 'up' },
        lti: { value: 0, target: 0, trend: 'stable' },
        ptwCompliancePct: { value: 91, target: 95, trend: 'down', unit: '%' },
        obsClosurePct: { value: 85, target: 90, trend: 'down', unit: '%' },
      },
      PCM: {
        rfiPending: { value: 15, target: 10, trend: 'up' },
        submittalsOnTrackPct: { value: 82, target: 90, trend: 'down', unit: '%' },
        longLeadEtaDays: { value: 21, target: 14, trend: 'up' },
        deliveriesToday: { value: 2, target: 5, trend: 'down' },
      },
    },
    riskCount: 5,
    openActions: 8,
  },
  {
    id: 'p3',
    name: 'NEOM Bay Resort',
    city: 'NEOM',
    client: 'NEOM Company',
    phase: 'Design-Build',
    statusRAG: 'green',
    scheduleVarianceDays: 5,
    costVariancePct: -2.1,
    safetyIndex: 96,
    qualityIndex: 93,
    healthScore: 94,
    weeklyHealth: [
      { week: 'W1', health: 91, schedule: 90, cost: 92 },
      { week: 'W2', health: 92, schedule: 91, cost: 93 },
      { week: 'W3', health: 93, schedule: 92, cost: 94 },
      { week: 'W4', health: 93, schedule: 93, cost: 94 },
      { week: 'W5', health: 94, schedule: 94, cost: 94 },
      { week: 'W6', health: 94, schedule: 95, cost: 93 },
    ],
    zones: [
      { zone: 'A', pct: 45, blockers: 0 },
      { zone: 'B', pct: 38, blockers: 0 },
      { zone: 'C', pct: 22, blockers: 0 },
    ],
    milestones: [
      { name: 'Design Freeze', due: '2024-02-15', status: 'completed' },
      { name: 'Earthworks Complete', due: '2024-04-30', status: 'completed' },
      { name: 'Foundation Start', due: '2024-05-15', status: 'on-track' },
      { name: 'Superstructure Begin', due: '2024-08-01', status: 'on-track' },
    ],
    constraints: [],
    actionBoard: [
      { id: 'a6', ownerDept: 'QC', action: 'Foundation inspection protocol', eta: '2024-05-10', status: 'in-progress' },
    ],
    departmentKpis: {
      QC: {
        openNCRs: { value: 1, target: 5, trend: 'down' },
        itpPassRate: { value: 98, target: 95, trend: 'up', unit: '%' },
        wirAgingDays: { value: 1.5, target: 3, trend: 'down' },
        reworkCostPct: { value: 0.3, target: 1.5, trend: 'down', unit: '%' },
      },
      HSE: {
        nearMiss: { value: 1, target: 0, trend: 'down' },
        lti: { value: 0, target: 0, trend: 'stable' },
        ptwCompliancePct: { value: 99, target: 95, trend: 'up', unit: '%' },
        obsClosurePct: { value: 96, target: 90, trend: 'up', unit: '%' },
      },
      PCM: {
        rfiPending: { value: 4, target: 10, trend: 'down' },
        submittalsOnTrackPct: { value: 97, target: 90, trend: 'up', unit: '%' },
        longLeadEtaDays: { value: 8, target: 14, trend: 'down' },
        deliveriesToday: { value: 6, target: 5, trend: 'up' },
      },
    },
    riskCount: 1,
    openActions: 2,
  },
  {
    id: 'p4',
    name: 'Doha Metro Gold Line',
    city: 'Doha',
    client: 'Qatar Rail',
    phase: 'Construction',
    statusRAG: 'amber',
    scheduleVarianceDays: -5,
    costVariancePct: 2.8,
    safetyIndex: 90,
    qualityIndex: 87,
    healthScore: 81,
    weeklyHealth: [
      { week: 'W1', health: 84, schedule: 82, cost: 86 },
      { week: 'W2', health: 83, schedule: 80, cost: 85 },
      { week: 'W3', health: 82, schedule: 79, cost: 84 },
      { week: 'W4', health: 81, schedule: 78, cost: 83 },
      { week: 'W5', health: 80, schedule: 77, cost: 82 },
      { week: 'W6', health: 81, schedule: 78, cost: 83 },
    ],
    zones: [
      { zone: 'A', pct: 82, blockers: 1 },
      { zone: 'B', pct: 68, blockers: 2 },
      { zone: 'C', pct: 55, blockers: 0 },
    ],
    milestones: [
      { name: 'Tunnel Boring Complete', due: '2024-03-01', status: 'completed' },
      { name: 'Station Fit-out Start', due: '2024-04-15', status: 'at-risk' },
      { name: 'Track Installation', due: '2024-06-30', status: 'on-track' },
      { name: 'Systems Testing', due: '2024-09-01', status: 'on-track' },
    ],
    constraints: [
      { id: 'c4', description: 'Station fit-out material shortage', severity: 'high', owner: 'Procurement', eta: '2024-04-25' },
      { id: 'c5', description: 'Ventilation system design revision', severity: 'medium', owner: 'Design Lead', eta: '2024-05-10' },
    ],
    actionBoard: [
      { id: 'a7', ownerDept: 'PCM', action: 'Source alternative suppliers', eta: '2024-04-22', status: 'in-progress' },
      { id: 'a8', ownerDept: 'QC', action: 'Review revised ventilation specs', eta: '2024-05-05', status: 'open' },
    ],
    departmentKpis: {
      QC: {
        openNCRs: { value: 6, target: 5, trend: 'up' },
        itpPassRate: { value: 91, target: 95, trend: 'down', unit: '%' },
        wirAgingDays: { value: 3.8, target: 3, trend: 'up' },
        reworkCostPct: { value: 1.9, target: 1.5, trend: 'up', unit: '%' },
      },
      HSE: {
        nearMiss: { value: 3, target: 0, trend: 'stable' },
        lti: { value: 0, target: 0, trend: 'stable' },
        ptwCompliancePct: { value: 93, target: 95, trend: 'down', unit: '%' },
        obsClosurePct: { value: 88, target: 90, trend: 'down', unit: '%' },
      },
      PCM: {
        rfiPending: { value: 12, target: 10, trend: 'up' },
        submittalsOnTrackPct: { value: 85, target: 90, trend: 'down', unit: '%' },
        longLeadEtaDays: { value: 18, target: 14, trend: 'up' },
        deliveriesToday: { value: 4, target: 5, trend: 'stable' },
      },
    },
    riskCount: 4,
    openActions: 6,
  },
  {
    id: 'p5',
    name: 'Abu Dhabi Data Center',
    city: 'Abu Dhabi',
    client: 'Mubadala Tech',
    phase: 'Fit-out',
    statusRAG: 'red',
    scheduleVarianceDays: -15,
    costVariancePct: 6.2,
    safetyIndex: 85,
    qualityIndex: 79,
    healthScore: 68,
    weeklyHealth: [
      { week: 'W1', health: 75, schedule: 72, cost: 78 },
      { week: 'W2', health: 73, schedule: 70, cost: 76 },
      { week: 'W3', health: 71, schedule: 68, cost: 74 },
      { week: 'W4', health: 69, schedule: 65, cost: 72 },
      { week: 'W5', health: 68, schedule: 64, cost: 71 },
      { week: 'W6', health: 68, schedule: 63, cost: 72 },
    ],
    zones: [
      { zone: 'A', pct: 70, blockers: 3 },
      { zone: 'B', pct: 52, blockers: 2 },
      { zone: 'C', pct: 35, blockers: 1 },
    ],
    milestones: [
      { name: 'Shell Complete', due: '2024-02-01', status: 'completed' },
      { name: 'Raised Floor Install', due: '2024-03-15', status: 'overdue' },
      { name: 'Cooling Systems', due: '2024-04-30', status: 'at-risk' },
      { name: 'Power Infrastructure', due: '2024-05-31', status: 'at-risk' },
    ],
    constraints: [
      { id: 'c6', description: 'Cooling unit delivery delayed', severity: 'high', owner: 'Procurement', eta: '2024-05-10' },
      { id: 'c7', description: 'Skilled labor shortage', severity: 'high', owner: 'HR/Site', eta: '2024-04-30' },
      { id: 'c8', description: 'Power grid connection approval', severity: 'medium', owner: 'Client', eta: '2024-05-20' },
    ],
    actionBoard: [
      { id: 'a9', ownerDept: 'PCM', action: 'Emergency procurement for cooling', eta: '2024-04-18', status: 'in-progress' },
      { id: 'a10', ownerDept: 'HSE', action: 'Night shift safety assessment', eta: '2024-04-20', status: 'open' },
      { id: 'a11', ownerDept: 'QC', action: 'Raised floor inspection backlog', eta: '2024-04-22', status: 'in-progress' },
    ],
    departmentKpis: {
      QC: {
        openNCRs: { value: 12, target: 5, trend: 'up' },
        itpPassRate: { value: 82, target: 95, trend: 'down', unit: '%' },
        wirAgingDays: { value: 6.5, target: 3, trend: 'up' },
        reworkCostPct: { value: 3.8, target: 1.5, trend: 'up', unit: '%' },
      },
      HSE: {
        nearMiss: { value: 6, target: 0, trend: 'up' },
        lti: { value: 1, target: 0, trend: 'up' },
        ptwCompliancePct: { value: 84, target: 95, trend: 'down', unit: '%' },
        obsClosurePct: { value: 75, target: 90, trend: 'down', unit: '%' },
      },
      PCM: {
        rfiPending: { value: 22, target: 10, trend: 'up' },
        submittalsOnTrackPct: { value: 68, target: 90, trend: 'down', unit: '%' },
        longLeadEtaDays: { value: 35, target: 14, trend: 'up' },
        deliveriesToday: { value: 1, target: 5, trend: 'down' },
      },
    },
    riskCount: 8,
    openActions: 12,
  },
  {
    id: 'p6',
    name: 'Kuwait Financial District',
    city: 'Kuwait City',
    client: 'Kuwait Investment Authority',
    phase: 'Construction',
    statusRAG: 'green',
    scheduleVarianceDays: 0,
    costVariancePct: 0.5,
    safetyIndex: 92,
    qualityIndex: 90,
    healthScore: 89,
    weeklyHealth: [
      { week: 'W1', health: 87, schedule: 86, cost: 88 },
      { week: 'W2', health: 88, schedule: 87, cost: 89 },
      { week: 'W3', health: 88, schedule: 88, cost: 89 },
      { week: 'W4', health: 89, schedule: 89, cost: 89 },
      { week: 'W5', health: 89, schedule: 89, cost: 90 },
      { week: 'W6', health: 89, schedule: 90, cost: 89 },
    ],
    zones: [
      { zone: 'A', pct: 60, blockers: 0 },
      { zone: 'B', pct: 48, blockers: 1 },
      { zone: 'C', pct: 32, blockers: 0 },
    ],
    milestones: [
      { name: 'Basement Complete', due: '2024-03-01', status: 'completed' },
      { name: 'Podium Structure', due: '2024-05-15', status: 'on-track' },
      { name: 'Tower Core', due: '2024-08-01', status: 'on-track' },
      { name: 'Curtain Wall Start', due: '2024-10-01', status: 'on-track' },
    ],
    constraints: [
      { id: 'c9', description: 'Concrete supply scheduling', severity: 'low', owner: 'Site Manager', eta: '2024-05-20' },
    ],
    actionBoard: [
      { id: 'a12', ownerDept: 'QC', action: 'Weekly concrete cube tests', eta: '2024-05-10', status: 'in-progress' },
      { id: 'a13', ownerDept: 'HSE', action: 'Heat stress protocol update', eta: '2024-05-15', status: 'open' },
    ],
    departmentKpis: {
      QC: {
        openNCRs: { value: 4, target: 5, trend: 'stable' },
        itpPassRate: { value: 94, target: 95, trend: 'up', unit: '%' },
        wirAgingDays: { value: 2.5, target: 3, trend: 'down' },
        reworkCostPct: { value: 1.1, target: 1.5, trend: 'down', unit: '%' },
      },
      HSE: {
        nearMiss: { value: 2, target: 0, trend: 'down' },
        lti: { value: 0, target: 0, trend: 'stable' },
        ptwCompliancePct: { value: 96, target: 95, trend: 'up', unit: '%' },
        obsClosurePct: { value: 91, target: 90, trend: 'up', unit: '%' },
      },
      PCM: {
        rfiPending: { value: 9, target: 10, trend: 'down' },
        submittalsOnTrackPct: { value: 91, target: 90, trend: 'up', unit: '%' },
        longLeadEtaDays: { value: 11, target: 14, trend: 'down' },
        deliveriesToday: { value: 5, target: 5, trend: 'stable' },
      },
    },
    riskCount: 2,
    openActions: 3,
  },
];

const RISKS: Risk[] = [
  { id: 'r1', projectId: 'p5', dept: 'PCM', description: 'Critical cooling equipment delay may cascade to power install', severity: 'high', mitigation: 'Expedite alternate supplier, consider air freight' },
  { id: 'r2', projectId: 'p2', dept: 'QC', description: 'NCR backlog affecting commissioning timeline', severity: 'high', mitigation: 'Deploy additional QC resources' },
  { id: 'r3', projectId: 'p5', dept: 'HSE', description: 'LTI incident requires root cause analysis', severity: 'high', mitigation: 'Safety stand-down and retraining scheduled' },
  { id: 'r4', projectId: 'p4', dept: 'PCM', description: 'Material shortage for station fit-out', severity: 'medium', mitigation: 'Alternative suppliers being evaluated' },
  { id: 'r5', projectId: 'p2', dept: 'HSE', description: 'PTW compliance trending below target', severity: 'medium', mitigation: 'Supervisor refresher training' },
  { id: 'r6', projectId: 'p4', dept: 'QC', description: 'Ventilation design changes impact schedule', severity: 'medium', mitigation: 'Fast-track review process' },
];

const DECISIONS: Decision[] = [
  { id: 'd1', projectId: 'p5', dept: 'PCM', description: 'Approve emergency air freight for cooling units (+$180K)', deadline: '2024-04-19', impact: 'high' },
  { id: 'd2', projectId: 'p2', dept: 'QC', description: 'Accept crane with minor spec deviation or wait for replacement', deadline: '2024-04-22', impact: 'high' },
  { id: 'd3', projectId: 'p5', dept: 'HSE', description: 'Authorize extended night shifts with enhanced safety measures', deadline: '2024-04-20', impact: 'medium' },
  { id: 'd4', projectId: 'p4', dept: 'PCM', description: 'Confirm alternative material supplier for stations', deadline: '2024-04-25', impact: 'medium' },
];

const ACTIVE_INCIDENT: Incident = {
  id: 'inc1',
  projectId: 'p5',
  severity: 'major',
  category: 'Safety - LTI',
  time: '2024-04-17 14:32',
  description: 'Worker fall from height during raised floor installation. Worker transported to hospital with leg injury.',
  status: 'contained',
  timeline: [
    { time: '14:32', event: 'Incident reported - worker fall Zone A' },
    { time: '14:35', event: 'First aid response initiated', owner: 'HSE Lead' },
    { time: '14:42', event: 'Emergency services called', owner: 'Site Manager' },
    { time: '14:55', event: 'Worker stabilized, ambulance arrived' },
    { time: '15:10', event: 'Work area secured and isolated', owner: 'HSE Lead' },
    { time: '15:30', event: 'Initial investigation started', owner: 'HSE Manager' },
    { time: '16:00', event: 'Client notified', owner: 'Project Director' },
  ],
  responseActions: [
    { action: 'Complete incident investigation report', owner: 'HSE Manager', status: 'in-progress' },
    { action: 'Safety stand-down all elevated work', owner: 'Site Manager', status: 'done' },
    { action: 'Harness inspection all crews', owner: 'HSE Supervisor', status: 'in-progress' },
    { action: 'Update fall protection procedure', owner: 'HSE Lead', status: 'pending' },
    { action: 'Toolbox talk - fall prevention', owner: 'Supervisors', status: 'pending' },
  ],
};

const PROGRAM: Program = {
  name: 'Gulf Region Capital Projects',
  region: 'GCC',
  date: new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }),
  overallHealth: Math.round(PROJECTS.reduce((sum, p) => sum + p.healthScore, 0) / PROJECTS.length),
  totals: {
    projects: PROJECTS.length,
    openRisks: RISKS.length,
    openActions: PROJECTS.reduce((sum, p) => sum + p.openActions, 0),
    budget: '$2.4B',
    spent: '$1.1B',
  },
};

const PROGRAM_HEALTH_TREND = [
  { week: 'W1', health: 82, target: 85 },
  { week: 'W2', health: 83, target: 85 },
  { week: 'W3', health: 82, target: 85 },
  { week: 'W4', health: 84, target: 85 },
  { week: 'W5', health: 83, target: 85 },
  { week: 'W6', health: 84, target: 85 },
];

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================
const getRAGColor = (rag: RAG) => {
  switch (rag) {
    case 'green': return 'bg-emerald-500';
    case 'amber': return 'bg-amber-500';
    case 'red': return 'bg-red-500';
  }
};

const getRAGTextColor = (rag: RAG) => {
  switch (rag) {
    case 'green': return 'text-emerald-500';
    case 'amber': return 'text-amber-500';
    case 'red': return 'text-red-500';
  }
};

const getTrendIcon = (trend: Trend) => {
  switch (trend) {
    case 'up': return <TrendingUp className="w-4 h-4 text-emerald-500" />;
    case 'down': return <TrendingDown className="w-4 h-4 text-red-500" />;
    case 'stable': return <ArrowRight className="w-4 h-4 text-gray-400" />;
  }
};

const getSeverityColor = (severity: 'high' | 'medium' | 'low' | 'critical' | 'major' | 'minor') => {
  switch (severity) {
    case 'critical':
    case 'high': return 'bg-red-500/20 text-red-400 border-red-500/30';
    case 'major':
    case 'medium': return 'bg-amber-500/20 text-amber-400 border-amber-500/30';
    case 'minor':
    case 'low': return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
  }
};

const getMilestoneColor = (status: Milestone['status']) => {
  switch (status) {
    case 'completed': return 'bg-emerald-500';
    case 'on-track': return 'bg-blue-500';
    case 'at-risk': return 'bg-amber-500';
    case 'overdue': return 'bg-red-500';
  }
};

// ============================================================================
// HOOKS
// ============================================================================
function useSwipe({
  onLeft,
  onRight,
  onUp,
  onDown,
  enabled = true,
}: {
  onLeft?: () => void;
  onRight?: () => void;
  onUp?: () => void;
  onDown?: () => void;
  enabled?: boolean;
}) {
  const startPos = useRef<{ x: number; y: number } | null>(null);
  const threshold = 50;

  const handlePointerDown = useCallback((e: React.PointerEvent) => {
    if (!enabled) return;
    startPos.current = { x: e.clientX, y: e.clientY };
  }, [enabled]);

  const handlePointerUp = useCallback((e: React.PointerEvent) => {
    if (!enabled || !startPos.current) return;

    const deltaX = e.clientX - startPos.current.x;
    const deltaY = e.clientY - startPos.current.y;
    const absX = Math.abs(deltaX);
    const absY = Math.abs(deltaY);

    if (absX > threshold && absX > absY) {
      if (deltaX > 0) onRight?.();
      else onLeft?.();
    } else if (absY > threshold && absY > absX) {
      if (deltaY > 0) onDown?.();
      else onUp?.();
    }

    startPos.current = null;
  }, [enabled, onLeft, onRight, onUp, onDown]);

  return { handlePointerDown, handlePointerUp };
}

function useHotkeys(handlers: Record<string, () => void>) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      const key = e.key.toLowerCase();
      if (handlers[key]) {
        e.preventDefault();
        handlers[key]();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handlers]);
}

function useURLParams() {
  const getParams = useCallback(() => {
    const params = new URLSearchParams(window.location.search);
    return {
      wall: params.get('wall') === '1',
      mode: (params.get('mode') as Mode) || 'exec',
      project: params.get('project') || PROJECTS[0].id,
    };
  }, []);

  const setParams = useCallback((updates: { wall?: boolean; mode?: Mode; project?: string }) => {
    const params = new URLSearchParams(window.location.search);
    if (updates.wall !== undefined) {
      if (updates.wall) params.set('wall', '1');
      else params.delete('wall');
    }
    if (updates.mode) params.set('mode', updates.mode);
    if (updates.project) params.set('project', updates.project);

    const newUrl = `${window.location.pathname}?${params.toString()}`;
    window.history.replaceState({}, '', newUrl);
  }, []);

  return { getParams, setParams };
}

// ============================================================================
// COMPONENTS
// ============================================================================
interface TileProps {
  title: string;
  subtitle?: string;
  icon?: typeof Activity;
  children: ReactNode;
  onClick?: () => void;
  right?: ReactNode;
  footer?: ReactNode;
  className?: string;
  compact?: boolean;
}

function Tile({ title, subtitle, icon: Icon, children, onClick, right, footer, className = '', compact }: TileProps) {
  return (
    <motion.div
      className={`bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700
        shadow-sm overflow-hidden ${onClick ? 'cursor-pointer hover:border-blue-400 dark:hover:border-blue-500 transition-colors' : ''} ${className}`}
      onClick={onClick}
      whileTap={onClick ? { scale: 0.98 } : undefined}
      layout
    >
      <div className={`${compact ? 'px-3 py-2' : 'px-4 py-3'} border-b border-gray-100 dark:border-gray-700 flex items-center justify-between`}>
        <div className="flex items-center gap-2">
          {Icon && <Icon className={`${compact ? 'w-4 h-4' : 'w-5 h-5'} text-gray-500 dark:text-gray-400`} />}
          <div>
            <h3 className={`font-semibold text-gray-900 dark:text-white ${compact ? 'text-sm' : ''}`}>{title}</h3>
            {subtitle && <p className="text-xs text-gray-500 dark:text-gray-400">{subtitle}</p>}
          </div>
        </div>
        {right}
      </div>
      <div className={compact ? 'p-2' : 'p-4'}>{children}</div>
      {footer && (
        <div className={`${compact ? 'px-3 py-2' : 'px-4 py-3'} border-t border-gray-100 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50`}>
          {footer}
        </div>
      )}
    </motion.div>
  );
}

interface StatCardProps {
  label: string;
  value: string | number;
  trend?: Trend;
  target?: string | number;
  unit?: string;
  compact?: boolean;
}

function StatCard({ label, value, trend, target, unit = '', compact }: StatCardProps) {
  return (
    <div className={`${compact ? 'p-2' : 'p-3'} bg-gray-50 dark:bg-gray-700/50 rounded-lg`}>
      <div className="flex items-center justify-between mb-1">
        <span className={`text-gray-500 dark:text-gray-400 ${compact ? 'text-xs' : 'text-sm'}`}>{label}</span>
        {trend && getTrendIcon(trend)}
      </div>
      <div className={`font-bold text-gray-900 dark:text-white ${compact ? 'text-lg' : 'text-2xl'}`}>
        {value}{unit}
      </div>
      {target !== undefined && (
        <div className="text-xs text-gray-500 dark:text-gray-400">Target: {target}{unit}</div>
      )}
    </div>
  );
}

interface ModeButtonProps {
  mode: Mode;
  currentMode: Mode;
  label: string;
  icon: typeof Activity;
  onClick: () => void;
  compact?: boolean;
}

function ModeButton({ mode, currentMode, label, icon: Icon, onClick, compact }: ModeButtonProps) {
  const isActive = mode === currentMode;
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-2 ${compact ? 'px-3 py-1.5 text-sm' : 'px-4 py-2'} rounded-lg font-medium transition-all
        ${isActive
          ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/25'
          : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
        }`}
    >
      <Icon className={compact ? 'w-4 h-4' : 'w-5 h-5'} />
      <span className={compact ? 'hidden sm:inline' : ''}>{label}</span>
    </button>
  );
}

function TopBar({
  mode,
  setMode,
  wall,
  setWall,
  dark,
  setDark,
  selectedProject,
  selectedDept,
  compact
}: {
  mode: Mode;
  setMode: (m: Mode) => void;
  wall: boolean;
  setWall: (w: boolean) => void;
  dark: boolean;
  setDark: (d: boolean) => void;
  selectedProject: Project;
  selectedDept: Department | null;
  compact?: boolean;
}) {
  const project = selectedProject;

  return (
    <header className={`bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 ${compact ? 'px-3 py-2' : 'px-4 py-3'}`}>
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <Monitor className={`text-blue-600 ${compact ? 'w-5 h-5' : 'w-6 h-6'}`} />
            <h1 className={`font-bold text-gray-900 dark:text-white ${compact ? 'text-base' : 'text-xl'}`}>
              Mission Control
            </h1>
          </div>

          {/* Breadcrumb */}
          <div className="hidden md:flex items-center text-sm text-gray-500 dark:text-gray-400">
            <ChevronRight className="w-4 h-4" />
            <span>{PROGRAM.name}</span>
            {mode !== 'exec' && (
              <>
                <ChevronRight className="w-4 h-4" />
                <span className="flex items-center gap-1">
                  <span className={`w-2 h-2 rounded-full ${getRAGColor(project.statusRAG)}`} />
                  {project.name}
                </span>
              </>
            )}
            {mode === 'dept' && selectedDept && (
              <>
                <ChevronRight className="w-4 h-4" />
                <span>{selectedDept}</span>
              </>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Mode buttons */}
          <div className={`flex ${compact ? 'gap-1' : 'gap-2'}`}>
            <ModeButton mode="exec" currentMode={mode} label="Executive" icon={LayoutDashboard} onClick={() => setMode('exec')} compact={compact} />
            <ModeButton mode="ops" currentMode={mode} label="Operations" icon={Layers} onClick={() => setMode('ops')} compact={compact} />
            <ModeButton mode="dept" currentMode={mode} label="Department" icon={Building2} onClick={() => setMode('dept')} compact={compact} />
            <ModeButton mode="incident" currentMode={mode} label="Incident" icon={ShieldAlert} onClick={() => setMode('incident')} compact={compact} />
          </div>

          <div className="w-px h-6 bg-gray-200 dark:bg-gray-700" />

          {/* Wall toggle */}
          <button
            onClick={() => setWall(!wall)}
            className={`flex items-center gap-2 ${compact ? 'px-3 py-1.5 text-sm' : 'px-4 py-2'} rounded-lg font-medium transition-all
              ${wall
                ? 'bg-purple-600 text-white'
                : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
              }`}
          >
            <Gauge className={compact ? 'w-4 h-4' : 'w-5 h-5'} />
            <span className="hidden sm:inline">Wall</span>
          </button>

          {/* Dark mode toggle */}
          <button
            onClick={() => setDark(!dark)}
            className={`${compact ? 'p-1.5' : 'p-2'} rounded-lg bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300
              hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors`}
          >
            {dark ? <Sun className={compact ? 'w-4 h-4' : 'w-5 h-5'} /> : <Moon className={compact ? 'w-4 h-4' : 'w-5 h-5'} />}
          </button>
        </div>
      </div>
    </header>
  );
}

function ProjectSelector({
  projects,
  selectedId,
  onSelect,
  compact
}: {
  projects: Project[];
  selectedId: string;
  onSelect: (id: string) => void;
  compact?: boolean;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {projects.map((p) => (
        <button
          key={p.id}
          onClick={() => onSelect(p.id)}
          className={`flex items-center gap-2 ${compact ? 'px-2 py-1 text-xs' : 'px-3 py-1.5 text-sm'} rounded-full font-medium transition-all
            ${p.id === selectedId
              ? 'bg-blue-600 text-white'
              : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
            }`}
        >
          <span className={`w-2 h-2 rounded-full ${getRAGColor(p.statusRAG)}`} />
          {p.name}
        </button>
      ))}
    </div>
  );
}

// ============================================================================
// MODE VIEWS
// ============================================================================
function ExecutiveMode({
  projects,
  risks,
  decisions,
  onProjectSelect,
  compact,
  onOpenDrawer
}: {
  projects: Project[];
  risks: Risk[];
  decisions: Decision[];
  onProjectSelect: (id: string) => void;
  compact?: boolean;
  onOpenDrawer: (content: ReactNode, title: string) => void;
}) {
  const chartHeight = compact ? 120 : 180;
  const listLimit = compact ? 2 : 4;

  const projectLeaderboard = [...projects].sort((a, b) => b.healthScore - a.healthScore);

  return (
    <div className="grid grid-cols-12 gap-4">
      {/* Program Health Trend */}
      <Tile
        title="Program Health"
        subtitle={`Overall: ${PROGRAM.overallHealth}%`}
        icon={Activity}
        className="col-span-12 lg:col-span-7"
        compact={compact}
        right={
          <div className="flex items-center gap-3 text-sm">
            <span className="text-gray-500 dark:text-gray-400">{PROGRAM.totals.projects} Projects</span>
            <span className="text-gray-500 dark:text-gray-400">{PROGRAM.totals.budget} Budget</span>
          </div>
        }
      >
        <ResponsiveContainer width="100%" height={chartHeight}>
          <AreaChart data={PROGRAM_HEALTH_TREND}>
            <defs>
              <linearGradient id="healthGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
              </linearGradient>
            </defs>
            <XAxis dataKey="week" axisLine={false} tickLine={false} tick={{ fontSize: 12 }} />
            <YAxis domain={[70, 100]} axisLine={false} tickLine={false} tick={{ fontSize: 12 }} />
            <Tooltip />
            <Area type="monotone" dataKey="health" stroke="#3b82f6" fill="url(#healthGradient)" strokeWidth={2} />
            <Line type="monotone" dataKey="target" stroke="#9ca3af" strokeDasharray="5 5" dot={false} />
          </AreaChart>
        </ResponsiveContainer>
      </Tile>

      {/* Top Risks */}
      <Tile
        title="Top Risks"
        subtitle={`${risks.length} Active`}
        icon={AlertTriangle}
        className="col-span-12 lg:col-span-5"
        compact={compact}
      >
        <div className="space-y-2">
          {risks.slice(0, listLimit).map((risk) => {
            const project = projects.find(p => p.id === risk.projectId);
            return (
              <div
                key={risk.id}
                className={`${compact ? 'p-2' : 'p-3'} rounded-lg border ${getSeverityColor(risk.severity)} cursor-pointer hover:opacity-80`}
                onClick={() => onOpenDrawer(
                  <div className="space-y-4">
                    <p className="text-gray-700 dark:text-gray-300">{risk.description}</p>
                    <div>
                      <h4 className="font-medium text-gray-900 dark:text-white mb-1">Mitigation</h4>
                      <p className="text-gray-600 dark:text-gray-400">{risk.mitigation}</p>
                    </div>
                    <div className="flex gap-4 text-sm">
                      <span>Project: {project?.name}</span>
                      <span>Dept: {risk.dept}</span>
                    </div>
                  </div>,
                  `Risk: ${risk.description.slice(0, 40)}...`
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <p className={`font-medium truncate ${compact ? 'text-xs' : 'text-sm'}`}>{risk.description}</p>
                    <p className={`text-gray-500 dark:text-gray-400 ${compact ? 'text-xs' : 'text-xs'}`}>
                      {project?.name} • {risk.dept}
                    </p>
                  </div>
                  <ChevronRight className="w-4 h-4 flex-shrink-0" />
                </div>
              </div>
            );
          })}
        </div>
      </Tile>

      {/* Project Leaderboard */}
      <Tile
        title="Project Leaderboard"
        subtitle="By Health Score"
        icon={BarChart3}
        className="col-span-12 lg:col-span-7"
        compact={compact}
      >
        <div className="space-y-2">
          {projectLeaderboard.slice(0, compact ? 4 : 6).map((project, idx) => (
            <div
              key={project.id}
              className={`flex items-center gap-3 ${compact ? 'p-2' : 'p-3'} rounded-lg bg-gray-50 dark:bg-gray-700/50
                cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors`}
              onClick={() => onProjectSelect(project.id)}
            >
              <span className={`${compact ? 'w-5 h-5 text-xs' : 'w-6 h-6 text-sm'} rounded-full bg-gray-200 dark:bg-gray-600
                flex items-center justify-center font-bold text-gray-600 dark:text-gray-300`}>
                {idx + 1}
              </span>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className={`w-2 h-2 rounded-full ${getRAGColor(project.statusRAG)}`} />
                  <span className={`font-medium text-gray-900 dark:text-white truncate ${compact ? 'text-sm' : ''}`}>
                    {project.name}
                  </span>
                </div>
                <span className={`text-gray-500 dark:text-gray-400 ${compact ? 'text-xs' : 'text-sm'}`}>
                  {project.city} • {project.phase}
                </span>
              </div>
              <div className="text-right">
                <div className={`font-bold ${getRAGTextColor(project.statusRAG)} ${compact ? 'text-lg' : 'text-xl'}`}>
                  {project.healthScore}%
                </div>
                <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                  <span>SV: {project.scheduleVarianceDays > 0 ? '+' : ''}{project.scheduleVarianceDays}d</span>
                  <span>CV: {project.costVariancePct > 0 ? '+' : ''}{project.costVariancePct}%</span>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-gray-400" />
            </div>
          ))}
        </div>
      </Tile>

      {/* Decisions Needed */}
      <Tile
        title="Decisions Needed"
        subtitle={`${decisions.length} Pending`}
        icon={FileWarning}
        className="col-span-12 lg:col-span-5"
        compact={compact}
      >
        <div className="space-y-2">
          {decisions.slice(0, listLimit).map((decision) => {
            const project = projects.find(p => p.id === decision.projectId);
            return (
              <div
                key={decision.id}
                className={`${compact ? 'p-2' : 'p-3'} rounded-lg border ${getSeverityColor(decision.impact)} cursor-pointer hover:opacity-80`}
                onClick={() => onOpenDrawer(
                  <div className="space-y-4">
                    <p className="text-gray-700 dark:text-gray-300">{decision.description}</p>
                    <div className="flex gap-4 text-sm">
                      <span>Project: {project?.name}</span>
                      <span>Dept: {decision.dept}</span>
                      <span>Deadline: {decision.deadline}</span>
                    </div>
                  </div>,
                  'Decision Required'
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <p className={`font-medium truncate ${compact ? 'text-xs' : 'text-sm'}`}>{decision.description}</p>
                    <p className={`text-gray-500 dark:text-gray-400 ${compact ? 'text-xs' : 'text-xs'}`}>
                      {project?.name} • Due: {decision.deadline}
                    </p>
                  </div>
                  <ChevronRight className="w-4 h-4 flex-shrink-0" />
                </div>
              </div>
            );
          })}
        </div>
      </Tile>
    </div>
  );
}

function OpsMode({
  project,
  compact,
  onOpenDrawer
}: {
  project: Project;
  compact?: boolean;
  onOpenDrawer: (content: ReactNode, title: string) => void;
}) {
  const chartHeight = compact ? 100 : 150;
  const listLimit = compact ? 2 : 4;

  return (
    <div className="grid grid-cols-12 gap-4">
      {/* Command View - Project Overview */}
      <Tile
        title="Command View"
        subtitle={`${project.name} - ${project.phase}`}
        icon={Target}
        className="col-span-12 lg:col-span-8"
        compact={compact}
        right={
          <div className={`flex items-center gap-2 px-3 py-1 rounded-full ${getRAGColor(project.statusRAG)} text-white text-sm`}>
            {project.statusRAG.toUpperCase()}
          </div>
        }
      >
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
          <StatCard label="Health Score" value={project.healthScore} unit="%" compact={compact} />
          <StatCard label="Schedule Var" value={`${project.scheduleVarianceDays > 0 ? '+' : ''}${project.scheduleVarianceDays}d`} compact={compact} />
          <StatCard label="Cost Var" value={`${project.costVariancePct > 0 ? '+' : ''}${project.costVariancePct}%`} compact={compact} />
          <StatCard label="Safety Index" value={project.safetyIndex} compact={compact} />
        </div>
        <ResponsiveContainer width="100%" height={chartHeight}>
          <LineChart data={project.weeklyHealth}>
            <XAxis dataKey="week" axisLine={false} tickLine={false} tick={{ fontSize: 11 }} />
            <YAxis domain={[50, 100]} axisLine={false} tickLine={false} tick={{ fontSize: 11 }} />
            <Tooltip />
            <Line type="monotone" dataKey="health" stroke="#3b82f6" strokeWidth={2} dot={{ r: 3 }} />
            <Line type="monotone" dataKey="schedule" stroke="#10b981" strokeWidth={1} dot={false} />
            <Line type="monotone" dataKey="cost" stroke="#f59e0b" strokeWidth={1} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </Tile>

      {/* Milestones */}
      <Tile
        title="Milestones"
        icon={Calendar}
        className="col-span-12 lg:col-span-4"
        compact={compact}
      >
        <div className="space-y-2">
          {project.milestones.slice(0, listLimit).map((ms, idx) => (
            <div key={idx} className={`flex items-center gap-3 ${compact ? 'p-2' : 'p-2'}`}>
              <div className={`w-3 h-3 rounded-full ${getMilestoneColor(ms.status)}`} />
              <div className="flex-1 min-w-0">
                <p className={`font-medium text-gray-900 dark:text-white truncate ${compact ? 'text-xs' : 'text-sm'}`}>
                  {ms.name}
                </p>
                <p className={`text-gray-500 dark:text-gray-400 ${compact ? 'text-xs' : 'text-xs'}`}>{ms.due}</p>
              </div>
              <span className={`text-xs px-2 py-0.5 rounded-full capitalize
                ${ms.status === 'completed' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400' :
                  ms.status === 'on-track' ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400' :
                  ms.status === 'at-risk' ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400' :
                  'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'}`}>
                {ms.status}
              </span>
            </div>
          ))}
        </div>
      </Tile>

      {/* Progress by Zone */}
      <Tile
        title="Progress by Zone"
        icon={MapPin}
        className="col-span-12"
        compact={compact}
      >
        <div className="grid grid-cols-3 gap-4">
          {project.zones.map((zone) => (
            <div
              key={zone.zone}
              className={`${compact ? 'p-3' : 'p-4'} rounded-xl bg-gray-50 dark:bg-gray-700/50 text-center cursor-pointer
                hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors`}
              onClick={() => onOpenDrawer(
                <div className="space-y-4">
                  <div className="text-center">
                    <div className="text-5xl font-bold text-blue-600 mb-2">{zone.pct}%</div>
                    <div className="text-gray-500 dark:text-gray-400">Complete</div>
                  </div>
                  <div className="flex justify-center gap-4">
                    <div className="text-center">
                      <div className="text-2xl font-bold text-amber-500">{zone.blockers}</div>
                      <div className="text-sm text-gray-500">Blockers</div>
                    </div>
                  </div>
                </div>,
                `Zone ${zone.zone} Details`
              )}
            >
              <div className={`font-bold text-gray-400 dark:text-gray-500 ${compact ? 'text-lg mb-1' : 'text-xl mb-2'}`}>
                Zone {zone.zone}
              </div>
              <div className={`font-bold text-gray-900 dark:text-white ${compact ? 'text-2xl' : 'text-4xl'}`}>
                {zone.pct}%
              </div>
              {zone.blockers > 0 && (
                <div className={`mt-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-900/30
                  text-amber-700 dark:text-amber-400 ${compact ? 'text-xs' : 'text-sm'}`}>
                  <AlertCircle className="w-3 h-3" />
                  {zone.blockers} blocker{zone.blockers > 1 ? 's' : ''}
                </div>
              )}
            </div>
          ))}
        </div>
      </Tile>

      {/* Constraints */}
      <Tile
        title="Constraints"
        subtitle={`${project.constraints.length} Active`}
        icon={AlertTriangle}
        className="col-span-12 lg:col-span-7"
        compact={compact}
      >
        {project.constraints.length === 0 ? (
          <div className={`text-center ${compact ? 'py-4' : 'py-8'} text-gray-500 dark:text-gray-400`}>
            <CheckCircle2 className="w-8 h-8 mx-auto mb-2 text-emerald-500" />
            <p>No active constraints</p>
          </div>
        ) : (
          <div className="space-y-2">
            {project.constraints.slice(0, listLimit).map((c) => (
              <div key={c.id} className={`${compact ? 'p-2' : 'p-3'} rounded-lg border ${getSeverityColor(c.severity)}`}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className={`font-medium ${compact ? 'text-xs' : 'text-sm'}`}>{c.description}</p>
                    <p className={`text-gray-500 dark:text-gray-400 ${compact ? 'text-xs' : 'text-xs'}`}>
                      {c.owner} • ETA: {c.eta}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </Tile>

      {/* Action Board */}
      <Tile
        title="Action Board"
        subtitle={`${project.actionBoard.filter(a => a.status !== 'closed').length} Open`}
        icon={ClipboardList}
        className="col-span-12 lg:col-span-5"
        compact={compact}
      >
        <div className="space-y-2">
          {project.actionBoard.slice(0, listLimit).map((action) => (
            <div
              key={action.id}
              className={`flex items-center gap-3 ${compact ? 'p-2' : 'p-3'} rounded-lg bg-gray-50 dark:bg-gray-700/50`}
            >
              <div className={`w-2 h-2 rounded-full ${
                action.status === 'closed' ? 'bg-emerald-500' :
                action.status === 'in-progress' ? 'bg-blue-500' : 'bg-gray-400'
              }`} />
              <div className="flex-1 min-w-0">
                <p className={`font-medium text-gray-900 dark:text-white truncate ${compact ? 'text-xs' : 'text-sm'}`}>
                  {action.action}
                </p>
                <p className={`text-gray-500 dark:text-gray-400 ${compact ? 'text-xs' : 'text-xs'}`}>
                  {action.ownerDept} • {action.eta}
                </p>
              </div>
            </div>
          ))}
        </div>
      </Tile>
    </div>
  );
}

function DeptMode({
  project,
  dept,
  setDept,
  compact,
  onOpenDrawer
}: {
  project: Project;
  dept: Department;
  setDept: (d: Department) => void;
  compact?: boolean;
  onOpenDrawer: (content: ReactNode, title: string) => void;
}) {
  const getMetricsForDept = (d: Department) => {
    const kpis = project.departmentKpis;
    switch (d) {
      case 'QC':
        return {
          icon: CheckCircle2,
          metrics: [
            { key: 'openNCRs', label: 'Open NCRs', ...kpis.QC.openNCRs },
            { key: 'itpPassRate', label: 'ITP Pass Rate', ...kpis.QC.itpPassRate },
            { key: 'wirAgingDays', label: 'WIR Aging (days)', ...kpis.QC.wirAgingDays },
            { key: 'reworkCostPct', label: 'Rework Cost', ...kpis.QC.reworkCostPct },
          ],
        };
      case 'HSE':
        return {
          icon: HardHat,
          metrics: [
            { key: 'nearMiss', label: 'Near Miss', ...kpis.HSE.nearMiss },
            { key: 'lti', label: 'LTI', ...kpis.HSE.lti },
            { key: 'ptwCompliancePct', label: 'PTW Compliance', ...kpis.HSE.ptwCompliancePct },
            { key: 'obsClosurePct', label: 'Obs Closure Rate', ...kpis.HSE.obsClosurePct },
          ],
        };
      case 'PCM':
        return {
          icon: Package,
          metrics: [
            { key: 'rfiPending', label: 'RFI Pending', ...kpis.PCM.rfiPending },
            { key: 'submittalsOnTrackPct', label: 'Submittals On Track', ...kpis.PCM.submittalsOnTrackPct },
            { key: 'longLeadEtaDays', label: 'Long Lead ETA (days)', ...kpis.PCM.longLeadEtaDays },
            { key: 'deliveriesToday', label: 'Deliveries Today', ...kpis.PCM.deliveriesToday },
          ],
        };
    }
  };

  const deptIcons = {
    QC: CheckCircle2,
    HSE: HardHat,
    PCM: Package,
  };

  const config = getMetricsForDept(dept);
  const DeptIcon = config.icon;

  return (
    <div className="grid grid-cols-12 gap-4">
      {/* Department Selector */}
      <Tile
        title="Department Lens"
        subtitle={project.name}
        icon={Building2}
        className="col-span-12"
        compact={compact}
      >
        <div className="flex flex-wrap gap-3">
          {(['QC', 'HSE', 'PCM'] as Department[]).map((d) => {
            const Icon = deptIcons[d];
            const isActive = d === dept;
            return (
              <button
                key={d}
                onClick={() => setDept(d)}
                className={`flex items-center gap-2 ${compact ? 'px-4 py-2' : 'px-6 py-3'} rounded-xl font-semibold transition-all
                  ${isActive
                    ? d === 'QC' ? 'bg-blue-600 text-white' :
                      d === 'HSE' ? 'bg-emerald-600 text-white' :
                      'bg-purple-600 text-white'
                    : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
                  }`}
              >
                <Icon className={compact ? 'w-4 h-4' : 'w-5 h-5'} />
                {d}
              </button>
            );
          })}
        </div>
      </Tile>

      {/* KPI Cards */}
      {config.metrics.map((metric) => {
        const isGood = metric.trend === 'down' && metric.value <= metric.target ||
                       metric.trend === 'up' && metric.value >= metric.target ||
                       metric.trend === 'stable' && metric.value <= metric.target;

        return (
          <Tile
            key={metric.key}
            title={metric.label}
            icon={DeptIcon}
            className="col-span-12 lg:col-span-6"
            compact={compact}
            onClick={() => onOpenDrawer(
              <div className="space-y-4">
                <div className="text-center">
                  <div className={`text-5xl font-bold ${isGood ? 'text-emerald-500' : 'text-red-500'}`}>
                    {metric.value}{metric.unit || ''}
                  </div>
                  <div className="text-gray-500 dark:text-gray-400 mt-2">Target: {metric.target}{metric.unit || ''}</div>
                </div>
                <div className="flex justify-center">
                  {getTrendIcon(metric.trend)}
                  <span className="ml-2 text-gray-600 dark:text-gray-400">
                    {metric.trend === 'up' ? 'Increasing' : metric.trend === 'down' ? 'Decreasing' : 'Stable'}
                  </span>
                </div>
              </div>,
              metric.label
            )}
          >
            <div className="flex items-center justify-between">
              <div>
                <div className={`font-bold ${isGood ? 'text-emerald-500' : 'text-red-500'} ${compact ? 'text-3xl' : 'text-4xl'}`}>
                  {metric.value}{metric.unit || ''}
                </div>
                <div className={`text-gray-500 dark:text-gray-400 ${compact ? 'text-xs' : 'text-sm'}`}>
                  Target: {metric.target}{metric.unit || ''}
                </div>
              </div>
              <div className="flex items-center gap-1">
                {getTrendIcon(metric.trend)}
                <span className="text-xs text-gray-500 dark:text-gray-400 capitalize">{metric.trend}</span>
              </div>
            </div>
          </Tile>
        );
      })}
    </div>
  );
}

function IncidentMode({
  incident,
  projects,
  compact,
  onOpenDrawer
}: {
  incident: Incident;
  projects: Project[];
  compact?: boolean;
  onOpenDrawer: (content: ReactNode, title: string) => void;
}) {
  const project = projects.find(p => p.id === incident.projectId);
  const listLimit = compact ? 4 : 7;

  return (
    <div className="grid grid-cols-12 gap-4">
      {/* Incident Overview */}
      <Tile
        title="Active Incident"
        subtitle={incident.category}
        icon={ShieldAlert}
        className="col-span-12 lg:col-span-8"
        compact={compact}
        right={
          <span className={`px-3 py-1 rounded-full text-sm font-medium capitalize ${getSeverityColor(incident.severity)}`}>
            {incident.severity}
          </span>
        }
      >
        <div className={`${compact ? 'p-3' : 'p-4'} rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 mb-4`}>
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-6 h-6 text-red-500 flex-shrink-0 mt-0.5" />
            <div>
              <p className={`font-medium text-red-800 dark:text-red-200 ${compact ? 'text-sm' : ''}`}>
                {incident.description}
              </p>
              <div className={`flex flex-wrap gap-4 mt-2 text-red-600 dark:text-red-300 ${compact ? 'text-xs' : 'text-sm'}`}>
                <span>Project: {project?.name}</span>
                <span>Time: {incident.time}</span>
                <span className="capitalize">Status: {incident.status}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Timeline */}
        <h4 className={`font-semibold text-gray-900 dark:text-white mb-3 ${compact ? 'text-sm' : ''}`}>
          Escalation Timeline
        </h4>
        <div className="relative">
          <div className="absolute left-3 top-0 bottom-0 w-0.5 bg-gray-200 dark:bg-gray-700" />
          <div className="space-y-3">
            {incident.timeline.slice(0, listLimit).map((event, idx) => (
              <div key={idx} className="flex items-start gap-3 relative">
                <div className={`w-6 h-6 rounded-full flex items-center justify-center z-10
                  ${idx === 0 ? 'bg-red-500' : 'bg-gray-300 dark:bg-gray-600'}`}>
                  <Clock className="w-3 h-3 text-white" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className={`font-medium text-gray-900 dark:text-white ${compact ? 'text-xs' : 'text-sm'}`}>
                      {event.time}
                    </span>
                    {event.owner && (
                      <span className={`text-gray-500 dark:text-gray-400 ${compact ? 'text-xs' : 'text-xs'}`}>
                        • {event.owner}
                      </span>
                    )}
                  </div>
                  <p className={`text-gray-600 dark:text-gray-400 ${compact ? 'text-xs' : 'text-sm'}`}>
                    {event.event}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </Tile>

      {/* Response Actions */}
      <Tile
        title="Response Actions"
        subtitle={`${incident.responseActions.filter(a => a.status !== 'done').length} Pending`}
        icon={Zap}
        className="col-span-12 lg:col-span-4"
        compact={compact}
      >
        <div className="space-y-2">
          {incident.responseActions.map((action, idx) => (
            <div
              key={idx}
              className={`${compact ? 'p-2' : 'p-3'} rounded-lg bg-gray-50 dark:bg-gray-700/50 cursor-pointer
                hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors`}
              onClick={() => onOpenDrawer(
                <div className="space-y-4">
                  <p className="text-gray-700 dark:text-gray-300">{action.action}</p>
                  <div className="flex gap-4 text-sm">
                    <span>Owner: {action.owner}</span>
                    <span className="capitalize">Status: {action.status}</span>
                  </div>
                </div>,
                'Response Action'
              )}
            >
              <div className="flex items-start gap-2">
                <div className={`w-2 h-2 rounded-full mt-1.5 flex-shrink-0 ${
                  action.status === 'done' ? 'bg-emerald-500' :
                  action.status === 'in-progress' ? 'bg-blue-500' : 'bg-gray-400'
                }`} />
                <div className="flex-1 min-w-0">
                  <p className={`font-medium text-gray-900 dark:text-white ${compact ? 'text-xs' : 'text-sm'}`}>
                    {action.action}
                  </p>
                  <p className={`text-gray-500 dark:text-gray-400 ${compact ? 'text-xs' : 'text-xs'}`}>
                    {action.owner}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </Tile>
    </div>
  );
}

// ============================================================================
// DRAWER
// ============================================================================
function Drawer({
  open,
  onClose,
  title,
  children
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}) {
  useEffect(() => {
    if (open) {
      document.body.style.overflow = 'hidden';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 z-40"
            onClick={onClose}
          />
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="fixed right-0 top-0 bottom-0 w-full max-w-lg bg-white dark:bg-gray-800 shadow-2xl z-50
              flex flex-col"
          >
            <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">{title}</h2>
              <button
                onClick={onClose}
                className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
              >
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4">
              {children}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

// ============================================================================
// INFO BLOCK
// ============================================================================
function InfoBlock() {
  return (
    <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-xl p-4 mb-4">
      <h3 className="font-semibold text-blue-800 dark:text-blue-200 mb-2 flex items-center gap-2">
        <Users className="w-5 h-5" />
        What this demo is showing
      </h3>
      <p className="text-sm text-blue-700 dark:text-blue-300 mb-2">
        This is a Mission Control Demo for executive control rooms. It simulates a multi-project portfolio
        with real-time KPIs, drill-down capabilities, and gesture support for large displays.
      </p>
      <ul className="text-sm text-blue-600 dark:text-blue-400 space-y-1">
        <li>• <strong>Executive:</strong> Program health, risks, decisions, project leaderboard</li>
        <li>• <strong>Operations:</strong> Selected project details, zones, milestones, constraints</li>
        <li>• <strong>Department:</strong> QC/HSE/PCM KPIs with trends</li>
        <li>• <strong>Incident:</strong> Active incident timeline and response actions</li>
      </ul>
      <p className="text-xs text-blue-500 dark:text-blue-400 mt-3">
        Keyboard: ←/→ change mode • ↑/↓ cycle projects • W toggle wall • Esc close drawer
      </p>
    </div>
  );
}

// ============================================================================
// FOOTER
// ============================================================================
function Footer() {
  return (
    <footer className="bg-gray-50 dark:bg-gray-800/50 border-t border-gray-200 dark:border-gray-700 px-4 py-3">
      <div className="flex items-center justify-between text-sm text-gray-500 dark:text-gray-400">
        <span>Mission Control Demo • Gulf Region Capital Projects</span>
        <span>Last updated: {new Date().toLocaleTimeString()}</span>
      </div>
    </footer>
  );
}

// ============================================================================
// MAIN APP
// ============================================================================
function App() {
  const { getParams, setParams } = useURLParams();
  const initialParams = getParams();

  const [mode, setMode] = useState<Mode>(initialParams.mode);
  const [wall, setWall] = useState(initialParams.wall);
  const [dark, setDark] = useState(() => {
    if (typeof window !== 'undefined') {
      return window.matchMedia('(prefers-color-scheme: dark)').matches;
    }
    return false;
  });
  const [selectedProjectId, setSelectedProjectId] = useState(initialParams.project);
  const [selectedDept, setSelectedDept] = useState<Department>('QC');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerContent, setDrawerContent] = useState<ReactNode>(null);
  const [drawerTitle, setDrawerTitle] = useState('');

  // Live data simulation (wall mode only)
  const [liveProjects, setLiveProjects] = useState(PROJECTS);

  useEffect(() => {
    if (!wall) return;

    const interval = setInterval(() => {
      setLiveProjects(prev => prev.map(p => ({
        ...p,
        healthScore: Math.max(50, Math.min(100, p.healthScore + (Math.random() > 0.5 ? 1 : -1))),
        safetyIndex: Math.max(70, Math.min(100, p.safetyIndex + (Math.random() > 0.5 ? 1 : -1))),
      })));
    }, 5000);

    return () => clearInterval(interval);
  }, [wall]);

  const projects = wall ? liveProjects : PROJECTS;
  const selectedProject = projects.find(p => p.id === selectedProjectId) || projects[0];

  // Update URL when state changes
  useEffect(() => {
    setParams({ wall, mode, project: selectedProjectId });
  }, [wall, mode, selectedProjectId, setParams]);

  // Lock body scroll in wall mode
  useEffect(() => {
    if (wall) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [wall]);

  // Dark mode class
  useEffect(() => {
    if (dark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [dark]);

  // Mode handlers
  const modes: Mode[] = ['exec', 'ops', 'dept', 'incident'];
  const cycleMode = (dir: 1 | -1) => {
    const idx = modes.indexOf(mode);
    const next = (idx + dir + modes.length) % modes.length;
    setMode(modes[next]);
  };

  const cycleProject = (dir: 1 | -1) => {
    const idx = projects.findIndex(p => p.id === selectedProjectId);
    const next = (idx + dir + projects.length) % projects.length;
    setSelectedProjectId(projects[next].id);
  };

  const cycleDept = (dir: 1 | -1) => {
    const depts: Department[] = ['QC', 'HSE', 'PCM'];
    const idx = depts.indexOf(selectedDept);
    const next = (idx + dir + depts.length) % depts.length;
    setSelectedDept(depts[next]);
  };

  // Gesture handling
  const { handlePointerDown, handlePointerUp } = useSwipe({
    onLeft: () => cycleMode(1),
    onRight: () => cycleMode(-1),
    onUp: () => mode === 'dept' ? cycleDept(-1) : cycleProject(-1),
    onDown: () => mode === 'dept' ? cycleDept(1) : cycleProject(1),
    enabled: wall,
  });

  // Keyboard shortcuts
  useHotkeys({
    'arrowleft': () => cycleMode(-1),
    'arrowright': () => cycleMode(1),
    'arrowup': () => mode === 'dept' ? cycleDept(-1) : cycleProject(-1),
    'arrowdown': () => mode === 'dept' ? cycleDept(1) : cycleProject(1),
    'w': () => setWall(w => !w),
    'escape': () => setDrawerOpen(false),
  });

  const openDrawer = (content: ReactNode, title: string) => {
    setDrawerContent(content);
    setDrawerTitle(title);
    setDrawerOpen(true);
  };

  const handleProjectSelect = (id: string) => {
    setSelectedProjectId(id);
    setMode('ops');
  };

  const compact = wall;

  return (
    <div
      className={`min-h-screen flex flex-col bg-gray-100 dark:bg-gray-900 ${wall ? 'h-screen overflow-hidden' : ''}`}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
    >
      <TopBar
        mode={mode}
        setMode={setMode}
        wall={wall}
        setWall={setWall}
        dark={dark}
        setDark={setDark}
        selectedProject={selectedProject}
        selectedDept={mode === 'dept' ? selectedDept : null}
        compact={compact}
      />

      <main className={`flex-1 ${wall ? 'overflow-hidden' : 'overflow-auto'}`}>
        <div className={`${wall ? 'h-full' : ''}`}>
          <div className={`${compact ? 'p-3' : 'p-4 md:p-6'} ${wall ? 'h-full flex flex-col' : ''}`}>
            {/* Info Block - hidden in wall mode */}
            {!wall && <InfoBlock />}

            {/* Project Selector - shown in ops/dept modes */}
            {(mode === 'ops' || mode === 'dept') && (
              <div className={`${compact ? 'mb-3' : 'mb-4'}`}>
                <ProjectSelector
                  projects={projects}
                  selectedId={selectedProjectId}
                  onSelect={setSelectedProjectId}
                  compact={compact}
                />
              </div>
            )}

            {/* Mode Content */}
            <div className={wall ? 'flex-1 overflow-hidden' : ''}>
              <AnimatePresence mode="wait">
                <motion.div
                  key={mode}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.2 }}
                  className={wall ? 'h-full' : ''}
                >
                  {mode === 'exec' && (
                    <ExecutiveMode
                      projects={projects}
                      risks={RISKS}
                      decisions={DECISIONS}
                      onProjectSelect={handleProjectSelect}
                      compact={compact}
                      onOpenDrawer={openDrawer}
                    />
                  )}
                  {mode === 'ops' && (
                    <OpsMode
                      project={selectedProject}
                      compact={compact}
                      onOpenDrawer={openDrawer}
                    />
                  )}
                  {mode === 'dept' && (
                    <DeptMode
                      project={selectedProject}
                      dept={selectedDept}
                      setDept={setSelectedDept}
                      compact={compact}
                      onOpenDrawer={openDrawer}
                    />
                  )}
                  {mode === 'incident' && (
                    <IncidentMode
                      incident={ACTIVE_INCIDENT}
                      projects={projects}
                      compact={compact}
                      onOpenDrawer={openDrawer}
                    />
                  )}
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>
      </main>

      {/* Footer - hidden in wall mode */}
      {!wall && <Footer />}

      {/* Drawer */}
      <Drawer open={drawerOpen} onClose={() => setDrawerOpen(false)} title={drawerTitle}>
        {drawerContent}
      </Drawer>
    </div>
  );
}

export default App;
