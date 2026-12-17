import { View, Text, Pressable } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { colors } from '../../theme';

type Props = { navigation: { goBack: () => void } };

export default function SponsoringOffresScreen({ navigation }: Props) {
  return (
    <View className="flex-1 bg-background">
      <View className="h-16 flex-row items-center gap-3 px-container-margin">
        <Pressable onPress={() => navigation.goBack()} hitSlop={8}>
          <MaterialIcons style={{ transform: [{ translateY: 4 }] }} name="arrow-back" size={24} color={colors.primary} />
        </Pressable>
        <Text className="font-sans-bold text-headline-md text-primary">Sponsoriser une offre</Text>
      </View>
      <View className="flex-1 items-center justify-center gap-md px-container-margin">
        <MaterialIcons name="rocket-launch" size={44} color={colors.outline} />
        <Text className="text-center font-sans-semibold text-title-lg text-on-surface">Sponsoring non disponible</Text>
        <Text className="text-center font-sans text-body-md text-on-surface-variant">
          Aucun achat de visibilité ni suivi de portée n’est connecté. Les tarifs et gains de visibilité affichés précédemment n’étaient pas vérifiables.
        </Text>
      </View>
    </View>
  );
}
