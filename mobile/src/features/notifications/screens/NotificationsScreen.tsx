
 // Lista de notificaciones (tareas nuevas, cambios de fecha, recordatorios y resúmenes).
// Tocar una la marca como leída y abre la tarea si tiene una asociada.
import { useCallback, useMemo, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Lucide } from '@react-native-vector-icons/lucide';
import * as Notifications from 'expo-notifications';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import type { RootStackParamList } from '../../../navigation/AppNavigator';
import { apiRequest } from '../../../services/api/api';
import { useAppTheme } from '../../../core/theme/ThemeProvider';
import { FONTS } from '../../../core/theme/fonts';
import ScreenHeader from '../../../shared/components/ScreenHeader';
import type {
  NotificationDto,
  NotificationKind,
  NotificationsResponse,
} from '../../../models/notification';
import { formatRelative } from '../../tasks/utils/taskTiming';

type Props = NativeStackScreenProps<RootStackParamList, 'Notifications'>;

const PAGE_SIZE = 20;

const KIND_ICON = {
  NEW_TASK: 'file-plus',
  DUE_DATE_CHANGED: 'calendar-sync',
  REMINDER: 'alarm-clock',
  SYNC_SUMMARY: 'refresh-cw',
  SYSTEM: 'info',
} as const satisfies Record<NotificationKind, string>;

export default function NotificationsScreen({ navigation }: Props) {
  const { colors } = useAppTheme();

  const [items, setItems] = useState<NotificationDto[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const styles = useMemo(
    () =>
      StyleSheet.create({
        container: {
          flex: 1,
          backgroundColor: colors.background,
        },
        content: {
          paddingTop: 52,
          paddingHorizontal: 22,
          paddingBottom: 50,
          flexGrow: 1,
        },
        readAll: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: 7,
          paddingHorizontal: 12,
          paddingVertical: 9,
          borderRadius: 13,
          backgroundColor: colors.primaryDeep,
          borderWidth: 1,
          borderColor: colors.border,
        },
        readAllText: {
          fontFamily: FONTS.medium,
          fontSize: 13,
          color: colors.text,
        },
        item: {
          flexDirection: 'row',
          gap: 13,
          backgroundColor: colors.surface,
          borderRadius: 19,
          borderWidth: 1,
          borderColor: colors.border,
          padding: 15,
          marginBottom: 13,
        },
        itemUnread: {
          borderColor: colors.primary,
          borderWidth: 1.5,
        },
        itemIcon: {
          width: 45,
          height: 45,
          borderRadius: 15,
          backgroundColor: colors.primaryDeep,
          borderWidth: 1,
          borderColor: colors.border,
          alignItems: 'center',
          justifyContent: 'center',
        },
        itemIconUrgent: {
          backgroundColor: colors.primary,
          borderColor: colors.primary,
        },
        itemBody: {
          flex: 1,
          gap: 5,
        },
        itemTop: {
          flexDirection: 'row',
          alignItems: 'flex-start',
          gap: 8,
        },
        itemTitle: {
          flex: 1,
          fontFamily: FONTS.body,
          fontSize: 15,
          lineHeight: 21,
          color: colors.text,
        },
        bold: {
          fontFamily: FONTS.bodyBold,
        },
        unreadDot: {
          width: 9,
          height: 9,
          borderRadius: 5,
          marginTop: 6,
          backgroundColor: colors.primary,
        },
        itemText: {
          fontFamily: FONTS.body,
          fontSize: 13,
          lineHeight: 20,
          color: colors.muted,
        },
        itemMeta: {
          fontFamily: FONTS.medium,
          fontSize: 11,
          color: colors.soft,
          marginTop: 3,
        },
        empty: {
          alignItems: 'center',
          gap: 10,
          marginTop: 42,
          paddingHorizontal: 24,
          paddingVertical: 30,
          borderRadius: 20,
          backgroundColor: colors.surface,
          borderWidth: 1,
          borderColor: colors.border,
        },
        emptyIcon: {
          width: 65,
          height: 65,
          borderRadius: 22,
          backgroundColor: colors.primaryDeep,
          borderWidth: 1,
          borderColor: colors.border,
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: 4,
        },
        emptyText: {
          fontFamily: FONTS.title,
          fontSize: 23,
          letterSpacing: 0.4,
          color: colors.text,
          textAlign: 'center',
        },
        emptySub: {
          fontFamily: FONTS.body,
          fontSize: 13,
          lineHeight: 20,
          color: colors.muted,
          textAlign: 'center',
        },
        loading: {
          marginTop: 30,
        },
        footerLoading: {
          marginVertical: 18,
        },
      }),
    [colors],
  );

  // Contador de no leídas en pantalla y en el icono de la app.
  const updateUnread = (count: number) => {
    setUnread(count);
    Notifications.setBadgeCountAsync(count).catch(() => {});
  };

  // Carga una página; la 1 reemplaza la lista y las demás se agregan al final.
  const loadPage = useCallback(async (target: number) => {
    try {
      const response = await apiRequest<NotificationsResponse>(
        `/notifications?page=${target}&limit=${PAGE_SIZE}`,
        { method: 'GET' },
      );

      setItems((current) =>
        target === 1 ? response.data : [...current, ...response.data],
      );
      setPage(response.meta.page);
      setTotalPages(response.meta.totalPages);
      setUnread(response.meta.unreadCount);
      Notifications.setBadgeCountAsync(response.meta.unreadCount).catch(() => {});
    } catch (err) {
      Alert.alert(
        'No se pudieron cargar las notificaciones',
        err instanceof Error ? err.message : 'Inténtalo de nuevo.',
      );
    } finally {
      setLoading(false);
      setLoadingMore(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadPage(1);
    }, [loadPage]),
  );

  const loadMore = () => {
    if (loadingMore || loading || page >= totalPages) return;
    setLoadingMore(true);
    loadPage(page + 1);
  };

  const open = (item: NotificationDto) => {
    if (!item.isRead) {
      setItems((current) =>
        current.map((n) =>
          n.id === item.id ? { ...n, isRead: true } : n,
        ),
      );
      updateUnread(Math.max(0, unread - 1));
      apiRequest(`/notifications/${item.id}/read`, {
        method: 'PATCH',
      }).catch(() => {});
    }

    if (item.taskId) {
      navigation.navigate('TaskDetail', { taskId: item.taskId });
    }
  };

  const markAllRead = async () => {
    try {
      await apiRequest('/notifications/read-all', { method: 'POST' });
      setItems((current) => current.map((n) => ({ ...n, isRead: true })));
      updateUnread(0);
    } catch (err) {
      Alert.alert(
        'No se pudo actualizar',
        err instanceof Error ? err.message : 'Inténtalo de nuevo.',
      );
    }
  };

  const renderItem = ({ item }: { item: NotificationDto }) => (
    <Pressable
      style={[styles.item, !item.isRead && styles.itemUnread]}
      onPress={() => open(item)}
      accessibilityRole="button"
      accessibilityLabel={`${item.isRead ? '' : 'Sin leer. '}${item.title}`}
    >
      <View
        style={[
          styles.itemIcon,
          item.category === 'URGENT' && styles.itemIconUrgent,
        ]}
      >
        <Lucide
          name={KIND_ICON[item.kind] ?? 'bell'}
          size={21}
          color={colors.text}
        />
      </View>

      <View style={styles.itemBody}>
        <View style={styles.itemTop}>
          <Text
            style={[styles.itemTitle, !item.isRead && styles.bold]}
            numberOfLines={2}
          >
            {item.title}
          </Text>
          {!item.isRead && <View style={styles.unreadDot} />}
        </View>

        <Text style={styles.itemText} numberOfLines={3}>
          {item.body}
        </Text>

        <Text style={styles.itemMeta}>
          {formatRelative(item.createdAt)}
        </Text>
      </View>
    </Pressable>
  );

  return (
    <View style={styles.container}>
      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={styles.content}
        onEndReached={loadMore}
        onEndReachedThreshold={0.4}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              loadPage(1);
            }}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
        ListHeaderComponent={
          <ScreenHeader
            title="NOTIFICACIONES"
            subtitle={
              unread > 0
                ? `Tienes ${unread} sin leer.`
                : 'Estás al día.'
            }
            icon="bell"
            onBack={() => navigation.goBack()}
            right={
              unread > 0 ? (
                <Pressable
                  style={styles.readAll}
                  onPress={markAllRead}
                  accessibilityRole="button"
                  accessibilityLabel="Marcar todas como leídas"
                >
                  <Lucide
                    name="check-check"
                    size={16}
                    color={colors.text}
                  />
                  <Text style={styles.readAllText}>Marcar todas</Text>
                </Pressable>
              ) : undefined
            }
          />
        }
        ListEmptyComponent={
          loading ? (
            <ActivityIndicator
              color={colors.primary}
              style={styles.loading}
            />
          ) : (
            <View style={styles.empty}>
              <View style={styles.emptyIcon}>
                <Lucide
                  name="bell-off"
                  size={29}
                  color={colors.text}
                />
              </View>
              <Text style={styles.emptyText}>
                AÚN NO HAY AVISOS
              </Text>
              <Text style={styles.emptySub}>
                Conecta Moodle o Classroom para recibir avisos de tus entregas.
              </Text>
            </View>
          )
        }
        ListFooterComponent={
          loadingMore ? (
            <ActivityIndicator
              color={colors.primary}
              style={styles.footerLoading}
            />
          ) : undefined
        }
      />
    </View>
  );
}
