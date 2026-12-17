import { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, View, Text, TextInput, Pressable, FlatList } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Screen from '../../components/ui/Screen';
import { colors } from '../../theme';
import { CandidateStackParamList } from '../../navigation/types';
import { useAuth } from '../../lib/auth';
import {
  listCandidateConversations,
  markAllConversationsRead,
  type ConversationSummary,
} from '../../lib/api';

export default function MessagesScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<CandidateStackParamList>>();
  const { authState } = useAuth();
  const candidateProfileId = authState.profile?.candidate_profile_id;
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);

  const loadConversations = useCallback(async (refresh = false) => {
    if (!candidateProfileId) {
      setConversations([]);
      setLoading(false);
      setRefreshing(false);
      return;
    }

    if (refresh) setRefreshing(true);
    else setLoading(true);
    setError('');
    try {
      const result = await listCandidateConversations(candidateProfileId);
      setConversations(result);
    } catch (loadError) {
      setError((loadError as Error).message || 'Impossible de charger les conversations.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [candidateProfileId]);

  useFocusEffect(useCallback(() => {
    void loadConversations();
  }, [loadConversations]));

  const filteredConversations = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    if (!normalizedQuery) return conversations;
    return conversations.filter((conversation) =>
      `${conversation.company_name ?? ''} ${conversation.last_message ?? ''}`
        .toLowerCase()
        .includes(normalizedQuery),
    );
  }, [conversations, query]);

  const unreadTotal = conversations.reduce((total, item) => total + (item.unread_count ?? 0), 0);

  const handleMarkAllRead = async () => {
    setMarkingAll(true);
    try {
      await markAllConversationsRead();
      await loadConversations(true);
    } catch (markError) {
      Alert.alert('Action impossible', (markError as Error).message || 'Impossible de marquer les messages comme lus.');
    } finally {
      setMarkingAll(false);
    }
  };

  return (
    <Screen>
      <View className="h-16 flex-row items-center justify-between px-container-margin">
        <View className="flex-row items-center gap-3">
          <View className="h-10 w-10 items-center justify-center rounded-full bg-surface-container">
            <MaterialIcons name="forum" size={20} color={colors.primary} />
          </View>
          <Text className="font-sans-bold text-headline-lg-mobile tracking-tight text-primary">Messages</Text>
        </View>
      </View>

      {loading ? (
        <View className="flex-1 items-center justify-center py-8">
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <FlatList
          data={filteredConversations}
          keyExtractor={(item) => String(item.conversation_id)}
          contentContainerStyle={{ padding: 20, gap: 12, flexGrow: 1 }}
          refreshing={refreshing}
          onRefresh={() => { void loadConversations(true); }}
          ListHeaderComponent={
            <View className="mb-md gap-md">
              <View className="h-12 flex-row items-center rounded-lg border border-outline-variant bg-surface-container-lowest px-md">
                <MaterialIcons name="search" size={20} color={colors.onSurfaceVariant} />
                <TextInput
                  value={query}
                  onChangeText={setQuery}
                  placeholder="Rechercher une entreprise ou un message..."
                  placeholderTextColor={colors.outline}
                  className="ml-2 flex-1 font-sans text-body-md text-on-surface"
                />
              </View>
              <View className="flex-row items-center justify-between">
                <Text className="font-sans-semibold text-title-lg text-on-surface">Récent</Text>
                <Pressable
                  accessibilityRole="button"
                  disabled={markingAll || unreadTotal === 0}
                  onPress={() => { void handleMarkAllRead(); }}
                  className="min-h-10 flex-row items-center justify-center"
                >
                  {markingAll ? (
                    <ActivityIndicator color={colors.primary} />
                  ) : (
                    <Text className={`font-sans-semibold text-label-lg ${unreadTotal ? 'text-primary' : 'text-outline'}`}>
                      Tout marquer comme lu
                    </Text>
                  )}
                </Pressable>
              </View>
              {error ? <Text className="font-sans text-body-md text-error">{error}</Text> : null}
            </View>
          }
          renderItem={({ item }) => {
            const unreadCount = item.unread_count ?? 0;
            return (
              <Pressable
                onPress={() => navigation.navigate('DiscussionCandidat', { conversationId: item.conversation_id, company: item.company_name })}
                className={`flex-row items-center gap-md rounded-lg border border-outline-variant/30 p-md shadow-sm ${
                  unreadCount > 0 ? 'bg-surface-container-lowest' : 'bg-surface-container-lowest/60'
                }`}
              >
                <View className="relative h-14 w-14">
                  <View className="h-full w-full items-center justify-center rounded-full border border-outline-variant bg-white">
                    <MaterialIcons name="business" size={22} color={colors.onSurfaceVariant} />
                  </View>
                </View>
                <View className="flex-1">
                  <View className="mb-1 flex-row items-center justify-between gap-2">
                    <Text className="flex-1 font-sans-semibold text-headline-md text-on-surface" numberOfLines={1}>
                      {item.company_name ?? 'Conversation'}
                    </Text>
                    <Text className={`font-sans text-label-md ${unreadCount > 0 ? 'text-primary' : 'text-on-surface-variant'}`}>
                      {item.last_message_at ? new Date(item.last_message_at).toLocaleTimeString('fr-FR') : ''}
                    </Text>
                  </View>
                  <Text
                    className={`font-sans text-body-md leading-tight ${unreadCount > 0 ? 'font-sans-semibold text-on-surface' : 'text-on-surface-variant'}`}
                    numberOfLines={1}
                  >
                    {item.last_message || 'Aucun message pour le moment'}
                  </Text>
                </View>
                {unreadCount > 0 ? (
                  <View className="min-w-6 h-6 items-center justify-center rounded-full bg-primary px-1">
                    <Text className="font-sans-bold text-label-md text-on-primary">
                      {unreadCount > 99 ? '99+' : unreadCount}
                    </Text>
                  </View>
                ) : null}
              </Pressable>
            );
          }}
          ListEmptyComponent={
            <View className="flex-1 items-center gap-md py-xl">
              <MaterialIcons name="mail-outline" size={48} color={colors.outline} />
              <Text className="text-center font-sans text-body-md text-on-surface-variant">
                {error
                  ? 'Les conversations ne sont pas disponibles pour le moment.'
                  : query.trim()
                    ? 'Aucune conversation ne correspond à la recherche.'
                    : 'Aucune conversation disponible.'}
              </Text>
            </View>
          }
        />
      )}
    </Screen>
  );
}
