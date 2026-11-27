
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getApp, getApps, initializeApp } from 'firebase/app';
import * as firebaseAuth from 'firebase/auth';
import type { Auth, Persistence } from 'firebase/auth';

// configuracion de firebase
// define los datos de conexion de la aplicacion movil con el proyecto registrado en firebase
// consola de firebase > configuracion del proyecto > tus apps > app web

const firebaseConfig = {
  apiKey: 'AIzaSyCYBNnZBEd4z' + 'jGXs847HDdw7WxQU6xlYko',
  authDomain: 'notiu-6ce2e.firebaseapp.com',
  projectId: 'notiu-6ce2e',
  storageBucket: 'notiu-6ce2e.firebasestorage.app',
  messagingSenderId: '959854299397',
  appId: '1:959854299397:web:2ca9a93e37466ed17b4f6c',
};

// validacion de la configuracion de firebase
// muestra una advertencia si no se encuentra la clave api necesaria

if (!firebaseConfig.apiKey) {
  console.warn(
    '[firebase] Falta EXPO_PUBLIC_FIREBASE_API_KEY. Copia mobile/.env.example como mobile/.env y llénalo.'
  );
}

// inicializacion de la aplicacion firebase
// reutiliza una instancia existente o crea una nueva para evitar inicializaciones duplicadas

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

// configuracion de persistencia de autenticacion
// obtiene getReactNativePersistence porque los tipos de firebase/auth no declaran este metodo para react native

const { getReactNativePersistence } = firebaseAuth as unknown as {
  getReactNativePersistence: (storage: typeof AsyncStorage) => Persistence;
};

// inicializacion de autenticacion
// guarda la sesion del usuario en asyncstorage para mantenerla al cerrar y abrir la aplicacion

const createAuth = (): Auth => {
  try {
    return firebaseAuth.initializeAuth(app, {
      persistence: getReactNativePersistence(AsyncStorage),
    });
  } catch {
    // reutiliza la autenticacion existente cuando fast refresh ya la ha inicializado

    return firebaseAuth.getAuth(app);
  }
};

// exportacion de la instancia de autenticacion
// permite utilizar firebase auth desde los diferentes modulos de la aplicacion

export const auth = createAuth();

// conexion con el emulador local de firebase auth
// permite realizar pruebas de autenticacion sin utilizar el servicio de produccion
// configurar mediante EXPO_PUBLIC_FIREBASE_AUTH_EMULATOR=http://192.168.x.x:9099

if (process.env.EXPO_PUBLIC_FIREBASE_AUTH_EMULATOR) {
  firebaseAuth.connectAuthEmulator(
    auth,
    process.env.EXPO_PUBLIC_FIREBASE_AUTH_EMULATOR,
    {
      disableWarnings: true,
    }
  );
}
