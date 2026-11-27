import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Lucide } from '@react-native-vector-icons/lucide';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import type { RootStackParamList } from '../../../navigation/AppNavigator';
import { useAppTheme } from '../../../core/theme/ThemeProvider';

type Props = {
  activeScreen: 'Home' | 'Subjects' | 'Tasks' | 'Profile' | 'StudyMethods';
  onHome: () => void;
  onSubjects: () => void;
  onTasks?: () => void;
  onProfile?: () => void;
  onStudyMethods?: () => void;
};

export default function BottomNavigation({
  activeScreen,
  onHome,
  onSubjects,
  onTasks,
  onProfile,
  onStudyMethods,
}: Props) {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { colors } = useAppTheme();
  const isDarkTheme = colors.background.toUpperCase() === '#10060A';
  const barBackground = isDarkTheme ? colors.primaryDark : '#FCE5E8';
  const activeBackground = isDarkTheme ? colors.primary : '#DB324C';
  const iconColor = isDarkTheme ? colors.white : '#800427';
  const activeIconColor = colors.white;

  return (
    <View
      style={[
        styles.bottomBar,
        {
          backgroundColor: barBackground,
          borderColor: isDarkTheme ? colors.primary : '#E8AAB9',
        },
      ]}
    >
      {/* metodos de estudio */}
      <Pressable
        style={[
          styles.navItem,
          activeScreen === 'StudyMethods' && {
            backgroundColor: activeBackground,
          },
        ]}
        onPress={onStudyMethods ?? (() => navigation.navigate('StudyMethods'))}
        accessibilityLabel="Métodos de estudio"
      >
        <Lucide
          name="lightbulb"
          size={24}
          color={activeScreen === 'StudyMethods' ? activeIconColor : iconColor}
        />
      </Pressable>

      {/* tareas */}
      <Pressable
        style={[
          styles.navItem,
          activeScreen === 'Tasks' && {
            backgroundColor: activeBackground,
          },
        ]}
        onPress={onTasks}
      >
        <Lucide
          name="notebook-pen"
          size={24}
          color={activeScreen === 'Tasks' ? activeIconColor : iconColor}
        />
      </Pressable>

      {/* inicio */}
      <Pressable
        style={[
          styles.navItem,
          activeScreen === 'Home' && {
            backgroundColor: activeBackground,
          },
        ]}
        onPress={onHome}
      >
        <Lucide
          name="house"
          size={26}
          color={activeScreen === 'Home' ? activeIconColor : iconColor}
        />
      </Pressable>

      {/* materias */}
      <Pressable
        style={[
          styles.navItem,
          activeScreen === 'Subjects' && {
            backgroundColor: activeBackground,
          },
        ]}
        onPress={onSubjects}
      >
        <Lucide
          name="book-open"
          size={24}
          color={activeScreen === 'Subjects' ? activeIconColor : iconColor}
        />
      </Pressable>

      {/* perfil */}
      <Pressable
        style={[
          styles.navItem,
          activeScreen === 'Profile' && {
            backgroundColor: activeBackground,
          },
        ]}
        onPress={onProfile ?? (() => navigation.navigate('Profile'))}
        accessibilityLabel="Mi perfil"
      >
        <Lucide
          name="user-round"
          size={24}
          color={activeScreen === 'Profile' ? activeIconColor : iconColor}
        />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  bottomBar: {
    position: 'absolute',
    bottom: 19,
    left: 20,
    right: 20,
    height: 69,
    borderRadius: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    elevation: 10,
    borderWidth: 1,
  },
  navItem: {
    width: 48,
    height: 48,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
});



