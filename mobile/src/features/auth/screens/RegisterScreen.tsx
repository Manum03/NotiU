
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
  Image,
  StyleSheet,
  Text,
  View,
  TextInput,
  Pressable,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Modal,
  Alert,
  ActivityIndicator,
} from 'react-native';

import {
  getAuthErrorMessage,
  logout,
  registerWithEmail,
} from '../../../services/auth/authService';

import { useAppTheme } from '../../../core/theme/ThemeProvider';
import type { ThemeColors } from '../../../core/theme/colorUtils';

import GoogleButton from '../components/GoogleButton';

type Props = {
  onBack: () => void;
  onLogin: () => void;
  onGoogleSuccess: () => void;
};

export default function RegisterScreen({
  onBack,
  onLogin,
  onGoogleSuccess,
}: Props) {
  const { colors, mode } = useAppTheme();
  const isLight = mode === 'light';

  const styles = useMemo(
    () => createStyles(colors, isLight),
    [colors, isLight]
  );

  const gradientColors: [string, string, string] = isLight
    ? [colors.primary, colors.primaryDark, colors.surfaceDark]
    : [colors.primary, colors.primaryDark, colors.surfaceDark];

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [modalVisible, setModalVisible] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleRegister = async () => {
    if (
      !fullName.trim() ||
      !email.trim() ||
      !password ||
      !confirmPassword
    ) {
      Alert.alert(
        'Campos incompletos',
        'Por favor, completa todos los campos.'
      );
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(email.trim())) {
      Alert.alert(
        'Correo no vÃ¡lido',
        'Ingresa una direcciÃ³n de correo electrÃ³nico vÃ¡lida.'
      );
      return;
    }

    if (password.length < 8) {
      Alert.alert(
        'ContraseÃ±a muy corta',
        'La contraseÃ±a debe tener mÃ­nimo 8 caracteres.'
      );
      return;
    }

    if (password !== confirmPassword) {
      Alert.alert(
        'Las contraseÃ±as no coinciden',
        'Verifica que ambas contraseÃ±as sean iguales.'
      );
      return;
    }

    try {
      setLoading(true);

      await registerWithEmail(
        fullName.trim(),
        email.trim().toLowerCase(),
        password
      );

      await logout();

      setModalVisible(true);
    } catch (error: unknown) {
      console.error('Error al registrar usuario:', error);
      Alert.alert(
        'No se pudo crear la cuenta',
        getAuthErrorMessage(error)
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.glow} pointerEvents="none">
        <Svg width={650} height={650} viewBox="0 0 650 650">
          <Defs>
            <RadialGradient
              id="registerGlow"
              cx="50%"
              cy="50%"
              r="50%"
            >
              <Stop
                offset="0%"
                stopColor={colors.primary}
                stopOpacity={isLight ? '0.24' : '0.8'}
              />
              <Stop
                offset="35%"
                stopColor={colors.primaryDark}
                stopOpacity={isLight ? '0.13' : '0.5'}
              />
              <Stop
                offset="70%"
                stopColor={colors.surface}
                stopOpacity={isLight ? '0.08' : '0.22'}
              />
              <Stop
                offset="100%"
                stopColor={colors.background}
                stopOpacity="0"
              />
            </RadialGradient>
          </Defs>

          <Circle
            cx="325"
            cy="325"
            r="325"
            fill="url(#registerGlow)"
          />
        </Svg>
      </View>

      <Pressable
        style={styles.backButton}
        onPress={onBack}
        disabled={loading}
      >
        <Lucide
          name="arrow-left"
          size={21}
          color={colors.text}
        />
      </Pressable>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <Image
          source={require('../../../assets/images/logonotiU.png')}
          style={styles.logo}
          resizeMode="contain"
        />

        <Text style={styles.appName}>
          Noti<Text style={styles.appNameU}>U</Text>
        </Text>

        <View style={styles.header}>
          <Text style={styles.eyebrow}>
            COMIENZA TU EXPERIENCIA
          </Text>

          <Text style={styles.title}>
            CREA TU CUENTA
          </Text>

          <Text style={styles.subtitle}>
            Completa tus datos para comenzar.
          </Text>
        </View>

        <View style={styles.form}>
          <View style={styles.inputGroup}>
            <Text style={styles.label}>
              Nombre completo
            </Text>

            <View style={styles.inputWrapper}>
              <Lucide
                name="user-round"
                size={17}
                color={colors.primary}
              />

              <TextInput
                style={styles.input}
                placeholder="Ingresa tu nombre"
                placeholderTextColor={colors.soft}
                autoCapitalize="words"
                value={fullName}
                onChangeText={setFullName}
                editable={!loading}
              />
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>
              Correo electrÃ³nico
            </Text>

            <View style={styles.inputWrapper}>
              <Lucide
                name="mail"
                size={17}
                color={colors.primary}
              />

              <TextInput
                style={styles.input}
                placeholder="Ejemplo@correo.com"
                placeholderTextColor={colors.soft}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                value={email}
                onChangeText={setEmail}
                editable={!loading}
              />
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>
              ContraseÃ±a
            </Text>

            <View style={styles.inputWrapper}>
              <Lucide
                name="lock"
                size={17}
                color={colors.primary}
              />

              <TextInput
                style={styles.input}
                placeholder="MÃ­nimo 8 caracteres"
                placeholderTextColor={colors.soft}
                secureTextEntry
                value={password}
                onChangeText={setPassword}
                editable={!loading}
              />
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>
              Confirmar contraseÃ±a
            </Text>

            <View style={styles.inputWrapper}>
              <Lucide
                name="shield-check"
                size={17}
                color={colors.primary}
              />

              <TextInput
                style={styles.input}
                placeholder="Repite tu contraseÃ±a"
                placeholderTextColor={colors.soft}
                secureTextEntry
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                editable={!loading}
              />
            </View>
          </View>
        </View>

        <Pressable
          style={[
            styles.buttonWrapper,
            loading && { opacity: 0.6 },
          ]}
          onPress={handleRegister}
          disabled={loading}
        >
          <LinearGradient
            colors={gradientColors}
            locations={[0, 0.55, 1]}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={styles.button}
          >
            {loading ? (
              <ActivityIndicator color={colors.white} />
            ) : (
              <>
                <Text style={styles.buttonText}>
                  CREAR MI CUENTA
                </Text>

                <Lucide
                  name="arrow-right"
                  size={18}
                  color={colors.white}
                />
              </>
            )}
          </LinearGradient>
        </Pressable>

        <View style={styles.separatorContainer}>
          <View style={styles.separatorLine} />
          <Text style={styles.separatorText}>
            O REGÃSTRATE CON
          </Text>
          <View style={styles.separatorLine} />
        </View>

        <GoogleButton
          onSuccess={onGoogleSuccess}
          disabled={loading}
        />

        <View style={styles.footer}>
          <Text style={styles.footerText}>
            Â¿Ya tienes una cuenta?
          </Text>

          <Pressable
            onPress={onLogin}
            disabled={loading}
          >
            <Text style={styles.loginLink}>
              Inicia sesiÃ³n
            </Text>
          </Pressable>
        </View>

        <Text style={styles.bottomCaption}>
          ORGANIZA Â· APRENDE Â· AVANZA
        </Text>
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
              <View style={styles.modalIcon}>
                <Lucide
                  name="check"
                  size={29}
                  color={colors.white}
                />
              </View>

              <Text style={styles.modalEyebrow}>
                NOTIU
              </Text>

              <Text style={styles.modalTitle}>
                Â¡CUENTA CREADA CORRECTAMENTE!
              </Text>

              <View style={styles.modalDivider} />

              <Text style={styles.modalMessage}>
                Tu cuenta se creÃ³ correctamente. Ya puedes
                iniciar sesiÃ³n con tu correo electrÃ³nico y
                contraseÃ±a.
              </Text>

              <Pressable
                style={styles.modalButtonWrapper}
                onPress={() => {
                  setModalVisible(false);
                  onLogin();
                }}
              >
                <LinearGradient
                  colors={gradientColors}
                  start={{ x: 0, y: 0.5 }}
                  end={{ x: 1, y: 0.5 }}
                  style={styles.modalButton}
                >
                  <Text style={styles.modalButtonText}>
                    IR A INICIAR SESIÃ“N
                  </Text>

                  <Lucide
                    name="arrow-right"
                    size={17}
                    color={colors.white}
                  />
                </LinearGradient>
              </Pressable>
            </View>
          </LinearGradient>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

function createStyles(
  colors: ThemeColors,
  isLight: boolean
) {
  return StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },

    glow: {
      position: 'absolute',
      bottom: -330,
      left: '50%',
      marginLeft: -325,
      width: 650,
      height: 650,
    },

    scrollContent: {
      flexGrow: 1,
      alignItems: 'center',
      paddingHorizontal: 30,
      paddingTop: 75,
      paddingBottom: 35,
    },

    backButton: {
      position: 'absolute',
      top: 65,
      left: 32,
      zIndex: 10,
      elevation: 10,
      width: 42,
      height: 42,
      borderRadius: 21,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.primary,
      alignItems: 'center',
      justifyContent: 'center',
    },

    logo: {
      width: 150,
      height: 150,
    },

    appName: {
      fontFamily: 'BebasNeue_400Regular',
      fontSize: 48,
      color: colors.text,
      marginTop: -5,
    },

    appNameU: {
      color: colors.primary,
    },

    header: {
      width: '100%',
      marginTop: 12,
      marginBottom: 24,
    },

    eyebrow: {
      fontFamily: 'Roboto_700Bold',
      fontSize: 9,
      letterSpacing: 2,
      color: colors.primary,
      marginBottom: 5,
    },

    title: {
      fontFamily: 'BebasNeue_400Regular',
      fontSize: 32,
      color: colors.text,
      letterSpacing: 0.5,
    },

    subtitle: {
      fontFamily: 'Roboto_400Regular',
      fontSize: 12,
      color: colors.textSecondary,
      marginTop: 3,
    },

    form: {
      width: '100%',
      gap: 15,
    },

    inputGroup: {
      width: '100%',
    },

    label: {
      fontFamily: 'Roboto_700Bold',
      fontSize: 12,
      color: colors.text,
      marginBottom: 7,
    },

    inputWrapper: {
      width: '100%',
      minHeight: 49,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 11,
      borderRadius: 14,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: 14,
    },

    input: {
      flex: 1,
      height: 48,
      paddingVertical: 0,
      color: colors.text,
      fontFamily: 'Roboto_400Regular',
      fontSize: 12,
    },

    buttonWrapper: {
      width: '85%',
      borderRadius: 13,
      overflow: 'hidden',
      marginTop: 28,
    },

    button: {
      paddingVertical: 14,
      paddingHorizontal: 18,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 10,
    },

    buttonText: {
      fontFamily: 'BebasNeue_400Regular',
      fontSize: 20,
      color: colors.white,
      letterSpacing: 0.5,
    },

    separatorContainer: {
      width: '100%',
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      marginTop: 25,
      marginBottom: 18,
    },

    separatorLine: {
      flex: 1,
      height: 1,
      backgroundColor: colors.border,
    },

    separatorText: {
      fontFamily: 'Roboto_700Bold',
      fontSize: 9,
      letterSpacing: 1.2,
      color: colors.textSecondary,
    },

    footer: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      flexWrap: 'wrap',
      marginTop: 24,
      gap: 6,
    },

    footerText: {
      fontFamily: 'Roboto_400Regular',
      fontSize: 11,
      color: colors.textSecondary,
    },

    loginLink: {
      fontFamily: 'Roboto_700Bold',
      fontSize: 12,
      color: colors.primary,
    },

    bottomCaption: {
      fontFamily: 'Roboto_700Bold',
      fontSize: 8,
      letterSpacing: 2,
      color: colors.soft,
      marginTop: 28,
    },

    modalOverlay: {
      flex: 1,
      backgroundColor: 'rgba(0,0,0,0.65)',
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: 28,
    },

    modalBorder: {
      width: '100%',
      padding: 1.5,
      borderRadius: 23,
    },

    modalCard: {
      backgroundColor: colors.surface,
      borderRadius: 22,
      paddingHorizontal: 25,
      paddingVertical: 30,
      alignItems: 'center',
    },

    modalIcon: {
      width: 58,
      height: 58,
      borderRadius: 29,
      backgroundColor: colors.primary,
      borderWidth: 1,
      borderColor: colors.primary,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 16,
    },

    modalEyebrow: {
      fontFamily: 'BebasNeue_400Regular',
      fontSize: 14,
      letterSpacing: 2,
      color: colors.primary,
      marginBottom: 9,
    },

    modalTitle: {
      fontFamily: 'BebasNeue_400Regular',
      fontSize: 27,
      color: colors.text,
      textAlign: 'center',
    },

    modalDivider: {
      width: 55,
      height: 2,
      backgroundColor: colors.primary,
      borderRadius: 5,
      marginVertical: 17,
    },

    modalMessage: {
      fontFamily: 'Roboto_400Regular',
      fontSize: 13,
      lineHeight: 23,
      color: colors.textSecondary,
      textAlign: 'center',
    },

    modalButtonWrapper: {
      width: '100%',
      borderRadius: 12,
      overflow: 'hidden',
      marginTop: 25,
    },

    modalButton: {
      paddingVertical: 13,
      paddingHorizontal: 12,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 9,
    },

    modalButtonText: {
      fontFamily: 'BebasNeue_400Regular',
      fontSize: 19,
      color: colors.white,
    },
  });
}

