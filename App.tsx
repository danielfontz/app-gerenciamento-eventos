import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer, DarkTheme } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';

import EventosScreen from './src/screens/EventosScreen';
import CadastrosScreen from './src/screens/CadastrosScreen';
import InscricoesScreen from './src/screens/InscricoesScreen';

const Tab = createBottomTabNavigator();

export default function App() {
  return (
    <NavigationContainer theme={DarkTheme}>
      <StatusBar style="light" />
      <Tab.Navigator
        screenOptions={({ route }) => ({
          headerStyle: { backgroundColor: '#1e293b' },
          headerTintColor: '#f8fafc',
          tabBarStyle: { backgroundColor: '#1e293b', borderTopColor: '#334155' },
          tabBarActiveTintColor: '#6366f1',
          tabBarInactiveTintColor: '#64748b',
          tabBarIcon: ({ color, size }) => {
            let iconName: keyof typeof Ionicons.glyphMap = 'calendar';
            if (route.name === 'Eventos') iconName = 'calendar-outline';
            if (route.name === 'Cadastros') iconName = 'layers-outline';
            if (route.name === 'Inscrições') iconName = 'ticket-outline';
            return <Ionicons name={iconName} size={size} color={color} />;
          },
        })}
      >
        <Tab.Screen name="Eventos" component={EventosScreen} />
        <Tab.Screen name="Cadastros" component={CadastrosScreen} />
        <Tab.Screen name="Inscrições" component={InscricoesScreen} />
      </Tab.Navigator>
    </NavigationContainer>
  );
}