export type UserRole = "citizen" | "police" | "admin";

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  role: UserRole;
  phone?: string;
  age?: number;
  gender?: string;
  bloodGroup?: string;
  address?: string;
  emergencyContactName?: string;
  emergencyContactPhone?: string;
  kycDocumentUrl?: string;
  kycDocumentPath?: string;
  kycDocumentName?: string;
  kycDocumentType?: string;
  kycDocumentSize?: number;
  kycDocumentUploadedAt?: string;
  
  // Citizen KYC specific fields:
  isKycCompleted?: boolean;
  dob?: string;
  parentSpouseName?: string;
  occupation?: string;
  permanentAddress?: string;
  nationality?: string;
  idProofType?: string;
  idProofNumber?: string;
  
  // Police & Admin specific fields:
  officerId?: string;
  badgeNumber?: string;
  rank?: string;
  stationName?: string;
  stationAddress?: string;
  department?: string;
  isActive?: boolean;
  mustChangePassword?: boolean;
  passwordChangedAt?: string;
  
  createdAt: string;
  updatedAt?: string;
}

export type PoliceOfficerStatus = "Active" | "On Leave" | "Suspended" | "Retired" | "Inactive";

export interface PoliceOfficerCredentials {
  username: string;
  temporaryPassword?: string;
  generatedAt?: string;
  isProvisioned: boolean;
}

export interface PoliceOfficer {
  id: string;
  policeId: string;
  officerId?: string;
  name: string;
  badgeNumber: string;
  email: string;
  phone: string;
  status: PoliceOfficerStatus;
  rank: string;
  stationName: string;
  postingLocation: string;
  joiningDate: string;
  yearsOfService: number;
  previousExperience?: string;
  casesHandled: number;
  casesSolved: number;
  medalsCount?: number;
  trainingSkills?: string;
  educationQualification?: string;
  commendations?: string;
  dob?: string;
  gender?: string;
  bloodGroup?: string;
  emergencyContact?: string;
  promotionHistory?: string;
  transferHistory?: string;
  mustChangePassword?: boolean;
  passwordChangedAt?: string;
  credentials?: PoliceOfficerCredentials;
  createdAt?: string;
  updatedAt?: string;
}


export interface AssignmentHistoryItem {
  officerId: string;
  officerName: string;
  assignedAt: string;
  assignedBy: string;
  unassignedAt?: string;
}

export interface TimelineUpdateItem {
  id: string;
  caseId: string;
  officerId: string;
  officerName: string;
  message: string;
  createdAt: string;
  isPublic?: boolean;
}

export interface EvidenceItem {
  id: string;
  fileName: string;
  fileType: string;
  filePath: string;
  fileSize: number;
  uploadedAt: string;
  url?: string;
}

export interface Complaint {
  id: string;
  citizenId: string;
  citizenName?: string;
  type: "CSR" | "FIR";
  title: string;
  description: string;
  location: string;
  status: "Pending" | "Approved" | "Rejected" | "Assigned" | "Under Investigation" | "Investigation Completed" | "In Progress" | "Investigating" | "Resolved" | "Closed" | "Submitted";
  priority?: "Low" | "Medium" | "High" | "Critical";
  category?: string;
  imageUrl?: string | null;
  evidenceFiles?: EvidenceItem[];
  assignedOfficerId?: string | null;
  assignedOfficerName?: string | null;
  assignedAt?: string | null;
  assignedBy?: string | null;
  assignmentStatus?: "ASSIGNED" | "UNASSIGNED" | "REASSIGNED" | "NOT ASSIGNED";
  assignmentHistory?: AssignmentHistoryItem[];
  investigationTimeline?: TimelineUpdateItem[];
  isVerified?: boolean;
  isBroadcasted?: boolean;
  rejectionReason?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface Incident {
  id: string;
  firNumber: string;
  complainantId: string;
  complainantName?: string;
  incidentDate: string;
  incidentTime: string;
  location: string;
  policeStation: string;
  district: string;
  state: string;
  description: string;
  accusedDetails?: string;
  unknownAccusedDetails?: string;
  category?: string;
  createdAt: string;
}

export interface Offence {
  id?: string;
  firNumber: string;
  category: string;
  offenceType: string;
  crimeDescription: string;
  lossAmount?: string;
  injuryDetails?: string;
  threatDetails?: string;
}

export interface Evidence {
  id?: string;
  firNumber: string;
  fileName: string;
  fileType: string;
  fileURL: string;
  uploadedBy: string;
  uploadedDate: string;
}

export interface Witness {
  id?: string;
  firNumber: string;
  name: string;
  phone: string;
  address: string;
  statement: string;
}

export interface Statement {
  id?: string;
  firNumber: string;
  statementText: string;
  date: string;
  verificationStatus: "Pending" | "Verified" | "Rejected";
}

export interface OfficerReview {
  id?: string;
  firNumber: string;
  officerId?: string | null;
  officerName?: string | null;
  status: "Submitted" | "Under Review" | "FIR Registered" | "Investigating" | "Resolved" | "Dismissed";
  reviewNotes?: string;
  isVerified?: boolean;
  isBroadcasted?: boolean;
  updatedAt: string;
}

export interface SOSAlert {
  id: string;
  citizenId: string;
  citizenName?: string;
  citizenPhone?: string;
  citizenEmail?: string;
  location: {
    latitude: number;
    longitude: number;
    address?: string;
  };
  status: "Active" | "Resolved";
  timestamp: string;
  resolvedBy?: string;
  resolvedByName?: string;
  resolvedByEmail?: string;
  resolvedAt?: string;
}

export interface CaseLog {
  id: string;
  complaintId: string;
  text: string;
  authorId: string;
  authorName: string;
  authorRole: "police" | "admin";
  timestamp: string;
  isPublic?: boolean;
}
