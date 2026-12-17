import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { CandidateStackParamList } from '../../navigation/types';
import Screen from '../../components/ui/Screen';
import { colors } from '../../theme';
import { getJobs, type JobOffer } from '../../lib/api';

type Props = NativeStackScreenProps<CandidateStackParamList, 'CandidatureSpontanee'>;

export default function CandidatureSpontaneeScreen({ navigation, route }: Props) {
  const company = route.params?.company;
  const companyId = route.params?.companyId;
  const [jobs, setJobs] = useState<JobOffer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadJobs = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const availableJobs = await getJobs();
      const matchingJobs = companyId
        ? availableJobs.filter((job) => job.company_id === companyId)
        : company
          ? availableJobs.filter((job) => job.company_name?.toLocaleLowerCase().includes(company.toLocaleLowerCase()))
          : availableJobs;
      setJobs(matchingJobs);
    } catch (loadError) {
      setError((loadError as Error).message || 'Impossible de charger les offres.');
    } finally {
      setLoading(false);
    }
  }, [company, companyId]);

  useEffect(() => {
    void loadJobs();
  }, [loadJobs]);

  const searchAllJobs = () => {
    navigation.navigate('CandidateTabs', {
      screen: 'RechercheAvancee',
      params: { showAll: true },
    });
  };

  return (
    <Screen>
      <View className="h-16 flex-row items-center gap-md px-container-margin">
        <Pressable onPress={() => navigation.goBack()} accessibilityLabel="Retour" hitSlop={8}>
          <MaterialIcons style={{ transform: [{ translateY: 4 }] }} name="arrow-back" size={24} color={colors.primary} />
        </Pressable>
        <Text className="font-sans-bold text-headline-md text-primary">
          {company ? `Offres chez ${company}` : 'Offres disponibles'}
        </Text>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 20, gap: 16, paddingBottom: 32 }}>
        <View className="flex-row items-start gap-md rounded-xl border border-outline-variant/30 bg-surface-container-low p-md">
          <MaterialIcons name="info-outline" size={20} color={colors.primary} />
          <Text className="flex-1 font-sans text-body-md text-on-surface-variant">
            Les candidatures sont envoyées depuis une offre publiée afin d’être enregistrées et suivies par le recruteur. Choisissez un poste pour consulter les détails et déposer votre dossier.
          </Text>
        </View>

        {loading ? (
          <ActivityIndicator size="large" color={colors.primary} className="py-10" />
        ) : error ? (
          <View className="items-center gap-md rounded-xl bg-surface-container-lowest p-lg">
            <Text accessibilityRole="alert" className="text-center font-sans text-body-md text-error">{error}</Text>
            <Pressable onPress={() => void loadJobs()} className="rounded-full bg-primary px-lg py-3">
              <Text className="font-sans-semibold text-label-lg text-on-primary">Réessayer</Text>
            </Pressable>
          </View>
        ) : jobs.length === 0 ? (
          <View className="items-center gap-md rounded-xl bg-surface-container-lowest p-lg">
            <MaterialIcons name="work-off" size={36} color={colors.outline} />
            <Text className="text-center font-sans-semibold text-title-md text-on-surface">
              {company ? `Aucune offre ouverte chez ${company}` : 'Aucune offre ouverte pour le moment'}
            </Text>
            <Text className="text-center font-sans text-body-md text-on-surface-variant">
              Consultez les autres offres disponibles ou revenez plus tard.
            </Text>
            <Pressable onPress={searchAllJobs} className="rounded-full bg-primary px-lg py-3">
              <Text className="font-sans-semibold text-label-lg text-on-primary">Rechercher toutes les offres</Text>
            </Pressable>
          </View>
        ) : (
          jobs.map((job) => (
            <Pressable
              key={job.id}
              onPress={() => navigation.navigate('DetailOffre', {
                jobId: job.id,
                title: job.title,
                company: job.company_name,
              })}
              className="flex-row items-center gap-md rounded-xl border border-outline-variant/30 bg-surface-container-lowest p-md"
            >
              <View className="h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
                <MaterialIcons name="business-center" size={22} color={colors.primary} />
              </View>
              <View className="flex-1">
                <Text className="font-sans-semibold text-title-md text-on-surface">{job.title}</Text>
                <Text className="font-sans text-label-md text-on-surface-variant">
                  {job.company_name || 'Entreprise'} · {job.city || 'Ville non précisée'}
                </Text>
                {!!job.contract_type && (
                  <Text className="mt-1 font-sans text-label-sm text-on-surface-variant">{job.contract_type}</Text>
                )}
              </View>
              <MaterialIcons name="chevron-right" size={22} color={colors.onSurfaceVariant} />
            </Pressable>
          ))
        )}
      </ScrollView>
    </Screen>
  );
}
