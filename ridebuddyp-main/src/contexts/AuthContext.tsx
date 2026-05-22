import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import type { User as FirebaseUser } from "firebase/auth";
import {
  onAuthStateChanged,
  signOut as firebaseSignOut,
  signInWithPhoneNumber,
} from "firebase/auth";
import type { User as SupabaseUser } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { auth, createRecaptchaVerifier, isFirebaseConfigured } from "@/firebase/firebase";

interface AppUser {
  id: string;
  phoneNumber: string | null;
  email: string | null;
  displayName: string | null;
}

type AuthMethod = "firebase" | "supabase";

interface AuthContextType {
  user: AppUser | null;
  loading: boolean;
  authMethod: AuthMethod;
  signOut: () => Promise<void>;
  sendOtp: (
    phone: string,
    recaptchaContainerId: string,
  ) => Promise<{ success: boolean; error?: string }>;
  verifyOtp: (code: string) => Promise<{ success: boolean; error?: string }>;
  signIn: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  signUp: (email: string, password: string, fullName: string) => Promise<{ success: boolean; error?: string }>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};

const mapFirebaseUser = (firebaseUser: FirebaseUser): AppUser => ({
  id: firebaseUser.uid,
  phoneNumber: firebaseUser.phoneNumber,
  email: firebaseUser.email,
  displayName: firebaseUser.displayName,
});

const mapSupabaseUser = (supabaseUser: SupabaseUser): AppUser => ({
  id: supabaseUser.id,
  phoneNumber: supabaseUser.phone ?? null,
  email: supabaseUser.email ?? null,
  displayName: supabaseUser.user_metadata?.full_name ?? null,
});

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<AppUser | null>(null);
  const [loading, setLoading] = useState(true);
  const authMethod: AuthMethod = isFirebaseConfigured ? "firebase" : "supabase";

  useEffect(() => {
    if (authMethod === "firebase") {
      if (!auth) {
        setLoading(false);
        return;
      }

      const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
        setUser(firebaseUser ? mapFirebaseUser(firebaseUser) : null);
        setLoading(false);
      });

      return unsubscribe;
    }

    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      setUser(session?.user ? mapSupabaseUser(session.user) : null);
      setLoading(false);
    });

    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ? mapSupabaseUser(session.user) : null);
      setLoading(false);
    });

    return () => listener?.subscription.unsubscribe();
  }, [authMethod]);

  const sendOtp = async (
    phone: string,
    recaptchaContainerId: string,
  ): Promise<{ success: boolean; error?: string }> => {
    if (authMethod !== "firebase") {
      return {
        success: false,
        error:
          "Firebase is not configured. Use email/password login instead.",
      };
    }

    if (!auth) {
      return {
        success: false,
        error: "Firebase is not initialized correctly.",
      };
    }

    try {
      const verifier = createRecaptchaVerifier(recaptchaContainerId);
      if (!verifier) {
        return {
          success: false,
          error: "Unable to initialize reCAPTCHA. Please reload the page.",
        };
      }

      const confirmationResult = await signInWithPhoneNumber(auth, phone, verifier);
      (window as any).confirmationResult = confirmationResult;
      return { success: true };
    } catch (error: any) {
      return {
        success: false,
        error: error?.message || "Failed to send OTP. Please try again.",
      };
    }
  };

  const verifyOtp = async (
    code: string,
  ): Promise<{ success: boolean; error?: string }> => {
    if (authMethod !== "firebase") {
      return {
        success: false,
        error: "Firebase is not configured. Use email/password login instead.",
      };
    }

    try {
      const confirmationResult = (window as any).confirmationResult;
      if (!confirmationResult) {
        return {
          success: false,
          error: "OTP verification session expired. Request a new OTP.",
        };
      }

      await confirmationResult.confirm(code);
      return { success: true };
    } catch (error: any) {
      return {
        success: false,
        error: error?.message || "Failed to verify OTP. Please try again.",
      };
    }
  };

  const signIn = async (
    email: string,
    password: string,
  ): Promise<{ success: boolean; error?: string }> => {
    try {
      const { error, data } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        return { success: false, error: error.message };
      }

      if (data?.user) {
        setUser(mapSupabaseUser(data.user));
      }

      return { success: true };
    } catch (error: any) {
      return {
        success: false,
        error: error?.message || "Failed to sign in. Please try again.",
      };
    }
  };

  const signUp = async (
    email: string,
    password: string,
    fullName: string,
  ): Promise<{ success: boolean; error?: string }> => {
    try {
      const { error, data } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: fullName },
        },
      });

      if (error) {
        return { success: false, error: error.message };
      }

      if (data?.user) {
        setUser(mapSupabaseUser(data.user));
      }

      return { success: true };
    } catch (error: any) {
      return {
        success: false,
        error: error?.message || "Failed to sign up. Please try again.",
      };
    }
  };

  const signOut = async () => {
    if (authMethod === "firebase") {
      if (!auth) {
        setUser(null);
        return;
      }

      try {
        await firebaseSignOut(auth);
      } catch (error) {
        console.error("Sign out error:", error);
      } finally {
        setUser(null);
      }

      return;
    }

    await supabase.auth.signOut();
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        authMethod,
        signOut,
        sendOtp,
        verifyOtp,
        signIn,
        signUp,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
