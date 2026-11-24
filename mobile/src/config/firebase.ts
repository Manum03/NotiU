import AsyncStorage from '@react-native-async-storage/async-storage';
import { getApp, getApps, initializeApp } from 'firebase/app';
import * as firebaseAuth from 'firebase/auth';
import type { Auth, Persistence } from 'firebase/auth';

// Configuración de la app web registrada en Firebase
// (Consola de Firebase > Configuración del proyecto > Tus apps > App web).
const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY || 'AIzaSyDwz2F4foTX3K3VCB_v9mPpVBfUmGnHDbE',
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN || 'notiu-6ce2e.firebaseapp.com',
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID || 'notiu-6ce2e',
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET || 'notiu-6ce2e.firebasestorage.app',
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || '959854299397',
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID || '1:959854299397:web:2ca9a93e37466ed17b4f6c',
};

if (!firebaseConfig.apiKey) {
  console.warn(
    '[firebase] Falta EXPO_PUBLIC_FIREBASE_API_KEY. Copia mobile/.env.example como mobile/.env y llénalo.'
  );
}

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

// En React Native, Metro carga la versión "react-native" de Firebase Auth, que sí
// incluye getReactNativePersistence; los tipos de 'firebase/auth' no la declaran.
const { getReactNativePersistence } = firebaseAuth as unknown as {
  getReactNativePersistence: (storage: typeof AsyncStorage) => Persistence;
};

// La sesión se guarda en AsyncStorage: el usuario sigue logueado al cerrar la app
const createAuth = (): Auth => {
  try {
    return firebaseAuth.initializeAuth(app, {
      persistence: getReactNativePersistence(AsyncStorage),
    });
  } catch {
    // Con recarga en caliente (Fast Refresh) Auth ya puede estar inicializado
    return firebaseAuth.getAuth(app);
  }
};

export const auth = createAuth();

// Emulador local de Auth (opcional): EXPO_PUBLIC_FIREBASE_AUTH_EMULATOR=http://192.168.x.x:9099
if (process.env.EXPO_PUBLIC_FIREBASE_AUTH_EMULATOR) {
  firebaseAuth.connectAuthEmulator(auth, process.env.EXPO_PUBLIC_FIREBASE_AUTH_EMULATOR, {
    disableWarnings: true,
  });
}