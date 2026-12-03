import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useNavigate } from 'react-router-dom';
import { API_BASE_URL, api, onUnauthorized } from '../api/client.js';
import { SESSION_EXPIRED_MESSAGE } from '../utils/errors.js';

const AuthContext = createContext(null);

const enviarLogoutBeacon = () => {
  const url = `${API_BASE_URL}/api/auth/logout`;
  if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
    navigator.sendBeacon(url);
    return;
  }
  void fetch(url, { method: 'POST', credentials: 'include', keepalive: true }).catch(() => {});
};

const esRecarga = () =>
  typeof performance !== 'undefined' &&
  performance.getEntriesByType?.('navigation')[0]?.type === 'reload';

export function AuthProvider({ children }) {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState('loading');
  const [message, setMessage] = useState('');

  const refresh = useCallback(async () => {
    setStatus('loading');
    try {
      const payload = await api.get('/api/users/me', { suppressUnauthorized: true });
      setUser(payload.data);
      setStatus('authenticated');
      setMessage('');
    } catch {
      setUser(null);
      setStatus('anonymous');
      setMessage('');
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(
    () =>
      onUnauthorized(() => {
        setUser(null);
        setStatus('anonymous');
        setMessage(SESSION_EXPIRED_MESSAGE);
        navigate('/login', { replace: true });
      }),
    [navigate],
  );

  const sesionCerradaPorNavegacion = useRef(false);

  useEffect(() => {
    if (user?.rol !== 'jugador') return undefined;

    sesionCerradaPorNavegacion.current = false;

    const finalizarSesion = (async) => {
      if (sesionCerradaPorNavegacion.current) return;
      sesionCerradaPorNavegacion.current = true;

      if (async) {
        void api.post('/api/auth/logout').catch(() => {});
      } else {
        enviarLogoutBeacon();
      }

      setUser(null);
      setStatus('anonymous');
      setMessage('');
    };

    const handleBeforeUnload = () => {
      if (!esRecarga()) finalizarSesion(false);
    };

    const handlePageHide = (event) => {
      if (!event.persisted && !esRecarga()) finalizarSesion(false);
    };

    const handlePopState = (event) => {
      if (event.state == null) finalizarSesion(true);
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    window.addEventListener('pagehide', handlePageHide);
    window.addEventListener('popstate', handlePopState);

    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      window.removeEventListener('pagehide', handlePageHide);
      window.removeEventListener('popstate', handlePopState);
    };
  }, [user?.rol]);

  const login = useCallback(async (credentials) => {
    const payload = await api.post('/api/auth/login', credentials);
    setUser(payload.data);
    setStatus('authenticated');
    setMessage('');
    return payload.data;
  }, []);

  const register = useCallback(async (data) => {
    const payload = await api.post('/api/auth/register', data);
    setUser(payload.data);
    setStatus('authenticated');
    setMessage('');
    return payload.data;
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.post('/api/auth/logout');
    } finally {
      setUser(null);
      setStatus('anonymous');
      setMessage('');
    }
  }, []);

  const updateMe = useCallback(async (changes) => {
    const payload = await api.patch('/api/users/me', changes);
    setUser(payload.data);
    return payload.data;
  }, []);

  const value = useMemo(
    () => ({
      user,
      status,
      message,
      isAdmin: user?.rol === 'administrador',
      isPlayer: user?.rol === 'jugador',
      refresh,
      login,
      register,
      logout,
      updateMe,
    }),
    [user, status, message, refresh, login, register, logout, updateMe],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth debe usarse dentro de AuthProvider');
  return context;
}
