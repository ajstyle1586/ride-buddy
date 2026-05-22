import { initializeApp, getApps, getApp } from "firebase/app";
import type { Auth } from "firebase/auth";
import {
  getAuth,
  RecaptchaVerifier,
  browserLocalPersistence,
  setPersistence,
} from "firebase/auth";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || import.meta.env.FIREBASE_API_KEY || "",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || import.meta.env.FIREBASE_AUTH_DOMAIN || "",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || import.meta.env.FIREBASE_PROJECT_ID || "",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || import.meta.env.FIREBASE_STORAGE_BUCKET || "",
  messagingSenderId:
    import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || import.meta.env.FIREBASE_MESSAGING_SENDER_ID || "",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || import.meta.env.FIREBASE_APP_ID || "",
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
    firebaseConfig.authDomain &&
    firebaseConfig.projectId &&
    firebaseConfig.appId,
);

let firebaseApp: ReturnType<typeof initializeApp> | null = null;
export let auth: Auth | null = null;

if (isFirebaseConfigured) {
  try {
    firebaseApp = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
    auth = getAuth(firebaseApp);
    setPersistence(auth, browserLocalPersistence).catch((error) => {
      console.warn("Firebase persistence initialization failed:", error);
    });
  } catch (error) {
    console.warn("Firebase initialization failed:", error);
    auth = null;
  }
}

export const createRecaptchaVerifier = (containerId: string) => {
  if (typeof window === "undefined" || !auth) return null;

  if ((window as any).firebaseRecaptchaVerifier) {
    return (window as any).firebaseRecaptchaVerifier as RecaptchaVerifier;
  }

  const verifier = new RecaptchaVerifier(
    containerId,
    {
      size: "invisible",
      callback: () => {},
    },
    auth,
  );

  (window as any).firebaseRecaptchaVerifier = verifier;
  return verifier;
};
