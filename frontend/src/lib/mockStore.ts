import { Complaint, Incident, UserProfile, SOSAlert, CaseLog } from "../types";

// User storage - populated via registration or authentic database queries
export const initialUsers: UserProfile[] = [];

export const initialIncidents: Incident[] = [
  {
    id: "inc_demo_101",
    firNumber: "FIR-2026-A8F2-9012",
    complainantId: "citizen_demo_uid",
    complainantName: "Rajesh Kumar",
    incidentDate: "2026-08-09",
    incidentTime: "21:30",
    location: "Near Central Metro Station Exit 2",
    policeStation: "Central Town Police Station",
    district: "Central",
    state: "Kerala",
    description: "Two individuals on a motorcycle snatched my briefcase containing laptop and cash while returning from office.",
    accusedDetails: "Two males, dark helmets, black sports bike without registration plate.",
    category: "Theft & Burglary",
    createdAt: "2026-08-09T22:00:00.000Z",
  },
  {
    id: "inc_demo_102",
    firNumber: "FIR-2026-C4B9-4410",
    complainantId: "citizen_demo_uid",
    complainantName: "Anita Roy",
    incidentDate: "2026-08-10",
    incidentTime: "14:15",
    location: "North Avenue Commercial Complex",
    policeStation: "North Suburban Police Station",
    district: "North",
    state: "Kerala",
    description: "Received fraudulent bank phishing calls posing as tax officers demanding immediate online transfer.",
    accusedDetails: "Caller identified himself as Officer Dave, phone +91 9123456789",
    category: "Cybercrime & Online Fraud",
    createdAt: "2026-08-10T15:00:00.000Z",
  },
];

export const initialComplaints: Complaint[] = [
  {
    id: "cmp_demo_201",
    citizenId: "citizen_demo_uid",
    type: "FIR",
    title: "Snatching Incident at Metro Exit",
    description: "Two individuals on a motorcycle snatched my briefcase containing laptop and cash while returning from office.",
    location: "Near Central Metro Station Exit 2",
    status: "Investigating",
    priority: "High",
    category: "Theft & Burglary",
    assignedOfficerId: "officer_demo_uid",
    assignedOfficerName: "Insp. Vikram Sharma",
    isVerified: true,
    isBroadcasted: true,
    createdAt: "2026-08-09T22:00:00.000Z",
  },
  {
    id: "cmp_demo_202",
    citizenId: "citizen_demo_uid",
    type: "FIR",
    title: "Cyber Phishing & Extortion Call",
    description: "Received fraudulent bank phishing calls posing as tax officers demanding immediate online transfer.",
    location: "North Avenue Commercial Complex",
    status: "Pending",
    priority: "Medium",
    category: "Cybercrime & Online Fraud",
    assignedOfficerId: null,
    assignedOfficerName: null,
    isVerified: false,
    isBroadcasted: false,
    createdAt: "2026-08-10T15:00:00.000Z",
  },
  {
    id: "cmp_demo_203",
    citizenId: "citizen_demo_uid",
    type: "CSR",
    title: "Lost Passport & National Identity Card",
    description: "Misplaced leather pouch containing original passport and driving license during bus journey.",
    location: "KSRTC Bus Station Platform 4",
    status: "Resolved",
    priority: "Low",
    category: "General Loss",
    assignedOfficerId: "officer_demo_uid",
    assignedOfficerName: "Insp. Vikram Sharma",
    isVerified: true,
    isBroadcasted: false,
    createdAt: "2026-08-08T11:00:00.000Z",
  },
];

export const initialSOSAlerts: SOSAlert[] = [
  {
    id: "sos_demo_301",
    citizenId: "citizen_demo_uid",
    citizenName: "Rajesh Kumar",
    citizenPhone: "+91 9876543210",
    location: {
      latitude: 9.9312,
      longitude: 76.2673,
    },
    status: "Active",
    timestamp: new Date().toISOString(),
  },
];

export const initialCaseLogs: CaseLog[] = [
  {
    id: "log_1",
    complaintId: "cmp_demo_201",
    text: "CCTV footage from Metro Exit 2 retrieved. Suspect vehicle identified as black Pulsar 220.",
    authorId: "officer_demo_uid",
    authorName: "Insp. Vikram Sharma",
    authorRole: "police",
    timestamp: "2026-08-10T09:30:00.000Z",
    isPublic: true,
  },
  {
    id: "log_2",
    complaintId: "cmp_demo_201",
    text: "Patrol team dispatched to search nearby scrap dealers and mobile resale shops.",
    authorId: "officer_demo_uid",
    authorName: "Insp. Vikram Sharma",
    authorRole: "police",
    timestamp: "2026-08-10T14:00:00.000Z",
    isPublic: true,
  },
];
