
// Pantalla de bienvenida de NOTIU.

import { useMemo, useState } from 'react';
import { LinearGradient } from 'expo-linear-gradient';
import { Lucide } from '@react-native-vector-icons/lucide';
import Svg, {
  Defs,
  RadialGradient,
  Stop,
  Circle,
} from 'react-native-svg';

import {
  ActivityIndicator,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { useGoogleLogin } from '../hooks/useGoogleLogin';
import { useAppTheme } from '../../../core/theme/ThemeProvider';
import { FONTS } from '../../../core/theme/fonts';

type Props = {
  onLogin: () => void;
  onGoogleSuccess: () => void;
  onRegister: () => void;
};

export default function WelcomeScreen({
  onLogin,
  onRegister,
  onGoogleSuccess,
}: Props) {
  const google = useGoogleLogin(onGoogleSuccess);
  const { mode } = useAppTheme();

  const isLight = mode === 'light';
  const styles = useMemo(() => createStyles(isLight), [isLight]);

  const gradientColors: [string, string, string] = isLight
    ? ['#DB324C', '#AA0330', '#260A13']
    : ['#AA0330', '#800427', '#260A13'];

  const [modalVisible, setModalVisible] = useState(false);
  const [modalTitle, setModalTitle] = useState('');
  const [modalMessage, setModalMessage] = useState('');

  const showNotice = (title: string, message: string) => {
    setModalTitle(title);
    setModalMessage(message);
    setModalVisible(true);
  };

  const handleSocialLogin = (provider: string) => {
    showNotice(
      '¡Muy pronto!',
      `Estamos preparando esta opción para que puedas continuar con ${provider}.`,
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.glowContainer} pointerEvents="none">
        <Svg width={700} height={700} viewBox="0 0 700 700">
          <Defs>
            <RadialGradient
              id="welcomeBackgroundGlow"
              cx="50%"
              cy="50%"
              r="50%"
            >
              <Stop
                offset="0%"
                stopColor={isLight ? '#DB324C' : '#AA0330'}
                stopOpacity={isLight ? '0.24' : '0.75'}
              />
              <Stop
                offset="38%"
                stopColor={isLight ? '#AA0330' : '#800427'}
                stopOpacity={isLight ? '0.14' : '0.42'}
              />
              <Stop
                offset="72%"
                stopColor={isLight ? '#F9D1D7' : '#4E021A'}
                stopOpacity="0.1"
              />
              <Stop
                offset="100%"
                stopColor={isLight ? '#F9D1D7' : '#10060A'}
                stopOpacity="0"
              />
            </RadialGradient>
          </Defs>

          <Circle
            cx="350"
            cy="350"
            r="350"
            fill="url(#welcomeBackgroundGlow)"
          />
        </Svg>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        <View style={styles.content}>
          <View style={styles.brand}>
            <View style={styles.logoContainer}>
              <Image
                source={require('../../../assets/images/logonotiU.png')}
                style={styles.logo}
                resizeMode="contain"
              />
            </View>

            <Text style={styles.appName}>
              Noti<Text style={styles.appNameU}>U</Text>
            </Text>

            <View style={styles.brandDivider} />
          </View>

          <View style={styles.headingContainer}>
            <Text style={styles.eyebrow}>
              TU ORGANIZACIÓN ACADÉMICA
            </Text>

            <Text style={styles.title}>
              ¡Bienvenido a NOTIU!
            </Text>

            <Text style={styles.description}>
              Organiza tus tareas, recuerda tus fechas importantes y mantén
              tus objetivos siempre en mente.
            </Text>
          </View>

          <View style={styles.buttons}>
            <Pressable
              style={({ pressed }) => [
                styles.buttonWrapper,
                pressed && styles.buttonPressed,
              ]}
              onPress={onLogin}
              accessibilityRole="button"
            >
              <LinearGradient
                colors={gradientColors}
                locations={[0, 0.55, 1]}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                style={styles.loginButton}
              >
                <Text style={styles.buttonText}>
                  INICIAR SESIÓN
                </Text>
                <Lucide
                  name="arrow-right"
                  size={19}
                  color="#E9DDD3"
                />
              </LinearGradient>
            </Pressable>

            <Pressable
              style={({ pressed }) => [
                styles.buttonWrapper,
                pressed && styles.buttonPressed,
              ]}
              onPress={onRegister}
              accessibilityRole="button"
            >
              <LinearGradient
                colors={gradientColors}
                locations={[0, 0.55, 1]}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                style={styles.outlineGradient}
              >
                <View style={styles.outlineInner}>
                  <Text style={styles.outlineButtonText}>
                    CREAR CUENTA
                  </Text>
                </View>
              </LinearGradient>
            </Pressable>
          </View>

          <View style={styles.separator}>
            <View style={styles.separatorLine} />
            <Text style={styles.orText}>O CONTINÚA CON</Text>
            <View style={styles.separatorLine} />
          </View>

          <View style={styles.socialContainer}>
            <Pressable
              style={({ pressed }) => [
                styles.socialButton,
                pressed && styles.socialPressed,
                google.loading && styles.socialDisabled,
              ]}
              onPress={google.signIn}
              disabled={google.loading}
              accessibilityRole="button"
              accessibilityLabel="Continuar con Google"
            >
              {google.loading ? (
                <ActivityIndicator color={styles.socialIcon.color} />
              ) : (
                <Text style={styles.googleIcon}>G</Text>
              )}
            </Pressable>

            <Pressable
              style={({ pressed }) => [
                styles.socialButton,
                pressed && styles.socialPressed,
              ]}
              onPress={() => handleSocialLogin('Facebook')}
              accessibilityRole="button"
              accessibilityLabel="Continuar con Facebook"
            >
              <Text style={styles.facebookIcon}>f</Text>
            </Pressable>

            <Pressable
              style={({ pressed }) => [
                styles.socialButton,
                pressed && styles.socialPressed,
              ]}
              onPress={() => handleSocialLogin('correo electrónico')}
              accessibilityRole="button"
              accessibilityLabel="Continuar con correo electrónico"
            >
              <Lucide
                name="mail"
                size={22}
                color={styles.socialIcon.color}
              />
            </Pressable>
          </View>

          <Text style={styles.footerText}>
            ORGANIZA. APRENDE. AVANZA.
          </Text>
        </View>
      </ScrollView>

      <Modal
        visible={modalVisible}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <LinearGradient
            colors={gradientColors}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.modalBorder}
          >
            <View style={styles.modalCard}>
              <View style={styles.modalIconContainer}>
                <Lucide
                  name="bell-ring"
                  size={24}
                  color={isLight ? '#AA0330' : '#E9DDD3'}
                />
              </View>

              <Text style={styles.modalEyebrow}>NOTIU</Text>

              <Text style={styles.modalTitle}>
                {modalTitle}
              </Text>

              <View style={styles.modalDivider} />

              <Text style={styles.modalMessage}>
                {modalMessage}
              </Text>

              <Pressable
                style={({ pressed }) => [
                  styles.modalButtonWrapper,
                  pressed && styles.buttonPressed,
                ]}
                onPress={() => setModalVisible(false)}
                accessibilityRole="button"
              >
                <LinearGradient
                  colors={gradientColors}
                  start={{ x: 0, y: 0.5 }}
                  end={{ x: 1, y: 0.5 }}
                  style={styles.modalButton}
                >
                  <Text style={styles.modalButtonText}>
                    ENTENDIDO
                  </Text>
                </LinearGradient>
              </Pressable>
            </View>
          </LinearGradient>
        </View>
      </Modal>
    </View>
  );
}

function createStyles(isLight: boolean) {
  const palette = isLight
    ? {
        background: '#F9D1D7',
        surface: '#FCE5E8',
        surfaceDark: '#EAC2C6',
        text: '#260A13',
        muted: '#6B303B',
        primary: '#AA0330',
        border: '#D8BFBC',
        outline: '#F9D1D7',
        social: '#FCE5E8',
        footer: '#800427',
        modal: '#F9D1D7',
        modalMuted: '#6B303B',
        glow: '#DB324C',
      }
    : {
        background: '#10060A',
        surface: '#2B1115',
        surfaceDark: '#260A13',
        text: '#E9DDD3',
        muted: '#C9B8B1',
        primary: '#AA0330',
        border: '#572033',
        outline: '#10060A',
        social: '#260A13',
        footer: '#80666C',
        modal: '#16080E',
        modalMuted: '#C9B8B1',
        glow: '#AA0330',
      };

  return StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: palette.background,
    },
    glowContainer: {
      position: 'absolute',
      bottom: -350,
      left: '50%',
      marginLeft: -350,
      width: 700,
      height: 700,
    },
    scrollContent: {
      flexGrow: 1,
      justifyContent: 'center',
    },
    content: {
      flexGrow: 1,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 35,
      paddingTop: 30,
      paddingBottom: 30,
    },
    brand: {
      alignItems: 'center',
      marginBottom: 21,
    },
    logoContainer: {
      width: 158,
      height: 145,
      alignItems: 'center',
      justifyContent: 'center',
    },
    logo: {
      width: 158,
      height: 145,
    },
    appName: {
      fontFamily: FONTS.title,
      fontSize: 69,
      color: palette.text,
      letterSpacing: 1.2,
      lineHeight: 76,
    },
    appNameU: {
      color: palette.primary,
    },
    brandDivider: {
      width: 42,
      height: 3,
      borderRadius: 3,
      backgroundColor: palette.primary,
      marginTop: 8,
    },
    headingContainer: {
      width: '100%',
      alignItems: 'center',
      marginBottom: 27,
    },
    eyebrow: {
      fontFamily: FONTS.bodyBold,
      fontSize: 9,
      letterSpacing: 2,
      color: palette.primary,
      marginBottom: 9,
      textAlign: 'center',
    },
    title: {
      fontFamily: FONTS.title,
      fontSize: 35,
      color: palette.text,
      textAlign: 'center',
      marginBottom: 9,
      letterSpacing: 0.4,
    },
    description: {
      fontFamily: FONTS.body,
      fontSize: 13,
      color: palette.muted,
      textAlign: 'center',
      lineHeight: 22,
      paddingHorizontal: 5,
    },
    buttons: {
      width: '100%',
      gap: 13,
    },
    buttonWrapper: {
      width: '100%',
      borderRadius: 14,
      overflow: 'hidden',
    },
    buttonPressed: {
      opacity: 0.82,
    },
    loginButton: {
      minHeight: 54,
      paddingHorizontal: 20,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 11,
      borderRadius: 14,
    },
    buttonText: {
      fontFamily: FONTS.title,
      fontSize: 22,
      letterSpacing: 0.8,
      color: '#E9DDD3',
    },
    outlineGradient: {
      padding: 2,
      borderRadius: 14,
    },
    outlineInner: {
      minHeight: 50,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: 12,
      backgroundColor: palette.outline,
    },
    outlineButtonText: {
      fontFamily: FONTS.title,
      fontSize: 21,
      letterSpacing: 0.8,
      color: palette.text,
    },
    separator: {
      flexDirection: 'row',
      alignItems: 'center',
      width: '100%',
      marginTop: 29,
      marginBottom: 23,
      gap: 13,
    },
    separatorLine: {
      flex: 1,
      height: 1,
      backgroundColor: palette.border,
    },
    orText: {
      fontFamily: FONTS.bodyBold,
      color: palette.muted,
      fontSize: 9,
      letterSpacing: 1.1,
    },
    socialContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 19,
    },
    socialButton: {
      width: 49,
      height: 49,
      borderRadius: 15,
      backgroundColor: palette.social,
      borderWidth: 1,
      borderColor: palette.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    socialPressed: {
      opacity: 0.7,
      transform: [{ scale: 0.96 }],
    },
    socialDisabled: {
      opacity: 0.6,
    },
    socialIcon: {
      color: palette.text,
    },
    googleIcon: {
      fontFamily: FONTS.bodyBold,
      fontSize: 22,
      color: palette.text,
    },
    facebookIcon: {
      fontFamily: FONTS.bodyBold,
      fontSize: 27,
      color: palette.text,
    },
    footerText: {
      fontFamily: FONTS.bodyBold,
      fontSize: 8,
      letterSpacing: 2,
      color: palette.footer,
      textAlign: 'center',
      marginTop: 31,
    },
    modalOverlay: {
      flex: 1,
      backgroundColor: isLight
        ? 'rgba(38, 10, 19, 0.48)'
        : 'rgba(0, 0, 0, 0.78)',
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: 28,
    },
    modalBorder: {
      width: '100%',
      padding: 1.5,
      borderRadius: 22,
    },
    modalCard: {
      backgroundColor: palette.modal,
      borderRadius: 21,
      paddingHorizontal: 25,
      paddingVertical: 30,
      alignItems: 'center',
    },
    modalIconContainer: {
      width: 54,
      height: 54,
      borderRadius: 17,
      backgroundColor: palette.surfaceDark,
      borderWidth: 1,
      borderColor: palette.border,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 15,
    },
    modalEyebrow: {
      fontFamily: FONTS.title,
      fontSize: 15,
      letterSpacing: 2,
      color: palette.primary,
      marginBottom: 9,
    },
    modalTitle: {
      fontFamily: FONTS.title,
      fontSize: 29,
      color: palette.text,
      textAlign: 'center',
    },
    modalDivider: {
      width: 55,
      height: 2,
      backgroundColor: palette.primary,
      borderRadius: 5,
      marginVertical: 17,
    },
    modalMessage: {
      fontFamily: FONTS.body,
      fontSize: 13,
      lineHeight: 22,
      color: palette.modalMuted,
      textAlign: 'center',
    },
    modalButtonWrapper: {
      width: '100%',
      borderRadius: 12,
      overflow: 'hidden',
      marginTop: 24,
    },
    modalButton: {
      minHeight: 47,
      alignItems: 'center',
      justifyContent: 'center',
    },
    modalButtonText: {
      fontFamily: FONTS.title,
      fontSize: 20,
      color: '#E9DDD3',
      letterSpacing: 0.7,
    },
  });
}
