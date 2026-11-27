
import { useCallback, useMemo, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Lucide } from '@react-native-vector-icons/lucide';
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';

import type { RootStackParamList } from '../../../navigation/AppNavigator';
import { apiRequest } from '../../../services/api/api';
import {
  logout,
  sendPasswordReset,
  type BackendUser,
} from '../../../services/auth/authService';
import { useAppTheme } from '../../../core/theme/ThemeProvider';
import type { ThemeColors } from '../../../core/theme/colorUtils';
import { FONTS } from '../../../core/theme/fonts';
import NotiUButton from '../../../shared/components/NotiUButton';
import BottomNavigation from '../../home/components/BottomNavigation';
import type { SettingsDto, UpdateSettingsResponse } from '../../../models/settings';
import ReminderSettings from '../components/ReminderSettings';

type Props = NativeStackScreenProps<RootStackParamList, 'Profile'>;

type ProfileDto = {
  id: string;
  name: string;
  bio?: string;
  career: string;
  semester: number;
  university: string;
  avatarUrl?: string;
  interests: string[];
  stats: {
    subjects: number;
    connections: number;
  };
};

type UpdateProfileResponse = {
  message: string;
  profile: ProfileDto;
};

type ProfileSection =
  | 'personal'
  | 'academic'
  | 'security'
  | 'privacy'
  | 'help'
  | 'interests';

export default function ProfileScreen({ navigation }: Props) {
  const { colors, mode } = useAppTheme();
  const isLight = mode === 'light';
  const styles = useMemo(
    () => createStyles(colors, isLight),
    [colors, isLight],
  );

  const [user, setUser] = useState<BackendUser | null>(null);
  const [profile, setProfile] = useState<ProfileDto | null>(null);
  const [settings, setSettings] = useState<SettingsDto | null>(null);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [saving, setSaving] = useState(false);

  const [expanded, setExpanded] = useState<ProfileSection | null>(null);

  const [name, setName] = useState('');
  const [bio, setBio] = useState('');
  const [university, setUniversity] = useState('');
  const [career, setCareer] = useState('');
  const [semester, setSemester] = useState('1');
  const [interestsText, setInterestsText] = useState('');

  const load = useCallback(async () => {
    try {
      const [me, currentSettings, currentProfile] = await Promise.all([
        apiRequest<BackendUser>('/auth/me', { method: 'GET' }),
        apiRequest<SettingsDto>('/settings', { method: 'GET' }),
        apiRequest<ProfileDto>('/profile', { method: 'GET' }),
      ]);

      setUser(me);
      setSettings(currentSettings);
      setProfile(currentProfile);

      setName(currentProfile.name || me.name || '');
      setBio(currentProfile.bio || '');
      setUniversity(currentProfile.university || '');
      setCareer(currentProfile.career || '');
      setSemester(String(currentProfile.semester || 1));
      setInterestsText((currentProfile.interests || []).join(', '));
    } catch (err) {
      Alert.alert(
        'No se pudo cargar tu perfil',
        err instanceof Error ? err.message : 'Inténtalo de nuevo.',
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const toggleSection = (section: ProfileSection) => {
    setExpanded((current) => current === section ? null : section);
  };

  const saveProfile = async () => {
    const parsedSemester = Number(semester);

    if (!name.trim()) {
      Alert.alert('Nombre obligatorio', 'Escribe tu nombre para continuar.');
      return;
    }

    if (
      !Number.isInteger(parsedSemester) ||
      parsedSemester < 1 ||
      parsedSemester > 12
    ) {
      Alert.alert('Semestre inválido', 'El semestre debe estar entre 1 y 12.');
      return;
    }

    const interests = interestsText
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);

    if (
      interests.length > 10 ||
      interests.some((item) => item.length > 30)
    ) {
      Alert.alert(
        'Intereses inválidos',
        'Puedes guardar hasta 10 intereses, con un máximo de 30 caracteres cada uno.',
      );
      return;
    }

    try {
      setSaving(true);

      const response = await apiRequest<UpdateProfileResponse>('/profile', {
        method: 'PATCH',
        body: JSON.stringify({
          name: name.trim(),
          bio: bio.trim(),
          university: university.trim(),
          career: career.trim(),
          semester: parsedSemester,
          interests,
        }),
      });

      setProfile(response.profile);
      setName(response.profile.name);
      setBio(response.profile.bio || '');
      setUniversity(response.profile.university || '');
      setCareer(response.profile.career || '');
      setSemester(String(response.profile.semester));
      setInterestsText(response.profile.interests.join(', '));

      Alert.alert(
        'Perfil actualizado',
        'Tus cambios se guardaron correctamente.',
      );
      setExpanded(null);
    } catch (err) {
      Alert.alert(
        'No se pudo guardar',
        err instanceof Error ? err.message : 'Inténtalo de nuevo.',
      );
    } finally {
      setSaving(false);
    }
  };

  const togglePrivacy = async (showProfileToPeers: boolean) => {
    if (!settings) return;

    const previous = settings;
    const optimistic = {
      ...settings,
      privacy: { showProfileToPeers },
    };

    setSettings(optimistic);

    try {
      const response = await apiRequest<UpdateSettingsResponse>('/settings', {
        method: 'PATCH',
        body: JSON.stringify({
          privacy: { showProfileToPeers },
        }),
      });

      setSettings(response.settings);
    } catch (err) {
      setSettings(previous);
      Alert.alert(
        'No se pudo actualizar la privacidad',
        err instanceof Error ? err.message : 'Inténtalo de nuevo.',
      );
    }
  };

  const recoverPassword = () => {
    if (!user?.email) {
      Alert.alert(
        'Correo no disponible',
        'No encontramos el correo de tu cuenta.',
      );
      return;
    }

    Alert.alert(
      'Recuperar contraseña',
      `Enviaremos un enlace de recuperación a ${user.email}.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Enviar enlace',
          onPress: async () => {
            try {
              await sendPasswordReset(user.email);
              Alert.alert(
                'Correo enviado',
                'Revisa tu bandeja de entrada para continuar con la recuperación.',
              );
            } catch (err) {
              Alert.alert(
                'No se pudo enviar',
                err instanceof Error ? err.message : 'Inténtalo de nuevo.',
              );
            }
          },
        },
      ],
    );
  };

  const confirmLogout = () => {
    Alert.alert(
      'Cerrar sesión',
      '¿Quieres salir de tu cuenta en este celular?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Cerrar sesión',
          style: 'destructive',
          onPress: async () => {
            try {
              setLoggingOut(true);
              await logout();
              navigation.reset({
                index: 0,
                routes: [{ name: 'Welcome' }],
              });
            } catch {
              setLoggingOut(false);
              Alert.alert(
                'No se pudo cerrar sesión',
                'Inténtalo de nuevo.',
              );
            }
          },
        },
      ],
    );
  };

  const initial = (profile?.name || user?.name || user?.email || 'N')
    .charAt(0)
    .toUpperCase();

  const helpItems = useMemo(
    () => [
      {
        question: '¿Cómo organizo mis materias?',
        answer:
          'En Mis materias puedes registrar tus asignaturas, consultar su información y organizar tus actividades.',
      },
      {
        question: '¿Cómo funcionan los recordatorios?',
        answer:
          'Puedes seleccionar hasta cinco anticipaciones diferentes para recibir avisos antes de tus entregas.',
      },
      {
        question: '¿Puedo cambiar los colores de la aplicación?',
        answer:
          'Sí. En Apariencia y tema puedes elegir el modo visual y personalizar el color principal.',
      },
      {
        question: '¿Cómo recupero mi contraseña?',
        answer:
          'Abre Contraseña y seguridad y solicita un enlace de recuperación en tu correo registrado.',
      },
    ],
    [],
  );

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              load();
            }}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        <View style={styles.headingBlock}>
          <View style={styles.titleRow}>
            <View style={styles.titleAccentLine} />
            <Text style={styles.pageTitle}>
              MI <Text style={styles.accent}>PERFIL</Text>
            </Text>
          </View>

          <Text style={styles.pageSubtitle}>
            Tu espacio personal y académico.
          </Text>
        </View>
{loading ? (
          <ActivityIndicator color={colors.primary} style={styles.loader} />
        ) : (
          <>
            <View style={styles.accountCard}>
              <View style={styles.avatarWrapper}>
                {profile?.avatarUrl || user?.photoUrl ? (
                  <Image
                    source={{
                      uri: profile?.avatarUrl || user?.photoUrl || '',
                    }}
                    style={styles.avatarImage}
                  />
                ) : (
                  <View style={styles.avatar}>
                    <Text style={styles.avatarText}>{initial}</Text>
                  </View>
                )}
                <View style={styles.avatarIndicator} />
              </View>

              <View style={styles.accountInfo}>
                <Text style={styles.accountEyebrow}>BIENVENIDA/O A NOTIU</Text>
                <Text style={styles.name} numberOfLines={1}>
                  {profile?.name || user?.name || 'Estudiante'}
                </Text>
                <Text style={styles.email} numberOfLines={2}>
                  {user?.email}
                </Text>
                <View style={styles.studentTag}>
                  <Lucide
                    name="graduation-cap"
                    size={13}
                    color={colors.primary}
                  />
                  <Text style={styles.studentTagText}>MI CUENTA NOTIU</Text>
                </View>
              </View>

              <Pressable
                style={styles.editCircle}
                onPress={() => toggleSection('personal')}
                accessibilityRole="button"
                accessibilityLabel="Editar información personal"
              >
                <Lucide name="pencil" size={17} color={colors.white} />
              </Pressable>
            </View>

            <View style={styles.sectionHeading}>
              <View>
                <Text style={styles.groupEyebrow}>TU RECORRIDO</Text>
                <Text style={styles.groupTitle}>MI ACTIVIDAD</Text>
              </View>
              <Lucide
                name="chart-no-axes-column-increasing"
                size={21}
                color={colors.primary}
              />
            </View>

            <View style={styles.statsRow}>
              <StatCard
                icon="book-open"
                value={String(profile?.stats.subjects ?? 0)}
                label="MATERIAS"
              />
              <StatCard
                icon="users"
                value={String(profile?.stats.connections ?? 0)}
                label="CONEXIONES"
              />
              <StatCard
                icon="calendar-days"
                value={String(profile?.semester ?? 1)}
                label="SEMESTRE"
              />
            </View>

            <SectionTitle
              eyebrow="TUS DATOS"
              title="MI INFORMACIÓN"
              icon="user-round"
            />

            <View style={styles.menuCard}>
              <SectionHeader
                icon="user-round"
                title="Información personal"
                subtitle="Nombre y presentación"
                expanded={expanded === 'personal'}
                onPress={() => toggleSection('personal')}
              />

              {expanded === 'personal' && (
                <View style={styles.sectionBody}>
                  <Field
                    label="Nombre completo"
                    value={name}
                    onChangeText={setName}
                  />
                  <Field
                    label="Biografía"
                    value={bio}
                    onChangeText={setBio}
                    multiline
                    placeholder="Cuéntanos un poco sobre ti..."
                  />
                  <View style={styles.readOnlyField}>
                    <Text style={styles.fieldLabel}>
                      CORREO ELECTRÓNICO
                    </Text>
                    <Text style={styles.readOnlyText}>
                      {user?.email || 'No disponible'}
                    </Text>
                    <Text style={styles.fieldHint}>
                      El correo está vinculado a tu cuenta de acceso.
                    </Text>
                  </View>
                  <NotiUButton
                    title="guardar información"
                    icon="save"
                    loading={saving}
                    onPress={saveProfile}
                  />
                </View>
              )}

              <View style={styles.divider} />

              <SectionHeader
                icon="graduation-cap"
                title="Información académica"
                subtitle="Universidad, carrera y semestre"
                expanded={expanded === 'academic'}
                onPress={() => toggleSection('academic')}
              />

              {expanded === 'academic' && (
                <View style={styles.sectionBody}>
                  <Field
                    label="Universidad o institución"
                    value={university}
                    onChangeText={setUniversity}
                    placeholder="Tu universidad"
                  />
                  <Field
                    label="Carrera"
                    value={career}
                    onChangeText={setCareer}
                    placeholder="Tu carrera"
                  />
                  <Field
                    label="Semestre"
                    value={semester}
                    onChangeText={setSemester}
                    keyboardType="number-pad"
                    placeholder="1 - 12"
                  />
                  <NotiUButton
                    title="guardar información"
                    icon="save"
                    loading={saving}
                    onPress={saveProfile}
                  />
                </View>
              )}

              <View style={styles.divider} />

              <SectionHeader
                icon="sparkles"
                title="Mis intereses"
                subtitle="Temas que te gustan y te identifican"
                expanded={expanded === 'interests'}
                onPress={() => toggleSection('interests')}
              />

              {expanded === 'interests' && (
                <View style={styles.sectionBody}>
                  <Field
                    label="INTERESES"
                    value={interestsText}
                    onChangeText={setInterestsText}
                    multiline
                    placeholder="Ej. lectura, programación, diseño"
                  />
                  <Text style={styles.fieldHint}>
                    Separa cada interés con una coma. Máximo 10.
                  </Text>
                  <NotiUButton
                    title="guardar intereses"
                    icon="save"
                    loading={saving}
                    onPress={saveProfile}
                  />
                  <View style={styles.interestChips}>
                    {(profile?.interests || []).map((interest, index) => (
                      <View
                        key={`${interest}-${index}`}
                        style={styles.interestChip}
                      >
                        <Text style={styles.interestText}>{interest}</Text>
                      </View>
                    ))}
                  </View>
                </View>
              )}
            </View>

            <SectionTitle
              eyebrow="PERSONALIZA TU EXPERIENCIA"
              title="PREFERENCIAS Y SEGURIDAD"
              icon="sliders-horizontal"
            />

            <View style={styles.menuCard}>
              <SectionHeader
                icon="lock-keyhole"
                title="Contraseña y seguridad"
                subtitle="Recupera el acceso a tu cuenta"
                expanded={expanded === 'security'}
                onPress={() => toggleSection('security')}
              />

              {expanded === 'security' && (
                <View style={styles.sectionBody}>
                  <View style={styles.infoBanner}>
                    <View style={styles.infoIcon}>
                      <Lucide
                        name="shield-check"
                        size={21}
                        color={colors.primary}
                      />
                    </View>
                    <Text style={styles.infoBannerText}>
                      Tu cuenta utiliza Firebase Authentication para proteger
                      tu acceso.
                    </Text>
                  </View>
                  <NotiUButton
                    title="recuperar contraseña"
                    icon="mail"
                    variant="outline"
                    onPress={recoverPassword}
                  />
                </View>
              )}

              <View style={styles.divider} />

              <SectionHeader
                icon="eye"
                title="Privacidad"
                subtitle="Controla quién puede ver tu perfil"
                expanded={expanded === 'privacy'}
                onPress={() => toggleSection('privacy')}
              />

              {expanded === 'privacy' && settings && (
                <View style={styles.sectionBody}>
                  <View style={styles.privacyRow}>
                    <View style={styles.privacyTextContainer}>
                      <Text style={styles.fieldTitle}>
                        Mostrar mi perfil a otros estudiantes
                      </Text>
                      <Text style={styles.fieldHint}>
                        Permite que otros estudiantes puedan consultar tu
                        perfil.
                      </Text>
                    </View>
                    <Switch
                      value={settings.privacy.showProfileToPeers}
                      onValueChange={togglePrivacy}
                      trackColor={{
                        false: colors.border,
                        true: colors.primaryDark,
                      }}
                      thumbColor={
                        settings.privacy.showProfileToPeers
                          ? colors.primary
                          : isLight
                            ? '#FFFFFF'
                            : colors.muted
                      }
                    />
                  </View>
                </View>
              )}

              <View style={styles.divider} />

              <MenuRow
                icon="palette"
                title="Apariencia y tema"
                subtitle="Personaliza los colores y el modo visual"
                onPress={() => navigation.navigate('Appearance')}
              />

              <View style={styles.divider} />

              <MenuRow
                icon="link"
                title="Conexiones"
                subtitle="Moodle y Google Classroom"
                onPress={() => navigation.navigate('Integrations')}
              />

              <View style={styles.divider} />

              <MenuRow
                icon="bell"
                title="Notificaciones"
                subtitle="Historial de avisos"
                onPress={() => navigation.navigate('Notifications')}
              />
            </View>

            {settings && (
              <>
                <SectionTitle
                  eyebrow="MANTENTE AL DÍA"
                  title="MIS AVISOS"
                  icon="bell-ring"
                />
                <ReminderSettings
                  settings={settings}
                  onChange={setSettings}
                />
              </>
            )}

            <SectionTitle
              eyebrow="ESTAMOS PARA AYUDARTE"
              title="AYUDA"
              icon="circle-help"
            />

            <View style={styles.menuCard}>
              <SectionHeader
                icon="messages-square"
                title="Centro de ayuda"
                subtitle="Respuestas a preguntas frecuentes"
                expanded={expanded === 'help'}
                onPress={() => toggleSection('help')}
              />

              {expanded === 'help' && (
                <View style={styles.sectionBody}>
                  {helpItems.map((item, index) => (
                    <HelpItem
                      key={item.question}
                      question={item.question}
                      answer={item.answer}
                      last={index === helpItems.length - 1}
                    />
                  ))}
                </View>
              )}
            </View>

            <View style={styles.logoutContainer}>
              <NotiUButton
                title="cerrar sesión"
                icon="log-out"
                variant="outline"
                loading={loggingOut}
                onPress={confirmLogout}
              />
              <Text style={styles.versionText}>
                NOTIU · TU ESPACIO ACADÉMICO
              </Text>
            </View>
          </>
        )}
      </ScrollView>

      <BottomNavigation
        activeScreen="Profile"
        onHome={() => navigation.navigate('Home')}
        onSubjects={() => navigation.navigate('Subjects')}
        onTasks={() => navigation.navigate('Tasks')}
      />
    </View>
  );
}

type StatCardProps = {
  icon: 'book-open' | 'users' | 'calendar-days';
  value: string;
  label: string;
};

function StatCard({ icon, value, label }: StatCardProps) {
  const { colors, mode } = useAppTheme();
  const styles = useMemo(
    () => createStyles(colors, mode === 'light'),
    [colors, mode],
  );

  return (
    <View style={styles.statCard}>
      <View style={styles.statIcon}>
        <Lucide name={icon} size={18} color={colors.primary} />
      </View>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

type SectionTitleProps = {
  eyebrow: string;
  title: string;
  icon: 'user-round' | 'sliders-horizontal' | 'bell-ring' | 'circle-help';
};

function SectionTitle({ eyebrow, title, icon }: SectionTitleProps) {
  const { colors, mode } = useAppTheme();
  const styles = useMemo(
    () => createStyles(colors, mode === 'light'),
    [colors, mode],
  );

  return (
    <View style={styles.sectionTitleRow}>
      <View style={styles.sectionTitleText}>
        <Text style={styles.groupEyebrow}>{eyebrow}</Text>
        <Text style={styles.groupTitle}>{title}</Text>
      </View>
      <View style={styles.sectionTitleIcon}>
        <Lucide name={icon} size={19} color={colors.primary} />
      </View>
    </View>
  );
}

type SectionHeaderProps = {
  icon:
    | 'user-round'
    | 'graduation-cap'
    | 'lock-keyhole'
    | 'eye'
    | 'circle-help'
    | 'sparkles'
    | 'messages-square';
  title: string;
  subtitle: string;
  expanded: boolean;
  onPress: () => void;
};

function SectionHeader({
  icon,
  title,
  subtitle,
  expanded,
  onPress,
}: SectionHeaderProps) {
  const { colors, mode } = useAppTheme();
  const styles = useMemo(
    () => createStyles(colors, mode === 'light'),
    [colors, mode],
  );

  return (
    <Pressable
      style={styles.sectionHeader}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ expanded }}
    >
      <View style={styles.menuIcon}>
        <Lucide name={icon} size={19} color={colors.primary} />
      </View>
      <View style={styles.sectionHeaderText}>
        <Text style={styles.menuTitle}>{title}</Text>
        <Text style={styles.menuSubtitle}>{subtitle}</Text>
      </View>
      <View style={styles.chevronContainer}>
        <Lucide
          name={expanded ? 'chevron-up' : 'chevron-down'}
          size={18}
          color={colors.primary}
        />
      </View>
    </Pressable>
  );
}

type MenuRowProps = {
  icon: 'link' | 'bell' | 'palette';
  title: string;
  subtitle: string;
  onPress: () => void;
};

function MenuRow({ icon, title, subtitle, onPress }: MenuRowProps) {
  const { colors, mode } = useAppTheme();
  const styles = useMemo(
    () => createStyles(colors, mode === 'light'),
    [colors, mode],
  );

  return (
    <Pressable
      style={styles.sectionHeader}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={title}
    >
      <View style={styles.menuIcon}>
        <Lucide name={icon} size={19} color={colors.primary} />
      </View>
      <View style={styles.sectionHeaderText}>
        <Text style={styles.menuTitle}>{title}</Text>
        <Text style={styles.menuSubtitle}>{subtitle}</Text>
      </View>
      <View style={styles.chevronContainer}>
        <Lucide name="chevron-right" size={18} color={colors.primary} />
      </View>
    </Pressable>
  );
}

type FieldProps = {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  multiline?: boolean;
  keyboardType?: 'default' | 'number-pad';
  placeholder?: string;
};

function Field({
  label,
  value,
  onChangeText,
  multiline = false,
  keyboardType = 'default',
  placeholder,
}: FieldProps) {
  const { colors, mode } = useAppTheme();
  const styles = useMemo(
    () => createStyles(colors, mode === 'light'),
    [colors, mode],
  );

  return (
    <View style={styles.fieldContainer}>
      <Text style={styles.fieldLabel}>{label.toUpperCase()}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder || label}
        placeholderTextColor={colors.soft}
        style={[styles.input, multiline && styles.multilineInput]}
        multiline={multiline}
        textAlignVertical={multiline ? 'top' : 'center'}
        keyboardType={keyboardType}
        maxLength={multiline ? 300 : 100}
        editable
      />
    </View>
  );
}

type HelpItemProps = {
  question: string;
  answer: string;
  last: boolean;
};

function HelpItem({ question, answer, last }: HelpItemProps) {
  const { colors, mode } = useAppTheme();
  const styles = useMemo(
    () => createStyles(colors, mode === 'light'),
    [colors, mode],
  );
  const [open, setOpen] = useState(false);

  return (
    <View style={!last && styles.helpDivider}>
      <Pressable
        style={styles.helpQuestion}
        onPress={() => setOpen((current) => !current)}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
      >
        <Text style={styles.helpQuestionText}>{question}</Text>
        <View style={styles.helpIcon}>
          <Lucide
            name={open ? 'minus' : 'plus'}
            size={16}
            color={colors.primary}
          />
        </View>
      </Pressable>
      {open && <Text style={styles.helpAnswer}>{answer}</Text>}
    </View>
  );
}

const createStyles = (colors: ThemeColors, isLight: boolean) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    content: {
      paddingTop: 62,
      paddingHorizontal: 22,
      paddingBottom: 125,
    },
    headingBlock: {
      marginBottom: 19,
    },
    titleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 9,
      marginBottom: 5,
    },
    titleAccentLine: {
      width: 4,
      height: 31,
      borderRadius: 3,
      backgroundColor: '#DB324C',
    },
    pageTitle: {
      fontFamily: FONTS.title,
      fontSize: 31,
      color: colors.text,
      letterSpacing: 1,
    },
    accent: {
      color: colors.primary,
    },
    pageSubtitle: {
      fontFamily: FONTS.body,
      fontSize: 14,
      color: colors.muted,
      marginTop: 1,
    },
    loader: {
      marginTop: 35,
    },
    accountCard: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 13,
      backgroundColor: isLight ? '#FCE5E8' : colors.surfaceDark,
      borderRadius: 21,
      borderWidth: 1,
      borderColor: isLight ? '#E9BFC6' : colors.border,
      padding: 16,
      marginBottom: 26,
      shadowColor: isLight ? '#8B3045' : '#000000',
      shadowOffset: { width: 0, height: 5 },
      shadowOpacity: isLight ? 0.08 : 0.18,
      shadowRadius: 12,
      elevation: 3,
    },
    avatarWrapper: {
      position: 'relative',
    },
    avatar: {
      width: 62,
      height: 62,
      borderRadius: 31,
      backgroundColor: colors.primaryDark,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 2,
      borderColor: isLight ? '#E7AAB5' : colors.border,
    },
    avatarImage: {
      width: 62,
      height: 62,
      borderRadius: 31,
      backgroundColor: colors.surface,
      borderWidth: 2,
      borderColor: isLight ? '#E7AAB5' : colors.border,
    },
    avatarText: {
      fontFamily: FONTS.title,
      fontSize: 31,
      color: '#FFFFFF',
    },
    avatarIndicator: {
      position: 'absolute',
      width: 12,
      height: 12,
      borderRadius: 6,
      bottom: 1,
      right: 1,
      backgroundColor: isLight ? '#DB324C' : '#E47D9B',
      borderWidth: 2,
      borderColor: isLight ? '#FCE5E8' : colors.surfaceDark,
    },
    accountInfo: {
      flex: 1,
    },
    accountEyebrow: {
      fontFamily: FONTS.bodyBold,
      fontSize: 8,
      letterSpacing: 1,
      color: colors.primary,
      marginBottom: 3,
    },
    name: {
      fontFamily: FONTS.title,
      fontSize: 24,
      color: colors.text,
    },
    email: {
      fontFamily: FONTS.body,
      fontSize: 12,
      color: colors.muted,
      marginTop: 2,
    },
    studentTag: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      marginTop: 8,
    },
    studentTagText: {
      fontFamily: FONTS.bodyBold,
      fontSize: 9,
      letterSpacing: 1,
      color: colors.primary,
    },
    editCircle: {
      width: 35,
      height: 35,
      borderRadius: 18,
      backgroundColor: colors.primaryDark,
      alignItems: 'center',
      justifyContent: 'center',
    },
    sectionHeading: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 11,
    },
    sectionHeadingText: {
      flex: 1,
    },
    groupEyebrow: {
      fontFamily: FONTS.bodyBold,
      fontSize: 9,
      color: colors.muted,
      letterSpacing: 1.5,
      marginBottom: 2,
    },
    groupTitle: {
      fontFamily: FONTS.title,
      fontSize: 21,
      color: colors.primary,
      letterSpacing: 0.8,
    },
    sectionTitleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginTop: 7,
      marginBottom: 12,
    },
    sectionTitleText: {
      flex: 1,
    },
    sectionTitleIcon: {
      width: 37,
      height: 37,
      borderRadius: 13,
      backgroundColor: isLight ? '#FCE5E8' : colors.surface,
      borderWidth: 1,
      borderColor: isLight ? '#E9BFC6' : colors.border,
      alignItems: 'center',
      justifyContent: 'center',
      marginLeft: 10,
    },
    statsRow: {
      flexDirection: 'row',
      gap: 9,
      marginBottom: 23,
    },
    statCard: {
      flex: 1,
      minHeight: 112,
      backgroundColor: isLight ? '#FCE5E8' : colors.surfaceDark,
      borderWidth: 1,
      borderColor: isLight ? '#E9BFC6' : colors.border,
      borderRadius: 17,
      paddingVertical: 12,
      paddingHorizontal: 5,
      alignItems: 'center',
      justifyContent: 'center',
      shadowColor: isLight ? '#8B3045' : '#000000',
      shadowOffset: { width: 0, height: 3 },
      shadowOpacity: isLight ? 0.06 : 0.15,
      shadowRadius: 7,
      elevation: 2,
    },
    statIcon: {
      width: 33,
      height: 33,
      borderRadius: 11,
      backgroundColor: isLight ? '#F9D1D7' : colors.primaryDeep,
      alignItems: 'center',
      justifyContent: 'center',
    },
    statValue: {
      fontFamily: FONTS.title,
      fontSize: 27,
      color: colors.text,
      marginTop: 5,
    },
    statLabel: {
      fontFamily: FONTS.bodyBold,
      fontSize: 9,
      color: colors.muted,
      letterSpacing: 0.5,
      textAlign: 'center',
    },
    menuCard: {
      backgroundColor: isLight ? '#FCE5E8' : colors.surfaceDark,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: isLight ? '#E9BFC6' : colors.border,
      paddingHorizontal: 15,
      paddingVertical: 5,
      marginBottom: 22,
      shadowColor: isLight ? '#8B3045' : '#000000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: isLight ? 0.06 : 0.16,
      shadowRadius: 9,
      elevation: 2,
    },
    sectionHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingVertical: 14,
    },
    sectionHeaderText: {
      flex: 1,
    },
    menuIcon: {
      width: 41,
      height: 41,
      borderRadius: 13,
      backgroundColor: isLight ? '#F9D1D7' : colors.primaryDeep,
      borderWidth: isLight ? 1 : 0,
      borderColor: isLight ? '#E8B4BE' : 'transparent',
      alignItems: 'center',
      justifyContent: 'center',
    },
    menuTitle: {
      fontFamily: FONTS.medium,
      fontSize: 14,
      color: colors.text,
    },
    menuSubtitle: {
      fontFamily: FONTS.body,
      fontSize: 11,
      color: colors.muted,
      marginTop: 3,
    },
    chevronContainer: {
      width: 28,
      height: 28,
      borderRadius: 10,
      backgroundColor: isLight ? '#F9D1D7' : colors.surface,
      alignItems: 'center',
      justifyContent: 'center',
    },
    divider: {
      height: 1,
      backgroundColor: isLight ? '#E9BFC6' : colors.border,
    },
    sectionBody: {
      paddingHorizontal: 3,
      paddingBottom: 16,
      gap: 13,
    },
    fieldContainer: {
      gap: 7,
    },
    fieldLabel: {
      fontFamily: FONTS.bodyBold,
      fontSize: 10,
      letterSpacing: 0.8,
      color: colors.muted,
    },
    input: {
      minHeight: 46,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: isLight ? '#D8AAB2' : colors.border,
      backgroundColor: isLight ? '#FFF5F6' : colors.background,
      paddingHorizontal: 13,
      color: colors.text,
      fontFamily: FONTS.body,
      fontSize: 14,
    },
    multilineInput: {
      minHeight: 90,
      paddingTop: 12,
    },
    readOnlyField: {
      backgroundColor: isLight ? '#FFF5F6' : colors.background,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: isLight ? '#D8AAB2' : colors.border,
      padding: 13,
      gap: 6,
    },
    readOnlyText: {
      color: colors.text,
      fontFamily: FONTS.medium,
      fontSize: 14,
    },
    fieldHint: {
      fontFamily: FONTS.body,
      color: colors.muted,
      fontSize: 11,
      lineHeight: 16,
    },
    fieldTitle: {
      color: colors.text,
      fontFamily: FONTS.medium,
      fontSize: 13,
    },
    privacyRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },
    privacyTextContainer: {
      flex: 1,
      gap: 5,
    },
    infoBanner: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      backgroundColor: isLight ? '#F9D1D7' : colors.background,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: isLight ? '#E9BFC6' : colors.border,
      padding: 13,
    },
    infoIcon: {
      width: 35,
      height: 35,
      borderRadius: 11,
      backgroundColor: isLight ? '#FCE5E8' : colors.surface,
      alignItems: 'center',
      justifyContent: 'center',
    },
    infoBannerText: {
      flex: 1,
      color: colors.muted,
      fontFamily: FONTS.body,
      fontSize: 12,
      lineHeight: 18,
    },
    interestChips: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 7,
    },
    interestChip: {
      backgroundColor: isLight ? '#F9D1D7' : colors.primaryDeep,
      borderWidth: 1,
      borderColor: isLight ? '#E8B4BE' : colors.border,
      borderRadius: 15,
      paddingHorizontal: 11,
      paddingVertical: 7,
    },
    interestText: {
      fontFamily: FONTS.medium,
      color: colors.text,
      fontSize: 11,
    },
    helpQuestion: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 10,
      paddingVertical: 13,
    },
    helpQuestionText: {
      flex: 1,
      fontFamily: FONTS.medium,
      fontSize: 13,
      color: colors.text,
    },
    helpIcon: {
      width: 27,
      height: 27,
      borderRadius: 9,
      backgroundColor: isLight ? '#F9D1D7' : colors.surface,
      alignItems: 'center',
      justifyContent: 'center',
    },
    helpAnswer: {
      fontFamily: FONTS.body,
      fontSize: 12,
      lineHeight: 19,
      color: colors.muted,
      paddingBottom: 13,
      paddingRight: 8,
    },
    helpDivider: {
      borderBottomWidth: 1,
      borderBottomColor: isLight ? '#E9BFC6' : colors.border,
    },
    logoutContainer: {
      marginTop: 3,
      gap: 13,
    },
    versionText: {
      fontFamily: FONTS.medium,
      fontSize: 9,
      letterSpacing: 1.3,
      color: colors.soft,
      textAlign: 'center',
      marginTop: 5,
    },
  });
