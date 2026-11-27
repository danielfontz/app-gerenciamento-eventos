import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  RefreshControl,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { api } from '../services/api';
import { Evento } from '../types';
import {
  colors,
  formatDateBR,
  formatStatusLabel,
  STATUS_EVENTO_LIST,
  todayIsoDate,
} from '../theme/tokens';

interface Totais {
  eventos: number;
  locais: number;
  palestrantes: number;
  participantes: number;
  inscricoes: number;
}

export default function InicioScreen() {
  const navigation = useNavigation<any>();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [totais, setTotais] = useState<Totais>({
    eventos: 0,
    locais: 0,
    palestrantes: 0,
    participantes: 0,
    inscricoes: 0,
  });
  const [eventos, setEventos] = useState<Evento[]>([]);

  const carregar = useCallback(async () => {
    setError(null);
    try {
      const [evPage, locPage, palPage, partPage, insPage] = await Promise.all([
        api.getPage<Evento>('/eventos?size=100'),
        api.getPage('/locais?size=1'),
        api.getPage('/palestrantes?size=1'),
        api.getPage('/participantes?size=1'),
        api.getPage('/inscricoes?size=1'),
      ]);

      setEventos(evPage.items);
      setTotais({
        eventos: evPage.page.totalElements,
        locais: locPage.page.totalElements,
        palestrantes: palPage.page.totalElements,
        participantes: partPage.page.totalElements,
        inscricoes: insPage.page.totalElements,
      });
    } catch (err: any) {
      setError(err?.message || 'Não foi possível carregar o resumo.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      carregar();
    }, [carregar])
  );

  const hoje = todayIsoDate();
  const proximoEvento = [...eventos]
    .filter((e) => e.data >= hoje && e.status !== 'CANCELADO' && e.status !== 'CONCLUIDO')
    .sort((a, b) => a.data.localeCompare(b.data))[0];

  const contagemStatus = STATUS_EVENTO_LIST.map((st) => ({
    status: st,
    count: eventos.filter((e) => e.status === st).length,
  }));
  const maxStatus = Math.max(1, ...contagemStatus.map((c) => c.count));

  const cards = [
    { label: 'Eventos', value: totais.eventos, target: 'Eventos' },
    { label: 'Locais', value: totais.locais, target: 'Cadastros' },
    { label: 'Palestrantes', value: totais.palestrantes, target: 'Cadastros' },
    { label: 'Participantes', value: totais.participantes, target: 'Cadastros' },
    { label: 'Inscrições', value: totais.inscricoes, target: 'Inscrições' },
  ];

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => {
            setRefreshing(true);
            carregar();
          }}
          tintColor={colors.accent}
        />
      }
    >
      <Text style={styles.h1}>Início</Text>
      <Text style={styles.sub}>Visão geral dos seus eventos · API v2.0</Text>

      {!!error && (
        <View style={styles.errBox}>
          <Text style={styles.errText}>Não foi possível falar com a API: {error}</Text>
        </View>
      )}

      {loading ? (
        <ActivityIndicator size="large" color={colors.accent} style={{ marginTop: 40 }} />
      ) : (
        <>
          <View style={styles.statsGrid}>
            {cards.map((card) => (
              <TouchableOpacity
                key={card.label}
                style={styles.statCard}
                onPress={() => navigation.navigate(card.target)}
                activeOpacity={0.75}
              >
                <Text style={styles.statValue}>{card.value}</Text>
                <Text style={styles.statLabel}>{card.label}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {proximoEvento ? (
            <View style={styles.ticket}>
              <View style={[styles.notch, styles.notchLeft]} />
              <View style={[styles.notch, styles.notchRight]} />

              <Text style={styles.ticketKicker}>Próximo evento</Text>
              <Text style={styles.ticketTitle}>{proximoEvento.titulo}</Text>

              <View style={styles.ticketDivider} />

              <View style={styles.ticketFooter}>
                <Text style={styles.ticketMeta}>{formatDateBR(proximoEvento.data)}</Text>
                <Text style={styles.ticketMeta}>
                  {proximoEvento.local?.nome || 'Local a definir'}
                </Text>
              </View>
            </View>
          ) : (
            <View style={styles.panel}>
              <Text style={styles.emptyText}>Nenhum evento futuro cadastrado.</Text>
            </View>
          )}

          <View style={styles.panel}>
            <Text style={styles.panelTitle}>Eventos por status</Text>
            {contagemStatus.map(({ status, count }) => {
              const pct = `${Math.round((count / maxStatus) * 100)}%`;
              return (
                <View key={status} style={styles.statusRow}>
                  <Text style={styles.statusName}>{formatStatusLabel(status)}</Text>
                  <View style={styles.track}>
                    <View style={[styles.trackFill, { width: pct as any }]} />
                  </View>
                  <Text style={styles.statusCount}>{count}</Text>
                </View>
              );
            })}
          </View>
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  content: {
    padding: 16,
    paddingBottom: 32,
  },
  h1: {
    fontSize: 28,
    fontWeight: '700',
    color: colors.ink,
    letterSpacing: -0.5,
  },
  sub: {
    fontSize: 14,
    color: colors.muted,
    marginTop: 2,
    marginBottom: 18,
  },
  errBox: {
    backgroundColor: colors.errSoft,
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
  },
  errText: {
    color: colors.err,
    fontSize: 13,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 16,
  },
  statCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 14,
    minWidth: '30%',
    flexGrow: 1,
  },
  statValue: {
    fontSize: 26,
    fontWeight: '700',
    color: colors.ink,
    letterSpacing: -0.5,
  },
  statLabel: {
    fontSize: 13,
    color: colors.muted,
    marginTop: 2,
  },
  ticket: {
    backgroundColor: colors.accent,
    borderRadius: 10,
    padding: 22,
    marginBottom: 16,
    position: 'relative',
    overflow: 'hidden',
  },
  notch: {
    position: 'absolute',
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.bg,
    bottom: 42,
  },
  notchLeft: {
    left: -12,
  },
  notchRight: {
    right: -12,
  },
  ticketKicker: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 12,
    fontWeight: '500',
  },
  ticketTitle: {
    color: '#ffffff',
    fontSize: 24,
    fontWeight: '700',
    letterSpacing: -0.4,
    marginTop: 4,
    marginBottom: 24,
  },
  ticketDivider: {
    borderTopWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: 'rgba(255,255,255,0.4)',
    marginBottom: 14,
  },
  ticketFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    flexWrap: 'wrap',
  },
  ticketMeta: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '500',
  },
  panel: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 10,
    padding: 18,
    marginBottom: 16,
  },
  panelTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.ink,
    marginBottom: 12,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginVertical: 5,
  },
  statusName: {
    width: 105,
    fontSize: 13,
    color: colors.ink,
  },
  track: {
    flex: 1,
    height: 10,
    backgroundColor: colors.track,
    borderRadius: 4,
    overflow: 'hidden',
  },
  trackFill: {
    height: '100%',
    backgroundColor: colors.accent,
    borderRadius: 4,
  },
  statusCount: {
    width: 24,
    textAlign: 'right',
    fontSize: 13,
    fontWeight: '700',
    color: colors.ink,
  },
  emptyText: {
    textAlign: 'center',
    color: colors.muted,
    fontSize: 14,
    paddingVertical: 14,
  },
});
