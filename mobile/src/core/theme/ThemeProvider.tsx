import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  DEFAULT_BASE_COLOR,
  getThemeColors,
  getUrgencyColors,
  normalizeHex,
  urgencyColors,
  type ThemeColors,
  type ThemeMode,
} from './colorUtils';

const MODE_STORAGE_KEY = '@notiu/theme-mode';
const COLOR_STORAGE_KEY = '@notiu/theme-base-color';

type ThemeContextValue = {
  mode: ThemeMode;
  baseColor: string;
  colors: ThemeColors;
  urgencyColors: typeof urgencyColors;
  isReady: boolean;
  setMode: (mode: ThemeMode) => Promise<void>;
  setBaseColor: (color: string) => Promise<void>;
  toggleMode: () => Promise<void>;
};

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

type ThemeProviderProps = {
  children: ReactNode;
};

export function ThemeProvider({ children }: ThemeProviderProps) {
  const [mode, setModeState] = useState<ThemeMode>('dark');
  const [baseColor, setBaseColorState] = useState(DEFAULT_BASE_COLOR);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    let mounted = true;

    const loadPreferences = async () => {
      try {
        const [savedMode, savedColor] = await Promise.all([
          AsyncStorage.getItem(MODE_STORAGE_KEY),
          AsyncStorage.getItem(COLOR_STORAGE_KEY),
        ]);

        if (!mounted) return;

        if (savedMode === 'light' || savedMode === 'dark') {
          setModeState(savedMode);
        }

        if (savedColor) {
          setBaseColorState(normalizeHex(savedColor));
        }
      } catch (error) {
        console.warn('No se pudieron cargar las preferencias de apariencia.', error);
      } finally {
        if (mounted) {
          setIsReady(true);
        }
      }
    };

    loadPreferences();

    return () => {
      mounted = false;
    };
  }, []);

  const setMode = useCallback(async (nextMode: ThemeMode) => {
    setModeState(nextMode);

    try {
      await AsyncStorage.setItem(MODE_STORAGE_KEY, nextMode);
    } catch (error) {
      console.warn('No se pudo guardar el modo de apariencia.', error);
    }
  }, []);

  const setBaseColor = useCallback(async (nextColor: string) => {
    const normalized = normalizeHex(nextColor);
    setBaseColorState(normalized);

    try {
      await AsyncStorage.setItem(COLOR_STORAGE_KEY, normalized);
    } catch (error) {
      console.warn('No se pudo guardar el color de apariencia.', error);
    }
  }, []);

  const toggleMode = useCallback(async () => {
    await setMode(mode === 'dark' ? 'light' : 'dark');
  }, [mode, setMode]);

  const colors = useMemo(
    () => getThemeColors(mode, baseColor),
    [mode, baseColor],
  );

  const urgencyPalette = useMemo(
    () => getUrgencyColors(mode),
    [mode],
  );

  const value = useMemo(
    () => ({
      mode,
      baseColor,
      colors,
      urgencyColors: urgencyPalette,
      isReady,
      setMode,
      setBaseColor,
      toggleMode,
    }),
    [mode, baseColor, colors, urgencyPalette, isReady, setMode, setBaseColor, toggleMode],
  );

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useAppTheme(): ThemeContextValue {
  const context = useContext(ThemeContext);

  if (!context) {
    throw new Error('useAppTheme debe utilizarse dentro de ThemeProvider.');
  }

  return context;
}

