import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, TextInput, View, Text, Pressable, FlatList } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { colors } from '../../theme';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { CandidateStackParamList } from '../../navigation/types';
import {
  acceptConnectionRequest,
  cancelConnectionRequest,
  connectCandidate,
  declineConnectionRequest,
  disconnectCandidate,
  getMyNetwork,
  type CandidateConnectionRequest,
  type NetworkPerson,
} from '../../lib/api';

type Props = NativeStackScreenProps<CandidateStackParamList, 'ReseauProfessionnel'>;
type NetworkTab = 'suggestions' | 'requests' | 'connections';
type DisplayedRequest = CandidateConnectionRequest & { direction: 'received' | 'sent' };

export default function ReseauProfessionnelScreen({ navigation }: Props) {
  const [connections, setConnections] = useState<NetworkPerson[]>([]);
  const [suggestions, setSuggestions] = useState<NetworkPerson[]>([]);
  const [sentRequests, setSentRequests] = useState<CandidateConnectionRequest[]>([]);
  const [receivedRequests, setReceivedRequests] = useState<CandidateConnectionRequest[]>([]);
  const [total, setTotal] = useState(0);
  const [tab, setTab] = useState<NetworkTab>('suggestions');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [busyRequestId, setBusyRequestId] = useState<number | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const network = await getMyNetwork();
      setConnections(network.connections);
      setSuggestions(network.suggestions);
      setSentRequests(network.sent_requests);
      setReceivedRequests(network.received_requests);
      setTotal(network.total_connections);
    } catch (error) {
      Alert.alert('Réseau indisponible', (error as Error).message || 'Impossible de charger votre réseau.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const people = useMemo(() => (tab === 'connections' ? connections : suggestions).filter((person) =>
    `${person.full_name} ${person.job_title ?? ''} ${person.city ?? ''}`.toLowerCase().includes(query.trim().toLowerCase()),
  ), [connections, query, suggestions, tab]);

  const requests = useMemo<DisplayedRequest[]>(() => [
    ...receivedRequests.map((request) => ({ ...request, direction: 'received' as const })),
    ...sentRequests.map((request) => ({ ...request, direction: 'sent' as const })),
  ].filter((request) =>
    `${request.person.full_name} ${request.person.job_title ?? ''} ${request.person.city ?? ''}`
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  ), [query, receivedRequests, sentRequests]);

  const handlePersonAction = async (person: NetworkPerson, isConnected: boolean) => {
    try {
      if (isConnected) {
        await disconnectCandidate(person.id);
      } else {
        const result = await connectCandidate(person.id);
        if (result.status === 'pending') {
          Alert.alert('Invitation envoyée', `Votre demande a été envoyée à ${person.full_name}.`);
        }
      }
      await load();
    } catch (error) {
      Alert.alert('Action impossible', (error as Error).message || 'Réessayez plus tard.');
    }
  };

  const handleRequestAction = async (
    request: DisplayedRequest,
    action: 'accept' | 'decline' | 'cancel',
  ) => {
    setBusyRequestId(request.request_id);
    try {
      if (action === 'accept') {
        await acceptConnectionRequest(request.request_id);
      } else if (action === 'decline') {
        await declineConnectionRequest(request.request_id);
      } else {
        await cancelConnectionRequest(request.request_id);
      }
      await load();
    } catch (error) {
      Alert.alert('Action impossible', (error as Error).message || 'Réessayez plus tard.');
    } finally {
      setBusyRequestId(null);
    }
  };

  const listHeader = (
    <View className="mb-2 gap-md">
      <View className="flex-row items-center gap-2">
        <MaterialIcons name="groups" size={22} color={colors.primary} />
        <Text className="font-sans-bold text-title-lg text-on-surface">
          {total} connexion{total === 1 ? '' : 's'}
        </Text>
      </View>
      <View className="flex-row flex-wrap gap-2">
        {([
          { key: 'suggestions', label: 'Suggestions' },
          { key: 'requests', label: `Invitations (${receivedRequests.length})` },
          { key: 'connections', label: 'Mes connexions' },
        ] as const).map((item) => (
          <Pressable
            key={item.key}
            onPress={() => setTab(item.key)}
            className={`rounded-full border px-4 py-2 ${
              tab === item.key
                ? 'border-primary bg-primary-container'
                : 'border-outline-variant bg-surface-container-lowest'
            }`}
          >
            <Text className={`font-sans-semibold text-label-md ${
              tab === item.key ? 'text-on-primary-container' : 'text-on-surface-variant'
            }`}>
              {item.label}
            </Text>
          </Pressable>
        ))}
      </View>
      <View className="h-12 flex-row items-center rounded-lg border border-outline-variant bg-surface-container-lowest px-md">
        <MaterialIcons name="search" size={20} color={colors.onSurfaceVariant} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Nom, métier ou ville"
          placeholderTextColor={colors.outline}
          className="ml-2 flex-1 font-sans text-body-md text-on-surface"
        />
      </View>
    </View>
  );

  const openProfile = (person: NetworkPerson) => {
    navigation.navigate('ProfilPublicCandidat', { candidateId: person.id });
  };

  const renderPerson = ({ item }: { item: NetworkPerson }) => {
    const isConnected = tab === 'connections';
    return (
      <View className="flex-row items-center gap-md rounded-lg border border-outline-variant/30 bg-surface-container-lowest p-md">
        <Pressable onPress={() => openProfile(item)} className="flex-1 flex-row items-center gap-md">
          <View className="h-12 w-12 items-center justify-center rounded-full bg-primary/10">
            <Text className="font-sans-bold text-label-lg text-primary">{item.full_name[0]}</Text>
          </View>
          <View className="flex-1">
            <Text className="font-sans-semibold text-label-lg text-on-surface">{item.full_name}</Text>
            <Text className="font-sans text-label-md text-on-surface-variant">
              {item.job_title || 'Candidat'}{item.city ? ` · ${item.city}` : ''}
            </Text>
          </View>
        </Pressable>
        <Pressable
          onPress={() => { void handlePersonAction(item, isConnected); }}
          className={`rounded-full px-md py-2 ${isConnected ? 'bg-surface-container-high' : 'bg-primary-container'}`}
        >
          <Text className={`font-sans-semibold text-label-md ${isConnected ? 'text-on-surface-variant' : 'text-on-primary-container'}`}>
            {isConnected ? 'Retirer' : 'Inviter'}
          </Text>
        </Pressable>
      </View>
    );
  };

  const renderRequest = ({ item }: { item: DisplayedRequest }) => (
    <View className="gap-md rounded-lg border border-outline-variant/30 bg-surface-container-lowest p-md">
      <Pressable onPress={() => openProfile(item.person)} className="flex-row items-center gap-md">
        <View className="h-12 w-12 items-center justify-center rounded-full bg-primary/10">
          <Text className="font-sans-bold text-label-lg text-primary">{item.person.full_name[0]}</Text>
        </View>
        <View className="flex-1">
          <Text className="font-sans-semibold text-label-lg text-on-surface">{item.person.full_name}</Text>
          <Text className="font-sans text-label-md text-on-surface-variant">
            {item.person.job_title || 'Candidat'}{item.person.city ? ` · ${item.person.city}` : ''}
          </Text>
          <Text className="mt-1 font-sans text-label-md text-primary">
            {item.direction === 'received' ? 'Souhaite rejoindre votre réseau' : 'Invitation envoyée'}
          </Text>
        </View>
      </Pressable>
      {item.direction === 'received' ? (
        <View className="flex-row gap-2">
          <Pressable
            disabled={busyRequestId === item.request_id}
            onPress={() => { void handleRequestAction(item, 'decline'); }}
            className="h-10 flex-1 items-center justify-center rounded-full border border-outline"
          >
            <Text className="font-sans-semibold text-label-md text-on-surface-variant">Refuser</Text>
          </Pressable>
          <Pressable
            disabled={busyRequestId === item.request_id}
            onPress={() => { void handleRequestAction(item, 'accept'); }}
            className="h-10 flex-1 items-center justify-center rounded-full bg-primary"
          >
            {busyRequestId === item.request_id
              ? <ActivityIndicator color="#ffffff" />
              : <Text className="font-sans-semibold text-label-md text-on-primary">Accepter</Text>}
          </Pressable>
        </View>
      ) : (
        <Pressable
          disabled={busyRequestId === item.request_id}
          onPress={() => { void handleRequestAction(item, 'cancel'); }}
          className="h-10 items-center justify-center rounded-full border border-outline"
        >
          {busyRequestId === item.request_id
            ? <ActivityIndicator color={colors.primary} />
            : <Text className="font-sans-semibold text-label-md text-on-surface-variant">Annuler l’invitation</Text>}
        </Pressable>
      )}
    </View>
  );

  const emptyMessage = tab === 'requests'
    ? 'Aucune invitation en attente.'
    : tab === 'connections'
      ? 'Aucune connexion pour le moment.'
      : 'Aucune suggestion disponible.';

  return (
    <View className="flex-1 bg-background">
      <View className="h-16 flex-row items-center gap-3 px-container-margin">
        <Pressable onPress={() => navigation.goBack()} hitSlop={8}>
          <MaterialIcons style={{ transform: [{ translateY: 4 }] }} name="arrow-back" size={24} color={colors.primary} />
        </Pressable>
        <Text className="font-sans-bold text-headline-md text-primary">Mon Réseau</Text>
      </View>

      <View className="px-5">{listHeader}</View>
      {loading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color={colors.primary} />
        </View>
      ) : tab === 'requests' ? (
        <FlatList
          data={requests}
          keyExtractor={(item) => String(item.request_id)}
          contentContainerStyle={{ padding: 20, gap: 12 }}
          renderItem={renderRequest}
          ListEmptyComponent={<Text className="py-xl text-center font-sans text-body-md text-on-surface-variant">{emptyMessage}</Text>}
        />
      ) : (
        <FlatList
          data={people}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={{ padding: 20, gap: 12 }}
          renderItem={renderPerson}
          ListEmptyComponent={<Text className="py-xl text-center font-sans text-body-md text-on-surface-variant">{emptyMessage}</Text>}
        />
      )}
    </View>
  );
}
