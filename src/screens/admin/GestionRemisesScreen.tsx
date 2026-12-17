import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Modal, Pressable, Text, TextInput, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { colors } from '../../theme';
import {
  createAdminPromoCode,
  listAdminPromoCodes,
  updateAdminPromoCodeStatus,
  type BillingPromoCode,
} from '../../lib/api';

type Props = { navigation: { goBack: () => void } };
type DiscountType = BillingPromoCode['discount_type'];

export default function GestionRemisesScreen({ navigation }: Props) {
  const [codes, setCodes] = useState<BillingPromoCode[]>([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [code, setCode] = useState('');
  const [discountType, setDiscountType] = useState<DiscountType>('percentage');
  const [discountValue, setDiscountValue] = useState('10');
  const [expiresOn, setExpiresOn] = useState('');
  const [maxUses, setMaxUses] = useState('');
  const [formError, setFormError] = useState('');
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      setCodes(await listAdminPromoCodes());
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Impossible de charger les codes promo.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const saveCode = async () => {
    const value = Number(discountValue);
    const usageLimit = maxUses.trim() ? Number(maxUses) : undefined;
    const normalizedCode = code.trim().toUpperCase();
    if (!/^[A-Z0-9_-]{3,32}$/.test(normalizedCode)) {
      setFormError('Le code doit contenir 3 à 32 lettres, chiffres, tirets ou underscores.');
      return;
    }
    if (!Number.isInteger(value) || value <= 0 || (discountType === 'percentage' && value > 99) || (discountType === 'fixed' && value >= 45000)) {
      setFormError(discountType === 'percentage' ? 'Le pourcentage doit être compris entre 1 et 99.' : 'La remise doit être comprise entre 1 et 44 999 FCFA.');
      return;
    }
    if (usageLimit !== undefined && (!Number.isInteger(usageLimit) || usageLimit < 1)) {
      setFormError('Le plafond d’utilisations doit être un nombre entier positif.');
      return;
    }
    if (expiresOn.trim() && !/^\d{4}-\d{2}-\d{2}$/.test(expiresOn.trim())) {
      setFormError('La date doit respecter le format AAAA-MM-JJ.');
      return;
    }

    setCreating(true);
    setFormError('');
    try {
      const promo = await createAdminPromoCode({
        code: normalizedCode,
        discount_type: discountType,
        discount_value: value,
        ...(expiresOn.trim() ? { expires_on: expiresOn.trim() } : {}),
        ...(usageLimit !== undefined ? { max_uses: usageLimit } : {}),
      });
      setCodes((current) => [promo, ...current]);
      setModalVisible(false);
      setCode('');
      setDiscountValue('10');
      setExpiresOn('');
      setMaxUses('');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Impossible de créer le code promo.');
    } finally {
      setCreating(false);
    }
  };

  const toggleCode = async (promo: BillingPromoCode) => {
    setBusyId(promo.id);
    try {
      const updated = await updateAdminPromoCodeStatus(promo.id, !promo.active);
      setCodes((current) => current.map((item) => item.id === updated.id ? updated : item));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Impossible de modifier ce code promo.');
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
        <Text className="flex-1 font-sans-bold text-headline-md text-primary">Codes promo Premium</Text>
      </View>
      <FlatList
        data={codes}
        keyExtractor={(item) => String(item.id)}
        onRefresh={refresh}
        refreshing={loading}
        contentContainerStyle={{ padding: 20, gap: 12 }}
        ListHeaderComponent={
          <View className="mb-2 gap-3">
            <Text className="font-sans text-body-md text-on-surface-variant">
              Les remises s’appliquent au paiement Premium de 45 000 FCFA. Un usage est réservé à la création du paiement et consommé après validation par l’administration.
            </Text>
            <Pressable onPress={() => { setFormError(''); setModalVisible(true); }} className="h-12 flex-row items-center justify-center gap-2 rounded-xl bg-primary">
              <MaterialIcons name="add" size={20} color="#ffffff" />
              <Text className="font-sans-semibold text-label-lg text-white">Créer un code promo</Text>
            </Pressable>
            {error ? <Text className="font-sans text-body-md text-error">{error}</Text> : null}
          </View>
        }
        ListEmptyComponent={!loading ? (
          <View className="items-center gap-md py-10">
            <MaterialIcons name="local-offer" size={40} color={colors.outline} />
            <Text className="text-center font-sans text-body-md text-on-surface-variant">{error || 'Aucun code promo créé.'}</Text>
          </View>
        ) : <ActivityIndicator color={colors.primary} />}
        renderItem={({ item }) => {
          const discount = item.discount_type === 'percentage'
            ? `${item.discount_value} %`
            : `${item.discount_value.toLocaleString('fr-FR')} FCFA`;
          const usage = `${item.used_count} validé${item.used_count === 1 ? '' : 's'} / ${item.max_uses ?? 'sans plafond'}`;
          return (
            <View className="gap-3 rounded-xl border border-outline-variant/30 bg-surface-container-lowest p-md shadow-sm">
              <View className="flex-row items-start justify-between gap-3">
                <View className="flex-row items-center gap-sm">
                  <MaterialIcons name="local-offer" size={20} color={colors.primary} />
                  <View>
                    <Text className="font-sans-bold text-title-lg text-on-surface">{item.code}</Text>
                    <Text className="font-sans text-label-md text-on-surface-variant">Remise : {discount}</Text>
                  </View>
                </View>
                <Text className={`font-sans-semibold text-label-md ${item.active ? 'text-secondary' : 'text-error'}`}>
                  {item.active ? 'Actif' : 'Désactivé'}
                </Text>
              </View>
              <Text className="font-sans text-label-md text-on-surface-variant">
                {usage} · {item.reserved_count} paiement{item.reserved_count === 1 ? '' : 's'} en attente
              </Text>
              <Text className="font-sans text-label-md text-on-surface-variant">
                {item.expires_at ? `Expire le ${new Date(item.expires_at).toLocaleDateString('fr-FR')}` : 'Sans date d’expiration'}
              </Text>
              <Pressable disabled={busyId === item.id} onPress={() => void toggleCode(item)} className="h-10 items-center justify-center rounded-lg border border-outline-variant">
                {busyId === item.id ? <ActivityIndicator color={colors.primary} /> : <Text className="font-sans-semibold text-label-lg text-primary">{item.active ? 'Désactiver' : 'Réactiver'}</Text>}
              </Pressable>
            </View>
          );
        }}
      />
      <Modal visible={modalVisible} transparent animationType="fade" onRequestClose={() => setModalVisible(false)}>
        <View className="flex-1 items-center justify-center bg-black/50 px-container-margin">
          <View className="w-full gap-md rounded-2xl bg-surface-container-lowest p-lg">
            <Text className="font-sans-bold text-title-lg text-on-surface">Créer un code promo</Text>
            <TextInput
              value={code}
              onChangeText={setCode}
              placeholder="Ex. BIENVENUE10"
              maxLength={32}
              autoCapitalize="characters"
              className="h-12 rounded-xl border border-outline-variant px-md font-sans text-body-md text-on-surface"
            />
            <View className="flex-row gap-2">
              {(['percentage', 'fixed'] as const).map((value) => (
                <Pressable
                  key={value}
                  onPress={() => { setDiscountType(value); setFormError(''); }}
                  className={`h-10 flex-1 items-center justify-center rounded-lg ${discountType === value ? 'bg-primary' : 'border border-outline-variant'}`}
                >
                  <Text className={`font-sans-semibold text-label-md ${discountType === value ? 'text-white' : 'text-on-surface'}`}>
                    {value === 'percentage' ? 'Pourcentage (%)' : 'Montant (FCFA)'}
                  </Text>
                </Pressable>
              ))}
            </View>
            <TextInput
              value={discountValue}
              onChangeText={setDiscountValue}
              placeholder={discountType === 'percentage' ? 'Pourcentage (1 à 99)' : 'Montant en FCFA'}
              keyboardType="number-pad"
              className="h-12 rounded-xl border border-outline-variant px-md font-sans text-body-md text-on-surface"
            />
            <TextInput
              value={expiresOn}
              onChangeText={setExpiresOn}
              placeholder="Expiration facultative · AAAA-MM-JJ"
              autoCapitalize="none"
              className="h-12 rounded-xl border border-outline-variant px-md font-sans text-body-md text-on-surface"
            />
            <TextInput
              value={maxUses}
              onChangeText={setMaxUses}
              placeholder="Plafond global facultatif"
              keyboardType="number-pad"
              className="h-12 rounded-xl border border-outline-variant px-md font-sans text-body-md text-on-surface"
            />
            {formError ? <Text className="font-sans text-body-sm text-error">{formError}</Text> : null}
            <View className="flex-row gap-3">
              <Pressable disabled={creating} onPress={() => setModalVisible(false)} className="h-11 flex-1 items-center justify-center rounded-xl border border-outline-variant">
                <Text className="font-sans-semibold text-label-lg text-on-surface">Annuler</Text>
              </Pressable>
              <Pressable disabled={creating} onPress={() => void saveCode()} className="h-11 flex-1 flex-row items-center justify-center gap-2 rounded-xl bg-primary">
                {creating ? <ActivityIndicator color="#ffffff" /> : <Text className="font-sans-semibold text-label-lg text-white">Créer</Text>}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}
