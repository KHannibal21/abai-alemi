import { MaterialIcons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import React from 'react';
import { useColorScheme } from 'react-native';

const lightColors = {
  primary: '#2D5A72',
  background: '#FFFFFF',
  text: '#1A1A1A',
  tabBackground: '#FFFFFF',
  tabInactive: '#666666',
};

const darkColors = {
  primary: '#4A90A4',
  background: '#121212',
  text: '#FFFFFF',
  tabBackground: '#1E1E1E',
  tabInactive: '#B0B0B0',
};

export default function TabLayout() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const colors = isDark ? darkColors : lightColors;

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.tabInactive,
        tabBarStyle: {
          backgroundColor: colors.tabBackground,
          borderTopColor: isDark ? '#333333' : '#E0E0E0',
        },
        headerStyle: {
          backgroundColor: colors.primary,
        },
        headerShown: false,
        headerTintColor: '#FFFFFF',
        headerTitleStyle: {
          fontWeight: 'bold',
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Басты',
          tabBarIcon: ({ color, size }) => (
            <MaterialIcons name="home" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="biography"
        options={{
          title: 'Өмірбаян',
          tabBarIcon: ({ color, size }) => (
            <MaterialIcons name="person" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="quotes"
        options={{
          title: 'Нақыл сөздер',
          tabBarIcon: ({ color, size }) => (
            <MaterialIcons name="format-quote" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="culture"
        options={{
          title: 'Мәдени бренд',
          tabBarIcon: ({ color, size }) => (
            <MaterialIcons name="business" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="ai-chat"
        options={{
          title: 'AI Сұхбат',
          tabBarIcon: ({ color, size }) => (
            <MaterialIcons name="smart-toy" size={size} color={color} />
          ),
        }}
      />
    </Tabs>
  );
}