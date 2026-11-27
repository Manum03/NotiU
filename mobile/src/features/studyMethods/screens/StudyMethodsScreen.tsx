import React, { useMemo } from 'react';
import { LinearGradient } from 'expo-linear-gradient';
import {
  FlatList,
  Platform,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Lucide } from '@react-native-vector-icons/lucide';

import type { RootStackParamList } from '../../../navigation/AppNavigator';
import { FONTS } from '../../../core/theme/fonts';
import { useAppTheme } from '../../../core/theme/ThemeProvider';
import type { ThemeColors } from '../../../core/theme/colorUtils';
import BottomNavigation from '../../home/components/BottomNavigation';

type Props = NativeStackScreenProps<RootStackParamList, 'StudyMethods'>;



const METHODS = [
  {
    id: 'pomodoro',
    name: 'Método Pomodoro',
    description: 'Organiza tu estudio en bloques de concentración y descansos.',
    image: require('../../../assets/images/pomodoro.png'),
  },
  {
    id: 'cornell',
    name: 'Método Cornell',
    description: 'Organiza tus apuntes para comprender y repasar mejor.',
    image: require('../../../assets/images/metodo cornell.png'),
  },
  {
    id: 'feynman',
    name: 'Método Feynman',
    description: 'Aprende explicando los conceptos con tus propias palabras.',
    image: require('../../../assets/images/metodo feynman.png'),
  },
  {
    id: 'flashcards',
    name: 'Flashcards',
    description: 'Practica con preguntas y respuestas para recordar información.',
    image: require('../../../assets/images/flashcards.png'),
  },
  {
    id: 'active-recall',
    name: 'Recuperación activa',
    description: 'Pon a prueba lo que recuerdas sin consultar tus apuntes.',
    image: require('../../../assets/images/recuperacion activa.png'),
  },
  {
    id: 'spaced-repetition',
    name: 'Repetición espaciada',
    description: 'Repasa los contenidos en intervalos de tiempo planificados.',
    image: require('../../../assets/images/repeticion espaciada.png'),
  },
  {
    id: 'mnemonics',
    name: 'Reglas mnemotécnicas',
    description: 'Utiliza asociaciones para recordar datos y conceptos.',
    image: require('../../../assets/images/reglas mnemotecnicas.png'),
  },
  {
    id: 'sq3r',
    name: 'Método SQ3R',
    description: 'Lee, pregunta, recita y repasa para comprender textos.',
    image: require('../../../assets/images/metodo SQ3R.png'),
  },
];

export default function StudyMethodsScreen({ navigation }: Props) {
  const { colors } = useAppTheme();
  const isDarkTheme = colors.background.toUpperCase() === '#10060A';

  const COLORS = {
    background: colors.background,
    card: isDarkTheme ? colors.surfaceDark : '#FCE5E8',
    wine: isDarkTheme ? colors.primaryDark : '#F8DCE2',
    brightWine: colors.primary,
    text: colors.text,
    muted: colors.muted,
    soft: colors.soft,
    border: colors.border,
  };

  const styles = useMemo(() => createStyles(colors), [colors]);
  return (
    <View style={styles.container}>
      <FlatList
        data={METHODS}
        keyExtractor={item => item.id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
        initialNumToRender={2}
        maxToRenderPerBatch={2}
        windowSize={5}
        removeClippedSubviews={Platform.OS === 'android'}
        ListHeaderComponent={
          <>
            <View style={styles.header}>
              <View style={styles.titleRow}>
                <View style={styles.titleBar} />
                <Text style={styles.title}>
                  MÉTODOS DE <Text style={styles.titleAccent}>ESTUDIO</Text>
                </Text>
              </View>

              <Text style={styles.subtitle}>
                Descubre nuevas formas de aprender y organizar tus sesiones.
              </Text>
            </View>

            <View style={styles.intro}>
              <View style={styles.introIcon}>
                <Lucide name="lightbulb" size={22} color={isDarkTheme ? COLORS.brightWine : "#800427"} />
              </View>

              <View style={styles.introText}>
                <Text style={styles.introTitle}>APRENDE A TU MANERA</Text>
                <Text style={styles.introDescription}>
                  Explora estas técnicas y encuentra las que mejor se adapten a tu
                  forma de estudiar.
                </Text>
              </View>
            </View>

            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>EXPLORA LAS TÉCNICAS</Text>
              <Text style={styles.counter}>08 MÉTODOS</Text>
            </View>
          </>
        }
        renderItem={({ item: method, index }) => (
                    <Pressable
            style={styles.methodCard}
            onPress={() =>
              navigation.navigate('StudyMethodDetail', {
                methodId: method.id,
              })
            }
          >
            <LinearGradient
              colors={isDarkTheme
                ? [colors.surfaceDark, colors.surface, colors.surfaceDark]
                : [
                    ['#FFF0F2', '#FCE5E8', '#F8D1D9'],
                    ['#FFF0EC', '#FBE3DC', '#F5D2C9'],
                    ['#F9F0F5', '#F2E2EB', '#EBD2E0'],
                    ['#F1EFFA', '#E8E4F4', '#DCD7EC'],
                    ['#FCEEF1', '#F6DCE4', '#EFCBD8'],
                    ['#F7EFF8', '#EDE0F0', '#E2D1E8'],
                    ['#FFF1ED', '#F9E1D8', '#F1D0C5'],
                    ['#F4EFF8', '#E9E1F1', '#DCD0E8'],
                  ][index]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.cardGradient}
            >
              <View style={styles.imageContainer}>
                <Text style={styles.methodNumber}>
                  MÉTODO 0{index + 1}
                </Text>
                <Image
                  source={method.image}
                  style={styles.methodImage}
                  resizeMode="contain"
                  resizeMethod="resize"
                  fadeDuration={0}
                />
              </View>

              <View style={styles.cardContent}>

                <Text style={styles.methodName}>{method.name}</Text>

                <Text style={styles.methodDescription}>
                  {method.description}
                </Text>

                <View style={styles.exploreRow}>
                  <Text style={styles.exploreText}>EXPLORAR MÉTODO</Text>
                  <Lucide
                    name="arrow-right"
                    size={17}
                    color={COLORS.brightWine}
                  />
                </View>
              </View>
            </LinearGradient>
          </Pressable>
        )}
      />

      <BottomNavigation
        activeScreen="StudyMethods"
        onHome={() => navigation.navigate('Home')}
        onSubjects={() => navigation.navigate('Subjects')}
        onTasks={() => navigation.navigate('Tasks')}
      />
    </View>
  );
}

function createStyles(colors: ThemeColors) {
  const isDarkTheme = colors.background.toUpperCase() === '#10060A';
  const COLORS = {
    background: colors.background,
    card: isDarkTheme ? colors.surfaceDark : '#FCE5E8',
    wine: isDarkTheme ? colors.primaryDark : '#F8DCE2',
    brightWine: colors.primary,
    text: colors.text,
    muted: colors.muted,
    soft: colors.soft,
    border: colors.border,
  };

  return StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 56,
    paddingBottom: 120,
  },
  header: {
    marginBottom: 25,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  titleBar: {
    width: 4,
    height: 30,
    borderRadius: 3,
    backgroundColor: COLORS.brightWine,
    marginRight: 10,
  },
  title: {
    color: COLORS.text,
    fontFamily: FONTS.title,
    fontSize: 30,
    letterSpacing: 0.5,
  },
  titleAccent: {
    color: COLORS.brightWine,
  },
  subtitle: {
    color: COLORS.muted,
    fontFamily: FONTS.body,
    fontSize: 13,
    lineHeight: 20,
    marginTop: 9,
    marginLeft: 14,
  },
  intro: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
    marginBottom: 28,
  },
  introIcon: {
    width: 43,
    height: 43,
    borderRadius: 14,
    backgroundColor: isDarkTheme ? COLORS.wine : '#F3C1CF',
    borderWidth: isDarkTheme ? 0 : 1,
    borderColor: isDarkTheme ? 'transparent' : '#D98A9F',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 13,
  },
  introText: {
    flex: 1,
  },
  introTitle: {
    color: COLORS.text,
    fontFamily: FONTS.title,
    fontSize: 17,
    marginBottom: 4,
  },
  introDescription: {
    color: COLORS.muted,
    fontFamily: FONTS.body,
    fontSize: 12,
    lineHeight: 18,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 15,
  },
  sectionTitle: {
    color: COLORS.text,
    fontFamily: FONTS.title,
    fontSize: 20,
  },
  counter: {
    color: COLORS.soft,
    fontFamily: FONTS.bodyBold,
    fontSize: 10,
    letterSpacing: 1,
  },
  methodCard: {
    borderRadius: 20,
    overflow: 'hidden',
    marginBottom: 19,
    borderWidth: 1,
    borderColor: COLORS.border,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 7 },
    shadowOpacity: isDarkTheme ? 0.25 : 0.09,
    shadowRadius: 12,
    elevation: 5,
  },
  cardGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 225,
    paddingVertical: 12,
    paddingHorizontal: 8,
  },
  imageContainer: {
    width: '50%',
    height: 205,
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 5,
    paddingHorizontal: 1,
  },
  methodImage: {
    width: '100%',
    height: 175,
  },
  cardContent: {
    flex: 1,
    paddingLeft: 9,
    paddingRight: 8,
    paddingVertical: 9,
    justifyContent: 'center',
  },
  methodNumber: {
    alignSelf: 'flex-start',
    color: COLORS.brightWine,
    fontFamily: FONTS.bodyBold,
    fontSize: 10,
    letterSpacing: 1.5,
    marginLeft: 7,
  },
  methodName: {
    color: COLORS.text,
    fontFamily: FONTS.title,
    fontSize: 20,
    letterSpacing: 0.3,
    marginBottom: 5,
  },
  methodDescription: {
    color: COLORS.muted,
    fontFamily: FONTS.body,
    fontSize: 10,
    lineHeight: 14,
  },
  exploreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 10,
    marginTop: 11,
  },
  exploreText: {
    color: COLORS.brightWine,
    fontFamily: FONTS.bodyBold,
    fontSize: 9,
    letterSpacing: 0.8,
  },
  });
}




