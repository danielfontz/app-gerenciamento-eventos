import React, { useEffect, useState, useCallback } from 'react';
import {
  View, Text, FlatList, StyleSheet, TouchableOpacity,
  Modal, TextInput, ActivityIndicator, Alert, RefreshControl
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../services/api';
import { Evento, StatusEvento } from '../types';

export default function EventosScreen() {
  const [eventos, setEventos] = useState<Evento[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Estado do Modal de Criação
  const [modalVisible, setModalVisible] = useState(false);
  const [titulo, setTitulo] = useState('');
  const [descricao, setDescricao] = useState('');
  const [data, setData] = useState('2026-11-20');
  const [localId, setLocalId] = useState('');
  const [status, setStatus] = useState<StatusEvento>('AGENDADO');

  const carregarEventos = useCallback(async () => {
    try {
      const lista = await api.getList<Evento>('/eventos');
      setEventos(lista);
    } catch (error: any) {
      Alert.alert('Erro ao conectar na API', error.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    carregarEventos();
  }, [carregarEventos]);

  const salvarEvento = async () => {
    if (!titulo.trim()) {
      Alert.alert('Atenção', 'Informe o título/nome do evento.');
      return;
    }
    try {
      const payload: any = {
        titulo: titulo.trim(),
        nome: titulo.trim(), // Envia ambos para compatibilidade com o modelo Java
        descricao: descricao.trim(),
        data,
        dataEvento: data,
        status,
      };

      if (localId.trim()) {
        payload.local = { id: Number(localId) };
        payload.localId = Number(localId);
      }

      await api.post('/eventos', payload);
      setModalVisible(false);
      setTitulo('');
      setDescricao('');
      setLocalId('');
      carregarEventos();
    } catch (error: any) {
      Alert.alert('Erro ao criar evento', error.message);
    }
  };

  const deletarEvento = (id?: number) => {
    if (!id) return;
    Alert.alert('Confirmar exclusão', 'Deseja realmente excluir este evento?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Excluir',
        style: 'destructive',
        onPress: async () => {
          try {
            await api.delete(`/eventos/${id}`);
            carregarEventos();
          } catch (error: any) {
            Alert.alert('Erro ao excluir', error.message);
          }
        },
      },
    ]);
  };

  const getStatusColor = (st?: string) => {
    switch (st) {
      case 'AGENDADO':
      case 'PLANEJADO': return '#3b82f6';
      case 'EM_ANDAMENTO':
      case 'ATIVO': return '#f59e0b';
      case 'CONCLUIDO': return '#10b981';
      case 'CANCELADO': return '#ef4444';
      default: return '#6366f1';
    }
  };

  return (
    <View style={styles.container}>
      {loading ? (
        <ActivityIndicator size="large" color="#6366f1" style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={eventos}
          keyExtractor={(item, idx) => String(item.id ?? idx)}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => { setRefreshing(true); carregarEventos(); }}
              tintColor="#6366f1"
            />
          }
          ListEmptyComponent={
            <Text style={styles.emptyText}>Nenhum evento encontrado.</Text>
          }
          renderItem={({ item }) => {
            // Compatível com 'titulo' ou 'nome' vindo do Spring Boot
            const nomeExibicao = item.titulo || item.nome || `Evento #${item.id}`;
            const dataExibicao = item.data || item.dataEvento || 'Data não definida';
            const nomeLocal = item.local?.nome || item.local?.endereco || 'Local não vinculado';
            const nomePalestrante =
              item.palestrante?.nome ||
              (item.palestrantes && item.palestrantes.length > 0
                ? item.palestrantes.map((p) => p.nome).join(', ')
                : null);

            return (
              <View style={styles.card}>
                <View style={styles.cardHeader}>
                  <Text style={styles.cardTitle}>{nomeExibicao}</Text>
                  <View style={[styles.badge, { backgroundColor: getStatusColor(item.status) }]}>
                    <Text style={styles.badgeText}>{item.status || 'ATIVO'}</Text>
                  </View>
                </View>

                {!!item.descricao && <Text style={styles.cardDesc}>{item.descricao}</Text>}

                {/* Bloco de Informações do Evento (Local e Palestrante) */}
                <View style={styles.detailsBox}>
                  <View style={styles.infoRow}>
                    <Ionicons name="location-outline" size={16} color="#6366f1" />
                    <Text style={styles.detailText}>Local: {nomeLocal}</Text>
                  </View>

                  {!!nomePalestrante && (
                    <View style={styles.infoRow}>
                      <Ionicons name="person-outline" size={16} color="#10b981" />
                      <Text style={styles.detailText}>Palestrante: {nomePalestrante}</Text>
                    </View>
                  )}
                </View>

                <View style={styles.cardFooter}>
                  <View style={styles.infoRow}>
                    <Ionicons name="calendar-outline" size={15} color="#94a3b8" />
                    <Text style={styles.infoText}>{dataExibicao} (ID: {item.id})</Text>
                  </View>
                  <TouchableOpacity onPress={() => deletarEvento(item.id)}>
                    <Ionicons name="trash-outline" size={20} color="#ef4444" />
                  </TouchableOpacity>
                </View>
              </View>
            );
          }}
        />
      )}

      {/* Botão Flutuante (FAB) */}
      <TouchableOpacity style={styles.fab} onPress={() => setModalVisible(true)}>
        <Ionicons name="add" size={28} color="#fff" />
      </TouchableOpacity>

      {/* Modal de Novo Evento */}
      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Novo Evento</Text>

            <TextInput
              style={styles.input}
              placeholder="Título / Nome do Evento"
              placeholderTextColor="#64748b"
              value={titulo}
              onChangeText={setTitulo}
            />
            <TextInput
              style={styles.input}
              placeholder="Descrição"
              placeholderTextColor="#64748b"
              value={descricao}
              onChangeText={setDescricao}
            />
            <TextInput
              style={styles.input}
              placeholder="Data (AAAA-MM-DD)"
              placeholderTextColor="#64748b"
              value={data}
              onChangeText={setData}
            />
            <TextInput
              style={styles.input}
              placeholder="ID do Local (Opcional, ex: 1)"
              placeholderTextColor="#64748b"
              keyboardType="numeric"
              value={localId}
              onChangeText={setLocalId}
            />

            <Text style={styles.label}>Status do Evento:</Text>
            <View style={styles.statusGroup}>
              {(['AGENDADO', 'EM_ANDAMENTO', 'CONCLUIDO', 'CANCELADO'] as StatusEvento[]).map((st) => (
                <TouchableOpacity
                  key={st}
                  style={[styles.statusChip, status === st && styles.statusChipActive]}
                  onPress={() => setStatus(st)}
                >
                  <Text style={styles.statusChipText}>{st}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.modalButtons}>
              <TouchableOpacity style={styles.btnCancel} onPress={() => setModalVisible(false)}>
                <Text style={styles.btnText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.btnSave} onPress={salvarEvento}>
                <Text style={styles.btnText}>Salvar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f172a', padding: 16 },
  emptyText: { color: '#94a3b8', textAlign: 'center', marginTop: 40, fontSize: 16 },
  card: {
    backgroundColor: '#1e293b',
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#334155',
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardTitle: { color: '#f8fafc', fontSize: 18, fontWeight: '700', flex: 1, marginRight: 8 },
  badge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  badgeText: { color: '#fff', fontSize: 10, fontWeight: 'bold' },
  cardDesc: { color: '#cbd5e1', marginTop: 8, fontSize: 14 },
  detailsBox: {
    marginTop: 12,
    padding: 10,
    backgroundColor: '#0f172a',
    borderRadius: 8,
    gap: 6,
  },
  detailText: { color: '#e2e8f0', fontSize: 13 },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#334155',
  },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  infoText: { color: '#94a3b8', fontSize: 13 },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 20,
    backgroundColor: '#6366f1',
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 6,
  },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.65)', justifyContent: 'center', padding: 20 },
  modalContent: { backgroundColor: '#1e293b', borderRadius: 16, padding: 20, borderWidth: 1, borderColor: '#334155' },
  modalTitle: { color: '#f8fafc', fontSize: 20, fontWeight: 'bold', marginBottom: 16 },
  input: {
    backgroundColor: '#0f172a',
    color: '#f8fafc',
    borderRadius: 10,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#334155',
  },
  label: { color: '#cbd5e1', marginBottom: 8, fontSize: 13 },
  statusGroup: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 18 },
  statusChip: { paddingVertical: 6, paddingHorizontal: 10, borderRadius: 8, backgroundColor: '#0f172a', borderWidth: 1, borderColor: '#334155' },
  statusChipActive: { backgroundColor: '#6366f1', borderColor: '#6366f1' },
  statusChipText: { color: '#fff', fontSize: 11, fontWeight: '600' },
  modalButtons: { flexDirection: 'row', justifyContent: 'flex-end', gap: 12 },
  btnCancel: { paddingVertical: 10, paddingHorizontal: 18, borderRadius: 10, backgroundColor: '#475569' },
  btnSave: { paddingVertical: 10, paddingHorizontal: 18, borderRadius: 10, backgroundColor: '#6366f1' },
  btnText: { color: '#fff', fontWeight: 'bold' },
});