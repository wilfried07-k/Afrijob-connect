import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Modal, Pressable, Text, TextInput, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { colors } from '../../theme';
import {
  createBillingRefundRequest,
  listMyBillingPayments,
  listMyBillingRefundRequests,
  type BillingPayment,
  type BillingRefundRequest,
} from '../../lib/api';

type Props = { navigation: { goBack: () => void } };

export default function FacturationHistoriqueScreen({ navigation }: Props) {
  const [payments, setPayments] = useState<BillingPayment[]>([]);
  const [refunds, setRefunds] = useState<BillingRefundRequest[]>([]);
  const [selectedPayment, setSelectedPayment] = useState<BillingPayment | null>(null);
  const [reason, setReason] = useState('');
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const [paymentItems, refundItems] = await Promise.all([
        listMyBillingPayments(),
        listMyBillingRefundRequests(),
      ]);
      setPayments(paymentItems);
      setRefunds(refundItems);
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Impossible de charger l’historique de facturation.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const submitRefundRequest = async () => {
    if (!selectedPayment || reason.trim().length < 5) return;
    setSubmitting(true);
    setFormError('');
    try {
      const refund = await createBillingRefundRequest(selectedPayment.id, reason.trim());
      setRefunds((current) => [refund, ...current]);
      setSelectedPayment(null);
      setReason('');
      Alert.alert('Demande envoyée', 'Votre demande de remboursement a été transmise pour examen.');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Impossible d’envoyer la demande.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View className="flex-1 bg-background">
      <View className="h-16 flex-row items-center gap-3 px-container-margin">
        <Pressable onPress={() => navigation.goBack()} hitSlop={8}>
          <MaterialIcons style={{ transform: [{ translateY: 4 }] }} name="arrow-back" size={24} color={colors.primary} />
        </Pressable>
        <Text className="font-sans-bold text-headline-md text-primary">Historique de facturation</Text>
      </View>
      <FlatList
        data={payments}
        keyExtractor={(item) => String(item.id)}
        onRefresh={refresh}
        refreshing={loading}
        contentContainerStyle={{ padding: 20, gap: 10 }}
        ListHeaderComponent={error ? <Text className="mb-3 font-sans text-body-md text-error">{error}</Text> : null}
        ListEmptyComponent={!loading ? <Text className="py-8 text-center font-sans text-body-md text-on-surface-variant">{error || 'Aucune demande de paiement enregistrée.'}</Text> : <ActivityIndicator color={colors.primary} />}
        renderItem={({ item }) => {
          const refund = refunds.find((request) => request.payment_id === item.id);
          const canRequestRefund = item.status === 'Payé' && (!refund || refund.status === 'Rejeté');
          return (
            <View className="gap-3 rounded-xl border border-outline-variant/30 bg-surface-container-lowest p-md shadow-sm">
              <View className="flex-row items-start justify-between gap-3">
                <View className="flex-row items-start gap-md">
                  <MaterialIcons name="receipt-long" size={20} color={colors.onSurfaceVariant} />
                  <View className="flex-1">
                    <Text className="font-sans-semibold text-label-lg text-on-surface">Demande #{item.id} · {item.plan}</Text>
                    <Text className="font-sans text-label-md text-on-surface-variant">{new Date(item.created_at).toLocaleString('fr-FR')}</Text>
                    <Text className="font-sans text-label-md text-on-surface-variant">{item.payment_method}{item.external_reference ? ` · ${item.external_reference}` : ''}</Text>
                    {item.promo_code ? <Text className="font-sans text-label-md text-secondary">Code {item.promo_code} · remise {item.discount_xaf?.toLocaleString('fr-FR')} FCFA</Text> : null}
                  </View>
                </View>
                <View className="items-end">
                  <Text className="font-sans-semibold text-label-lg text-on-surface">{item.amount_xaf.toLocaleString('fr-FR')} FCFA</Text>
                  <Text className="font-sans text-label-md text-primary">{item.status}</Text>
                </View>
              </View>
              {refund ? (
                <View className="rounded-lg bg-surface-container-low p-sm">
                  <Text className="font-sans-semibold text-label-md text-on-surface">Remboursement : {refund.status}</Text>
                  {refund.payout_reference ? <Text className="font-sans text-label-md text-on-surface-variant">Référence du versement : {refund.payout_reference}</Text> : null}
                  {refund.reviewer_note ? <Text className="font-sans text-label-md text-on-surface-variant">{refund.reviewer_note}</Text> : null}
                </View>
              ) : null}
              {canRequestRefund ? (
                <Pressable
                  onPress={() => { setSelectedPayment(item); setReason(''); setFormError(''); }}
                  className="h-10 flex-row items-center justify-center gap-2 rounded-lg border border-primary/30"
                >
                  <MaterialIcons name="replay" size={17} color={colors.primary} />
                  <Text className="font-sans-semibold text-label-lg text-primary">Demander un remboursement</Text>
                </Pressable>
              ) : null}
            </View>
          );
        }}
      />
      <Modal visible={selectedPayment !== null} transparent animationType="fade" onRequestClose={() => setSelectedPayment(null)}>
        <View className="flex-1 items-center justify-center bg-black/50 px-container-margin">
          <View className="w-full gap-md rounded-2xl bg-surface-container-lowest p-lg">
            <Text className="font-sans-bold text-title-lg text-on-surface">Demande de remboursement</Text>
            <Text className="font-sans text-body-md text-on-surface-variant">
              Cette demande concerne le paiement complet de {selectedPayment?.amount_xaf.toLocaleString('fr-FR')} FCFA. Elle sera examinée avant tout versement manuel.
            </Text>
            <TextInput
              value={reason}
              onChangeText={setReason}
              placeholder="Expliquez le motif de votre demande"
              multiline
              maxLength={2000}
              textAlignVertical="top"
              className="min-h-28 rounded-xl border border-outline-variant p-md font-sans text-body-md text-on-surface"
            />
            {formError ? <Text className="font-sans text-body-sm text-error">{formError}</Text> : null}
            <View className="flex-row gap-3">
              <Pressable disabled={submitting} onPress={() => setSelectedPayment(null)} className="h-11 flex-1 items-center justify-center rounded-xl border border-outline-variant">
                <Text className="font-sans-semibold text-label-lg text-on-surface">Annuler</Text>
              </Pressable>
              <Pressable
                disabled={submitting || reason.trim().length < 5}
                onPress={() => void submitRefundRequest()}
                className="h-11 flex-1 flex-row items-center justify-center gap-2 rounded-xl bg-primary"
              >
                {submitting ? <ActivityIndicator color="#ffffff" /> : <Text className="font-sans-semibold text-label-lg text-white">Envoyer</Text>}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}
