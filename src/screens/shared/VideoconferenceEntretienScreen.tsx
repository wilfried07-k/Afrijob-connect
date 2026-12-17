import { useState } from 'react';
import { Alert, Linking, Pressable, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { colors } from '../../theme';

type Props = {
  navigation: { goBack: () => void };
  route: { params?: { name?: string; role?: string; asRecruiter?: boolean; locationOrLink?: string } };
};

export default function VideoconferenceEntretienScreen({ navigation, route }: Props) {
  const { name, role, locationOrLink } = route.params ?? {};
  const [opening, setOpening] = useState(false);
  const hasMeetingUrl = !!locationOrLink && /^https?:\/\//i.test(locationOrLink);

  const openMeeting = async () => {
    if (!hasMeetingUrl || !locationOrLink || opening) return;
    setOpening(true);
    try {
      await Linking.openURL(locationOrLink);
    } catch {
      Alert.alert('Lien indisponible', 'Impossible d’ouvrir le lien de visioconférence.');
    } finally {
      setOpening(false);
    }
  };

  return (
    <View className="flex-1 bg-background">
      <View className="h-16 flex-row items-center gap-md px-container-margin">
        <Pressable onPress={() => navigation.goBack()} accessibilityLabel="Retour" hitSlop={8}>
          <MaterialIcons style={{ transform: [{ translateY: 4 }] }} name="arrow-back" size={24} color={colors.primary} />
        </Pressable>
        <Text className="font-sans-bold text-headline-md text-primary">Accès à l’entretien</Text>
      </View>

      <View className="flex-1 justify-center gap-lg px-container-margin pb-10">
        <View className="items-center gap-md rounded-2xl border border-outline-variant/30 bg-surface-container-lowest p-lg">
          <View className="h-16 w-16 items-center justify-center rounded-full bg-primary/10">
            <MaterialIcons name="videocam-off" size={30} color={colors.primary} />
          </View>
          <Text className="text-center font-sans-bold text-headline-md text-on-surface">
            La vidéo intégrée n’est pas activée
          </Text>
          <Text className="text-center font-sans text-body-md text-on-surface-variant">
            AfriJob Connect ne transmet pas de vidéo ni d’audio. Rejoignez l’entretien avec le lien fourni par le recruteur.
          </Text>
        </View>

        <View className="gap-sm rounded-xl bg-surface-container-low p-md">
          {!!name && <Text className="font-sans-semibold text-body-md text-on-surface">Participant : {name}</Text>}
          {!!role && <Text className="font-sans text-body-md text-on-surface-variant">Poste : {role}</Text>}
          {hasMeetingUrl ? (
            <Text numberOfLines={2} className="font-sans text-label-md text-on-surface-variant">{locationOrLink}</Text>
          ) : (
            <Text className="font-sans text-body-md text-on-surface-variant">
              Aucun lien de visioconférence n’est enregistré. Demandez-le au recruteur ou consultez les détails de l’entretien.
            </Text>
          )}
        </View>

        {hasMeetingUrl ? (
          <Pressable
            disabled={opening}
            onPress={() => void openMeeting()}
            className="h-14 flex-row items-center justify-center gap-2 rounded-full bg-primary"
          >
            <MaterialIcons name="open-in-new" size={20} color="#ffffff" />
            <Text className="font-sans-semibold text-title-md text-on-primary">
              {opening ? 'Ouverture...' : 'Rejoindre le lien externe'}
            </Text>
          </Pressable>
        ) : null}

        <Pressable onPress={() => navigation.goBack()} className="h-12 items-center justify-center rounded-full border border-primary">
          <Text className="font-sans-semibold text-label-lg text-primary">Retourner à l’entretien</Text>
        </Pressable>
      </View>
    </View>
  );
}
