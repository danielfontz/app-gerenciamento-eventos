import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  Alert,
  RefreshControl,
  ActivityIndicator,
  Modal,
  ScrollView,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Evento, Inscricao, Participante, StatusInscricao } from '../types';
import {
  colors,
  formatDateTimeBR,
  formatStatusLabel,
  getStatusColors,
  STATUS_INSCRICAO_LIST,
} from '../theme/tokens';

export default function InscricoesScreen() {
  const { isAdmin } = useAuth();

  const [inscricoes, setInscricoes] = useState<Inscricao[]>([]);
  const [eventos, setEventos] = useState<Evento[]>([]);
  const [participantes, setParticipantes] = useState<Participante[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filtroStatus, setFiltroStatus] = useState<StatusInscricao | 'TODAS'>('TODAS');

  // Modal de criação / edição
  const [modalVisible, setModalVisible] = useState(false);
  const [editandoId, setEditandoId] = useState<number | null>(null);
  const [eventoId, setEventoId] = useState<number | null>(null);
  const [participanteId, setParticipanteId] = useState<number | null>(null);
  const [status, setStatus] = useState<StatusInscricao>('ATIVA');
  const [dataInscricaoOriginal, setDataInscricaoOriginal] = useState<string | undefined>(undefined);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const carregarInscricoes = useCallback(async () => {
    setError(null);
    try {
      const lista = await api.getList<Inscricao>('/inscricoes?size=100');
      setInscricoes(lista);
    } catch (err: any) {
      setError(err?.message || 'Não foi possível carregar as inscrições.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  const carregarReferencias = useCallback(async () => {
    try {
      const [evs, parts] = await Promise.all([
        api.getList<Evento>('/eventos?size=200'),
        api.getList<Participante>('/participantes?size=200'),
      ]);
      setEventos(evs);
      setParticipantes(parts);
    } catch {
      // Mantém listas anteriores
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      carregarInscricoes();
    }, [carregarInscricoes])
  );

  const abrirModal = async (inscricao?: Inscricao) => {
    setFormError(null);
    if (inscricao) {
      setEditandoId(inscricao.id);
      setEventoId(inscricao.evento?.id ?? null);
      setParticipanteId(inscricao.participante?.id ?? null);
      setStatus((inscricao.status as StatusInscricao) || 'ATIVA');
      setDataInscricaoOriginal(inscricao.dataInscricao);
    } else {
      setEditandoId(null);
      setEventoId(null);
      setParticipanteId(null);
      setStatus('ATIVA');
      setDataInscricaoOriginal(undefined);
    }
    setModalVisible(true);
    await carregarReferencias();
  };

  const salvarInscricao = async () => {
    if (!eventoId) {
      setFormError('Selecione um evento.');
      return;
    }
    if (!participanteId) {
      setFormError('Selecione um participante.');
      return;
    }

    setSaving(true);
    setFormError(null);
    try {
      const payload: Record<string, unknown> = {
        evento: { id: eventoId },
        participante: { id: participanteId },
        status,
      };
      if (editandoId && dataInscricaoOriginal) {
        payload.dataInscricao = dataInscricaoOriginal;
      }

      if (editandoId) {
        await api.put(`/inscricoes/${editandoId}`, payload);
      } else {
        await api.post('/inscricoes', payload);
      }

      setModalVisible(false);
      carregarInscricoes();
    } catch (err: any) {
      setFormError(err?.message || 'Erro ao salvar inscrição.');
    } finally {
      setSaving(false);
    }
  };

  const excluirInscricao = (item: Inscricao) => {
    Alert.alert('Excluir inscrição?', 'Esta ação não pode ser desfeita.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Excluir',
        style: 'destructive',
        onPress: async () => {
          try {
            await api.delete(`/inscricoes/${item.id}`);
            carregarInscricoes();
          } catch (err: any) {
            Alert.alert('Erro ao excluir', err?.message || 'Não foi possível excluir.');
          }
        },
      },
    ]);
  };

  const filtradas = inscricoes.filter(
    (item) => filtroStatus === 'TODAS' || item.status === filtroStatus
  );

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.h1}>Inscrições</Text>
          <Text style={styles.sub}>Cadastre, edite e consulte inscrições.</Text>
        </View>
        <TouchableOpacity style={styles.btnPrimary} onPress={() => abrirModal()} activeOpacity={0.85}>
          <Text style={styles.btnPrimaryText}>Nova inscrição</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.filterWrap}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
        >
        {(['TODAS', ...STATUS_INSCRICAO_LIST] as const).map((st) => {
          const active = filtroStatus === st;
          return (
            <TouchableOpacity
              key={st}
              style={[styles.filterPill, active && styles.filterPillActive]}
              onPress={() => setFiltroStatus(st)}
            >
              <Text style={[styles.filterPillText, active && styles.filterPillTextActive]}>
                {st === 'TODAS' ? 'Todas' : formatStatusLabel(st)}
              </Text>
            </TouchableOpacity>
          );
        })}
        </ScrollView>
      </View>

      {!!error && (
        <View style={styles.errBox}>
          <Text style={styles.errText}>{error}</Text>
        </View>
      )}

      {loading ? (
        <ActivityIndicator size="large" color={colors.accent} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={filtradas}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={{ paddingBottom: 24 }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                carregarInscricoes();
              }}
              tintColor={colors.accent}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyCard}>
              <Text style={styles.emptyText}>Nenhuma inscrição encontrada.</Text>
            </View>
          }
          renderItem={({ item }) => {
            const stColor = getStatusColors(item.status);
            return (
              <View style={styles.card}>
                <View style={styles.cardTop}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.cardTitle}>
                      {item.evento?.titulo || 'Evento não informado'}
                    </Text>
                    <Text style={styles.participantName}>
                      {item.participante?.nome || 'Participante não informado'}
                    </Text>
                  </View>
                  <View style={[styles.badge, { backgroundColor: stColor.bg }]}>
                    <Text style={[styles.badgeText, { color: stColor.text }]}>
                      {formatStatusLabel(item.status)}
                    </Text>
                  </View>
                </View>

                <View style={styles.metaRow}>
                  <Text style={styles.metaText}>
                    Inscrito em {formatDateTimeBR(item.dataInscricao)}
                  </Text>
                  {!!item.evento?.local?.nome && (
                    <Text style={styles.metaText}>· {item.evento.local.nome}</Text>
                  )}
                </View>

                <View style={styles.cardActions}>
                  <TouchableOpacity onPress={() => abrirModal(item)} style={styles.actionBtn}>
                    <Text style={styles.actionEdit}>Editar</Text>
                  </TouchableOpacity>
                  {isAdmin && (
                    <TouchableOpacity onPress={() => excluirInscricao(item)} style={styles.actionBtn}>
                      <Text style={styles.actionDelete}>Excluir</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            );
          }}
        />
      )}

      <Modal visible={modalVisible} animationType="fade" transparent>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={styles.modalTitle}>
                {editandoId ? 'Editar inscrição' : 'Nova inscrição'}
              </Text>

              {!!formError && (
                <View style={styles.errBox}>
                  <Text style={styles.errText}>{formError}</Text>
                </View>
              )}

              <Text style={styles.fieldLabel}>Evento</Text>
              <View style={styles.optionsWrap}>
                {eventos.length === 0 ? (
                  <Text style={styles.helperText}>Nenhum evento disponível.</Text>
                ) : (
                  eventos.map((ev) => {
                    const selected = eventoId === ev.id;
                    return (
                      <TouchableOpacity
                        key={ev.id}
                        style={[styles.optionChip, selected && styles.optionChipSelected]}
                        onPress={() => setEventoId(ev.id)}
                      >
                        <Text
                          style={[
                            styles.optionChipText,
                            selected && styles.optionChipTextSelected,
                          ]}
                        >
                          {ev.titulo}
                        </Text>
                      </TouchableOpacity>
                    );
                  })
                )}
              </View>

              <Text style={styles.fieldLabel}>Participante</Text>
              <View style={styles.optionsWrap}>
                {participantes.length === 0 ? (
                  <Text style={styles.helperText}>Nenhum participante cadastrado.</Text>
                ) : (
                  participantes.map((part) => {
                    const selected = participanteId === part.id;
                    return (
                      <TouchableOpacity
                        key={part.id}
                        style={[styles.optionChip, selected && styles.optionChipSelected]}
                        onPress={() => setParticipanteId(part.id)}
                      >
                        <Text
                          style={[
                            styles.optionChipText,
                            selected && styles.optionChipTextSelected,
                          ]}
                        >
                          {part.nome}
                        </Text>
                      </TouchableOpacity>
                    );
                  })
                )}
              </View>

              <Text style={styles.fieldLabel}>Status</Text>
              <View style={styles.optionsWrap}>
                {STATUS_INSCRICAO_LIST.map((st) => {
                  const selected = status === st;
                  return (
                    <TouchableOpacity
                      key={st}
                      style={[styles.optionChip, selected && styles.optionChipSelected]}
                      onPress={() => setStatus(st)}
                    >
                      <Text
                        style={[
                          styles.optionChipText,
                          selected && styles.optionChipTextSelected,
                        ]}
                      >
                        {formatStatusLabel(st)}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <View style={styles.modalFoot}>
                <TouchableOpacity
                  style={styles.btnSecondary}
                  onPress={() => setModalVisible(false)}
                  disabled={saving}
                >
                  <Text style={styles.btnSecondaryText}>Cancelar</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.btnPrimary, saving && { opacity: 0.6 }]}
                  onPress={salvarInscricao}
                  disabled={saving}
                >
                  <Text style={styles.btnPrimaryText}>{saving ? 'Salvando...' : 'Salvar'}</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
    marginBottom: 14,
  },
  h1: {
    fontSize: 26,
    fontWeight: '700',
    color: colors.ink,
    letterSpacing: -0.4,
  },
  sub: {
    fontSize: 13,
    color: colors.muted,
    marginTop: 2,
  },
  filterWrap: {
    flexShrink: 0,
    marginBottom: 14,
  },
  filterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 2,
    paddingRight: 8,
  },
  filterPill: {
    height: 36,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 18,
    paddingHorizontal: 14,
  },
  filterPillActive: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  filterPillText: {
    fontSize: 13,
    lineHeight: 16,
    color: colors.muted,
    fontWeight: '500',
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
  filterPillTextActive: {
    color: '#ffffff',
  },
  errBox: {
    backgroundColor: colors.errSoft,
    borderRadius: 8,
    padding: 10,
    marginBottom: 12,
  },
  errText: {
    color: colors.err,
    fontSize: 13,
  },
  emptyCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 10,
    padding: 36,
    alignItems: 'center',
  },
  emptyText: {
    color: colors.muted,
    fontSize: 14,
    textAlign: 'center',
  },
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 10,
    padding: 16,
    marginBottom: 10,
    gap: 8,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 10,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.ink,
  },
  participantName: {
    fontSize: 14,
    color: colors.ink,
    marginTop: 2,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 99,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '600',
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  metaText: {
    fontSize: 12,
    color: colors.muted,
  },
  cardActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 16,
    borderTopWidth: 1,
    borderTopColor: colors.line,
    paddingTop: 10,
  },
  actionBtn: {
    paddingVertical: 2,
    paddingHorizontal: 4,
  },
  actionEdit: {
    color: colors.accent,
    fontSize: 14,
    fontWeight: '600',
  },
  actionDelete: {
    color: colors.err,
    fontSize: 14,
    fontWeight: '600',
  },
  btnPrimary: {
    backgroundColor: colors.accent,
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  btnPrimaryText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },
  btnSecondary: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  btnSecondaryText: {
    color: colors.ink,
    fontSize: 14,
    fontWeight: '500',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(23, 26, 46, 0.6)',
    justifyContent: 'center',
    padding: 18,
  },
  modalCard: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    padding: 20,
    maxHeight: '85%',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.ink,
    marginBottom: 12,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.ink,
    marginBottom: 6,
    marginTop: 10,
  },
  optionsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 4,
  },
  optionChip: {
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  optionChipSelected: {
    backgroundColor: colors.accentSoft,
    borderColor: colors.accent,
  },
  optionChipText: {
    fontSize: 13,
    color: colors.ink,
  },
  optionChipTextSelected: {
    color: colors.accentDark,
    fontWeight: '600',
  },
  helperText: {
    fontSize: 13,
    color: colors.muted,
  },
  modalFoot: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
    marginTop: 18,
  },
});
