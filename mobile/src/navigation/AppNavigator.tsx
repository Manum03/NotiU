import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, AppState, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import * as Notifications from 'expo-notifications';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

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
import StudyMethodsScreen from '../features/studyMethods/screens/StudyMethodsScreen';
import StudyMethodDetailScreen from '../features/studyMethods/screens/StudyMethodDetailScreen';
import FlashcardsActivityScreen from '../features/studyMethods/screens/FlashcardsActivityScreen';
import type { Subject } from '../features/subjects/types';
import { useAuth } from '../features/auth/hooks/useAuth';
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
  StudyMethods: undefined;
  StudyMethodDetail: { methodId: string; reviewId?: string };
  FlashcardsActivity: undefined;
  AddTask: {
  type?: 'tarea' | 'recordatorio' | 'nota' | 'checklist';
  taskId?: string;
} | undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

// Pantallas que se pueden ver sin sesiÃ³n
const AUTH_ROUTES: (keyof RootStackParamList)[] = ['Welcome', 'Login', 'Register'];

type SpacedReviewNotice = {
  reviewId: string;
  topic: string;
};

function SpacedReviewToast({ enabled }: { enabled: boolean }) {
  const [notice, setNotice] = useState<SpacedReviewNotice | null>(null);
  const noticeRef = useRef<SpacedReviewNotice | null>(null);
  const translateY = useRef(new Animated.Value(-190)).current;
  const checking = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const dismissNotice = () => {
    if (timer.current) {
      clearTimeout(timer.current);
      timer.current = null;
    }

    Animated.timing(translateY, {
      toValue: -190,
      duration: 220,
      useNativeDriver: true,
    }).start(() => {
      noticeRef.current = null;
      setNotice(null);
    });
  };

  const openNotice = () => {
    if (!notice) return;

    const reviewId = notice.reviewId;
    dismissNotice();

    if (navigationRef.isReady()) {
      navigationRef.navigate('StudyMethodDetail', {
        methodId: 'spaced-repetition',
        reviewId,
      });
    }
  };

  useEffect(() => {
    if (!enabled) return;

    let mounted = true;

    const checkReviews = async () => {
      if (checking.current || noticeRef.current) return;

      checking.current = true;

      try {
        const [storedReviews, storedShown] = await Promise.all([
          AsyncStorage.getItem('@notiu/spaced-repetition/reviews'),
          AsyncStorage.getItem('@notiu/spaced-repetition/notified'),
        ]);

        if (!mounted || !storedReviews) return;

        const reviews = JSON.parse(storedReviews);
        const shownIds: string[] = storedShown ? JSON.parse(storedShown) : [];

        if (!Array.isArray(reviews)) return;

        let candidate: SpacedReviewNotice | null = null;
        let candidateKey = '';

        for (const review of reviews) {
          if (
            !review ||
            typeof review.id !== 'string' ||
            typeof review.topic !== 'string' ||
            !Array.isArray(review.reviewDates) ||
            !Array.isArray(review.completedReviews)
          ) {
            continue;
          }

          for (let index = 0; index < review.reviewDates.length; index += 1) {
            const key = `${review.id}-${index}`;
            const dueDate = new Date(review.reviewDates[index]).getTime();

            if (
              Number.isFinite(dueDate) &&
              dueDate <= Date.now() &&
              !review.completedReviews.includes(index) &&
              !shownIds.includes(key)
            ) {
              candidate = {
                reviewId: review.id,
                topic: review.topic,
              };
              candidateKey = key;
              break;
            }
          }

          if (candidate) break;
        }

        if (!candidate || !mounted) return;

        const updatedShown = [...shownIds, candidateKey].slice(-500);
        await AsyncStorage.setItem(
          '@notiu/spaced-repetition/notified',
          JSON.stringify(updatedShown),
        );

        if (!mounted) return;

        noticeRef.current = candidate;
        setNotice(candidate);

        Animated.spring(translateY, {
          toValue: 0,
          useNativeDriver: true,
          damping: 18,
          stiffness: 150,
          mass: 0.8,
        }).start();

        timer.current = setTimeout(dismissNotice, 7500);
      } catch (error) {
        console.warn('[repasos] No se pudo comprobar el calendario:', error);
      } finally {
        checking.current = false;
      }
    };

    checkReviews();

    const interval = setInterval(checkReviews, 15000);
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') checkReviews();
    });

    return () => {
      mounted = false;
      clearInterval(interval);
      subscription.remove();

      if (timer.current) clearTimeout(timer.current);
    };
  }, [enabled]);

  if (!notice) return null;

  return (
    <Animated.View
      style={[
        toastStyles.position,
        { transform: [{ translateY }] },
      ]}
    >
      <Pressable style={toastStyles.card} onPress={openNotice}>
        <Image
          source={require('../assets/images/repeticion espaciada.png')}
          style={toastStyles.methodImage}
          resizeMode="contain"
        />

        <View style={toastStyles.content}>
          <Text style={toastStyles.brand}>NOTIU · RECORDATORIO</Text>
          <Text style={toastStyles.title}>¡ES HORA DE REPASAR!</Text>
          <Text style={toastStyles.description} numberOfLines={2}>
            Tu repaso de {notice.topic} está listo.
          </Text>
          <Text style={toastStyles.action}>IR A REPASAR  →</Text>
        </View>

        <Pressable
          style={toastStyles.close}
          onPress={dismissNotice}
          hitSlop={10}
        >
          <Text style={toastStyles.closeText}>×</Text>
        </Pressable>
      </Pressable>
    </Animated.View>
  );
}

const toastStyles = StyleSheet.create({
  position: {
    position: 'absolute',
    top: 52,
    left: 16,
    right: 16,
    zIndex: 10000,
    elevation: 20,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#260A13',
    borderWidth: 1,
    borderColor: '#572033',
    borderRadius: 12,
    padding: 16,
    minHeight: 116,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
  },
  methodImage: {
    width: 92,
    height: 92,
    marginRight: 14,
  },
  content: {
    flex: 1,
    gap: 4,
  },
  brand: {
    color: '#C9B8B1',
    fontSize: 9,
    letterSpacing: 1,
    fontWeight: 'bold',
  },
  title: {
    color: '#E9DDD3',
    fontSize: 15,
    fontWeight: 'bold',
  },
  description: {
    color: '#C9B8B1',
    fontSize: 12,
  },
  action: {
    color: '#AA0330',
    fontSize: 11,
    fontWeight: 'bold',
    marginTop: 5,
    letterSpacing: 0.6,
  },
  close: {
    alignSelf: 'flex-start',
    paddingHorizontal: 5,
  },
  closeText: {
    color: '#C9B8B1',
    fontSize: 23,
  },
});
export default function AppNavigator() {
  // SesiÃ³n de Firebase: decide la pantalla inicial y detecta cuando se cierra
  const { user, initializing } = useAuth();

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
      <View style={{ flex: 1, backgroundColor: '#10060A', justifyContent: 'center' }}>
        <ActivityIndicator color="#AA0330" />
      </View>
    );
  }

  return (
    <View style={{ flex: 1 }}>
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
        <Stack.Screen name="StudyMethods" component={StudyMethodsScreen} />
        <Stack.Screen name="StudyMethodDetail" component={StudyMethodDetailScreen} />
        <Stack.Screen name="FlashcardsActivity" component={FlashcardsActivityScreen} />
      </Stack.Navigator>
      </NavigationContainer>
      <SpacedReviewToast enabled={!!user} />
    </View>
  );
}
