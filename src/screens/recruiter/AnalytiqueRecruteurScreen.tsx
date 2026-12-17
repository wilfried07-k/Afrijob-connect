import { useEffect, useState } from 'react';
import { View, Text, Pressable, ScrollView, ActivityIndicator } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { colors } from '../../theme';
import { useAuth } from '../../lib/auth';
import { listCompanyJobs, listCompanyInterviews, listJobApplications, type JobOffer } from '../../lib/api';

type Props = { navigation: { goBack: () => void; navigate: (screen: string) => void } };

export default function AnalytiqueRecruteurScreen({ navigation }: Props) {
  const { authState } = useAuth();
  const companyId = authState.profile?.company_id;

  const [loading, setLoading] = useState(true);
  const [jobs, setJobs] = useState<JobOffer[]>([]);
  const [interviewsCount, setInterviewsCount] = useState(0);
  const [applicationCounts, setApplicationCounts] = useState<Record<number, number>>({});
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    let active = true;
    const fetchAnalytics = async () => {
      if (!companyId) {
        setLoadError('Le profil de votre entreprise est introuvable.');
        setLoading(false);
        return;
      }
      try {
        const [jobsList, interviews] = await Promise.all([listCompanyJobs(companyId), listCompanyInterviews(companyId)]);
        const applicationGroups = await Promise.all(jobsList.map((job) => listJobApplications(job.id)));
        if (active) {
          setJobs(jobsList);
          setInterviewsCount(interviews.filter((interview) => !interview.status.toLowerCase().includes('annul')).length);
          setApplicationCounts(Object.fromEntries(jobsList.map((job, index) => [job.id, applicationGroups[index].length])));
        }
      } catch (error) {
        if (active) setLoadError((error as Error).message || 'Impossible de charger les statistiques.');
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchAnalytics();
    return () => {
      active = false;
    };
  }, [companyId]);

  const totalJobs = jobs.length;
  const applicationCount = Object.values(applicationCounts).reduce((total, count) => total + count, 0);

  const funnel = [
    { label: 'Offres enregistrées', value: totalJobs, color: colors.primary },
    { label: 'Candidatures reçues', value: applicationCount, color: colors.secondary },
    { label: 'Entretiens planifiés', value: interviewsCount, color: colors.primaryContainer },
  ];
  const maxFunnel = Math.max(...funnel.map((f) => f.value), 1);

  return (
    <View className="flex-1 bg-background">
      <View className="h-16 flex-row items-center gap-3 px-container-margin">
        <Pressable onPress={() => navigation.goBack()} hitSlop={8}>
          <MaterialIcons style={{ transform: [{ translateY: 4 }] }} name="arrow-back" size={24} color={colors.primary} />
        </Pressable>
        <Text className="font-sans-bold text-headline-md text-primary">Analytique Recruteur</Text>
      </View>

      {loading ? (
        <View className="flex-1 items-center justify-center py-20">
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : loadError ? (
        <View className="m-5 rounded-xl border border-error/30 bg-error-container/10 p-lg">
          <Text className="font-sans text-body-md text-error">{loadError}</Text>
        </View>
      ) : (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 20, gap: 24, paddingBottom: 32 }}>
          <View className="gap-md rounded-xl border border-outline-variant/30 bg-surface-container-lowest p-lg shadow-sm">
            <Text className="font-sans-semibold text-title-lg text-on-surface">Activité globale de recrutement</Text>
            <View className="gap-md">
              {funnel.map((step) => (
                <View key={step.label} className="gap-1">
                  <View className="flex-row items-center justify-between">
                    <Text className="font-sans-medium text-label-lg text-on-surface-variant">{step.label}</Text>
                    <Text className="font-sans-bold text-label-lg text-on-surface">{step.value}</Text>
                  </View>
                  <View className="h-3 w-full overflow-hidden rounded-full bg-surface-variant">
                    <View
                      className="h-full rounded-full"
                      style={{
                        width: `${Math.max(4, Math.round((step.value / maxFunnel) * 100))}%` as any,
                        backgroundColor: step.color,
                      }}
                    />
                  </View>
                </View>
              ))}
            </View>
          </View>

          <View className="flex-row gap-md">
            <View className="flex-1 gap-1 rounded-xl border border-outline-variant/30 bg-surface-container-lowest p-md shadow-sm">
              <MaterialIcons name="work" size={20} color={colors.primary} />
              <Text className="font-sans text-label-md text-on-surface-variant">Offres enregistrées</Text>
              <Text className="font-sans-bold text-headline-md text-primary">{totalJobs}</Text>
            </View>
            <View className="flex-1 gap-1 rounded-xl border border-outline-variant/30 bg-surface-container-lowest p-md shadow-sm">
              <MaterialIcons name="event" size={20} color={colors.secondary} />
              <Text className="font-sans text-label-md text-on-surface-variant">Entretiens</Text>
              <Text className="font-sans-bold text-headline-md text-secondary">{interviewsCount}</Text>
            </View>
          </View>

          <View className="gap-md">
            <Text className="font-sans-semibold text-title-lg text-on-surface">Détail de vos offres</Text>
            {jobs.length > 0 ? (
              <View className="gap-2">
                {jobs.map((job) => (
                  <View key={job.id} className="gap-2 rounded-xl border border-outline-variant/30 bg-surface-container-lowest p-md shadow-sm">
                    <View className="flex-row items-center justify-between">
                      <Text className="font-sans-semibold text-label-lg text-on-surface">{job.title}</Text>
                      <Text className="rounded-full bg-secondary-container/30 px-2 py-0.5 text-[10px] font-sans-bold text-secondary">
                        {job.status}
                      </Text>
                    </View>
                    <View className="flex-row gap-lg">
                      <View className="flex-row items-center gap-1">
                        <MaterialIcons name="description" size={16} color={colors.onSurfaceVariant} />
                        <Text className="font-sans text-label-md text-on-surface-variant">
                          {applicationCounts[job.id] ?? 0} candidature{applicationCounts[job.id] === 1 ? '' : 's'}
                        </Text>
                      </View>
                      <View className="flex-row items-center gap-1">
                        <MaterialIcons name="location-on" size={16} color={colors.onSurfaceVariant} />
                        <Text className="font-sans text-label-md text-on-surface-variant">{job.city || 'Cameroun'}</Text>
                      </View>
                      <View className="flex-row items-center gap-1">
                        <MaterialIcons name="calendar-today" size={16} color={colors.onSurfaceVariant} />
                        <Text className="font-sans text-label-md text-on-surface-variant">
                          {new Date(job.created_at).toLocaleDateString('fr-FR')}
                        </Text>
                      </View>
                    </View>
                  </View>
                ))}
              </View>
            ) : (
              <View className="items-center gap-md rounded-xl border border-outline-variant/30 bg-surface-container-lowest p-xl">
                <MaterialIcons name="bar-chart" size={44} color={colors.outline} />
                <Text className="text-center font-sans-semibold text-title-md text-on-surface">
                  Aucune offre publiée pour le moment
                </Text>
                <Text className="text-center font-sans text-body-md text-on-surface-variant">
                  Publiez votre première offre d'emploi pour suivre les candidatures et entretiens.
                </Text>
                <Pressable
                  onPress={() => navigation.navigate('PublierOffre')}
                  className="mt-2 h-11 flex-row items-center justify-center gap-2 rounded-lg bg-primary px-lg"
                >
                  <MaterialIcons name="add" size={18} color="#ffffff" />
                  <Text className="font-sans-semibold text-label-lg text-white">Publier une offre</Text>
                </Pressable>
              </View>
            )}
          </View>
        </ScrollView>
      )}
    </View>
  );
}
