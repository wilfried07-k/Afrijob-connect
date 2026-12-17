import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AdminStackParamList } from '../../navigation/types';
import { listAdminReports, type AdminReport } from '../../lib/api';
import { colors } from '../../theme';

type Props = NativeStackScreenProps<AdminStackParamList, 'GestionContentieuxAvance'>;

export default function GestionContentieuxAvanceScreen({ navigation }: Props) {
  const [reports, setReports] = useState<AdminReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      setReports(await listAdminReports());
      setError('');
    } catch (err) {
      setError((err as Error).message || 'Impossible de charger les signalements.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);

  return (
    <View className="flex-1 bg-background">
      <View className="h-16 flex-row items-center justify-between px-container-margin">
        <View className="flex-row items-center gap-3">
          <Pressable onPress={() => navigation.goBack()} hitSlop={8}>
            <MaterialIcons style={{ transform: [{ translateY: 4 }] }} name="arrow-back" size={24} color={colors.primary} />
          </Pressable>
          <Text className="font-sans-bold text-headline-md text-primary">Dossiers de modération</Text>
        </View>
        <Pressable onPress={() => void refresh()} hitSlop={8}>
          <MaterialIcons name="refresh" size={22} color={colors.primary} />
        </Pressable>
      </View>
      <FlatList
        data={reports}
        keyExtractor={(item) => String(item.id)}
        onRefresh={refresh}
        refreshing={loading}
        contentContainerStyle={{ padding: 20, gap: 12 }}
        ListHeaderComponent={
          <View className="gap-md">
            <Text className="font-sans text-body-md text-on-surface-variant">
              Signalements réels en attente. Les preuves jointes et notes d’instruction ne sont pas encore stockées.
            </Text>
            {error ? <Text className="font-sans text-body-md text-error">{error}</Text> : null}
          </View>
        }
        renderItem={({ item }) => (
          <Pressable
            onPress={() => navigation.navigate('DecisionArbitrageFinal', { reportId: item.id })}
            className="gap-md rounded-xl border border-outline-variant/30 bg-surface-container-lowest p-md shadow-sm"
          >
            <View className="flex-row items-start gap-md">
              <View className="h-12 w-12 items-center justify-center rounded-lg bg-surface-container-low">
                <MaterialIcons name={item.job_offer_id ? 'work' : 'person'} size={20} color={colors.onSurfaceVariant} />
              </View>
              <View className="flex-1">
                <Text className="font-sans-semibold text-title-lg text-on-surface">
                  {item.job_title || (item.reported_user_name ? `Compte : ${item.reported_user_name}` : `Signalement #${item.id}`)}
                </Text>
                {item.company_name ? <Text className="font-sans-medium text-body-md text-primary">{item.company_name}</Text> : null}
                <Text className="mt-1 font-sans text-body-md text-on-surface-variant">{item.reason}</Text>
                <Text className="mt-2 font-sans text-label-md text-on-surface-variant">
                  Signalé par {item.reporter_name || `compte #${item.reported_by_user_id}`} · {new Date(item.created_at).toLocaleString('fr-FR')}
                </Text>
              </View>
            </View>
            <View className="h-10 flex-row items-center justify-center gap-2 rounded-lg bg-primary">
              <MaterialIcons name="gavel" size={16} color="#ffffff" />
              <Text className="font-sans-semibold text-label-lg text-on-primary">Examiner et décider</Text>
            </View>
          </Pressable>
        )}
        ListEmptyComponent={loading ? (
          <ActivityIndicator className="mt-12" color={colors.primary} />
        ) : error ? (
          <Text className="py-8 text-center font-sans text-body-md text-error">{error}</Text>
        ) : (
          <View className="items-center gap-md py-xl">
            <MaterialIcons name="verified-user" size={48} color={colors.secondary} />
            <Text className="font-sans text-body-md text-on-surface-variant">Aucun signalement en attente.</Text>
          </View>
        )}
      />
    </View>
  );
}
