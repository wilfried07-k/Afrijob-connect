import { useState } from 'react';
import { ActivityIndicator, Share, View, Text, TextInput, Pressable, ScrollView } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { colors } from '../../theme';
import { createCareerDraft } from '../../lib/api';

type Props = { navigation: { goBack: () => void } };
type TemplateKind = 'motivation' | 'summary' | 'job';

const TEMPLATES: { id: TemplateKind; label: string; icon: 'mail' | 'person' | 'work' }[] = [
  { id: 'motivation', label: 'Lettre de motivation', icon: 'mail' },
  { id: 'summary', label: 'Résumé de profil', icon: 'person' },
  { id: 'job', label: "Description d'offre", icon: 'work' },
];

export default function RedactionAssisteeIAScreen({ navigation }: Props) {
  const [template, setTemplate] = useState<TemplateKind>('motivation');
  const [prompt, setPrompt] = useState('');
  const [generated, setGenerated] = useState('');
  const [error, setError] = useState('');
  const [generating, setGenerating] = useState(false);

  const generate = async () => {
    const details = prompt.trim();
    if (details.length < 5 || generating) return;
    setGenerating(true);
    setError('');
    try {
      const { draft } = await createCareerDraft(template, details);
      setGenerated(draft);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Impossible de créer le brouillon.');
    } finally {
      setGenerating(false);
    }
  };

  const shareDraft = async () => {
    if (!generated) return;
    try {
      await Share.share({ message: generated });
    } catch (shareError) {
      setError((shareError as Error).message || 'Impossible de partager le brouillon.');
    }
  };

  return (
    <View className="flex-1 bg-background">
      <View className="h-16 flex-row items-center gap-3 px-container-margin">
        <Pressable onPress={() => navigation.goBack()} hitSlop={8}>
          <MaterialIcons style={{ transform: [{ translateY: 4 }] }} name="arrow-back" size={24} color={colors.primary} />
        </Pressable>
        <View className="h-9 w-9 items-center justify-center rounded-full bg-primary-container">
          <MaterialIcons name="edit-note" size={20} color={colors.onPrimaryContainer} />
        </View>
        <Text className="font-sans-bold text-headline-md text-primary">Rédaction assistée par IA</Text>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 20, gap: 20, paddingBottom: 32 }}>
        <Text className="rounded-lg bg-surface-container-low p-md font-sans text-body-sm text-on-surface-variant">
          Les informations saisies sont envoyées à OpenAI pour rédiger le brouillon. Aucun profil ni CV n’est joint automatiquement. L’API peut conserver des journaux de sécurité jusqu’à 30 jours. Les fonctions IA partagent une limite de 20 réponses par jour. N’inclus que les faits nécessaires et n’ajoute pas de données sensibles.
        </Text>

        <View className="flex-row gap-2">
          {TEMPLATES.map((item) => {
            const active = item.id === template;
            return (
              <Pressable
                key={item.id}
                onPress={() => { setTemplate(item.id); setGenerated(''); setError(''); }}
                className={`flex-1 items-center gap-2 rounded-xl border-2 p-md ${active ? 'border-primary bg-primary-container/10' : 'border-outline-variant bg-surface-container-lowest'}`}
              >
                <MaterialIcons name={item.icon} size={20} color={active ? colors.primary : colors.onSurfaceVariant} />
                <Text className={`text-center font-sans-semibold text-label-md ${active ? 'text-primary' : 'text-on-surface-variant'}`}>
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View className="gap-2">
          <Text className="font-sans-semibold text-label-lg text-on-surface-variant">Informations à inclure</Text>
          <TextInput
            value={prompt}
            onChangeText={setPrompt}
            placeholder="Ex. poste visé, entreprise, expérience et objectifs..."
            placeholderTextColor={colors.outline}
            multiline
            numberOfLines={4}
            maxLength={4000}
            textAlignVertical="top"
            className="min-h-[100px] rounded-xl border border-outline-variant bg-surface-container-lowest p-md font-sans text-body-md text-on-surface"
          />
        </View>

        {!!error && <Text accessibilityRole="alert" className="font-sans text-body-sm text-error">{error}</Text>}

        <Pressable
          disabled={prompt.trim().length < 5 || generating}
          onPress={() => void generate()}
          className={`h-12 flex-row items-center justify-center gap-2 rounded-xl shadow-md ${prompt.trim().length >= 5 && !generating ? 'bg-primary' : 'bg-surface-container-high'}`}
        >
          {generating ? <ActivityIndicator color="#ffffff" /> : <MaterialIcons name="edit" size={18} color={prompt.trim().length >= 5 ? '#ffffff' : colors.outline} />}
          <Text className={`font-sans-semibold text-label-lg ${prompt.trim().length >= 5 && !generating ? 'text-on-primary' : 'text-on-surface-variant'}`}>
            {generating ? 'Rédaction en cours…' : 'Créer un brouillon'}
          </Text>
        </Pressable>

        {generated ? (
          <View className="gap-2">
            <Text className="font-sans-semibold text-label-lg text-on-surface-variant">Brouillon modifiable</Text>
            <TextInput
              value={generated}
              onChangeText={setGenerated}
              multiline
              numberOfLines={10}
              textAlignVertical="top"
              className="min-h-[200px] rounded-xl border border-outline-variant bg-surface-container-lowest p-md font-sans text-body-md text-on-surface"
            />
            <Pressable onPress={() => void shareDraft()} className="h-12 flex-row items-center justify-center gap-2 rounded-xl border border-primary">
              <MaterialIcons name="ios-share" size={18} color={colors.primary} />
              <Text className="font-sans-semibold text-label-lg text-primary">Partager le texte</Text>
            </Pressable>
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}
