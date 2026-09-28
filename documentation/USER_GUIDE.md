# Crime Assist User & Operations Manual

## 1. Quick Start Guide
To launch the application locally:
1. Open PowerShell and navigate to `scripts/`:
   ```powershell
   cd "C:\Users\HP\OneDrive\Desktop\aswani project"
   .\scripts\setup.ps1
   ```
2. Navigate into `frontend/` and launch the web portal:
   ```bash
   cd frontend
   npm run dev
   ```
3. Visit `http://localhost:3000`.

---

## 2. Authentication & User Roles
- **Citizen Portal:** New citizens register at `/register` to create their profile and sign in securely via Firebase Authentication.
- **Police Officers:** Officer accounts are provisioned securely by System Administrators through the Admin Console.
- **System Admin:** Manage user directories, system data audits, and officer account provisioning through `/admin`.

## 3. Workflow Features

### 3.1 Emergency SOS Dispatch
- On the landing page (`/`) or Citizen Dashboard (`/citizen`), click **"EMERGENCY SOS"**.
- Your current browser GPS coordinates will be captured and submitted to `sos_alerts`.
- Police officers logged into `/police` will see a pulsing alert card on their **Live SOS Radar** with direct links to navigate via Google Maps.

### 3.2 Filing a 5-Step FIR
1. Log in as a Citizen and go to `/citizen/report`.
2. Select **FIR (First Information Report)**.
3. Fill out:
   - **Step 1:** Complainant Verification
   - **Step 2:** Incident Location, Date, Police Station Jurisdiction, Accused Info
   - **Step 3:** Offence Category, Loss Amount, Threat Details
   - **Step 4:** Evidence Photo/Doc dropzone & Witness Statements
   - **Step 5:** Legal Statement & Sign-off
4. A unique FIR reference code (e.g. `FIR-2026-A8F2-9012`) will be generated.

### 3.3 Police Officer Investigation & PDF Export
1. Log in as Police Officer and go to `/police`.
2. Filter cases by Status or search by FIR Number.
3. Open a case to review evidence photos, witness statements, and complainant KYC.
4. Add investigation notes to the timeline log.
5. Click **Export Official PDF** to generate a downloadable, printable official FIR document.

### 3.4 Admin Officer Management
1. Log in as Admin and go to `/admin`.
2. Click **User Management** tab.
3. Click **Add Police Officer** to create new officer credentials directly.
