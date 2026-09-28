# Firebase Migration & Setup Guide

This document provides exact step-by-step instructions to connect Crime Assist to a new Firebase project.

## Step 1: Create a New Firebase Project
1. Go to [Firebase Console](https://console.firebase.google.com/).
2. Click **Add project** and name it (e.g. `crime-assist-production`).
3. (Optional) Disable Google Analytics if not needed, then click **Create project**.

## Step 2: Enable Firebase Authentication
1. In the sidebar, navigate to **Build > Authentication**.
2. Click **Get Started**.
3. Select **Email/Password** under Sign-in providers.
4. Toggle **Enable** and save.

## Step 3: Enable Cloud Firestore
1. Navigate to **Build > Firestore Database**.
2. Click **Create database**.
3. Choose a location closest to your users (e.g., `asia-south1`).
4. Select **Start in test mode**, then click **Create**.
5. Once created, go to the **Rules** tab and paste the contents of `database/firestore.rules`. Click **Publish**.

## Step 4: Enable Cloud Storage
1. Navigate to **Build > Storage**.
2. Click **Get started**, accept default bucket settings, and finish setup.
3. Go to the **Rules** tab, paste the contents of `database/storage.rules`, and click **Publish**.

## Step 5: Register Web Application
1. In Firebase Console, click **Project Settings** (gear icon) > **General**.
2. Under "Your apps", click the Web icon (`</>`).
3. App nickname: `Crime Assist Web`. Click **Register app**.
4. Copy the values from `firebaseConfig`.

## Step 6: Generate Service Account Key (Admin SDK)
1. Go to **Project Settings > Service Accounts**.
2. Click **Generate new private key**, confirm download.
3. Open the `.json` file to extract `private_key` and `client_email`.

## Step 7: Configure Environment Variables
In `frontend/.env.local`, set:

```env
NEXT_PUBLIC_FIREBASE_API_KEY="AIzaSyYourNewApiKeyHere..."
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN="your-new-project.firebaseapp.com"
NEXT_PUBLIC_FIREBASE_PROJECT_ID="your-new-project-id"
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET="your-new-project.firebasestorage.app"
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID="123456789012"
NEXT_PUBLIC_FIREBASE_APP_ID="1:123456789012:web:abcdef123456"

FIREBASE_ADMIN_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
FIREBASE_ADMIN_CLIENT_EMAIL="firebase-adminsdk-xxxx@your-project.iam.gserviceaccount.com"
```

## Step 8: Initialize Database Taxonomy & Create Accounts
1. Start dev server: `cd frontend && npm run dev`
2. Open `http://localhost:3000/setup` in browser.
3. Click **Initialize System Database** to create initial crime categories and station departments.
4. Register citizen accounts at `http://localhost:3000/register` or create police officer accounts via the Admin Console.
