import * as admin from 'firebase-admin';

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.applicationDefault(),
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID, // або просто забрати з env
  });
}

export const adminAuth = admin.auth();
export const adminFirestore = admin.firestore();
