# Crime Assist - System Architecture & Overview

## 1. Executive Summary
Crime Assist is a real-time, multi-role police management and citizen crime reporting platform built to streamline First Information Reports (FIR), Community Service Register (CSR) filings, emergency live SOS dispatching, interactive crime safety maps, officer investigation logs, and official PDF case exports.

## 2. Workspace Organization
```
aswani project/
├── frontend/             # Next.js 15/16 App Router UI, components, pages, client SDK
├── backend/              # Node / Firebase Admin services, auth handlers & controller logic
├── api/                  # Dedicated API route implementations
├── database/             # Firestore rules, Storage rules, Schemas, & Seed JSON
├── documentation/        # Full technical documentation, Migration guides, User manuals
└── scripts/              # Windows PowerShell setup utilities & CLI tools
```

## 3. High-Level System Architecture

```
                                +-----------------------------------+
                                |         Citizen / Public          |
                                | (Web Browser / SOS Mobile Client) |
                                +-----------------+-----------------+
                                                  |
                                                  v
+-----------------+              +-----------------------------------+              +------------------+
|  Police Officer | <=========>  |       Next.js 15 App Router       | <=========>  |   System Admin   |
| Command Center  |              |    Frontend & API Micro-Routes    |              |  Console (/admin)|
+-----------------+              +-----------------+-----------------+              +------------------+
                                                  |
                                                  | Client & Admin SDK
                                                  v
                                +-----------------------------------+
                                |         Firebase Backend          |
                                |  - Auth (Email / Password)        |
                                |  - Firestore (11 Collections)     |
                                |  - Storage (Evidence & KYC)       |
                                +-----------------------------------+
```

## 4. Role Permission Matrix

| Feature / Access | Citizen | Police | Admin |
| :--- | :---: | :---: | :---: |
| Multi-language Landing Page & SOS Banner | ✅ | ✅ | ✅ |
| Track Complaint by FIR/CSR Number | ✅ | ✅ | ✅ |
| Citizen Registration & KYC Upload | ✅ | ❌ | ❌ |
| Submit 5-Step FIR / CSR Report | ✅ | ❌ | ❌ |
| View Own Filed Complaints & Timeline | ✅ | ❌ | ❌ |
| Police Command Center Dashboard | ❌ | ✅ | ✅ |
| Filter & Search All Incident Registers | ❌ | ✅ | ✅ |
| Assign Officer / Update Status / Add Log Note | ❌ | ✅ | ✅ |
| Live SOS Emergency Radar Feed | ❌ | ✅ | ✅ |
| Export Official PDF Case File | ✅ (Own) | ✅ | ✅ |
| Create Police Officer Account via Server API | ❌ | ❌ | ✅ |
| User Directory & Role Reassignment | ❌ | ❌ | ✅ |
| One-Click Database Setup Utility (`/setup`)| ✅ | ✅ | ✅ |
