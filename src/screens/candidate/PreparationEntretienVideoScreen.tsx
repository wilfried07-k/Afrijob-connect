import { useState } from 'react';
import { ActivityIndicator, View, Text, Pressable, ScrollView, TextInput } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { CandidateStackParamList } from '../../navigation/types';
import Screen from '../../components/ui/Screen';
import { getInterviewPracticeReply, type CareerCoachMessage } from '../../lib/api';
import { colors } from '../../theme';

type Props = NativeStackScreenProps<CandidateStackParamList, 'PreparationEntretienVideo'>;
type PracticeMessage = { id: string; role: CareerCoachMessage['role']; text: string };

const TIPS = [
  'Testez votre connexion internet quelques minutes avant.',
  'Choisissez un endroit calme et bien éclairé.',
  'Ayez votre CV et une copie de l’offre sous les yeux.',
];

export default function PreparationEntretienVideoScreen({ navigation, route }: Props) {
  const company = route.params?.company ?? 'Entreprise';
  const position = route.params?.position ?? 'Poste';
  const locationOrLink = route.params?.locationOrLink;
  const hasVideoLink = !!locationOrLink && /^https?:\/\//i.test(locationOrLink);
  const [context, setContext] = useState('');
  const [answer, setAnswer] = useState('');
  const [messages, setMessages] = useState<PracticeMessage[]>([]);
  const [starting, setStarting] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  const startPractice = async () => {
    const details = context.trim();
    if (details.length < 5 || starting) return;
    setStarting(true);
    setError('');
    const opening = `Je veux m’entraîner pour un entretien. Voici le contexte que je choisis de partager : ${details}. Pose-moi la première question.`;
    try {
      const { reply } = await getInterviewPracticeReply([{ role: 'user', content: opening }]);
      setMessages([
        { id: `${Date.now()}-context`, role: 'user', text: `Contexte de simulation : ${details}` },
        { id: `${Date.now()}-question`, role: 'assistant', text: reply },
      ]);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Impossible de démarrer la simulation.');
    } finally {
      setStarting(false);
    }
  };

  const sendAnswer = async () => {
    const userAnswer = answer.trim();
    if (!userAnswer || sending || !messages.length) return;
    setSending(true);
    setError('');
    const conversation: CareerCoachMessage[] = [
      ...messages.slice(-6).map(({ role, text }) => ({ role, content: text })),
      { role: 'user', content: userAnswer },
    ];
    try {
      const { reply } = await getInterviewPracticeReply(conversation);
      setMessages((current) => [
        ...current,
        { id: `${Date.now()}-answer`, role: 'user', text: userAnswer },
        { id: `${Date.now()}-feedback`, role: 'assistant', text: reply },
      ]);
      setAnswer('');
    } catch (requestError) {
      setAnswer(userAnswer);
      setError(requestError instanceof Error ? requestError.message : 'Impossible d’envoyer ta réponse.');
    } finally {
      setSending(false);
    }
  };

  return (
    <Screen>
      <View className="h-14 flex-row items-center gap-3 px-container-margin">
        <Pressable onPress={() => navigation.goBack()} accessibilityLabel="Retour" hitSlop={8}>
          <MaterialIcons style={{ transform: [{ translateY: 4 }] }} name="arrow-back" size={24} color={colors.primary} />
        </Pressable>
        <Text className="font-sans-bold text-headline-md text-primary">Préparer l’entretien</Text>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 20, gap: 20, paddingBottom: 32 }}>
        <View>
          <Text className="font-sans-semibold text-title-lg text-on-surface">{position}</Text>
          <Text className="font-sans text-body-md text-on-surface-variant">Entretien avec {company}</Text>
        </View>

        <View className="flex-row items-start gap-md rounded-xl border border-outline-variant/30 bg-surface-container-low p-md">
          <MaterialIcons name="info-outline" size={20} color={colors.primary} />
          <Text className="flex-1 font-sans text-body-md text-on-surface-variant">
            AfriJob Connect ne teste pas votre caméra ni votre micro et ne transmet pas de vidéo. Le lien de visioconférence reste externe.
          </Text>
        </View>

        {hasVideoLink ? (
          <View className="gap-sm rounded-xl border border-secondary/30 bg-secondary-container/10 p-md">
            <Text className="font-sans-semibold text-label-lg text-on-surface">Lien fourni par le recruteur</Text>
            <Text numberOfLines={2} className="font-sans text-label-md text-on-surface-variant">{locationOrLink}</Text>
          </View>
        ) : (
          <View className="flex-row items-start gap-md rounded-xl border border-outline-variant/30 bg-surface-container-low p-md">
            <MaterialIcons name="link-off" size={20} color={colors.onSurfaceVariant} />
            <Text className="flex-1 font-sans text-body-md text-on-surface-variant">
              Aucun lien de visioconférence n’est enregistré pour cet entretien. Demandez-le au recruteur avant l’heure prévue.
            </Text>
          </View>
        )}

        <View className="gap-md rounded-xl bg-primary-container p-lg">
          <View className="flex-row items-center gap-2">
            <MaterialIcons name="lightbulb" size={20} color={colors.onPrimaryContainer} />
            <Text className="font-sans-semibold text-title-lg text-on-primary-container">Conseils avant de commencer</Text>
          </View>
          <View className="gap-2">
            {TIPS.map((tip) => (
              <View key={tip} className="flex-row items-start gap-2">
                <MaterialIcons name="check" size={16} color={colors.onPrimaryContainer} />
                <Text className="flex-1 font-sans text-body-md text-on-primary-container/90">{tip}</Text>
              </View>
            ))}
          </View>
        </View>

        <View className="gap-md rounded-xl border border-outline-variant/30 bg-surface-container-lowest p-lg">
          <Text className="font-sans-semibold text-title-lg text-on-surface">Simulation d’entretien avec l’IA</Text>
          <Text className="font-sans text-body-sm text-on-surface-variant">
            Seuls le contexte et les réponses que tu saisis ici sont envoyés à OpenAI. Le nom de l’entreprise et le poste affichés plus haut ne sont pas transmis. Les journaux de sécurité de l’API peuvent être conservés jusqu’à 30 jours. Les fonctions IA partagent une limite de 20 réponses par jour; n’inclus pas d’informations sensibles.
          </Text>
          {!messages.length ? (
            <>
              <TextInput
                value={context}
                onChangeText={setContext}
                placeholder="Décris le poste, le secteur ou le type d’entretien à pratiquer..."
                multiline
                maxLength={1800}
                textAlignVertical="top"
                className="min-h-24 rounded-xl border border-outline-variant bg-surface-container-lowest p-md font-sans text-body-md text-on-surface"
              />
              <Pressable
                disabled={starting || context.trim().length < 5}
                onPress={() => void startPractice()}
                className="h-11 flex-row items-center justify-center gap-2 rounded-xl bg-primary"
              >
                {starting ? <ActivityIndicator color="#ffffff" /> : <MaterialIcons name="play-arrow" size={20} color="#ffffff" />}
                <Text className="font-sans-semibold text-label-lg text-white">{starting ? 'Préparation…' : 'Commencer la simulation'}</Text>
              </Pressable>
            </>
          ) : (
            <>
              <View className="gap-3">
                {messages.map((message) => (
                  <View
                    key={message.id}
                    className={`max-w-[95%] rounded-xl p-md ${message.role === 'assistant' ? 'self-start bg-surface-container-low' : 'self-end bg-primary'}`}
                  >
                    <Text className={`font-sans text-body-md ${message.role === 'assistant' ? 'text-on-surface' : 'text-on-primary'}`}>{message.text}</Text>
                  </View>
                ))}
              </View>
              {error ? <Text accessibilityRole="alert" className="font-sans text-body-sm text-error">{error}</Text> : null}
              <TextInput
                value={answer}
                onChangeText={setAnswer}
                placeholder="Écris ta réponse à la question..."
                multiline
                maxLength={1800}
                textAlignVertical="top"
                editable={!sending}
                className="min-h-20 rounded-xl border border-outline-variant bg-surface-container-lowest p-md font-sans text-body-md text-on-surface"
              />
              <Pressable
                disabled={sending || !answer.trim()}
                onPress={() => void sendAnswer()}
                className="h-11 flex-row items-center justify-center gap-2 rounded-xl bg-primary"
              >
                {sending ? <ActivityIndicator color="#ffffff" /> : <MaterialIcons name="send" size={18} color="#ffffff" />}
                <Text className="font-sans-semibold text-label-lg text-white">{sending ? 'Analyse…' : 'Envoyer ma réponse'}</Text>
              </Pressable>
              <Pressable
                disabled={sending}
                onPress={() => { setMessages([]); setAnswer(''); setError(''); }}
                className="h-10 items-center justify-center rounded-xl border border-outline-variant"
              >
                <Text className="font-sans-semibold text-label-md text-on-surface">Nouvelle simulation</Text>
              </Pressable>
            </>
          )}
          {error && !messages.length ? <Text accessibilityRole="alert" className="font-sans text-body-sm text-error">{error}</Text> : null}
        </View>

        {hasVideoLink ? (
          <Pressable
            onPress={() => navigation.navigate('VideoconferenceEntretien', {
              name: company,
              role: position,
              locationOrLink,
            })}
            className="h-14 flex-row items-center justify-center gap-2 rounded-full bg-primary shadow-lg"
          >
            <MaterialIcons name="open-in-new" size={20} color="#ffffff" />
            <Text className="font-sans-semibold text-title-lg text-on-primary">Ouvrir les détails du lien</Text>
          </Pressable>
        ) : null}
      </ScrollView>
    </Screen>
  );
}
