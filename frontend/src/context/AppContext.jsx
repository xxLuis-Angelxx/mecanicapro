import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { apiRequest } from '../services/api.js';
import { useAuth } from './AuthContext.jsx';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const { user, loading: authLoading } = useAuth();
  const [servicios, setServicios] = useState([]);
  const [cotizaciones, setCotizaciones] = useState([]);
  const [clientes, setClientes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState('');

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const servicesData = await apiRequest('/servicios');
      let quotesData = [];
      let clientsData = [];
      if (user) {
        quotesData = await apiRequest('/cotizaciones');
        if (user.role === 'admin') clientsData = await apiRequest('/clientes');
      }
      setServicios(servicesData);
      setCotizaciones(quotesData);
      setClientes(clientsData);
      setApiError('');
    } catch (error) {
      setApiError(error.message || 'No se pudieron cargar los datos.');
    } finally {
      setLoading(false);
    }
  }, [user?.id, user?.role]);

  useEffect(() => {
    if (!authLoading) refresh();
  }, [authLoading, refresh]);

  const addService = async (service) => {
    const created = await apiRequest('/servicios', { method: 'POST', body: JSON.stringify(service) });
    setServicios((previous) => [created, ...previous]);
    return created;
  };
  const updateService = async (id, changes) => {
    const updated = await apiRequest(`/servicios/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(changes) });
    setServicios((previous) => previous.map((item) => item.id === id ? updated : item));
    return updated;
  };
  const toggleService = async (id) => {
    const current = servicios.find((service) => service.id === id);
    if (!current) return null;
    return updateService(id, { activo: !current.activo });
  };
  const deleteService = async (id) => {
    await apiRequest(`/servicios/${encodeURIComponent(id)}`, { method: 'DELETE' });
    setServicios((previous) => previous.filter((item) => item.id !== id));
  };
  const addClient = async (client) => {
    const created = await apiRequest('/clientes', { method: 'POST', body: JSON.stringify(client) });
    setClientes((previous) => [created, ...previous]);
    return created;
  };
  const updateClient = async (id, changes) => {
    const updated = await apiRequest(`/clientes/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(changes) });
    setClientes((previous) => previous.map((item) => item.id === Number(id) ? updated : item));
    return updated;
  };
  const deleteClient = async (id) => {
    await apiRequest(`/clientes/${encodeURIComponent(id)}`, { method: 'DELETE' });
    setClientes((previous) => previous.filter((item) => item.id !== Number(id)));
  };
  const addQuote = async (quote) => {
    const created = await apiRequest('/cotizaciones', { method: 'POST', body: JSON.stringify(quote) });
    setCotizaciones((previous) => [created, ...previous]);
    return created;
  };
  const updateQuoteStatus = async (id, estado) => {
    const updated = await apiRequest(`/cotizaciones/${encodeURIComponent(id)}/estado`, { method: 'PATCH', body: JSON.stringify({ estado }) });
    setCotizaciones((previous) => previous.map((item) => item.id === id ? updated : item));
    return updated;
  };
  const deleteQuote = async (id) => {
    await apiRequest(`/cotizaciones/${encodeURIComponent(id)}`, { method: 'DELETE' });
    setCotizaciones((previous) => previous.filter((item) => item.id !== id));
  };

  const value = useMemo(() => ({
    servicios, cotizaciones, clientes, loading, apiError, refresh,
    addService, updateService, toggleService, deleteService,
    addClient, updateClient, deleteClient,
    addQuote, updateQuoteStatus, deleteQuote,
  }), [servicios, cotizaciones, clientes, loading, apiError, refresh]);

  return <AppContext.Provider value={value}>{apiError && <div className="api-error-banner" role="alert">{apiError}</div>}{children}</AppContext.Provider>;
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp debe usarse dentro de AppProvider.');
  return context;
}
