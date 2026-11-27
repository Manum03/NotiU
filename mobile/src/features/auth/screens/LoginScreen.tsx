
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
  Alert,
  ActivityIndicator,
} from 'react-native';

import {
  getAuthErrorMessage,
  loginWithEmail,
  sendPasswordReset,
} from '../../../services/auth/authService';

import GoogleButton from '../components/GoogleButton';
import { useAppTheme } from '../../../core/theme/ThemeProvider';
import type { ThemeColors } from '../../../core/theme/colorUtils';

type Props = {
  onBack: () => void;
  onRegister: () => void;
  onLoginSuccess: () => void;
};

export default function LoginScreen({
  onBack,
  onRegister,
  onLoginSuccess,
}: Props) {
  const { colors, mode } = useAppTheme();
  const isLight = mode === 'light';

  const styles = useMemo(
    () => createStyles(colors, isLight),
    [colors, isLight],
  );

  const gradientColors: [string, string, string] = isLight
    ? [colors.primary, colors.primaryDark, colors.surfaceDark]
    : [colors.primary, colors.primaryDark, colors.surfaceDark];

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert(
        'Campos incompletos',
        'Por favor, completa tu correo electrónico y contraseña.',
      );
      return;
    }

    try {
      setLoading(true);

      await loginWithEmail(email.trim().toLowerCase(), password);

      onLoginSuccess();
    } catch (error: unknown) {
      console.error('Error al iniciar sesión:', error);

      Alert.alert(
        'No se pudo iniciar sesión',
        getAuthErrorMessage(error),
      );
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    if (!email.trim()) {
      Alert.alert(
        'Escribe tu correo',
        'Ingresa tu correo electrónico arriba y vuelve a tocar "¿Olvidaste tu contraseña?".',
      );
      return;
    }

    try {
      await sendPasswordReset(email.trim().toLowerCase());

      Alert.alert(
        'Revisa tu correo',
        'Si existe una cuenta con ese correo, te enviamos un enlace para cambiar la contraseña.',
      );
    } catch (error: unknown) {
      Alert.alert(
        'No se pudo enviar el correo',
        getAuthErrorMessage(error),
      );
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.glowContainer} pointerEvents="none">
        <Svg width={650} height={650} viewBox="0 0 650 650">
          <Defs>
            <RadialGradient id="loginGlow" cx="50%" cy="50%" r="50%">
              <Stop
                offset="0%"
                stopColor={colors.primary}
                stopOpacity={isLight ? '0.24' : '0.8'}
              />
              <Stop
                offset="35%"
                stopColor={colors.primaryDark}
                stopOpacity={isLight ? '0.16' : '0.5'}
              />
              <Stop
                offset="70%"
                stopColor={colors.primaryDeep}
                stopOpacity={isLight ? '0.08' : '0.22'}
              />
              <Stop
                offset="100%"
                stopColor={colors.background}
                stopOpacity="0"
              />
            </RadialGradient>
          </Defs>

          <Circle cx="325" cy="325" r="325" fill="url(#loginGlow)" />
        </Svg>
      </View>

      <Pressable
        onPress={onBack}
        style={styles.backButton}
        accessibilityLabel="Volver"
      >
        <Lucide name="arrow-left" size={21} color={colors.text} />
      </Pressable>

      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Image
          source={require('../../../assets/images/logonotiU.png')}
          style={styles.logo}
          resizeMode="contain"
        />

        <Text style={styles.brand}>
          Noti<Text style={styles.brandAccent}>U</Text>
        </Text>

        <View style={styles.heading}>
          <Text style={styles.eyebrow}>TU ESPACIO ACADÉMICO</Text>

          <Text style={styles.title}>INICIA SESIÓN</Text>

          <Text style={styles.subtitle}>
            Nos alegra tenerte de vuelta.
          </Text>
        </View>

        <View style={styles.form}>
          <Text style={styles.label}>CORREO ELECTRÓNICO</Text>

          <View style={styles.inputContainer}>
            <Lucide
              name="mail"
              size={18}
              color={colors.soft}
            />

            <TextInput
              placeholder="Ejemplo@correo.com"
              placeholderTextColor={colors.soft}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              style={styles.input}
              value={email}
              onChangeText={setEmail}
              editable={!loading}
            />
          </View>

          <Text style={styles.label}>CONTRASEÑA</Text>

          <View style={styles.inputContainer}>
            <Lucide
              name="lock-keyhole"
              size={18}
              color={colors.soft}
            />

            <TextInput
              placeholder="Ingresa tu contraseña"
              placeholderTextColor={colors.soft}
              secureTextEntry
              autoCapitalize="none"
              style={styles.input}
              value={password}
              onChangeText={setPassword}
              editable={!loading}
            />
          </View>

          <Pressable
            onPress={handleForgotPassword}
            disabled={loading}
            style={styles.forgotButton}
          >
            <Text style={styles.link}>
              ¿Olvidaste tu contraseña?
            </Text>
          </Pressable>
        </View>

        <Pressable
          style={[
            styles.buttonWrapper,
            loading && styles.buttonDisabled,
          ]}
          onPress={handleLogin}
          disabled={loading}
        >
          <LinearGradient
            colors={gradientColors}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={styles.button}
          >
            {loading ? (
              <ActivityIndicator color={colors.white} />
            ) : (
              <>
                <Text style={styles.buttonText}>
                  INICIAR SESIÓN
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

        <View style={styles.separator}>
          <View style={styles.separatorLine} />
          <Text style={styles.separatorText}>O CONTINÚA CON</Text>
          <View style={styles.separatorLine} />
        </View>

        <View style={styles.googleContainer}>
          <GoogleButton
            onSuccess={onLoginSuccess}
            disabled={loading}
          />
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>
            ¿Aún no tienes una cuenta?
          </Text>

          <Pressable
            onPress={onRegister}
            disabled={loading}
          >
            <Text style={styles.link}>Crear cuenta</Text>
          </Pressable>
        </View>

        <Text style={styles.footerBrand}>
          ORGANIZA. APRENDE. AVANZA.
        </Text>
      </ScrollView>
    </View>
  );
}

function createStyles(colors: ThemeColors, isLight: boolean) {
  return StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },

    glowContainer: {
      position: 'absolute',
      bottom: -330,
      left: '50%',
      marginLeft: -325,
      width: 650,
      height: 650,
    },

    content: {
      flexGrow: 1,
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: 30,
      paddingTop: 85,
      paddingBottom: 35,
    },

    backButton: {
      position: 'absolute',
      top: 55,
      left: 25,
      zIndex: 10,
      elevation: 10,
      width: 43,
      height: 43,
      borderRadius: 14,
      backgroundColor: colors.surfaceDark,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center',
    },

    logo: {
      width: 135,
      height: 135,
      marginBottom: -3,
    },

    brand: {
      fontFamily: 'BebasNeue_400Regular',
      fontSize: 49,
      color: colors.text,
      textAlign: 'center',
      marginBottom: 16,
      letterSpacing: 1,
    },

    brandAccent: {
      color: colors.primary,
    },

    heading: {
      width: '100%',
      alignItems: 'center',
      marginBottom: 27,
    },

    eyebrow: {
      fontFamily: 'Roboto_700Bold',
      fontSize: 9,
      letterSpacing: 1.8,
      color: colors.primary,
      marginBottom: 8,
    },

    title: {
      fontFamily: 'BebasNeue_400Regular',
      fontSize: 36,
      color: colors.text,
      textAlign: 'center',
      letterSpacing: 0.6,
    },

    subtitle: {
      fontFamily: 'Roboto_400Regular',
      fontSize: 13,
      color: colors.muted,
      textAlign: 'center',
      marginTop: 6,
    },

    form: {
      width: '100%',
      gap: 10,
    },

    label: {
      fontFamily: 'Roboto_700Bold',
      color: colors.text,
      fontSize: 10,
      letterSpacing: 0.8,
      marginTop: 7,
      marginBottom: 1,
    },

    inputContainer: {
      minHeight: 51,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 11,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 12,
      paddingHorizontal: 14,
    },

    input: {
      flex: 1,
      minWidth: 0,
      paddingVertical: 13,
      color: colors.text,
      fontFamily: 'Roboto_400Regular',
      fontSize: 13,
    },

    forgotButton: {
      alignSelf: 'flex-end',
      paddingVertical: 7,
    },

    buttonWrapper: {
      width: '100%',
      marginTop: 23,
      borderRadius: 13,
      overflow: 'hidden',
    },

    buttonDisabled: {
      opacity: 0.6,
    },

    button: {
      minHeight: 51,
      paddingHorizontal: 18,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 10,
    },

    buttonText: {
      fontFamily: 'BebasNeue_400Regular',
      fontSize: 21,
      letterSpacing: 0.7,
      color: colors.white,
    },

    separator: {
      flexDirection: 'row',
      alignItems: 'center',
      width: '100%',
      marginTop: 27,
      marginBottom: 21,
      gap: 13,
    },

    separatorLine: {
      flex: 1,
      height: 1,
      backgroundColor: colors.border,
      opacity: 0.8,
    },

    separatorText: {
      fontFamily: 'Roboto_700Bold',
      color: colors.muted,
      fontSize: 9,
      letterSpacing: 1,
    },

    googleContainer: {
      width: '100%',
      alignItems: 'center',
    },

    footer: {
      flexDirection: 'row',
      justifyContent: 'center',
      alignItems: 'center',
      flexWrap: 'wrap',
      gap: 6,
      marginTop: 25,
    },

    footerText: {
      color: colors.muted,
      fontFamily: 'Roboto_400Regular',
      fontSize: 12,
    },

    link: {
      color: colors.primary,
      fontFamily: 'Roboto_700Bold',
      fontSize: 12,
    },

    footerBrand: {
      marginTop: 27,
      fontFamily: 'Roboto_700Bold',
      fontSize: 8,
      letterSpacing: 1.8,
      color: colors.soft,
    },
  });
}

