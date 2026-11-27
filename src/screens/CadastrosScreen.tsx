import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
  Modal,
  RefreshControl,
  ScrollView,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Local, Palestrante, Participante } from '../types';
import { colors } from '../theme/tokens';

type AbaRecurso = 'locais' | 'palestrantes' | 'participantes';
type Registro = Partial<Local & Palestrante & Participante> & { id: number; nome: string };

interface CampoConfig {
  key: 'nome' | 'endereco' | 'cidade' | 'email' | 'especialidade' | 'telefone';
  label: string;
  placeholder: string;
  required?: boolean;
  keyboardType?: 'default' | 'email-address' | 'phone-pad';
}

const ABAS: { key: AbaRecurso; label: string; singular: string }[] = [
  { key: 'locais', label: 'Locais', singular: 'local' },
  { key: 'palestrantes', label: 'Palestrantes', singular: 'palestrante' },
  { key: 'participantes', label: 'Participantes', singular: 'participante' },
];

const CAMPOS: Record<AbaRecurso, CampoConfig[]> = {
  locais: [
    { key: 'nome', label: 'Nome', placeholder: 'Ex: Centro de Convenções', required: true },
    { key: 'endereco', label: 'Endereço', placeholder: 'Ex: Av. Paulista, 1000', required: true },
    { key: 'cidade', label: 'Cidade', placeholder: 'Ex: São Paulo', required: true },
  ],
  palestrantes: [
    { key: 'nome', label: 'Nome', placeholder: 'Ex: Ana Silva', required: true },
    {
      key: 'email',
      label: 'E-mail',
      placeholder: 'ana@exemplo.com',
      required: true,
      keyboardType: 'email-address',
    },
    { key: 'especialidade', label: 'Especialidade', placeholder: 'Ex: Spring Boot (opcional)' },
  ],
  participantes: [
    { key: 'nome', label: 'Nome', placeholder: 'Ex: João Souza', required: true },
    {
      key: 'email',
      label: 'E-mail',
      placeholder: 'joao@exemplo.com',
      required: true,
      keyboardType: 'email-address',
    },
    {
      key: 'telefone',
      label: 'Telefone',
      placeholder: '(11) 99999-0000 (opcional)',
      keyboardType: 'phone-pad',
    },
  ],
};

export default function CadastrosScreen() {
  const { isAdmin } = useAuth();
  const [aba, setAba] = useState<AbaRecurso>('locais');
  const [itens, setItens] = useState<Registro[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busca, setBusca] = useState('');

  // Modal de criação / edição
  const [modalVisible, setModalVisible] = useState(false);
  const [editandoId, setEditandoId] = useState<number | null>(null);
  const [form, setForm] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const abaAtual = ABAS.find((a) => a.key === aba)!;

  const carregarDados = useCallback(async (recurso: AbaRecurso) => {
    setError(null);
    try {
      const lista = await api.getList<Registro>(`/${recurso}?size=100`);
      setItens(lista);
    } catch (err: any) {
      setError(err?.message || `Não foi possível carregar ${recurso}.`);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      carregarDados(aba);
    }, [aba, carregarDados])
  );

  const trocarAba = (novaAba: AbaRecurso) => {
    if (novaAba === aba) return;
    setAba(novaAba);
    setBusca('');
    setLoading(true);
    carregarDados(novaAba);
  };

  const abrirModal = (item?: Registro) => {
    setFormError(null);
    if (item) {
      setEditandoId(item.id);
      const nextForm: Record<string, string> = {};
      CAMPOS[aba].forEach(({ key }) => {
        nextForm[key] = item[key] ? String(item[key]) : '';
      });
      setForm(nextForm);
    } else {
      setEditandoId(null);
      setForm({});
    }
    setModalVisible(true);
  };

  const salvarRegistro = async () => {
    for (const campo of CAMPOS[aba]) {
      if (campo.required && !form[campo.key]?.trim()) {
        setFormError(`O campo ${campo.label} é obrigatório.`);
        return;
      }
    }

    const payload: Record<string, string | null> = {};
    CAMPOS[aba].forEach(({ key }) => {
      const val = form[key]?.trim() ?? '';
      payload[key] = val === '' ? null : val;
    });

    setSaving(true);
    setFormError(null);
    try {
      if (editandoId) {
        await api.put(`/${aba}/${editandoId}`, payload);
      } else {
        await api.post(`/${aba}`, payload);
      }
      setModalVisible(false);
      carregarDados(aba);
    } catch (err: any) {
      setFormError(err?.message || 'Erro ao salvar registro.');
    } finally {
      setSaving(false);
    }
  };

  const excluirRegistro = (item: Registro) => {
    Alert.alert(
      `Excluir ${abaAtual.singular}?`,
      `Deseja excluir "${item.nome}"? Esta ação não pode ser desfeita.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: async () => {
            try {
              await api.delete(`/${aba}/${item.id}`);
              carregarDados(aba);
            } catch (err: any) {
              Alert.alert('Erro ao excluir', err?.message || 'Não foi possível excluir.');
            }
          },
        },
      ]
    );
  };

  const itensFiltrados = itens.filter((item) => {
    const termo = busca.trim().toLowerCase();
    if (!termo) return true;
    return [item.nome, item.endereco, item.cidade, item.email, item.especialidade, item.telefone]
      .filter(Boolean)
      .some((v) => String(v).toLowerCase().includes(termo));
  });

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.h1}>{abaAtual.label}</Text>
          <Text style={styles.sub}>Cadastre, edite e consulte {abaAtual.label.toLowerCase()}.</Text>
        </View>
        <TouchableOpacity style={styles.btnPrimary} onPress={() => abrirModal()} activeOpacity={0.85}>
          <Text style={styles.btnPrimaryText}>Novo {abaAtual.singular}</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.tabs}>
        {ABAS.map((item) => {
          const active = aba === item.key;
          return (
            <TouchableOpacity
              key={item.key}
              style={[styles.tabButton, active && styles.tabActive]}
              onPress={() => trocarAba(item.key)}
            >
              <Text style={[styles.tabText, active && styles.tabTextActive]}>{item.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <TextInput
        style={styles.searchInput}
        placeholder={`Buscar em ${abaAtual.label.toLowerCase()}...`}
        placeholderTextColor={colors.muted}
        value={busca}
        onChangeText={setBusca}
      />

      {!!error && (
        <View style={styles.errBox}>
          <Text style={styles.errText}>{error}</Text>
        </View>
      )}

      {loading ? (
        <ActivityIndicator size="large" color={colors.accent} style={{ marginTop: 32 }} />
      ) : (
        <FlatList
          data={itensFiltrados}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={{ paddingBottom: 24 }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                carregarDados(aba);
              }}
              tintColor={colors.accent}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyCard}>
              <Text style={styles.emptyText}>
                {busca
                  ? 'Nenhum registro encontrado para essa busca.'
                  : `Nenhum registro em ${abaAtual.label.toLowerCase()}.`}
              </Text>
            </View>
          }
          renderItem={({ item }) => (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>{item.nome}</Text>

              {aba === 'locais' && (
                <View style={styles.detailsWrap}>
                  <Text style={styles.detailText}>{item.endereco}</Text>
                  <Text style={styles.detailMuted}>{item.cidade}</Text>
                </View>
              )}

              {aba === 'palestrantes' && (
                <View style={styles.detailsWrap}>
                  <Text style={styles.detailText}>{item.email}</Text>
                  {!!item.especialidade && (
                    <Text style={styles.detailMuted}>{item.especialidade}</Text>
                  )}
                </View>
              )}

              {aba === 'participantes' && (
                <View style={styles.detailsWrap}>
                  <Text style={styles.detailText}>{item.email}</Text>
                  {!!item.telefone && <Text style={styles.detailMuted}>{item.telefone}</Text>}
                </View>
              )}

              <View style={styles.cardActions}>
                <TouchableOpacity onPress={() => abrirModal(item)} style={styles.actionBtn}>
                  <Text style={styles.actionEdit}>Editar</Text>
                </TouchableOpacity>
                {isAdmin && (
                  <TouchableOpacity onPress={() => excluirRegistro(item)} style={styles.actionBtn}>
                    <Text style={styles.actionDelete}>Excluir</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          )}
        />
      )}

      <Modal visible={modalVisible} animationType="fade" transparent>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={styles.modalTitle}>
                {editandoId ? `Editar ${abaAtual.singular}` : `Novo ${abaAtual.singular}`}
              </Text>

              {!!formError && (
                <View style={styles.errBox}>
                  <Text style={styles.errText}>{formError}</Text>
                </View>
              )}

              {CAMPOS[aba].map((campo) => (
                <View key={campo.key}>
                  <Text style={styles.fieldLabel}>{campo.label}</Text>
                  <TextInput
                    style={styles.input}
                    placeholder={campo.placeholder}
                    placeholderTextColor={colors.muted}
                    keyboardType={campo.keyboardType ?? 'default'}
                    autoCapitalize={campo.keyboardType === 'email-address' ? 'none' : 'sentences'}
                    value={form[campo.key] ?? ''}
                    onChangeText={(text) => setForm((prev) => ({ ...prev, [campo.key]: text }))}
                  />
                </View>
              ))}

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
                  onPress={salvarRegistro}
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
  tabs: {
    flexDirection: 'row',
    backgroundColor: '#e2e5ed',
    borderRadius: 10,
    padding: 4,
    marginBottom: 12,
    gap: 4,
  },
  tabButton: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 7,
  },
  tabActive: {
    backgroundColor: colors.surface,
    shadowColor: '#14161f',
    shadowOpacity: 0.06,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
  tabText: {
    color: colors.muted,
    fontSize: 13,
    fontWeight: '500',
  },
  tabTextActive: {
    color: colors.ink,
    fontWeight: '600',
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
    marginBottom: 12,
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
    gap: 6,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.ink,
  },
  detailsWrap: {
    gap: 2,
  },
  detailText: {
    fontSize: 14,
    color: colors.ink,
  },
  detailMuted: {
    fontSize: 13,
    color: colors.muted,
  },
  cardActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 16,
    borderTopWidth: 1,
    borderTopColor: colors.line,
    paddingTop: 10,
    marginTop: 6,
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
  modalFoot: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
    marginTop: 18,
  },
});
