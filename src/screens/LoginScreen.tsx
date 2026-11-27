import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../context/AuthContext';
import { colors } from '../theme/tokens';

export default function LoginScreen() {
  const { signIn, sessionNotice, clearNotice } = useAuth();
  const [chave, setChave] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const visibleError = error || sessionNotice;

  const handleSubmit = async () => {
    setError(null);
    clearNotice();
    setSubmitting(true);
    try {
      await signIn(chave);
    } catch (err: any) {
      setError(err?.message || 'Não foi possível validar a chave de API.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={styles.wrap}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.card}>
          <View style={styles.brand}>
            <Text style={styles.brandTitle}>Eventos</Text>
            <Text style={styles.brandSub}>painel de gestão</Text>
          </View>

          {!!visibleError && (
            <View style={styles.errBox}>
              <Text style={styles.errText}>{visibleError}</Text>
            </View>
          )}

          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Chave de API (X-API-Key)</Text>
            <TextInput
              style={styles.input}
              placeholder="Ex: dev-admin-key-2026"
              placeholderTextColor={colors.muted}
              value={chave}
              onChangeText={(text) => {
                setChave(text);
                if (error) setError(null);
                if (sessionNotice) clearNotice();
              }}
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="go"
              onSubmitEditing={handleSubmit}
              editable={!submitting}
            />
          </View>

          <TouchableOpacity
            style={[styles.button, submitting && styles.buttonDisabled]}
            onPress={handleSubmit}
            disabled={submitting}
            activeOpacity={0.85}
          >
            {submitting ? (
              <ActivityIndicator size="small" color="#ffffff" />
            ) : (
              <Text style={styles.buttonText}>Entrar</Text>
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  wrap: {
    flex: 1,
    justifyContent: 'center',
    padding: 24,
  },
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 16,
    padding: 28,
    gap: 18,
    shadowColor: '#14161f',
    shadowOpacity: 0.06,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 10 },
    elevation: 3,
  },
  brand: {
    gap: 2,
  },
  brandTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: colors.ink,
    letterSpacing: -0.6,
  },
  brandSub: {
    fontSize: 13,
    color: colors.muted,
  },
  errBox: {
    backgroundColor: colors.errSoft,
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  errText: {
    color: colors.err,
    fontSize: 13,
    lineHeight: 18,
  },
  fieldGroup: {
    gap: 6,
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.ink,
  },
  input: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 15,
    color: colors.ink,
  },
  button: {
    backgroundColor: colors.accent,
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '600',
  },
});
