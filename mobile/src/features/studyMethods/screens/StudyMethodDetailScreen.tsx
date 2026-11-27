import React, { useEffect, useMemo, useRef, useState } from 'react';
import Svg, { Circle, Defs, RadialGradient, Stop, Line } from 'react-native-svg';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  Alert,
  Image,
  Linking,
  Pressable,
  PanResponder,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  Modal,
} from 'react-native';
import { Lucide } from '@react-native-vector-icons/lucide';
import { WebView } from 'react-native-webview';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import type { RootStackParamList } from '../../../navigation/AppNavigator';
import { FONTS } from '../../../core/theme/fonts';
import { useAppTheme } from '../../../core/theme/ThemeProvider';
import type { ThemeColors } from '../../../core/theme/colorUtils';
import BottomNavigation from '../../home/components/BottomNavigation';
import FlashcardsActivityScreen from './FlashcardsActivityScreen';

type Props = NativeStackScreenProps<RootStackParamList, 'StudyMethodDetail'>;

type StudyMethodColors = Pick<
  ThemeColors,
  | 'background'
  | 'text'
  | 'muted'
  | 'soft'
  | 'border'
  | 'white'
> & {
  card: string;
  wine: string;
  brightWine: string;
};
type ActiveRecallQuestion = {
  id: string;
  topic: string;
  question: string;
  answer: string;
  remembered: boolean;
  createdAt: string;
};
type SpacedReview = {
  id: string;
  topic: string;
  content: string;
  createdAt: string;
  reviewDates: string[];
  completedReviews: number[];
  hasTodayReview?: boolean;
};
type CornellSheet = {
  id: string;
  topic: string;
  keywords: string;
  notes: string;
  summary: string;
  createdAt: string;
};
type FeynmanExplanation = {
  id: string;
  topic: string;
  explanation: string;
  doubts: string;
  simplified: string;
  createdAt: string;
};

const METHODS: Record<string, {
  name: string;
  image: any;
  description: string;
  steps: string[];
  example: string;
  videoId?: string;
  videoTitle?: string;
  videoUrl?: string;
}> = {
  pomodoro: {
    name: 'Método Pomodoro',
    image: require('../../../assets/images/pomodoro.png'),
    description:
      'Es una técnica de organización del tiempo que divide el estudio en periodos de concentración, separados por descansos cortos. Ayuda a organizar las sesiones y hacer pausas.',
    steps: [
      'Elige una tarea o tema que quieras estudiar.',
      'Activa el temporizador durante 25 minutos y concéntrate en esa actividad.',
      'Cuando termine el tiempo, toma un descanso de 5 minutos.',
      'Repite el ciclo. Después de cuatro bloques, realiza un descanso más largo.',
    ],
    example:
      'Puedes dedicar un bloque a leer un tema, otro a hacer apuntes y otro a resolver ejercicios.',
    videoId: 'Ai7BBEyzy8M',
    videoUrl: 'https://www.youtube.com/embed/Ai7BBEyzy8M?si=pkFtAAQ2--G9lFx2',
    videoTitle: 'Cómo aplicar el método Pomodoro',
  },
  cornell: {
    name: 'Método Cornell',
    image: require('../../../assets/images/metodo cornell.png'),
    description:
      'Es un sistema para organizar apuntes en tres secciones: notas principales, palabras clave o preguntas y un resumen. Facilita ordenar la información y repasarla.',
    steps: [
      'Divide la hoja en una columna amplia para apuntes y otra más pequeña para preguntas o palabras clave.',
      'Durante la clase o lectura, escribe las ideas principales en la columna amplia.',
      'Después, agrega preguntas y conceptos clave en la columna pequeña.',
      'Al final, escribe un resumen breve con las ideas más importantes.',
      'Para repasar, tapa las notas e intenta responder las preguntas.',
    ],
    example:
      'En una clase de biología, escribe la explicación en la columna principal y coloca términos como célula, núcleo y membrana en la columna de claves.',
    videoId: 'vmI34vBbNCk',
    videoUrl: 'https://www.youtube.com/embed/vmI34vBbNCk?si=WHFzObg1JQRGlyfc',
    videoTitle: 'Cómo utilizar el método Cornell',
  },
  feynman: {
    name: 'Método Feynman',
    image: require('../../../assets/images/metodo feynman.png'),
    description:
      'Consiste en aprender un tema intentando explicarlo con palabras sencillas, como si se lo enseñaras a alguien que no lo conoce. Así puedes detectar qué partes todavía necesitas comprender.',
    steps: [
      'Escoge un concepto específico que quieras aprender.',
      'Explícalo con tus propias palabras, usando frases sencillas.',
      'Identifica las partes que no puedes explicar con claridad y vuelve a estudiarlas.',
      'Simplifica tu explicación y agrega ejemplos hasta que puedas expresarla con claridad.',
    ],
    example:
      'Después de estudiar la fotosíntesis, intenta explicarla sin mirar el libro y utiliza un ejemplo cotidiano para comprobar si la entendiste.',
    videoId: 'inZe9kW5djI',
    videoUrl: 'https://www.youtube.com/embed/inZe9kW5djI?si=7cGyOtH0ATrZ_GmH',
    videoTitle: 'Cómo aplicar el método Feynman',
  },
  flashcards: {
    name: 'Flashcards',
    image: require('../../../assets/images/flashcards.png'),
    description:
      'Son tarjetas de estudio que presentan una pregunta, palabra o concepto por un lado y su respuesta o explicación por el otro. Sirven para practicar la memoria y comprobar lo que recuerdas.',
    steps: [
      'Selecciona un tema y divide la información en conceptos pequeños.',
      'Escribe una pregunta o concepto en un lado de cada tarjeta.',
      'En el reverso, escribe una respuesta breve y clara.',
      'Lee la pregunta, intenta responder sin mirar y después comprueba tu respuesta.',
      'Separa las tarjetas que necesitas repasar con más frecuencia.',
    ],
    example:
      'En una tarjeta puedes escribir «¿Cuál es la función del núcleo celular?» y colocar la respuesta en el reverso.',
    videoId: 'ekah1XkiF_c',
    videoUrl: 'https://www.youtube.com/embed/ekah1XkiF_c?si=OiAR7D7N8hDHVJrd',
    videoTitle: 'Cómo estudiar con flashcards',
  },
  'active-recall': {
    name: 'Recuperación activa',
    image: require('../../../assets/images/recuperacion activa.png'),
    description:
      'Es una técnica que consiste en intentar recordar la información sin consultar el material. En lugar de releer varias veces, haces el esfuerzo de recuperar lo que aprendiste.',
    steps: [
      'Estudia un tema y cierra tus apuntes.',
      'Escribe o di en voz alta todo lo que recuerdes.',
      'Responde preguntas sobre el contenido sin consultar las respuestas.',
      'Compara lo que recordaste con tus apuntes.',
      'Repasa los puntos que no lograste recordar y vuelve a intentarlo después.',
    ],
    example:
      'Después de estudiar un capítulo, escribe cinco preguntas sobre el contenido e intenta responderlas sin abrir el libro.',
    videoId: '-Qil7UlCr6M',
    videoUrl: 'https://www.youtube.com/embed/-Qil7UlCr6M?si=UqksiNBb1BpFYkzK',
    videoTitle: 'Cómo aplicar la recuperación activa',
  },
  'spaced-repetition': {
    name: 'Repetición espaciada',
    image: require('../../../assets/images/repeticion espaciada.png'),
    description:
      'Consiste en repasar la información en diferentes momentos, dejando intervalos entre cada repaso. Permite volver al contenido de forma planificada en lugar de estudiarlo todo de una sola vez.',
    steps: [
      'Estudia el tema por primera vez y anota los conceptos importantes.',
      'Realiza un primer repaso al día siguiente.',
      'Vuelve a repasar después de algunos días.',
      'Aumenta gradualmente el intervalo entre repasos si recuerdas bien la información.',
      'Dedica más atención a los conceptos que todavía te cuestan.',
    ],
    example:
      'Puedes repasar un tema el lunes, volver a él el martes, después el viernes y finalmente la semana siguiente.',
    videoId: 'UDBibIOfbw8',
    videoUrl: 'https://www.youtube.com/embed/UDBibIOfbw8?si=UTOgk62XbPzhR26s',
    videoTitle: 'Cómo aplicar la repetición espaciada',
  },
  mnemonics: {
    name: 'Reglas mnemotécnicas',
    image: require('../../../assets/images/reglas mnemotecnicas.png'),
    description:
      'Son recursos que ayudan a recordar información mediante asociaciones, palabras, frases, imágenes mentales o patrones fáciles de reconocer.',
    steps: [
      'Identifica una lista de datos o conceptos que necesites recordar.',
      'Busca una palabra, frase o imagen que puedas relacionar con ellos.',
      'Crea una asociación sencilla y fácil de recordar.',
      'Practica recordando la información a partir de esa asociación.',
    ],
    example:
      'Puedes crear una frase con las iniciales de varios conceptos para recordar su orden.',
    videoId: 'FMrDHv-W_0Y',
    videoUrl: 'https://www.youtube.com/embed/FMrDHv-W_0Y?si=OjnnClASqyU1Oam-',
    videoTitle: 'Cómo utilizar reglas mnemotécnicas',
  },
  sq3r: {
    name: 'Método SQ3R',
    image: require('../../../assets/images/metodo SQ3R.png'),
    description:
      'Es una técnica de lectura activa cuyo nombre representa cinco acciones: explorar, preguntar, leer, recitar y repasar. Ayuda a leer con un propósito y comprobar la comprensión.',
    steps: [
      'Explorar: revisa títulos, subtítulos e imágenes para conocer el tema.',
      'Preguntar: convierte los títulos en preguntas que quieras responder.',
      'Leer: estudia el texto buscando respuestas a esas preguntas.',
      'Recitar: explica con tus propias palabras lo que acabas de leer.',
      'Repasar: vuelve a las ideas principales y comprueba qué aprendiste.',
    ],
    example:
      'Antes de leer un capítulo, revisa sus subtítulos y conviértelos en preguntas. Después lee para encontrar las respuestas.',
    videoId: 'cJZd41F636k',
    videoUrl: 'https://www.youtube.com/embed/cJZd41F636k?si=TsGvUskuCr6WIgWq',
    videoTitle: 'Cómo aplicar el método SQ3R',
  },
};

function formatTime(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;

  return `${String(minutes).padStart(2, '0')}:${String(remainingSeconds).padStart(2, '0')}`;
}

export default function StudyMethodDetailScreen({ route, navigation }: Props) {
  const { colors } = useAppTheme();
  const isDarkTheme = colors.background.toUpperCase() === '#10060A';

  const methodPalettes: Record<string, {
    background: string;
    card: string;
    wine: string;
    accent: string;
    border: string;
    muted: string;
    soft: string;
  }> = {
    pomodoro: {
      background: '#FFF0F2',
      card: '#FCE5E8',
      wine: '#F8D1D9',
      accent: '#C94F70',
      border: '#E8AAB9',
      muted: '#754653',
      soft: '#956472',
    },
    cornell: {
      background: '#FFF0EC',
      card: '#FBE3DC',
      wine: '#F5D2C9',
      accent: '#C66B4F',
      border: '#E9B6A6',
      muted: '#765044',
      soft: '#987264',
    },
    feynman: {
      background: '#F9F0F5',
      card: '#F2E2EB',
      wine: '#EBD2E0',
      accent: '#A85F88',
      border: '#D9B2C9',
      muted: '#704B62',
      soft: '#927087',
    },
    flashcards: {
      background: '#F1EFFA',
      card: '#E8E4F4',
      wine: '#DCD7EC',
      accent: '#7466B0',
      border: '#BDB5DE',
      muted: '#514A72',
      soft: '#777095',
    },
    'active-recall': {
      background: '#FCEEF1',
      card: '#F6DCE4',
      wine: '#EFCBD8',
      accent: '#B64F70',
      border: '#E4A8BA',
      muted: '#754455',
      soft: '#956575',
    },
    'spaced-repetition': {
      background: '#F7EFF8',
      card: '#EDE0F0',
      wine: '#E2D1E8',
      accent: '#9663A8',
      border: '#CFB1D8',
      muted: '#634B70',
      soft: '#846B90',
    },
    mnemonics: {
      background: '#FFF1ED',
      card: '#F9E1D8',
      wine: '#F1D0C5',
      accent: '#C66D52',
      border: '#E9B7A8',
      muted: '#785044',
      soft: '#987263',
    },
    sq3r: {
      background: '#F4EFF8',
      card: '#E9E1F1',
      wine: '#DCD0E8',
      accent: '#7864A8',
      border: '#BDB2D8',
      muted: '#554B73',
      soft: '#786D96',
    },
  };

  const palette = methodPalettes[route.params.methodId] ?? methodPalettes.pomodoro;

  const COLORS: StudyMethodColors = {
    background: isDarkTheme ? colors.background : palette.background,
    card: isDarkTheme ? colors.surfaceDark : palette.card,
    wine: isDarkTheme ? colors.primaryDark : palette.wine,
    brightWine: isDarkTheme ? colors.primary : palette.accent,
    text: isDarkTheme ? colors.text : '#40232D',
    muted: isDarkTheme ? colors.muted : palette.muted,
    soft: isDarkTheme ? colors.soft : palette.soft,
    border: isDarkTheme ? colors.border : palette.border,
    white: colors.white,
  };

  const styles = useMemo(() => createStyles(COLORS), [colors, route.params.methodId]);
  const method = METHODS[route.params.methodId];

    const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [phase, setPhase] = useState<'focus' | 'shortBreak' | 'longBreak'>('focus');
  const [completedSessions, setCompletedSessions] = useState(0);
  const [isLoaded, setIsLoaded] = useState(false);
  const [cornellTopic, setCornellTopic] = useState('');
  const [cornellKeywords, setCornellKeywords] = useState('');
  const [cornellNotes, setCornellNotes] = useState('');
  const [cornellSummary, setCornellSummary] = useState('');
  const [cornellLoaded, setCornellLoaded] = useState(false);
  const [cornellSaveMessage, setCornellSaveMessage] = useState('');
  const [cornellSheets, setCornellSheets] = useState<CornellSheet[]>([]);
  const [feynmanTopic, setFeynmanTopic] = useState('');
  const [feynmanExplanation, setFeynmanExplanation] = useState('');
  const [feynmanDoubts, setFeynmanDoubts] = useState('');
  const [feynmanSimplified, setFeynmanSimplified] = useState('');
  const [feynmanExplanations, setFeynmanExplanations] = useState<FeynmanExplanation[]>([]);
  const [activeFeynmanId, setActiveFeynmanId] = useState<string | null>(null);
  const [feynmanLoaded, setFeynmanLoaded] = useState(false);
  const [feynmanSaveMessage, setFeynmanSaveMessage] = useState('');
  const [feynmanToDelete, setFeynmanToDelete] = useState<FeynmanExplanation | null>(null);
  const [activeCornellSheetId, setActiveCornellSheetId] = useState<string | null>(null);
  const [cornellSheetToDelete, setCornellSheetToDelete] = useState<CornellSheet | null>(null);
  const [activeRecallQuestions, setActiveRecallQuestions] = useState<ActiveRecallQuestion[]>([]);
  const [activeRecallLoaded, setActiveRecallLoaded] = useState(false);
  const [activeRecallTopic, setActiveRecallTopic] = useState('');
  const [activeRecallQuestion, setActiveRecallQuestion] = useState('');
  const [activeRecallAnswer, setActiveRecallAnswer] = useState('');
  const [activeRecallIndex, setActiveRecallIndex] = useState(0);
  const [activeRecallResponse, setActiveRecallResponse] = useState('');
  const [activeRecallRevealed, setActiveRecallRevealed] = useState(false);
  const [activeRecallMessage, setActiveRecallMessage] = useState('');
  const [activeRecallQuestionToDelete, setActiveRecallQuestionToDelete] = useState<ActiveRecallQuestion | null>(null);
  const [spacedReviews, setSpacedReviews] = useState<SpacedReview[]>([]);
  const [spacedLoaded, setSpacedLoaded] = useState(false);
  const [spacedTopic, setSpacedTopic] = useState('');
  const [spacedContent, setSpacedContent] = useState('');
  const [spacedMessage, setSpacedMessage] = useState('');
  const [spacedReviewToDelete, setSpacedReviewToDelete] = useState<SpacedReview | null>(null);

  const [spacedTodaySelected, setSpacedTodaySelected] = useState(false);
  const [spacedTodayTime, setSpacedTodayTime] = useState('');
  const [spacedTimePickerVisible, setSpacedTimePickerVisible] = useState(false);
  const [spacedSelectedHour, setSpacedSelectedHour] = useState('12');
  const [spacedSelectedMinute, setSpacedSelectedMinute] = useState('00');
  const [spacedPeriod, setSpacedPeriod] = useState<'AM' | 'PM'>('AM');
  const [spacedTimeMode, setSpacedTimeMode] = useState<'hour' | 'minute'>('hour');

  const spacedTimeModeRef = useRef<'hour' | 'minute'>('hour');
  const spacedClockTouchStart = useRef({ x: 130, y: 130 });

  const setSpacedClockMode = (mode: 'hour' | 'minute') => {
    spacedTimeModeRef.current = mode;
    setSpacedTimeMode(mode);
  };

  const openSpacedTimePicker = () => {
    const now = new Date();
    now.setMinutes(Math.ceil(now.getMinutes() / 5) * 5, 0, 0);

    const hour = now.getHours();
    setSpacedSelectedHour(String(hour % 12 || 12).padStart(2, '0'));
    setSpacedSelectedMinute(String(now.getMinutes()).padStart(2, '0'));
    setSpacedPeriod(hour >= 12 ? 'PM' : 'AM');
    setSpacedClockMode('hour');
    setSpacedTimePickerVisible(true);
  };

  const confirmSpacedTime = () => {
    let hour24 = Number(spacedSelectedHour) % 12;

    if (spacedPeriod === 'PM') {
      hour24 += 12;
    }

    const now = new Date();
    const selectedDate = new Date();
    selectedDate.setHours(hour24, Number(spacedSelectedMinute), 0, 0);

    if (selectedDate.getTime() <= now.getTime()) {
      setSpacedMessage('Selecciona una hora posterior a la actual.');
      return;
    }

    setSpacedTodayTime(
      `${String(hour24).padStart(2, '0')}:${spacedSelectedMinute}`,
    );
    setSpacedMessage('');
    setSpacedTimePickerVisible(false);
  };

  const updateSpacedClockFromTouch = (x: number, y: number) => {
    const center = 130;
    const dx = x - center;
    const dy = y - center;

    const angle = Math.atan2(dy, dx) + Math.PI / 2;
    const normalizedAngle = (angle + Math.PI * 2) % (Math.PI * 2);

    if (spacedTimeModeRef.current === 'hour') {
      const index = Math.round(normalizedAngle / (Math.PI / 6)) % 12;
      const hour = index === 0 ? 12 : index;
      setSpacedSelectedHour(String(hour).padStart(2, '0'));
    } else {
      const minute = Math.round(
        normalizedAngle / (Math.PI * 2) * 60,
      ) % 60;

      setSpacedSelectedMinute(String(minute).padStart(2, '0'));
    }
  };

  const [spacedClockPanResponder] = useState(() =>
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,

      onPanResponderGrant: event => {
        const { locationX, locationY } = event.nativeEvent;

        spacedClockTouchStart.current = {
          x: locationX,
          y: locationY,
        };

        updateSpacedClockFromTouch(locationX, locationY);
      },

      onPanResponderMove: (_, gestureState) => {
        const x = spacedClockTouchStart.current.x + gestureState.dx;
        const y = spacedClockTouchStart.current.y + gestureState.dy;

        updateSpacedClockFromTouch(x, y);
      },
    }),
  );


  useEffect(() => {
    if (route.params.methodId !== 'cornell') return;

    let mounted = true;

    AsyncStorage.getItem('@notiu/cornell/notes')
      .then(async value => {
        if (!mounted || value === null) return;

        const saved = JSON.parse(value);
        let sheets: CornellSheet[] = [];

        if (Array.isArray(saved)) {
          sheets = saved.filter(
            (item): item is CornellSheet =>
              item &&
              typeof item.id === 'string' &&
              typeof item.topic === 'string',
          );
        } else if (saved && typeof saved === 'object') {
          // Migrar la hoja antigua sin perder su contenido.
          sheets = [{
            id: `cornell-${Date.now()}`,
            topic: typeof saved.topic === 'string' ? saved.topic : '',
            keywords: typeof saved.keywords === 'string' ? saved.keywords : '',
            notes: typeof saved.notes === 'string' ? saved.notes : '',
            summary: typeof saved.summary === 'string' ? saved.summary : '',
            createdAt: new Date().toISOString(),
          }];

          await AsyncStorage.setItem(
            '@notiu/cornell/notes',
            JSON.stringify(sheets),
          );
        }

        if (!mounted) return;

        setCornellSheets(sheets);

        const latest = sheets[sheets.length - 1];

        if (latest) {
          setActiveCornellSheetId(latest.id);
          setCornellTopic(latest.topic || '');
          setCornellKeywords((latest.keywords || '').replace(/^•\s?/, ''));
          setCornellNotes((latest.notes || '').replace(/^•\s?/, ''));
          setCornellSummary((latest.summary || '').replace(/^•\s?/, ''));
        }
      })
      .catch(error => console.warn('Error al recuperar apuntes Cornell:', error))
      .finally(() => {
        if (mounted) setCornellLoaded(true);
      });

    return () => {
      mounted = false;
    };
  }, [route.params.methodId]);

    useEffect(() => {
    const loadFeynmanExplanations = async () => {
      try {
        const stored = await AsyncStorage.getItem('@notiu/feynman/notes');

        if (stored) {
          const parsed = JSON.parse(stored);

          if (Array.isArray(parsed)) {
            setFeynmanExplanations(parsed);

            if (parsed.length > 0) {
              const latest = parsed[0];
              setFeynmanTopic(latest.topic || '');
              setFeynmanExplanation(latest.explanation || '');
              setFeynmanDoubts(latest.doubts || '');
              setFeynmanSimplified(latest.simplified || '');
              setActiveFeynmanId(latest.id || null);
            }
          }
        }
      } catch (error) {
        console.warn('Error al cargar explicaciones Feynman:', error);
      } finally {
        setFeynmanLoaded(true);
      }
    };

    loadFeynmanExplanations();
  }, []);
  useEffect(() => {
    if (route.params.methodId !== 'active-recall') return;

    let mounted = true;

    const loadActiveRecallQuestions = async () => {
      try {
        const stored = await AsyncStorage.getItem('@notiu/active-recall/questions');

        if (!stored || !mounted) return;

        const parsed = JSON.parse(stored);

        if (Array.isArray(parsed)) {
          const validQuestions = parsed.filter(
            (item): item is ActiveRecallQuestion =>
              item &&
              typeof item.id === 'string' &&
              typeof item.topic === 'string' &&
              typeof item.question === 'string' &&
              typeof item.answer === 'string',
          );

          if (mounted) {
            setActiveRecallQuestions(validQuestions);
          }
        }
      } catch (error) {
        console.warn('Error al cargar preguntas de recuperación activa:', error);
      } finally {
        if (mounted) setActiveRecallLoaded(true);
      }
    };

    loadActiveRecallQuestions();

    return () => {
      mounted = false;
    };
  }, [route.params.methodId]);

  const saveActiveRecallQuestions = async (
    questions: ActiveRecallQuestion[],
  ) => {
    await AsyncStorage.setItem(
      '@notiu/active-recall/questions',
      JSON.stringify(questions),
    );
    setActiveRecallQuestions(questions);
  };

  const addActiveRecallQuestion = async () => {
    if (
      !activeRecallTopic.trim() ||
      !activeRecallQuestion.trim() ||
      !activeRecallAnswer.trim()
    ) {
      Alert.alert(
        'Completa la pregunta',
        'Escribe el tema, la pregunta y su respuesta antes de guardarla.',
      );
      return;
    }

    const newQuestion: ActiveRecallQuestion = {
      id: `recall-${Date.now()}`,
      topic: activeRecallTopic.trim(),
      question: activeRecallQuestion.trim(),
      answer: activeRecallAnswer.trim(),
      remembered: false,
      createdAt: new Date().toISOString(),
    };

    try {
      const updated = [newQuestion, ...activeRecallQuestions];

      await saveActiveRecallQuestions(updated);

      setActiveRecallTopic('');
      setActiveRecallQuestion('');
      setActiveRecallAnswer('');
      setActiveRecallIndex(0);
      setActiveRecallResponse('');
      setActiveRecallRevealed(false);
      setActiveRecallMessage('Pregunta guardada correctamente.');
    } catch (error) {
      console.warn('Error al guardar pregunta:', error);
      Alert.alert('No se pudo guardar', 'Inténtalo nuevamente.');
    }
  };

  const revealActiveRecallAnswer = () => {
    if (!activeRecallResponse.trim()) {
      Alert.alert(
        'Escribe tu respuesta',
        'Intenta recordar primero lo que aprendiste.',
      );
      return;
    }

    setActiveRecallRevealed(true);
  };

  const gradeActiveRecallQuestion = async (remembered: boolean) => {
    const current = activeRecallQuestions[activeRecallIndex];
    if (!current) return;

    const updated = activeRecallQuestions.map(item =>
      item.id === current.id ? { ...item, remembered } : item,
    );

    try {
      await saveActiveRecallQuestions(updated);
      setActiveRecallResponse('');
      setActiveRecallRevealed(false);
      setActiveRecallMessage(
        remembered
          ? '¡Bien hecho! Marcaste esta pregunta como recordada.'
          : 'Pregunta marcada para volver a repasarla.',
      );

      if (activeRecallIndex < updated.length - 1) {
        setActiveRecallIndex(activeRecallIndex + 1);
      }
    } catch (error) {
      console.warn('Error al actualizar el repaso:', error);
      Alert.alert('Error', 'No se pudo actualizar el progreso.');
    }
  };

  const changeActiveRecallQuestion = (direction: number) => {
    const nextIndex = activeRecallIndex + direction;

    if (nextIndex < 0 || nextIndex >= activeRecallQuestions.length) return;

    setActiveRecallIndex(nextIndex);
    setActiveRecallResponse('');
    setActiveRecallRevealed(false);
    setActiveRecallMessage('');
  };

  const deleteActiveRecallQuestion = (questionId: string) => {
    const questionToDelete = activeRecallQuestions.find(
      item => item.id === questionId,
    );

    if (questionToDelete) {
      setActiveRecallQuestionToDelete(questionToDelete);
    }
  };

  const confirmActiveRecallDelete = async () => {
    if (!activeRecallQuestionToDelete) return;

    try {
      const updated = activeRecallQuestions.filter(
        item => item.id !== activeRecallQuestionToDelete.id,
      );

      await saveActiveRecallQuestions(updated);
      setActiveRecallIndex(0);
      setActiveRecallResponse('');
      setActiveRecallRevealed(false);
      setActiveRecallMessage('');
      setActiveRecallQuestionToDelete(null);
    } catch (error) {
      console.warn('Error al eliminar la pregunta:', error);
      setActiveRecallQuestionToDelete(null);
      Alert.alert('Error', 'No se pudo eliminar la pregunta.');
    }
  };
  useEffect(() => {
    if (route.params.methodId !== 'spaced-repetition') return;

    let mounted = true;

    const loadSpacedReviews = async () => {
      try {
        const stored = await AsyncStorage.getItem('@notiu/spaced-repetition/reviews');

        if (!stored || !mounted) return;

        const parsed = JSON.parse(stored);

        if (Array.isArray(parsed)) {
          const valid = parsed.filter(
            (item): item is SpacedReview =>
              item &&
              typeof item.id === 'string' &&
              typeof item.topic === 'string' &&
              typeof item.content === 'string' &&
              Array.isArray(item.reviewDates) &&
              Array.isArray(item.completedReviews),
          );

          if (mounted) setSpacedReviews(valid);
        }
      } catch (error) {
        console.warn('Error al cargar los repasos:', error);
      } finally {
        if (mounted) setSpacedLoaded(true);
      }
    };

    loadSpacedReviews();

    return () => {
      mounted = false;
    };
  }, [route.params.methodId]);

  const saveSpacedReviews = async (reviews: SpacedReview[]) => {
    await AsyncStorage.setItem(
      '@notiu/spaced-repetition/reviews',
      JSON.stringify(reviews),
    );
    setSpacedReviews(reviews);
  };

  const addSpacedReview = async () => {
    if (!spacedTopic.trim() || !spacedContent.trim()) {
      setSpacedMessage('Completa el tema y el contenido antes de guardar.');
      return;
    }

    if (spacedTodaySelected && !spacedTodayTime) {
      setSpacedMessage('Selecciona la hora para tu repaso de hoy.');
      return;
    }

    const createdAt = new Date();
    const intervals = [1, 3, 7, 14, 30];

    const reviewDates: string[] = [];

    if (spacedTodaySelected && spacedTodayTime) {
      const [hour, minute] = spacedTodayTime.split(':').map(Number);
      const todayReview = new Date(createdAt);
      todayReview.setHours(hour, minute, 0, 0);
      reviewDates.push(todayReview.toISOString());
    }

    intervals.forEach(days => {
      const date = new Date(createdAt);
      date.setDate(date.getDate() + days);
      reviewDates.push(date.toISOString());
    });

    const newReview: SpacedReview = {
      id: `spaced-${Date.now()}`,
      topic: spacedTopic.trim(),
      content: spacedContent.trim(),
      createdAt: createdAt.toISOString(),
      reviewDates,
      completedReviews: [],
      hasTodayReview: spacedTodaySelected,
    };

    try {
      await saveSpacedReviews([newReview, ...spacedReviews]);
      setSpacedTopic('');
      setSpacedContent('');
      setSpacedTodaySelected(false);
      setSpacedTodayTime('');
      setSpacedMessage('Tu plan de repasos se guardó correctamente.');
    } catch (error) {
      console.warn('Error al guardar el plan:', error);
      setSpacedMessage('No se pudo guardar. Inténtalo nuevamente.');
    }
  };

  const completeSpacedReview = async (
    reviewId: string,
    reviewIndex: number,
  ) => {
    const updated = spacedReviews.map(item => {
      if (item.id !== reviewId) return item;

      const completed = item.completedReviews.includes(reviewIndex)
        ? item.completedReviews
        : [...item.completedReviews, reviewIndex];

      return { ...item, completedReviews: completed };
    });

    try {
      await saveSpacedReviews(updated);
      setSpacedMessage('¡Repaso completado! Tu progreso está actualizado.');
    } catch (error) {
      console.warn('Error al actualizar el repaso:', error);
      setSpacedMessage('No se pudo actualizar el progreso.');
    }
  };

  const confirmSpacedReviewDelete = async () => {
    if (!spacedReviewToDelete) return;

    try {
      const updated = spacedReviews.filter(
        item => item.id !== spacedReviewToDelete.id,
      );

      await saveSpacedReviews(updated);
      setSpacedReviewToDelete(null);
      setSpacedMessage('El plan de repaso se eliminó correctamente.');
    } catch (error) {
      console.warn('Error al eliminar el plan:', error);
      setSpacedReviewToDelete(null);
      setSpacedMessage('No se pudo eliminar el plan.');
    }
  };
const saveCornellNotes = async () => {
    try {
      const existing = cornellSheets.find(
        sheet => sheet.id === activeCornellSheetId,
      );

      const sheet: CornellSheet = {
        id: existing?.id || `cornell-${Date.now()}`,
        topic: cornellTopic,
        keywords: cornellKeywords,
        notes: cornellNotes,
        summary: cornellSummary,
        createdAt: existing?.createdAt || new Date().toISOString(),
      };

      const updatedSheets = existing
        ? cornellSheets.map(item => item.id === sheet.id ? sheet : item)
        : [...cornellSheets, sheet];

      await AsyncStorage.setItem(
        '@notiu/cornell/notes',
        JSON.stringify(updatedSheets),
      );

      setCornellSheets(updatedSheets);
      setActiveCornellSheetId(sheet.id);
      setCornellSaveMessage('Hoja guardada correctamente.');
    } catch (error) {
      console.warn('Error al guardar apuntes Cornell:', error);
      setCornellSaveMessage('No se pudieron guardar los apuntes.');
    }
  };

  const openCornellSheet = (sheet: CornellSheet) => {
    setActiveCornellSheetId(sheet.id);
    setCornellTopic(sheet.topic || '');
    setCornellKeywords((sheet.keywords || '').replace(/^•\s?/, ''));
    setCornellNotes((sheet.notes || '').replace(/^•\s?/, ''));
    setCornellSummary((sheet.summary || '').replace(/^•\s?/, ''));
    setCornellSaveMessage('');
  };

  const createNewCornellSheet = () => {
    setActiveCornellSheetId(null);
    setCornellTopic('');
    setCornellKeywords('');
    setCornellNotes('');
    setCornellSummary('');
    setCornellSaveMessage('');
  };

  const deleteCornellSheet = (sheet: CornellSheet) => {
    setCornellSheetToDelete(sheet);
  };

  const confirmDeleteCornellSheet = async () => {
    if (!cornellSheetToDelete) return;

    try {
      const updatedSheets = cornellSheets.filter(
        item => item.id !== cornellSheetToDelete.id,
      );

      await AsyncStorage.setItem(
        '@notiu/cornell/notes',
        JSON.stringify(updatedSheets),
      );

      setCornellSheets(updatedSheets);

      if (activeCornellSheetId === cornellSheetToDelete.id) {
        createNewCornellSheet();
      }

      setCornellSheetToDelete(null);
    } catch (error) {
      console.warn('Error al eliminar hoja Cornell:', error);
      Alert.alert('Error', 'No se pudo eliminar la hoja.');
    }
  };
  const saveFeynmanExplanation = async () => {
    if (!feynmanTopic.trim() || !feynmanExplanation.trim()) {
      Alert.alert(
        'Completa tu explicación',
        'Escribe el tema y tu explicación inicial antes de guardar.',
      );
      return;
    }

    const existing = feynmanExplanations.find(
      item => item.id === activeFeynmanId,
    );

    const explanation: FeynmanExplanation = {
      id: existing?.id || Date.now().toString(),
      topic: feynmanTopic.trim(),
      explanation: feynmanExplanation,
      doubts: feynmanDoubts,
      simplified: feynmanSimplified,
      createdAt: existing?.createdAt || new Date().toISOString(),
    };

    const updated = existing
      ? feynmanExplanations.map(item =>
          item.id === activeFeynmanId ? explanation : item,
        )
      : [explanation, ...feynmanExplanations];

    try {
      await AsyncStorage.setItem(
        '@notiu/feynman/notes',
        JSON.stringify(updated),
      );

      setFeynmanExplanations(updated);
      setActiveFeynmanId(explanation.id);
      setFeynmanSaveMessage('Explicación guardada correctamente.');

      setTimeout(() => setFeynmanSaveMessage(''), 2500);
    } catch (error) {
      console.warn('Error al guardar explicación Feynman:', error);
      Alert.alert('No se pudo guardar', 'Inténtalo nuevamente.');
    }
  };

  const openFeynmanExplanation = (item: FeynmanExplanation) => {
    setFeynmanTopic(item.topic || '');
    setFeynmanExplanation(item.explanation || '');
    setFeynmanDoubts(item.doubts || '');
    setFeynmanSimplified(item.simplified || '');
    setActiveFeynmanId(item.id);
    setFeynmanSaveMessage('');
  };

  const createNewFeynmanExplanation = () => {
    setFeynmanTopic('');
    setFeynmanExplanation('');
    setFeynmanDoubts('');
    setFeynmanSimplified('');
    setActiveFeynmanId(null);
    setFeynmanSaveMessage('');
  };

  const deleteFeynmanExplanation = (item: FeynmanExplanation) => {
    setFeynmanToDelete(item);
  };

  const confirmDeleteFeynmanExplanation = async () => {
    if (!feynmanToDelete) return;

    try {
      const updated = feynmanExplanations.filter(
        item => item.id !== feynmanToDelete.id,
      );

      await AsyncStorage.setItem(
        '@notiu/feynman/notes',
        JSON.stringify(updated),
      );

      setFeynmanExplanations(updated);

      if (activeFeynmanId === feynmanToDelete.id) {
        createNewFeynmanExplanation();
      }

      setFeynmanToDelete(null);
    } catch (error) {
      console.warn('Error al eliminar explicación Feynman:', error);
      Alert.alert('No se pudo eliminar', 'Inténtalo nuevamente.');
    }
  };
  const handleCornellInput = (
    text: string,
    previousText: string,
    updateText: (value: string) => void,
  ) => {
    // Proteger la primera viñeta.
    if (!text.startsWith('• ')) {
      text = `• ${text.replace(/^•?\s?/, '')}`;
    }

    if (text.endsWith('\n') && text.length > previousText.length) {
      // Eliminar una viñeta secundaria vacía al pulsar Enter otra vez.
      if (previousText.endsWith('\n• ')) {
        updateText(previousText.slice(0, -3));
        return;
      }

      // Todas las viñetas empiezan exactamente en la misma columna.
      updateText(`${text}• `);
      return;
    }

    updateText(text);
  };


  useEffect(() => {
    let mounted = true;

    AsyncStorage.getItem('@notiu/pomodoro/sessions')
      .then(value => {
        if (mounted && value !== null) {
          const saved = Number(value);
          if (Number.isFinite(saved) && saved >= 0) {
            setCompletedSessions(saved);
          }
        }
      })
      .catch(error => console.warn('Error al recuperar sesiones:', error))
      .finally(() => {
        if (mounted) setIsLoaded(true);
      });

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!isLoaded || !isRunning) return;

    if (secondsLeft <= 0) {
      setIsRunning(false);

      if (phase === 'focus') {
        const nextCount = completedSessions + 1;
        const nextPhase = nextCount % 4 === 0 ? 'longBreak' : 'shortBreak';

        setCompletedSessions(nextCount);
        setPhase(nextPhase);
        setSecondsLeft(nextPhase === 'longBreak' ? 15 * 60 : 5 * 60);

        AsyncStorage.setItem('@notiu/pomodoro/sessions', String(nextCount))
          .catch(error => console.warn('Error al guardar sesiones:', error));
      } else {
        setPhase('focus');
        setSecondsLeft(25 * 60);
      }

      return;
    }

    const timer = setTimeout(() => {
      setSecondsLeft(current => current - 1);
    }, 1000);

    return () => clearTimeout(timer);
  }, [isLoaded, isRunning, secondsLeft, phase, completedSessions]);
  if (!method) {
    return (
      <View style={styles.container}>
        <Pressable style={styles.backButton} onPress={() => navigation.goBack()}>
          <Lucide name="arrow-left" size={27} color={COLORS.brightWine} />
          <Text style={styles.backText}>VOLVER</Text>
        </Pressable>
        <Text style={styles.errorText}>No se encontró este método de estudio.</Text>
      </View>
    );
  }

  const totalSeconds = phase === 'focus' ? 25 * 60 : phase === 'longBreak' ? 15 * 60 : 5 * 60;
  const timerProgress = Math.max(0, Math.min(1, (totalSeconds - secondsLeft) / totalSeconds));
  const cycleStep = phase === 'longBreak'
    ? 4
    : phase === 'shortBreak'
      ? (completedSessions % 4 || 4)
      : (completedSessions % 4) + 1;
  const resetTimer = () => {
    setIsRunning(false);
    setPhase('focus');
    setSecondsLeft(25 * 60);
  };

  return (
    <View style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <Pressable style={styles.backButton} onPress={() => navigation.goBack()}>
          <Lucide name="arrow-left" size={27} color={COLORS.brightWine} />
          <Text style={styles.backText}>VOLVER A MÉTODOS</Text>
        </Pressable>

        <View style={styles.heroHeader}>
          <Svg
            width={340}
            height={340}
            viewBox="0 0 340 340"
            style={styles.heroGlow}
            pointerEvents="none"
          >
            <Defs>
              <RadialGradient id="studyMethodGlow" cx="50%" cy="50%" rx="50%" ry="50%">
                <Stop offset="0%" stopColor={COLORS.brightWine} stopOpacity={0.27} />
                <Stop offset="55%" stopColor={COLORS.brightWine} stopOpacity={0.12} />
                <Stop offset="100%" stopColor={COLORS.brightWine} stopOpacity={0} />
              </RadialGradient>
            </Defs>
            <Circle cx="170" cy="170" r="170" fill="url(#studyMethodGlow)" />
          </Svg>
          <View style={styles.heroImageContainer}>
            <Image
              source={method.image}
              style={styles.heroImage}
              resizeMode="contain"
              fadeDuration={0}
            />
          </View>

          <View style={styles.heroText}>
            <Text style={styles.eyebrow}>TÉCNICA DE ESTUDIO</Text>
            {route.params.methodId === 'mnemonics' ? (
              <Text style={[styles.title, { fontSize: 29, lineHeight: 33 }]}>REGLAS{"\n"}MNEMOTÉCNICAS</Text>
            ) : (
              <Text style={styles.title}>{method.name}</Text>
            )}
            <View style={styles.heroAccent} />
          </View>
        </View>

        <Text style={styles.description}>{method.description}</Text>

        {route.params.methodId === 'pomodoro' && (
          <View style={styles.timerCard}>
            <View style={styles.timerHeader}>
              <Lucide name="timer" size={20} color={COLORS.brightWine} />
              <Text style={styles.sectionTitle}>TEMPORIZADOR POMODORO</Text>
            </View>

            <Text style={styles.timerPhase}>
              {phase === 'focus' ? 'TIEMPO DE CONCENTRACIÓN' : phase === 'longBreak' ? 'DESCANSO LARGO' : 'DESCANSO CORTO'}
            </Text>
            <View style={styles.timerCircle}>
              <Svg width={218} height={218} viewBox="0 0 218 218">
                <Circle
                  cx="109"
                  cy="109"
                  r="101"
                  stroke={COLORS.wine}
                  strokeWidth="7"
                  fill="none"
                />
                <Circle
                  cx="109"
                  cy="109"
                  r="101"
                  stroke={phase === 'focus' ? COLORS.brightWine : COLORS.muted}
                  strokeWidth="7"
                  fill="none"
                  strokeLinecap="round"
                  strokeDasharray={2 * Math.PI * 101}
                  strokeDashoffset={2 * Math.PI * 101 * (1 - timerProgress)}
                  rotation="-90"
                  origin="109, 109"
                />
              </Svg>

              <View style={styles.timerCircleContent}>
                <Text style={styles.timer}>{formatTime(secondsLeft)}</Text>
                <Text style={styles.timerCaption}>
                  {phase === 'focus' ? 'MINUTOS PARA TI' : 'TIEMPO DE PAUSA'}
                </Text>
              </View>
            </View>

            <View style={styles.cycleContainer}>
              <View style={styles.cycleHeader}>
                <Text style={styles.cycleLabel}>PROGRESO DEL CICLO</Text>
                <Text style={styles.cycleCount}>{cycleStep} DE 4</Text>
              </View>
              <View style={styles.cycleDots}>
                {[0, 1, 2, 3].map((item) => (
                  <View
                    key={item}
                    style={[
                      styles.cycleDot,
                      item < cycleStep && styles.cycleDotActive,
                    ]}
                  />
                ))}
              </View>
            </View>

            <View style={styles.sessionsInfo}>
              <Lucide name="check-circle-2" size={16} color={COLORS.brightWine} />
              <Text style={styles.sessionsText}>
                {completedSessions} {completedSessions === 1 ? 'sesión completada' : 'sesiones completadas'}
              </Text>
            </View>

            <View style={styles.timerActions}>
              <Pressable
                style={styles.primaryButton}
                onPress={() => setIsRunning(current => !current)}
              >
                <Lucide
                  name={isRunning ? 'pause' : 'play'}
                  size={17}
                  color={COLORS.text}
                />
                <Text style={styles.primaryButtonText}>
                  {isRunning ? 'PAUSAR' : 'INICIAR'}
                </Text>
              </Pressable>

              <Pressable style={styles.resetButton} onPress={resetTimer}>
                <Lucide name="rotate-ccw" size={17} color={COLORS.text} />
                <Text style={styles.resetButtonText}>REINICIAR</Text>
              </Pressable>
            </View>

            <Text style={styles.timerHint}>
              {phase !== 'focus'
                ? 'Tómate unos minutos antes de volver a estudiar.'
                : 'Concéntrate en una sola tarea hasta que termine el bloque.'}
            </Text>
          </View>
        )}

        
        <View style={styles.section}>
          <View style={styles.sectionHeading}>
            <View style={styles.sectionIcon}>
              <Lucide name="book-open" size={19} color={COLORS.brightWine} />
            </View>
            <Text style={styles.sectionTitle}>¿CÓMO SE APLICA?</Text>
          </View>

          {method.steps.map((step, index) => (
            <View style={styles.stepRow} key={`${route.params.methodId}-${index}`}>
              <View style={styles.stepNumber}>
                <Text style={styles.stepNumberText}>{index + 1}</Text>
              </View>
              <Text style={styles.stepText}>{step}</Text>
            </View>
          ))}
        </View>
        {route.params.methodId === 'sq3r' && <SQ3RActivity palette={COLORS} />}

        {route.params.methodId === 'active-recall' && (
          <View style={styles.section}>
            <View style={styles.sectionHeading}>
              <View style={styles.sectionIcon}>
                <Lucide name="brain" size={19} color={COLORS.brightWine} />
              </View>
              <Text style={styles.sectionTitle}>MI REPASO ACTIVO</Text>
            </View>

            <Text style={styles.activeRecallDescription}>
              Crea tus propias preguntas y comprueba cuánto recuerdas sin consultar tus apuntes.
            </Text>

            <View style={styles.activeRecallForm}>
              <Text style={styles.activeRecallLabel}>TEMA DE ESTUDIO</Text>
              <TextInput
                style={styles.activeRecallInput}
                value={activeRecallTopic}
                onChangeText={setActiveRecallTopic}
                placeholder="Ej. Sistema nervioso"
                placeholderTextColor={COLORS.soft}
                maxLength={100}
              />

              <Text style={styles.activeRecallLabel}>TU PREGUNTA</Text>
              <TextInput
                style={[styles.activeRecallInput, styles.activeRecallMultiline]}
                value={activeRecallQuestion}
                onChangeText={setActiveRecallQuestion}
                placeholder="¿Qué quieres recordar?"
                placeholderTextColor={COLORS.soft}
                multiline
                textAlignVertical="top"
                maxLength={500}
              />

              <Text style={styles.activeRecallLabel}>RESPUESTA CORRECTA</Text>
              <TextInput
                style={[styles.activeRecallInput, styles.activeRecallMultiline]}
                value={activeRecallAnswer}
                onChangeText={setActiveRecallAnswer}
                placeholder="Escribe aquí la respuesta..."
                placeholderTextColor={COLORS.soft}
                multiline
                textAlignVertical="top"
                maxLength={1000}
              />

              <Pressable
                style={styles.activeRecallSaveButton}
                onPress={addActiveRecallQuestion}
              >
                <Lucide name="plus" size={18} color={COLORS.text} />
                <Text style={styles.activeRecallSaveText}>GUARDAR PREGUNTA</Text>
              </Pressable>

              {!!activeRecallMessage && (
                <Text style={styles.activeRecallMessage}>
                  {activeRecallMessage}
                </Text>
              )}
            </View>

            <View style={styles.activeRecallDivider} />

            <Text style={styles.activeRecallSubtitle}>PON A PRUEBA TU MEMORIA</Text>
            <Text style={styles.activeRecallDescription}>
              Intenta responder antes de revelar la solución.
            </Text>

            {!activeRecallLoaded ? (
              <Text style={styles.activeRecallEmptyText}>Cargando tus preguntas...</Text>
            ) : activeRecallQuestions.length === 0 ? (
              <View style={styles.activeRecallEmpty}>
                <Lucide name="notebook-pen" size={27} color={COLORS.soft} />
                <Text style={styles.activeRecallEmptyTitle}>
                  Todavía no tienes preguntas
                </Text>
                <Text style={styles.activeRecallEmptyText}>
                  Crea tu primera pregunta en el formulario para comenzar a practicar.
                </Text>
              </View>
            ) : (
              <>
                <View style={styles.activeRecallProgress}>
                  <Text style={styles.activeRecallProgressText}>
                    PREGUNTA {activeRecallIndex + 1} DE {activeRecallQuestions.length}
                  </Text>
                  <Text style={styles.activeRecallProgressText}>
                    {activeRecallQuestions.filter(item => item.remembered).length} RECORDADAS
                  </Text>
                </View>

                {activeRecallQuestions[activeRecallIndex] && (
                  <View style={styles.activeRecallQuizCard}>
                    <Text style={styles.activeRecallTopic}>
                      {activeRecallQuestions[activeRecallIndex].topic}
                    </Text>
                    <Text style={styles.activeRecallQuestion}>
                      {activeRecallQuestions[activeRecallIndex].question}
                    </Text>

                    {!activeRecallRevealed ? (
                      <>
                        <TextInput
                          style={[styles.activeRecallInput, styles.activeRecallResponse]}
                          value={activeRecallResponse}
                          onChangeText={setActiveRecallResponse}
                          placeholder="Escribe lo que recuerdas..."
                          placeholderTextColor={COLORS.soft}
                          multiline
                          textAlignVertical="top"
                        />
                        <Pressable
                          style={styles.activeRecallRevealButton}
                          onPress={revealActiveRecallAnswer}
                        >
                          <Lucide name="eye" size={17} color={COLORS.text} />
                          <Text style={styles.activeRecallSaveText}>
                            REVELAR RESPUESTA
                          </Text>
                        </Pressable>
                      </>
                    ) : (
                      <>
                        <View style={styles.activeRecallAnswerBox}>
                          <Text style={styles.activeRecallLabel}>TU RESPUESTA</Text>
                          <Text style={styles.activeRecallAnswerText}>
                            {activeRecallResponse}
                          </Text>
                          <View style={styles.activeRecallDivider} />
                          <Text style={styles.activeRecallLabel}>RESPUESTA CORRECTA</Text>
                          <Text style={styles.activeRecallAnswerText}>
                            {activeRecallQuestions[activeRecallIndex].answer}
                          </Text>
                        </View>

                        <Text style={styles.activeRecallCheckTitle}>
                          ¿LOGRASTE RECORDARLO?
                        </Text>
                        <View style={styles.activeRecallGradeRow}>
                          <Pressable
                            style={styles.activeRecallGradeButton}
                            onPress={() => gradeActiveRecallQuestion(true)}
                          >
                            <Lucide name="check" size={17} color={COLORS.text} />
                            <Text style={styles.activeRecallSaveText}>SÍ, LO RECORDÉ</Text>
                          </Pressable>
                          <Pressable
                            style={[styles.activeRecallGradeButton, styles.activeRecallReviewButton]}
                            onPress={() => gradeActiveRecallQuestion(false)}
                          >
                            <Lucide name="rotate-ccw" size={17} color={COLORS.text} />
                            <Text style={styles.activeRecallSaveText}>DEBO REPASAR</Text>
                          </Pressable>
                        </View>
                      </>
                    )}

                    <View style={styles.activeRecallNavigation}>
                      <Pressable
                        style={[
                          styles.activeRecallNavButton,
                          activeRecallIndex === 0 && styles.activeRecallDisabledButton,
                        ]}
                        disabled={activeRecallIndex === 0}
                        onPress={() => changeActiveRecallQuestion(-1)}
                      >
                        <Lucide name="chevron-left" size={18} color={COLORS.text} />
                        <Text style={styles.activeRecallNavText}>ANTERIOR</Text>
                      </Pressable>
                      <Pressable
                        style={[
                          styles.activeRecallNavButton,
                          activeRecallIndex === activeRecallQuestions.length - 1 &&
                            styles.activeRecallDisabledButton,
                        ]}
                        disabled={activeRecallIndex === activeRecallQuestions.length - 1}
                        onPress={() => changeActiveRecallQuestion(1)}
                      >
                        <Text style={styles.activeRecallNavText}>SIGUIENTE</Text>
                        <Lucide name="chevron-right" size={18} color={COLORS.text} />
                      </Pressable>
                    </View>
                  </View>
                )}

                <Text style={styles.activeRecallSubtitle}>MIS PREGUNTAS</Text>
                <View style={styles.activeRecallQuestionList}>
                  {activeRecallQuestions.map((item, index) => (
                    <View style={styles.activeRecallQuestionRow} key={item.id}>
                      <Pressable
                        style={[
                          styles.activeRecallQuestionItem,
                          index === activeRecallIndex && styles.activeRecallSelectedItem,
                        ]}
                        onPress={() => {
                          setActiveRecallIndex(index);
                          setActiveRecallResponse('');
                          setActiveRecallRevealed(false);
                          setActiveRecallMessage('');
                        }}
                      >
                        <View style={styles.activeRecallQuestionItemText}>
                          <Text style={styles.activeRecallListTopic} numberOfLines={1}>
                            {item.topic}
                          </Text>
                          <Text style={styles.activeRecallListQuestion} numberOfLines={2}>
                            {item.question}
                          </Text>
                        </View>
                        <Lucide
                          name={item.remembered ? 'check-circle-2' : 'circle'}
                          size={19}
                          color={item.remembered ? COLORS.brightWine : COLORS.soft}
                        />
                      </Pressable>
                      <Pressable
                        style={styles.activeRecallDeleteButton}
                        onPress={() => deleteActiveRecallQuestion(item.id)}
                        hitSlop={8}
                      >
                        <Lucide name="trash-2" size={17} color={COLORS.muted} />
                      </Pressable>
                    </View>
                  ))}
                </View>
              </>
            )}
          </View>
        )}
        <Modal
          visible={activeRecallQuestionToDelete !== null}
          transparent
          animationType="fade"
          statusBarTranslucent
          onRequestClose={() => setActiveRecallQuestionToDelete(null)}
        >
          <View style={styles.activeRecallModalOverlay}>
            <View style={styles.activeRecallModalCard}>
              <View style={styles.activeRecallModalIcon}>
                <Lucide name="trash-2" size={24} color={COLORS.brightWine} />
              </View>

              <Text style={styles.activeRecallModalTitle}>
                ¿ELIMINAR PREGUNTA?
              </Text>

              <Text style={styles.activeRecallModalText}>
                Esta pregunta se eliminará de tu repaso activo. ¿Quieres continuar?
              </Text>

              {!!activeRecallQuestionToDelete && (
                <View style={styles.activeRecallModalQuestion}>
                  <Text style={styles.activeRecallModalQuestionText} numberOfLines={3}>
                    {activeRecallQuestionToDelete.question}
                  </Text>
                </View>
              )}

              <Pressable
                style={styles.activeRecallModalConfirm}
                onPress={confirmActiveRecallDelete}
              >
                <Text style={styles.activeRecallModalConfirmText}>
                  SÍ, ELIMINAR
                </Text>
              </Pressable>

              <Pressable
                style={styles.activeRecallModalCancel}
                onPress={() => setActiveRecallQuestionToDelete(null)}
              >
                <Text style={styles.activeRecallModalCancelText}>
                  CONSERVAR PREGUNTA
                </Text>
              </Pressable>
            </View>
          </View>
        </Modal>
        {route.params.methodId === 'spaced-repetition' && (
          <View style={styles.section}>
            <View style={styles.sectionHeading}>
              <View style={styles.sectionIcon}>
                <Lucide name="calendar-clock" size={19} color={COLORS.brightWine} />
              </View>
              <Text style={styles.sectionTitle}>MI PLAN DE REPASO</Text>
            </View>

            <Text style={styles.activeRecallSubtitle}>
              Organiza tus repasos y vuelve a cada tema en el momento adecuado.
            </Text>

            <View style={styles.activeRecallQuizCard}>
              <Text style={styles.activeRecallLabel}>NUEVO TEMA</Text>
              <TextInput
                style={styles.activeRecallInput}
                value={spacedTopic}
                onChangeText={setSpacedTopic}
                placeholder="Ej. Sistema nervioso"
                placeholderTextColor={COLORS.soft}
                maxLength={80}
              />

              <Text style={[styles.activeRecallLabel, { marginTop: 15 }]}>
                CONTENIDO QUE DESEAS REPASAR
              </Text>
              <TextInput
                style={[styles.activeRecallInput, styles.activeRecallMultiline]}
                value={spacedContent}
                onChangeText={setSpacedContent}
                placeholder="Escribe los conceptos importantes..."
                placeholderTextColor={COLORS.soft}
                multiline
                textAlignVertical="top"
              />

              <View style={{
                backgroundColor: COLORS.background,
                borderRadius: 10,
                padding: 12,
                marginTop: 12,
                borderWidth: 1,
                borderColor: COLORS.border,
              }}>
                <Text style={styles.activeRecallLabel}>INTERVALOS DE REPASO</Text>
                <View style={{
                  flexDirection: 'row',
                  justifyContent: 'flex-start',
                  flexWrap: 'wrap',
                  gap: 8,
                  marginTop: 10,
                }}>
                  <Pressable
                    onPress={() => {
                      if (spacedTodaySelected) {
                        setSpacedTodaySelected(false);
                        setSpacedTodayTime('');
                      } else {
                        setSpacedTodaySelected(true);
                        setSpacedMessage('');
                        openSpacedTimePicker();
                      }
                    }}
                    style={{
                      backgroundColor: spacedTodaySelected ? COLORS.brightWine : COLORS.wine,
                      borderRadius: 8,
                      paddingVertical: 8,
                      paddingHorizontal: 12,
                      alignItems: 'center',
                      borderWidth: spacedTodaySelected ? 1 : 0,
                      borderColor: COLORS.text,
                      minWidth: 55,
                    }}
                  >
                    <Text style={{
                      color: COLORS.text,
                      fontFamily: FONTS.bodyBold,
                      fontSize: 13,
                    }}>HOY</Text>
                    <Text style={{
                      color: COLORS.muted,
                      fontFamily: FONTS.body,
                      fontSize: 8,
                    }}>{spacedTodayTime || 'HORA'}</Text>
                  </Pressable>

                  {['1', '3', '7', '14', '30'].map(day => (
                    <View key={day} style={{
                      backgroundColor: COLORS.wine,
                      borderRadius: 8,
                      paddingVertical: 8,
                      paddingHorizontal: 9,
                      alignItems: 'center',
                    }}>
                      <Text style={{
                        color: COLORS.text,
                        fontFamily: FONTS.bodyBold,
                        fontSize: 13,
                      }}>{day}</Text>
                      <Text style={{
                        color: COLORS.muted,
                        fontFamily: FONTS.body,
                        fontSize: 8,
                      }}>DÍAS</Text>
                    </View>
                  ))}
                </View>
              </View>

              <Pressable
                style={[styles.activeRecallSaveButton, { marginTop: 15 }]}
                onPress={addSpacedReview}
              >
                <Lucide name="calendar-plus" size={17} color={COLORS.text} />
                <Text style={styles.activeRecallSaveText}>CREAR PLAN DE REPASO</Text>
              </Pressable>

              {!!spacedMessage && (
                <Text style={[styles.activeRecallMessage, { marginTop: 12 }]}>
                  {spacedMessage}
                </Text>
              )}
            </View>

            <View style={[styles.sectionHeading, { marginTop: 12 }]}>
              <View style={styles.sectionIcon}>
                <Lucide name="calendar-days" size={18} color={COLORS.brightWine} />
              </View>
              <Text style={styles.sectionTitle}>MIS TEMAS PROGRAMADOS</Text>
            </View>

            {!spacedLoaded ? (
              <View style={styles.activeRecallEmpty}>
                <Text style={styles.activeRecallEmptyText}>Cargando tus planes...</Text>
              </View>
            ) : spacedReviews.length === 0 ? (
              <View style={styles.activeRecallEmpty}>
                <Lucide name="calendar-check" size={28} color={COLORS.soft} />
                <Text style={styles.activeRecallEmptyTitle}>
                  AÚN NO TIENES REPASOS
                </Text>
                <Text style={styles.activeRecallEmptyText}>
                  Crea tu primer plan y organiza cuándo volverás a estudiar cada tema.
                </Text>
              </View>
            ) : (
              <View style={{ gap: 14 }}>
                {spacedReviews.map(review => {
                  const completedCount = review.completedReviews.length;
                  const progress = Math.round(
                    (completedCount / review.reviewDates.length) * 100,
                  );

                  return (
                    <View key={review.id} style={styles.activeRecallQuizCard}>
                      <View style={{
                        flexDirection: 'row',
                        justifyContent: 'space-between',
                        alignItems: 'flex-start',
                        gap: 10,
                      }}>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.activeRecallTopic}>
                            {review.topic}
                          </Text>
                          <Text style={styles.activeRecallAnswerText}>
                            {review.content}
                          </Text>
                        </View>

                        <Pressable
                          onPress={() => setSpacedReviewToDelete(review)}
                          style={styles.activeRecallDeleteButton}
                        >
                          <Lucide name="trash-2" size={17} color={COLORS.brightWine} />
                        </Pressable>
                      </View>

                      <View style={{
                        marginTop: 16,
                        marginBottom: 8,
                        flexDirection: 'row',
                        justifyContent: 'space-between',
                      }}>
                        <Text style={styles.activeRecallLabel}>PROGRESO DEL PLAN</Text>
                        <Text style={styles.activeRecallProgressText}>
                          {completedCount}/5 COMPLETADOS
                        </Text>
                      </View>

                      <View style={{
                        height: 7,
                        backgroundColor: COLORS.background,
                        borderRadius: 10,
                        overflow: 'hidden',
                      }}>
                        <View style={{
                          height: '100%',
                          width: `${progress}%`,
                          backgroundColor: COLORS.brightWine,
                          borderRadius: 10,
                        }} />
                      </View>

                      <View style={{
                        height: 1,
                        backgroundColor: COLORS.border,
                        marginVertical: 15,
                      }} />

                      <Text style={styles.activeRecallLabel}>CALENDARIO DE REPASOS</Text>

                      {review.reviewDates.map((date, index) => {
                        const completed = review.completedReviews.includes(index);
                        const isDue = new Date(date).getTime() <= Date.now();
                        const intervalLabels = ['1 DÍA', '3 DÍAS', '7 DÍAS', '14 DÍAS', '30 DÍAS'];

                        return (
                          <View
                            key={`${review.id}-${index}`}
                            style={{
                              flexDirection: 'row',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              paddingVertical: 11,
                              borderBottomWidth: index === 4 ? 0 : 1,
                              borderBottomColor: COLORS.border,
                              gap: 8,
                            }}
                          >
                            <View style={{
                              flexDirection: 'row',
                              alignItems: 'center',
                              gap: 10,
                              flex: 1,
                            }}>
                              <View style={{
                                width: 30,
                                height: 30,
                                borderRadius: 9,
                                backgroundColor: completed ? COLORS.wine : COLORS.background,
                                borderWidth: 1,
                                borderColor: completed ? COLORS.brightWine : COLORS.border,
                                alignItems: 'center',
                                justifyContent: 'center',
                              }}>
                                <Lucide
                                  name={completed ? 'check' : 'calendar'}
                                  size={14}
                                  color={completed ? COLORS.text : COLORS.muted}
                                />
                              </View>

                              <View style={{ flex: 1 }}>
                                <Text style={{
                                  color: COLORS.text,
                                  fontFamily: FONTS.bodyBold,
                                  fontSize: 11,
                                }}>
                                  REPASO {index + 1} · {intervalLabels[index]}
                                </Text>
                                <Text style={{
                                  color: COLORS.muted,
                                  fontFamily: FONTS.body,
                                  fontSize: 10,
                                  marginTop: 3,
                                }}>
                                  {new Date(date).toLocaleDateString('es-CO', {
                                    day: '2-digit',
                                    month: 'short',
                                    year: 'numeric',
                                  })}
                                </Text>
                              </View>
                            </View>

                            {completed ? (
                              <Text style={{
                                color: COLORS.brightWine,
                                fontFamily: FONTS.bodyBold,
                                fontSize: 9,
                              }}>
                                COMPLETADO
                              </Text>
                            ) : (
                              <Pressable
                                onPress={() => completeSpacedReview(review.id, index)}
                                style={{
                                  backgroundColor: isDue ? COLORS.wine : COLORS.background,
                                  borderWidth: 1,
                                  borderColor: COLORS.brightWine,
                                  borderRadius: 8,
                                  paddingHorizontal: 10,
                                  paddingVertical: 8,
                                }}
                              >
                                <Text style={{
                                  color: COLORS.text,
                                  fontFamily: FONTS.bodyBold,
                                  fontSize: 9,
                                }}>
                                  {isDue ? 'REPASAR' : 'PROGRAMADO'}
                                </Text>
                              </Pressable>
                            )}
                          </View>
                        );
                      })}
                    </View>
                  );
                })}
              </View>
            )}
          </View>
        )}

        <Modal
          visible={spacedTimePickerVisible}
          transparent
          animationType="fade"
          onRequestClose={() => { setSpacedTimePickerVisible(false); if (!spacedTodayTime) setSpacedTodaySelected(false); }}
        >
          <View style={{
            flex: 1,
            backgroundColor: 'rgba(0,0,0,0.78)',
            justifyContent: 'center',
            alignItems: 'center',
            padding: 20,
          }}>
            <View style={{
              width: '100%',
              maxWidth: 360,
              backgroundColor: COLORS.card,
              borderRadius: 22,
              borderWidth: 1,
              borderColor: COLORS.border,
              padding: 20,
              alignItems: 'center',
            }}>
              <View style={{
                width: '100%',
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 18,
              }}>
                <View>
                  <Text style={{
                    color: COLORS.brightWine,
                    fontSize: 10,
                    fontWeight: '900',
                    letterSpacing: 1.5,
                    marginBottom: 5,
                  }}>
                    HORA
                  </Text>
                  <Text style={{
                    color: COLORS.text,
                    fontSize: 22,
                    fontWeight: '800',
                  }}>
                    Elige la hora
                  </Text>
                </View>

                <Pressable onPress={() => { setSpacedTimePickerVisible(false); if (!spacedTodayTime) setSpacedTodaySelected(false); }}>
                  <Lucide name="x" size={22} color={COLORS.muted} />
                </Pressable>
              </View>

              <View style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: COLORS.background,
                borderRadius: 15,
                padding: 10,
                width: '100%',
                marginBottom: 18,
              }}>
                <Pressable
                  onPress={() => setSpacedClockMode('hour')}
                  style={{
                    minWidth: 65,
                    alignItems: 'center',
                    paddingVertical: 9,
                    borderRadius: 10,
                    backgroundColor: spacedTimeMode === 'hour' ? COLORS.brightWine : 'transparent',
                  }}
                >
                  <Text style={{
                    color: spacedTimeMode === 'hour' ? COLORS.text : COLORS.text,
                    fontSize: 30,
                    fontWeight: '900',
                  }}>
                    {spacedSelectedHour}
                  </Text>
                </Pressable>

                <Text style={{
                  color: COLORS.brightWine,
                  fontSize: 27,
                  fontWeight: '900',
                  marginHorizontal: 3,
                }}>
                  :
                </Text>

                <Pressable
                  onPress={() => setSpacedClockMode('minute')}
                  style={{
                    minWidth: 65,
                    alignItems: 'center',
                    paddingVertical: 9,
                    borderRadius: 10,
                    backgroundColor: spacedTimeMode === 'minute' ? COLORS.brightWine : 'transparent',
                  }}
                >
                  <Text style={{
                    color: spacedTimeMode === 'minute' ? COLORS.text : COLORS.text,
                    fontSize: 30,
                    fontWeight: '900',
                  }}>
                    {spacedSelectedMinute}
                  </Text>
                </Pressable>

                <View style={{ marginLeft: 12, gap: 5 }}>
                  {(['AM', 'PM'] as const).map((value) => (
                    <Pressable
                      key={value}
                      onPress={() => setSpacedPeriod(value)}
                      style={{
                        paddingHorizontal: 10,
                        paddingVertical: 6,
                        borderRadius: 8,
                        backgroundColor: spacedPeriod === value ? COLORS.brightWine : 'transparent',
                      }}
                    >
                      <Text style={{
                        color: spacedPeriod === value ? COLORS.text : COLORS.muted,
                        fontSize: 11,
                        fontWeight: '900',
                      }}>
                        {value}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>

              <Text style={{
                color: COLORS.muted,
                fontSize: 11,
                fontWeight: '600',
                marginBottom: 5,
              }}>
                {spacedTimeMode === 'hour' ? 'Selecciona la hora' : 'Selecciona los minutos'}
              </Text>

              <View
                style={{
                  width: 260,
                  height: 260,
                  borderRadius: 130,
                  backgroundColor: COLORS.background,
                  borderWidth: 1,
                  borderColor: COLORS.border,
                  alignSelf: 'center',
                  marginVertical: 12,
                  position: 'relative',
                }}
                {...spacedClockPanResponder.panHandlers}
              >
                <View
                  pointerEvents="none"
                  style={{
                    position: 'absolute',
                    width: 260,
                    height: 260,
                    alignItems: 'center',
                    transform: [{
                      rotate: `${(Number(spacedSelectedHour) % 12) * 30 + Number(spacedSelectedMinute) * 0.5}deg`,
                    }],
                  }}
                >
                  <View style={{
                    marginTop: 82,
                    width: 5,
                    height: 48,
                    borderRadius: 3,
                    backgroundColor: COLORS.brightWine,
                  }} />
                </View>

                <View
                  pointerEvents="none"
                  style={{
                    position: 'absolute',
                    width: 260,
                    height: 260,
                    alignItems: 'center',
                    transform: [{
                      rotate: `${Number(spacedSelectedMinute) * 6}deg`,
                    }],
                  }}
                >
                  <View style={{
                    marginTop: 60,
                    width: 3,
                    height: 70,
                    borderRadius: 2,
                    backgroundColor: COLORS.text,
                  }} />
                </View>

                <View
                  pointerEvents="none"
                  style={{
                    position: 'absolute',
                    left: 126,
                    top: 126,
                    width: 8,
                    height: 8,
                    borderRadius: 4,
                    backgroundColor: COLORS.brightWine,
                    zIndex: 5,
                  }}
                />

                {Array.from({ length: 12 }, (_, index) => {
                  const angle = (index * Math.PI) / 6;
                  const x = 130 + 91 * Math.sin(angle) - 17;
                  const y = 130 - 91 * Math.cos(angle) - 17;
                  const value = spacedTimeMode === 'hour'
                    ? (index === 0 ? 12 : index)
                    : index * 5;
                  const label = String(value).padStart(2, '0');
                  const active = spacedTimeMode === 'hour'
                    ? Number(spacedSelectedHour) === value
                    : Number(spacedSelectedMinute) === value;

                  return (
                    <Pressable
                      key={`${spacedTimeMode}-${index}`}
                      onPress={() => {
                        if (spacedTimeMode === 'hour') {
                          setSpacedSelectedHour(label);
                          setSpacedClockMode('minute');
                        } else {
                          setSpacedSelectedMinute(label);
                        }
                      }}
                      style={{
                        position: 'absolute',
                        left: x,
                        top: y,
                        width: 34,
                        height: 34,
                        borderRadius: 17,
                        alignItems: 'center',
                        justifyContent: 'center',
                        backgroundColor: active ? COLORS.brightWine : 'transparent',
                      }}
                    >
                      <Text style={{
                        color: active ? COLORS.text : COLORS.text,
                        fontSize: 12,
                        fontWeight: '800',
                      }}>
                        {label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <Text style={{
                color: COLORS.muted,
                fontSize: 10,
                marginTop: 4,
              }}>
                Toca el reloj para ajustar {spacedTimeMode === 'hour' ? 'la hora' : 'los minutos'}
              </Text>

              <View style={{
                flexDirection: 'row',
                width: '100%',
                gap: 10,
                marginTop: 19,
              }}>
                <Pressable
                  onPress={() => { setSpacedTimePickerVisible(false); if (!spacedTodayTime) setSpacedTodaySelected(false); }}
                  style={{
                    flex: 1,
                    padding: 13,
                    borderRadius: 12,
                    borderWidth: 1,
                    borderColor: COLORS.border,
                    alignItems: 'center',
                  }}
                >
                  <Text style={{
                    color: COLORS.muted,
                    fontSize: 11,
                    fontWeight: '800',
                  }}>
                    CANCELAR
                  </Text>
                </Pressable>

                <Pressable
                  onPress={confirmSpacedTime}
                  style={{
                    flex: 1,
                    padding: 13,
                    borderRadius: 12,
                    backgroundColor: COLORS.brightWine,
                    alignItems: 'center',
                  }}
                >
                  <Text style={{
                    color: COLORS.text,
                    fontSize: 11,
                    fontWeight: '900',
                  }}>
                    CONFIRMAR
                  </Text>
                </Pressable>
              </View>
            </View>
          </View>
        </Modal>

        <Modal
          visible={spacedReviewToDelete !== null}
          transparent
          animationType="fade"
          statusBarTranslucent
          onRequestClose={() => setSpacedReviewToDelete(null)}
        >
          <View style={styles.activeRecallModalOverlay}>
            <View style={styles.activeRecallModalCard}>
              <View style={styles.activeRecallModalIcon}>
                <Lucide name="trash-2" size={24} color={COLORS.brightWine} />
              </View>

              <Text style={styles.activeRecallModalTitle}>
                ¿ELIMINAR PLAN?
              </Text>

              <Text style={styles.activeRecallModalText}>
                Se eliminará este tema y todo su calendario de repasos. ¿Quieres continuar?
              </Text>

              {!!spacedReviewToDelete && (
                <View style={styles.activeRecallModalQuestion}>
                  <Text style={styles.activeRecallModalQuestionText} numberOfLines={3}>
                    {spacedReviewToDelete.topic}
                  </Text>
                </View>
              )}

              <Pressable
                style={styles.activeRecallModalConfirm}
                onPress={confirmSpacedReviewDelete}
              >
                <Text style={styles.activeRecallModalConfirmText}>
                  SÍ, ELIMINAR
                </Text>
              </Pressable>

              <Pressable
                style={styles.activeRecallModalCancel}
                onPress={() => setSpacedReviewToDelete(null)}
              >
                <Text style={styles.activeRecallModalCancelText}>
                  CONSERVAR PLAN
                </Text>
              </Pressable>
            </View>
          </View>
        </Modal>
        {route.params.methodId === 'flashcards' && (
          <View style={styles.section}>
            <View style={styles.sectionHeading}>
              <View style={styles.sectionIcon}>
                <Lucide name="layers" size={19} color={COLORS.brightWine} />
              </View>
              <Text style={styles.sectionTitle}>MIS TARJETAS</Text>
            </View>

            <FlashcardsActivityScreen embedded palette={COLORS} />
          </View>
        )}
        {route.params.methodId === 'feynman' && (
          <View style={styles.feynmanContainer}>
            <View style={styles.feynmanPaper}>
              <View style={styles.feynmanPaperHeader}>
                <View>
                  <Text style={styles.feynmanBrand}>NOTIU · MI LIBRETA</Text>
                  <Text style={styles.feynmanPaperSubtitle}>APRENDER EXPLICANDO</Text>
                </View>
                <View style={styles.feynmanHeaderIcon}>
                  <Lucide name="lightbulb" size={20} color={COLORS.brightWine} />
                </View>
              </View>

              <View style={styles.feynmanDivider} />

              <Text style={styles.feynmanPaperTitle}>MI HOJA FEYNMAN</Text>
              <Text style={styles.feynmanIntro}>
                Comprende un tema, explícalo con sencillez y descubre qué necesitas reforzar.
              </Text>

              <View style={styles.feynmanSection}>
                <View style={styles.feynmanSectionHeading}>
                  <Text style={styles.feynmanStepNumber}>01</Text>
                  <View style={styles.feynmanSectionText}>
                    <Text style={styles.feynmanLabel}>TEMA DE ESTUDIO</Text>
                    <Text style={styles.feynmanHint}>¿Qué concepto quieres aprender?</Text>
                  </View>
                </View>
                <TextInput
                  style={styles.feynmanTopicInput}
                  value={feynmanTopic}
                  onChangeText={setFeynmanTopic}
                  placeholder="Escribe el tema..."
                  placeholderTextColor={COLORS.soft}
                  editable={feynmanLoaded}
                  underlineColorAndroid="transparent"
                />
              </View>

              <View style={styles.feynmanSection}>
                <View style={styles.feynmanSectionHeading}>
                  <Text style={styles.feynmanStepNumber}>02</Text>
                  <View style={styles.feynmanSectionText}>
                    <Text style={styles.feynmanLabel}>MI EXPLICACIÓN</Text>
                    <Text style={styles.feynmanHint}>
                      Explícalo como si se lo enseñaras a alguien que empieza desde cero.
                    </Text>
                  </View>
                </View>
                <TextInput
                  style={styles.feynmanTextArea}
                  value={feynmanExplanation}
                  onChangeText={setFeynmanExplanation}
                  placeholder="Imagina que estás enseñando este tema. ¿Cómo lo explicarías con tus propias palabras?"
                  placeholderTextColor={COLORS.soft}
                  multiline
                  textAlignVertical="top"
                  editable={feynmanLoaded}
                  underlineColorAndroid="transparent"
                />
              </View>

              <View style={styles.feynmanSection}>
                <View style={styles.feynmanSectionHeading}>
                  <Text style={styles.feynmanStepNumber}>03</Text>
                  <View style={styles.feynmanSectionText}>
                    <Text style={styles.feynmanLabel}>LO QUE AÚN NO COMPRENDO</Text>
                    <Text style={styles.feynmanHint}>
                      Identifica conceptos, preguntas o partes que necesitas repasar.
                    </Text>
                  </View>
                </View>
                <TextInput
                  style={styles.feynmanTextArea}
                  value={feynmanDoubts}
                  onChangeText={setFeynmanDoubts}
                  placeholder="¿En qué parte te confundiste? ¿Qué necesitas volver a estudiar?"
                  placeholderTextColor={COLORS.soft}
                  multiline
                  textAlignVertical="top"
                  editable={feynmanLoaded}
                  underlineColorAndroid="transparent"
                />
              </View>

              <View style={styles.feynmanSection}>
                <View style={styles.feynmanSectionHeading}>
                  <Text style={styles.feynmanStepNumber}>04</Text>
                  <View style={styles.feynmanSectionText}>
                    <Text style={styles.feynmanLabel}>MI EXPLICACIÓN SIMPLIFICADA</Text>
                    <Text style={styles.feynmanHint}>
                      Vuelve a explicarlo con palabras más claras y ejemplos sencillos.
                    </Text>
                  </View>
                </View>
                <TextInput
                  style={styles.feynmanTextArea}
                  value={feynmanSimplified}
                  onChangeText={setFeynmanSimplified}
                  placeholder="Ahora, ¿cómo explicarías el tema de una forma más sencilla?"
                  placeholderTextColor={COLORS.soft}
                  multiline
                  textAlignVertical="top"
                  editable={feynmanLoaded}
                  underlineColorAndroid="transparent"
                />
              </View>

              <View style={styles.feynmanDivider} />

              <View style={styles.feynmanFooter}>
                <View style={styles.feynmanFooterNote}>
                  <Lucide name="book-check" size={16} color={COLORS.brightWine} />
                  <Text style={styles.feynmanFooterHint}>Tu aprendizaje, paso a paso.</Text>
                </View>
                <Pressable
                  style={[
                    styles.feynmanSaveButton,
                    !feynmanLoaded && styles.feynmanDisabled,
                  ]}
                  onPress={saveFeynmanExplanation}
                  disabled={!feynmanLoaded}
                >
                  <Lucide name="save" size={16} color={COLORS.text} />
                  <Text style={styles.feynmanSaveText}>GUARDAR</Text>
                </Pressable>
              </View>

              {feynmanSaveMessage !== '' && (
                <Text style={styles.feynmanMessage}>{feynmanSaveMessage}</Text>
              )}


            </View>

            <View style={styles.feynmanLibrary}>
              <View style={styles.feynmanLibraryHeader}>
                <View>
                  <Text style={styles.feynmanLibraryTitle}>MIS EXPLICACIONES</Text>
                  <Text style={styles.feynmanLibrarySubtitle}>
                    Tus aprendizajes guardados
                  </Text>
                </View>

                <Pressable
                  style={styles.feynmanNewButton}
                  onPress={createNewFeynmanExplanation}
                  disabled={!feynmanLoaded}
                >
                  <Lucide name="plus" size={15} color={COLORS.text} />
                  <Text style={styles.feynmanNewButtonText}>NUEVA</Text>
                </Pressable>
              </View>

              {feynmanExplanations.length === 0 ? (
                <View style={styles.feynmanEmptyLibrary}>
                  <Lucide name="notebook-pen" size={25} color={COLORS.soft} />
                  <Text style={styles.feynmanEmptyText}>
                    Todavía no tienes explicaciones guardadas.
                  </Text>
                  <Text style={styles.feynmanEmptyHint}>
                    Completa tu primera hoja y guárdala para encontrarla aquí.
                  </Text>
                </View>
              ) : (
                <View style={styles.feynmanSavedList}>
                  {feynmanExplanations.map((item, index) => (
                    <Pressable
                      key={item.id}
                      style={[
                        styles.feynmanSavedCard,
                        activeFeynmanId === item.id && styles.feynmanSavedCardActive,
                      ]}
                      onPress={() => openFeynmanExplanation(item)}
                    >
                      <View style={styles.feynmanSavedInfo}>
                        <Text style={styles.feynmanSavedNumber}>
                          EXPLICACIÓN {String(index + 1).padStart(2, '0')}
                        </Text>
                        <Text style={styles.feynmanSavedTopic} numberOfLines={1}>
                          {item.topic.trim() || 'Tema sin título'}
                        </Text>
                        <Text style={styles.feynmanSavedDate}>
                          {new Date(item.createdAt).toLocaleDateString('es-CO', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </Text>
                      </View>

                      <Pressable
                        style={styles.feynmanDeleteButton}
                        onPress={() => deleteFeynmanExplanation(item)}
                        hitSlop={6}
                        accessibilityLabel="Eliminar explicación"
                      >
                        <Lucide name="x" size={17} color={COLORS.muted} />
                      </Pressable>
                    </Pressable>
                  ))}
                </View>
              )}
            </View>
          </View>
        )}

{route.params.methodId === 'cornell' && (
          <View style={styles.cornellPaper}>
            <View style={styles.cornellPaperHeader}>
              <Text style={styles.cornellBrand}>NOTIU · MI LIBRETA</Text>
              <Text style={styles.cornellPageNumber}>N.º 01</Text>
            </View>

            <View style={styles.cornellDivider} />

            <Text style={styles.cornellPaperTitle}>HOJA CORNELL</Text>

            <Text style={styles.cornellPaperLabel}>TEMA DE ESTUDIO</Text>
            <TextInput
              style={styles.cornellTopicLine}
              value={cornellTopic}
              onChangeText={setCornellTopic}
              placeholder="Escribe el tema de tu sesión..."
              placeholderTextColor={COLORS.soft}
              editable={cornellLoaded}
              underlineColorAndroid="transparent"
            />

            <View style={styles.cornellPaperColumns}>
              <View style={styles.cornellPaperKeywords}>
                <Text style={styles.cornellPaperLabel}>CLAVES</Text>
                <Text style={styles.cornellPaperHint}>
                  Preguntas y conceptos
                </Text>
                <TextInput
                  style={styles.cornellRuledInput}
                  value={cornellKeywords}
                  onChangeText={text => handleCornellInput(text, cornellKeywords, setCornellKeywords)}
                  placeholder="• Escribe aquí..."
                  placeholderTextColor={COLORS.soft}
                  multiline
                  textAlignVertical="top"
                  editable={cornellLoaded}
                  underlineColorAndroid="transparent"
                />
              </View>

              <View style={styles.cornellPaperNotes}>
                <Text style={styles.cornellPaperLabel}>APUNTES</Text>
                <Text style={styles.cornellPaperHint}>
                  Desarrollo de tus ideas
                </Text>
                <TextInput
                  style={styles.cornellRuledInput}
                  value={cornellNotes}
                  onChangeText={text => handleCornellInput(text, cornellNotes, setCornellNotes)}
                  placeholder="• Desarrolla tus apuntes..."
                  placeholderTextColor={COLORS.soft}
                  multiline
                  textAlignVertical="top"
                  editable={cornellLoaded}
                  underlineColorAndroid="transparent"
                />
              </View>
            </View>

            <View style={styles.cornellDivider} />

            <Text style={styles.cornellPaperLabel}>RESUMEN</Text>
            <Text style={styles.cornellPaperHint}>
              Síntesis de lo aprendido
            </Text>
            <TextInput
              style={styles.cornellSummaryLine}
              value={cornellSummary}
              onChangeText={text => handleCornellInput(text, cornellSummary, setCornellSummary)}
              placeholder="• Resume las ideas principales..."
              placeholderTextColor={COLORS.soft}
              multiline
              textAlignVertical="top"
              editable={cornellLoaded}
              underlineColorAndroid="transparent"
            />

            <View style={styles.cornellPaperFooter}>
              <Pressable
                style={[
                  styles.cornellPaperSave,
                  !cornellLoaded && styles.cornellPaperSaveDisabled,
                ]}
                onPress={saveCornellNotes}
                disabled={!cornellLoaded}
              >
                <Lucide name="save" size={16} color={COLORS.text} />
                <Text style={styles.cornellPaperSaveText}>
                  GUARDAR HOJA
                </Text>
              </Pressable>
            </View>

            {cornellSaveMessage !== '' && (
              <Text style={styles.cornellPaperMessage}>
                {cornellSaveMessage}
              </Text>
            )}
          </View>
        )}
        {route.params.methodId === 'cornell' && (
          <View style={styles.cornellLibrary}>
            <View style={styles.cornellLibraryHeader}>
              <View>
                <Text style={styles.cornellLibraryTitle}>MIS HOJAS</Text>
                <Text style={styles.cornellLibrarySubtitle}>
                  Tus apuntes guardados
                </Text>
              </View>

              <Pressable
                style={styles.cornellNewButton}
                onPress={createNewCornellSheet}
                disabled={!cornellLoaded}
              >
                <Lucide name="plus" size={15} color={COLORS.text} />
                <Text style={styles.cornellNewButtonText}>NUEVA HOJA</Text>
              </Pressable>
            </View>

            {cornellSheets.length === 0 ? (
              <View style={styles.cornellEmptyLibrary}>
                <Lucide name="notebook-pen" size={25} color={COLORS.soft} />
                <Text style={styles.cornellEmptyText}>
                  Todavía no tienes hojas guardadas.
                </Text>
                <Text style={styles.cornellEmptyHint}>
                  Guarda tu primera hoja para encontrarla aquí.
                </Text>
              </View>
            ) : (
              <View style={styles.cornellSavedList}>
                {cornellSheets.map((sheet, index) => (
                  <View
                    key={sheet.id}
                    style={[
                      styles.cornellSavedCard,
                      activeCornellSheetId === sheet.id &&
                        styles.cornellSavedCardActive,
                    ]}
                  >
<Pressable style={styles.cornellSavedInfo} onPress={() => openCornellSheet(sheet)}>
                      <Text style={styles.cornellSavedNumber}>
                        HOJA {String(index + 1).padStart(2, '0')}
                      </Text>
                      <Text
                        style={styles.cornellSavedTopic}
                        numberOfLines={1}
                      >
                        {sheet.topic.trim() || 'Hoja sin título'}
                      </Text>
                      <Text style={styles.cornellSavedDate}>
                        {new Date(sheet.createdAt).toLocaleDateString('es-CO', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </Text>
                    </Pressable>

<Pressable
                      style={styles.cornellDeleteButton}
                      onPress={() => deleteCornellSheet(sheet)}
                      hitSlop={6}
                      accessibilityLabel="Eliminar hoja"
                    >
                      <Lucide name="x" size={17} color={COLORS.muted} />
                    </Pressable>
                  </View>
                ))}
              </View>
            )}
          </View>
        )}

        <View style={styles.exampleCard}>
          <Text style={styles.exampleLabel}>EJEMPLO PRÁCTICO</Text>
          <Text style={styles.exampleText}>{method.example}</Text>
        </View>

        {route.params.methodId === 'mnemonics' && (
          <MnemonicsMatchingActivity palette={COLORS} />
        )}
        {method.videoId && (
          <View style={styles.section}>
            <View style={styles.sectionHeading}>
              <View style={styles.sectionIcon}>
                <Lucide name="play-circle" size={19} color={COLORS.brightWine} />
              </View>
              <Text style={styles.sectionTitle}>VIDEO EXPLICATIVO</Text>
            </View>

            <Pressable
              style={styles.videoLink}
              onPress={() =>
                Linking.openURL(`https://www.youtube.com/watch?v=${method.videoId}`)
              }
            >
              <Lucide name="external-link" size={16} color={COLORS.text} />
              <Text style={styles.videoLinkText}>VER DIRECTAMENTE EN YOUTUBE</Text>
              <Lucide name="arrow-up-right" size={15} color={COLORS.text} />
            </Pressable>
          </View>
        )}
          

      </ScrollView>

      <Modal
        visible={cornellSheetToDelete !== null}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setCornellSheetToDelete(null)}
      >
        <View style={styles.deleteModalOverlay}>
          <View style={styles.deleteModalCard}>
            <View style={styles.deleteModalIcon}>
              <Lucide name="trash-2" size={25} color={COLORS.brightWine} />
            </View>

            <Text style={styles.deleteModalEyebrow}>
              BIBLIOTECA CORNELL
            </Text>

            <Text style={styles.deleteModalTitle}>
              ¿Deseas eliminar esta hoja?
            </Text>

            <Text style={styles.deleteModalDescription}>
              Se eliminará permanentemente{" "}
              <Text style={styles.deleteModalSheetName}>
                "{cornellSheetToDelete?.topic.trim() || 'Hoja sin título'}"
              </Text>
              {" "}de tus apuntes guardados.
            </Text>

            <View style={styles.deleteModalActions}>
              <Pressable
                style={styles.deleteCancelButton}
                onPress={() => setCornellSheetToDelete(null)}
              >
                <Text style={styles.deleteCancelText}>CANCELAR</Text>
              </Pressable>

              <Pressable
                style={styles.deleteConfirmButton}
                onPress={confirmDeleteCornellSheet}
              >
                <Lucide name="trash-2" size={14} color={COLORS.text} />
                <Text style={styles.deleteConfirmText}>ELIMINAR</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
      <Modal
        visible={feynmanToDelete !== null}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setFeynmanToDelete(null)}
      >
        <View style={styles.deleteModalOverlay}>
          <View style={styles.deleteModalCard}>
            <View style={styles.deleteModalIcon}>
              <Lucide name="trash-2" size={25} color={COLORS.brightWine} />
            </View>

            <Text style={styles.deleteModalEyebrow}>BIBLIOTECA FEYNMAN</Text>

            <Text style={styles.deleteModalTitle}>
              ¿Deseas eliminar esta explicación?
            </Text>

            <Text style={styles.deleteModalDescription}>
              Se eliminará permanentemente{" "}
              <Text style={styles.deleteModalSheetName}>
                "{feynmanToDelete?.topic.trim() || 'Tema sin título'}"
              </Text>
              {" "}de tus explicaciones guardadas.
            </Text>

            <View style={styles.deleteModalActions}>
              <Pressable
                style={styles.deleteCancelButton}
                onPress={() => setFeynmanToDelete(null)}
              >
                <Text style={styles.deleteCancelText}>CANCELAR</Text>
              </Pressable>

              <Pressable
                style={styles.deleteConfirmButton}
                onPress={confirmDeleteFeynmanExplanation}
              >
                <Lucide name="trash-2" size={14} color={COLORS.text} />
                <Text style={styles.deleteConfirmText}>ELIMINAR</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
      <BottomNavigation
        activeScreen="StudyMethods"
        onHome={() => navigation.navigate('Home')}
        onSubjects={() => navigation.navigate('Subjects')}
        onTasks={() => navigation.navigate('Tasks')}
      />
    </View>
  );
}

function SQ3RActivity({ palette }: { palette: StudyMethodColors }) {
  const COLORS = palette;

  type SQ3RSession = {
    id: string;
    title: string;
    subject: string;
    explore: string;
    questions: string;
    reading: string;
    recite: string;
    review: string;
    createdAt: string;
    updatedAt: string;
  };

  const STORAGE_KEY = '@notiu/sq3r/sessions';

  const [sessions, setSessions] = useState<SQ3RSession[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('');
  const [explore, setExplore] = useState('');
  const [questions, setQuestions] = useState('');
  const [reading, setReading] = useState('');
  const [recite, setRecite] = useState('');
  const [review, setReview] = useState('');
  const [message, setMessage] = useState('');
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [sessionToDelete, setSessionToDelete] = useState<string | null>(null);

  const fields = [
    { key: 'explore', label: '1. EXPLORAR', hint: 'Registra los titulos, subtitulos, apartados e ideas que identificaste.', value: explore, setter: setExplore },
    { key: 'questions', label: '2. PREGUNTAR', hint: 'Escribe las preguntas que quieres resolver con este material.', value: questions, setter: setQuestions },
    { key: 'reading', label: '3. LEER', hint: 'Anota las respuestas que encontraste y las ideas importantes.', value: reading, setter: setReading },
    { key: 'recite', label: '4. RECITAR', hint: 'Explica con tus propias palabras lo que comprendiste, sin copiar.', value: recite, setter: setRecite },
    { key: 'review', label: '5. REPASAR', hint: 'Escribe que recuerdas y que necesitas volver a estudiar.', value: review, setter: setReview },
  ];

  useEffect(() => {
    let mounted = true;

    const loadSessions = async () => {
      try {
        const stored = await AsyncStorage.getItem(STORAGE_KEY);
        if (!stored) return;

        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && mounted) {
          setSessions(
            parsed.filter(
              (item): item is SQ3RSession =>
                item &&
                typeof item.id === 'string' &&
                typeof item.title === 'string',
            ),
          );
        }
      } catch (error) {
        console.warn('Error al cargar sesiones SQ3R:', error);
      } finally {
        if (mounted) setLoaded(true);
      }
    };

    loadSessions();

    return () => {
      mounted = false;
    };
  }, []);

  const resetForm = () => {
    setActiveId(null);
    setTitle('');
    setSubject('');
    setExplore('');
    setQuestions('');
    setReading('');
    setRecite('');
    setReview('');
    setMessage('');
  };

  const openSession = (item: SQ3RSession) => {
    setActiveId(item.id);
    setTitle(item.title);
    setSubject(item.subject || '');
    setExplore(item.explore || '');
    setQuestions(item.questions || '');
    setReading(item.reading || '');
    setRecite(item.recite || '');
    setReview(item.review || '');
    setMessage('');
  };

  const saveSession = async () => {
    if (!title.trim()) {
      Alert.alert('Falta el material', 'Escribe el nombre del libro, lectura o documento que vas a estudiar.');
      return;
    }

    const now = new Date().toISOString();
    const previous = sessions.find(item => item.id === activeId);

    const session: SQ3RSession = {
      id: activeId || `sq3r-${Date.now()}`,
      title: title.trim(),
      subject: subject.trim(),
      explore,
      questions,
      reading,
      recite,
      review,
      createdAt: previous?.createdAt || now,
      updatedAt: now,
    };

    const updated = [
      session,
      ...sessions.filter(item => item.id !== session.id),
    ];

    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      setSessions(updated);
      setActiveId(session.id);
      setMessage('Sesion guardada correctamente.');
    } catch (error) {
      console.warn('Error al guardar sesion SQ3R:', error);
      Alert.alert('No se pudo guardar', 'Intentalo nuevamente.');
    }
  };

  const deleteSession = (id: string) => {
    setSessionToDelete(id);
    setDeleteModalVisible(true);
  };

  const closeDeleteModal = () => {
    setDeleteModalVisible(false);
    setSessionToDelete(null);
  };

  const confirmDeleteSession = async () => {
    if (!sessionToDelete) return;

    const updated = sessions.filter(item => item.id !== sessionToDelete);

    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      setSessions(updated);

      if (activeId === sessionToDelete) {
        resetForm();
      }

      closeDeleteModal();
    } catch (error) {
      console.warn('Error al eliminar sesión SQ3R:', error);
      closeDeleteModal();
      Alert.alert('Error', 'No se pudo eliminar la sesión.');
    }
  };
  const completedSteps = fields.filter(field => field.value.trim().length > 0).length;
  const progress = Math.round((completedSteps / 5) * 100);

  const labelStyle = {
    color: COLORS.muted,
    fontFamily: FONTS.bodyBold,
    fontSize: 11,
    letterSpacing: 0.8,
    marginBottom: 8,
  } as const;

  const inputStyle = {
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    color: COLORS.text,
    fontFamily: FONTS.body,
    fontSize: 14,
    padding: 13,
    minHeight: 100,
    textAlignVertical: 'top' as const,
  };

  return (
    <View style={{ marginTop: 25, marginBottom: 20 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
        <View style={{
          width: 38,
          height: 38,
          borderRadius: 12,
          backgroundColor: COLORS.wine,
          alignItems: 'center',
          justifyContent: 'center',
          marginRight: 11,
        }}>
          <Lucide name="book-open-check" size={19} color={COLORS.brightWine} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{
            color: COLORS.text,
            fontFamily: FONTS.title,
            fontSize: 22,
            letterSpacing: 0.5,
          }}>
            MI ESPACIO SQ3R
          </Text>
          <Text style={{
            color: COLORS.muted,
            fontFamily: FONTS.body,
            fontSize: 12,
            marginTop: 2,
          }}>
            Aplica el metodo a tus lecturas y materiales reales.
          </Text>
        </View>
      </View>

      <View style={{
        backgroundColor: COLORS.card,
        borderWidth: 1,
        borderColor: COLORS.border,
        borderRadius: 16,
        padding: 15,
        marginTop: 12,
      }}>
        <Text style={labelStyle}>MATERIAL QUE VAS A ESTUDIAR</Text>
        <TextInput
          value={title}
          onChangeText={setTitle}
          placeholder="Nombre del libro, capitulo o documento"
          placeholderTextColor={COLORS.soft}
          style={[inputStyle, { minHeight: 48, textAlignVertical: 'center', marginBottom: 14 }]}
          maxLength={120}
        />

        <Text style={labelStyle}>MATERIA (OPCIONAL)</Text>
        <TextInput
          value={subject}
          onChangeText={setSubject}
          placeholder="Ej. Biologia"
          placeholderTextColor={COLORS.soft}
          style={[inputStyle, { minHeight: 48, textAlignVertical: 'center', marginBottom: 18 }]}
          maxLength={80}
        />

        <View style={{
          backgroundColor: COLORS.background,
          borderRadius: 12,
          padding: 13,
          marginBottom: 19,
          borderWidth: 1,
          borderColor: COLORS.border,
        }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 9 }}>
            <Text style={labelStyle}>AVANCE DE LA LECTURA</Text>
            <Text style={{ color: COLORS.brightWine, fontFamily: FONTS.bodyBold, fontSize: 12 }}>
              {completedSteps}/5 etapas
            </Text>
          </View>
          <View style={{ height: 7, backgroundColor: COLORS.card, borderRadius: 8, overflow: 'hidden' }}>
            <View style={{
              width: `${progress}%`,
              height: '100%',
              backgroundColor: COLORS.brightWine,
              borderRadius: 8,
            }} />
          </View>
        </View>

        {fields.map((field, index) => (
          <View key={field.key} style={{ marginBottom: 19 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 7 }}>
              <View style={{
                width: 25,
                height: 25,
                borderRadius: 9,
                backgroundColor: COLORS.wine,
                alignItems: 'center',
                justifyContent: 'center',
                marginRight: 9,
              }}>
                <Text style={{ color: COLORS.text, fontFamily: FONTS.bodyBold, fontSize: 11 }}>
                  {index + 1}
                </Text>
              </View>
              <Text style={[labelStyle, { marginBottom: 0, color: COLORS.text }]}>
                {field.label}
              </Text>
              {field.value.trim().length > 0 && (
                <Lucide name="check-circle-2" size={16} color={COLORS.brightWine} />
              )}
            </View>
            <Text style={{
              color: COLORS.soft,
              fontFamily: FONTS.body,
              fontSize: 12,
              lineHeight: 18,
              marginBottom: 8,
            }}>
              {field.hint}
            </Text>
            <TextInput
              value={field.value}
              onChangeText={value => {
                field.setter(value);
                setMessage('');
              }}
              placeholder="Escribe aqui..."
              placeholderTextColor={COLORS.soft}
              multiline
              textAlignVertical="top"
              style={inputStyle}
              maxLength={3000}
            />
          </View>
        ))}

        <Pressable
          onPress={saveSession}
          style={{
            backgroundColor: COLORS.wine,
            borderWidth: 1,
            borderColor: COLORS.brightWine,
            borderRadius: 12,
            paddingVertical: 14,
            flexDirection: 'row',
            justifyContent: 'center',
            alignItems: 'center',
            marginTop: 2,
          }}
        >
          <Lucide name="save" size={17} color={COLORS.text} />
          <Text style={{
            color: COLORS.text,
            fontFamily: FONTS.bodyBold,
            fontSize: 12,
            letterSpacing: 0.6,
            marginLeft: 9,
          }}>
            GUARDAR SESION
          </Text>
        </Pressable>

        {!!message && (
          <Text style={{
            color: COLORS.muted,
            fontFamily: FONTS.body,
            fontSize: 12,
            marginTop: 12,
            textAlign: 'center',
          }}>
            {message}
          </Text>
        )}

        <Pressable onPress={resetForm} style={{ paddingVertical: 13, alignItems: 'center' }}>
          <Text style={{
            color: COLORS.muted,
            fontFamily: FONTS.bodyBold,
            fontSize: 11,
            letterSpacing: 0.5,
          }}>
            + NUEVA SESION
          </Text>
        </Pressable>
      </View>

      <View style={{ marginTop: 22 }}>
        <Text style={{
          color: COLORS.text,
          fontFamily: FONTS.title,
          fontSize: 19,
          letterSpacing: 0.5,
          marginBottom: 12,
        }}>
          MIS SESIONES GUARDADAS
        </Text>

        {!loaded ? (
          <Text style={{ color: COLORS.muted, fontFamily: FONTS.body, fontSize: 12 }}>
            Cargando tus sesiones...
          </Text>
        ) : sessions.length === 0 ? (
          <View style={{
            backgroundColor: COLORS.card,
            borderWidth: 1,
            borderColor: COLORS.border,
            borderRadius: 13,
            padding: 18,
            alignItems: 'center',
          }}>
            <Lucide name="notebook-pen" size={25} color={COLORS.soft} />
            <Text style={{
              color: COLORS.muted,
              fontFamily: FONTS.body,
              fontSize: 12,
              textAlign: 'center',
              marginTop: 9,
              lineHeight: 18,
            }}>
              Todavia no tienes sesiones. Guarda tu primera lectura para continuarla despues.
            </Text>
          </View>
        ) : (
          sessions.map(item => {
            const count = [
              item.explore,
              item.questions,
              item.reading,
              item.recite,
              item.review,
            ].filter(value => typeof value === 'string' && value.trim().length > 0).length;

            return (
              <View
                key={item.id}
                style={{
                  backgroundColor: COLORS.card,
                  borderWidth: 1,
                  borderColor: activeId === item.id ? COLORS.brightWine : COLORS.border,
                  borderRadius: 13,
                  padding: 13,
                  marginBottom: 9,
                  flexDirection: 'row',
                  alignItems: 'center',
                }}
              >
                <Pressable onPress={() => openSession(item)} style={{ flex: 1 }}>
                  <Text style={{
                    color: COLORS.text,
                    fontFamily: FONTS.bodyBold,
                    fontSize: 14,
                  }}>
                    {item.title}
                  </Text>
                  {!!item.subject && (
                    <Text style={{
                      color: COLORS.muted,
                      fontFamily: FONTS.body,
                      fontSize: 11,
                      marginTop: 4,
                    }}>
                      {item.subject}
                    </Text>
                  )}
                  <Text style={{
                    color: COLORS.soft,
                    fontFamily: FONTS.body,
                    fontSize: 11,
                    marginTop: 6,
                  }}>
                    {count} de 5 etapas completadas · Toca para continuar
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => deleteSession(item.id)}
                  hitSlop={10}
                  style={{ padding: 9 }}
                >
                  <Lucide name="trash-2" size={17} color={COLORS.muted} />
                </Pressable>
              </View>
            );
          })
        )}
      </View>
      <Modal
        visible={deleteModalVisible}
        transparent
        animationType="fade"
        onRequestClose={closeDeleteModal}
      >
        <View style={{
          flex: 1,
          backgroundColor: 'rgba(0,0,0,0.78)',
          justifyContent: 'center',
          alignItems: 'center',
          paddingHorizontal: 25,
        }}>
          <View style={{
            width: '100%',
            maxWidth: 360,
            backgroundColor: COLORS.card,
            borderRadius: 22,
            borderWidth: 1,
            borderColor: COLORS.border,
            padding: 23,
            alignItems: 'center',
          }}>
            <View style={{
              width: 58,
              height: 58,
              borderRadius: 19,
              backgroundColor: COLORS.brightWine + '29',
              borderWidth: 1,
              borderColor: COLORS.brightWine + '61',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 17,
            }}>
              <Lucide name="trash-2" size={25} color={COLORS.brightWine} />
            </View>

            <Text style={{
              color: COLORS.text,
              fontFamily: FONTS.title,
              fontSize: 23,
              letterSpacing: 0.7,
              textAlign: 'center',
            }}>
              ELIMINAR SESIÓN
            </Text>

            <Text style={{
              color: COLORS.muted,
              fontFamily: FONTS.body,
              fontSize: 13,
              lineHeight: 20,
              textAlign: 'center',
              marginTop: 11,
              marginBottom: 23,
            }}>
              ¿Estás seguro de que deseas eliminar esta sesión de estudio? Esta acción no se puede deshacer.
            </Text>

            <View style={{
              width: '100%',
              flexDirection: 'row',
              gap: 10,
            }}>
              <Pressable
                onPress={closeDeleteModal}
                style={{
                  flex: 1,
                  minHeight: 45,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: COLORS.border,
                  alignItems: 'center',
                  justifyContent: 'center',
                  paddingHorizontal: 8,
                }}
              >
                <Text style={{
                  color: COLORS.muted,
                  fontFamily: FONTS.bodyBold,
                  fontSize: 11,
                  letterSpacing: 0.4,
                }}>
                  CANCELAR
                </Text>
              </Pressable>

              <Pressable
                onPress={confirmDeleteSession}
                style={{
                  flex: 1,
                  minHeight: 45,
                  borderRadius: 12,
                  backgroundColor: COLORS.brightWine,
                  alignItems: 'center',
                  justifyContent: 'center',
                  paddingHorizontal: 8,
                }}
              >
                <Text style={{
                  color: COLORS.text,
                  fontFamily: FONTS.bodyBold,
                  fontSize: 11,
                  letterSpacing: 0.4,
                }}>
                  SÍ, ELIMINAR
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}
function MnemonicsMatchingActivity({ palette }: { palette: StudyMethodColors }) {
  const COLORS = palette;
  const [pairs, setPairs] = useState<{ id: string; word: string; association: string }[]>([]);
  const [word, setWord] = useState('');
  const [association, setAssociation] = useState('');
  const [playing, setPlaying] = useState(false);
  const [leftItems, setLeftItems] = useState<typeof pairs>([]);
  const [rightItems, setRightItems] = useState<typeof pairs>([]);
  const [connections, setConnections] = useState<{ leftId: string; rightId: string }[]>([]);
  const [activeLine, setActiveLine] = useState<{ x: number; y: number; startY: number } | null>(null);
  const [boardWidth, setBoardWidth] = useState(0);
  const [checked, setChecked] = useState(false);

  const rowHeight = 76;
  const leftRef = useRef(leftItems);
  const rightRef = useRef(rightItems);
  const widthRef = useRef(boardWidth);
  const dragRef = useRef({ leftIndex: -1, startX: 0, startY: 0 });

  leftRef.current = leftItems;
  rightRef.current = rightItems;
  widthRef.current = boardWidth;

  const shuffle = (items: typeof pairs) =>
    [...items].sort(() => Math.random() - 0.5);

  const addPair = () => {
    if (!word.trim() || !association.trim()) {
      Alert.alert('Completa la pareja', 'Escribe la palabra y su asociación.');
      return;
    }

    setPairs(current => [
      ...current,
      {
        id: `${Date.now()}-${Math.random()}`,
        word: word.trim(),
        association: association.trim(),
      },
    ]);
    setWord('');
    setAssociation('');
  };

  const startActivity = () => {
    if (pairs.length < 2) {
      Alert.alert('Agrega más parejas', 'Necesitas al menos dos parejas para comenzar.');
      return;
    }

    setLeftItems(shuffle(pairs));
    setRightItems(shuffle(pairs));
    setConnections([]);
    setChecked(false);
    setPlaying(true);
  };

  const restartActivity = () => {
    setLeftItems(shuffle(pairs));
    setRightItems(shuffle(pairs));
    setConnections([]);
    setActiveLine(null);
    setChecked(false);
  };

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: event => {
        const index = Math.floor(event.nativeEvent.locationY / rowHeight);
        return (
          event.nativeEvent.locationX < widthRef.current / 2 &&
          index >= 0 &&
          index < leftRef.current.length
        );
      },

      onMoveShouldSetPanResponder: (_, gesture) =>
        Math.abs(gesture.dx) > 4 || Math.abs(gesture.dy) > 4,

      onPanResponderGrant: event => {
        const { locationX, locationY } = event.nativeEvent;
        const index = Math.floor(locationY / rowHeight);

        if (index < 0 || index >= leftRef.current.length) return;

        dragRef.current = {
          leftIndex: index,
          startX: locationX,
          startY: locationY,
        };

        setActiveLine({
          x: locationX,
          y: locationY,
          startY: locationY,
        });
      },

      onPanResponderMove: (_, gesture) => {
        if (dragRef.current.leftIndex < 0) return;

        setActiveLine({
          x: dragRef.current.startX + gesture.dx,
          y: dragRef.current.startY + gesture.dy,
          startY: dragRef.current.startY,
        });
      },

      onPanResponderRelease: (_, gesture) => {
        const { leftIndex, startX, startY } = dragRef.current;
        const endX = startX + gesture.dx;
        const endY = startY + gesture.dy;
        const rightIndex = Math.floor(endY / rowHeight);

        if (
          leftIndex >= 0 &&
          endX > widthRef.current / 2 &&
          rightIndex >= 0 &&
          rightIndex < rightRef.current.length
        ) {
          const leftItem = leftRef.current[leftIndex];
          const rightItem = rightRef.current[rightIndex];

          if (leftItem && rightItem) {
            setConnections(current => [
              ...current.filter(
                item =>
                  item.leftId !== leftItem.id &&
                  item.rightId !== rightItem.id,
              ),
              { leftId: leftItem.id, rightId: rightItem.id },
            ]);
            setChecked(false);
          }
        }

        dragRef.current.leftIndex = -1;
        setActiveLine(null);
      },

      onPanResponderTerminate: () => {
        dragRef.current.leftIndex = -1;
        setActiveLine(null);
      },
    }),
  ).current;

  const correctCount = connections.filter(
    connection => connection.leftId === connection.rightId,
  ).length;

  return (
    <View style={{
      backgroundColor: COLORS.card,
      borderWidth: 1,
      borderColor: COLORS.border,
      borderRadius: 18,
      padding: 16,
      marginTop: 22,
    }}>
      <Text style={{
        color: COLORS.brightWine,
        fontSize: 12,
        fontFamily: FONTS.bodyBold,
        letterSpacing: 1.5,
        marginBottom: 7,
      }}>
        ACTIVIDAD INTERACTIVA
      </Text>

      <Text style={{
        color: COLORS.text,
        fontFamily: FONTS.title,
        fontSize: 24,
        marginBottom: 7,
      }}>
        UNE LAS PAREJAS
      </Text>

      <Text style={{
        color: COLORS.muted,
        fontFamily: FONTS.body,
        fontSize: 13,
        lineHeight: 20,
        marginBottom: 17,
      }}>
        {playing
          ? 'Mantén presionada una tarjeta de la izquierda, arrastra la línea y suéltala sobre su asociación.'
          : 'Crea parejas de palabras y asociaciones para poner a prueba tu memoria.'}
      </Text>

      {!playing ? (
        <>
          <TextInput
            value={word}
            onChangeText={setWord}
            placeholder="Palabra o concepto"
            placeholderTextColor={COLORS.soft}
            style={{
              backgroundColor: COLORS.background,
              borderColor: COLORS.border,
              borderWidth: 1,
              borderRadius: 12,
              padding: 13,
              color: COLORS.text,
              fontFamily: FONTS.body,
              marginBottom: 10,
            }}
          />

          <TextInput
            value={association}
            onChangeText={setAssociation}
            placeholder="Su asociación o significado"
            placeholderTextColor={COLORS.soft}
            style={{
              backgroundColor: COLORS.background,
              borderColor: COLORS.border,
              borderWidth: 1,
              borderRadius: 12,
              padding: 13,
              color: COLORS.text,
              fontFamily: FONTS.body,
              marginBottom: 10,
            }}
          />

          <Pressable
            onPress={addPair}
            style={{
              backgroundColor: COLORS.wine,
              borderWidth: 1,
              borderColor: COLORS.brightWine,
              borderRadius: 12,
              padding: 13,
              alignItems: 'center',
            }}
          >
            <Text style={{ color: COLORS.text, fontFamily: FONTS.bodyBold }}>
              + AGREGAR PAREJA
            </Text>
          </Pressable>

          {pairs.map((pair, index) => (
            <View key={pair.id} style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              backgroundColor: COLORS.card,
              borderRadius: 11,
              borderWidth: 1,
              borderColor: COLORS.border,
              padding: 12,
              marginTop: 9,
            }}>
              <View style={{ flex: 1, paddingRight: 8 }}>
                <Text style={{ color: COLORS.text, fontFamily: FONTS.bodyBold }}>
                  {index + 1}. {pair.word}
                </Text>
                <Text style={{
                  color: COLORS.muted,
                  fontFamily: FONTS.body,
                  fontSize: 12,
                  marginTop: 3,
                }}>
                  {pair.association}
                </Text>
              </View>

              <Pressable
                onPress={() => setPairs(current => current.filter(item => item.id !== pair.id))}
                hitSlop={10}
                style={{ padding: 7 }}
              >
                <Lucide name="trash-2" size={18} color={COLORS.brightWine} />
              </Pressable>
            </View>
          ))}

          <Pressable
            onPress={startActivity}
            style={{
              backgroundColor: COLORS.brightWine,
              borderRadius: 13,
              padding: 15,
              alignItems: 'center',
              marginTop: 17,
            }}
          >
            <Text style={{ color: COLORS.white, fontFamily: FONTS.bodyBold }}>
              COMENZAR ACTIVIDAD
            </Text>
          </Pressable>
        </>
      ) : (
        <>
          <View style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            marginBottom: 10,
          }}>
            <Text style={{ color: COLORS.muted, fontSize: 11, fontFamily: FONTS.bodyBold }}>
              CONCEPTOS
            </Text>
            <Text style={{ color: COLORS.muted, fontSize: 11, fontFamily: FONTS.bodyBold }}>
              ASOCIACIONES
            </Text>
          </View>

          <View
            onLayout={event => setBoardWidth(event.nativeEvent.layout.width)}
            style={{ position: 'relative' }}
          >
            <Svg
              pointerEvents="none"
              style={{
                position: 'absolute',
                width: '100%',
                height: leftItems.length * rowHeight,
                zIndex: 2,
              }}
            >
              {connections.map(connection => {
                const leftIndex = leftItems.findIndex(item => item.id === connection.leftId);
                const rightIndex = rightItems.findIndex(item => item.id === connection.rightId);

                if (leftIndex < 0 || rightIndex < 0) return null;

                return (
                  <Line
                    key={`${connection.leftId}-${connection.rightId}`}
                    x1={boardWidth * 0.43}
                    y1={leftIndex * rowHeight + rowHeight / 2}
                    x2={boardWidth * 0.57}
                    y2={rightIndex * rowHeight + rowHeight / 2}
                    stroke={COLORS.brightWine}
                    strokeWidth={3}
                    strokeLinecap="round"
                  />
                );
              })}

              {activeLine && (
                <Line
                  x1={boardWidth * 0.43}
                  y1={Math.floor(activeLine.startY / rowHeight) * rowHeight + rowHeight / 2}
                  x2={Math.max(0, Math.min(boardWidth, activeLine.x))}
                  y2={activeLine.y}
                  stroke={COLORS.text}
                  strokeWidth={3}
                  strokeLinecap="round"
                />
              )}
            </Svg>

            <View
              {...panResponder.panHandlers}
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                height: leftItems.length * rowHeight,
                zIndex: 5,
              }}
            />

            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <View style={{ width: '43%' }}>
                {leftItems.map(item => {
                  const connected = connections.some(connection => connection.leftId === item.id);

                  return (
                    <View key={item.id} style={{
                      height: rowHeight - 5,
                      marginBottom: 5,
                      justifyContent: 'center',
                      backgroundColor: connected ? COLORS.wine : COLORS.card,
                      borderWidth: 1,
                      borderColor: connected ? COLORS.brightWine : COLORS.border,
                      borderRadius: 11,
                      paddingHorizontal: 7,
                    }}>
                      <Text style={{
                        color: COLORS.text,
                        fontFamily: FONTS.bodyBold,
                        fontSize: 12,
                        textAlign: 'center',
                      }}>
                        {item.word}
                      </Text>
                    </View>
                  );
                })}
              </View>

              <View style={{ width: '43%' }}>
                {rightItems.map(item => {
                  const connected = connections.some(connection => connection.rightId === item.id);

                  return (
                    <View key={item.id} style={{
                      height: rowHeight - 5,
                      marginBottom: 5,
                      justifyContent: 'center',
                      backgroundColor: connected ? COLORS.wine : COLORS.card,
                      borderWidth: 1,
                      borderColor: connected ? COLORS.brightWine : COLORS.border,
                      borderRadius: 11,
                      paddingHorizontal: 7,
                    }}>
                      <Text style={{
                        color: COLORS.text,
                        fontFamily: FONTS.body,
                        fontSize: 11,
                        textAlign: 'center',
                      }}>
                        {item.association}
                      </Text>
                    </View>
                  );
                })}
              </View>
            </View>
          </View>

          <Text style={{
            color: COLORS.soft,
            fontSize: 11,
            fontFamily: FONTS.body,
            textAlign: 'center',
            marginTop: 10,
          }}>
            Mantén presionada una tarjeta y arrastra hacia su pareja.
          </Text>

          <Pressable
            onPress={() => setChecked(true)}
            style={{
              backgroundColor: COLORS.brightWine,
              borderRadius: 12,
              padding: 14,
              alignItems: 'center',
              marginTop: 16,
            }}
          >
            <Text style={{ color: COLORS.white, fontFamily: FONTS.bodyBold }}>
              COMPROBAR RESPUESTAS
            </Text>
          </Pressable>

          {checked && (
            <View style={{
              backgroundColor: COLORS.card,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: COLORS.border,
              padding: 13,
              marginTop: 12,
            }}>
              <Text style={{ color: COLORS.text, fontFamily: FONTS.bodyBold }}>
                Resultado: {correctCount} de {pairs.length} parejas correctas.
              </Text>
              <Text style={{ color: COLORS.muted, fontSize: 12, marginTop: 4 }}>
                {correctCount === pairs.length
                  ? '¡Excelente! Todas las asociaciones son correctas.'
                  : 'Puedes corregir las conexiones y comprobar nuevamente.'}
              </Text>
            </View>
          )}

          <View style={{ flexDirection: 'row', gap: 9, marginTop: 14 }}>
            <Pressable
              onPress={restartActivity}
              style={{
                flex: 1,
                padding: 12,
                borderRadius: 11,
                borderWidth: 1,
                borderColor: COLORS.brightWine,
                alignItems: 'center',
              }}
            >
              <Text style={{ color: COLORS.text, fontFamily: FONTS.bodyBold, fontSize: 11 }}>
                VOLVER A MEZCLAR
              </Text>
            </Pressable>

            <Pressable
              onPress={() => {
                setPlaying(false);
                setConnections([]);
                setChecked(false);
                setActiveLine(null);
              }}
              style={{
                flex: 1,
                padding: 12,
                borderRadius: 11,
                backgroundColor: COLORS.wine,
                alignItems: 'center',
              }}
            >
              <Text style={{ color: COLORS.text, fontFamily: FONTS.bodyBold, fontSize: 11 }}>
                EDITAR PAREJAS
              </Text>
            </Pressable>
          </View>
        </>
      )}
    </View>
  );
}

function createStyles(COLORS: StudyMethodColors) {
  return StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 38,
    paddingBottom: 125,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    marginBottom: 12,
    gap: 12,
    paddingVertical: 8,
    paddingHorizontal: 2,
  },
  backText: {
    color: COLORS.brightWine,
    fontFamily: FONTS.bodyBold,
    fontSize: 15,
    letterSpacing: 1.2,
  },
  heroHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 190,
    gap: 8,
    marginTop: -5,
    marginBottom: 4,
    paddingVertical: 3,
  },
  heroGlow: {
    position: 'absolute',
    width: 340,
    height: 340,
    left: -95,
    top: -35,
  },
  heroImageContainer: {
    width: '49%',
    height: 225,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'visible',
  },
  heroImage: {
    width: '100%',
    height: '100%',
  },
  heroText: {
    flex: 1,
    justifyContent: 'center',
    paddingLeft: 2,
  },
  heroAccent: {
    width: 54,
    height: 4,
    borderRadius: 3,
    backgroundColor: COLORS.brightWine,
    marginTop: 13,
  },
  eyebrow: {
    color: COLORS.text,
    fontFamily: FONTS.bodyBold,
    fontSize: 9,
    letterSpacing: 2.1,
    marginBottom: 11,
    textTransform: 'uppercase',
  },
  title: {
    color: COLORS.brightWine,
    fontFamily: FONTS.title,
    fontSize: 35,
    lineHeight: 39,
    letterSpacing: 0.3,
    marginBottom: 2,
  },
  description: {
    color: COLORS.muted,
    fontFamily: FONTS.body,
    fontSize: 13,
    lineHeight: 22,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderLeftWidth: 3,
    borderLeftColor: COLORS.brightWine,
    paddingVertical: 15,
    paddingHorizontal: 16,
    borderRadius: 13,
    marginBottom: 20,
  },
  section: {
    marginTop: 25,
  },
  sectionHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 12,
  },
  sectionIcon: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionTitle: {
    color: COLORS.text,
    fontFamily: FONTS.title,
    fontSize: 21,
    letterSpacing: 0.5,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 11,
    gap: 13,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 15,
    paddingVertical: 14,
    paddingHorizontal: 13,
  },
  stepNumber: {
    width: 32,
    height: 32,
    borderRadius: 11,
    backgroundColor: COLORS.wine,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNumberText: {
    color: COLORS.text,
    fontFamily: FONTS.bodyBold,
    fontSize: 13,
  },
  stepText: {
    flex: 1,
    color: COLORS.muted,
    fontFamily: FONTS.body,
    fontSize: 13,
    lineHeight: 21,
  },
  exampleCard: {
    backgroundColor: COLORS.card,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderLeftWidth: 3,
    borderLeftColor: COLORS.brightWine,
    padding: 18,
    marginTop: 20,
  },
  exampleLabel: {
    color: COLORS.brightWine,
    fontFamily: FONTS.bodyBold,
    fontSize: 11,
    letterSpacing: 1.4,
    marginBottom: 10,
  },
  exampleText: {
    color: COLORS.text,
    fontFamily: FONTS.body,
    fontSize: 13,
    lineHeight: 22,
  },
  activeRecallDescription: {
    color: COLORS.muted,
    fontFamily: FONTS.body,
    fontSize: 13,
    lineHeight: 20,
    marginBottom: 15,
  },
  activeRecallForm: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    padding: 15,
    gap: 9,
  },
  activeRecallLabel: {
    color: COLORS.muted,
    fontFamily: FONTS.bodyBold,
    fontSize: 10,
    letterSpacing: 1.1,
    marginTop: 5,
  },
  activeRecallInput: {
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    color: COLORS.text,
    fontFamily: FONTS.body,
    fontSize: 14,
    paddingHorizontal: 12,
    paddingVertical: 11,
    minHeight: 44,
  },
  activeRecallMultiline: {
    minHeight: 82,
    textAlignVertical: 'top',
  },
  activeRecallSaveButton: {
    minHeight: 46,
    borderRadius: 11,
    backgroundColor: COLORS.wine,
    borderWidth: 1,
    borderColor: COLORS.brightWine,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 5,
  },
  activeRecallSaveText: {
    color: COLORS.text,
    fontFamily: FONTS.bodyBold,
    fontSize: 11,
    letterSpacing: 0.7,
  },
  activeRecallMessage: {
    color: COLORS.muted,
    fontFamily: FONTS.body,
    fontSize: 12,
    lineHeight: 18,
  },
  activeRecallDivider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 17,
  },
  activeRecallSubtitle: {
    color: COLORS.text,
    fontFamily: FONTS.title,
    fontSize: 20,
    letterSpacing: 0.7,
    marginBottom: 8,
  },
  activeRecallEmpty: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 15,
    alignItems: 'center',
    padding: 22,
    gap: 9,
  },
  activeRecallEmptyTitle: {
    color: COLORS.text,
    fontFamily: FONTS.bodyBold,
    fontSize: 14,
    textAlign: 'center',
  },
  activeRecallEmptyText: {
    color: COLORS.muted,
    fontFamily: FONTS.body,
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
  },
  activeRecallProgress: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 10,
  },
  activeRecallProgressText: {
    color: COLORS.muted,
    fontFamily: FONTS.bodyBold,
    fontSize: 9,
    letterSpacing: 0.7,
  },
  activeRecallQuizCard: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    padding: 15,
    marginBottom: 20,
  },
  activeRecallTopic: {
    color: COLORS.brightWine,
    fontFamily: FONTS.bodyBold,
    fontSize: 11,
    letterSpacing: 1,
    marginBottom: 12,
    textTransform: 'uppercase',
  },
  activeRecallQuestion: {
    color: COLORS.text,
    fontFamily: FONTS.bodyBold,
    fontSize: 17,
    lineHeight: 25,
    marginBottom: 15,
  },
  activeRecallResponse: {
    minHeight: 105,
    marginBottom: 11,
  },
  activeRecallRevealButton: {
    minHeight: 44,
    borderRadius: 10,
    backgroundColor: COLORS.wine,
    borderWidth: 1,
    borderColor: COLORS.brightWine,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  activeRecallAnswerBox: {
    backgroundColor: COLORS.background,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 12,
    marginBottom: 15,
  },
  activeRecallAnswerText: {
    color: COLORS.text,
    fontFamily: FONTS.body,
    fontSize: 13,
    lineHeight: 20,
    marginTop: 6,
  },
  activeRecallCheckTitle: {
    color: COLORS.muted,
    fontFamily: FONTS.bodyBold,
    fontSize: 10,
    letterSpacing: 0.8,
    marginBottom: 9,
  },
  activeRecallGradeRow: {
    gap: 8,
  },
  activeRecallGradeButton: {
    minHeight: 43,
    borderRadius: 10,
    backgroundColor: COLORS.wine,
    borderWidth: 1,
    borderColor: COLORS.brightWine,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  activeRecallReviewButton: {
    backgroundColor: COLORS.card,
    borderColor: COLORS.border,
  },
  activeRecallNavigation: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 16,
    gap: 10,
  },
  activeRecallNavButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingVertical: 8,
    paddingHorizontal: 7,
  },
  activeRecallDisabledButton: {
    opacity: 0.3,
  },
  activeRecallNavText: {
    color: COLORS.muted,
    fontFamily: FONTS.bodyBold,
    fontSize: 10,
    letterSpacing: 0.5,
  },
  activeRecallQuestionList: {
    gap: 8,
  },
  activeRecallQuestionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 11,
    paddingRight: 10,
  },
  activeRecallQuestionItem: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
  },
  activeRecallSelectedItem: {
    backgroundColor: COLORS.card,
    borderRadius: 10,
  },
  activeRecallQuestionItemText: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  activeRecallListTopic: {
    color: COLORS.brightWine,
    fontFamily: FONTS.bodyBold,
    fontSize: 10,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  activeRecallListQuestion: {
    color: COLORS.text,
    fontFamily: FONTS.body,
    fontSize: 12,
    lineHeight: 17,
  },
  activeRecallDeleteButton: {
    padding: 8,
  },  activeRecallModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.78)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  activeRecallModalCard: {
    width: '100%',
    maxWidth: 390,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 20,
    padding: 22,
    alignItems: 'center',
  },
  activeRecallModalIcon: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 15,
  },
  activeRecallModalTitle: {
    color: COLORS.text,
    fontFamily: FONTS.title,
    fontSize: 23,
    textAlign: 'center',
    marginBottom: 9,
  },
  activeRecallModalText: {
    color: COLORS.muted,
    fontFamily: FONTS.body,
    fontSize: 13,
    lineHeight: 20,
    textAlign: 'center',
    marginBottom: 15,
  },
  activeRecallModalQuestion: {
    width: '100%',
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 11,
    padding: 12,
    marginBottom: 17,
  },
  activeRecallModalQuestionText: {
    color: COLORS.text,
    fontFamily: FONTS.body,
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
  },
  activeRecallModalConfirm: {
    width: '100%',
    minHeight: 45,
    borderRadius: 10,
    backgroundColor: COLORS.wine,
    borderWidth: 1,
    borderColor: COLORS.brightWine,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  activeRecallModalConfirmText: {
    color: COLORS.text,
    fontFamily: FONTS.bodyBold,
    fontSize: 11,
    letterSpacing: 0.8,
  },
  activeRecallModalCancel: {
    width: '100%',
    minHeight: 42,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeRecallModalCancelText: {
    color: COLORS.muted,
    fontFamily: FONTS.bodyBold,
    fontSize: 10,
    letterSpacing: 0.6,
  },
  videoFrame: {
    width: '100%',
    aspectRatio: 16 / 9,
    backgroundColor: '#000000',
    overflow: 'hidden',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
  },
  videoWebView: {
    flex: 1,
    backgroundColor: '#000000',
  },
  videoCard: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 17,
    padding: 14,
    overflow: 'hidden',
  },
  videoLink: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    marginTop: 0,
    paddingVertical: 14,
    paddingHorizontal: 13,
    borderRadius: 12,
    backgroundColor: COLORS.wine,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  videoLinkText: {
    color: COLORS.text,
    fontFamily: FONTS.bodyBold,
    fontSize: 10,
    letterSpacing: 0.9,
  },
  timerCard: {
    backgroundColor: COLORS.card,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 20,
    marginBottom: 5,
    alignItems: 'center',
  },
  timerHeader: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 22,
  },
  timerPhase: {
    color: COLORS.brightWine,
    fontFamily: FONTS.bodyBold,
    fontSize: 10,
    letterSpacing: 1.5,
  },  timerCircle: {
    width: 218,
    height: 218,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 18,
    marginBottom: 22,
    backgroundColor: COLORS.background,
    borderRadius: 109,
  },
  timerCircleContent: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    width: 190,
    height: 190,
  },
  timer: {
    color: COLORS.text,
    fontFamily: FONTS.title,
    fontSize: 57,
    fontVariant: ['tabular-nums'],
  },
  timerCaption: {
    color: COLORS.soft,
    fontFamily: FONTS.bodyBold,
    fontSize: 9,
    letterSpacing: 1.4,
    marginTop: 2,
  },
  cycleContainer: {
    width: '100%',
    marginBottom: 17,
  },
  cycleHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  cycleLabel: {
    color: COLORS.muted,
    fontFamily: FONTS.bodyBold,
    fontSize: 9,
    letterSpacing: 1.1,
  },
  cornellPaper: {
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 5,
    paddingHorizontal: 19,
    paddingTop: 19,
    paddingBottom: 16,
    marginBottom: 24,
  },
  cornellPaperHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 13,
  },
  cornellBrand: {
    color: COLORS.muted,
    fontFamily: FONTS.bodyBold,
    fontSize: 9,
    letterSpacing: 1,
  },
  cornellPageNumber: {
    color: COLORS.soft,
    fontFamily: FONTS.body,
    fontSize: 10,
  },
  cornellDivider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginBottom: 17,
  },
  cornellPaperTitle: {
    color: COLORS.text,
    fontFamily: FONTS.title,
    fontSize: 27,
    letterSpacing: 1,
    marginBottom: 19,
  },
  cornellPaperLabel: {
    color: COLORS.brightWine,
    fontFamily: FONTS.bodyBold,
    fontSize: 10,
    letterSpacing: 1,
  },
  cornellTopicLine: {
    color: COLORS.text,
    fontFamily: FONTS.body,
    fontSize: 13,
    minHeight: 39,
    paddingHorizontal: 0,
    paddingVertical: 7,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    marginBottom: 21,
  },
  cornellPaperColumns: {
    flexDirection: 'row',
    minHeight: 235,
    marginBottom: 19,
  },
  cornellPaperKeywords: {
    width: '36%',
    paddingRight: 11,
    borderRightWidth: 1,
    borderRightColor: COLORS.border,
  },
  cornellPaperNotes: {
    flex: 1,
    paddingLeft: 13,
  },
  cornellPaperHint: {
    color: COLORS.muted,
    fontFamily: FONTS.body,
    fontSize: 9,
    lineHeight: 14,
    marginTop: 5,
    marginBottom: 7,
  },
  cornellBulletInputRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    width: '100%',
  },

  cornellPermanentBullet: {
    color: COLORS.text,
    fontFamily: FONTS.body,
    fontSize: 11,
    lineHeight: 24,
    marginRight: 5,
    marginTop: 0,
  },
  cornellRuledInput: {
    color: COLORS.text,
    fontFamily: FONTS.body,
    fontSize: 11,
    lineHeight: 24,
    padding: 0,
    minHeight: 190,
    textAlignVertical: 'top',
    backgroundColor: 'transparent',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  cornellSummaryLine: {
    color: COLORS.text,
    fontFamily: FONTS.body,
    fontSize: 11,
    lineHeight: 24,
    minHeight: 85,
    padding: 0,
    marginTop: 0,
    marginBottom: 16,
    textAlignVertical: 'top',
    backgroundColor: 'transparent',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  cornellPaperFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  cornellPaperSave: {
    minHeight: 39,
    paddingHorizontal: 15,
    backgroundColor: COLORS.wine,
    borderRadius: 9,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  cornellPaperSaveDisabled: {
    opacity: 0.45,
  },
  cornellPaperSaveText: {
    color: COLORS.text,
    fontFamily: FONTS.bodyBold,
    fontSize: 10,
    letterSpacing: 0.5,
  },
  cornellPaperMessage: {
    color: COLORS.muted,
    fontFamily: FONTS.body,
    fontSize: 10,
    textAlign: 'right',
    marginTop: 10,

    letterSpacing: 1.1,
  },
  cornellLibrary: {
    marginTop: 2,
    marginBottom: 25,
  },
  cornellLibraryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
    gap: 10,
  },
  cornellLibraryTitle: {
    color: COLORS.text,
    fontFamily: FONTS.title,
    fontSize: 23,
    letterSpacing: 0.8,
  },
  cornellLibrarySubtitle: {
    color: COLORS.muted,
    fontFamily: FONTS.body,
    fontSize: 11,
    marginTop: 2,
  },
  cornellNewButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.wine,
    borderRadius: 8,
    paddingHorizontal: 11,
    minHeight: 36,
  },
  cornellNewButtonText: {
    color: COLORS.text,
    fontFamily: FONTS.bodyBold,
    fontSize: 9,
    letterSpacing: 0.4,
  },
  cornellEmptyLibrary: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 25,
    paddingHorizontal: 15,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
  },
  cornellEmptyText: {
    color: COLORS.text,
    fontFamily: FONTS.bodyBold,
    fontSize: 12,
    marginTop: 10,
  },
  cornellEmptyHint: {
    color: COLORS.muted,
    fontFamily: FONTS.body,
    fontSize: 10,
    marginTop: 5,
    textAlign: 'center',
  },
  cornellSavedList: {
    gap: 9,
  },
  cornellSavedCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingLeft: 14,
    paddingRight: 9,
    paddingVertical: 12,
    minHeight: 76,
  },
  cornellSavedCardActive: {
    borderColor: COLORS.brightWine,
    backgroundColor: COLORS.card,
  },
  cornellSavedInfo: {
    flex: 1,
    paddingRight: 10,
  },
  cornellSavedNumber: {
    color: COLORS.brightWine,
    fontFamily: FONTS.bodyBold,
    fontSize: 9,
    letterSpacing: 0.8,
    marginBottom: 4,
  },
  cornellSavedTopic: {
    color: COLORS.text,
    fontFamily: FONTS.bodyBold,
    fontSize: 12,
  },
  cornellSavedDate: {
    color: COLORS.soft,
    fontFamily: FONTS.body,
    fontSize: 10,
    marginTop: 4,
  },
  cornellDeleteButton: {
    width: 34,
    height: 34,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.wine,
    alignItems: 'center',
    justifyContent: 'center',
  },  feynmanContainer: {
    marginBottom: 20,
  },
  feynmanPaper: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    padding: 18,
    marginBottom: 23,
  },
  feynmanPaperHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 13,
  },
  feynmanBrand: {
    color: COLORS.muted,
    fontFamily: FONTS.bodyBold,
    fontSize: 9,
    letterSpacing: 1,
  },
  feynmanPaperSubtitle: {
    color: COLORS.soft,
    fontFamily: FONTS.body,
    fontSize: 8,
    letterSpacing: 1.2,
    marginTop: 4,
  },
  feynmanHeaderIcon: {
    width: 39,
    height: 39,
    borderRadius: 12,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  feynmanDivider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginBottom: 17,
  },
  feynmanPaperTitle: {
    color: COLORS.text,
    fontFamily: FONTS.title,
    fontSize: 27,
    letterSpacing: 1,
    marginBottom: 5,
  },
  feynmanIntro: {
    color: COLORS.muted,
    fontFamily: FONTS.body,
    fontSize: 11,
    lineHeight: 17,
    marginBottom: 22,
  },
  feynmanSection: {
    marginBottom: 21,
  },
  feynmanSectionHeading: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  feynmanStepNumber: {
    color: COLORS.brightWine,
    fontFamily: FONTS.title,
    fontSize: 21,
    marginRight: 11,
    marginTop: -3,
  },
  feynmanSectionText: {
    flex: 1,
  },
  feynmanLabel: {
    color: COLORS.text,
    fontFamily: FONTS.bodyBold,
    fontSize: 10,
    letterSpacing: 0.8,
  },
  feynmanHint: {
    color: COLORS.muted,
    fontFamily: FONTS.body,
    fontSize: 10,
    lineHeight: 15,
    marginTop: 4,
  },
  feynmanTopicInput: {
    color: COLORS.text,
    fontFamily: FONTS.body,
    fontSize: 13,
    minHeight: 42,
    paddingHorizontal: 10,
    paddingVertical: 8,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
  },
  feynmanTextArea: {
    color: COLORS.text,
    fontFamily: FONTS.body,
    fontSize: 12,
    lineHeight: 21,
    minHeight: 125,
    padding: 11,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 9,
    textAlignVertical: 'top',
  },
  feynmanFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  feynmanFooterNote: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  feynmanFooterHint: {
    color: COLORS.muted,
    fontFamily: FONTS.body,
    fontSize: 9,
    flexShrink: 1,
  },
  feynmanSaveButton: {
    minHeight: 40,
    paddingHorizontal: 15,
    backgroundColor: COLORS.wine,
    borderRadius: 9,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  feynmanDisabled: {
    opacity: 0.45,
  },
  feynmanSaveText: {
    color: COLORS.text,
    fontFamily: FONTS.bodyBold,
    fontSize: 10,
    letterSpacing: 0.5,
  },
  feynmanMessage: {
    color: COLORS.muted,
    fontFamily: FONTS.body,
    fontSize: 10,
    textAlign: 'right',
    marginTop: 10,
  },
  feynmanLibrary: {
    marginBottom: 22,
  },
  feynmanLibraryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
    marginBottom: 14,
  },
  feynmanLibraryTitle: {
    color: COLORS.text,
    fontFamily: FONTS.title,
    fontSize: 22,
    letterSpacing: 0.7,
  },
  feynmanLibrarySubtitle: {
    color: COLORS.muted,
    fontFamily: FONTS.body,
    fontSize: 11,
    marginTop: 2,
  },
  feynmanNewButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.wine,
    borderRadius: 8,
    paddingHorizontal: 12,
    minHeight: 36,
  },
  feynmanNewButtonText: {
    color: COLORS.text,
    fontFamily: FONTS.bodyBold,
    fontSize: 9,
    letterSpacing: 0.4,
  },
  feynmanEmptyLibrary: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 25,
    paddingHorizontal: 15,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
  },
  feynmanEmptyText: {
    color: COLORS.text,
    fontFamily: FONTS.bodyBold,
    fontSize: 12,
    marginTop: 10,
    textAlign: 'center',
  },
  feynmanEmptyHint: {
    color: COLORS.muted,
    fontFamily: FONTS.body,
    fontSize: 10,
    lineHeight: 15,
    marginTop: 5,
    textAlign: 'center',
  },
  feynmanSavedList: {
    gap: 9,
  },
  feynmanSavedCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingLeft: 14,
    paddingRight: 9,
    paddingVertical: 12,
    minHeight: 76,
  },
  feynmanSavedCardActive: {
    borderColor: COLORS.brightWine,
    backgroundColor: COLORS.card,
  },
  feynmanSavedInfo: {
    flex: 1,
    paddingRight: 10,
  },
  feynmanSavedNumber: {
    color: COLORS.brightWine,
    fontFamily: FONTS.bodyBold,
    fontSize: 9,
    letterSpacing: 0.8,
    marginBottom: 4,
  },
  feynmanSavedTopic: {
    color: COLORS.text,
    fontFamily: FONTS.bodyBold,
    fontSize: 12,
  },
  feynmanSavedDate: {
    color: COLORS.soft,
    fontFamily: FONTS.body,
    fontSize: 10,
    marginTop: 4,
  },
  feynmanDeleteButton: {
    width: 34,
    height: 34,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.wine,
    alignItems: 'center',
    justifyContent: 'center',
  },  deleteModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(8, 2, 5, 0.82)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 25,
  },
  deleteModalCard: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    paddingHorizontal: 22,
    paddingTop: 25,
    paddingBottom: 21,
    alignItems: 'center',
  },
  deleteModalIcon: {
    width: 54,
    height: 54,
    borderRadius: 17,
    backgroundColor: COLORS.wine,
    borderWidth: 1,
    borderColor: COLORS.wine,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 17,
  },
  deleteModalEyebrow: {
    color: COLORS.brightWine,
    fontFamily: FONTS.bodyBold,
    fontSize: 9,
    letterSpacing: 1.8,
    marginBottom: 9,
  },
  deleteModalTitle: {
    color: COLORS.text,
    fontFamily: FONTS.title,
    fontSize: 25,
    textAlign: 'center',
    letterSpacing: 0.4,
  },
  deleteModalDescription: {
    color: COLORS.muted,
    fontFamily: FONTS.body,
    fontSize: 12,
    lineHeight: 19,
    textAlign: 'center',
    marginTop: 11,
    marginBottom: 23,
  },
  deleteModalSheetName: {
    color: COLORS.text,
    fontFamily: FONTS.bodyBold,
  },
  deleteModalActions: {
    flexDirection: 'row',
    width: '100%',
    gap: 10,
  },
  deleteCancelButton: {
    flex: 1,
    minHeight: 43,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteCancelText: {
    color: COLORS.muted,
    fontFamily: FONTS.bodyBold,
    fontSize: 10,
    letterSpacing: 0.7,
  },
  deleteConfirmButton: {
    flex: 1,
    minHeight: 43,
    borderRadius: 8,
    backgroundColor: COLORS.wine,
    borderWidth: 1,
    borderColor: COLORS.brightWine,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  deleteConfirmText: {
    color: COLORS.text,
    fontFamily: FONTS.bodyBold,
    fontSize: 10,
    letterSpacing: 0.7,
  },
  cycleCount: {
    color: COLORS.brightWine,
    fontFamily: FONTS.bodyBold,
    fontSize: 10,
  },
  cycleDots: {
    flexDirection: 'row',
    gap: 7,
  },
  cycleDot: {
    flex: 1,
    height: 6,
    borderRadius: 5,
    backgroundColor: COLORS.border,
  },
  cycleDotActive: {
    backgroundColor: COLORS.brightWine,
  },
  sessionsInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginBottom: 8,
  },
  sessionsText: {
    color: COLORS.muted,
    fontFamily: FONTS.body,
    fontSize: 11,
  },
  timerActions: {
    flexDirection: 'row',
    width: '100%',
    gap: 10,
    marginTop: 8,
  },
  primaryButton: {
    flex: 1,
    minHeight: 44,
    backgroundColor: COLORS.wine,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryButtonText: {
    color: COLORS.text,
    fontFamily: FONTS.bodyBold,
    fontSize: 11,
  },
  resetButton: {
    flex: 1,
    minHeight: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  resetButtonText: {
    color: COLORS.text,
    fontFamily: FONTS.bodyBold,
    fontSize: 11,
  },
  timerHint: {
    color: COLORS.soft,
    fontFamily: FONTS.body,
    fontSize: 11,
    textAlign: 'center',
    lineHeight: 17,
    marginTop: 14,
  },
  errorText: {
    color: COLORS.muted,
    fontFamily: FONTS.body,
    fontSize: 14,
    marginTop: 20,
  },
  });
}






