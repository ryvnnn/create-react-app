import React from 'react';
import {
  View,
  TouchableOpacity,
  StyleSheet,
  Platform,
  Text,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS, SPACING } from '../constants/theme';

const TAB_ICONS = {
  Home: { focused: 'home', unfocused: 'home-outline', label: 'Home' },
  Explore: { focused: 'compass', unfocused: 'compass-outline', label: 'Explore' },
  Create: { focused: 'add-circle', unfocused: 'add-circle-outline', label: null },
  Feed: { focused: 'heart', unfocused: 'heart-outline', label: 'Feed' },
  Profile: { focused: 'person', unfocused: 'person-outline', label: 'Profile' },
};

export default function TabBar({ state, descriptors, navigation }) {
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[
        styles.container,
        { paddingBottom: Math.max(insets.bottom, 8) },
      ]}
    >
      {state.routes.map((route, index) => {
        const { options } = descriptors[route.key];
        const isFocused = state.index === index;
        const tabInfo = TAB_ICONS[route.name] || {
          focused: 'ellipse',
          unfocused: 'ellipse-outline',
          label: route.name,
        };
        const isCreate = route.name === 'Create';

        const onPress = () => {
          const event = navigation.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });

          if (!isFocused && !event.defaultPrevented) {
            Haptics.impactAsync(
              isCreate
                ? Haptics.ImpactFeedbackStyle.Medium
                : Haptics.ImpactFeedbackStyle.Light
            );
            navigation.navigate(route.name);
          } else if (isFocused && isCreate) {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          }
        };

        if (isCreate) {
          return (
            <TouchableOpacity
              key={route.key}
              onPress={onPress}
              style={styles.createButtonWrapper}
              activeOpacity={0.85}
            >
              <LinearGradient
                colors={[COLORS.accentGradientStart, COLORS.accentGradientEnd]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.createButton}
              >
                <Ionicons name="add" size={30} color={COLORS.white} />
              </LinearGradient>
            </TouchableOpacity>
          );
        }

        return (
          <TouchableOpacity
            key={route.key}
            onPress={onPress}
            style={styles.tabButton}
            activeOpacity={0.7}
          >
            <View style={styles.tabContent}>
              <Ionicons
                name={isFocused ? tabInfo.focused : tabInfo.unfocused}
                size={24}
                color={isFocused ? COLORS.accent : COLORS.textMuted}
              />
              {tabInfo.label && (
                <Text
                  style={[
                    styles.tabLabel,
                    { color: isFocused ? COLORS.accent : COLORS.textMuted },
                  ]}
                >
                  {tabInfo.label}
                </Text>
              )}
            </View>
            {isFocused && <View style={styles.activeIndicator} />}
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    backgroundColor: COLORS.tabBarBackground,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: COLORS.tabBarBorder,
    paddingTop: 8,
    alignItems: 'flex-end',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 20,
  },
  tabButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: 4,
    position: 'relative',
  },
  tabContent: {
    alignItems: 'center',
    gap: 3,
  },
  tabLabel: {
    fontSize: 10,
    fontWeight: '500',
    letterSpacing: 0.2,
  },
  activeIndicator: {
    position: 'absolute',
    top: -8,
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: COLORS.accent,
  },
  createButtonWrapper: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: 6,
    marginTop: -16,
  },
  createButton: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: COLORS.accent,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 12,
    elevation: 8,
  },
});
