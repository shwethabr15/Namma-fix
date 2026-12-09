export type UserRole = 'citizen' | 'official' | 'admin';

export type ComplaintPriority = 'Low' | 'Medium' | 'High' | 'Critical';

export type ComplaintStatus =
  | 'Submitted'
  | 'Acknowledged'
  | 'Assigned'
  | 'In Progress'
  | 'Resolved'
  | 'Rejected';

export interface DepartmentRef {
  _id: string;
  departmentName: string;
  code: string;
  description?: string;
  categories?: string[];
  officials?: Array<{
    _id: string;
    name: string;
    email: string;
    phone?: string;
    isActive?: boolean;
  }>;
  isActive?: boolean;
  stats?: {
    total: number;
    resolved: number;
    active: number;
  };
}

export interface CategoryItem {
  _id: string;
  name: string;
  description: string;
  defaultDepartment?: DepartmentRef | null;
  slaHours: number;
  isActive: boolean;
}

export interface User {
  _id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  department?: DepartmentRef | null;
  wardArea?: string;
  isActive: boolean;
  createdAt: string;
}

export interface ComplaintRemark {
  _id?: string;
  text: string;
  status: ComplaintStatus;
  updatedBy: string;
  updatedByName: string;
  updatedByRole: string;
  createdAt: string;
}

export interface Complaint {
  _id: string;
  complaintId: string;
  citizenId: {
    _id: string;
    name: string;
    email: string;
    phone?: string;
    wardArea?: string;
  };
  title: string;
  description: string;
  category: string;
  priority: ComplaintPriority;
  location: string;
  area: string;
  images: string[];
  assignedDepartment?: DepartmentRef | null;
  assignedOfficial?: {
    _id: string;
    name: string;
    email: string;
    phone?: string;
  } | null;
  status: ComplaintStatus;
  remarks: ComplaintRemark[];
  rejectionReason?: string;
  resolutionEvidence: string[];
  resolvedAt?: string | null;
  dueAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface NotificationItem {
  _id: string;
  userId: string;
  title: string;
  message: string;
  complaintId?: string | null;
  complaintCode?: string;
  isRead: boolean;
  createdAt: string;
}

export interface ActivityLogItem {
  _id: string;
  userId?: {
    _id: string;
    name: string;
    email: string;
    role: UserRole;
  } | null;
  action: string;
  details: string;
  complaintId?: string | null;
  complaintCode?: string;
  timestamp: string;
}

export interface DashboardAnalytics {
  summary: {
    total: number;
    pending: number;
    inProgress: number;
    resolved: number;
    rejected: number;
    overdue: number;
    avgResolutionHours: number;
    resolutionRate: number;
  };
  statusDistribution: Array<{ status: string; count: number }>;
  areaBreakdown: Array<{ area: string; total: number; resolved: number; pending: number }>;
  departmentPerformance: Array<{
    departmentId: string;
    departmentName: string;
    code: string;
    total: number;
    resolved: number;
    inProgress: number;
    pending: number;
    resolutionRate: number;
  }>;
  userCounts: Record<UserRole, number>;
}
