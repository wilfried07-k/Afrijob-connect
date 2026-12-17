import { View, Text, Pressable } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { colors } from '../../theme';

type Props = { navigation: { goBack: () => void } };

export default function GestionAccesRHScreen({ navigation }: Props) {
  return (
    <View className="flex-1 bg-background">
      <View className="h-16 flex-row items-center gap-3 px-container-margin">
        <Pressable onPress={() => navigation.goBack()} hitSlop={8}>
          <MaterialIcons style={{ transform: [{ translateY: 4 }] }} name="arrow-back" size={24} color={colors.primary} />
        </Pressable>
        <Text className="font-sans-bold text-headline-md text-primary">Équipe & accès</Text>
      </View>
      <View className="flex-1 items-center justify-center gap-md px-container-margin">
        <MaterialIcons name="admin-panel-settings" size={44} color={colors.outline} />
        <Text className="text-center font-sans-semibold text-title-lg text-on-surface">Gestion des accès non configurée</Text>
        <Text className="text-center font-sans text-body-md text-on-surface-variant">
          Les invitations, rôles d’équipe et autorisations des collaborateurs ne sont pas gérés par l’API. Les comptes d’exemple et interrupteurs locaux ont été retirés.
        </Text>
      </View>
    </View>
  );
}
