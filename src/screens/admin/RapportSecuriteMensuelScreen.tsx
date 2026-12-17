import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, View, Text, Pressable, ScrollView } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { colors } from '../../theme';
import { getAdminDashboardSummary, listAdminReports, type AdminDashboardSummary, type AdminReport } from '../../lib/api';

type Props = { navigation: { goBack: () => void } };

export default function RapportSecuriteMensuelScreen({ navigation }: Props) {
  const [summary, setSummary] = useState<AdminDashboardSummary | null>(null);
  const [reports, setReports] = useState<AdminReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const [data, pendingReports] = await Promise.all([getAdminDashboardSummary(), listAdminReports()]);
      setSummary(data);
      setReports(pendingReports);
      setError('');
    } catch (err) {
      setError((err as Error).message || 'Impossible de charger les données de modération.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);

  const metrics = summary ? [
    { label: 'Signalements en attente', value: summary.pending_reports, icon: 'report-problem' as const, color: colors.error },
    { label: 'Comptes suspendus', value: summary.active_bans, icon: 'block' as const, color: colors.primary },
    { label: 'Dossiers KYC en attente', value: summary.pending_kyc, icon: 'verified-user' as const, color: colors.tertiary },
  ] : [];

  return (
    <View className="flex-1 bg-background">
      <View className="h-16 flex-row items-center justify-between px-container-margin">
        <View className="flex-row items-center gap-3">
          <Pressable onPress={() => navigation.goBack()} hitSlop={8}>
            <MaterialIcons style={{ transform: [{ translateY: 4 }] }} name="arrow-back" size={24} color={colors.primary} />
          </Pressable>
          <Text className="font-sans-bold text-headline-md text-primary">Sécurité & modération</Text>
        </View>
        <Pressable onPress={() => void refresh()} hitSlop={8}>
          <MaterialIcons name="refresh" size={22} color={colors.primary} />
        </Pressable>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 20, gap: 20, paddingBottom: 32 }}>
        <Text className="font-sans text-body-md text-on-surface-variant">
          État actuel des signalements et contrôles. L’historique mensuel des incidents n’est pas suivi.
        </Text>
        {loading ? <ActivityIndicator color={colors.primary} /> : error ? (
          <Text className="font-sans text-body-md text-error">{error}</Text>
        ) : (
          <>
            <View className="flex-row flex-wrap gap-2">
              {metrics.map((metric) => (
                <View key={metric.label} className="min-w-[47%] flex-1 gap-2 rounded-xl border border-outline-variant/30 bg-surface-container-lowest p-md shadow-sm">
                  <MaterialIcons name={metric.icon} size={20} color={metric.color} />
                  <Text className="font-sans text-[11px] text-on-surface-variant">{metric.label}</Text>
                  <Text className="font-sans-bold text-headline-md" style={{ color: metric.color }}>{metric.value}</Text>
                </View>
              ))}
            </View>
            <View className="gap-md">
              <Text className="font-sans-semibold text-title-lg text-on-surface">Signalements à examiner</Text>
              {reports.length ? reports.map((report) => (
                <View key={report.id} className="gap-1 rounded-xl border border-outline-variant/30 bg-surface-container-lowest p-md shadow-sm">
                  <Text className="font-sans-semibold text-label-lg text-on-surface">
                    {report.job_title || (report.reported_user_name ? `Compte : ${report.reported_user_name}` : `Signalement #${report.id}`)}
                  </Text>
                  {report.company_name ? <Text className="font-sans text-label-md text-primary">{report.company_name}</Text> : null}
                  <Text className="font-sans text-body-md text-on-surface-variant">{report.reason}</Text>
                  <Text className="font-sans text-label-md text-outline">{new Date(report.created_at).toLocaleDateString('fr-FR')}</Text>
                </View>
              )) : <Text className="font-sans text-body-md text-on-surface-variant">Aucun signalement en attente.</Text>}
            </View>
          </>
        )}
      </ScrollView>
    </View>
  );
}
