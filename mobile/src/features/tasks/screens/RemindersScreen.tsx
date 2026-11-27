
import React, { useCallback, useMemo, useState } from 'react';
import HeaderActions from '../../../components/HeaderActions';
import {
  Alert,
  Modal,
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { Lucide } from '@react-native-vector-icons/lucide';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import { FONTS } from '../../../core/theme/fonts';
import { useAppTheme } from '../../../core/theme/ThemeProvider';
import type { ThemeColors } from '../../../core/theme/colorUtils';

import BottomNavigation from '../../home/components/BottomNavigation';
import type { RootStackParamList } from '../../../navigation/AppNavigator';
import { apiRequest } from '../../../services/api/api';
import { getSession } from '../../../services/storage/authStorage';

type Props = NativeStackScreenProps<RootStackParamList, 'Tasks'>;

type TaskScreenColors = ThemeColors & {
  card: string;
  wine: string;
  brightWine: string;
  darkWine: string;
  orange: string;
};

function getTaskScreenColors(colors: ThemeColors): TaskScreenColors {
  return {
    ...colors,
    card: colors.surface,
    wine: colors.primaryDark,
    brightWine: colors.primary,
    darkWine: colors.surfaceDark,
    orange: colors.warning,
  };
}

type Task = {
  id: string;
  title: string;
  description: string;
  type: 'tarea' | 'recordatorio' | 'nota';
  status: 'pendiente' | 'en_curso' | 'realizada';
  priority: 'baja' | 'media' | 'alta';
  subjectId: string | null;
  dueDate: string | null;
  dueTime: string | null;
  subtasks?: {
    id: string;
    title: string;
    completed: boolean;
  }[];
};

type TasksResponse = {
  tasks: Task[];
  total: number;
};

type Filter = 'todo' | 'nota' | 'recordatorio' | 'checklist' | 'tarea' | 'archivados';

const FILTERS: { id: Filter; label: string }[] = [
  { id: 'todo', label: 'Todo' },
  { id: 'nota', label: 'Notas' },
  { id: 'recordatorio', label: 'Recordatorios' },
  { id: 'checklist', label: 'Checklists' },
  { id: 'tarea', label: 'Tareas' },
  { id: 'archivados', label: 'Archivados' },
];

type TaskCategory = Exclude<Filter, 'todo' | 'archivados'>;

function getTaskCategory(task: Task): TaskCategory {
  if (task.type === 'nota') return 'nota';
  if (task.type === 'recordatorio') return 'recordatorio';
  if (task.subtasks && task.subtasks.length > 0) return 'checklist';
  return 'tarea';
}

function formatDate(value: string | null) {
  if (!value) return 'Sin fecha';

  const parts = value.slice(0, 10).split('-');
  if (parts.length !== 3) return value;

  const [year, month, day] = parts;
  return `${day}/${month}/${year}`;
}

export default function RemindersScreen({ navigation }: Props) {
  const { colors } = useAppTheme();
  const COLORS = getTaskScreenColors(colors);
  const isDarkTheme = colors.background.toUpperCase() === '#10060A';
  const styles = useMemo(() => createStyles(COLORS), [COLORS]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [archivedTasks, setArchivedTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState<Filter>('todo');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [showCreateMenu, setShowCreateMenu] = useState(false);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);

  const loadTasks = useCallback(async (showLoader = true) => {
    try {
      if (showLoader) setLoading(true);
      setError('');

      const session = await getSession();

      if (!session?.token) {
        throw new Error('No se encontró una sesión activa.');
      }

      const [response, archivedResponse] = await Promise.all([
        apiRequest<TasksResponse>('/tasks', {
          method: 'GET',
          token: session.token,
        }),
        apiRequest<TasksResponse>('/tasks?archived=true', {
          method: 'GET',
          token: session.token,
        }),
      ]);

      setTasks(response.tasks ?? []);
      setArchivedTasks(archivedResponse.tasks ?? []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudieron cargar tus actividades.'
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadTasks();
    }, [loadTasks])
  );

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadTasks(false);
  }, [loadTasks]);

  const counts = useMemo(() => ({
    nota: tasks.filter(task => getTaskCategory(task) === 'nota').length,
    recordatorio: tasks.filter(task => getTaskCategory(task) === 'recordatorio').length,
    checklist: tasks.filter(task => getTaskCategory(task) === 'checklist').length,
    tarea: tasks.filter(task => getTaskCategory(task) === 'tarea').length,
  }), [tasks]);

  const filteredTasks = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();
    const sourceTasks = activeFilter === 'archivados' ? archivedTasks : tasks;

    return sourceTasks.filter(task => {
      const category = getTaskCategory(task);

      const matchesFilter =
        activeFilter === 'todo' ||
        activeFilter === 'archivados' ||
        category === activeFilter;

      const matchesSearch =
        !normalizedSearch ||
        task.title.toLowerCase().includes(normalizedSearch) ||
        (task.description ?? '').toLowerCase().includes(normalizedSearch);

      return matchesFilter && matchesSearch;
    });
  }, [tasks, archivedTasks, search, activeFilter]);
  
    const completeTask = async (taskId: string) => {
    try {
      const session = await getSession();

      if (!session?.token) {
        throw new Error('No se encontró una sesión activa.');
      }

      await apiRequest(`/tasks/${taskId}/complete`, {
        method: 'PATCH',
        token: session.token,
      });

      await loadTasks(false);
    } catch (err) {
      Alert.alert(
        'No se pudo completar',
        err instanceof Error ? err.message : 'Inténtalo de nuevo.'
      );
    }
  };
  const toggleSubtask = async (task: Task, subtaskId: string) => {
  const updatedSubtasks = (task.subtasks ?? []).map(subtask =>
    subtask.id === subtaskId
      ? { ...subtask, completed: !subtask.completed }
      : subtask
  );

  try {
    const session = await getSession();

    if (!session?.token) {
      throw new Error('No se encontró una sesión activa.');
    }

    await apiRequest(`/tasks/${task.id}`, {
      method: 'PATCH',
      token: session.token,
      body: JSON.stringify({
        subtasks: updatedSubtasks,
      }),
    });

    await loadTasks(false);
  } catch (err) {
    Alert.alert(
      'No se pudo actualizar la lista',
      err instanceof Error ? err.message : 'Inténtalo de nuevo.'
    );
  }
};
  const openForm = (type: 'tarea' | 'recordatorio' | 'nota' | 'checklist') => {
    setShowCreateMenu(false);
    navigation.navigate('AddTask', { type });
  };

  const closeTaskActions = () => {
    setSelectedTask(null);
  };

  const archiveTask = async () => {
    if (!selectedTask) return;

    try {
      const session = await getSession();

      if (!session?.token) {
        throw new Error('No se encontró una sesión activa.');
      }

      await apiRequest(`/tasks/${selectedTask.id}/archive`, {
        method: 'PATCH',
        token: session.token,
      });

      setSelectedTask(null);
      await loadTasks(false);
    } catch (err) {
      Alert.alert(
        'No se pudo archivar',
        err instanceof Error ? err.message : 'Inténtalo de nuevo.'
      );
    }
  };

  const restoreSelectedTask = async () => {
    if (!selectedTask) return;

    try {
      const session = await getSession();

      if (!session?.token) {
        throw new Error('No se encontró una sesión activa.');
      }

      await apiRequest(`/tasks/${selectedTask.id}/restore`, {
        method: 'PATCH',
        token: session.token,
      });

      setSelectedTask(null);
      await loadTasks(false);
    } catch (err) {
      Alert.alert(
        'No se pudo restaurar',
        err instanceof Error ? err.message : 'Inténtalo de nuevo.'
      );
    }
  };
  const deleteSelectedTask = () => {
    if (!selectedTask) return;

    const taskToDelete = selectedTask;

    Alert.alert(
      'Eliminar actividad',
      `¿Seguro que deseas eliminar "${taskToDelete.title}"? Esta acción no se puede deshacer.`,
      [
        {
          text: 'Cancelar',
          style: 'cancel',
        },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            try {
              const session = await getSession();

              if (!session?.token) {
                throw new Error('No se encontró una sesión activa.');
              }

              await apiRequest(`/tasks/${taskToDelete.id}`, {
                method: 'DELETE',
                token: session.token,
              });

              setSelectedTask(null);
              await loadTasks(false);
            } catch (err) {
              Alert.alert(
                'No se pudo eliminar',
                err instanceof Error ? err.message : 'Inténtalo de nuevo.'
              );
            }
          },
        },
      ]
    );
  };
  const renderTaskCard = (task: Task) => {
    const category = getTaskCategory(task);
    const completed = task.status === 'realizada';
    const totalSubtasks = task.subtasks?.length ?? 0;
    const completedSubtasks =
      task.subtasks?.filter(item => item.completed).length ?? 0;

    const categoryInfo = {
      nota: {
        label: 'NOTA PERSONAL',
        icon: 'notebook-pen' as const,
      },
      recordatorio: {
        label: 'RECORDATORIO',
        icon: 'bell-ring' as const,
      },
      checklist: {
        label: 'CHECKLIST',
        icon: 'list-checks' as const,
      },
      tarea: {
        label: 'TAREA',
        icon: 'clipboard-list' as const,
      },
    }[category];

    const cardPalette = {
      tarea: {
        gradient: isDarkTheme
          ? (['#81243D', '#64172C', '#3B101D'] as const)
          : (['#F8E1E7', '#F3D0DA', '#EFC1CE'] as const),
        accent: isDarkTheme ? '#E47D9B' : '#800427',
        border: isDarkTheme ? '#8C4056' : '#D99AAE',
        text: isDarkTheme ? '#F4E4E8' : '#4E1728',
        muted: isDarkTheme ? '#D7B8C1' : '#794454',
        soft: isDarkTheme ? '#C79AA7' : '#965B6D',
        pending: isDarkTheme ? '#E6A0B0' : '#A84364',
        progress: isDarkTheme ? '#D27A91' : '#B94A68',
        completed: isDarkTheme ? '#C9AEB7' : '#986B7A',
        iconBg: isDarkTheme ? '#4E1A2A' : '#F0C7D3',
        buttonBg: isDarkTheme ? '#4E1525' : '#EBC1CD',
      },
      recordatorio: {
        gradient: isDarkTheme
          ? (['#63303F', '#4A202D', '#32151E'] as const)
          : (['#FBE8E2', '#F6D8D0', '#F0C9C0'] as const),
        accent: isDarkTheme ? '#F08A78' : '#B94A3E',
        border: isDarkTheme ? '#79404F' : '#DDA49A',
        text: isDarkTheme ? '#F0E1E4' : '#54251F',
        muted: isDarkTheme ? '#D2B6BC' : '#80534C',
        soft: isDarkTheme ? '#B9959E' : '#A36A60',
        pending: isDarkTheme ? '#D9A0AA' : '#C66B5D',
        progress: isDarkTheme ? '#C77D8D' : '#B95D52',
        completed: isDarkTheme ? '#C6ADB3' : '#9D7772',
        iconBg: isDarkTheme ? '#48232D' : '#F4D2CA',
        buttonBg: isDarkTheme ? '#40202A' : '#EFCAC1',
      },
      nota: {
        gradient: isDarkTheme
          ? (['#624657', '#493242', '#30202D'] as const)
          : (['#F9E5EC', '#F3D5E1', '#EBC5D5'] as const),
        accent: isDarkTheme ? '#E49AAF' : '#A84364',
        border: isDarkTheme ? '#866176' : '#D9A2B8',
        text: isDarkTheme ? '#F1E5EB' : '#51263A',
        muted: isDarkTheme ? '#D9C3CE' : '#805467',
        soft: isDarkTheme ? '#C1A4B3' : '#A16C82',
        pending: isDarkTheme ? '#D6A9C0' : '#B85E83',
        progress: isDarkTheme ? '#C18DAA' : '#A94F77',
        completed: isDarkTheme ? '#CDBBC5' : '#987789',
        iconBg: isDarkTheme ? '#493344' : '#F1D0DD',
        buttonBg: isDarkTheme ? '#3B2938' : '#EBC6D5',
      },
      checklist: {
        gradient: isDarkTheme
          ? (['#572A49', '#3D1C35', '#24101F'] as const)
          : (['#F0E7F5', '#E5D8EE', '#D9C9E5'] as const),
        accent: isDarkTheme ? '#B99ACB' : '#76518C',
        border: isDarkTheme ? '#74445F' : '#BDA5CD',
        text: isDarkTheme ? '#F0E3EC' : '#392744',
        muted: isDarkTheme ? '#D4BDCE' : '#665174',
        soft: isDarkTheme ? '#BDA0B5' : '#826B91',
        pending: isDarkTheme ? '#D1A4C1' : '#9872A8',
        progress: isDarkTheme ? '#B989AA' : '#856093',
        completed: isDarkTheme ? '#C8B5C4' : '#887B91',
        iconBg: isDarkTheme ? '#40243A' : '#E1D2EB',
        buttonBg: isDarkTheme ? '#321B2D' : '#DCCBE7',
      },
    }[category];

    return (
      <Pressable
        key={task.id}
        delayLongPress={700}
        onLongPress={() => {

          setShowCreateMenu(false);
          setSelectedTask(task);
        }}
      >
      <LinearGradient
        style={[
          styles.taskCard,
          {
            borderColor: cardPalette.border,
            backgroundColor: cardPalette.gradient[0],
          },
        ]}
        colors={cardPalette.gradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <View style={styles.cardTop}>
          <View style={styles.categoryRow}>
            <View style={[styles.categoryIcon, { backgroundColor: cardPalette.iconBg, borderColor: cardPalette.border, borderWidth: 1 }]}>
              <Lucide
                name={categoryInfo.icon}
                size={16}
                color={cardPalette.accent}
              />
            </View>
            <Text style={[styles.categoryLabel, { color: cardPalette.accent }]}>
              {categoryInfo.label}
            </Text>
          </View>

          <View style={[
            styles.statusDot,
            {
              backgroundColor: completed
                ? cardPalette.completed
                : task.status === 'en_curso'
                  ? cardPalette.progress
                  : cardPalette.pending,
            },
          ]} />
        </View>

        <Text style={[
          styles.taskTitle,
          completed && styles.completedText,
        ]}>
          {task.title}
        </Text>

        {!!task.description && (
          <Text style={styles.taskDescription} numberOfLines={2}>
            {task.description}
          </Text>
        )}

        
        {category === 'checklist' && (
          <View style={styles.checklistProgress}>
            <View style={styles.checklistProgressText}>
              <Text style={styles.progressLabel}>PROGRESO DE LA LISTA</Text>
              <Text style={styles.progressNumber}>
                {completedSubtasks}/{totalSubtasks}
              </Text>
            </View>

            <View style={styles.progressTrack}>
              <View
                style={[
                  styles.progressFill,
                  {
                    width: `${totalSubtasks
                      ? (completedSubtasks / totalSubtasks) * 100
                      : 0}%`,
                  },
                ]}
              />
            </View>

            <View style={styles.subtaskList}>
              {task.subtasks?.map(subtask => (
                <Pressable
                  key={subtask.id}
                  style={styles.subtaskRow}
                  onPress={() => toggleSubtask(task, subtask.id)}
                >
                  <Lucide
                    name={subtask.completed ? 'circle-check' : 'circle'}
                    size={19}
                    color={subtask.completed ? '#F9D1D7' : '#D8BFBC'}
                  />

                  <Text
                    style={[
                      styles.subtaskText,
                      subtask.completed && styles.subtaskCompleted,
                    ]}
                  >
                    {subtask.title}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        )}


        <View style={styles.cardFooter}>
          <View style={styles.dateRow}>
            <Lucide
              name="calendar-days"
              size={14}
              color={cardPalette.soft}
            />
            <Text style={[styles.dateText, { color: cardPalette.soft }]}>
              {formatDate(task.dueDate)}
            </Text>
          </View>

          {task.dueTime && (
            <View style={styles.dateRow}>
              <Lucide name="clock-3" size={14} color={cardPalette.soft} />
              <Text style={[styles.dateText, { color: cardPalette.soft }]}>{task.dueTime}</Text>
            </View>
          )}

          <Text style={[
            styles.stateText,
            {
              color: completed
                ? cardPalette.completed
                : task.status === 'en_curso'
                  ? cardPalette.progress
                  : cardPalette.pending,
            },
          ]}>
            {completed
              ? 'COMPLETADA'
              : task.status === 'en_curso'
                ? 'EN CURSO'
                : 'PENDIENTE'}
          </Text>
        </View>
                <View style={styles.cardActions}>
          <Pressable
            style={[
              styles.editButton,
              {
                backgroundColor: cardPalette.iconBg,
                borderColor: cardPalette.border,
              },
            ]}
            onPress={() =>
              navigation.navigate('AddTask', {
              type: category === 'checklist' ? 'checklist' : task.type,
              taskId: task.id,
              })
            }
          >
            <Lucide name="pencil" size={15} color={cardPalette.accent} />
            <Text style={[styles.editButtonText, { color: cardPalette.accent }]}>Editar</Text>
          </Pressable>
                    {!completed && (
            <Pressable
              style={[
                styles.completeButton,
                {
                  backgroundColor: cardPalette.accent,
                  borderColor: cardPalette.accent,
                },
              ]}
              onPress={() => completeTask(task.id)}
            >
              <Lucide name="check" size={15} color={cardPalette.gradient[2]} />
              <Text style={[styles.completeButtonText, { color: cardPalette.gradient[2] }]}>Completar</Text>
            </Pressable>
          )}
        </View>
      </LinearGradient>
      </Pressable>
    );
  };

  const actionPalette = selectedTask
    ? ({
        tarea: isDarkTheme
          ? {
              gradient: ['#81243D', '#64172C', '#3B101D'] as const,
              accent: '#D18A9C',
              border: '#8C4056',
              text: '#F4E4E8',
              muted: '#D7B8C1',
              buttonBg: '#4E1525',
            }
          : {
              gradient: ['#FCE3E8', '#F7D1DA', '#F2C0CE'] as const,
              accent: '#800427',
              border: '#D98A9F',
              text: '#54172B',
              muted: '#805565',
              buttonBg: '#F8D5DE',
            },
        recordatorio: isDarkTheme
          ? {
              gradient: ['#63303F', '#4A202D', '#32151E'] as const,
              accent: '#C58A98',
              border: '#79404F',
              text: '#F0E1E4',
              muted: '#D2B6BC',
              buttonBg: '#40202A',
            }
          : {
              gradient: ['#FBE5E1', '#F6D1CA', '#F0BFB7'] as const,
              accent: '#B94A3E',
              border: '#D99A91',
              text: '#642B2A',
              muted: '#865B59',
              buttonBg: '#F8D8D2',
            },
        nota: isDarkTheme
          ? {
              gradient: ['#624657', '#493242', '#30202D'] as const,
              accent: '#D0A5BA',
              border: '#866176',
              text: '#F1E5EB',
              muted: '#D9C3CE',
              buttonBg: '#3B2938',
            }
          : {
              gradient: ['#F4E8EF', '#EBD9E5', '#DFC8D8'] as const,
              accent: '#A84364',
              border: '#C99BB3',
              text: '#51283D',
              muted: '#79586B',
              buttonBg: '#F0DFE9',
            },
        checklist: isDarkTheme
          ? {
              gradient: ['#572A49', '#3D1C35', '#24101F'] as const,
              accent: '#C29AB8',
              border: '#74445F',
              text: '#F0E3EC',
              muted: '#D4BDCE',
              buttonBg: '#321B2D',
            }
          : {
              gradient: ['#EEE5F2', '#E1D4E9', '#D3C2DF'] as const,
              accent: '#76518C',
              border: '#B7A0C8',
              text: '#39294A',
              muted: '#6F5B7D',
              buttonBg: '#E7DDED',
            },
      })[getTaskCategory(selectedTask)]
    : null;
  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={COLORS.brightWine}
          />
        }
      >
        <View style={styles.header}>
          <View style={styles.headerText}>
            <View style={styles.headerTitleRow}>
              <View style={styles.headerTitleBar} />
              <Text style={styles.headerTitle}>
                MI <Text style={styles.headerTitleAccent}>LIBRETA</Text>
              </Text>
            </View>
            <Text style={styles.subtitle}>
              Tus ideas y pendientes, organizados en un solo lugar.
            </Text>
          </View>

          <View style={styles.headerActionsPosition}>
            <HeaderActions />
          </View>
        </View>
<View style={styles.summarySection}>
          <View style={styles.summaryHeader}>
            <Text style={styles.summaryTitle}>RESUMEN DE MI LIBRETA</Text>
          </View>

          <View style={styles.summaryCard}>
            <View style={styles.summaryStat}>
              <View style={styles.summaryIcon}>
                <Lucide name="clipboard-list" size={19} color="#800427" />
              </View>
              <Text style={styles.summaryNumber}>{counts.tarea}</Text>
              <Text style={[styles.summaryLabel, { color: '#800427' }]}>
                TAREAS
              </Text>
            </View>

            <View style={styles.summaryDivider} />

            <View style={styles.summaryStat}>
              <View style={styles.summaryIcon}>
                <Lucide name="bell" size={19} color="#A84364" />
              </View>
              <Text style={styles.summaryNumber}>{counts.recordatorio}</Text>
              <Text style={[styles.summaryLabel, { color: '#B94A3E' }]}>
                RECORDATORIOS
              </Text>
            </View>

            <View style={styles.summaryDivider} />

            <View style={styles.summaryStat}>
              <View style={styles.summaryIcon}>
                <Lucide name="notebook-pen" size={19} color="#76518C" />
              </View>
              <Text style={styles.summaryNumber}>
                {counts.nota + counts.checklist}
              </Text>
              <Text style={[styles.summaryLabel, { color: '#76518C' }]}>
                NOTAS Y LISTAS
              </Text>
            </View>
          </View>
        </View>
<View style={styles.sectionHeading}>
          <Text style={styles.sectionTitle}>TU CONTENIDO</Text>
          <Text style={styles.totalLabel}>
            {tasks.length} {tasks.length === 1 ? 'elemento' : 'elementos'}
          </Text>
        </View>

        <View style={styles.searchRow}>
          <View style={styles.search}>
            <Lucide name="search" size={17} color={COLORS.brightWine} />
            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder="Buscar en mi libreta..."
              placeholderTextColor={COLORS.soft}
              style={styles.searchInput}
            />
            {!!search && (
              <Pressable onPress={() => setSearch('')}>
                <Lucide name="x" size={17} color={COLORS.muted} />
              </Pressable>
            )}
          </View>

          <Pressable
            style={styles.filterButton}
            onPress={() => setFiltersOpen(open => !open)}
          >
            <Lucide name="funnel" size={16} color={COLORS.brightWine} />
            <Text style={styles.filterButtonText}>Filtrar</Text>
            <Lucide
              name={filtersOpen ? 'chevron-up' : 'chevron-down'}
              size={16}
              color={COLORS.brightWine}
            />
          </Pressable>
        </View>


        {filtersOpen && (
          <View style={styles.filterPanel}>
            <Text style={styles.filterPanelTitle}>
              FILTRAR MI LIBRETA
            </Text>

            <Text style={styles.filterPanelSubtitle}>
              CATEGORÍAS
            </Text>

            <View style={styles.filterOptions}>
              {FILTERS.map(filter => {
                const isActive = activeFilter === filter.id;
                const count =
                  filter.id === 'todo'
                    ? tasks.length
                    : filter.id === 'archivados'
                      ? archivedTasks.length
                      : counts[filter.id];

                return (
                  <Pressable
                    key={filter.id}
                    onPress={() => setActiveFilter(filter.id)}
                    style={[
                      styles.filterOption,
                      isActive && styles.filterOptionActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.filterOptionText,
                        isActive && styles.filterOptionTextActive,
                      ]}
                    >
                      {filter.label}
                    </Text>

                    <Text
                      style={[
                        styles.filterOptionCount,
                        isActive && styles.filterOptionTextActive,
                      ]}
                    >
                      {count}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {activeFilter !== 'todo' && (
              <Pressable
                style={styles.filterClearButton}
                onPress={() => setActiveFilter('todo')}
              >
                <Text style={styles.filterClearText}>
                  LIMPIAR FILTROS
                </Text>
              </Pressable>
            )}
          </View>
        )}
        <View style={styles.listHeading}>
          <Text style={styles.sectionTitle}>
            {activeFilter === 'todo'
              ? 'RECIENTES'
              : FILTERS.find(item => item.id === activeFilter)?.label.toUpperCase()}
          </Text>
        </View>

        {loading ? (
          <View style={styles.messageContainer}>
            <ActivityIndicator size="large" color={COLORS.brightWine} />
            <Text style={styles.messageText}>Organizando tu libreta...</Text>
          </View>
        ) : error ? (
          <View style={styles.messageContainer}>
            <Lucide name="cloud-alert" size={30} color={COLORS.soft} />
            <Text style={styles.messageText}>{error}</Text>
            <Pressable
              style={styles.retryButton}
              onPress={() => loadTasks()}
            >
              <Text style={styles.retryText}>VOLVER A INTENTAR</Text>
            </Pressable>
          </View>
        ) : filteredTasks.length === 0 ? (
          <View style={styles.emptyCard}>
            <View style={styles.emptyIcon}>
              <Lucide
                name="notebook-pen"
                size={29}
                color={COLORS.brightWine}
              />
            </View>
            <Text style={styles.emptyTitle}>
              {search
                ? 'No encontramos resultados'
                : activeFilter === 'todo'
                  ? 'Tu libreta está esperando'
                  : 'Todavía no hay contenido aquí'}
            </Text>
            <Text style={styles.emptyDescription}>
              {search
                ? 'Prueba con otra palabra.'
                : 'Crea tu primera nota, recordatorio o lista para comenzar.'}
            </Text>
          </View>
        ) : (
          <View style={styles.taskList}>
            {filteredTasks.map(renderTaskCard)}
          </View>
        )}
      </ScrollView>

      {showCreateMenu && (
        <Pressable
          style={styles.menuBackdrop}
          onPress={() => setShowCreateMenu(false)}
        >
          <View style={styles.createMenu}>
            <Text style={styles.menuTitle}>¿Qué deseas crear?</Text>

            {[
              {
                type: 'nota' as const,
                icon: 'notebook-pen' as const,
                title: 'Nueva nota',
                description: 'Guarda ideas y apuntes.',
                accent: isDarkTheme ? '#E49AAF' : '#A84364',
                tint: isDarkTheme ? '#3A202B' : '#F7DDE5',
              },
              {
                type: 'recordatorio' as const,
                icon: 'bell-ring' as const,
                title: 'Nuevo recordatorio',
                description: 'Ten presentes tus pendientes.',
                accent: isDarkTheme ? '#F08A78' : '#B94A3E',
                tint: isDarkTheme ? '#3B211F' : '#F8E0DC',
              },
              {
                type: 'checklist' as const,
                icon: 'list-checks' as const,
                title: 'Nueva checklist',
                description: 'Divide tus tareas en pasos.',
                accent: isDarkTheme ? '#B99ACB' : '#76518C',
                tint: isDarkTheme ? '#302438' : '#EDE2F3',
              },
              {
                type: 'tarea' as const,
                icon: 'clipboard-list' as const,
                title: 'Nueva tarea',
                description: 'Registra una actividad.',
                accent: isDarkTheme ? '#E47D9B' : '#800427',
                tint: isDarkTheme ? '#3B1C28' : '#F4DCE3',
              },
            ].map((option) => (
              <Pressable
                key={option.type}
                style={[
                  styles.menuOption,
                  {
                    backgroundColor: option.tint,
                    borderColor: option.accent,
                  },
                ]}
                onPress={() => openForm(option.type)}
              >
                <View style={[styles.menuOptionIcon, { backgroundColor: option.accent }]}>
                  <Lucide name={option.icon} size={20} color="#800427" />
                </View>
                <View style={styles.menuOptionText}>
                  <Text style={[styles.menuOptionTitle, { color: option.accent }]}>
                    {option.title}
                  </Text>
                  <Text style={styles.menuOptionDescription}>
                    {option.description}
                  </Text>
                </View>
                <Lucide name="chevron-right" size={18} color={option.accent} />
              </Pressable>
            ))}
          </View>
        </Pressable>
      )}
      <Modal
        visible={selectedTask !== null}
        transparent
        animationType="fade"
        onRequestClose={closeTaskActions}
      >
        <View style={styles.taskActionOverlay}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={closeTaskActions}
          />

          {selectedTask && actionPalette && (
            <LinearGradient
              style={[
                styles.taskActionPanel,
                { borderColor: actionPalette.border },
              ]}
              colors={actionPalette.gradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            >
              <View style={styles.taskActionHeader}>
                <Lucide
                  name="archive"
                  size={21}
                  color={actionPalette.accent}
                />
                <Text
                  style={[
                    styles.taskActionEyebrow,
                    { color: actionPalette.accent },
                  ]}
                >
                  GESTIONAR ACTIVIDAD
                </Text>
              </View>

              <Text
                style={[
                  styles.taskActionTitle,
                  { color: actionPalette.text },
                ]}
                numberOfLines={2}
              >
                {selectedTask.title}
              </Text>

              <Text
                style={[
                  styles.taskActionDescription,
                  { color: actionPalette.muted },
                ]}
              >
                ¿Qué deseas hacer con este contenido?
              </Text>

              {activeFilter === 'archivados' ? (
                <Pressable
                  style={[
                    styles.taskActionButton,
                    {
                      backgroundColor: actionPalette.buttonBg,
                      borderColor: actionPalette.border,
                    },
                  ]}
                  onPress={restoreSelectedTask}
                >
                  <Lucide name="archive-restore" size={18} color={actionPalette.accent} />
                  <Text
                    style={[
                      styles.taskActionButtonText,
                      { color: actionPalette.text },
                    ]}
                  >
                    Restaurar
                  </Text>
                </Pressable>
              ) : (
                <Pressable
                  style={[
                    styles.taskActionButton,
                    {
                      backgroundColor: actionPalette.buttonBg,
                      borderColor: actionPalette.border,
                    },
                  ]}
                  onPress={archiveTask}
                >
                  <Lucide name="archive" size={18} color={actionPalette.accent} />
                  <Text
                    style={[
                      styles.taskActionButtonText,
                      { color: actionPalette.text },
                    ]}
                  >
                    Archivar
                  </Text>
                </Pressable>
              )}

              <Pressable
                style={[
                  styles.taskActionButton,
                  styles.taskDeleteButton,
                  { borderColor: actionPalette.border },
                ]}
                onPress={deleteSelectedTask}
              >
                <Lucide name="trash-2" size={18} color={COLORS.danger} />
                <Text
                  style={[
                    styles.taskActionButtonText,
                    { color: COLORS.text },
                  ]}
                >
                  Eliminar
                </Text>
              </Pressable>

              <Pressable
                style={styles.taskCancelButton}
                onPress={closeTaskActions}
              >
                <Text style={styles.taskCancelText}>Cancelar</Text>
              </Pressable>
            </LinearGradient>
          )}
        </View>
      </Modal>
      <Pressable
        style={styles.fab}
        onPress={() => setShowCreateMenu(current => !current)}
      >
        <Lucide
          name={showCreateMenu ? 'x' : 'plus'}
          size={25}
          color={COLORS.white}
        />
      </Pressable>

      <BottomNavigation
        activeScreen="Tasks"
        onHome={() => navigation.navigate('Home')}
        onSubjects={() => navigation.navigate('Subjects')}
        onTasks={() => navigation.navigate('Tasks')}
      />
    </View>
  );
}

function createStyles(COLORS: TaskScreenColors) {
  return StyleSheet.create({
    headerActionsPosition: {
    transform: [{ translateY: 70 }],
  },
container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 56,
    paddingBottom: 125,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 20,
  },
  eyebrow: {
    color: COLORS.brightWine,
    fontFamily: FONTS.body,
    fontSize: 10,
    letterSpacing: 1,
    marginBottom: 2,
    marginTop: 8,
  },
  title: {
    color: COLORS.text,
    fontFamily: FONTS.title,
    fontSize: 45,
    marginTop: 5,
    maxWidth: 270,
  },
  subtitle: {
    color: COLORS.muted,
    fontFamily: FONTS.body,
    fontSize: 12,
    marginTop: 6,
  },
  headerIcon: {
    width: 51,
    height: 51,
    borderRadius: 17,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerText: {
    flex: 1,
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerTitleBar: {
    width: 3,
    height: 26,
    backgroundColor: COLORS.brightWine,
  },
  headerTitle: {
    color: COLORS.text,
    fontFamily: FONTS.title,
    fontSize: 30,
    letterSpacing: 1,
  },
  headerTitleAccent: {
    color: COLORS.brightWine,
  },
  summarySection: {
    marginTop: 2,
    marginBottom: 18,
  },
  summaryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    paddingHorizontal: 3,
  },
  summaryTitle: {
    color: COLORS.text,
    fontFamily: FONTS.title,
    fontSize: 17,
    letterSpacing: 1,
  },
  summaryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3C8D4',
    borderWidth: 1.5,
    borderColor: '#D77D99',
    borderRadius: 18,
    paddingVertical: 11,
    paddingHorizontal: 5,
  },
  summaryStat: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    paddingHorizontal: 2,
  },
  summaryIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: '#EBAABD',
    borderWidth: 1,
    borderColor: '#D77D99',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  summaryNumber: {
    color: '#651D36',
    fontFamily: FONTS.title,
    fontSize: 27,
  },
  summaryLabel: {
    fontFamily: FONTS.bodyBold,
    fontSize: 9,
    textAlign: 'center',
  },
  summaryDivider: {
    width: 1,
    height: 48,
    backgroundColor: 'rgba(255,255,255,0.28)',
  },searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 16,
  },
  search: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 44,
    paddingHorizontal: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#D77D99',
    backgroundColor: '#EBAABD',
  },
  filterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 44,
    paddingHorizontal: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#D77D99',
    backgroundColor: '#EBAABD',
  },
  filterPanel: {
    backgroundColor: COLORS.card,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 15,
    marginBottom: 18,
  },
  filterPanelTitle: {
    color: COLORS.text,
    fontFamily: 'BebasNeue_400Regular',
    fontSize: 22,
    letterSpacing: 1,
    textAlign: 'center',
    marginBottom: 5,
  },
  filterPanelSubtitle: {
    color: COLORS.brightWine,
    fontFamily: 'BebasNeue_400Regular',
    fontSize: 14,
    letterSpacing: 0.8,
    marginTop: 13,
    marginBottom: 9,
  },
  filterOptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 9,
  },
  filterOption: {
    width: '48%',
    minHeight: 42,
    paddingHorizontal: 11,
    paddingVertical: 9,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.card,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  filterOptionActive: {
    backgroundColor: COLORS.primaryDark,
    borderColor: COLORS.primary,
  },
  filterOptionText: {
    color: COLORS.muted,
    fontSize: 11,
    fontWeight: '700',
  },
  filterOptionTextActive: {
    color: COLORS.text,
  },
  filterOptionCount: {
    color: COLORS.muted,
    fontSize: 11,
    fontWeight: '800',
  },
  filterClearButton: {
    alignSelf: 'center',
    marginTop: 17,
    paddingHorizontal: 18,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: COLORS.primaryDark,
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
  filterClearText: {
    color: COLORS.text,
    fontFamily: 'BebasNeue_400Regular',
    fontSize: 14,
    letterSpacing: 1,
  },  filterButtonText: {
    color: COLORS.text,
    fontFamily: FONTS.bodyBold,
    fontSize: 12,
  },
sectionHeading: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 13,
  },
  sectionTitle: {
    color: COLORS.text,
    fontFamily: FONTS.bodyBold,
    fontSize: 12,
    letterSpacing: 1.3,
  },
  totalLabel: {
    color: COLORS.soft,
    fontFamily: FONTS.body,
    fontSize: 11,
  },
  searchBox: {
    minHeight: 49,
    backgroundColor: COLORS.card,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 16,
  },
  searchInput: {
    flex: 1,
    color: COLORS.text,
    fontFamily: FONTS.body,
    fontSize: 13,
    paddingVertical: 11,
  },
  filters: {
    gap: 8,
    paddingBottom: 24,
  },
  filterChip: {
    paddingHorizontal: 15,
    paddingVertical: 9,
    borderRadius: 20,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  filterChipActive: {
    backgroundColor: '#F3C8D4',
    borderColor: '#D77D99',
  },
  filterText: {
    color: COLORS.muted,
    fontFamily: FONTS.bodyBold,
    fontSize: 11,
  },
  filterTextActive: {
    color: COLORS.text,
  },
  listHeading: {
    marginBottom: 14,
  },
  taskList: {
    gap: 12,
  },
  taskCard: {
    backgroundColor: COLORS.card,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
  },
    cardActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
    marginTop: 12,
  },
  editButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingVertical: 9,
    paddingHorizontal: 14,
    borderRadius: 10,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  editButtonText: {
    color: COLORS.brightWine,
    fontFamily: FONTS.bodyBold,
    fontSize: 12,
  },
  completeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingVertical: 9,
    paddingHorizontal: 14,
    borderRadius: 10,
    backgroundColor: COLORS.primaryDark,
    borderWidth: 1,
    borderColor: COLORS.primaryDark,
  },
  completeButtonText: {
    color: COLORS.text,
    fontFamily: FONTS.bodyBold,
    fontSize: 12,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 13,
  },
  categoryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  categoryIcon: {
    width: 29,
    height: 29,
    borderRadius: 9,
    backgroundColor: '#EBAABD',
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryLabel: {
    color: COLORS.brightWine,
    fontFamily: FONTS.bodyBold,
    fontSize: 9,
    letterSpacing: 1,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 5,
    backgroundColor: COLORS.primary,
  },
  statusDotInProgress: {
    backgroundColor: COLORS.primary,
  },
  statusDotCompleted: {
    backgroundColor: COLORS.muted,
  },
  taskTitle: {
    color: COLORS.text,
    fontFamily: FONTS.bodyBold,
    fontSize: 16,
    lineHeight: 22,
  },
  completedText: {
    color: COLORS.muted,
  },
  taskDescription: {
    color: COLORS.muted,
    fontFamily: FONTS.body,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 6,
  },
  checklistProgress: {
    marginTop: 17,
  },
  checklistProgressText: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  progressLabel: {
    color: COLORS.soft,
    fontFamily: FONTS.bodyBold,
    fontSize: 9,
    letterSpacing: 0.7,
  },
  progressNumber: {
    color: COLORS.text,
    fontFamily: FONTS.bodyBold,
    fontSize: 10,
  },
  progressTrack: {
    height: 5,
    backgroundColor: '#EBAABD',
    borderRadius: 5,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: COLORS.brightWine,
    borderRadius: 5,
  },
    subtaskList: {
    marginTop: 12,
    gap: 9,
  },
  subtaskRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 5,
  },
  starIcon: {
    width: 22,
    textAlign: 'center',
    fontSize: 21,
    color: COLORS.brightWine,
    fontFamily: FONTS.bodyBold,
  },
  subtaskText: {
    flex: 1,
    color: COLORS.text,
    fontFamily: FONTS.body,
    fontSize: 13,
  },
  subtaskCompleted: {
    color: COLORS.soft,
    textDecorationLine: 'line-through',
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 13,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    marginTop: 16,
    paddingTop: 12,
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  dateText: {
    color: COLORS.soft,
    fontFamily: FONTS.body,
    fontSize: 10,
  },
  stateText: {
    color: COLORS.orange,
    fontFamily: FONTS.bodyBold,
    fontSize: 9,
    marginLeft: 'auto',
  },
  inProgressState: {
    color: COLORS.primary,
  },
  completedState: {
    color: COLORS.muted,
  },
  messageContainer: {
    alignItems: 'center',
    paddingVertical: 40,
    gap: 12,
  },
  messageText: {
    color: COLORS.muted,
    fontFamily: FONTS.body,
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 19,
  },
  retryButton: {
    backgroundColor: '#F3C8D4',
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 10,
    marginTop: 5,
  },
  retryText: {
    color: COLORS.text,
    fontFamily: FONTS.bodyBold,
    fontSize: 10,
    letterSpacing: 0.8,
  },
  emptyCard: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 18,
    padding: 25,
    alignItems: 'center',
    marginTop: 4,
  },
  emptyIcon: {
    width: 62,
    height: 62,
    borderRadius: 20,
    backgroundColor: '#EBAABD',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  emptyTitle: {
    color: COLORS.text,
    fontFamily: FONTS.bodyBold,
    fontSize: 15,
    textAlign: 'center',
  },
  emptyDescription: {
    color: COLORS.muted,
    fontFamily: FONTS.body,
    fontSize: 12,
    lineHeight: 19,
    textAlign: 'center',
    marginTop: 8,
  },
  menuBackdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'flex-end',
    paddingHorizontal: 18,
    paddingBottom: 100,
  },
  createMenu: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 21,
    padding: 18,
  },
  menuTitle: {
    color: COLORS.text,
    fontFamily: FONTS.title,
    fontSize: 22,
    marginBottom: 12,
  },
  menuOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    marginTop: 9,
    borderWidth: 1,
    borderRadius: 15,
  },
  menuOptionIcon: {
    width: 40,
    height: 40,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuOptionText: {
    flex: 1,
  },
  menuOptionTitle: {
    color: COLORS.text,
    fontFamily: FONTS.bodyBold,
    fontSize: 13,
  },
  menuOptionDescription: {
    color: COLORS.muted,
    fontFamily: FONTS.body,
    fontSize: 11,
    marginTop: 3,
  },
  taskActionOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.74)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 26,
  },
  taskActionPanel: {
    width: '100%',
    maxWidth: 390,
    borderRadius: 23,
    borderWidth: 1,
    padding: 22,
    overflow: 'hidden',
    elevation: 15,
  },
  taskActionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 17,
  },
  taskActionEyebrow: {
    fontFamily: FONTS.medium,
    fontSize: 11,
    letterSpacing: 1.2,
  },
  taskActionTitle: {
    fontFamily: FONTS.title,
    fontSize: 25,
    marginBottom: 7,
  },
  taskActionDescription: {
    fontFamily: FONTS.body,
    fontSize: 13,
    lineHeight: 19,
    marginBottom: 20,
  },
  taskActionButton: {
    minHeight: 49,
    borderRadius: 13,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginBottom: 10,
  },
  taskDeleteButton: {
    backgroundColor: 'rgba(0,0,0,0.15)',
  },
  taskActionButtonText: {
    fontFamily: FONTS.medium,
    fontSize: 14,
  },
  taskCancelButton: {
    alignItems: 'center',
    paddingVertical: 12,
    marginTop: 2,
  },
  taskCancelText: {
    color: COLORS.muted,
    fontFamily: FONTS.medium,
    fontSize: 13,
  },  fab: {
    position: 'absolute',
    right: 23,
    bottom: 106,
    width: 55,
    height: 55,
    borderRadius: 19,
    backgroundColor: COLORS.brightWine,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 7,
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
  },

  });
}







