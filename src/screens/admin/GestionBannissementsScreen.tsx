import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, View, Text, Pressable, FlatList } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Screen from '../../components/ui/Screen';
import { AdminStackParamList, AdminTabParamList } from '../../navigation/types';
import { colors } from '../../theme';
import { listBannedAccounts, unbanUser, type BannedAccount } from '../../lib/api';

export default function GestionBannissementsScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<AdminTabParamList>>();
  const stackNavigation = navigation.getParent<NativeStackNavigationProp<AdminStackParamList>>();
  const [users, setUsers] = useState<BannedAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyUserId, setBusyUserId] = useState<number | null>(null);

  const loadBanned = useCallback(async () => {
    setLoading(true);
    try {
      setUsers(await listBannedAccounts());
      setError('');
    } catch (err) {
      setError((err as Error).message || 'Impossible de charger les comptes suspendus.');
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { void loadBanned(); }, [loadBanned]));

  const handleUnban = (user: BannedAccount) => {
    Alert.alert('Réhabiliter ce compte ?', `Compte #${user.user_id} · ${user.reason}`, [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Réhabiliter',
        onPress: async () => {
          setBusyUserId(user.user_id);
          try {
            await unbanUser(user.user_id);
            setUsers((list) => list.filter((item) => item.user_id !== user.user_id));
          } catch (err) {
            Alert.alert('Action impossible', (err as Error).message || 'Impossible de réhabiliter ce compte.');
          } finally {
            setBusyUserId(null);
          }
        },
      },
    ]);
  };

  const recentCutoff = Date.now() - 24 * 60 * 60 * 1000;
  const stats = {
    total: users.length,
    recent: users.filter((user) => {
      const bannedAt = Date.parse(user.banned_at);
      return Number.isFinite(bannedAt) && bannedAt >= recentCutoff;
    }).length,
    definitive: users.filter((user) => user.definitive).length,
  };

  return (
    <Screen>
      <View className="gap-1 px-container-margin pb-md pt-md">
        <Text className="font-sans-bold text-headline-lg text-on-surface">Bannissements</Text>
        <Text className="font-sans text-body-md text-on-surface-variant">
          Comptes suspendus pour violation des règles de la plateforme.
        </Text>
      </View>

      {loading ? (
        <View className="items-center justify-center py-20">
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : error ? (
        <Text className="mx-5 rounded-xl border border-error/30 bg-error-container/10 p-md font-sans text-body-md text-error">{error}</Text>
      ) : (
        <FlatList
          data={users}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={{ padding: 20, gap: 12 }}
          ListHeaderComponent={
            <View className="mb-md gap-2">
              {[
                { label: 'Total bannis', value: stats.total, icon: 'block' as const, color: colors.error, bg: 'bg-error-container/30' },
                { label: 'Suspendus depuis moins de 24 h', value: stats.recent, icon: 'update' as const, color: colors.primary, bg: 'bg-primary-container/30' },
                { label: 'Bannissements définitifs', value: stats.definitive, icon: 'warning' as const, color: colors.tertiary, bg: 'bg-tertiary-container/30' },
              ].map((stat) => (
                <View key={stat.label} className="flex-row items-center gap-md rounded-xl border border-outline-variant/30 bg-surface-container-lowest p-md shadow-sm">
                  <View className={`h-12 w-12 items-center justify-center rounded-full ${stat.bg}`}>
                    <MaterialIcons name={stat.icon} size={22} color={stat.color} />
                  </View>
                  <View>
                    <Text className="font-sans text-label-md uppercase tracking-wide text-on-surface-variant">{stat.label}</Text>
                    <Text className="font-sans-bold text-headline-md text-on-surface">{stat.value}</Text>
                  </View>
                </View>
              ))}
            </View>
          }
          renderItem={({ item }) => (
            <View className="gap-md rounded-xl border border-outline-variant/30 bg-surface-container-lowest p-md shadow-sm">
              <View className="flex-row items-start justify-between gap-2">
                <View className="flex-1 flex-row items-center gap-md">
                  <View className="h-12 w-12 items-center justify-center rounded-full bg-error-container/30">
                    <MaterialIcons name="person" size={20} color={colors.error} />
                  </View>
                  <View className="flex-1">
                    <Text className="font-sans-semibold text-title-lg text-on-surface">Compte #{item.user_id}</Text>
                    <Text className="font-sans text-label-md text-on-surface-variant">
                      {item.definitive ? 'Bannissement définitif' : 'Bannissement temporaire'}
                    </Text>
                  </View>
                </View>
                <View className="rounded-full bg-error px-2 py-0.5">
                  <Text className="text-[10px] font-sans-bold text-on-error">Actif</Text>
                </View>
              </View>
              <Text className="font-sans text-body-md text-on-surface-variant">{item.reason}</Text>
              <Text className="font-sans text-label-md text-outline">Depuis le {new Date(item.banned_at).toLocaleString('fr-FR')}</Text>
              {!item.definitive ? (
                <View className="flex-row gap-2">
                  <Pressable
                    disabled={busyUserId === item.user_id}
                    onPress={() => handleUnban(item)}
                    className="h-10 flex-1 items-center justify-center rounded-lg bg-secondary shadow-sm"
                  >
                    <Text className="font-sans-semibold text-label-lg text-white">{busyUserId === item.user_id ? 'Traitement…' : 'Réhabiliter'}</Text>
                  </Pressable>
                  <Pressable
                    disabled={!stackNavigation || busyUserId === item.user_id}
                    onPress={() => stackNavigation?.navigate('BannissementDefinitif', { userId: item.user_id, name: `Compte #${item.user_id}` })}
                    className="h-10 flex-1 items-center justify-center rounded-lg border border-error/30"
                  >
                    <Text className="font-sans-semibold text-label-lg text-error">Rendre définitif</Text>
                  </Pressable>
                </View>
              ) : null}
            </View>
          )}
          ListEmptyComponent={
            <View className="items-center gap-md py-xl">
              <MaterialIcons name="how-to-reg" size={48} color={colors.secondary} />
              <Text className="font-sans text-body-md text-on-surface-variant">Aucun compte banni actuellement</Text>
            </View>
          }
        />
      )}
    </Screen>
  );
}
