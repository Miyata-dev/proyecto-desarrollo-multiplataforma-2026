import { createContext, useState, useEffect, useContext } from 'react';
import { Platform } from 'react-native';
import { AlimentoService } from '../services/alimentos';
import { KEYS } from "../constants/localStorage/keys"

const AlimentosContext = createContext(undefined);

export const AlimentosProvider = ({ children }) => {
  const [alimentos, setAlimentos] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAlimentos = async () => {
      const token = Platform.OS === 'web' && typeof localStorage !== 'undefined' ? localStorage.getItem(KEYS.TOKEN) : null;

      if (!token) return setLoading(false); //se asegura de obtener los alimentos solo si el token existe.

      try {
        const data = await AlimentoService.getAlimentos(token);
        const arraySeguro = Array.isArray(data) ? data : (data.items || []);

        console.log({ data, arraySeguro });
        setAlimentos(arraySeguro);
      } catch (error) {
        console.error("Error fetching alimentos", error);
      } finally {
        setLoading(false);
      }
    };
    fetchAlimentos();
  }, []);

  const addAlimentos = (alimento) => {
    setAlimentos(value => [...value, alimento]);
  }

  const value = { alimentos, loading, addAlimentos }

  return (
    <AlimentosContext.Provider value={value}>
      {children}
    </AlimentosContext.Provider>
  );
};

export const useAlimentos = () => {
  const context = useContext(AlimentosContext);

  if (context === undefined) {
    throw new Error('useAlimentos must be used within an AlimentosProvider');
  }
  return context;
};