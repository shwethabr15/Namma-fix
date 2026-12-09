import { NextFunction, Request, Response } from 'express';
import mongoose from 'mongoose';
import { AuthenticatedRequest } from '../middleware/auth.ts';
import { ActivityLog } from '../models/ActivityLog.ts';
import { Complaint } from '../models/Complaint.ts';
import { Department } from '../models/Department.ts';
import { User } from '../models/User.ts';

function buildRoleMatchFilter(user?: AuthenticatedRequest['user']): Record<string, unknown> {
  if (!user || user.role === 'admin') {
    return {};
  }
  if (user.role === 'citizen') {
    return { citizenId: user._id };
  }
  if (user.role === 'official') {
    const deptId =
      typeof user.department === 'object' &&
      user.department !== null &&
      '_id' in (user.department as unknown as Record<string, unknown>)
        ? (user.department as unknown as { _id: mongoose.Types.ObjectId })._id
        : user.department;
    if (deptId) {
      return { $or: [{ assignedOfficial: user._id }, { assignedDepartment: deptId }] };
    }
    return { assignedOfficial: user._id };
  }
  return {};
}

export async function getPublicSummary(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const [totalComplaints, resolvedComplaints, activeDepartments, areaStats] = await Promise.all([
      Complaint.countDocuments(),
      Complaint.countDocuments({ status: 'Resolved' }),
      Department.countDocuments({ isActive: true }),
      Complaint.aggregate([
        { $group: { _id: '$area', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 5 },
      ]),
    ]);

    res.status(200).json({
      totalComplaints,
      resolvedComplaints,
      activeDepartments,
      resolutionRate:
        totalComplaints > 0 ? Math.round((resolvedComplaints / totalComplaints) * 100) : 0,
      topAreas: areaStats.map((a) => ({ area: a._id, count: a.count })),
    });
  } catch (err) {
    next(err);
  }
}

export async function getDashboardAnalytics(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Authentication required.' });
      return;
    }

    const matchFilter = buildRoleMatchFilter(req.user);
    const now = new Date();

    const [
      statusCounts,
      overdueCount,
      resolutionTimeAgg,
      areaBreakdown,
      departmentPerf,
      userCounts,
    ] = await Promise.all([
      Complaint.aggregate([
        { $match: matchFilter },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      Complaint.countDocuments({
        ...matchFilter,
        dueAt: { $lt: now },
        status: { $nin: ['Resolved', 'Rejected'] },
      }),
      Complaint.aggregate([
        { $match: { ...matchFilter, status: 'Resolved', resolvedAt: { $ne: null } } },
        {
          $project: {
            hoursToResolve: {
              $divide: [{ $subtract: ['$resolvedAt', '$createdAt'] }, 1000 * 60 * 60],
            },
          },
        },
        {
          $group: {
            _id: null,
            avgHours: { $avg: '$hoursToResolve' },
            count: { $sum: 1 },
          },
        },
      ]),
      Complaint.aggregate([
        { $match: matchFilter },
        {
          $group: {
            _id: '$area',
            total: { $sum: 1 },
            resolved: { $sum: { $cond: [{ $eq: ['$status', 'Resolved'] }, 1, 0] } },
            pending: {
              $sum: { $cond: [{ $not: [{ $in: ['$status', ['Resolved', 'Rejected']] }] }, 1, 0] },
            },
          },
        },
        { $sort: { total: -1 } },
        { $limit: 12 },
      ]),
      req.user.role === 'admin'
        ? Complaint.aggregate([
            { $match: { assignedDepartment: { $ne: null } } },
            {
              $group: {
                _id: '$assignedDepartment',
                total: { $sum: 1 },
                resolved: { $sum: { $cond: [{ $eq: ['$status', 'Resolved'] }, 1, 0] } },
                inProgress: { $sum: { $cond: [{ $eq: ['$status', 'In Progress'] }, 1, 0] } },
                pending: {
                  $sum: {
                    $cond: [{ $in: ['$status', ['Submitted', 'Acknowledged', 'Assigned']] }, 1, 0],
                  },
                },
              },
            },
            {
              $lookup: {
                from: 'departments',
                localField: '_id',
                foreignField: '_id',
                as: 'dept',
              },
            },
            { $unwind: '$dept' },
            {
              $project: {
                departmentId: '$_id',
                departmentName: '$dept.departmentName',
                code: '$dept.code',
                total: 1,
                resolved: 1,
                inProgress: 1,
                pending: 1,
                resolutionRate: {
                  $cond: [
                    { $gt: ['$total', 0] },
                    { $round: [{ $multiply: [{ $divide: ['$resolved', '$total'] }, 100] }, 0] },
                    0,
                  ],
                },
              },
            },
            { $sort: { total: -1 } },
          ])
        : Promise.resolve([]),
      req.user.role === 'admin'
        ? User.aggregate([{ $group: { _id: '$role', count: { $sum: 1 } } }])
        : Promise.resolve([]),
    ]);

    const statusMap: Record<string, number> = {
      Submitted: 0,
      Acknowledged: 0,
      Assigned: 0,
      'In Progress': 0,
      Resolved: 0,
      Rejected: 0,
    };

    let total = 0;
    for (const item of statusCounts) {
      statusMap[item._id] = item.count;
      total += item.count;
    }

    const pendingCount =
      (statusMap.Submitted || 0) + (statusMap.Acknowledged || 0) + (statusMap.Assigned || 0);
    const inProgressCount = statusMap['In Progress'] || 0;
    const resolvedCount = statusMap.Resolved || 0;
    const rejectedCount = statusMap.Rejected || 0;
    const avgResolutionHours = resolutionTimeAgg[0]?.avgHours
      ? Math.round(resolutionTimeAgg[0].avgHours * 10) / 10
      : 0;

    const statusDistribution = Object.entries(statusMap).map(([status, count]) => ({
      status,
      count,
    }));

    const roleCounts: Record<string, number> = { citizen: 0, official: 0, admin: 0 };
    for (const r of userCounts as Array<{ _id: string; count: number }>) {
      roleCounts[r._id] = r.count;
    }

    res.status(200).json({
      summary: {
        total,
        pending: pendingCount,
        inProgress: inProgressCount,
        resolved: resolvedCount,
        rejected: rejectedCount,
        overdue: overdueCount,
        avgResolutionHours,
        resolutionRate: total > 0 ? Math.round((resolvedCount / total) * 100) : 0,
      },
      statusDistribution,
      areaBreakdown: areaBreakdown.map((a) => ({
        area: a._id,
        total: a.total,
        resolved: a.resolved,
        pending: a.pending,
      })),
      departmentPerformance: departmentPerf,
      userCounts: roleCounts,
    });
  } catch (err) {
    next(err);
  }
}

export async function getCategoryAnalytics(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const matchFilter = buildRoleMatchFilter(req.user);
    const categories = await Complaint.aggregate([
      { $match: matchFilter },
      {
        $group: {
          _id: '$category',
          total: { $sum: 1 },
          resolved: { $sum: { $cond: [{ $eq: ['$status', 'Resolved'] }, 1, 0] } },
          pending: {
            $sum: { $cond: [{ $not: [{ $in: ['$status', ['Resolved', 'Rejected']] }] }, 1, 0] },
          },
        },
      },
      { $sort: { total: -1 } },
    ]);

    res.status(200).json({
      categories: categories.map((c) => ({
        category: c._id,
        total: c.total,
        resolved: c.resolved,
        pending: c.pending,
      })),
    });
  } catch (err) {
    next(err);
  }
}

export async function getMonthlyAnalytics(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const matchFilter = buildRoleMatchFilter(req.user);
    const monthly = await Complaint.aggregate([
      { $match: matchFilter },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' },
          },
          submitted: { $sum: 1 },
          resolved: { $sum: { $cond: [{ $eq: ['$status', 'Resolved'] }, 1, 0] } },
          pending: {
            $sum: { $cond: [{ $not: [{ $in: ['$status', ['Resolved', 'Rejected']] }] }, 1, 0] },
          },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
      { $limit: 12 },
    ]);

    const monthNames = [
      'Jan',
      'Feb',
      'Mar',
      'Apr',
      'May',
      'Jun',
      'Jul',
      'Aug',
      'Sep',
      'Oct',
      'Nov',
      'Dec',
    ];

    res.status(200).json({
      monthly: monthly.map((m) => ({
        month: `${monthNames[(m._id.month - 1) % 12]} ${m._id.year}`,
        submitted: m.submitted,
        resolved: m.resolved,
        pending: m.pending,
      })),
    });
  } catch (err) {
    next(err);
  }
}

export async function getActivityLogs(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const limit = Math.min(100, Math.max(10, Number.parseInt(String(req.query.limit || '50'), 10) || 50));
    const logs = await ActivityLog.find()
      .populate('userId', 'name email role')
      .sort({ timestamp: -1 })
      .limit(limit);

    res.status(200).json({ logs });
  } catch (err) {
    next(err);
  }
}
