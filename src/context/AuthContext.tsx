'use client';
import {
  createUserWithEmailAndPassword,
  onIdTokenChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as firebaseSignOut,
  updateProfile,
  type User as FirebaseUser,
} from 'firebase/auth';
import { useRouter } from 'next/navigation';
import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';

import { removeAuthCookie, setAuthCookie } from '@/app/actions/auth';
import { getFirebaseAuth, getGoogleProvider } from '@/config/firebase';
import { apiJson } from '@/lib/api';
import { getFirebaseErrorMessage } from '@/lib/errors/firebase-error';
import { AuthContextType, User, UserRole } from '@/types/global';
import { Subscription } from '@/types/subscription';

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<
    (User & { subscription: Subscription[] | null }) | null
  >(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const auth = getFirebaseAuth();
  const googleProvider = getGoogleProvider();
  const router = useRouter();
  // Skip redirect on initial session restore; only fire on fresh sign-in/sign-up
  const initialAuthResolved = useRef(false);

  const authInitError = {
    code: 'auth/init',
    message: 'Auth not initialized',
  };

  const handleAuthStateChange = useCallback(
    async (firebaseUser: FirebaseUser | null) => {
      try {
        if (!firebaseUser) {
          setUser(null);
          await removeAuthCookie();
          return;
        }

        const token = await firebaseUser.getIdToken();
        const tokenResult = await firebaseUser.getIdTokenResult();
        await setAuthCookie(token);

        // Default user state
        let subscription: { result: Subscription[] } | null = null;
        try {
          subscription = await await apiJson('/api/user', {
            method: 'POST',
            token,
          });
        } catch {
          // Intentionally ignored
        } finally {
          const userRole: UserRole =
            tokenResult.claims.role === 'admin' ||
            tokenResult.claims.role === 'moderator' ||
            tokenResult.claims.role === 'user'
              ? tokenResult.claims.role
              : 'user';

          setUser({
            uid: firebaseUser.uid,
            email: firebaseUser.email || '',
            displayName: firebaseUser.displayName || '',
            photoURL: firebaseUser.photoURL || '',
            role: userRole,
            admin: tokenResult.claims.admin === true,
            token,
            subscription: subscription?.result || null,
          });
        }

        // Fresh sign-in/sign-up → straight to chat, no extra click
        if (
          initialAuthResolved.current &&
          !window.location.pathname.startsWith('/dashboard')
        ) {
          router.push('/dashboard/chat');
        }
        initialAuthResolved.current = true;
      } catch {
        setUser(null);

        await removeAuthCookie();
      }
    },
    [router],
  );
  useEffect(() => {
    if (auth) {
      const unSubscribe = onIdTokenChanged(auth, async (firebaseUser) => {
        await handleAuthStateChange(firebaseUser);
      });

      return () => unSubscribe();
    }
  }, [auth, handleAuthStateChange]);

  const withPopUp = async () => {
    try {
      setLoading(true);

      if (!auth)
        throw new Error(getFirebaseErrorMessage(authInitError).message);

      await signInWithPopup(auth, googleProvider);
    } catch (error: unknown) {
      const err = getFirebaseErrorMessage(error);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const signIn = async (email: string, password: string) => {
    try {
      setLoading(true);

      if (!auth)
        throw new Error(getFirebaseErrorMessage(authInitError).message);

      await signInWithEmailAndPassword(auth, email, password);
    } catch (error: unknown) {
      const err = getFirebaseErrorMessage(error);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const signUp = async (name: string, email: string, password: string) => {
    try {
      setLoading(true);

      if (!auth)
        throw new Error(getFirebaseErrorMessage(authInitError).message);

      const credential = await createUserWithEmailAndPassword(
        auth,
        email,
        password,
      ).then((credential) => {
        return updateProfile(credential.user, { displayName: name }).then(() =>
          Promise.resolve(credential),
        );
      });

      await sendEmailVerification(credential.user);
    } catch (error: unknown) {
      const err = getFirebaseErrorMessage(error);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const logOut = async () => {
    try {
      setLoading(true);

      if (!auth)
        throw new Error(getFirebaseErrorMessage(authInitError).message);

      await firebaseSignOut(auth);

      setUser(null);

      await removeAuthCookie?.();
    } catch (error: unknown) {
      const err = getFirebaseErrorMessage(error);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const resetPassword = async (email: string) => {
    try {
      setLoading(true);

      if (!auth)
        throw new Error(getFirebaseErrorMessage(authInitError).message);

      await sendPasswordResetEmail(auth, email);

      setError('If this email exists, a reset link has been sent.');
    } catch (error: unknown) {
      const err = getFirebaseErrorMessage(error);

      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const value: AuthContextType = {
    user,
    loading,
    resetPassword,
    withPopUp,
    signIn,
    signUp,
    logOut,
    error,
    isAuthenticated: !!user,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export default AuthContext;
