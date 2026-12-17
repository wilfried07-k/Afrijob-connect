import { useEffect, useState } from 'react';
import { View, Text, Pressable, FlatList, ActivityIndicator } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { colors } from '../../theme';
import { useAuth } from '../../lib/auth';
import { getRecommendedCandidates, listCompanyJobs } from '../../lib/api';

type Props = { navigation: { goBack: () => void; navigate: (screen: string, params?: any) => void } };

type Recommendation = {
  id: string;
  name: string;
  role: string;
  matchScore: number;
  candidateId?: number;
  jobTitle: string;
};

export default function RecommandationsIARecruteurScreen({ navigation }: Props) {
  const { authState } = useAuth();
  const companyId = authState.profile?.company_id;

  const [loading, setLoading] = useState(true);
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const fetchRecommendations = async () => {
      if (!companyId) {
        setError('Le profil de votre entreprise est introuvable.');
        setLoading(false);
        return;
      }
      try {
        const jobs = (await listCompanyJobs(companyId)).filter((job) => job.status.toLowerCase() === 'ouvert');
        const matches = await Promise.all(jobs.map(async (job) => ({
          job,
          candidates: await getRecommendedCandidates(job.id),
        })));
        const allRecs: Recommendation[] = matches.flatMap(({ job, candidates }) => candidates.map((candidate) => ({
          id: `${job.id}-${candidate.candidate_id}`,
          candidateId: candidate.candidate_id,
          name: candidate.full_name,
          role: candidate.job_title || 'Profil candidat',
          jobTitle: job.title,
          matchScore: Math.round(candidate.match_score),
        })));

        if (active) {
          allRecs.sort((a, b) => b.matchScore - a.matchScore);
          setRecommendations(allRecs);
        }
      } catch (error) {
        if (active) setError((error as Error).message || 'Impossible de charger les profils correspondants.');
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchRecommendations();
    return () => {
      active = false;
    };
  }, [companyId]);

  return (
    <View className="flex-1 bg-background">
      <View className="h-16 flex-row items-center gap-3 px-container-margin">
        <Pressable onPress={() => navigation.goBack()} hitSlop={8}>
          <MaterialIcons style={{ transform: [{ translateY: 4 }] }} name="arrow-back" size={24} color={colors.primary} />
        </Pressable>
        <View className="h-9 w-9 items-center justify-center rounded-full bg-primary-container">
          <MaterialIcons name="person-search" size={18} color={colors.onPrimaryContainer} />
        </View>
        <Text className="font-sans-bold text-headline-md text-primary">Profils correspondants</Text>
      </View>

      {loading ? (
        <View className="flex-1 items-center justify-center py-20">
          <ActivityIndicator size="large" color={colors.primary} />
          <Text className="mt-3 font-sans text-body-md text-on-surface-variant">
            Calcul de la correspondance des profils...
          </Text>
        </View>
      ) : (
        <FlatList
          data={recommendations}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ padding: 20, gap: 12 }}
          ListHeaderComponent={
            <Text className="mb-2 font-sans text-body-md text-on-surface-variant">
              Correspondance calculée à partir des informations des profils et des offres actives. Ce score n’est pas une décision de recrutement.
            </Text>
          }
          ListEmptyComponent={
            <View className="items-center gap-md rounded-xl border border-outline-variant/30 bg-surface-container-lowest p-xl">
              <MaterialIcons name="person-search" size={48} color={colors.outline} />
              <Text className="text-center font-sans-semibold text-title-md text-on-surface">
                {error || 'Aucun profil correspondant pour vos offres actives.'}
              </Text>
            </View>
          }
          renderItem={({ item }) => (
            <Pressable
              onPress={() =>
                navigation.navigate('DetailsCandidat', {
                  candidateId: item.candidateId,
                  name: item.name,
                  role: item.jobTitle,
                  matchScore: item.matchScore,
                })
              }
              className="gap-md rounded-xl border border-outline-variant/30 bg-surface-container-lowest p-md shadow-sm"
            >
              <View className="flex-row items-center gap-md">
                <View className="h-12 w-12 items-center justify-center rounded-full bg-primary/10">
                  <Text className="font-sans-bold text-label-lg text-primary">{item.name[0]}</Text>
                </View>
                <View className="flex-1">
                  <Text className="font-sans-semibold text-title-lg text-on-surface">{item.name}</Text>
                  <Text className="font-sans text-label-lg text-on-surface-variant">{item.role}</Text>
                </View>
                <View className="flex-row items-center gap-1 rounded-full bg-secondary-container/30 px-3 py-1">
                  <MaterialIcons name="recommend" size={14} color={colors.onSecondaryContainer} />
                  <Text className="font-sans-bold text-label-md text-on-secondary-container">{item.matchScore}%</Text>
                </View>
              </View>
              <Text className="font-sans text-body-md text-on-surface-variant">{item.role} · Offre : {item.jobTitle}</Text>
            </Pressable>
          )}
        />
      )}
    </View>
  );
}
