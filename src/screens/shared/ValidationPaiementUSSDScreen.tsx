import { useState } from 'react';
import { ActivityIndicator, Alert, TextInput, View, Text, Pressable } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RecruiterStackParamList } from '../../navigation/types';
import { cancelBillingPayment, submitBillingPaymentReference } from '../../lib/api';
import { colors } from '../../theme';

type Props = NativeStackScreenProps<RecruiterStackParamList, 'ValidationPaiementUSSD'>;

export default function ValidationPaiementUSSDScreen({ navigation, route }: Props) {
  const { paymentId, method, amount, promoCode, discountXaf } = route.params;
  const [reference, setReference] = useState('');
  const [saving, setSaving] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const submit = async () => {
    if (reference.trim().length < 4) {
      Alert.alert('Référence requise', 'Saisis la référence fournie après le paiement.');
      return;
    }
    setSaving(true);
    try {
      await submitBillingPaymentReference(paymentId, reference.trim());
      navigation.replace('PaiementReussi', { paymentId });
    } catch (error) {
      Alert.alert('Référence non envoyée', (error as Error).message || 'Réessaie plus tard.');
    } finally {
      setSaving(false);
    }
  };

  const confirmCancellation = () => Alert.alert(
    'Annuler cette demande ?',
    'Annule uniquement si tu n’as pas encore effectué le transfert.',
    [
      { text: 'Continuer', style: 'cancel' },
      {
        text: 'Annuler la demande',
        style: 'destructive',
        onPress: async () => {
          setCancelling(true);
          try {
            await cancelBillingPayment(paymentId);
            navigation.goBack();
          } catch (error) {
            Alert.alert('Annulation impossible', error instanceof Error ? error.message : 'Réessaie plus tard.');
          } finally {
            setCancelling(false);
          }
        },
      },
    ],
  );

  return (
    <View className="flex-1 items-center justify-center gap-lg bg-background px-container-margin">
      <View className="h-24 w-24 items-center justify-center rounded-full bg-primary-container/20">
        <MaterialIcons name="receipt-long" size={44} color={colors.primary} />
      </View>
      <View className="items-center gap-2">
        <Text className="font-sans-bold text-headline-lg text-on-surface">Termine le paiement auprès de {method}</Text>
        <View className="items-center">
          <Text className="font-sans text-body-md text-on-surface-variant">Prix Premium : 45 000 FCFA</Text>
          {promoCode ? <Text className="font-sans-semibold text-body-md text-secondary">Code {promoCode} · remise {discountXaf?.toLocaleString('fr-FR')} FCFA</Text> : null}
          <Text className="font-sans-bold text-title-lg text-primary">À payer : {amount.toLocaleString('fr-FR')} FCFA</Text>
        </View>
        <Text className="max-w-xs text-center font-sans text-body-lg text-on-surface-variant">
          Effectue le transfert du montant exact dans le service {method}, puis indique sa référence ci-dessous. Aucun paiement n’est lancé ni confirmé automatiquement par l’application.
        </Text>
      </View>
      <TextInput value={reference} onChangeText={setReference} autoCapitalize="characters" placeholder="Référence de transaction" className="w-full rounded-xl border border-outline-variant bg-surface-container-lowest p-4 text-on-surface" />
      <Text className="max-w-xs text-center font-sans text-label-md text-on-surface-variant">La référence sera vérifiée par l’administration. Ton abonnement ne sera pas activé avant cette vérification.</Text>
      <Pressable disabled={saving || cancelling} onPress={() => void submit()} className="h-14 w-full flex-row items-center justify-center gap-2 rounded-full bg-primary">
        {saving ? <ActivityIndicator color="#ffffff" /> : <><Text className="font-sans-semibold text-title-lg text-on-primary">Envoyer pour vérification</Text><MaterialIcons name="arrow-forward" size={18} color="#ffffff" /></>}
      </Pressable>
      <Pressable disabled={saving || cancelling} className="flex-row items-center gap-2" onPress={confirmCancellation}>
        {cancelling ? <ActivityIndicator color={colors.error} /> : <MaterialIcons name="close" size={18} color={colors.error} />}
        <Text className="font-sans-semibold text-label-lg text-error">Annuler la demande</Text>
      </Pressable>
    </View>
  );
}
