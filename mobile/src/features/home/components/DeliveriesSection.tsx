// seccion de entregas pendientes
// es una tarjeta que muestra las entregas pendientes agrupadas por fecha, con su origen, curso y color de urgencia
// sirve para que el usuario vea de un vistazo que tiene por entregar y abra el detalle de cada tarea

import { useMemo, useState } from 'react';
import { Lucide } from '@react-native-vector-icons/lucide';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '../../../core/theme/ThemeProvider';
import { urgencyColors } from '../../../core/theme/colorUtils';
import { FONTS } from '../../../core/theme/fonts';
import { SOURCE_LABEL, type TaskDto } from '../../../models/task';
import { formatDue, getUrgency, groupByDue, URGENCY_LABEL } from '../../tasks/utils/taskTiming';

// datos de una entrega
// toma del modelo de tarea solo los campos que necesita esta seccion

export type DeliveryTask = Pick<
  TaskDto,
  'id' | 'title' | 'status' | 'dueDate' | 'dueTime' | 'dueAt' | 'isOverdue' | 'source' | 'courseName'
>;

// propiedades de la seccion de entregas
// reciben la lista de tareas y la funcion para abrir el detalle de una tarea

type Props = {
  tasks: DeliveryTask[];
  onOpenTask: (taskId: string) => void;
};

// cantidad de entregas que se muestran por grupo antes de expandir
const PREVIEW = 3;

// componente principal de entregas
// agrupa las tareas pendientes por fecha, calcula los totales y permite expandir o contraer la lista

export default function DeliveriesSection({ tasks, onOpenTask }: Props) {
  const { colors, urgencyColors } = useAppTheme();
  const [expanded, setExpanded] = useState(false);

  // grupos de entregas
  // filtra las tareas pendientes y las agrupa por fecha de entrega

  const groups = useMemo(
    () => groupByDue(tasks.filter((task) => task.status === 'pendiente')),
    [tasks],
  );

  // totales de entregas
  // calcula cuantas entregas hay en total y cuantas quedan ocultas en la vista resumida

  const total = groups.reduce((sum, group) => sum + group.tasks.length, 0);
  const hidden = groups.reduce(
    (sum, group) => sum + Math.max(0, group.tasks.length - PREVIEW),
    0,
  );

  // estilos de la seccion de entregas
  // definen la apariencia visual de la tarjeta y se recalculan cuando cambia el tema

  const styles = useMemo(
    () =>
      StyleSheet.create({
        card: {
          backgroundColor: colors.surface,
          borderWidth: 1,
          borderColor: colors.border,
          borderRadius: 20,
          padding: 19,
          marginBottom: 21,
        },
        header: {
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: 10,
        },
        title: {
          fontFamily: FONTS.title,
          fontSize: 26,
          color: colors.text,
          letterSpacing: 0.7,
        },
        countBadge: {
          minWidth: 32,
          height: 32,
          paddingHorizontal: 8,
          borderRadius: 16,
          backgroundColor: colors.primaryDeep,
          alignItems: 'center',
          justifyContent: 'center',
        },
        countText: {
          fontFamily: FONTS.title,
          fontSize: 18,
          color: colors.text,
        },
        legend: {
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: 12,
          marginBottom: 12,
        },
        legendItem: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: 5,
        },
        dot: {
          width: 9,
          height: 9,
          borderRadius: 5,
        },
        legendText: {
          fontFamily: FONTS.body,
          fontSize: 12,
          color: colors.muted,
        },
        group: {
          marginTop: 8,
        },
        groupTitle: {
          fontFamily: FONTS.title,
          fontSize: 17,
          color: colors.muted,
          letterSpacing: 0.6,
          marginBottom: 6,
        },
        row: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: 10,
          paddingVertical: 9,
        },
        urgencyBar: {
          width: 5,
          alignSelf: 'stretch',
          borderRadius: 3,
        },
        rowInfo: {
          flex: 1,
          gap: 2,
        },
        rowTitle: {
          fontFamily: FONTS.medium,
          fontSize: 15,
          color: colors.text,
        },
        rowCourse: {
          fontFamily: FONTS.body,
          fontSize: 12,
          color: colors.muted,
        },
        rowDate: {
          fontFamily: FONTS.body,
          fontSize: 12,
          color: colors.soft,
        },
        sourceBadge: {
          backgroundColor: colors.primaryDeep,
          borderRadius: 9,
          paddingHorizontal: 8,
          paddingVertical: 3,
        },
        sourceText: {
          fontFamily: FONTS.medium,
          fontSize: 11,
          color: colors.text,
        },
        empty: {
          alignItems: 'center',
          gap: 8,
          paddingVertical: 12,
        },
        emptyText: {
          fontFamily: FONTS.body,
          fontSize: 14,
          color: colors.muted,
        },
        more: {
          alignSelf: 'center',
          marginTop: 10,
          paddingHorizontal: 14,
          paddingVertical: 6,
        },
        moreText: {
          fontFamily: FONTS.medium,
          fontSize: 13,
          color: colors.primary,
        },
      }),
    [colors],
  );

  // renderizado de la seccion de entregas
  // organiza el titulo, la leyenda de urgencia, los grupos de entregas y el boton para ver mas o menos

  return (
    <View style={styles.card}>
      {
        // encabezado de la tarjeta
        // muestra el titulo y el total de entregas pendientes
      }
      <View style={styles.header}>
        <Text style={styles.title}>ENTREGAS</Text>
        <View style={styles.countBadge}>
          <Text style={styles.countText}>{total}</Text>
        </View>
      </View>

      {
        // leyenda de urgencia
        // explica el significado de cada color de urgencia
      }
      <View style={styles.legend}>
        {(['alta', 'media', 'baja', 'sinFecha'] as const).map((key) => (
          <View key={key} style={styles.legendItem}>
            <View style={[styles.dot, { backgroundColor: urgencyColors[key] }]} />
            <Text style={styles.legendText}>{URGENCY_LABEL[key]}</Text>
          </View>
        ))}
      </View>

      {
        // lista de entregas
        // muestra un mensaje cuando no hay entregas o los grupos de entregas cuando si las hay
      }
      {total === 0 ? (
        <View style={styles.empty}>
          <Lucide name="calendar-check" size={30} color={colors.primary} />
          <Text style={styles.emptyText}>No tienes entregas pendientes.</Text>
        </View>
      ) : (
        groups.map((group) => (
          <View key={group.key} style={styles.group}>
            <Text
              style={[
                styles.groupTitle,
                group.key === 'vencidas' && { color: urgencyColors.vencida },
              ]}
            >
              {group.title.toUpperCase()} · {group.tasks.length}
            </Text>

            {(expanded ? group.tasks : group.tasks.slice(0, PREVIEW)).map((task) => {
              const urgency = getUrgency(task);
              const color = urgencyColors[urgency];

              return (
                <Pressable
                  key={task.id}
                  style={styles.row}
                  onPress={() => onOpenTask(task.id)}
                  accessibilityRole="button"
                  accessibilityLabel={`${task.title}, urgencia ${URGENCY_LABEL[urgency]}`}
                >
                  <View style={[styles.urgencyBar, { backgroundColor: color }]} />

                  <View style={styles.rowInfo}>
                    <Text style={styles.rowTitle} numberOfLines={2}>
                      {task.title}
                    </Text>

                    {task.courseName ? (
                      <Text style={styles.rowCourse} numberOfLines={1}>
                        {task.courseName}
                      </Text>
                    ) : null}

                    <Text
                      style={[
                        styles.rowDate,
                        task.isOverdue && { color: urgencyColors.vencida },
                      ]}
                    >
                      {formatDue(task)}
                    </Text>
                  </View>

                  {task.source !== 'MANUAL' && (
                    <View style={styles.sourceBadge}>
                      <Text style={styles.sourceText}>{SOURCE_LABEL[task.source]}</Text>
                    </View>
                  )}

                  <Lucide name="chevron-right" size={18} color={colors.soft} />
                </Pressable>
              );
            })}
          </View>
        ))
      )}

      {
        // boton para ver mas o menos
        // expande o contrae las entregas ocultas de cada grupo
      }
      {hidden > 0 || expanded ? (
        <Pressable
          style={styles.more}
          onPress={() => setExpanded((value) => !value)}
        >
          <Text style={styles.moreText}>
            {expanded ? 'Ver menos' : `Ver ${hidden} más`}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

