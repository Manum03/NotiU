import React, { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import * as Notifications from 'expo-notifications';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import StudyMethodsScreen from '../features/studyMethods/screens/StudyMethodsScreen';
import StudyMethodDetailScreen from '../features/studyMethods/screens/StudyMethodDetailScreen';

import WelcomeScreen from '../features/auth/screens/WelcomeScreen';
import LoginScreen from '../features/auth/screens/LoginScreen';
import RegisterScreen from '../features/auth/screens/RegisterScreen';
import HomeScreen from '../features/home/screens/HomeScreen';
import SubjectsScreen from '../features/subjects/screens/SubjectsScreen';
import SubjectDetailScreen from '../features/subjects/screens/SubjectDetailScreen';
import AddSubjectScreen from '../features/subjects/screens/AddSubjectScreen';
import AddTaskScreen from '../features/tasks/screens/AddTaskScreen';
import RemindersScreen from '../features/tasks/screens/RemindersScreen';
import ConnectMoodleScreen from '../features/integrations/screens/ConnectMoodleScreen';
import IntegrationsScreen from '../features/integrations/screens/IntegrationsScreen';
import TaskDetailScreen from '../features/tasks/screens/TaskDetailScreen';
import NotificationsScreen from '../features/notifications/screens/NotificationsScreen';
import ProfileScreen from '../features/profile/screens/ProfileScreen';
import AppearanceScreen from '../features/profile/screens/AppearanceScreen';
import type { Subject } from '../features/subjects/types';
import { useAuth } from '../features/auth/hooks/useAuth';
import { useAppTheme } from '../core/theme/ThemeProvider';
import { navigationRef } from './navigationRef';
import {
  openFromNotification,
  registerForPushNotifications,
} from '../services/notifications/pushService';

export type RootStackParamList = {
  Tasks: undefined;
  Welcome: undefined;
  Login: undefined;
  Register: undefined;
  Home: undefined;
  Subjects: undefined;
  SubjectDetail: { subject: Subject };
  AddSubject: { subjectId?: string } | undefined;
  ConnectMoodle: undefined;
  Integrations: undefined;
  TaskDetail: { taskId: string };
  Notifications: undefined;
  Profile: undefined;
  Appearance: undefined;
  StudyMethods: undefined;
  StudyMethodDetail: { methodId: string };
  AddTask: {
  type?: 'tarea' | 'recordatorio' | 'nota' | 'checklist';
  taskId?: string;
} | undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

// Pantallas que se pueden ver sin sesiÃ³n
const AUTH_ROUTES: (keyof RootStackParamList)[] = ['Welcome', 'Login', 'Register'];

export default function AppNavigator() {
  // SesiÃ³n de Firebase: decide la pantalla inicial y detecta cuando se cierra
  const { user, initializing } = useAuth();
  const { colors } = useAppTheme();

  // Si la sesiÃ³n termina (logout o sesiÃ³n revocada) estando dentro de la app,
  // se vuelve a la bienvenida. El login sigue navegando como antes (onLoginSuccess).
  useEffect(() => {
    if (initializing || user || !navigationRef.isReady()) return;
    const current = navigationRef.getCurrentRoute()?.name;
    if (current && !AUTH_ROUTES.includes(current)) {
      navigationRef.reset({ index: 0, routes: [{ name: 'Welcome' }] });
    }
  }, [user, initializing]);

  // Con sesiÃ³n: pide permiso de notificaciones (solo la primera vez) y registra el
  // dispositivo en el backend para recibir push
  useEffect(() => {
    if (!user) return;
    registerForPushNotifications()
      .then((result) => {
        if (result.status === 'unavailable') console.info('[push]', result.reason);
      })
      .catch((error) => console.warn('[push] No se pudo registrar el dispositivo:', error));
  }, [user]);

  // Toque en una notificaciÃ³n (con la app abierta, en segundo plano o cerrada).
  // Se espera a que la navegaciÃ³n estÃ© lista y haya sesiÃ³n antes de abrir la pantalla.
  const [navigationReady, setNavigationReady] = useState(false);
  const lastNotificationResponse = Notifications.useLastNotificationResponse();

  useEffect(() => {
    if (!lastNotificationResponse || !navigationReady || !user) return;
    openFromNotification(lastNotificationResponse);
    // Se limpia para no volver a abrirla al re-renderizar
    Notifications.clearLastNotificationResponseAsync().catch(() => {});
  }, [lastNotificationResponse, navigationReady, user]);

  if (initializing) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background, justifyContent: 'center' }}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  return (
    <NavigationContainer ref={navigationRef} onReady={() => setNavigationReady(true)}>
      <Stack.Navigator
        // Solo se lee al montar: con sesiÃ³n guardada se entra directo al Home
        initialRouteName={user ? 'Home' : 'Welcome'}
        screenOptions={{ headerShown: false }}
      >
        <Stack.Screen name="Welcome">
          {({ navigation }) => (
            <WelcomeScreen
              onLogin={() => navigation.navigate('Login')}
              onRegister={() => navigation.navigate('Register')}
              onGoogleSuccess={() => navigation.replace('Home')}
            />
          )}
        </Stack.Screen>

        <Stack.Screen name="Login">
          {({ navigation }) => (
            <LoginScreen
              onBack={() => navigation.goBack()}
              onRegister={() => navigation.navigate('Register')}
              onLoginSuccess={() => navigation.replace('Home')}
            />
          )}
        </Stack.Screen>

        <Stack.Screen name="Register">
          {({ navigation }) => (
            <RegisterScreen
              onBack={() => navigation.goBack()}
              onLogin={() => navigation.navigate('Login')}
              onGoogleSuccess={() => navigation.replace('Home')}
            />
          )}
        </Stack.Screen>

        <Stack.Screen name="Home" component={HomeScreen} />
        <Stack.Screen name="Subjects" component={SubjectsScreen} />
        <Stack.Screen name="SubjectDetail" component={SubjectDetailScreen} />
        <Stack.Screen name="AddSubject" component={AddSubjectScreen} />
        <Stack.Screen name="AddTask" component={AddTaskScreen} />
        <Stack.Screen name="Tasks" component={RemindersScreen} />
        <Stack.Screen name="ConnectMoodle" component={ConnectMoodleScreen} />
        <Stack.Screen name="Integrations" component={IntegrationsScreen} />
        <Stack.Screen name="TaskDetail" component={TaskDetailScreen} />
        <Stack.Screen name="Notifications" component={NotificationsScreen} />
        <Stack.Screen name="Profile" component={ProfileScreen} />
        <Stack.Screen name="Appearance" component={AppearanceScreen} />
        <Stack.Screen name="StudyMethods" component={StudyMethodsScreen} />
        <Stack.Screen name="StudyMethodDetail" component={StudyMethodDetailScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}



