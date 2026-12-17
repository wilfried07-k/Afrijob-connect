import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, View, Text, Pressable, ScrollView } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { colors } from '../../theme';
import { getMarketingSummary, listMarketingCampaigns, type MarketingCampaign, type MarketingSummary } from '../../lib/api';

type Props = { navigation: { goBack: () => void } };

export default function RapportMarketingTrimestrielScreen({ navigation }: Props) {
  const [summary, setSummary] = useState<MarketingSummary | null>(null);
  const [campaigns, setCampaigns] = useState<MarketingCampaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const [data, items] = await Promise.all([getMarketingSummary(), listMarketingCampaigns()]);
      setSummary(data);
      setCampaigns(items);
      setError('');
    } catch (err) {
      setError((err as Error).message || 'Impossible de charger les données marketing.');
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
          <Text className="font-sans-bold text-headline-md text-primary">Aperçu marketing</Text>
        </View>
        <Pressable onPress={() => void refresh()} hitSlop={8}>
          <MaterialIcons name="refresh" size={22} color={colors.primary} />
        </Pressable>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 20, gap: 20, paddingBottom: 32 }}>
        <Text className="font-sans text-body-md text-on-surface-variant">
          Comptes et brouillons enregistrés. Les résultats trimestriels, dépenses, ouvertures et conversions ne sont pas collectés.
        </Text>
        {loading ? <ActivityIndicator color={colors.primary} /> : error ? (
          <Text className="font-sans text-body-md text-error">{error}</Text>
        ) : summary ? (
          <>
            <View className="flex-row flex-wrap gap-2">
              {[
                { label: 'Comptes candidats', value: summary.candidate_accounts },
                { label: 'Comptes recruteurs', value: summary.recruiter_accounts },
                { label: 'Campagnes enregistrées', value: summary.campaigns_total },
                { label: 'Campagnes prêtes', value: summary.campaigns_prepared },
              ].map((item) => (
                <View key={item.label} className="min-w-[47%] flex-1 gap-2 rounded-xl border border-outline-variant/30 bg-surface-container-lowest p-md shadow-sm">
                  <MaterialIcons name="insights" size={20} color={colors.primary} />
                  <Text className="font-sans text-[11px] text-on-surface-variant">{item.label}</Text>
                  <Text className="font-sans-bold text-headline-md text-on-surface">{item.value.toLocaleString('fr-FR')}</Text>
                </View>
              ))}
            </View>
            <View className="gap-md">
              <Text className="font-sans-semibold text-title-lg text-on-surface">Campagnes enregistrées</Text>
              {campaigns.length ? campaigns.map((campaign) => (
                <View key={campaign.id} className="gap-1 rounded-xl border border-outline-variant/30 bg-surface-container-lowest p-md shadow-sm">
                  <View className="flex-row items-center justify-between gap-2">
                    <Text className="flex-1 font-sans-semibold text-label-lg text-on-surface">{campaign.name}</Text>
                    <Text className="font-sans-semibold text-label-md text-primary">{campaign.status}</Text>
                  </View>
                  <Text className="font-sans text-label-md text-on-surface-variant">
                    {campaign.channel} · {campaign.audience_size.toLocaleString('fr-FR')} comptes estimés
                  </Text>
                </View>
              )) : <Text className="font-sans text-body-md text-on-surface-variant">Aucune campagne enregistrée.</Text>}
            </View>
          </>
        ) : null}
      </ScrollView>
    </View>
  );
}
