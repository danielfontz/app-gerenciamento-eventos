import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';

import { AuthProvider, useAuth } from './src/context/AuthContext';
import LoginScreen from './src/screens/LoginScreen';
import InicioScreen from './src/screens/InicioScreen';
import EventosScreen from './src/screens/EventosScreen';
import CadastrosScreen from './src/screens/CadastrosScreen';
import InscricoesScreen from './src/screens/InscricoesScreen';
import { colors } from './src/theme/tokens';

const Tab = createBottomTabNavigator();

const AppTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: colors.bg,
    card: colors.surface,
    text: colors.ink,
    border: colors.line,
    primary: colors.accent,
  },
};

function MainTabs() {
  const { session, signOut } = useAuth();

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerStyle: {
          backgroundColor: colors.sidebar,
          elevation: 0,
          shadowOpacity: 0,
        },
        headerTintColor: '#ffffff',
        headerTitleAlign: 'left',
        headerTitle: () => (
          <View>
            <Text style={styles.brandTitle}>Eventos</Text>
            <Text style={styles.brandSub}>{session?.proprietario || 'painel de gestão'}</Text>
          </View>
        ),
        headerRight: () => (
          <View style={styles.headerRight}>
            <View style={styles.rolePill}>
              <Text style={styles.roleText}>{session?.nivelAcesso || 'USER'}</Text>
            </View>
            <TouchableOpacity
              onPress={() => signOut()}
              style={styles.logoutBtn}
              activeOpacity={0.75}
            >
              <Text style={styles.logoutText}>Sair</Text>
            </TouchableOpacity>
          </View>
        ),
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.line,
          borderTopWidth: 1,
        },
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.muted,
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '500',
        },
        tabBarIcon: ({ color, size }) => {
          let iconName: keyof typeof Ionicons.glyphMap = 'grid-outline';
          if (route.name === 'Início') iconName = 'grid-outline';
          if (route.name === 'Eventos') iconName = 'calendar-outline';
          if (route.name === 'Cadastros') iconName = 'layers-outline';
          if (route.name === 'Inscrições') iconName = 'ticket-outline';
          return <Ionicons name={iconName} size={size - 2} color={color} />;
        },
      })}
    >
      <Tab.Screen name="Início" component={InicioScreen} />
      <Tab.Screen name="Eventos" component={EventosScreen} />
      <Tab.Screen name="Cadastros" component={CadastrosScreen} />
      <Tab.Screen name="Inscrições" component={InscricoesScreen} />
    </Tab.Navigator>
  );
}

function RootNavigator() {
  const { session } = useAuth();

  if (!session) {
    return (
      <>
        <StatusBar style="dark" />
        <LoginScreen />
      </>
    );
  }

  return (
    <NavigationContainer theme={AppTheme}>
      <StatusBar style="light" />
      <MainTabs />
    </NavigationContainer>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <RootNavigator />
      </AuthProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  brandTitle: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: -0.3,
    lineHeight: 20,
  },
  brandSub: {
    color: colors.sidebarMuted,
    fontSize: 11,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginRight: 14,
  },
  rolePill: {
    backgroundColor: 'rgba(255,255,255,0.12)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 99,
  },
  roleText: {
    color: colors.sidebarText,
    fontSize: 11,
    fontWeight: '600',
  },
  logoutBtn: {
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    borderRadius: 6,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  logoutText: {
    color: colors.sidebarText,
    fontSize: 12,
    fontWeight: '500',
  },
});
