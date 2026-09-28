# API & Firestore Schema Specifications

## 1. Internal API Endpoints

### 1.1 `POST /api/admin/create-police`
- **Access:** Admin only (Requires `FIREBASE_ADMIN_PRIVATE_KEY` / valid auth)
- **Request Body:**
```json
{
  "name": "Officer Name",
  "email": "officer@domain.gov",
  "password": "SecurePasswordHere",
  "badgeNumber": "KL-POL-5501",
  "rank": "Sub-Inspector",
  "stationName": "Central Town Police Station",
  "stationAddress": "Main Rd, District 1"
}
```
- **Response:**
```json
{
  "success": true,
  "uid": "new_police_uid",
  "message": "Police officer account created successfully."
}
```

### 1.2 `POST /api/seed`
- **Access:** Utility setup endpoint
- **Request Body:** `{}`
- **Response:**
```json
{
  "success": true,
  "message": "System crime taxonomies, jurisdictional police departments, and database collections initialized successfully."
}
```

---

## 2. Primary Firestore Collections Summary

- `users`: User profiles with roles (`citizen`, `police`, `admin`), KYC data, and officer badge/station fields.
- `incidents`: Full First Information Reports (FIR) containing complainant ID, FIR number, date, station, location, and suspect info.
- `complaints`: Community Service Register (CSR) and general incident tickets.
- `offences`: Specific crime details attached to FIRs (offence category, loss amount, threat details).
- `evidence`: File uploads associated with FIRs (images, PDFs, documents).
- `witnesses`: Witness names, phone numbers, addresses, and statements.
- `statements`: Formal complainant legal declarations.
- `officer_reviews`: Status reviews, verification state, and public safety broadcast toggles.
- `sos_alerts`: Active distress calls with GPS coordinates.
- `case_logs`: Timeline updates logged by investigating officers.
- `categories`, `departments`, `areas`: Operational taxonomies.
