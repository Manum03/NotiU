// componente de boton para iniciar sesion con google
// permite autenticar al usuario mediante google y muestra un indicador durante el proceso

import { useMemo } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';

import { useAppTheme } from '../../../core/theme/ThemeProvider';
import type { ThemeColors } from '../../../core/theme/colorUtils';
import { useGoogleLogin } from '../hooks/useGoogleLogin';

type Props = {
  onSuccess: () => void;
  disabled?: boolean;
};

export default function GoogleButton({
  onSuccess,
  disabled = false,
}: Props) {
  const { colors } = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { loading, signIn } = useGoogleLogin(onSuccess);

  return (
    <Pressable
      style={[styles.button, (disabled || loading) && styles.disabled]}
      onPress={signIn}
      disabled={disabled || loading}
      accessibilityRole="button"
      accessibilityLabel="Continuar con Google"
    >
      {loading ? (
        <ActivityIndicator color={colors.primary} />
      ) : (
        <>
          <Text style={styles.icon}>G</Text>
          <Text style={styles.text}>continuar con google</Text>
        </>
      )}
    </Pressable>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    button: {
      width: '100%',
      marginTop: 14,
      paddingVertical: 13,
      borderRadius: 13,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 10,
    },

    disabled: {
      opacity: 0.6,
    },

    icon: {
      fontSize: 18,
      fontWeight: 'bold',
      color: colors.primary,
    },

    text: {
      fontFamily: 'BebasNeue_400Regular',
      fontSize: 20,
      color: colors.text,
    },
  });
}
