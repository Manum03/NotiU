
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Lucide } from '@react-native-vector-icons/lucide';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import type { RootStackParamList } from '../../../navigation/AppNavigator';

type Props = {
  activeScreen: 'Home' | 'Subjects' | 'Tasks' | 'Profile' | 'StudyMethods';
  onHome: () => void;
  onSubjects: () => void;
  onTasks?: () => void;
  onProfile?: () => void;
  onStudyMethods?: () => void;
};

const COLORS = {
  wine: '#800427',
  brightWine: '#AA0330',
  text: '#E9DDD3',
  white: '#FFFFFF',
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

  return (
    <View style={styles.bottomBar}>
      {/* metodos de estudio */}
      <Pressable
        style={[
          styles.navItem,
          activeScreen === 'StudyMethods' && styles.activeNavItem,
        ]}
        onPress={onStudyMethods ?? (() => navigation.navigate('StudyMethods'))}
        accessibilityLabel="Métodos de estudio"
      >
        <Lucide
          name="lightbulb"
          size={24}
          color={activeScreen === 'StudyMethods' ? COLORS.white : COLORS.text}
        />
      </Pressable>

      {/* tareas */}
      <Pressable
        style={[
          styles.navItem,
          activeScreen === 'Tasks' && styles.activeNavItem,
        ]}
        onPress={onTasks}
      >
        <Lucide
          name="notebook-pen"
          size={24}
          color={activeScreen === 'Tasks' ? COLORS.white : COLORS.text}
        />
      </Pressable>

      {/* inicio */}
      <Pressable
        style={[
          styles.navItem,
          activeScreen === 'Home' && styles.activeNavItem,
        ]}
        onPress={onHome}
      >
        <Lucide
          name="house"
          size={26}
          color={activeScreen === 'Home' ? COLORS.white : COLORS.text}
        />
      </Pressable>

      {/* materias */}
      <Pressable
        style={[
          styles.navItem,
          activeScreen === 'Subjects' && styles.activeNavItem,
        ]}
        onPress={onSubjects}
      >
        <Lucide
          name="book-open"
          size={24}
          color={activeScreen === 'Subjects' ? COLORS.white : COLORS.text}
        />
      </Pressable>

      {/* perfil */}
      <Pressable
        style={[
          styles.navItem,
          activeScreen === 'Profile' && styles.activeNavItem,
        ]}
        onPress={onProfile ?? (() => navigation.navigate('Profile'))}
        accessibilityLabel="Mi perfil"
      >
        <Lucide
          name="user-round"
          size={24}
          color={activeScreen === 'Profile' ? COLORS.white : COLORS.text}
        />
      </Pressable>
    </View>
  );
}

// estilos
const styles = StyleSheet.create({
  bottomBar: {
    position: 'absolute',
    bottom: 19,
    left: 20,
    right: 20,
    height: 69,
    borderRadius: 24,
    backgroundColor: COLORS.wine,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    elevation: 10,
    borderWidth: 1,
    borderColor: '#9A1640',
  },
  navItem: {
    width: 48,
    height: 48,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeNavItem: {
    backgroundColor: COLORS.brightWine,
  },
});
