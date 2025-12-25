'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

// Mock User Interface (сумісний з Firebase User)
interface MockUser {
  uid: string;
  displayName: string | null;
  email: string | null;
  photoURL: string | null;
}

interface AuthContextType {
  user: MockUser | null;
  loading: boolean;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  signInWithGoogle: async () => {},
  signOut: async () => {},
});

// Ключ для localStorage
const MOCK_AUTH_KEY = 'aura_mock_auth_user';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<MockUser | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    // Імітація перевірки сесії при завантаженні
    const storedUser = localStorage.getItem(MOCK_AUTH_KEY);
    if (storedUser) {
      try {
        setUser(JSON.parse(storedUser));
      } catch (e) {
        console.error("Failed to parse mock user", e);
        localStorage.removeItem(MOCK_AUTH_KEY);
      }
    }
    setLoading(false);
  }, []);

  const signInWithGoogle = async () => {
    setLoading(true);
    
    // Імітація затримки мережі
    await new Promise(resolve => setTimeout(resolve, 800));

    const mockUser: MockUser = {
      uid: 'mock-user-123',
      displayName: 'Test Developer',
      email: 'dev@auramaster.ai',
      photoURL: null // Або посилання на плейсхолдер
    };

    setUser(mockUser);
    localStorage.setItem(MOCK_AUTH_KEY, JSON.stringify(mockUser));
    setLoading(false);
    
    router.push('/dashboard');
  };

  const signOut = async () => {
    setLoading(true);
    await new Promise(resolve => setTimeout(resolve, 300));
    
    setUser(null);
    localStorage.removeItem(MOCK_AUTH_KEY);
    setLoading(false);
    
    router.push('/');
  };

  return (
    <AuthContext.Provider value={{ user, loading, signInWithGoogle, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
