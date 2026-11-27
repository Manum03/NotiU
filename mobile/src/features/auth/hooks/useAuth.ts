
// hook de autenticacion de firebase
// escucha los cambios en la sesion del usuario y permite conocer su estado de autenticacion al abrir la aplicacion

import { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';

import { subscribeToAuthChanges } from '../../../services/auth/authService';

// tipo de datos del estado de autenticacion
// define el usuario actual y el estado de inicializacion de firebase

type AuthState = {
  user: User | null;
  initializing: boolean;
};

// hook para gestionar la sesion del usuario
// recupera la sesion guardada y actualiza el estado cuando firebase detecta cambios de autenticacion

export function useAuth(): AuthState {
  const [state, setState] = useState<AuthState>({
    user: null,
    initializing: true,
  });

  useEffect(
    () =>
      subscribeToAuthChanges((user) =>
        setState({
          user,
          initializing: false,
        })
      ),
    []
  );

  return state;
}
