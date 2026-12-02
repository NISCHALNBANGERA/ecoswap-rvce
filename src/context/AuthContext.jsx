import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabaseClient';
import { isValidPhone, isValidRVCEEmail } from '../utils/constants';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  const [loading, setLoading] = useState(isSupabaseConfigured);

  const loadUserProfile = useCallback(async (user) => {
    if (!user || !supabase) {
      setUserProfile(null);
      return;
    }

    try {
      const { data } = await supabase
        .from('users')
        .select('*')
        .eq('uid', user.id)
        .maybeSingle();

      if (data) {
        setUserProfile({
          ...data,
          createdAt: data.created_at,
          updatedAt: data.updated_at,
        });
      } else {
        setUserProfile({
          uid: user.id,
          name: user.user_metadata?.name || user.email?.split('@')[0] || 'RVCE Student',
          email: user.email,
          phone: user.user_metadata?.phone || '',
          role: 'student',
          createdAt: user.created_at,
        });
      }
    } catch {
      setUserProfile(null);
    }
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false);
      return;
    }

    let mounted = true;

    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (!mounted) return;
      const user = session?.user || null;
      if (user && !isValidRVCEEmail(user.email)) {
        await supabase.auth.signOut();
        setCurrentUser(null);
        setUserProfile(null);
        setLoading(false);
        return;
      }
      setCurrentUser(user);
      if (user) {
        await loadUserProfile(user);
      }
      if (mounted) setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, session) => {
      const user = session?.user || null;
      if (user && !isValidRVCEEmail(user.email)) {
        await supabase.auth.signOut();
        setCurrentUser(null);
        setUserProfile(null);
        return;
      }
      setCurrentUser(user);
      if (user) {
        await loadUserProfile(user);
      } else {
        setUserProfile(null);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [loadUserProfile]);

  const register = async ({ name, email, phone, password }) => {
    if (!supabase) {
      throw new Error('Supabase is not configured. Check your environment variables.');
    }
    const cleanEmail = email.trim().toLowerCase();
    const cleanName = name.trim();
    const cleanPhone = phone.trim();

    if (!isValidRVCEEmail(cleanEmail)) {
      throw new Error('Only official @rvce.edu.in email addresses are permitted.');
    }
    if (cleanName.length < 2) {
      throw new Error('Please enter your full name.');
    }
    if (!isValidPhone(cleanPhone)) {
      throw new Error('Please enter a valid 10-digit phone number.');
    }

    const { data, error } = await supabase.auth.signUp({
      email: cleanEmail,
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/verify-email`,
        data: {
          name: cleanName,
          phone: cleanPhone,
        },
      },
    });

    if (error) throw new Error(error.message);
    if (data.user && data.user.identities?.length === 0) {
      throw new Error('An account with this @rvce.edu.in email already exists.');
    }

    setCurrentUser(data.user);
    if (data.user) {
      await loadUserProfile(data.user);
    }
    return data.user;
  };

  const login = async ({ email, password }) => {
    if (!supabase) {
      throw new Error('Supabase is not configured. Check your environment variables.');
    }
    const cleanEmail = email.trim().toLowerCase();
    if (!isValidRVCEEmail(cleanEmail)) {
      throw new Error('Only official @rvce.edu.in email addresses are allowed.');
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password,
    });

    if (error) {
      if (error.message?.toLowerCase().includes('email not confirmed')) {
        throw new Error('Please verify your @rvce.edu.in email from your inbox before signing in.');
      }
      throw new Error(error.message);
    }

    setCurrentUser(data.user);
    if (data.user) {
      await loadUserProfile(data.user);
    }
    return data.user;
  };

  const logout = async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setCurrentUser(null);
    setUserProfile(null);
  };

  const resendVerification = async (emailOverride) => {
    if (!supabase) throw new Error('Supabase is not configured.');
    const targetEmail = (emailOverride || currentUser?.email || '').trim().toLowerCase();
    if (!isValidRVCEEmail(targetEmail)) {
      throw new Error('Please enter your @rvce.edu.in email address.');
    }

    const { error } = await supabase.auth.resend({
      type: 'signup',
      email: targetEmail,
      options: {
        emailRedirectTo: `${window.location.origin}/verify-email`,
      },
    });
    if (error) throw new Error(error.message);
  };

  const refreshVerificationStatus = async () => {
    if (!supabase) return false;
    const { data, error } = await supabase.auth.getUser();
    if (error) return false;
    const user = data?.user || null;
    setCurrentUser(user);
    if (user) {
      await loadUserProfile(user);
    }
    return Boolean(user && user.email_confirmed_at && isValidRVCEEmail(user.email));
  };

  const resetPassword = async (email) => {
    if (!supabase) throw new Error('Supabase is not configured.');
    const cleanEmail = email.trim().toLowerCase();
    if (!isValidRVCEEmail(cleanEmail)) {
      throw new Error('Please enter your @rvce.edu.in email address.');
    }

    const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
      redirectTo: `${window.location.origin}/forgot-password`,
    });
    if (error) throw new Error(error.message);
  };

  const completePasswordReset = async (newPassword) => {
    if (!supabase) throw new Error('Supabase is not configured.');
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) throw new Error(error.message);
  };

  const updateUserProfile = async ({ name, phone }) => {
    if (!supabase || !currentUser) {
      throw new Error('You must be signed in to update your profile.');
    }
    const cleanName = name.trim();
    const cleanPhone = phone.trim();
    if (cleanName.length < 2) {
      throw new Error('Name must be at least 2 characters.');
    }
    if (!isValidPhone(cleanPhone)) {
      throw new Error('Please enter a valid 10-digit phone number.');
    }

    const { error } = await supabase
      .from('users')
      .update({
        name: cleanName,
        phone: cleanPhone,
        updated_at: new Date().toISOString(),
      })
      .eq('uid', currentUser.id);

    if (error) throw new Error(error.message);

    await supabase.auth.updateUser({
      data: { name: cleanName, phone: cleanPhone },
    });

    setUserProfile((prev) => ({
      ...prev,
      name: cleanName,
      phone: cleanPhone,
    }));
  };

  const normalizedUser = currentUser
    ? {
        ...currentUser,
        uid: currentUser.id,
        emailVerified: Boolean(currentUser.email_confirmed_at),
      }
    : null;

  const isVerifiedRVCE = Boolean(
    normalizedUser &&
      normalizedUser.emailVerified &&
      isValidRVCEEmail(normalizedUser.email)
  );

  const isAdmin = Boolean(isVerifiedRVCE && userProfile?.role === 'admin');

  return (
    <AuthContext.Provider
      value={{
        currentUser: normalizedUser,
        userProfile,
        isAdmin,
        isVerifiedRVCE,
        loading,
        register,
        login,
        logout,
        resendVerification,
        refreshVerificationStatus,
        resetPassword,
        completePasswordReset,
        updateUserProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
