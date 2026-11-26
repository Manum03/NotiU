import { useState } from 'react';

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

// registro con firebase auth
import {
  getAuthErrorMessage,
  logout,
  registerWithEmail,
} from '../../../services/auth/authService';
import GoogleButton from '../components/GoogleButton';

type Props = {
  onBack: () => void;
  onLogin: () => void;
  // con google la cuenta ya queda con sesion, entra directo al inicio
  onGoogleSuccess: () => void;
};

export default function RegisterScreen({ onBack, onLogin, onGoogleSuccess }: Props) {
  // datos del formulario
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // modal de exito y estado del boton
  const [modalVisible, setModalVisible] = useState(false);
  const [loading, setLoading] = useState(false);

  // registra al usuario
  const handleRegister = async () => {
    // que no haya campos vacios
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

    // formato del correo
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(email.trim())) {
      Alert.alert(
        'Correo no válido',
        'Ingresa una dirección de correo electrónico válida.'
      );
      return;
    }

    // largo minimo de la contrasena
    if (password.length < 8) {
      Alert.alert(
        'Contraseña muy corta',
        'La contraseña debe tener mínimo 8 caracteres.'
      );
      return;
    }

    // que las contrasenas coincidan
    if (password !== confirmPassword) {
      Alert.alert(
        'Las contraseñas no coinciden',
        'Verifica que ambas contraseñas sean iguales.'
      );
      return;
    }

    try {
      setLoading(true);

      // crea la cuenta en firebase y la registra en el backend
      await registerWithEmail(
        fullName.trim(),
        email.trim().toLowerCase(),
        password
      );

      // firebase deja la sesion abierta al registrar, la cierro para que
      // el estudiante inicie sesion despues de crear la cuenta
      await logout();

      // muestra la confirmacion, la sesion se inicia despues
      setModalVisible(true);
    } catch (error: unknown) {
      console.error('Error al registrar usuario:', error);
      Alert.alert('No se pudo crear la cuenta', getAuthErrorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {/* resplandor circular */}
      <View style={styles.glow} pointerEvents="none">
        <Svg width={650} height={650} viewBox="0 0 650 650">
          <Defs>
            <RadialGradient
              id="registerGlow"
              cx="50%"
              cy="50%"
              r="50%"
            >
              <Stop offset="0%" stopColor="#AA0330" stopOpacity="0.8" />
              <Stop offset="35%" stopColor="#800427" stopOpacity="0.5" />
              <Stop offset="70%" stopColor="#4E021A" stopOpacity="0.22" />
              <Stop offset="100%" stopColor="#10060A" stopOpacity="0" />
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

      {/* boton volver */}
      <Pressable style={styles.backButton} onPress={onBack}>
        <Lucide name="arrow-left" size={21} color="#E9DDD3" />
      </Pressable>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* logo */}
        <Image
          source={require('../../../assets/images/logonotiU.png')}
          style={styles.logo}
          resizeMode="contain"
        />

        {/* nombre de la app */}
        <Text style={styles.appName}>
          Noti<Text style={styles.appNameU}>U</Text>
        </Text>

        {/* titulo y subtitulo */}
        <View style={styles.header}>
          <Text style={styles.title}>crear cuenta</Text>

          <Text style={styles.subtitle}>
            Completa tus datos para comenzar.
          </Text>
        </View>

        {/* formulario */}
        <View style={styles.form}>
          {/* nombre completo */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Nombre completo</Text>

            <TextInput
              style={styles.input}
              placeholder="Ingresa tu nombre"
              placeholderTextColor="#9C484F"
              autoCapitalize="words"
              value={fullName}
              onChangeText={setFullName}
              editable={!loading}
            />
          </View>

          {/* correo */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Correo electrónico</Text>

            <TextInput
              style={styles.input}
              placeholder="Ejemplo@correo.com"
              placeholderTextColor="#9C484F"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              value={email}
              onChangeText={setEmail}
              editable={!loading}
            />
          </View>

          {/* contrasena */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Contraseña</Text>

            <TextInput
              style={styles.input}
              placeholder="Mínimo 8 caracteres"
              placeholderTextColor="#9C484F"
              secureTextEntry
              value={password}
              onChangeText={setPassword}
              editable={!loading}
            />
          </View>

          {/* confirmar contrasena */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Confirmar contraseña</Text>

            <TextInput
              style={styles.input}
              placeholder="Repite tu contraseña"
              placeholderTextColor="#9C484F"
              secureTextEntry
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              editable={!loading}
            />
          </View>
        </View>

        {/* boton crear cuenta */}
        <Pressable
          style={[
            styles.buttonWrapper,
            loading && { opacity: 0.6 },
          ]}
          onPress={handleRegister}
          disabled={loading}
        >
          <LinearGradient
            colors={['#AA0330', '#800427', '#260A13']}
            locations={[0, 0.55, 1]}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={styles.button}
          >
            {loading ? (
              <ActivityIndicator color="#E9DDD3" />
            ) : (
              <Text style={styles.buttonText}>
                crear mi cuenta
              </Text>
            )}
          </LinearGradient>
        </Pressable>

        {/* continuar con google (necesita development build) */}
        <GoogleButton onSuccess={onGoogleSuccess} disabled={loading} />

        {/* ir a iniciar sesion */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>
            ¿Ya tienes una cuenta?
          </Text>

          <Pressable onPress={onLogin} disabled={loading}>
            <Text style={styles.loginLink}>Inicia sesión</Text>
          </Pressable>
        </View>
      </ScrollView>

      {/* modal de registro exitoso */}
      <Modal
        visible={modalVisible}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <LinearGradient
            colors={['#AA0330', '#800427', '#260A13']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.modalBorder}
          >
            <View style={styles.modalCard}>
              {/* icono */}
              <View style={styles.modalIcon}>
                <Lucide name="check" size={29} color="#E9DDD3" />
              </View>

              {/* encabezado */}
              <Text style={styles.modalEyebrow}>NOTIU</Text>

              <Text style={styles.modalTitle}>
                ¡Cuenta creada correctamente!
              </Text>

              <View style={styles.modalDivider} />

              {/* mensaje */}
              <Text style={styles.modalMessage}>
                Tu cuenta se creó correctamente. Ya puedes iniciar
                sesión con tu correo electrónico y contraseña.
              </Text>

              {/* boton para ir al login */}
              <Pressable
                style={styles.modalButtonWrapper}
                onPress={() => {
                  setModalVisible(false);
                  onLogin();
                }}
              >
                <LinearGradient
                  colors={['#AA0330', '#800427', '#260A13']}
                  start={{ x: 0, y: 0.5 }}
                  end={{ x: 1, y: 0.5 }}
                  style={styles.modalButton}
                >
                  <Text style={styles.modalButtonText}>
                    ir a iniciar sesión
                  </Text>
                </LinearGradient>
              </Pressable>
            </View>
          </LinearGradient>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

// estilos
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#10060A',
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
    backgroundColor: 'rgba(43, 17, 21, 0.90)',
    borderWidth: 1,
    borderColor: '#AA0330',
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
    color: '#E9DDD3',
    marginTop: -5,
  },

  appNameU: {
    color: '#AA0330',
  },

  header: {
    width: '100%',
    marginTop: 12,
    marginBottom: 24,
  },

  title: {
    fontFamily: 'BebasNeue_400Regular',
    fontSize: 29,
    color: '#E9DDD3',
  },

  subtitle: {
    fontFamily: 'Roboto_400Regular',
    fontSize: 12,
    color: '#9C7779',
    marginTop: 2,
  },

  form: {
    width: '100%',
    gap: 15,
  },

  inputGroup: {
    width: '100%',
  },

  label: {
    fontFamily: 'Roboto_400Regular',
    fontSize: 12,
    color: '#E9DDD3',
    marginBottom: 7,
  },

  input: {
    width: '100%',
    height: 48,
    borderRadius: 14,
    backgroundColor: '#2B1115',
    borderWidth: 1,
    borderColor: '#800427',
    paddingHorizontal: 16,
    color: '#E9DDD3',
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
    alignItems: 'center',
    justifyContent: 'center',
  },

  buttonText: {
    fontFamily: 'BebasNeue_400Regular',
    fontSize: 20,
    color: '#E9DDD3',
  },

  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
    marginTop: 22,
    gap: 6,
  },

  footerText: {
    fontFamily: 'Roboto_400Regular',
    fontSize: 11,
    color: '#C9B8B1',
  },

  loginLink: {
    fontFamily: 'Roboto_400Regular',
    fontSize: 12,
    color: '#AA0330',
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.78)',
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
    backgroundColor: '#16080E',
    borderRadius: 22,
    paddingHorizontal: 25,
    paddingVertical: 30,
    alignItems: 'center',
  },

  modalIcon: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: '#2B1115',
    borderWidth: 1,
    borderColor: '#AA0330',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },

  modalEyebrow: {
    fontFamily: 'BebasNeue_400Regular',
    fontSize: 14,
    letterSpacing: 2,
    color: '#AA0330',
    marginBottom: 9,
  },

  modalTitle: {
    fontFamily: 'BebasNeue_400Regular',
    fontSize: 27,
    color: '#E9DDD3',
    textAlign: 'center',
  },

  modalDivider: {
    width: 55,
    height: 2,
    backgroundColor: '#AA0330',
    borderRadius: 5,
    marginVertical: 17,
  },

  modalMessage: {
    fontFamily: 'Roboto_400Regular',
    fontSize: 13,
    lineHeight: 23,
    color: '#C9B8B1',
    textAlign: 'center',
  },

  modalButtonWrapper: {
    width: '100%',
    borderRadius: 12,
    overflow: 'hidden',
    marginTop: 25,
  },

  modalButton: {
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },

  modalButtonText: {
    fontFamily: 'BebasNeue_400Regular',
    fontSize: 19,
    color: '#E9DDD3',
  },
});
