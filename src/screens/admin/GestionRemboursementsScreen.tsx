import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Modal, Pressable, Text, TextInput, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AdminStackParamList } from '../../navigation/types';
import { listAdminBillingRefunds, reviewBillingRefund, type AdminBillingRefund } from '../../lib/api';
import { colors } from '../../theme';

type Props = NativeStackScreenProps<AdminStackParamList, 'GestionRemboursements'>;
type RefundFilter = 'En attente' | 'Toutes';

export default function GestionRemboursementsScreen({ navigation }: Props) {
  const [refunds, setRefunds] = useState<AdminBillingRefund[]>([]);
  const [filter, setFilter] = useState<RefundFilter>('En attente');
  const [selectedRefund, setSelectedRefund] = useState<AdminBillingRefund | null>(null);
  const [payoutReference, setPayoutReference] = useState('');
  const [formError, setFormError] = useState('');
  const [busyId, setBusyId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      setRefunds(await listAdminBillingRefunds(filter));
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Impossible de charger les demandes de remboursement.');
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const rejectRefund = (refund: AdminBillingRefund) => Alert.alert(
    'Rejeter la demande ?',
    `La demande de remboursement du paiement #${refund.payment_id} sera rejetée.`,
    [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Rejeter',
        style: 'destructive',
        onPress: async () => {
          setBusyId(refund.id);
          try {
            await reviewBillingRefund(refund.id, { status: 'Rejeté' });
            await refresh();
          } catch (err) {
            Alert.alert('Action impossible', err instanceof Error ? err.message : 'Impossible de rejeter la demande.');
          } finally {
            setBusyId(null);
          }
        },
      },
    ],
  );

  const confirmRefund = async () => {
    if (!selectedRefund || payoutReference.trim().length < 4) return;
    setBusyId(selectedRefund.id);
    setFormError('');
    try {
      await reviewBillingRefund(selectedRefund.id, { status: 'Remboursé', payout_reference: payoutReference.trim() });
      setSelectedRefund(null);
      setPayoutReference('');
      await refresh();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Impossible de confirmer le remboursement.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <View className="flex-1 bg-background">
      <View className="h-16 flex-row items-center gap-3 px-container-margin">
        <Pressable onPress={() => navigation.goBack()} hitSlop={8}>
          <MaterialIcons style={{ transform: [{ translateY: 4 }] }} name="arrow-back" size={24} color={colors.primary} />
        </Pressable>
        <Text className="font-sans-bold text-headline-md text-primary">Remboursements</Text>
      </View>
      <FlatList
        data={refunds}
        keyExtractor={(item) => String(item.id)}
        onRefresh={refresh}
        refreshing={loading}
        contentContainerStyle={{ padding: 20, gap: 12 }}
        ListHeaderComponent={
          <View className="mb-2 gap-3">
            <Text className="font-sans text-body-md text-on-surface-variant">
              Les versements sont effectués manuellement hors application. Ne confirmez un remboursement qu’après vérification du transfert.
            </Text>
            <View className="flex-row gap-2">
              {(['En attente', 'Toutes'] as const).map((value) => (
                <Pressable
                  key={value}
                  onPress={() => setFilter(value)}
                  className={`rounded-full px-md py-sm ${filter === value ? 'bg-primary' : 'border border-outline-variant'}`}
                >
                  <Text className={`font-sans-semibold text-label-md ${filter === value ? 'text-white' : 'text-on-surface'}`}>
                    {value === 'Toutes' ? 'Toutes les demandes' : 'À traiter'}
                  </Text>
                </Pressable>
              ))}
            </View>
            {error ? <Text className="font-sans text-body-md text-error">{error}</Text> : null}
          </View>
        }
        ListEmptyComponent={!loading ? (
          <View className="items-center gap-md py-10">
            <MaterialIcons name="account-balance-wallet" size={40} color={colors.outline} />
            <Text className="text-center font-sans text-body-md text-on-surface-variant">{error || 'Aucune demande de remboursement.'}</Text>
          </View>
        ) : <ActivityIndicator color={colors.primary} />}
        renderItem={({ item }) => (
          <View className="gap-3 rounded-xl border border-outline-variant/30 bg-surface-container-lowest p-md shadow-sm">
            <View className="flex-row items-start justify-between gap-3">
              <View className="flex-1">
                <Text className="font-sans-semibold text-label-lg text-on-surface">{item.company_name || `Entreprise #${item.company_id}`}</Text>
                <Text className="font-sans text-label-md text-on-surface-variant">{item.requester_name || `Compte #${item.requester_user_id}`} · Paiement #{item.payment_id}</Text>
              </View>
              <View className="items-end">
                <Text className="font-sans-bold text-title-lg text-primary">{item.amount_xaf.toLocaleString('fr-FR')} FCFA</Text>
                <Text className="font-sans text-label-md text-on-surface-variant">{item.status}</Text>
              </View>
            </View>
            <Text className="font-sans text-body-md text-on-surface">{item.reason}</Text>
            <Text className="font-sans text-label-md text-on-surface-variant">Reçue le {new Date(item.created_at).toLocaleString('fr-FR')}</Text>
            {item.payout_reference ? <Text className="font-sans text-label-md text-on-surface-variant">Référence du versement : {item.payout_reference}</Text> : null}
            {item.reviewer_note ? <Text className="font-sans text-label-md text-on-surface-variant">Note : {item.reviewer_note}</Text> : null}
            {item.status === 'En attente' ? (
              <View className="flex-row gap-2 border-t border-outline-variant/30 pt-md">
                <Pressable disabled={busyId === item.id} onPress={() => rejectRefund(item)} className="h-10 flex-1 items-center justify-center rounded-lg border border-error/30">
                  <Text className="font-sans-semibold text-label-lg text-error">Rejeter</Text>
                </Pressable>
                <Pressable
                  disabled={busyId === item.id}
                  onPress={() => { setSelectedRefund(item); setPayoutReference(''); setFormError(''); }}
                  className="h-10 flex-1 flex-row items-center justify-center gap-1 rounded-lg bg-secondary"
                >
                  <MaterialIcons name="check-circle-outline" size={16} color="#ffffff" />
                  <Text className="font-sans-semibold text-label-md text-white">Confirmer le versement</Text>
                </Pressable>
              </View>
            ) : null}
          </View>
        )}
      />
      <Modal visible={selectedRefund !== null} transparent animationType="fade" onRequestClose={() => setSelectedRefund(null)}>
        <View className="flex-1 items-center justify-center bg-black/50 px-container-margin">
          <View className="w-full gap-md rounded-2xl bg-surface-container-lowest p-lg">
            <Text className="font-sans-bold text-title-lg text-on-surface">Confirmer le remboursement</Text>
            <Text className="font-sans text-body-md text-on-surface-variant">
              Saisissez la référence du transfert manuel réellement effectué pour {selectedRefund?.amount_xaf.toLocaleString('fr-FR')} FCFA.
            </Text>
            <TextInput
              value={payoutReference}
              onChangeText={setPayoutReference}
              placeholder="Référence réelle du versement"
              maxLength={120}
              autoCapitalize="characters"
              className="h-12 rounded-xl border border-outline-variant px-md font-sans text-body-md text-on-surface"
            />
            {formError ? <Text className="font-sans text-body-sm text-error">{formError}</Text> : null}
            <View className="flex-row gap-3">
              <Pressable disabled={busyId !== null} onPress={() => setSelectedRefund(null)} className="h-11 flex-1 items-center justify-center rounded-xl border border-outline-variant">
                <Text className="font-sans-semibold text-label-lg text-on-surface">Annuler</Text>
              </Pressable>
              <Pressable
                disabled={busyId !== null || payoutReference.trim().length < 4}
                onPress={() => void confirmRefund()}
                className="h-11 flex-1 flex-row items-center justify-center gap-2 rounded-xl bg-primary"
              >
                {busyId === selectedRefund?.id ? <ActivityIndicator color="#ffffff" /> : <Text className="font-sans-semibold text-label-lg text-white">Enregistrer</Text>}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}
