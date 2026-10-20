import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../services/api';
import { Local, Palestrante, Participante } from '../types';

type AbaRecurso = 'locais' | 'palestrantes' | 'participantes';

// Os três recursos usam os types do front; todos os campos são opcionais.
type Registro = Local & Palestrante & Participante;

type Campo = { key: keyof Registro; placeholder: string; numerico?: boolean };

const ABAS: AbaRecurso[] = ['locais', 'palestrantes', 'participantes'];

const CAMPOS: Record<AbaRecurso, Campo[]> = {
  locais: [
    { key: 'nome', placeholder: 'Nome' },
    { key: 'endereco', placeholder: 'Endereço do Local' },
    { key: 'cidade', placeholder: 'Cidade' },
  ],
  palestrantes: [
    { key: 'nome', placeholder: 'Nome' },
    { key: 'especialidade', placeholder: 'Especialidade / Área' },
    { key: 'email', placeholder: 'E-mail do Palestrante' },
  ],
  participantes: [
    { key: 'nome', placeholder: 'Nome' },
    { key: 'email', placeholder: 'E-mail do Participante' },
    { key: 'telefone', placeholder: 'Telefone do Participante' },
  ],
};

export default function CadastrosScreen() {
  const [aba, setAba] = useState<AbaRecurso>('locais');
  const [itens, setItens] = useState<Registro[]>([]);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState<Record<string, string>>({});

  const carregarDados = useCallback(async () => {
    setLoading(true);
    try {
      setItens(await api.getList<Registro>(`/${aba}`));
    } catch (error: any) {
      Alert.alert('Erro de Conexão', `Não foi possível carregar /${aba}.\nDetalhe: ${error.message}`);
    } finally {
      setLoading(false);
    }
  }, [aba]);

  useEffect(() => {
    setForm({});
    carregarDados();
  }, [carregarDados]);

  const adicionarRegistro = async () => {
    if (!form.nome?.trim()) {
      return Alert.alert('Atenção', 'Preencha o campo Nome.');
    }

    const payload: Partial<Registro> = {};
    CAMPOS[aba].forEach(({ key, numerico }) => {
      const valor = form[key]?.trim();
      if (!valor) return;
      (payload as Record<string, string | number>)[key] = numerico ? Number(valor) : valor;
    });

    try {
      await api.post<Registro>(`/${aba}`, payload);
      setForm({});
      carregarDados();
    } catch (error: any) {
      Alert.alert('Erro ao cadastrar', error.message);
    }
  };

  const removerRegistro = (id?: number) => {
    if (!id) return;
    Alert.alert('Excluir registo', `Deseja remover o item #${id} de ${aba}?`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Excluir',
        style: 'destructive',
        onPress: async () => {
          try {
            await api.delete(`/${aba}/${id}`);
            carregarDados();
          } catch (error: any) {
            Alert.alert('Erro ao remover', error.message);
          }
        },
      },
    ]);
  };

  return (
    <View style={styles.container}>
      {/* Seletor Superior de Abas */}
      <View style={styles.tabs}>
        {ABAS.map((item) => (
          <TouchableOpacity
            key={item}
            style={[styles.tabButton, aba === item && styles.tabActive]}
            onPress={() => setAba(item)}
          >
            <Text style={styles.tabText}>{item.toUpperCase()}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Card de Formulário */}
      <View style={styles.formCard}>
        <Text style={styles.formTitle}>Novo registo em {aba}</Text>

        {CAMPOS[aba].map((campo) => (
          <TextInput
            key={campo.key}
            style={styles.input}
            placeholder={campo.placeholder}
            placeholderTextColor="#64748b"
            keyboardType={campo.numerico ? 'numeric' : 'default'}
            value={form[campo.key] ?? ''}
            onChangeText={(texto) => setForm((atual) => ({ ...atual, [campo.key]: texto }))}
          />
        ))}

        <TouchableOpacity style={styles.addBtn} onPress={adicionarRegistro}>
          <Ionicons name="add-circle-outline" size={20} color="#fff" />
          <Text style={styles.addBtnText}>Guardar em {aba}</Text>
        </TouchableOpacity>
      </View>

      {/* Lista de Registos */}
      {loading ? (
        <ActivityIndicator size="large" color="#6366f1" style={{ marginTop: 24 }} />
      ) : (
        <FlatList
          data={itens}
          keyExtractor={(item, idx) => String(item.id ?? idx)}
          ListEmptyComponent={
            <Text style={styles.emptyText}>Nenhum registo encontrado em {aba}.</Text>
          }
          renderItem={({ item }) => (
            <View style={styles.listItem}>
              <View style={{ flex: 1 }}>
                <Text style={styles.itemTitle}>
                  {item.nome} <Text style={styles.itemId}>#{item.id}</Text>
                </Text>
                <Text style={styles.itemSubtitle}>
                  {[item.endereco, item.cidade].filter(Boolean).join(' - ') ||
                    item.especialidade ||
                    item.email ||
                    'Sem detalhes adicionais'}
                </Text>
                {(item.telefone) && (
                  <Text style={styles.itemExtra}>
                    {`Tel: ${item.telefone}`}
                  </Text>
                )}
              </View>
              <TouchableOpacity onPress={() => removerRegistro(item.id)} style={styles.deleteBtn}>
                <Ionicons name="trash-outline" size={20} color="#ef4444" />
              </TouchableOpacity>
            </View>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f172a', padding: 16 },
  tabs: {
    flexDirection: 'row',
    backgroundColor: '#1e293b',
    borderRadius: 12,
    padding: 4,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#334155',
  },
  tabButton: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 8 },
  tabActive: { backgroundColor: '#6366f1' },
  tabText: { color: '#f8fafc', fontSize: 11, fontWeight: 'bold' },
  formCard: {
    backgroundColor: '#1e293b',
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#334155',
  },
  formTitle: { color: '#f8fafc', fontSize: 15, fontWeight: '700', marginBottom: 12 },
  input: {
    backgroundColor: '#0f172a',
    color: '#fff',
    padding: 12,
    borderRadius: 8,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#334155',
  },
  addBtn: {
    backgroundColor: '#10b981',
    padding: 12,
    borderRadius: 8,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
  },
  addBtnText: { color: '#fff', fontWeight: 'bold', fontSize: 14 },
  emptyText: { color: '#94a3b8', textAlign: 'center', marginTop: 32, fontSize: 15 },
  listItem: {
    backgroundColor: '#1e293b',
    padding: 14,
    borderRadius: 10,
    marginBottom: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#334155',
  },
  itemTitle: { color: '#f8fafc', fontSize: 16, fontWeight: '600' },
  itemId: { color: '#6366f1', fontSize: 13, fontWeight: 'bold' },
  itemSubtitle: { color: '#94a3b8', fontSize: 13, marginTop: 4 },
  itemExtra: { color: '#64748b', fontSize: 12, marginTop: 2 },
  deleteBtn: { padding: 8 },
});