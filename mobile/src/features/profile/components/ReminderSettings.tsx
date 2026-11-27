
import { useMemo, useState } from 'react';
import { Lucide } from '@react-native-vector-icons/lucide';
import {
  Alert,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';

import { apiRequest } from '../../../services/api/api';
import { useAppTheme } from '../../../core/theme/ThemeProvider';
import { FONTS } from '../../../core/theme/fonts';
import NotiUButton from '../../../shared/components/NotiUButton';
import type {
  SettingsDto,
  UpdateSettingsResponse,
} from '../../../models/settings';

const OFFSET_OPTIONS = [
  { minutes: 10080, label: '1 semana' },
  { minutes: 2880, label: '2 días' },
  { minutes: 1440, label: '1 día' },
  { minutes: 360, label: '6 h' },
  { minutes: 120, label: '2 h' },
  { minutes: 60, label: '1 h' },
  { minutes: 30, label: '30 min' },
];

const MAX_OFFSETS = 5;

type Props = {
  settings: SettingsDto;
  onChange: (settings: SettingsDto) => void;
};

export default function ReminderSettings({
  settings,
  onChange,
}: Props) {
  const { colors, mode } = useAppTheme();
  const isLight = mode === 'light';

  const styles = useMemo(
    () => createStyles(colors, isLight),
    [colors, isLight],
  );

  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);

  const save = async (body: Partial<SettingsDto>) => {
    try {
      setSaving(true);

      const response = await apiRequest<UpdateSettingsResponse>(
        '/settings',
        {
          method: 'PATCH',
          body: JSON.stringify(body),
        },
      );

      onChange(response.settings);
    } catch (err) {
      Alert.alert(
        'No se pudo guardar',
        err instanceof Error ? err.message : 'Inténtalo de nuevo.',
      );
    } finally {
      setSaving(false);
    }
  };

  const toggleOffset = (minutes: number) => {
    const current = settings.reminders.offsetsMinutes;
    const selected = current.includes(minutes);

    if (!selected && current.length >= MAX_OFFSETS) {
      Alert.alert(
        'Máximo 5 recordatorios',
        'Quita uno de los tiempos elegidos para agregar otro.',
      );
      return;
    }

    const offsetsMinutes = selected
      ? current.filter((value) => value !== minutes)
      : [...current, minutes].sort((a, b) => b - a);

    save({ reminders: { offsetsMinutes } });
  };

  const togglePush = (push: boolean) => {
    save({
      notifications: {
        ...settings.notifications,
        push,
      },
    });
  };

  const sendTest = async () => {
    try {
      setTesting(true);

      const response = await apiRequest<{
        message: string;
        devices: number;
      }>('/notifications/test', {
        method: 'POST',
      });

      Alert.alert(
        response.devices > 0
          ? 'Notificación enviada'
          : 'No hay dispositivos registrados',
        response.devices > 0
          ? 'Debería llegarte en unos segundos.'
          : 'Abre NotiU en la development build y acepta el permiso de notificaciones.',
      );
    } catch (err) {
      Alert.alert(
        'No se pudo enviar',
        err instanceof Error ? err.message : 'Inténtalo de nuevo.',
      );
    } finally {
      setTesting(false);
    }
  };

  return (
    <View style={styles.card}>
      <View style={styles.headingRow}>
        <View style={styles.headingIcon}>
          <Lucide
            name="bell-ring"
            size={19}
            color={colors.primary}
          />
        </View>

        <View style={styles.headingTextContainer}>
          <Text style={styles.eyebrow}>
            PERSONALIZA TUS AVISOS
          </Text>

          <Text style={styles.cardTitle}>
            RECORDATORIOS
          </Text>
        </View>
      </View>

      <Text style={styles.hint}>
        Elige hasta {MAX_OFFSETS} momentos para que te avisemos
        antes de cada entrega.
      </Text>

      <View style={styles.optionsHeader}>
        <Text style={styles.sectionLabel}>
          AVISARME CON ANTICIPACIÓN
        </Text>

        <Text style={styles.selectionCount}>
          {settings.reminders.offsetsMinutes.length}/{MAX_OFFSETS}
        </Text>
      </View>

      <View style={styles.chips}>
        {OFFSET_OPTIONS.map((option) => {
          const active = settings.reminders.offsetsMinutes.includes(
            option.minutes,
          );

          return (
            <Pressable
              key={option.minutes}
              style={[
                styles.chip,
                active && styles.chipActive,
              ]}
              onPress={() => toggleOffset(option.minutes)}
              disabled={saving}
              accessibilityRole="checkbox"
              accessibilityState={{
                checked: active,
                disabled: saving,
              }}
              accessibilityLabel={`${option.label} antes`}
            >
              {active && (
                <Lucide
                  name="check"
                  size={13}
                  color="#FFFFFF"
                />
              )}

              <Text
                style={[
                  styles.chipText,
                  active && styles.chipTextActive,
                ]}
              >
                {option.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.separator} />

      <View style={styles.switchRow}>
        <View style={styles.notificationIcon}>
          <Lucide
            name="smartphone"
            size={19}
            color={colors.primary}
          />
        </View>

        <View style={styles.switchTextContainer}>
          <Text style={styles.switchTitle}>
            Notificaciones push
          </Text>

          <Text style={styles.hint}>
            Tareas nuevas, cambios de fecha y recordatorios.
          </Text>
        </View>

        <Switch
          value={settings.notifications.push}
          onValueChange={togglePush}
          disabled={saving}
          trackColor={{
            false: colors.border,
            true: colors.primaryDark,
          }}
          thumbColor={
            settings.notifications.push
              ? colors.primary
              : colors.muted
          }
          accessibilityLabel="Notificaciones push"
        />
      </View>

      <View style={styles.testContainer}>
        <NotiUButton
          title="enviar notificación de prueba"
          icon="send"
          variant="outline"
          loading={testing}
          disabled={!settings.notifications.push}
          onPress={sendTest}
        />
      </View>
    </View>
  );
}

function createStyles(
  colors: ReturnType<typeof useAppTheme>['colors'],
  isLight: boolean,
) {
  return StyleSheet.create({
    card: {
      backgroundColor: isLight ? '#FCE5E8' : colors.surfaceDark,
      borderRadius: 22,
      borderWidth: 1,
      borderColor: isLight ? '#D8BFBC' : colors.border,
      padding: 19,
      marginBottom: 18,
      gap: 15,
    },

    headingRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },

    headingIcon: {
      width: 43,
      height: 43,
      borderRadius: 14,
      backgroundColor: isLight ? '#F9D1D7' : colors.surface,
      borderWidth: 1,
      borderColor: isLight ? '#D8BFBC' : colors.border,
      alignItems: 'center',
      justifyContent: 'center',
    },

    headingTextContainer: {
      flex: 1,
      gap: 1,
    },

    eyebrow: {
      fontFamily: FONTS.medium,
      fontSize: 9,
      letterSpacing: 1.7,
      color: colors.primary,
    },

    cardTitle: {
      fontFamily: FONTS.title,
      fontSize: 23,
      color: colors.text,
      letterSpacing: 0.7,
    },

    hint: {
      fontFamily: FONTS.body,
      fontSize: 12,
      lineHeight: 19,
      color: colors.textSecondary,
    },

    optionsHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginTop: 2,
    },

    sectionLabel: {
      fontFamily: FONTS.medium,
      fontSize: 10,
      letterSpacing: 1,
      color: colors.text,
    },

    selectionCount: {
      fontFamily: FONTS.medium,
      fontSize: 11,
      color: colors.primary,
    },

    chips: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 9,
    },

    chip: {
      minHeight: 36,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 5,
      paddingHorizontal: 13,
      paddingVertical: 8,
      borderRadius: 18,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: isLight ? '#F9D1D7' : colors.surface,
    },

    chipActive: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },

    chipText: {
      fontFamily: FONTS.medium,
      fontSize: 12,
      color: colors.text,
    },

    chipTextActive: {
      color: '#FFFFFF',
    },

    separator: {
      height: 1,
      backgroundColor: isLight ? '#D8BFBC' : colors.border,
      marginVertical: 2,
    },

    switchRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },

    notificationIcon: {
      width: 39,
      height: 39,
      borderRadius: 13,
      backgroundColor: isLight ? '#F9D1D7' : colors.surface,
      alignItems: 'center',
      justifyContent: 'center',
    },

    switchTextContainer: {
      flex: 1,
      gap: 3,
    },

    switchTitle: {
      fontFamily: FONTS.medium,
      fontSize: 14,
      color: colors.text,
    },

    testContainer: {
      marginTop: 2,
    },
  });
}
