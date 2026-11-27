import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  Modal,
  TextInput,
  ActivityIndicator,
  Alert,
  RefreshControl,
  ScrollView,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Evento, Local, Palestrante, StatusEvento } from '../types';
import {
  colors,
  formatDateBR,
  formatStatusLabel,
  getStatusColors,
  STATUS_EVENTO_LIST,
  todayIsoDate,
} from '../theme/tokens';

export default function EventosScreen() {
  const { isAdmin } = useAuth();

  const [eventos, setEventos] = useState<Evento[]>([]);
  const [locais, setLocais] = useState<Local[]>([]);
  const [palestrantes, setPalestrantes] = useState<Palestrante[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Filtros
  const [busca, setBusca] = useState('');
  const [filtroStatus, setFiltroStatus] = useState<StatusEvento | 'TODOS'>('TODOS');

  // Modal de criação / edição
  const [modalVisible, setModalVisible] = useState(false);
  const [editandoId, setEditandoId] = useState<number | null>(null);
  const [titulo, setTitulo] = useState('');
  const [data, setData] = useState(todayIsoDate());
  const [status, setStatus] = useState<StatusEvento>('PLANEJADO');
  const [localId, setLocalId] = useState<number | null>(null);
  const [palestrantesIds, setPalestrantesIds] = useState<number[]>([]);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const carregarEventos = useCallback(async () => {
    setError(null);
    try {
      const lista = await api.getList<Evento>('/eventos?size=100');
      setEventos(lista);
    } catch (err: any) {
      setError(err?.message || 'Não foi possível carregar os eventos.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  const carregarReferencias = useCallback(async () => {
    try {
      const [locs, pals] = await Promise.all([
        api.getList<Local>('/locais?size=200'),
        api.getList<Palestrante>('/palestrantes?size=200'),
      ]);
      setLocais(locs);
      setPalestrantes(pals);
    } catch {
      // Mantém listas anteriores se falhar
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      carregarEventos();
    }, [carregarEventos])
  );

  const abrirModal = async (evento?: Evento) => {
    setFormError(null);
    if (evento) {
      setEditandoId(evento.id);
      setTitulo(evento.titulo);
      setData(evento.data);
      setStatus(evento.status);
      setLocalId(evento.local?.id ?? null);
      setPalestrantesIds((evento.palestrantes ?? []).map((p) => p.id));
    } else {
      setEditandoId(null);
      setTitulo('');
      setData(todayIsoDate());
      setStatus('PLANEJADO');
      setLocalId(null);
      setPalestrantesIds([]);
    }
    setModalVisible(true);
    await carregarReferencias();
  };

  const togglePalestrante = (id: number) => {
    setPalestrantesIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const salvarEvento = async () => {
    if (!titulo.trim()) {
      setFormError('O título é obrigatório.');
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(data.trim())) {
      setFormError('Informe a data no formato AAAA-MM-DD.');
      return;
    }

    setSaving(true);
    setFormError(null);
    try {
      const payload = {
        titulo: titulo.trim(),
        data: data.trim(),
        status,
        local: localId ? { id: localId } : null,
        palestrantes: palestrantesIds.map((id) => ({ id })),
      };

      if (editandoId) {
        await api.put(`/eventos/${editandoId}`, payload);
      } else {
        await api.post('/eventos', payload);
      }

      setModalVisible(false);
      carregarEventos();
    } catch (err: any) {
      setFormError(err?.message || 'Erro ao salvar evento.');
    } finally {
      setSaving(false);
    }
  };

  const excluirEvento = (evento: Evento) => {
    Alert.alert('Excluir evento?', `Deseja excluir "${evento.titulo}"? Esta ação não pode ser desfeita.`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Excluir',
        style: 'destructive',
        onPress: async () => {
          try {
            await api.delete(`/eventos/${evento.id}`);
            carregarEventos();
          } catch (err: any) {
            Alert.alert('Erro ao excluir', err?.message || 'Não foi possível excluir.');
          }
        },
      },
    ]);
  };

  const eventosFiltrados = eventos.filter((ev) => {
    const matchStatus = filtroStatus === 'TODOS' || ev.status === filtroStatus;
    const termo = busca.trim().toLowerCase();
    const matchBusca =
      !termo ||
      ev.titulo.toLowerCase().includes(termo) ||
      (ev.local?.nome?.toLowerCase().includes(termo) ?? false) ||
      (ev.local?.cidade?.toLowerCase().includes(termo) ?? false);
    return matchStatus && matchBusca;
  });

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.h1}>Eventos</Text>
          <Text style={styles.sub}>Cadastre, edite e consulte eventos.</Text>
        </View>
        <TouchableOpacity style={styles.btnPrimary} onPress={() => abrirModal()} activeOpacity={0.85}>
          <Text style={styles.btnPrimaryText}>Novo evento</Text>
        </TouchableOpacity>
      </View>

      <TextInput
        style={styles.searchInput}
        placeholder="Buscar por título ou local..."
        placeholderTextColor={colors.muted}
        value={busca}
        onChangeText={setBusca}
      />

      <View style={styles.filterWrap}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
        >
        {(['TODOS', ...STATUS_EVENTO_LIST] as const).map((st) => {
          const active = filtroStatus === st;
          return (
            <TouchableOpacity
              key={st}
              style={[styles.filterPill, active && styles.filterPillActive]}
              onPress={() => setFiltroStatus(st)}
            >
              <Text style={[styles.filterPillText, active && styles.filterPillTextActive]}>
                {st === 'TODOS' ? 'Todos' : formatStatusLabel(st)}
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
          data={eventosFiltrados}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={{ paddingBottom: 24 }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                carregarEventos();
              }}
              tintColor={colors.accent}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyCard}>
              <Text style={styles.emptyText}>
                {busca || filtroStatus !== 'TODOS'
                  ? 'Nenhum evento encontrado para esse filtro.'
                  : 'Nenhum evento cadastrado ainda.'}
              </Text>
            </View>
          }
          renderItem={({ item }) => {
            const stColor = getStatusColors(item.status);
            return (
              <View style={styles.card}>
                <View style={styles.cardTop}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.cardTitle}>{item.titulo}</Text>
                    {!!item.resumo && <Text style={styles.cardResumo}>{item.resumo}</Text>}
                  </View>
                  <View style={[styles.badge, { backgroundColor: stColor.bg }]}>
                    <Text style={[styles.badgeText, { color: stColor.text }]}>
                      {formatStatusLabel(item.status)}
                    </Text>
                  </View>
                </View>

                <View style={styles.metaGrid}>
                  <Text style={styles.metaText}>
                    <Text style={styles.metaLabel}>Data: </Text>
                    {formatDateBR(item.data)}
                  </Text>
                  <Text style={styles.metaText}>
                    <Text style={styles.metaLabel}>Local: </Text>
                    {item.local?.nome || '—'}
                  </Text>
                  {typeof item.totalInscricoes === 'number' && (
                    <Text style={styles.metaText}>
                      <Text style={styles.metaLabel}>Inscritos: </Text>
                      {item.totalInscricoes}
                    </Text>
                  )}
                </View>

                {!!item.palestrantes && item.palestrantes.length > 0 && (
                  <View style={styles.chipsWrap}>
                    {item.palestrantes.map((p) => (
                      <View key={p.id} style={styles.chip}>
                        <Text style={styles.chipText}>{p.nome}</Text>
                      </View>
                    ))}
                  </View>
                )}

                <View style={styles.cardActions}>
                  <TouchableOpacity onPress={() => abrirModal(item)} style={styles.actionBtn}>
                    <Text style={styles.actionEdit}>Editar</Text>
                  </TouchableOpacity>
                  {isAdmin && (
                    <TouchableOpacity onPress={() => excluirEvento(item)} style={styles.actionBtn}>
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
                {editandoId ? 'Editar evento' : 'Novo evento'}
              </Text>

              {!!formError && (
                <View style={styles.errBox}>
                  <Text style={styles.errText}>{formError}</Text>
                </View>
              )}

              <Text style={styles.fieldLabel}>Título</Text>
              <TextInput
                style={styles.input}
                placeholder="Ex: Workshop de Spring Boot"
                placeholderTextColor={colors.muted}
                value={titulo}
                onChangeText={setTitulo}
              />

              <Text style={styles.fieldLabel}>Data (AAAA-MM-DD)</Text>
              <TextInput
                style={styles.input}
                placeholder="2027-06-15"
                placeholderTextColor={colors.muted}
                value={data}
                onChangeText={setData}
                autoCapitalize="none"
              />

              <Text style={styles.fieldLabel}>Status</Text>
              <View style={styles.optionsWrap}>
                {STATUS_EVENTO_LIST.map((st) => {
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

              <Text style={styles.fieldLabel}>Local</Text>
              <View style={styles.optionsWrap}>
                <TouchableOpacity
                  style={[styles.optionChip, localId === null && styles.optionChipSelected]}
                  onPress={() => setLocalId(null)}
                >
                  <Text
                    style={[
                      styles.optionChipText,
                      localId === null && styles.optionChipTextSelected,
                    ]}
                  >
                    Nenhum
                  </Text>
                </TouchableOpacity>
                {locais.map((loc) => {
                  const selected = localId === loc.id;
                  return (
                    <TouchableOpacity
                      key={loc.id}
                      style={[styles.optionChip, selected && styles.optionChipSelected]}
                      onPress={() => setLocalId(loc.id)}
                    >
                      <Text
                        style={[
                          styles.optionChipText,
                          selected && styles.optionChipTextSelected,
                        ]}
                      >
                        {loc.nome}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={styles.fieldLabel}>Palestrantes</Text>
              <View style={styles.optionsWrap}>
                {palestrantes.length === 0 ? (
                  <Text style={styles.helperText}>Nenhum palestrante cadastrado.</Text>
                ) : (
                  palestrantes.map((pal) => {
                    const selected = palestrantesIds.includes(pal.id);
                    return (
                      <TouchableOpacity
                        key={pal.id}
                        style={[styles.optionChip, selected && styles.optionChipSelected]}
                        onPress={() => togglePalestrante(pal.id)}
                      >
                        <Text
                          style={[
                            styles.optionChipText,
                            selected && styles.optionChipTextSelected,
                          ]}
                        >
                          {pal.nome}
                        </Text>
                      </TouchableOpacity>
                    );
                  })
                )}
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
                  onPress={salvarEvento}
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
  searchInput: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 14,
    color: colors.ink,
    marginBottom: 10,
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
    gap: 10,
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
  cardResumo: {
    fontSize: 12,
    color: colors.muted,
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
  metaGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  metaText: {
    fontSize: 13,
    color: colors.ink,
  },
  metaLabel: {
    color: colors.muted,
    fontWeight: '500',
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  chip: {
    backgroundColor: colors.accentSoft,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  chipText: {
    fontSize: 12,
    color: colors.accentDark,
    fontWeight: '500',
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
    maxHeight: '88%',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.ink,
    marginBottom: 14,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.ink,
    marginBottom: 5,
    marginTop: 8,
  },
  input: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 8,
    paddingHorizontal: 11,
    paddingVertical: 9,
    fontSize: 14,
    color: colors.ink,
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
