import React, { useEffect, useState } from 'react';
import {
  View, Text, FlatList, StyleSheet, TouchableOpacity,
  TextInput, Alert, RefreshControl
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../services/api';
import { Inscricao } from '../types';

export default function InscricoesScreen() {
  const [inscricoes, setInscricoes] = useState<Inscricao[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [eventoId, setEventoId] = useState('');
  const [participanteId, setParticipanteId] = useState('');

  const carregarInscricoes = async () => {
    try {
      const data = await api.getList<Inscricao>('/inscricoes');
      setInscricoes(data);
    } catch (error: any) {
      Alert.alert('Erro', error.message);
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    carregarInscricoes();
  }, []);

  const criarInscricao = async () => {
    if (!eventoId || !participanteId) {
      return Alert.alert('Atenção', 'Informe o ID do Evento e do Participante.');
    }
    try {
      await api.post('/inscricoes', {
        evento: { id: Number(eventoId) },
        participante: { id: Number(participanteId) },
        eventoId: Number(eventoId),
        participanteId: Number(participanteId),
      });
      setEventoId('');
      setParticipanteId('');
      carregarInscricoes();
    } catch (error: any) {
      Alert.alert('Erro ao inscrever', error.message);
    }
  };

  const cancelarInscricao = async (id?: number) => {
    if (!id) return;
    try {
      await api.delete(`/inscricoes/${id}`);
      carregarInscricoes();
    } catch (error: any) {
      Alert.alert('Erro', error.message);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.formCard}>
        <Text style={styles.formTitle}>Nova Inscrição</Text>
        <View style={styles.row}>
          <TextInput
            style={[styles.input, { flex: 1 }]}
            placeholder="ID do Evento"
            placeholderTextColor="#64748b"
            keyboardType="numeric"
            value={eventoId}
            onChangeText={setEventoId}
          />
          <TextInput
            style={[styles.input, { flex: 1 }]}
            placeholder="ID do Participante"
            placeholderTextColor="#64748b"
            keyboardType="numeric"
            value={participanteId}
            onChangeText={setParticipanteId}
          />
        </View>
        <TouchableOpacity style={styles.btn} onPress={criarInscricao}>
          <Text style={styles.btnText}>Confirmar Inscrição</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={inscricoes}
        keyExtractor={(item, idx) => String(item.id ?? idx)}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => { setRefreshing(true); carregarInscricoes(); }}
            tintColor="#6366f1"
          />
        }
        ListEmptyComponent={
          <Text style={styles.emptyText}>Nenhuma inscrição encontrada.</Text>
        }
        renderItem={({ item }) => {
          const nomeEvento =
            item.evento?.titulo ||
            item.evento?.nome ||
            (item as any).tituloEvento ||
            (item as any).nomeEvento ||
            'Evento não informado';

          const nomeParticipante =
            item.participante?.nome ||
            (item as any).nomeParticipante ||
            'Participante não informado';

          const nomeLocal =
            item.evento?.local?.nome ||
            item.evento?.local?.endereco ||
            (item as any).local?.nome ||
            (item as any).nomeLocal ||
            'Local não definido no evento';

          return (
            <View style={styles.card}>
              <View style={{ flex: 1, gap: 5 }}>
                <Text style={styles.cardTitle}>Inscrição #{item.id}</Text>

                <View style={styles.infoRow}>
                  <Ionicons name="person-outline" size={15} color="#10b981" />
                  <Text style={styles.cardSub}>Participante: {nomeParticipante}</Text>
                </View>

                <View style={styles.infoRow}>
                  <Ionicons name="calendar-outline" size={15} color="#6366f1" />
                  <Text style={styles.cardSub}>Evento: {nomeEvento}</Text>
                </View>

                <View style={styles.infoRow}>
                  <Ionicons name="location-outline" size={15} color="#f59e0b" />
                  <Text style={styles.cardSub}>Local: {nomeLocal}</Text>
                </View>
              </View>

              <TouchableOpacity onPress={() => cancelarInscricao(item.id)} style={{ padding: 6 }}>
                <Ionicons name="close-circle-outline" size={24} color="#ef4444" />
              </TouchableOpacity>
            </View>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f172a', padding: 16 },
  emptyText: { color: '#94a3b8', textAlign: 'center', marginTop: 32, fontSize: 15 },
  formCard: { backgroundColor: '#1e293b', padding: 16, borderRadius: 12, marginBottom: 16, borderWidth: 1, borderColor: '#334155' },
  formTitle: { color: '#f8fafc', fontSize: 16, fontWeight: 'bold', marginBottom: 12 },
  row: { flexDirection: 'row', gap: 10, marginBottom: 12 },
  input: { backgroundColor: '#0f172a', color: '#fff', padding: 10, borderRadius: 8, borderWidth: 1, borderColor: '#334155' },
  btn: { backgroundColor: '#6366f1', padding: 12, borderRadius: 8, alignItems: 'center' },
  btnText: { color: '#fff', fontWeight: 'bold' },
  card: {
    backgroundColor: '#1e293b',
    padding: 14,
    borderRadius: 10,
    marginBottom: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#334155',
  },
  cardTitle: { color: '#f8fafc', fontWeight: 'bold', fontSize: 16, marginBottom: 4 },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  cardSub: { color: '#cbd5e1', fontSize: 13 },
});