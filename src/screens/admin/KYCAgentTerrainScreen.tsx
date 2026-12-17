import { View, Text, Pressable } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { colors } from '../../theme';

type Props = { navigation: { goBack: () => void } };

export default function KYCAgentTerrainScreen({ navigation }: Props) {
  return (
    <View className="flex-1 bg-background">
      <View className="h-16 flex-row items-center gap-3 px-container-margin">
        <Pressable onPress={() => navigation.goBack()} hitSlop={8}>
          <MaterialIcons style={{ transform: [{ translateY: 4 }] }} name="arrow-back" size={24} color={colors.primary} />
        </Pressable>
        <Text className="font-sans-bold text-headline-md text-primary">Vérification terrain</Text>
      </View>
      <View className="flex-1 items-center justify-center gap-md px-container-margin">
        <MaterialIcons name="document-scanner" size={44} color={colors.outline} />
        <Text className="text-center font-sans-semibold text-title-lg text-on-surface">Capture terrain indisponible</Text>
        <Text className="text-center font-sans text-body-md text-on-surface-variant">
          La caméra, la localisation et le dépôt des justificatifs ne sont pas reliés au contrôle KYC. Aucun document n’a été capturé ou envoyé.
        </Text>
      </View>
    </View>
  );
}
