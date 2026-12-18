import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);
const TOKEN_KEY = 'edulearn_token';
const USER_KEY = 'edulearn_user';

function normalizeRole(roleKey) {
  if (roleKey === 'administrator') return 'admin';
  if (roleKey === 'instructor') return 'instructor';
  return 'student';
}

function getDefaultTitle(role) {
  if (role === 'admin') return 'Administrator';
  if (role === 'instructor') return 'Instructor';
  return 'Student';
}

export function normalizeUser(raw) {
  if (!raw) return null;

  const role = normalizeRole(raw.role || raw.role_key);
  const firstName = raw.first_name || '';
  const lastName = raw.last_name || '';
  const fullName = `${firstName} ${lastName}`.trim();
  const name = raw.display_name || fullName || raw.name || raw.email || 'EduLearn User';
  const defaultAvatar = `https://api.dicebear.com/9.x/avataaars/svg?seed=${encodeURIComponent(name)}`;
  const emailVerifiedAt = raw.email_verified_at || null;
  const emailVerified =
    typeof raw.email_verified === 'boolean' ? raw.email_verified : Boolean(emailVerifiedAt);

  return {
    id: raw.user_id ?? raw.id,
    user_id: raw.user_id ?? raw.id,
    email: raw.email || '',
    first_name: firstName,
    last_name: lastName,
    display_name: raw.display_name || '',
    name,
    role,
    role_key: raw.role || raw.role_key || role,
    title: raw.title || getDefaultTitle(role),
    bio: raw.bio || '',
    avatar: raw.avatar_url || raw.avatar || defaultAvatar,
    avatar_url: raw.avatar_url || null,
    status: raw.status || 'active',
    email_verified_at: emailVerifiedAt,
    email_verified: emailVerified,
    created_at: raw.created_at || null,
  };
}

function readStoredUser() {
  try {
    const token = localStorage.getItem(TOKEN_KEY);
    const raw = localStorage.getItem(USER_KEY);
    if (!token || !raw) return null;
    return normalizeUser(JSON.parse(raw));
  } catch {
    return null;
  }
}

function persistUser(normalizedUser) {
  try {
    if (normalizedUser) {
      localStorage.setItem(USER_KEY, JSON.stringify(normalizedUser));
    } else {
      localStorage.removeItem(USER_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => readStoredUser());
  const [authLoading, setAuthLoading] = useState(() => Boolean(localStorage.getItem(TOKEN_KEY)));

  const clearSession = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    setUser(null);
  }, []);

  const refreshProfile = useCallback(async () => {
    const res = await api.get('/profile/me');
    const rawProfile = res.data?.data?.profile || res.data?.data;
    const normalized = normalizeUser(rawProfile);
    setUser(normalized);
    persistUser(normalized);
    return normalized;
  }, []);

  // Verify stored session token with the backend on page refresh
  useEffect(() => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) return undefined;

    let active = true;

    api
      .get('/profile/me')
      .then((res) => {
        if (!active) return;
        const rawProfile = res.data?.data?.profile || res.data?.data;
        const normalized = normalizeUser(rawProfile);
        setUser(normalized);
        persistUser(normalized);
      })
      .catch((err) => {
        if (!active) return;
        const status = err?.response?.status;
        if (status === 401 || status === 403) {
          clearSession();
        }
      })
      .finally(() => {
        if (active) setAuthLoading(false);
      });

    return () => {
      active = false;
    };
  }, [clearSession]);

  // Shared helper to complete a session after login, registration, or Google auth
  const establishSession = async (payload) => {
    if (!payload?.token) {
      throw new Error('Authentication token was not returned by the server.');
    }

    localStorage.setItem(TOKEN_KEY, payload.token);

    try {
      const profile = await refreshProfile();
      return {
        ...profile,
        is_new_user: Boolean(payload.is_new_user),
        email_sent: payload.email_sent,
        message: payload.message,
      };
    } catch {
      const fallbackUser = normalizeUser(payload.user);
      setUser(fallbackUser);
      persistUser(fallbackUser);
      return {
        ...fallbackUser,
        is_new_user: Boolean(payload.is_new_user),
        email_sent: payload.email_sent,
        message: payload.message,
      };
    }
  };

  // Real Backend Registration with Soft Verification Auto-Login
  const register = async ({ firstName, lastName, email, password, role = 'student' }) => {
    const cleanFirst = firstName.trim();
    const cleanLast = lastName.trim();

    const res = await api.post('/auth/register', {
      first_name: cleanFirst,
      last_name: cleanLast,
      display_name: `${cleanFirst} ${cleanLast}`.trim(),
      email: email.trim(),
      password,
      role,
    });

    const payload = res.data?.data || {};
    return establishSession(payload);
  };

  // Real Backend Login: POST /api/auth/login -> GET /api/profile/me
  const login = async ({ email, password }) => {
    const res = await api.post('/auth/login', {
      email: email.trim(),
      password,
    });

    return establishSession(res.data?.data || {});
  };

  // Real Backend Google Sign-In / Sign-Up: POST /api/auth/google -> GET /api/profile/me
  const loginWithGoogle = async ({ credential, role } = {}) => {
    const body = { credential };
    if (role === 'student' || role === 'instructor') {
      body.role = role;
    }

    const res = await api.post('/auth/google', body);
    return establishSession(res.data?.data || {});
  };

  // Real Backend Logout: POST /api/auth/logout
  const logout = async () => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (token) {
      try {
        await api.post('/auth/logout');
      } catch {
        // Session may already be expired or revoked
      }
    }
    clearSession();
  };

  const updateUser = (updates) => {
    setUser((prev) => {
      if (!prev) return prev;
      const merged = normalizeUser({ ...prev, ...updates });
      persistUser(merged);
      return merged;
    });
  };

  const resetAvatar = () => {
    setUser((prev) => {
      if (!prev) return prev;
      const defaultAvatar = `https://api.dicebear.com/9.x/avataaars/svg?seed=${encodeURIComponent(
        prev.name
      )}`;
      const next = { ...prev, avatar: defaultAvatar, avatar_url: null };
      persistUser(next);
      return next;
    });
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        authLoading,
        register,
        login,
        loginWithGoogle,
        logout,
        refreshProfile,
        updateUser,
        resetAvatar,
        isAuthenticated: Boolean(user),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}