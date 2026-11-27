import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Lucide } from "@react-native-vector-icons/lucide";

import { useAppTheme } from "../../core/theme/ThemeProvider";
import { FONTS } from "../../core/theme/fonts";

type IconName = React.ComponentProps<typeof Lucide>["name"];

type Props = {
  title: string;
  subtitle?: string;
  icon: IconName;
  onBack?: () => void;
  right?: React.ReactNode;
};

export default function ScreenHeader({
  title,
  subtitle,
  icon,
  onBack,
  right,
}: Props) {
  const { colors } = useAppTheme();

  return (
    <View style={styles.container}>
      <View style={styles.topRow}>
        {onBack ? (
          <Pressable
            onPress={onBack}
            style={[
              styles.backButton,
              { backgroundColor: colors.surfaceDark },
            ]}
            accessibilityRole="button"
            accessibilityLabel="Volver"
          >
            <Lucide name="arrow-left" size={21} color={colors.text} />
          </Pressable>
        ) : (
          <View style={styles.placeholder} />
        )}
        {right ?? <View style={styles.placeholder} />}
      </View>

      <View
        style={[
          styles.icon,
          { backgroundColor: colors.primaryDeep },
        ]}
      >
        <Lucide name={icon} size={26} color={colors.primary} />
      </View>

      <Text style={[styles.title, { color: colors.text }]}>
        {title}
      </Text>

      {subtitle ? (
        <Text style={[styles.subtitle, { color: colors.muted }]}>
          {subtitle}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    marginBottom: 22,
  },
  topRow: {
    alignSelf: "stretch",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  backButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: "center",
    justifyContent: "center",
  },
  placeholder: {
    width: 42,
    height: 42,
  },
  icon: {
    width: 58,
    height: 58,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  title: {
    fontFamily: FONTS.title,
    fontSize: 34,
    letterSpacing: 1,
    textAlign: "center",
  },
  subtitle: {
    fontFamily: FONTS.body,
    fontSize: 14,
    textAlign: "center",
    lineHeight: 21,
    marginTop: 6,
  },
});
