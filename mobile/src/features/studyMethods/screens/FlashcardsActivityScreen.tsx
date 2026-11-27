import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Modal,
  PanResponder,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';


import { FONTS } from '../../../core/theme/fonts';
import { useAppTheme } from '../../../core/theme/ThemeProvider';
import type { ThemeColors } from '../../../core/theme/colorUtils';
import BottomNavigation from '../../home/components/BottomNavigation';

type FlashcardsPalette = {
  background: string;
  card: string;
  wine: string;
  brightWine: string;
  text: string;
  muted: string;
  soft: string;
  border: string;
};

type Props = {
  navigation?: NativeStackNavigationProp<any>;
  embedded?: boolean;
  palette?: FlashcardsPalette;
};

type Flashcard = {
  id: string;
  topic: string;
  question: string;
  answer: string;
  needsReview: boolean;
};

const STORAGE_KEY = '@notiu/flashcards/cards';



export default function FlashcardsActivityScreen({ navigation, embedded = false, palette }: Props) {
  const { colors } = useAppTheme();

  const COLORS = {
    background: palette?.background ?? colors.background,
    card: palette?.card ?? colors.surfaceDark,
    cardLight: palette?.background ?? colors.surface,
    wine: palette?.wine ?? colors.primaryDark,
    brightWine: palette?.brightWine ?? colors.primary,
    text: palette?.text ?? colors.text,
    muted: palette?.muted ?? colors.muted,
    soft: palette?.soft ?? colors.soft,
    border: palette?.border ?? colors.border,
    danger: colors.danger,
  };

  const styles = useMemo(() => createStyles(colors, palette), [colors, palette]);
  const [cards, setCards] = useState<Flashcard[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showReviewOnly, setShowReviewOnly] = useState(false);
  const [isFlipped, setIsFlipped] = useState(false);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [isCardMenuVisible, setIsCardMenuVisible] = useState(false);
  const [isDeleteConfirmVisible, setIsDeleteConfirmVisible] = useState(false);
  const [editingCardId, setEditingCardId] = useState<string | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [topic, setTopic] = useState('');
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [isLoaded, setIsLoaded] = useState(false);

  const flipValue = useRef(new Animated.Value(0)).current;
  const translateX = useRef(new Animated.Value(0)).current;
  const indexRef = useRef(0);
  const cardsRef = useRef<Flashcard[]>([]);
  const reviewRef = useRef(false);

  const visibleCards = useMemo(
    () => showReviewOnly ? cards.filter(card => card.needsReview) : cards,
    [cards, showReviewOnly],
  );

  const currentCard = visibleCards[currentIndex];

  useEffect(() => {
    cardsRef.current = cards;
  }, [cards]);

  useEffect(() => {
    reviewRef.current = showReviewOnly;
    setCurrentIndex(0);
    setIsFlipped(false);
    flipValue.setValue(0);
  }, [showReviewOnly, flipValue]);

  useEffect(() => {
    indexRef.current = currentIndex;
  }, [currentIndex]);

  useEffect(() => {
    const loadCards = async () => {
      try {
        const saved = await AsyncStorage.getItem(STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed)) setCards(parsed);
        }
      } catch (error) {
        console.warn('No se pudieron cargar las flashcards:', error);
      } finally {
        setIsLoaded(true);
      }
    };

    loadCards();
  }, []);

  useEffect(() => {
    if (!isLoaded) return;

    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(cards)).catch(error => {
      console.warn('No se pudieron guardar las flashcards:', error);
    });
  }, [cards, isLoaded]);

  const resetCard = () => {
    flipValue.stopAnimation();
    flipValue.setValue(0);
    setIsFlipped(false);
  };

  const flipCard = () => {
    const nextFlipped = !isFlipped;
    setIsFlipped(nextFlipped);

    Animated.timing(flipValue, {
      toValue: nextFlipped ? 1 : 0,
      duration: 280,
      useNativeDriver: true,
    }).start();
  };

  const goToCard = (direction: number) => {
    if (visibleCards.length < 2) return;

    const nextIndex = Math.max(
      0,
      Math.min(visibleCards.length - 1, currentIndex + direction),
    );

    if (nextIndex === currentIndex) return;

    setCurrentIndex(nextIndex);
    indexRef.current = nextIndex;
    resetCard();
  };

  const panResponder = useMemo(
    () => PanResponder.create({
      onMoveShouldSetPanResponder: (_, gesture) =>
        Math.abs(gesture.dx) > 12 && Math.abs(gesture.dx) > Math.abs(gesture.dy),
      onPanResponderMove: (_, gesture) => {
        translateX.setValue(gesture.dx);
      },
      onPanResponderRelease: (_, gesture) => {
        if (gesture.dx < -65 && indexRef.current < (
          reviewRef.current
            ? cardsRef.current.filter(card => card.needsReview).length - 1
            : cardsRef.current.length - 1
        )) {
          Animated.timing(translateX, {
            toValue: -420,
            duration: 150,
            useNativeDriver: true,
          }).start(() => {
            const next = indexRef.current + 1;
            indexRef.current = next;
            setCurrentIndex(next);
            resetCard();
            translateX.setValue(0);
          });
        } else if (gesture.dx > 65 && indexRef.current > 0) {
          Animated.timing(translateX, {
            toValue: 420,
            duration: 150,
            useNativeDriver: true,
          }).start(() => {
            const next = indexRef.current - 1;
            indexRef.current = next;
            setCurrentIndex(next);
            resetCard();
            translateX.setValue(0);
          });
        } else {
          Animated.spring(translateX, {
            toValue: 0,
            useNativeDriver: true,
            speed: 20,
            bounciness: 5,
          }).start();
        }
      },
      onPanResponderTerminate: () => {
        Animated.spring(translateX, {
          toValue: 0,
          useNativeDriver: true,
        }).start();
      },
    }),
    [translateX, flipValue],
  );

  const saveCard = () => {
    if (!question.trim() || !answer.trim()) return;

    if (editingCardId) {
      setCards(previous =>
        previous.map(card =>
          card.id === editingCardId
            ? {
                ...card,
                topic: topic.trim() || 'GENERAL',
                question: question.trim(),
                answer: answer.trim(),
              }
            : card,
        ),
      );
    } else {
      const newCard: Flashcard = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        topic: topic.trim() || 'GENERAL',
        question: question.trim(),
        answer: answer.trim(),
        needsReview: false,
      };

      setCards(previous => [...previous, newCard]);
      setShowReviewOnly(false);
      setCurrentIndex(cards.length);
      indexRef.current = cards.length;
    }

    setTopic('');
    setQuestion('');
    setAnswer('');
    setEditingCardId(null);
    setIsModalVisible(false);
    resetCard();
  };

  const openEditCard = () => {
    if (!currentCard) return;

    setTopic(currentCard.topic === 'GENERAL' ? '' : currentCard.topic);
    setQuestion(currentCard.question);
    setAnswer(currentCard.answer);
    setEditingCardId(currentCard.id);
    setIsCardMenuVisible(false);
    setIsModalVisible(true);
  };

  const askDeleteCard = () => {
    if (!currentCard) return;

    setPendingDeleteId(currentCard.id);
    setIsCardMenuVisible(false);
    setIsDeleteConfirmVisible(true);
  };

  const confirmDeleteCard = () => {
    if (!pendingDeleteId) return;

    const nextCards = cards.filter(card => card.id !== pendingDeleteId);
    const nextVisibleCards = showReviewOnly
      ? nextCards.filter(card => card.needsReview)
      : nextCards;
    const nextIndex = Math.min(
      currentIndex,
      Math.max(nextVisibleCards.length - 1, 0),
    );

    setCards(nextCards);
    setCurrentIndex(nextIndex);
    indexRef.current = nextIndex;
    setPendingDeleteId(null);
    setIsDeleteConfirmVisible(false);
    resetCard();
    translateX.setValue(0);
  };

  const toggleReview = () => {
    if (!currentCard) return;

    setCards(previous => previous.map(card =>
      card.id === currentCard.id
        ? { ...card, needsReview: !card.needsReview }
        : card,
    ));
  };

  const frontRotate = flipValue.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '180deg'],
  });

  const backRotate = flipValue.interpolate({
    inputRange: [0, 1],
    outputRange: ['180deg', '360deg'],
  });

  const frontOpacity = flipValue.interpolate({
    inputRange: [0, 0.49, 0.5, 1],
    outputRange: [1, 1, 0, 0],
  });

  const backOpacity = flipValue.interpolate({
    inputRange: [0, 0.49, 0.5, 1],
    outputRange: [0, 0, 1, 1],
  });

  const reviewCount = cards.filter(card => card.needsReview).length;

  const screenContent = (
    <>

        {!embedded && (
          <Pressable style={styles.backButton} onPress={() => navigation?.goBack()}>
            <Text style={styles.backArrow}>‹</Text>
            <Text style={styles.backText}>VOLVER</Text>
          </Pressable>
        )}

        {!embedded && (
          <View style={styles.heading}>
            <Text style={styles.eyebrow}>NOTIU · MÉTODOS DE ESTUDIO</Text>
            <Text style={styles.title}>MIS <Text style={styles.titleAccent}>FLASHCARDS</Text></Text>
            <Text style={styles.subtitle}>Recuerda, descubre y refuerza lo que sabes.</Text>
          </View>
        )}

        <View style={styles.summaryCard}>
          <View>
            <Text style={styles.summaryLabel}>MI MAZO</Text>
            <Text style={styles.summaryNumber}>{cards.length} tarjetas</Text>
          </View>
          <View style={styles.summaryDivider} />
          <View>
            <Text style={styles.summaryLabel}>POR REPASAR</Text>
            <Text style={styles.summaryNumber}>{reviewCount}</Text>
          </View>
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>ZONA DE ESTUDIO</Text>
          <Text style={styles.counter}>
            {visibleCards.length > 0 ? `${currentIndex + 1} / ${visibleCards.length}` : '0 / 0'}
          </Text>
        </View>

        <View style={styles.filterRow}>
          <Pressable
            style={[styles.filterButton, !showReviewOnly && styles.filterActive]}
            onPress={() => setShowReviewOnly(false)}
          >
            <Text style={[styles.filterText, !showReviewOnly && styles.filterTextActive]}>
              TODAS
            </Text>
          </Pressable>
          <Pressable
            style={[styles.filterButton, showReviewOnly && styles.filterActive]}
            onPress={() => setShowReviewOnly(true)}
          >
            <Text style={[styles.filterText, showReviewOnly && styles.filterTextActive]}>
              POR REPASAR
            </Text>
          </Pressable>
        </View>

        {currentCard ? (
          <>
            <View style={styles.deckHint}>
              <Text style={styles.deckHintText}>
                DESLIZA PARA CAMBIAR · TOCA LA TARJETA PARA GIRAR
              </Text>
            </View>

            <View style={styles.cardArea} {...panResponder.panHandlers}>
              <Animated.View
                style={[
                  styles.cardMotion,
                  { transform: [{ translateX }] },
                ]}
              >
                <Pressable
      onPress={flipCard}
      onLongPress={() => setIsCardMenuVisible(true)}
      delayLongPress={450}
      style={styles.cardPressable}
    >
                  <Animated.View
                    style={[
                      styles.flashcard,
                      styles.frontFace,
                      {
                        opacity: frontOpacity,
                        transform: [{ perspective: 1000 }, { rotateY: frontRotate }],
                      },
                    ]}
                  >
                    <View style={styles.cardTop}>
                      <Text style={styles.cardBrand}>NOTIU · {currentCard.topic.toUpperCase()}</Text>
                      <Text style={styles.cardSide}>PREGUNTA</Text>
                    </View>
                    <View style={styles.cardCenter}>
                      <Text style={styles.cardLabel}>¿QUÉ RECUERDAS?</Text>
                      <Text style={styles.cardMainText}>{currentCard.question}</Text>
                    </View>
                    <View style={styles.cardBottom}>
                      <Text style={styles.cardTap}>TOCA PARA REVELAR</Text>
                      <Text style={styles.cardMark}>✦</Text>
                    </View>
                  </Animated.View>

                  <Animated.View
                    style={[
                      styles.flashcard,
                      styles.backFace,
                      {
                        opacity: backOpacity,
                        transform: [{ perspective: 1000 }, { rotateY: backRotate }],
                      },
                    ]}
                  >
                    <View style={styles.cardTop}>
                      <Text style={styles.cardBrand}>NOTIU · {currentCard.topic.toUpperCase()}</Text>
                      <Text style={styles.cardSide}>RESPUESTA</Text>
                    </View>
                    <View style={styles.cardCenter}>
                      <Text style={styles.cardLabel}>ASÍ SE RECUERDA</Text>
                      <Text style={styles.cardMainText}>{currentCard.answer}</Text>
                    </View>
                    <View style={styles.cardBottom}>
                      <Text style={styles.cardTap}>TOCA PARA VOLVER</Text>
                      <Text style={styles.cardMark}>✦</Text>
                    </View>
                  </Animated.View>
                </Pressable>
              </Animated.View>
            </View>

            <Pressable
              style={[styles.reviewButton, currentCard.needsReview && styles.reviewButtonActive]}
              onPress={toggleReview}
            >
              <Text style={styles.reviewButtonIcon}>
                {currentCard.needsReview ? '★' : '☆'}
              </Text>
              <Text style={styles.reviewButtonText}>
                {currentCard.needsReview ? 'QUITAR DE POR REPASAR' : 'MARCAR PARA REPASAR'}
              </Text>
            </Pressable>

            <View style={styles.navigationRow}>
              <Pressable
                style={[styles.navButton, currentIndex === 0 && styles.navDisabled]}
                disabled={currentIndex === 0}
                onPress={() => goToCard(-1)}
              >
                <Text style={styles.navButtonText}>‹ ANTERIOR</Text>
              </Pressable>
              <Pressable
                style={[styles.navButton, currentIndex >= visibleCards.length - 1 && styles.navDisabled]}
                disabled={currentIndex >= visibleCards.length - 1}
                onPress={() => goToCard(1)}
              >
                <Text style={styles.navButtonText}>SIGUIENTE ›</Text>
              </Pressable>
            </View>
          </>
        ) : (
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>✧</Text>
            <Text style={styles.emptyTitle}>
              {showReviewOnly ? '¡Todo al día!' : 'Tu mazo está esperando'}
            </Text>
            <Text style={styles.emptyDescription}>
              {showReviewOnly
                ? 'No tienes tarjetas marcadas para repasar.'
                : 'Crea tu primera tarjeta y empieza a practicar lo que sabes.'}
            </Text>
          </View>
        )}

        <Pressable
          style={styles.addButton}
          onPress={() => setIsModalVisible(true)}
        >
          <Text style={styles.addButtonPlus}>+</Text>
          <Text style={styles.addButtonText}>CREAR TARJETA</Text>
        </Pressable>

        <Text style={styles.footerNote}>
          Aprende a tu ritmo. Cada tarjeta es una oportunidad para recordar.
        </Text>
      
    </>
  );
  return (
    <View style={styles.container}>
      {embedded ? (
        <View style={styles.embeddedContent}>
          {screenContent}
        </View>
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.content}
        >
          {screenContent}
        </ScrollView>
      )}

      <Modal
        visible={isModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setIsModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalEyebrow}>MI MAZO PERSONAL</Text>
                <Text style={styles.modalTitle}>{editingCardId ? "Editar tarjeta" : "Nueva tarjeta"}</Text>
              </View>
              <Pressable
                style={styles.closeButton}
                onPress={() => setIsModalVisible(false)}
              >
                <Text style={styles.closeButtonText}>×</Text>
              </Pressable>
            </View>

            <Text style={styles.inputLabel}>TEMA O MATERIA</Text>
            <TextInput
              value={topic}
              onChangeText={setTopic}
              placeholder="Ej. Biología"
              placeholderTextColor={COLORS.soft}
              style={styles.input}
              maxLength={45}
            />

            <Text style={styles.inputLabel}>FRENTE · PREGUNTA O CONCEPTO</Text>
            <TextInput
              value={question}
              onChangeText={setQuestion}
              placeholder="¿Qué quieres recordar?"
              placeholderTextColor={COLORS.soft}
              style={[styles.input, styles.multilineInput]}
              multiline
              textAlignVertical="top"
              maxLength={180}
            />

            <Text style={styles.inputLabel}>REVERSO · RESPUESTA</Text>
            <TextInput
              value={answer}
              onChangeText={setAnswer}
              placeholder="Escribe una respuesta breve..."
              placeholderTextColor={COLORS.soft}
              style={[styles.input, styles.multilineInput]}
              multiline
              textAlignVertical="top"
              maxLength={240}
            />

            <Pressable
              style={[
                styles.saveButton,
                (!question.trim() || !answer.trim()) && styles.saveButtonDisabled,
              ]}
              disabled={!question.trim() || !answer.trim()}
              onPress={saveCard}
            >
              <Text style={styles.saveButtonText}>{editingCardId ? "GUARDAR CAMBIOS" : "GUARDAR TARJETA"}</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
      <Modal
        visible={isCardMenuVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setIsCardMenuVisible(false)}
      >
        <Pressable
          style={styles.actionOverlay}
          onPress={() => setIsCardMenuVisible(false)}
        >
          <Pressable style={styles.actionCard} onPress={() => {}}>
            <Text style={styles.actionEyebrow}>NOTIU · MI MAZO</Text>
            <Text style={styles.actionTitle}>¿Qué deseas hacer?</Text>

            <Pressable style={styles.actionButton} onPress={openEditCard}>
              <Text style={styles.actionIcon}>✎</Text>
              <View style={styles.actionTextContainer}>
                <Text style={styles.actionButtonTitle}>EDITAR TARJETA</Text>
                <Text style={styles.actionDescription}>
                  Modifica el tema, la pregunta o la respuesta
                </Text>
              </View>
            </Pressable>

            <Pressable
              style={[styles.actionButton, styles.deleteActionButton]}
              onPress={askDeleteCard}
            >
              <Text style={styles.actionIcon}>×</Text>
              <View style={styles.actionTextContainer}>
                <Text style={styles.actionButtonTitle}>ELIMINAR TARJETA</Text>
                <Text style={styles.actionDescription}>
                  Quita esta tarjeta de tu mazo
                </Text>
              </View>
            </Pressable>

            <Pressable
              style={styles.actionCancel}
              onPress={() => setIsCardMenuVisible(false)}
            >
              <Text style={styles.actionCancelText}>CANCELAR</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>

      <Modal
        visible={isDeleteConfirmVisible}
        transparent
        animationType="fade"
        onRequestClose={() => {
          setIsDeleteConfirmVisible(false);
          setPendingDeleteId(null);
        }}
      >
        <View style={styles.actionOverlay}>
          <View style={styles.actionCard}>
            <Text style={styles.actionEyebrow}>NOTIU · CONFIRMACIÓN</Text>
            <Text style={styles.actionTitle}>¿Eliminar tarjeta?</Text>
            <Text style={styles.deleteDescription}>
              Esta tarjeta se quitará de tu mazo. Esta acción no se puede deshacer.
            </Text>

            <Pressable
              style={styles.confirmDeleteButton}
              onPress={confirmDeleteCard}
            >
              <Text style={styles.confirmDeleteText}>SÍ, ELIMINAR</Text>
            </Pressable>

            <Pressable
              style={styles.actionCancel}
              onPress={() => {
                setIsDeleteConfirmVisible(false);
                setPendingDeleteId(null);
              }}
            >
              <Text style={styles.actionCancelText}>CONSERVAR TARJETA</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {!embedded && (
        <BottomNavigation
          activeScreen="StudyMethods"
          onHome={() => navigation?.navigate('Home')}
          onSubjects={() => navigation?.navigate('Subjects')}
          onTasks={() => navigation?.navigate('Tasks')}
        />
      )}
    </View>
  );
}

function createStyles(colors: ThemeColors, palette?: FlashcardsPalette) {
  const COLORS = {
    background: palette?.background ?? colors.background,
    card: palette?.card ?? colors.surfaceDark,
    cardLight: palette?.background ?? colors.surface,
    wine: palette?.wine ?? colors.primaryDark,
    brightWine: palette?.brightWine ?? colors.primary,
    text: palette?.text ?? colors.text,
    muted: palette?.muted ?? colors.muted,
    soft: palette?.soft ?? colors.soft,
    border: palette?.border ?? colors.border,
    danger: colors.danger,
  };

  return StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  embeddedContent: {
    width: '100%',
    paddingHorizontal: 0,
    paddingTop: 12,
    paddingBottom: 8,
  },
  content: {
    paddingHorizontal: 22,
    paddingTop: 58,
    paddingBottom: 28,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    marginBottom: 24,
  },
  backArrow: {
    color: COLORS.text,
    fontSize: 31,
    lineHeight: 32,
    marginRight: 8,
  },
  backText: {
    color: COLORS.muted,
    fontFamily: FONTS.bodyBold,
    fontSize: 11,
    letterSpacing: 1.4,
  },
  heading: {
    marginBottom: 22,
  },
  eyebrow: {
    color: COLORS.muted,
    fontFamily: FONTS.bodyBold,
    fontSize: 10,
    letterSpacing: 1.5,
    marginBottom: 8,
  },
  title: {
    color: COLORS.text,
    fontFamily: FONTS.title,
    fontSize: 35,
    letterSpacing: 0.6,
  },
  titleAccent: {
    color: COLORS.brightWine,
  },
  subtitle: {
    color: COLORS.muted,
    fontFamily: FONTS.body,
    fontSize: 13,
    lineHeight: 20,
    marginTop: 7,
  },
  summaryCard: {
    backgroundColor: COLORS.card,
    borderColor: COLORS.border,
    borderWidth: 1,
    borderRadius: 17,
    paddingVertical: 17,
    paddingHorizontal: 19,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 29,
  },
  summaryLabel: {
    color: COLORS.soft,
    fontFamily: FONTS.bodyBold,
    fontSize: 9,
    letterSpacing: 1.2,
    marginBottom: 5,
  },
  summaryNumber: {
    color: COLORS.text,
    fontFamily: FONTS.bodyBold,
    fontSize: 17,
  },
  summaryDivider: {
    width: 1,
    height: 34,
    backgroundColor: COLORS.border,
    marginHorizontal: 28,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 13,
  },
  sectionTitle: {
    color: COLORS.text,
    fontFamily: FONTS.bodyBold,
    fontSize: 12,
    letterSpacing: 1.2,
  },
  counter: {
    color: COLORS.brightWine,
    fontFamily: FONTS.bodyBold,
    fontSize: 12,
  },
  filterRow: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  filterButton: {
    borderColor: COLORS.border,
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 15,
    paddingVertical: 8,
    marginRight: 8,
  },
  filterActive: {
    backgroundColor: COLORS.wine,
    borderColor: COLORS.brightWine,
  },
  filterText: {
    color: COLORS.muted,
    fontFamily: FONTS.bodyBold,
    fontSize: 9,
    letterSpacing: 0.8,
  },
  filterTextActive: {
    color: COLORS.text,
  },
  deckHint: {
    alignItems: 'center',
    marginBottom: 12,
  },
  deckHintText: {
    color: COLORS.soft,
    fontFamily: FONTS.bodyBold,
    fontSize: 8,
    letterSpacing: 1,
    textAlign: 'center',
  },
  cardArea: {
    minHeight: 310,
    justifyContent: 'center',
  },
  cardMotion: {
    width: '100%',
  },
  cardPressable: {
    height: 300,
  },
  flashcard: {
    position: 'absolute',
    width: '100%',
    height: 290,
    borderRadius: 23,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.cardLight,
    padding: 22,
    justifyContent: 'space-between',
    backfaceVisibility: 'hidden',
  },
  frontFace: {
    backgroundColor: COLORS.cardLight,
  },
  backFace: {
    backgroundColor: COLORS.card,
    borderColor: COLORS.brightWine,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardBrand: {
    color: COLORS.muted,
    fontFamily: FONTS.bodyBold,
    fontSize: 9,
    letterSpacing: 1,
    flex: 1,
    marginRight: 8,
  },
  cardSide: {
    color: COLORS.brightWine,
    fontFamily: FONTS.bodyBold,
    fontSize: 9,
    letterSpacing: 1,
  },
  cardCenter: {
    alignItems: 'center',
    paddingHorizontal: 5,
  },
  cardLabel: {
    color: COLORS.soft,
    fontFamily: FONTS.bodyBold,
    fontSize: 9,
    letterSpacing: 1.5,
    marginBottom: 17,
  },
  cardMainText: {
    color: COLORS.text,
    fontFamily: FONTS.bodyBold,
    fontSize: 22,
    lineHeight: 31,
    textAlign: 'center',
  },
  cardBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardTap: {
    color: COLORS.muted,
    fontFamily: FONTS.bodyBold,
    fontSize: 9,
    letterSpacing: 1,
  },
  cardMark: {
    color: COLORS.brightWine,
    fontSize: 19,
  },
  reviewButton: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 13,
    paddingVertical: 13,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 9,
  },
  reviewButtonActive: {
    backgroundColor: COLORS.wine,
    borderColor: COLORS.brightWine,
  },
  reviewButtonIcon: {
    color: COLORS.brightWine,
    fontSize: 17,
    marginRight: 9,
  },
  reviewButtonText: {
    color: COLORS.text,
    fontFamily: FONTS.bodyBold,
    fontSize: 10,
    letterSpacing: 0.7,
  },
  navigationRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 13,
  },
  navButton: {
    flex: 1,
    borderRadius: 12,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingVertical: 13,
    alignItems: 'center',
    marginHorizontal: 4,
  },
  navDisabled: {
    opacity: 0.35,
  },
  navButtonText: {
    color: COLORS.text,
    fontFamily: FONTS.bodyBold,
    fontSize: 10,
    letterSpacing: 0.7,
  },
  emptyState: {
    minHeight: 260,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.card,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 28,
  },
  emptyIcon: {
    color: COLORS.brightWine,
    fontSize: 38,
    marginBottom: 13,
  },
  emptyTitle: {
    color: COLORS.text,
    fontFamily: FONTS.bodyBold,
    fontSize: 17,
    textAlign: 'center',
    marginBottom: 9,
  },
  emptyDescription: {
    color: COLORS.muted,
    fontFamily: FONTS.body,
    fontSize: 12,
    lineHeight: 19,
    textAlign: 'center',
  },
  addButton: {
    backgroundColor: COLORS.brightWine,
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    marginTop: 22,
  },
  addButtonPlus: {
    color: COLORS.text,
    fontSize: 19,
    marginRight: 8,
    lineHeight: 20,
  },
  addButtonText: {
    color: COLORS.text,
    fontFamily: FONTS.bodyBold,
    fontSize: 11,
    letterSpacing: 1,
  },
  footerNote: {
    color: COLORS.soft,
    fontFamily: FONTS.body,
    fontSize: 10,
    lineHeight: 16,
    textAlign: 'center',
    marginTop: 17,
    marginBottom: 14,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.78)',
    justifyContent: 'center',
    paddingHorizontal: 19,
  },
  modalCard: {
    backgroundColor: COLORS.card,
    borderRadius: 21,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 21,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 21,
  },
  modalEyebrow: {
    color: COLORS.brightWine,
    fontFamily: FONTS.bodyBold,
    fontSize: 9,
    letterSpacing: 1.3,
    marginBottom: 5,
  },
  modalTitle: {
    color: COLORS.text,
    fontFamily: FONTS.title,
    fontSize: 27,
  },
  closeButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: COLORS.wine,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeButtonText: {
    color: COLORS.text,
    fontSize: 25,
    lineHeight: 27,
  },
  inputLabel: {
    color: COLORS.muted,
    fontFamily: FONTS.bodyBold,
    fontSize: 9,
    letterSpacing: 0.9,
    marginBottom: 7,
    marginTop: 11,
  },
  input: {
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 11,
    color: COLORS.text,
    fontFamily: FONTS.body,
    fontSize: 13,
    paddingHorizontal: 13,
    paddingVertical: 12,
  },
  multilineInput: {
    minHeight: 68,
    maxHeight: 105,
  },
  saveButton: {
    backgroundColor: COLORS.brightWine,
    borderRadius: 12,
    alignItems: 'center',
    paddingVertical: 15,
    marginTop: 21,
  },
  saveButtonDisabled: {
    opacity: 0.4,
  },
  saveButtonText: {
    color: COLORS.text,
    fontFamily: FONTS.bodyBold,
    fontSize: 11,
    letterSpacing: 1,
  },
  actionOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.78)',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  actionCard: {
    backgroundColor: COLORS.card,
    borderRadius: 21,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 22,
  },
  actionEyebrow: {
    color: COLORS.brightWine,
    fontFamily: FONTS.bodyBold,
    fontSize: 9,
    letterSpacing: 1.4,
    marginBottom: 8,
  },
  actionTitle: {
    color: COLORS.text,
    fontFamily: FONTS.title,
    fontSize: 27,
    marginBottom: 19,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 13,
    padding: 14,
    marginBottom: 10,
  },
  deleteActionButton: {
    borderColor: COLORS.danger,
  },
  actionIcon: {
    color: COLORS.brightWine,
    fontSize: 25,
    width: 34,
    textAlign: 'center',
    marginRight: 10,
  },
  actionTextContainer: {
    flex: 1,
  },
  actionButtonTitle: {
    color: COLORS.text,
    fontFamily: FONTS.bodyBold,
    fontSize: 11,
    letterSpacing: 0.7,
  },
  actionDescription: {
    color: COLORS.muted,
    fontFamily: FONTS.body,
    fontSize: 10,
    lineHeight: 15,
    marginTop: 4,
  },
  actionCancel: {
    alignItems: 'center',
    paddingVertical: 13,
    marginTop: 5,
  },
  actionCancelText: {
    color: COLORS.muted,
    fontFamily: FONTS.bodyBold,
    fontSize: 10,
    letterSpacing: 1,
  },
  deleteDescription: {
    color: COLORS.muted,
    fontFamily: FONTS.body,
    fontSize: 12,
    lineHeight: 19,
    marginBottom: 17,
  },
  confirmDeleteButton: {
    backgroundColor: COLORS.wine,
    borderColor: COLORS.brightWine,
    borderWidth: 1,
    borderRadius: 12,
    alignItems: 'center',
    paddingVertical: 14,
  },
  confirmDeleteText: {
    color: COLORS.text,
    fontFamily: FONTS.bodyBold,
    fontSize: 11,
    letterSpacing: 0.9,
  },
  });
}


