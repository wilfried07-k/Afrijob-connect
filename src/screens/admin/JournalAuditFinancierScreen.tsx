import { useEffect, useState } from 'react';
import { ActivityIndicator, View, Text, Pressable, FlatList } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { colors } from '../../theme';
import { listAdminBillingPayments, type BillingPayment } from '../../lib/api';

type Props = { navigation: { goBack: () => void } };

export default function JournalAuditFinancierScreen({ navigation }: Props) {
  const [payments, setPayments] = useState<BillingPayment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    listAdminBillingPayments('Toutes')
      .then((items) => { if (active) setPayments(items); })
      .catch((err: unknown) => { if (active) setError((err as Error).message || 'Impossible de charger les paiements.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  return (
    <View className="flex-1 bg-background">
      <View className="h-16 flex-row items-center gap-3 px-container-margin">
        <Pressable onPress={() => navigation.goBack()} hitSlop={8}>
          <MaterialIcons style={{ transform: [{ translateY: 4 }] }} name="arrow-back" size={24} color={colors.primary} />
        </Pressable>
        <Text className="font-sans-bold text-headline-md text-primary">Paiements enregistrés</Text>
      </View>
      <FlatList
        data={payments}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={{ padding: 20, gap: 10 }}
        ListHeaderComponent={
          <Text className="mb-2 font-sans text-body-md text-on-surface-variant">
            Demandes de paiement Premium enregistrées. Les remboursements et événements comptables ne sont pas suivis.
          </Text>
        }
        renderItem={({ item }) => (
          <View className="flex-row items-center gap-md rounded-xl border border-outline-variant/30 bg-surface-container-lowest p-md shadow-sm">
            <View className={`h-11 w-11 items-center justify-center rounded-full ${item.status === 'Payé' ? 'bg-secondary/10' : 'bg-tertiary/10'}`}>
              <MaterialIcons name="receipt-long" size={18} color={item.status === 'Payé' ? colors.secondary : colors.tertiary} />
            </View>
            <View className="flex-1">
              <Text className="font-sans-semibold text-label-lg text-on-surface">Paiement #{item.id} · {item.plan}</Text>
              <Text className="font-sans text-label-md text-on-surface-variant">Entreprise #{item.company_id} · {item.status}</Text>
              <Text className="font-sans text-label-md text-outline">{new Date(item.created_at).toLocaleString('fr-FR')}</Text>
            </View>
            <Text className="font-sans-bold text-label-lg text-on-surface">{item.amount_xaf.toLocaleString('fr-FR')} FCFA</Text>
          </View>
        )}
        ListEmptyComponent={loading ? (
          <ActivityIndicator className="mt-12" color={colors.primary} />
        ) : error ? (
          <Text className="py-8 text-center font-sans text-body-md text-error">{error}</Text>
        ) : (
          <Text className="py-8 text-center font-sans text-body-md text-on-surface-variant">Aucun paiement enregistré.</Text>
        )}
      />
    </View>
  );
}
