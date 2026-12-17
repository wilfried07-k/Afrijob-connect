import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, View, Text, Pressable, ScrollView } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { colors } from '../../theme';
import { getAdminDashboardSummary, type AdminDashboardSummary } from '../../lib/api';

type Props = { navigation: { goBack: () => void } };

export default function TableauDeBordSupervisionScreen({ navigation }: Props) {
  const [summary, setSummary] = useState<AdminDashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      setSummary(await getAdminDashboardSummary());
      setError('');
    } catch (err) {
      setError((err as Error).message || 'Impossible de charger les indicateurs de supervision.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);

  const metrics = summary ? [
    { label: 'Utilisateurs', value: summary.users, icon: 'group' as const, color: colors.primary },
    { label: 'Offres ouvertes', value: summary.open_jobs, icon: 'work' as const, color: colors.secondary },
    { label: 'Signalements en attente', value: summary.pending_reports, icon: 'report-problem' as const, color: colors.error },
    { label: 'Dossiers KYC en attente', value: summary.pending_kyc, icon: 'verified-user' as const, color: colors.tertiary },
    { label: 'Comptes suspendus', value: summary.active_bans, icon: 'block' as const, color: colors.error },
  ] : [];

  return (
    <View className="flex-1 bg-background">
      <View className="h-16 flex-row items-center justify-between px-container-margin">
        <View className="flex-row items-center gap-3">
          <Pressable onPress={() => navigation.goBack()} hitSlop={8}>
            <MaterialIcons style={{ transform: [{ translateY: 4 }] }} name="arrow-back" size={24} color={colors.primary} />
          </Pressable>
          <Text className="font-sans-bold text-headline-md text-primary">Supervision</Text>
        </View>
        <Pressable onPress={() => void refresh()} hitSlop={8}>
          <MaterialIcons name="refresh" size={22} color={colors.primary} />
        </Pressable>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 20, gap: 20, paddingBottom: 32 }}>
        <Text className="font-sans text-body-md text-on-surface-variant">
          Indicateurs disponibles sur les comptes et files de traitement. Les équipes terrain et leur charge ne sont pas gérées par le système.
        </Text>
        {loading ? <ActivityIndicator color={colors.primary} /> : error ? (
          <Text className="font-sans text-body-md text-error">{error}</Text>
        ) : (
          <View className="flex-row flex-wrap gap-2">
            {metrics.map((metric) => (
              <View key={metric.label} className="min-w-[47%] flex-1 gap-2 rounded-xl border border-outline-variant/30 bg-surface-container-lowest p-md shadow-sm">
                <MaterialIcons name={metric.icon} size={20} color={metric.color} />
                <Text className="font-sans text-[11px] text-on-surface-variant">{metric.label}</Text>
                <Text className="font-sans-bold text-headline-md" style={{ color: metric.color }}>{metric.value.toLocaleString('fr-FR')}</Text>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}
