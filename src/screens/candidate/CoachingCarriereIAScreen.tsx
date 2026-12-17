import { useState } from 'react';
import { ActivityIndicator, View, Text, TextInput, Pressable, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { colors } from '../../theme';
import { getCareerCoachReply, type CareerCoachMessage } from '../../lib/api';

type Props = { navigation: { goBack: () => void } };
type Message = { id: string; from: 'guide' | 'user'; text: string };

const SUGGESTIONS = [
  'Comment améliorer mon CV ?',
  'Comment négocier mon salaire au Cameroun ?',
  'Préparer un entretien technique',
  'Quelles compétences devrais-je développer ?',
];

export default function CoachingCarriereIAScreen({ navigation }: Props) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const send = async (text: string) => {
    const question = text.trim();
    if (!question || loading) return;

    setInput('');
    setError('');
    setLoading(true);
    const conversation: CareerCoachMessage[] = [
      ...messages.slice(-6).map((message) => ({
        role: message.from === 'user' ? 'user' as const : 'assistant' as const,
        content: message.text,
      })),
      { role: 'user', content: question },
    ];

    try {
      const { reply } = await getCareerCoachReply(conversation);
      setMessages((current) => [
        ...current,
        { id: `${Date.now()}-user`, from: 'user', text: question },
        { id: `${Date.now()}-guide`, from: 'guide', text: reply },
      ]);
    } catch (requestError) {
      setInput(question);
      setError(requestError instanceof Error ? requestError.message : 'Le coach IA ne peut pas répondre pour le moment.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} className="flex-1 bg-background">
      <View className="h-16 flex-row items-center gap-3 px-container-margin">
        <Pressable onPress={() => navigation.goBack()} hitSlop={8}>
          <MaterialIcons style={{ transform: [{ translateY: 4 }] }} name="arrow-back" size={24} color={colors.primary} />
        </Pressable>
        <View className="h-9 w-9 items-center justify-center rounded-full bg-primary-container">
          <MaterialIcons name="lightbulb-outline" size={18} color={colors.onPrimaryContainer} />
        </View>
        <Text className="font-sans-bold text-headline-md text-primary">Coach carrière IA</Text>
      </View>

      <ScrollView contentContainerStyle={{ padding: 20, gap: 12 }} showsVerticalScrollIndicator={false}>
        <Text className="rounded-lg bg-surface-container-low p-md font-sans text-body-sm text-on-surface-variant">
          Le texte de tes questions et jusqu’à 6 messages précédents est envoyé à OpenAI pour générer les réponses. Aucun profil ni CV n’est joint. L’API peut conserver des journaux de sécurité jusqu’à 30 jours. Les fonctions IA partagent une limite de 20 réponses par jour. N’inclus pas d’informations sensibles.
        </Text>
        <View className="max-w-[85%] self-start rounded-2xl border border-outline-variant/20 bg-surface-container-lowest p-md">
          <Text className="font-sans text-body-md text-on-surface">
            Bonjour ! Je peux t’aider à clarifier ton objectif, préparer un entretien ou améliorer ta candidature. Mes conseils ne reposent pas sur des offres ni des données de marché en temps réel.
          </Text>
        </View>
        {messages.map((message) => (
          <View
            key={message.id}
            className={`max-w-[85%] rounded-2xl p-md ${message.from === 'guide' ? 'self-start border border-outline-variant/20 bg-surface-container-lowest' : 'self-end bg-primary'}`}
          >
            <Text className={`font-sans text-body-md ${message.from === 'guide' ? 'text-on-surface' : 'text-on-primary'}`}>
              {message.text}
            </Text>
          </View>
        ))}
        {loading ? (
          <View className="max-w-[85%] flex-row items-center gap-2 self-start rounded-2xl border border-outline-variant/20 bg-surface-container-lowest p-md">
            <ActivityIndicator size="small" color={colors.primary} />
            <Text className="font-sans text-body-md text-on-surface-variant">Le coach prépare une réponse…</Text>
          </View>
        ) : null}
        {error ? <Text accessibilityRole="alert" className="rounded-lg bg-error/10 p-md font-sans text-body-sm text-error">{error}</Text> : null}
      </ScrollView>

      <View className="gap-md px-container-margin py-md">
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {SUGGESTIONS.map((suggestion) => (
            <Pressable
              key={suggestion}
              disabled={loading}
              onPress={() => void send(suggestion)}
              className="rounded-full border border-primary/30 bg-primary-container/10 px-md py-2"
            >
              <Text className="font-sans-medium text-label-md text-primary">{suggestion}</Text>
            </Pressable>
          ))}
        </ScrollView>
        <View className="h-12 flex-row items-center gap-2 rounded-full border border-outline-variant bg-surface-container-lowest px-md">
          <TextInput
            value={input}
            onChangeText={setInput}
            placeholder="Pose ta question..."
            placeholderTextColor={colors.outline}
            editable={!loading}
            className="flex-1 font-sans text-body-md text-on-surface"
            onSubmitEditing={() => void send(input)}
          />
          <Pressable
            disabled={!input.trim() || loading}
            onPress={() => void send(input)}
            className="h-9 w-9 items-center justify-center rounded-full bg-primary"
          >
            {loading ? <ActivityIndicator size="small" color="#ffffff" /> : <MaterialIcons name="send" size={16} color="#ffffff" />}
          </Pressable>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}
