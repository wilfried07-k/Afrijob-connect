import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, View, Text, Pressable, ScrollView } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AdminStackParamList } from '../../navigation/types';
import { listAdminReports, resolveAdminReport, type AdminReport } from '../../lib/api';
import { colors } from '../../theme';

type Props = NativeStackScreenProps<AdminStackParamList, 'DecisionArbitrageFinal'>;

export default function DecisionArbitrageFinalScreen({ navigation, route }: Props) {
  const [report, setReport] = useState<AdminReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    listAdminReports()
      .then((reports) => {
        const selected = reports.find((item) => item.id === route.params.reportId);
        if (active) {
          setReport(selected ?? null);
          if (!selected) setError('Ce signalement n’est plus en attente ou n’existe pas.');
        }
      })
      .catch((err: unknown) => { if (active) setError((err as Error).message || 'Impossible de charger le signalement.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [route.params.reportId]);

  const decide = (status: 'Résolu' | 'Escaladé', removeJob = false) => {
    if (!report || saving) return;
    const title = removeJob ? 'Retirer l’offre et résoudre ?' : status === 'Escaladé' ? 'Escalader le signalement ?' : 'Résoudre le signalement ?';
    const description = removeJob
      ? `${report.job_title || `Offre #${report.job_offer_id}`} sera fermée et le signalement marqué comme résolu.`
      : `Signalement #${report.id} · ${report.reason}`;

    Alert.alert(title, description, [
      { text: 'Annuler', style: 'cancel' },
      {
        text: removeJob ? 'Retirer et résoudre' : status,
        style: removeJob ? 'destructive' : 'default',
        onPress: async () => {
          setSaving(true);
          try {
            await resolveAdminReport(report.id, status, removeJob);
            Alert.alert('Décision enregistrée', status === 'Escaladé' ? 'Le signalement a été escaladé.' : 'Le signalement a été résolu.', [
              { text: 'OK', onPress: () => navigation.goBack() },
            ]);
          } catch (err) {
            Alert.alert('Décision non enregistrée', (err as Error).message || 'Impossible de traiter ce signalement.');
          } finally {
            setSaving(false);
          }
        },
      },
    ]);
  };

  return (
    <View className="flex-1 bg-background">
      <View className="h-16 flex-row items-center gap-3 px-container-margin">
        <Pressable onPress={() => navigation.goBack()} hitSlop={8}>
          <MaterialIcons style={{ transform: [{ translateY: 4 }] }} name="arrow-back" size={24} color={colors.primary} />
        </Pressable>
        <Text className="font-sans-bold text-headline-md text-primary">Traitement du signalement</Text>
      </View>
      {loading ? <ActivityIndicator className="mt-12" color={colors.primary} /> : error ? (
        <Text className="m-5 rounded-xl border border-error/30 bg-error-container/10 p-md font-sans text-body-md text-error">{error}</Text>
      ) : report ? (
        <ScrollView contentContainerStyle={{ padding: 20, gap: 20, paddingBottom: 32 }}>
          <View className="gap-2 rounded-xl border border-outline-variant/30 bg-surface-container-lowest p-lg">
            <View className="flex-row items-center gap-2">
              <MaterialIcons name={report.job_offer_id ? 'work' : 'person'} size={20} color={colors.primary} />
              <Text className="font-sans-semibold text-title-lg text-on-surface">
                {report.job_title || (report.reported_user_name ? `Compte : ${report.reported_user_name}` : `Signalement #${report.id}`)}
              </Text>
            </View>
            {report.company_name ? <Text className="font-sans text-body-md text-primary">{report.company_name}</Text> : null}
            <Text className="font-sans text-body-md text-on-surface-variant">{report.reason}</Text>
            <Text className="font-sans text-label-md text-on-surface-variant">
              Signalé par {report.reporter_name || `compte #${report.reported_by_user_id}`} · {new Date(report.created_at).toLocaleString('fr-FR')}
            </Text>
          </View>
          <View className="flex-row items-start gap-2 rounded-xl border border-tertiary/30 bg-tertiary/10 p-md">
            <MaterialIcons name="info-outline" size={20} color={colors.tertiary} />
            <Text className="flex-1 font-sans text-label-md text-on-surface-variant">
              La décision sera enregistrée dans le statut du signalement. Les notifications aux parties et pièces justificatives ne sont pas prises en charge.
            </Text>
          </View>
          {report.job_offer_id ? (
            <Pressable disabled={saving} onPress={() => decide('Résolu', true)} className="h-12 flex-row items-center justify-center gap-2 rounded-xl bg-error">
              {saving ? <ActivityIndicator color="#ffffff" /> : <><MaterialIcons name="delete-outline" size={18} color="#ffffff" /><Text className="font-sans-semibold text-label-lg text-white">Retirer l’offre et résoudre</Text></>}
            </Pressable>
          ) : (
            <Pressable disabled={saving} onPress={() => decide('Résolu')} className="h-12 flex-row items-center justify-center gap-2 rounded-xl bg-secondary">
              {saving ? <ActivityIndicator color="#ffffff" /> : <><MaterialIcons name="check" size={18} color="#ffffff" /><Text className="font-sans-semibold text-label-lg text-white">Résoudre le signalement</Text></>}
            </Pressable>
          )}
          <Pressable disabled={saving} onPress={() => decide('Escaladé')} className="h-12 flex-row items-center justify-center gap-2 rounded-xl bg-primary">
            <MaterialIcons name="gavel" size={18} color="#ffffff" />
            <Text className="font-sans-semibold text-label-lg text-on-primary">Escalader</Text>
          </Pressable>
        </ScrollView>
      ) : null}
    </View>
  );
}
