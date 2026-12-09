import bcrypt from 'bcryptjs';
import { env } from '../config/env.ts';
import { ActivityLog } from '../models/ActivityLog.ts';
import { Category } from '../models/Category.ts';
import { Complaint, ComplaintStatus } from '../models/Complaint.ts';
import { Department } from '../models/Department.ts';
import { Notification } from '../models/Notification.ts';
import { User } from '../models/User.ts';

const DEPARTMENTS_FIXTURE = [
  {
    departmentName: 'BBMP Roads & Infrastructure',
    code: 'BBMP-ROADS',
    description:
      'Responsible for arterial road resurfacing, pothole remediation, and pedestrian footpath repairs across Bengaluru wards.',
    categories: ['Potholes & Damaged Roads', 'Damaged Footpaths'],
  },
  {
    departmentName: 'BBMP Solid Waste & Sanitation',
    code: 'BBMP-SWM',
    description:
      'Manages municipal waste collection, black-spot clearance, street sweeping, and public toilet maintenance.',
    categories: ['Garbage & Waste Disposal', 'Public Toilet Maintenance'],
  },
  {
    departmentName: 'BWSSB Water & Drainage',
    code: 'BWSSB-WD',
    description:
      'Handles Cauvery drinking water pipeline leaks, supply pressure issues, and underground stormwater/sewerage drains.',
    categories: ['Water Leakage & Shortage', 'Drainage Blockage'],
  },
  {
    departmentName: 'BESCOM Streetlighting Wing',
    code: 'BESCOM-SL',
    description:
      'Maintains LED streetlamps, high-mast junction poles, and feeder timers across residential streets and ring roads.',
    categories: ['Broken Streetlights'],
  },
  {
    departmentName: 'Bengaluru Lake Restoration Authority',
    code: 'BLRA-ENV',
    description:
      'Protects urban lakes, diversion channels, wetland bunds, and monitors untreated sewage discharge prevention.',
    categories: ['Lake Pollution'],
  },
];

const CATEGORIES_FIXTURE = [
  {
    name: 'Potholes & Damaged Roads',
    description: 'Deep carriageway potholes, crumbling asphalt, and sunken utility trench patches.',
    deptCode: 'BBMP-ROADS',
    slaHours: 48,
  },
  {
    name: 'Garbage & Waste Disposal',
    description: 'Uncollected garbage mounds, overflowing bin points, and illegal construction dumping.',
    deptCode: 'BBMP-SWM',
    slaHours: 24,
  },
  {
    name: 'Water Leakage & Shortage',
    description: 'Burst supply mains, continuous valve leakage, or disrupted ward water supply.',
    deptCode: 'BWSSB-WD',
    slaHours: 24,
  },
  {
    name: 'Drainage Blockage',
    description: 'Clogged stormwater grates, overflowing manholes, and stagnant drain water.',
    deptCode: 'BWSSB-WD',
    slaHours: 36,
  },
  {
    name: 'Broken Streetlights',
    description: 'Non-functional streetlamps, flickering LEDs, or damaged light poles.',
    deptCode: 'BESCOM-SL',
    slaHours: 48,
  },
  {
    name: 'Public Toilet Maintenance',
    description: 'Sanitation, water supply, and structural repairs for BBMP e-toilets and public restrooms.',
    deptCode: 'BBMP-SWM',
    slaHours: 36,
  },
  {
    name: 'Lake Pollution',
    description: 'Sewage inflow, foam formation, weed overgrowth, or waste dumping along lake bunds.',
    deptCode: 'BLRA-ENV',
    slaHours: 72,
  },
  {
    name: 'Damaged Footpaths',
    description: 'Broken concrete slabs, exposed cables, and encroached or uneven pedestrian walkways.',
    deptCode: 'BBMP-ROADS',
    slaHours: 72,
  },
];

export async function seedBaselineTaxonomy(): Promise<void> {
  const deptCount = await Department.countDocuments();
  if (deptCount === 0) {
    await Department.insertMany(DEPARTMENTS_FIXTURE);
  }

  const catCount = await Category.countDocuments();
  if (catCount === 0) {
    const depts = await Department.find();
    const deptByCode = new Map(depts.map((d) => [d.code, d._id]));
    await Category.insertMany(
      CATEGORIES_FIXTURE.map((c) => ({
        name: c.name,
        description: c.description,
        defaultDepartment: deptByCode.get(c.deptCode) || null,
        slaHours: c.slaHours,
        isActive: true,
      }))
    );
  }
}

export async function seedDevelopmentDemoData(): Promise<void> {
  if (env.isProduction || !env.enableDevDemoSeed) {
    return;
  }

  await seedBaselineTaxonomy();

  const existingUsers = await User.countDocuments();
  if (existingUsers > 0) {
    return;
  }

  const devPassword = env.demoUserPassword || 'NammaFixDev#2026';
  const passwordHash = await bcrypt.hash(devPassword, 10);

  const departments = await Department.find();
  const deptByCode = new Map(departments.map((d) => [d.code, d]));

  const adminUser = await User.create({
    name: 'Meera Deshpande',
    email: 'admin@nammafix.in',
    passwordHash,
    phone: '+91 98450 11001',
    role: 'admin',
    wardArea: 'Central Bengaluru',
    isActive: true,
  });

  const roadOfficial = await User.create({
    name: 'Raghavendra Kulkarni',
    email: 'roads.official@nammafix.in',
    passwordHash,
    phone: '+91 98450 22001',
    role: 'official',
    department: deptByCode.get('BBMP-ROADS')?._id || null,
    wardArea: 'Indiranagar',
    isActive: true,
  });

  const waterOfficial = await User.create({
    name: 'Lakshmi Narayanan',
    email: 'water.official@nammafix.in',
    passwordHash,
    phone: '+91 98450 22002',
    role: 'official',
    department: deptByCode.get('BWSSB-WD')?._id || null,
    wardArea: 'Jayanagar',
    isActive: true,
  });

  const swmOfficial = await User.create({
    name: 'Karthik Gowda',
    email: 'sanitation.official@nammafix.in',
    passwordHash,
    phone: '+91 98450 22003',
    role: 'official',
    department: deptByCode.get('BBMP-SWM')?._id || null,
    wardArea: 'Malleshwaram',
    isActive: true,
  });

  const bescomOfficial = await User.create({
    name: 'Ananya Rao',
    email: 'bescom.official@nammafix.in',
    passwordHash,
    phone: '+91 98450 22004',
    role: 'official',
    department: deptByCode.get('BESCOM-SL')?._id || null,
    wardArea: 'Whitefield',
    isActive: true,
  });

  const lakeOfficial = await User.create({
    name: 'Suresh Hebbar',
    email: 'lakes.official@nammafix.in',
    passwordHash,
    phone: '+91 98450 22005',
    role: 'official',
    department: deptByCode.get('BLRA-ENV')?._id || null,
    wardArea: 'Yelahanka',
    isActive: true,
  });

  // Sync department officials lists
  await Promise.all([
    Department.findByIdAndUpdate(deptByCode.get('BBMP-ROADS')?._id, {
      $addToSet: { officials: roadOfficial._id },
    }),
    Department.findByIdAndUpdate(deptByCode.get('BWSSB-WD')?._id, {
      $addToSet: { officials: waterOfficial._id },
    }),
    Department.findByIdAndUpdate(deptByCode.get('BBMP-SWM')?._id, {
      $addToSet: { officials: swmOfficial._id },
    }),
    Department.findByIdAndUpdate(deptByCode.get('BESCOM-SL')?._id, {
      $addToSet: { officials: bescomOfficial._id },
    }),
    Department.findByIdAndUpdate(deptByCode.get('BLRA-ENV')?._id, {
      $addToSet: { officials: lakeOfficial._id },
    }),
  ]);

  const citizenOne = await User.create({
    name: 'Aarav Bhat',
    email: 'citizen@nammafix.in',
    passwordHash,
    phone: '+91 99001 44551',
    role: 'citizen',
    wardArea: 'Indiranagar',
    isActive: true,
  });

  const citizenTwo = await User.create({
    name: 'Divya Krishnan',
    email: 'divya.k@nammafix.in',
    passwordHash,
    phone: '+91 99001 44552',
    role: 'citizen',
    wardArea: 'Jayanagar',
    isActive: true,
  });

  const now = Date.now();
  const daysAgo = (days: number) => new Date(now - days * 24 * 60 * 60 * 1000);
  const hoursLater = (base: Date, hours: number) => new Date(base.getTime() + hours * 60 * 60 * 1000);

  const complaintSeed: Array<{
    complaintId: string;
    citizenId: typeof citizenOne._id;
    title: string;
    description: string;
    category: string;
    priority: 'Low' | 'Medium' | 'High' | 'Critical';
    location: string;
    area: string;
    deptCode: string;
    official: typeof roadOfficial | null;
    status: ComplaintStatus;
    createdAt: Date;
    resolvedAt?: Date | null;
    dueHours: number;
    remarkText: string;
    rejectionReason?: string;
  }> = [
    {
      complaintId: 'NMF-2026-0001',
      citizenId: citizenOne._id,
      title: 'Deep carriageway pothole cluster near 100 Feet Road signal',
      description:
        'Multiple overlapping potholes have formed right after the CMH Road turn onto 100 Feet Road, causing two-wheelers to swerve abruptly during evening peak traffic.',
      category: 'Potholes & Damaged Roads',
      priority: 'Critical',
      location: '100 Feet Road, near CMH Junction',
      area: 'Indiranagar',
      deptCode: 'BBMP-ROADS',
      official: roadOfficial,
      status: 'In Progress',
      createdAt: daysAgo(5),
      dueHours: 48,
      remarkText: 'Cold-mix patching crew scheduled for night milling and hot-asphalt laydown.',
    },
    {
      complaintId: 'NMF-2026-0002',
      citizenId: citizenOne._id,
      title: 'Overflowing stormwater drain beside Metro Pillar 142',
      description:
        'Silt and plastic debris have choked the roadside drain inlet, causing foul stagnant water to spill onto the pedestrian lane whenever it drizzles.',
      category: 'Drainage Blockage',
      priority: 'High',
      location: 'Chord Road Service Lane, Metro Pillar 142',
      area: 'Vijayanagar',
      deptCode: 'BWSSB-WD',
      official: waterOfficial,
      status: 'Assigned',
      createdAt: daysAgo(4),
      dueHours: 36,
      remarkText: 'Assigned to Ward 123 desilting jetting unit for inspection.',
    },
    {
      complaintId: 'NMF-2026-0003',
      citizenId: citizenTwo._id,
      title: 'Uncollected mixed waste black-spot behind 4th Block Market',
      description:
        'Commercial vegetable waste and dry packaging are piling up at the corner plot behind the shopping complex for the past three mornings.',
      category: 'Garbage & Waste Disposal',
      priority: 'High',
      location: '11th Main Road, 4th Block',
      area: 'Jayanagar',
      deptCode: 'BBMP-SWM',
      official: swmOfficial,
      status: 'Resolved',
      createdAt: daysAgo(18),
      resolvedAt: daysAgo(16),
      dueHours: 24,
      remarkText: 'Cleared black-spot with tipper crew, bleached surface, and placed awareness signage.',
    },
    {
      complaintId: 'NMF-2026-0004',
      citizenId: citizenOne._id,
      title: 'Eight consecutive LED streetlights dark along ITPL Main Road stretch',
      description:
        'The feeder pillar appears tripped near the Graphite India junction leaving 300 meters of the footpath and bus bay unlit after 6:30 PM.',
      category: 'Broken Streetlights',
      priority: 'High',
      location: 'ITPL Main Road near Graphite India Signal',
      area: 'Whitefield',
      deptCode: 'BESCOM-SL',
      official: bescomOfficial,
      status: 'Resolved',
      createdAt: daysAgo(28),
      resolvedAt: daysAgo(26),
      dueHours: 48,
      remarkText: 'Replaced burnt contactor relay inside feeder box and restored all 8 luminaires.',
    },
    {
      complaintId: 'NMF-2026-0005',
      citizenId: citizenTwo._id,
      title: 'Broken footpath granite slabs exposing live telecom ducts',
      description:
        'Heavy delivery trucks mounted the curb along 8th Cross, shattering four footpath slabs and leaving an open 1.5-foot drop for school commuters.',
      category: 'Damaged Footpaths',
      priority: 'Medium',
      location: '8th Cross, Sampige Road',
      area: 'Malleshwaram',
      deptCode: 'BBMP-ROADS',
      official: roadOfficial,
      status: 'Acknowledged',
      createdAt: daysAgo(2),
      dueHours: 72,
      remarkText: 'Ward engineer verified location; precast concrete slabs requisitioned.',
    },
    {
      complaintId: 'NMF-2026-0006',
      citizenId: citizenOne._id,
      title: 'Continuous Cauvery supply valve leakage wasting potable water',
      description:
        'Water has been gushing out of a corroded gate valve chamber every morning between 6 AM and 10 AM near the BDA Complex junction.',
      category: 'Water Leakage & Shortage',
      priority: 'Critical',
      location: '2nd Stage Main Road, near BDA Complex',
      area: 'Nagarbhavi',
      deptCode: 'BWSSB-WD',
      official: waterOfficial,
      status: 'In Progress',
      createdAt: daysAgo(3),
      dueHours: 24,
      remarkText: 'Excavation completed; packing gland replacement in progress.',
    },
    {
      complaintId: 'NMF-2026-0007',
      citizenId: citizenTwo._id,
      title: 'Untreated foam and algae accumulation near Yelahanka Lake weir',
      description:
        'Foul odour and white foam are visible near the northern inlet channel following recent rain runoff.',
      category: 'Lake Pollution',
      priority: 'High',
      location: 'Yelahanka Lake North Bund Road',
      area: 'Yelahanka',
      deptCode: 'BLRA-ENV',
      official: lakeOfficial,
      status: 'Assigned',
      createdAt: daysAgo(6),
      dueHours: 72,
      remarkText: 'Water quality sampling team dispatched to test inlet BOD and trace diversion gate.',
    },
    {
      complaintId: 'NMF-2026-0008',
      citizenId: citizenOne._id,
      title: 'Public e-toilet water tank dry and lock jammed at Bus Stand',
      description:
        'The automated public restroom near Navrang Circle has no water supply and the coin-operated door latch is stuck.',
      category: 'Public Toilet Maintenance',
      priority: 'Medium',
      location: 'Dr Rajkumar Road, Navrang Junction',
      area: 'Rajajinagar',
      deptCode: 'BBMP-SWM',
      official: swmOfficial,
      status: 'Resolved',
      createdAt: daysAgo(40),
      resolvedAt: daysAgo(38),
      dueHours: 36,
      remarkText: 'Solenoid valve replaced and overhead tank refilled; sanitation log updated.',
    },
    {
      complaintId: 'NMF-2026-0009',
      citizenId: citizenTwo._id,
      title: 'Sunken manhole cover creating hazard near Bugle Rock Park gate',
      description:
        'A storm sewer cover sits 4 inches below road grade on the approach to Bugle Rock Road, causing heavy clanging and suspension hits.',
      category: 'Drainage Blockage',
      priority: 'Medium',
      location: 'Bull Temple Road near Bugle Rock Gate',
      area: 'Basavanagudi',
      deptCode: 'BWSSB-WD',
      official: waterOfficial,
      status: 'Resolved',
      createdAt: daysAgo(52),
      resolvedAt: daysAgo(50),
      dueHours: 36,
      remarkText: 'Raised collar masonry and installed heavy-duty ductile iron frame.',
    },
    {
      complaintId: 'NMF-2026-0010',
      citizenId: citizenOne._id,
      title: 'Submerged service road pothole near Phase 1 Toll Plaza',
      description:
        'Stagnant rainwater conceals a wide crater along the Electronic City Phase 1 service lane used by morning office shuttles.',
      category: 'Potholes & Damaged Roads',
      priority: 'High',
      location: 'Hosur Road Service Lane, Phase 1',
      area: 'Electronic City',
      deptCode: 'BBMP-ROADS',
      official: null,
      status: 'Submitted',
      createdAt: daysAgo(1),
      dueHours: 48,
      remarkText: 'Complaint registered for Electronic City. Routed for review.',
    },
    {
      complaintId: 'NMF-2026-0011',
      citizenId: citizenTwo._id,
      title: 'Streetlight pole leaning after tree branch trimming',
      description:
        'Pole #SL-44 on 12th Main tilts slightly toward the carriageway and needs realignment check.',
      category: 'Broken Streetlights',
      priority: 'Low',
      location: '12th Main, HAL 2nd Stage',
      area: 'Indiranagar',
      deptCode: 'BESCOM-SL',
      official: bescomOfficial,
      status: 'Resolved',
      createdAt: daysAgo(70),
      resolvedAt: daysAgo(68),
      dueHours: 48,
      remarkText: 'Foundation grouted and pole plumbed vertically.',
    },
    {
      complaintId: 'NMF-2026-0012',
      citizenId: citizenOne._id,
      title: 'Duplicate request for private residential lane paving',
      description:
        'Requested asphalt resurfacing inside a private gated enclave layout road.',
      category: 'Potholes & Damaged Roads',
      priority: 'Low',
      location: 'Private Layout Enclave, Phase 2',
      area: 'Whitefield',
      deptCode: 'BBMP-ROADS',
      official: roadOfficial,
      status: 'Rejected',
      createdAt: daysAgo(12),
      dueHours: 48,
      remarkText: 'Location verified as private gated community road outside BBMP municipal limits.',
      rejectionReason: 'Private gated layout road falls outside municipal maintenance jurisdiction.',
    },
  ];

  for (const item of complaintSeed) {
    const dept = deptByCode.get(item.deptCode);
    const dueAt = hoursLater(item.createdAt, item.dueHours);
    const remarks = [
      {
        text: `Complaint submitted by citizen for ${item.area}.`,
        status: 'Submitted' as ComplaintStatus,
        updatedBy: item.citizenId,
        updatedByName: item.citizenId.equals(citizenOne._id) ? citizenOne.name : citizenTwo.name,
        updatedByRole: 'citizen',
        createdAt: item.createdAt,
      },
    ];

    if (item.status !== 'Submitted') {
      remarks.push({
        text: item.remarkText,
        status: item.status,
        updatedBy: item.official ? item.official._id : adminUser._id,
        updatedByName: item.official ? item.official.name : adminUser.name,
        updatedByRole: item.official ? 'official' : 'admin',
        createdAt: item.resolvedAt || hoursLater(item.createdAt, 10),
      });
    }

    const createdComplaint = await Complaint.create({
      complaintId: item.complaintId,
      citizenId: item.citizenId,
      title: item.title,
      description: item.description,
      category: item.category,
      priority: item.priority,
      location: item.location,
      area: item.area,
      images: [],
      assignedDepartment: dept?._id || null,
      assignedOfficial: item.official?._id || null,
      status: item.status,
      remarks,
      rejectionReason: item.rejectionReason || '',
      resolutionEvidence: [],
      resolvedAt: item.resolvedAt || null,
      dueAt,
      createdAt: item.createdAt,
      updatedAt: item.resolvedAt || item.createdAt,
    });

    await ActivityLog.create({
      userId: item.official ? item.official._id : item.citizenId,
      action:
        item.status === 'Resolved'
          ? 'COMPLAINT_RESOLVED'
          : item.status === 'Submitted'
            ? 'COMPLAINT_SUBMITTED'
            : 'COMPLAINT_STATUS_UPDATED',
      details: `${item.complaintId}: ${item.title} (${item.status})`,
      complaintId: createdComplaint._id,
      complaintCode: item.complaintId,
      timestamp: item.resolvedAt || item.createdAt,
    });
  }

  await Notification.insertMany([
    {
      userId: citizenOne._id,
      title: 'Complaint NMF-2026-0001: In Progress',
      message:
        'BBMP Roads crew scheduled night milling and hot-asphalt repair at 100 Feet Road, Indiranagar.',
      complaintCode: 'NMF-2026-0001',
      isRead: false,
      createdAt: daysAgo(1),
    },
    {
      userId: citizenOne._id,
      title: 'Complaint NMF-2026-0006: In Progress',
      message: 'BWSSB valve maintenance team has started gland packing repair in Nagarbhavi.',
      complaintCode: 'NMF-2026-0006',
      isRead: false,
      createdAt: daysAgo(2),
    },
    {
      userId: citizenOne._id,
      title: 'Complaint NMF-2026-0004: Resolved',
      message: 'BESCOM restored all 8 streetlamps on ITPL Main Road, Whitefield.',
      complaintCode: 'NMF-2026-0004',
      isRead: true,
      createdAt: daysAgo(26),
    },
    {
      userId: roadOfficial._id,
      title: 'Priority Grievance Assigned: NMF-2026-0001',
      message: 'Critical pothole cluster in Indiranagar requires asphalt crew attention.',
      complaintCode: 'NMF-2026-0001',
      isRead: false,
      createdAt: daysAgo(4),
    },
    {
      userId: adminUser._id,
      title: 'New Unassigned Grievance: NMF-2026-0010',
      message: 'High-priority road complaint reported in Electronic City Phase 1.',
      complaintCode: 'NMF-2026-0010',
      isRead: false,
      createdAt: daysAgo(1),
    },
  ]);

  console.log('[Seed] Development Bengaluru civic dataset and demo accounts initialized.');
}
