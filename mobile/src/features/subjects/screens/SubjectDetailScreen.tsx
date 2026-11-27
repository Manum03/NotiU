
import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Lucide } from '@react-native-vector-icons/lucide';
import { useFocusEffect } from '@react-navigation/native';

import type { RootStackParamList } from '../../../navigation/AppNavigator';
import { apiRequest } from '../../../services/api/api';
import { getSession } from '../../../services/storage/authStorage';
import {
  ACTIVITY_LABEL,
  PRIORITY_LABEL,
  STATUS_COLOR,
  STATUS_LABEL,
  formatLongDate,
  formatTime,
  SubjectPriority,
} from '../types';
import { useAppTheme } from '../../../core/theme/ThemeProvider';
import type { ThemeColors } from '../../../core/theme/colorUtils';

type Props = NativeStackScreenProps<RootStackParamList, 'SubjectDetail'>;

type SubjectDetailColors = ThemeColors & {
  card: string;
  wine: string;
  brightWine: string;
};

function getSubjectColors(
  colors: ThemeColors,
): SubjectDetailColors {
  return {
    ...colors,
    card: colors.surface,
    wine: colors.primaryDark,
    brightWine: colors.primary,
  };
}

const PRIORITY_TONES: Record<SubjectPriority, string> = {
  alta: '#E0A2B0',
  media: '#EBB68D',
  baja: '#B5D3A3',
  sin_fecha: '#BFA6DB',
};

type StatusTone = {
  accent: string;
  card: string;
  border: string;
  hero?: readonly [string, string, string];
  pill?: string;
  text?: string;
  muted?: string;
};

type SubjectStatus = 'cursando' | 'pendiente' | 'aprobada';

const LIGHT_STATUS_TONES: Record<SubjectStatus, StatusTone> = {
  cursando: {
    accent: '#AA0330',
    card: '#FCE5E8',
    border: '#DB8A9B',
    hero: ['#F9DCE3', '#F3C9D5', '#EFC0CD'],
    pill: '#AA0330',
    text: '#260A13',
    muted: '#6B303B',
  },
  pendiente: {
    accent: '#985335',
    card: '#FCE9DC',
    border: '#D6A17D',
    hero: ['#F9E6D9', '#F2D8C5', '#EBD0B8'],
    pill: '#985335',
    text: '#402016',
    muted: '#79513F',
  },
  aprobada: {
    accent: '#705080',
    card: '#F1E8F6',
    border: '#BDA0D4',
    hero: ['#F0E7F5', '#E5D9EF', '#DCCBE9'],
    pill: '#705080',
    text: '#38283F',
    muted: '#705C7B',
  },
};

const DARK_STATUS_TONES: Record<SubjectStatus, StatusTone> = {
  cursando: {
    accent: '#E47D9B',
    card: '#351321',
    border: '#87415A',
  },
  pendiente: {
    accent: '#E5A16F',
    card: '#352018',
    border: '#805039',
  },
  aprobada: {
    accent: '#BDA0D4',
    card: '#302139',
    border: '#70517F',
  },
};

export default function SubjectDetailScreen({
  navigation,
  route,
}: Props) {
  const { colors, mode } = useAppTheme();
  const isLight = mode === 'light';

  const COLORS = getSubjectColors(colors);

  const styles = useMemo(
    () => createStyles(COLORS, isLight),
    [COLORS, isLight],
  );

  const [subject, setSubject] = useState(route.params.subject);
  const [saving, setSaving] = useState(false);

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;

      const loadSubject = async () => {
        try {
          const session = await getSession();

          if (!session?.token) {
            throw new Error('No se encontró una sesión activa.');
          }

          const updatedSubject = await apiRequest<typeof subject>(
            `/subjects/${route.params.subject.id}`,
            {
              method: 'GET',
              token: session.token,
            },
          );

          if (!cancelled) {
            setSubject(updatedSubject);
          }
        } catch (err) {
          if (!cancelled) {
            Alert.alert(
              'No se pudo actualizar la materia',
              err instanceof Error ? err.message : 'Intenta de nuevo.',
            );
          }
        }
      };

      loadSubject();

      return () => {
        cancelled = true;
      };
    }, [route.params.subject.id]),
  );

  const deleteSubject = async () => {
    try {
      setSaving(true);

      const session = await getSession();

      if (!session?.token) {
        throw new Error('No se encontró una sesión activa.');
      }

      await apiRequest<unknown>(`/subjects/${subject.id}`, {
        method: 'DELETE',
        token: session.token,
      });

      navigation.goBack();
    } catch (err) {
      Alert.alert(
        'No se pudo eliminar',
        err instanceof Error ? err.message : 'Intenta de nuevo.',
      );
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = () => {
    Alert.alert(
      'Eliminar materia',
      `¿Estás seguro de que deseas eliminar "${subject.name}"?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Eliminar', style: 'destructive', onPress: deleteSubject },
      ],
    );
  };

  const done = subject.status === 'aprobada';

  const priorityColor = PRIORITY_TONES[subject.priority];

  const statusTheme = isLight
    ? LIGHT_STATUS_TONES[subject.status]
    : DARK_STATUS_TONES[subject.status];

  const completeSubject = async () => {
    try {
      setSaving(true);

      const session = await getSession();

      if (!session?.token) {
        throw new Error('No se encontró una sesión activa.');
      }

      await apiRequest<unknown>(`/subjects/${subject.id}`, {
        method: 'PATCH',
        token: session.token,
        body: JSON.stringify({ status: 'aprobada', progress: 100 }),
      });

      setSubject(prev => ({
        ...prev,
        status: 'aprobada',
        progress: 100,
      }));
    } catch (err) {
      Alert.alert(
        'No se pudo completar',
        err instanceof Error ? err.message : 'Intenta de nuevo.',
      );
    } finally {
      setSaving(false);
    }
  };

  const confirmComplete = () =>
    Alert.alert(
      'Completar materia',
      `¿Marcar "${subject.name}" como finalizada?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Completar', onPress: completeSubject },
      ],
    );

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Pressable
          onPress={() => navigation.goBack()}
          style={styles.back}
          accessibilityLabel="Volver"
        >
          <Lucide
            name="chevron-left"
            size={26}
            color={COLORS.primary}
          />
        </Pressable>

        <View
          style={[
            styles.hero,
            {
              backgroundColor: statusTheme.card,
              borderColor: statusTheme.border,
            },
          ]}
        >
          <View style={{ flex: 1 }}>
            <Text
              style={[
                styles.name,
                { color: isLight ? statusTheme.text : COLORS.text },
              ]}
            >
              {subject.name.toUpperCase()}
            </Text>

            <Text
              style={[
                styles.teacher,
                { color: isLight ? statusTheme.muted : COLORS.muted },
              ]}
            >
              {subject.teacher || 'Docente por asignar'}
            </Text>
          </View>

          <View style={{ gap: 6, alignItems: 'flex-end' }}>
            <View
              style={[
                styles.pill,
                { backgroundColor: isLight ? statusTheme.pill : STATUS_COLOR[subject.status] },
              ]}
            >
              <Text style={styles.pillText}>
                {STATUS_LABEL[subject.status]}
              </Text>
            </View>

            <View
              style={[
                styles.pill,
                {
                  borderWidth: 1,
                  borderColor: priorityColor,
                  backgroundColor: isLight
                    ? 'rgba(255,255,255,0.45)'
                    : 'transparent',
                },
              ]}
            >
              <Text
                style={[
                  styles.pillText,
                  {
                    color: isLight ? statusTheme.text : priorityColor,
                  },
                ]}
              >
                {PRIORITY_LABEL[subject.priority]}
              </Text>
            </View>
          </View>
        </View>

        <Text style={[styles.sectionTitle, { marginTop: 20 }]}>
          INFORMACIÓN DE LA ENTREGA
        </Text>

        <View
          style={[
            styles.descriptionCard,
            {
              backgroundColor: statusTheme.card,
              borderColor: statusTheme.border,
            },
          ]}
        >
          <Text
            style={[
              styles.infoLabel,
              { color: statusTheme.accent },
            ]}
          >
            DESCRIPCIÓN
          </Text>

          <Text
            style={[
              styles.body,
              { color: isLight ? statusTheme.muted : COLORS.muted },
            ]}
          >
            {subject.description || 'Sin descripción.'}
          </Text>
        </View>

        <View style={styles.infoRow}>
          <Lucide name="calendar" size={18} color={statusTheme.accent} />

          <View>
            <Text style={styles.infoLabel}>FECHA DE ENTREGA</Text>
            <Text style={styles.infoValue}>
              {formatLongDate(subject.dueDate)}
            </Text>
          </View>
        </View>

        <View style={styles.infoRow}>
          <Lucide name="clock" size={18} color={statusTheme.accent} />

          <View>
            <Text style={styles.infoLabel}>HORA LÍMITE</Text>
            <Text style={styles.infoValue}>
              {formatTime(subject.dueTime)}
            </Text>
          </View>
        </View>

        <View style={styles.infoRow}>
          <Lucide name="tag" size={18} color={statusTheme.accent} />

          <View>
            <Text style={styles.infoLabel}>TIPO DE ACTIVIDAD</Text>
            <Text style={styles.infoValue}>
              {subject.activityType
                ? ACTIVITY_LABEL[subject.activityType]
                : 'Sin definir'}
            </Text>
          </View>
        </View>

        <View style={styles.divider} />

        <View style={styles.infoRow}>
          <Lucide name="bell" size={18} color={statusTheme.accent} />

          <View>
            <Text style={styles.infoLabel}>RECORDATORIO</Text>
            <Text style={styles.infoValue}>
              {subject.reminder.enabled ? 'Activado' : 'Desactivado'}
            </Text>
          </View>
        </View>

        <View
          style={[
            styles.notes,
            {
              backgroundColor: statusTheme.card,
              borderColor: statusTheme.border,
            },
          ]}
        >
          <Text
            style={[
              styles.infoLabel,
              { color: statusTheme.accent },
            ]}
          >
            NOTAS PERSONALES
          </Text>

          <Text
            style={[
              styles.body,
              { color: isLight ? statusTheme.muted : COLORS.muted },
            ]}
          >
            {subject.notes || 'Sin notas.'}
          </Text>
        </View>

        <View style={styles.actions}>
          <View style={styles.topActions}>
            <Pressable
              style={[styles.button, styles.buttonGhost]}
              onPress={() =>
                navigation.navigate('AddSubject', {
                  subjectId: subject.id,
                })
              }
            >
              <Lucide
                name="pencil"
                size={18}
                color={COLORS.text}
              />

              <Text style={styles.buttonText}>EDITAR</Text>
            </Pressable>

            <Pressable
              style={[styles.button, styles.buttonDelete]}
              onPress={confirmDelete}
              disabled={saving}
            >
              <Lucide
                name="trash-2"
                size={18}
                color="#FF6B7A"
              />

              <Text
                style={[
                  styles.buttonText,
                  { color: COLORS.danger },
                ]}
              >
                ELIMINAR
              </Text>
            </Pressable>
          </View>

          {!done && (
            <Pressable
              style={[
                styles.button,
                styles.buttonMain,
                {
                  backgroundColor: isLight
                    ? statusTheme.accent
                    : COLORS.wine,
                  borderColor: isLight
                    ? statusTheme.accent
                    : COLORS.brightWine,
                },
              ]}
              onPress={confirmComplete}
              disabled={saving}
            >
              {saving ? (
                <ActivityIndicator color={COLORS.white} />
              ) : (
                <>
                  <Lucide
                    name="check"
                    size={18}
                    color={COLORS.white}
                  />

                  <Text
                    style={[
                      styles.buttonText,
                      { color: COLORS.white },
                    ]}
                  >
                    COMPLETAR
                  </Text>
                </>
              )}
            </Pressable>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

function createStyles(
  COLORS: SubjectDetailColors,
  isLight: boolean,
) {
  return StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: COLORS.background,
    },

    content: {
      paddingHorizontal: 22,
      paddingTop: 56,
      paddingBottom: 40,
    },

    back: {
      width: 40,
      height: 40,
      justifyContent: 'center',
      marginBottom: 8,
    },

    hero: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      padding: 14,
      borderRadius: 18,
      borderWidth: 1,
      marginBottom: 22,
    },

    name: {
      fontSize: 18,
      fontWeight: '900',
    },

    teacher: {
      fontSize: 11,
      marginTop: 2,
    },

    pill: {
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 10,
    },

    pillText: {
      color: '#FFFFFF',
      fontSize: 8,
      fontWeight: '800',
    },

    sectionTitle: {
      color: COLORS.text,
      fontSize: 15,
      fontWeight: '900',
      marginBottom: 8,
    },

    body: {
      fontSize: 12,
      lineHeight: 18,
    },

    infoRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      marginTop: 14,
    },

    infoLabel: {
      color: COLORS.text,
      fontSize: 11,
      fontWeight: '800',
      marginBottom: 2,
    },

    infoValue: {
      color: COLORS.muted,
      fontSize: 12,
    },

    divider: {
      height: 1,
      backgroundColor: COLORS.border,
      marginTop: 20,
    },

    descriptionCard: {
      marginTop: 12,
      padding: 14,
      borderRadius: 14,
      borderWidth: 1,
    },

    notes: {
      marginTop: 18,
      padding: 14,
      borderRadius: 14,
      borderWidth: 1,
    },

    actions: {
      gap: 16,
      marginTop: 28,
    },

    topActions: {
      flexDirection: 'row',
      gap: 16,
    },

    button: {
      flex: 1,
      minHeight: 56,
      paddingHorizontal: 14,
      paddingVertical: 12,
      borderRadius: 16,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 10,
    },

    buttonMain: {
      borderWidth: 1,
    },

    buttonGhost: {
      borderWidth: 1,
      borderColor: COLORS.border,
      backgroundColor: COLORS.card,
    },

    buttonDelete: {
      borderWidth: 1,
      borderColor: COLORS.danger,
      backgroundColor: COLORS.card,
    },

    buttonText: {
      color: COLORS.text,
      fontSize: 12,
      fontWeight: '800',
      letterSpacing: 1,
    },
  });
}

