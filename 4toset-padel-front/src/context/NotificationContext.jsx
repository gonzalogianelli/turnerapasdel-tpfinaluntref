import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, queryString } from '../api/client.js';
import { useAuth } from './AuthContext.jsx';

const NotificationContext = createContext(null);

export function NotificationProvider({ children }) {
  const { status, isAdmin } = useAuth();
  const [avisos, setAvisos] = useState([]);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    if (status !== 'authenticated') {
      setAvisos([]);
      return [];
    }

    setLoading(true);
    try {
      const path = isAdmin
        ? `/api/notificaciones${queryString({ limit: 100 })}`
        : `/api/reservas${queryString({ estado: 'confirmada', limit: 100 })}`;
      const payload = await api.get(path);
      const estadoEsperado = isAdmin ? 'pendiente' : 'confirmada';
      const items = (payload?.data || []).filter((aviso) => aviso.estado === estadoEsperado);
      setAvisos(items);
      return items;
    } catch {
      setAvisos([]);
      return [];
    } finally {
      setLoading(false);
    }
  }, [status, isAdmin]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const count = isAdmin
    ? avisos.filter((aviso) => aviso.estado === 'pendiente').length
    : avisos.length;
  const value = useMemo(
    () => ({ avisos, count, loading, refresh }),
    [avisos, count, loading, refresh],
  );

  return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>;
}

export function useNotifications() {
  const context = useContext(NotificationContext);
  if (!context) throw new Error('useNotifications debe usarse dentro de NotificationProvider');
  return context;
}
