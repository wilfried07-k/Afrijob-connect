import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { MaterialIcons } from '@expo/vector-icons';
import Screen from '../../components/ui/Screen';
import { useAuth } from '../../lib/auth';
import {
  createFeedComment,
  createFeedPost,
  deleteFeedComment,
  deleteFeedPost,
  getFeedComments,
  getProfessionalFeed,
  reactToFeedPost,
  removeFeedReaction,
  type FeedComment,
  type FeedPost,
} from '../../lib/api';
import { colors } from '../../theme';

type Props = {
  navigation: {
    goBack: () => void;
  };
};

function formatDate(value: string): string {
  return new Date(value).toLocaleString('fr-FR', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function FilActualiteScreen({ navigation }: Props) {
  const { authState } = useAuth();
  const currentUserId = authState.profile?.user_id;
  const [posts, setPosts] = useState<FeedPost[]>([]);
  const [nextOffset, setNextOffset] = useState<number | null>(0);
  const [draft, setDraft] = useState('');
  const [commentDraft, setCommentDraft] = useState('');
  const [comments, setComments] = useState<Record<number, FeedComment[]>>({});
  const [expandedPostId, setExpandedPostId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadingCommentsId, setLoadingCommentsId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [reactionBusyId, setReactionBusyId] = useState<number | null>(null);
  const [error, setError] = useState('');

  const loadFeed = useCallback(async (refresh = false) => {
    if (refresh) setRefreshing(true);
    else setLoading(true);
    setError('');
    try {
      const page = await getProfessionalFeed(0);
      setPosts(page.items);
      setNextOffset(page.next_offset);
      setComments({});
      setExpandedPostId(null);
    } catch (loadError) {
      setError((loadError as Error).message || 'Impossible de charger le fil.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(useCallback(() => {
    void loadFeed();
  }, [loadFeed]));

  const loadMore = async () => {
    if (nextOffset === null || loadingMore) return;
    setLoadingMore(true);
    setError('');
    try {
      const page = await getProfessionalFeed(nextOffset);
      setPosts((current) => [...current, ...page.items]);
      setNextOffset(page.next_offset);
    } catch (loadError) {
      setError((loadError as Error).message || 'Impossible de charger les publications suivantes.');
    } finally {
      setLoadingMore(false);
    }
  };

  const publish = async () => {
    const body = draft.trim();
    if (!body || saving) return;
    setSaving(true);
    setError('');
    try {
      const post = await createFeedPost(body);
      setPosts((current) => [post, ...current.filter((item) => item.id !== post.id)]);
      setDraft('');
    } catch (saveError) {
      setError((saveError as Error).message || 'La publication n’a pas pu être envoyée.');
    } finally {
      setSaving(false);
    }
  };

  const toggleReaction = async (post: FeedPost) => {
    if (reactionBusyId !== null) return;
    setReactionBusyId(post.id);
    setError('');
    try {
      if (post.reacted_by_me) await removeFeedReaction(post.id);
      else await reactToFeedPost(post.id);
      setPosts((current) => current.map((item) => item.id === post.id
        ? {
          ...item,
          reacted_by_me: !post.reacted_by_me,
          reaction_count: Math.max(0, item.reaction_count + (post.reacted_by_me ? -1 : 1)),
        }
        : item));
    } catch (reactionError) {
      setError((reactionError as Error).message || 'La réaction n’a pas pu être enregistrée.');
    } finally {
      setReactionBusyId(null);
    }
  };

  const toggleComments = async (postId: number) => {
    if (expandedPostId === postId) {
      setExpandedPostId(null);
      return;
    }
    setExpandedPostId(postId);
    if (comments[postId]) return;

    setLoadingCommentsId(postId);
    setError('');
    try {
      const result = await getFeedComments(postId);
      setComments((current) => ({ ...current, [postId]: result }));
    } catch (commentsError) {
      setError((commentsError as Error).message || 'Impossible de charger les commentaires.');
    } finally {
      setLoadingCommentsId(null);
    }
  };

  const submitComment = async (postId: number) => {
    const body = commentDraft.trim();
    if (!body || saving) return;
    setSaving(true);
    setError('');
    try {
      const comment = await createFeedComment(postId, body);
      setComments((current) => ({ ...current, [postId]: [...(current[postId] ?? []), comment] }));
      setPosts((current) => current.map((post) => post.id === postId
        ? { ...post, comment_count: post.comment_count + 1 }
        : post));
      setCommentDraft('');
    } catch (commentError) {
      setError((commentError as Error).message || 'Le commentaire n’a pas pu être envoyé.');
    } finally {
      setSaving(false);
    }
  };

  const confirmDeletePost = (post: FeedPost) => {
    Alert.alert('Supprimer la publication ?', 'Cette action est définitive.', [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Supprimer',
        style: 'destructive',
        onPress: () => {
          void deleteFeedPost(post.id).then(() => {
            setPosts((current) => current.filter((item) => item.id !== post.id));
          }).catch((deleteError: Error) => {
            setError(deleteError.message || 'La publication n’a pas pu être supprimée.');
          });
        },
      },
    ]);
  };

  const confirmDeleteComment = (postId: number, comment: FeedComment) => {
    Alert.alert('Supprimer le commentaire ?', 'Cette action est définitive.', [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Supprimer',
        style: 'destructive',
        onPress: () => {
          void deleteFeedComment(postId, comment.id).then(() => {
            setComments((current) => ({
              ...current,
              [postId]: (current[postId] ?? []).filter((item) => item.id !== comment.id),
            }));
            setPosts((current) => current.map((post) => post.id === postId
              ? { ...post, comment_count: Math.max(0, post.comment_count - 1) }
              : post));
          }).catch((deleteError: Error) => {
            setError(deleteError.message || 'Le commentaire n’a pas pu être supprimé.');
          });
        },
      },
    ]);
  };

  return (
    <Screen>
      <View className="flex-1">
        <View className="flex-row items-center gap-md border-b border-outline-variant/30 px-container-margin py-md">
          <Pressable onPress={navigation.goBack} accessibilityLabel="Retour" className="h-10 w-10 items-center justify-center rounded-full bg-surface-container">
            <MaterialIcons name="arrow-back" size={22} color={colors.onSurface} />
          </Pressable>
          <View>
            <Text className="font-sans-bold text-headline-md text-on-surface">Fil professionnel</Text>
            <Text className="font-sans text-label-md text-on-surface-variant">Publications des membres</Text>
          </View>
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void loadFeed(true)} tintColor={colors.primary} />}
          contentContainerStyle={{ padding: 20, paddingBottom: 36, gap: 16 }}
        >
          <View className="gap-md rounded-xl border border-outline-variant/30 bg-surface-container-lowest p-md">
            <Text className="font-sans-semibold text-title-md text-on-surface">Partager une actualité professionnelle</Text>
            <TextInput
              value={draft}
              onChangeText={setDraft}
              placeholder="Une idée, une expérience ou une opportunité à partager ?"
              placeholderTextColor={colors.outline}
              multiline
              maxLength={4000}
              textAlignVertical="top"
              className="min-h-[100px] rounded-lg border border-outline-variant/50 bg-surface-container-low p-md font-sans text-body-md text-on-surface"
            />
            <View className="flex-row items-center justify-between">
              <Text className="font-sans text-label-sm text-on-surface-variant">{draft.length}/4000</Text>
              <Pressable
                disabled={!draft.trim() || saving}
                onPress={() => void publish()}
                className={`flex-row items-center gap-2 rounded-full px-lg py-3 ${draft.trim() && !saving ? 'bg-primary' : 'bg-surface-container-high'}`}
              >
                {saving ? <ActivityIndicator size="small" color="#ffffff" /> : <MaterialIcons name="send" size={18} color={draft.trim() ? '#ffffff' : colors.outline} />}
                <Text className={`font-sans-semibold text-label-lg ${draft.trim() ? 'text-white' : 'text-on-surface-variant'}`}>Publier</Text>
              </Pressable>
            </View>
          </View>

          {!!error && <Text accessibilityRole="alert" className="rounded-lg bg-error-container p-md font-sans text-body-md text-on-error-container">{error}</Text>}

          {loading && posts.length === 0 ? (
            <ActivityIndicator size="large" color={colors.primary} className="py-10" />
          ) : posts.length === 0 ? (
            <View className="items-center gap-2 rounded-xl bg-surface-container-lowest p-lg">
              <MaterialIcons name="forum" size={32} color={colors.outline} />
              <Text className="font-sans-semibold text-title-md text-on-surface">Aucune publication pour le moment</Text>
              <Text className="text-center font-sans text-body-md text-on-surface-variant">Soyez le premier à partager une actualité professionnelle.</Text>
            </View>
          ) : posts.map((post) => (
            <View key={post.id} className="gap-md rounded-xl border border-outline-variant/30 bg-surface-container-lowest p-md">
              <View className="flex-row items-start gap-md">
                <View className="h-11 w-11 items-center justify-center rounded-full bg-primary/10">
                  <MaterialIcons name={post.author_role === 'recruiter' ? 'business' : 'person'} size={22} color={colors.primary} />
                </View>
                <View className="flex-1">
                  <Text className="font-sans-semibold text-label-lg text-on-surface">{post.author_name}</Text>
                  <Text className="font-sans text-label-sm text-on-surface-variant">
                    {post.author_role === 'recruiter' ? 'Recruteur' : 'Candidat'} · {formatDate(post.created_at)}
                  </Text>
                </View>
                {post.author_user_id === currentUserId && (
                  <Pressable onPress={() => confirmDeletePost(post)} accessibilityLabel="Supprimer la publication" className="h-9 w-9 items-center justify-center">
                    <MaterialIcons name="delete-outline" size={20} color={colors.error} />
                  </Pressable>
                )}
              </View>
              <Text className="font-sans text-body-md text-on-surface">{post.body}</Text>
              <View className="flex-row items-center justify-between border-t border-outline-variant/30 pt-sm">
                <Pressable disabled={reactionBusyId === post.id} onPress={() => void toggleReaction(post)} className="flex-row items-center gap-2 py-2">
                  <MaterialIcons name={post.reacted_by_me ? 'thumb-up' : 'thumb-up-off-alt'} size={19} color={post.reacted_by_me ? colors.primary : colors.onSurfaceVariant} />
                  <Text className={`font-sans-semibold text-label-md ${post.reacted_by_me ? 'text-primary' : 'text-on-surface-variant'}`}>J’aime ({post.reaction_count})</Text>
                </Pressable>
                <Pressable onPress={() => void toggleComments(post.id)} className="flex-row items-center gap-2 py-2">
                  <MaterialIcons name="chat-bubble-outline" size={19} color={colors.onSurfaceVariant} />
                  <Text className="font-sans-semibold text-label-md text-on-surface-variant">Commentaires ({post.comment_count})</Text>
                </Pressable>
              </View>
              {expandedPostId === post.id && (
                <View className="gap-md border-t border-outline-variant/30 pt-md">
                  {loadingCommentsId === post.id ? <ActivityIndicator color={colors.primary} /> : (comments[post.id] ?? []).map((comment) => (
                    <View key={comment.id} className="flex-row items-start gap-sm">
                      <View className="flex-1 rounded-lg bg-surface-container-low p-sm">
                        <Text className="font-sans-semibold text-label-md text-on-surface">{comment.author_name}</Text>
                        <Text className="font-sans text-body-sm text-on-surface">{comment.body}</Text>
                      </View>
                      {comment.author_user_id === currentUserId && (
                        <Pressable onPress={() => confirmDeleteComment(post.id, comment)} accessibilityLabel="Supprimer le commentaire" className="h-9 w-9 items-center justify-center">
                          <MaterialIcons name="delete-outline" size={18} color={colors.error} />
                        </Pressable>
                      )}
                    </View>
                  ))}
                  <View className="flex-row items-center gap-sm">
                    <TextInput
                      value={commentDraft}
                      onChangeText={setCommentDraft}
                      placeholder="Écrire un commentaire..."
                      placeholderTextColor={colors.outline}
                      maxLength={1000}
                      className="h-11 flex-1 rounded-full border border-outline-variant/50 px-md font-sans text-body-sm text-on-surface"
                    />
                    <Pressable disabled={!commentDraft.trim() || saving} onPress={() => void submitComment(post.id)} accessibilityLabel="Envoyer le commentaire" className="h-10 w-10 items-center justify-center rounded-full bg-primary">
                      <MaterialIcons name="send" size={18} color="#ffffff" />
                    </Pressable>
                  </View>
                </View>
              )}
            </View>
          ))}

          {nextOffset !== null && posts.length > 0 && (
            <Pressable disabled={loadingMore} onPress={() => void loadMore()} className="items-center rounded-full border border-primary py-3">
              {loadingMore ? <ActivityIndicator color={colors.primary} /> : <Text className="font-sans-semibold text-label-lg text-primary">Charger plus de publications</Text>}
            </Pressable>
          )}
        </ScrollView>
      </View>
    </Screen>
  );
}
