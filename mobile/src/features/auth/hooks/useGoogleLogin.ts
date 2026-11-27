
// hook reutilizable para iniciar sesion con google
// permite gestionar la autenticacion mediante google desde las pantallas de bienvenida, inicio de sesion y registro

import { useState } from 'react';
import { Alert } from 'react-native';

import {
  getAuthErrorMessage,
  loginWithGoogle,
} from '../../../services/auth/authService';

// hook de inicio de sesion con google
// controla el estado de carga y ejecuta la funcion correspondiente cuando la autenticacion finaliza correctamente

export function useGoogleLogin(onSuccess: () => void) {
  const [loading, setLoading] = useState(false);

  // proceso de autenticacion con google
  // evita solicitudes duplicadas, inicia la autenticacion y controla los posibles errores

  const signIn = async () => {
    if (loading) return;

    try {
      setLoading(true);

      // cancelacion del inicio de sesion
      // si el usuario cierra la ventana de google no se muestra ningun mensaje de error

      const user = await loginWithGoogle();

      if (user) {
        onSuccess();
      }
    } catch (error: unknown) {
      console.error('Error al continuar con Google:', error);

      Alert.alert(
        'No se pudo continuar con Google',
        getAuthErrorMessage(error)
      );
    } finally {
      setLoading(false);
    }
  };

  return { loading, signIn };
}
