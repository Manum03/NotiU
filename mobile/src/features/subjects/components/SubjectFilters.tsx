import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { FONTS } from '../../../core/theme/fonts';
import { useAppTheme } from '../../../core/theme/ThemeProvider';
import type { ThemeColors } from '../../../core/theme/colorUtils';
import {
  PRIORITY_LABEL,
  Subject,
  SubjectPriority,
  SubjectStatus,
} from '../types';

export type StatusFilter = 'todas' | SubjectStatus;
export type PriorityFilter = SubjectPriority | null;

type Props = {
  subjects: Subject[];
  status: StatusFilter;
  priority: PriorityFilter;
  onStatusChange: (value: StatusFilter) => void;
  onPriorityChange: (value: PriorityFilter) => void;
  onClear: () => void;
};

const STATUS_OPTIONS: { label: string; value: StatusFilter }[] = [
  { label: 'Todas', value: 'todas' },
  { label: 'En curso', value: 'cursando' },
  { label: 'Pendiente', value: 'pendiente' },
  { label: 'Finalizadas', value: 'aprobada' },
];

const PRIORITIES: SubjectPriority[] = [
  'alta',
  'media',
  'baja',
  'sin_fecha',
];

const PRIORITY_INTENSITY: Record<SubjectPriority, number> = {
  alta: 1,
  media: 0.8,
  baja: 0.65,
  sin_fecha: 0.5,
};
export default function SubjectFilters({
  subjects,
  status,
  priority,
  onStatusChange,
  onPriorityChange,
  onClear,
}: Props) {
  const { colors, mode } = useAppTheme();
  const isLight = mode === 'light';

  const styles = useMemo(
    () => createStyles(colors, isLight),
    [colors, isLight],
  );

  const countFor = (value: StatusFilter) =>
    value === 'todas'
      ? subjects.length
      : subjects.filter(subject => subject.status === value).length;

  const hasActiveFilters = status !== 'todas' || priority !== null;

  return (
    <View style={styles.panel}>
      <Text style={styles.title}>FILTRAR MATERIAS</Text>

      <Text style={styles.subtitle}>ESTADO DE LA MATERIA</Text>

      <View style={styles.grid}>
        {STATUS_OPTIONS.map(option => {
          const active = status === option.value;

          return (
            <Pressable
              key={option.value}
              onPress={() => onStatusChange(option.value)}
              style={[
                styles.statusChip,
                active && styles.statusChipActive,
              ]}
            >
              <Text
                style={[
                  styles.statusText,
                  active && styles.activeText,
                ]}
              >
                {option.label}
              </Text>

              <Text
                style={[
                  styles.count,
                  active && styles.activeText,
                ]}
              >
                {countFor(option.value)}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={styles.subtitle}>TIPOS DE PRIORIDAD</Text>

      <View style={styles.grid}>
        {PRIORITIES.map(value => {
          const active = priority === value;
          const accent = colors.primary;
          const background = active ? colors.primary : colors.surfaceDark;
          const textColor = active ? colors.white : colors.text;
          const opacity = PRIORITY_INTENSITY[value];
          return (
            <Pressable
              key={value}
              onPress={() => onPriorityChange(active ? null : value)}
              style={[
                styles.priorityChip,
                {
                  borderColor: accent,
                  backgroundColor: background,
                  borderWidth: active ? 2.5 : 2,
                },
              ]}
            >
              <View
                style={[
                  styles.priorityDot,
                  {
                    backgroundColor: active ? colors.white : accent,
                    opacity,
                  },
                ]}
              />

              <Text
                style={[
                  styles.priorityText,
                  { color: textColor },
                ]}
              >
                {PRIORITY_LABEL[value]}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {hasActiveFilters && (
        <Pressable
          style={styles.clearButton}
          onPress={onClear}
        >
          <Text style={styles.clearText}>LIMPIAR FILTROS</Text>
        </Pressable>
      )}
    </View>
  );
}

function createStyles(colors: ThemeColors, isLight: boolean) {
  return StyleSheet.create({
    panel: {
      backgroundColor: colors.surface,
      borderRadius: 18,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 15,
      marginBottom: 18,
    },

    title: {
      color: colors.text,
      fontFamily: FONTS.title,
      fontSize: 22,
      letterSpacing: 1,
      textAlign: 'center',
      marginBottom: 5,
    },

    subtitle: {
      color: colors.primary,
      fontFamily: FONTS.title,
      fontSize: 14,
      letterSpacing: 0.8,
      marginTop: 13,
      marginBottom: 9,
    },

    grid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'space-between',
      rowGap: 9,
    },

    statusChip: {
      width: '48%',
      minHeight: 46,
      paddingHorizontal: 11,
      paddingVertical: 9,
      borderRadius: 11,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surfaceDark,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },

    statusChipActive: {
      backgroundColor: colors.primaryDark,
      borderColor: colors.primary,
    },

    statusText: {
      color: colors.muted,
      fontSize: 12,
      fontWeight: '700',
    },

    count: {
      color: colors.muted,
      fontSize: 12,
      fontWeight: '900',
    },

    activeText: {
      color: colors.white,
    },

    priorityChip: {
      width: '48%',
      minHeight: 46,
      paddingHorizontal: 11,
      paddingVertical: 8,
      borderRadius: 10,
      borderWidth: 1,
      backgroundColor: colors.surfaceDark,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 7,
    },

    priorityDot: {
      width: 10,
      height: 10,
      borderRadius: 5,
    },

    priorityText: {
      flex: 1,
      flexShrink: 1,
      fontSize: 10,
      fontWeight: '700',
      textAlign: 'center',
    },

    clearButton: {
      alignSelf: 'center',
      marginTop: 17,
      paddingHorizontal: 18,
      paddingVertical: 9,
      borderRadius: 10,
      backgroundColor: colors.primaryDark,
      borderWidth: 1,
      borderColor: colors.primary,
    },

    clearText: {
      color: colors.white,
      fontFamily: FONTS.title,
      fontSize: 14,
      letterSpacing: 1,
    },
  });
}





