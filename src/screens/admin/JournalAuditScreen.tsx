import { useEffect, useState } from 'react';
import { ActivityIndicator, View, Text, Pressable, FlatList, TextInput } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AdminStackParamList } from '../../navigation/types';
import Screen from '../../components/ui/Screen';
import { colors } from '../../theme';
import { listBannedAccounts, listAdminReports } from '../../lib/api';

type Props = NativeStackScreenProps<AdminStackParamList, 'JournalAudit'>;

type SecurityEvent = {
  id: string;
  actor: string;
  action: string;
  detail: string;
  createdAt: string;
  icon: 'block' | 'report-problem';
  color: string;
};

export default function JournalAuditScreen({ navigation }: Props) {
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [events, setEvents] = useState<SecurityEvent[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const fetchActivity = async () => {
      try {
        const [banned, reports] = await Promise.all([listBannedAccounts(), listAdminReports()]);
        const activity: SecurityEvent[] = [
          ...banned.map((ban) => ({
            id: `ban-${ban.id}`,
            actor: 'Modération',
            action: ban.definitive ? 'Bannissement définitif actif' : 'Suspension active',
            detail: `Compte #${ban.user_id} · ${ban.reason}`,
            createdAt: ban.banned_at,
            icon: 'block' as const,
            color: colors.error,
          })),
          ...reports.map((report) => ({
            id: `report-${report.id}`,
            actor: report.reporter_name || `Compte #${report.reported_by_user_id}`,
            action: 'Signalement en attente',
            detail: `${report.job_title || report.reported_user_name || `Signalement #${report.id}`} · ${report.reason}`,
            createdAt: report.created_at,
            icon: 'report-problem' as const,
            color: colors.tertiary,
          })),
        ].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
        if (active) {
          setEvents(activity);
          setError('');
        }
      } catch (err) {
        if (active) setError((err as Error).message || 'Impossible de charger l’activité de modération.');
      } finally {
        if (active) setLoading(false);
      }
    };

    void fetchActivity();
    return () => { active = false; };
  }, []);

  const filtered = events.filter((event) =>
    `${event.action} ${event.detail} ${event.actor}`.toLowerCase().includes(search.trim().toLowerCase()),
  );

  return (
    <Screen>
      <View className="h-14 flex-row items-center gap-3 px-container-margin">
        <Pressable onPress={() => navigation.goBack()} hitSlop={8}>
          <MaterialIcons style={{ transform: [{ translateY: 4 }] }} name="arrow-back" size={24} color={colors.primary} />
        </Pressable>
        <Text className="font-sans-bold text-headline-md text-primary">Activité de modération</Text>
      </View>
      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: 20, gap: 12 }}
        ListHeaderComponent={
          <View className="mb-md gap-md">
            <Text className="font-sans text-body-md text-on-surface-variant">
              Suspensions actives et signalements en attente. L’historique complet des actions administratives n’est pas enregistré.
            </Text>
            <View className="h-12 flex-row items-center gap-2 rounded-xl border border-outline-variant bg-surface-container-low px-md">
              <MaterialIcons name="search" size={20} color={colors.onSurfaceVariant} />
              <TextInput
                value={search}
                onChangeText={setSearch}
                placeholder="Rechercher une activité..."
                placeholderTextColor={colors.outline}
                className="flex-1 font-sans text-body-md text-on-surface"
              />
            </View>
            {error ? <Text className="font-sans text-body-md text-error">{error}</Text> : null}
          </View>
        }
        renderItem={({ item }) => (
          <View className="flex-row items-start gap-md rounded-xl border border-outline-variant/30 bg-surface-container-lowest p-md shadow-sm">
            <View className="h-11 w-11 items-center justify-center rounded-full bg-surface-container-high">
              <MaterialIcons name={item.icon} size={18} color={item.color} />
            </View>
            <View className="flex-1">
              <Text className="font-sans-semibold text-title-md text-on-surface">{item.action}</Text>
              <Text className="font-sans text-label-md text-on-surface-variant">{item.actor}</Text>
              <Text className="font-sans text-body-md text-on-surface-variant">{item.detail}</Text>
              <Text className="font-sans text-[11px] text-outline">{new Date(item.createdAt).toLocaleString('fr-FR')}</Text>
            </View>
          </View>
        )}
        ListEmptyComponent={loading ? (
          <ActivityIndicator className="mt-12" color={colors.primary} />
        ) : error ? (
          <Text className="py-8 text-center font-sans text-body-md text-error">{error}</Text>
        ) : (
          <View className="items-center gap-2 py-xl">
            <MaterialIcons name="event-busy" size={40} color={colors.outline} />
            <Text className="font-sans text-body-md text-on-surface-variant">Aucune activité correspondante.</Text>
          </View>
        )}
      />
    </Screen>
  );
}
