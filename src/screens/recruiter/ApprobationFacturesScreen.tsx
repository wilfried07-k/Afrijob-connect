import { View, Text, Pressable } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { colors } from '../../theme';

type Props = { navigation: { goBack: () => void; navigate: (screen: string) => void } };

export default function ApprobationFacturesScreen({ navigation }: Props) {
  return (
    <View className="flex-1 bg-background">
      <View className="h-16 flex-row items-center gap-3 px-container-margin">
        <Pressable onPress={() => navigation.goBack()} hitSlop={8}>
          <MaterialIcons style={{ transform: [{ translateY: 4 }] }} name="arrow-back" size={24} color={colors.primary} />
        </Pressable>
        <Text className="font-sans-bold text-headline-md text-primary">Approbation des factures</Text>
      </View>
      <View className="flex-1 items-center justify-center gap-lg px-container-margin">
        <View className="items-center gap-md rounded-xl border border-outline-variant/30 bg-surface-container-lowest p-lg">
          <MaterialIcons name="receipt-long" size={44} color={colors.outline} />
          <Text className="text-center font-sans-semibold text-title-lg text-on-surface">Approbations d’équipe indisponibles</Text>
          <Text className="text-center font-sans text-body-md text-on-surface-variant">
            Le backend ne gère pas les bons de commande ni l’approbation des dépenses. Les demandes d’exemple et boutons simulés ont été retirés.
          </Text>
        </View>
        <Pressable onPress={() => navigation.navigate('FacturationHistorique')} className="h-12 flex-row items-center justify-center gap-2 rounded-xl bg-primary px-lg">
          <MaterialIcons name="history" size={18} color="#ffffff" />
          <Text className="font-sans-semibold text-label-lg text-on-primary">Voir mes paiements réels</Text>
        </Pressable>
      </View>
    </View>
  );
}
