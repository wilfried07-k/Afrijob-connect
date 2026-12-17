import { useEffect, useState } from 'react';
import { ActivityIndicator, View, Text, Pressable, ScrollView } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { colors } from '../../theme';
import { listJobApplications, type JobApplicationCandidate } from '../../lib/api';

type Props = { navigation: { goBack: () => void }; route: { params: { jobOfferId: number; title?: string } } };

export default function AnalytiqueOffreScreen({ navigation, route }: Props) {
  const { jobOfferId, title = 'Statistiques de l’offre' } = route.params;
  const [applications, setApplications] = useState<JobApplicationCandidate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    listJobApplications(jobOfferId)
      .then((items) => { if (active) setApplications(items); })
      .catch((err: unknown) => { if (active) setError((err as Error).message || 'Impossible de charger les candidatures.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [jobOfferId]);

  return (
    <View className="flex-1 bg-background">
      <View className="h-16 flex-row items-center gap-3 px-container-margin">
        <Pressable onPress={() => navigation.goBack()} hitSlop={8}>
          <MaterialIcons style={{ transform: [{ translateY: 4 }] }} name="arrow-back" size={24} color={colors.primary} />
        </Pressable>
        <Text className="font-sans-bold text-headline-md text-primary" numberOfLines={1}>{title}</Text>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 20, gap: 20, paddingBottom: 32 }}>
        {loading ? <ActivityIndicator color={colors.primary} /> : error ? (
          <Text className="font-sans text-body-md text-error">{error}</Text>
        ) : (
          <View className="gap-1 rounded-xl border border-outline-variant/30 bg-surface-container-lowest p-lg shadow-sm">
            <MaterialIcons name="description" size={20} color={colors.primary} />
            <Text className="font-sans text-label-md text-on-surface-variant">Candidatures reçues</Text>
            <Text className="font-sans-bold text-headline-md text-on-surface">{applications.length}</Text>
          </View>
        )}

        {!loading && !error ? <View className="gap-md">
          <Text className="font-sans-semibold text-title-lg text-on-surface">Candidatures</Text>
          {applications.length ? applications.map((application) => (
            <View key={application.application_id} className="gap-1 rounded-xl border border-outline-variant/30 bg-surface-container-lowest p-md">
              <Text className="font-sans-semibold text-label-lg text-on-surface">{application.full_name || 'Candidat'}</Text>
              <Text className="font-sans text-label-md text-on-surface-variant">{application.status}</Text>
            </View>
          )) : <Text className="font-sans text-body-md text-on-surface-variant">Aucune candidature pour cette offre.</Text>}
        </View> : null}
        <Text className="font-sans text-label-md text-on-surface-variant">Les vues, conversions et sources de trafic ne sont pas suivies par la plateforme.</Text>
      </ScrollView>
    </View>
  );
}
