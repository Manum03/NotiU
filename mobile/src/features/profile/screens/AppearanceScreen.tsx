import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  PanResponder,
} from 'react-native';
import { Lucide } from '@react-native-vector-icons/lucide';
import Svg, { Circle, Path } from 'react-native-svg';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import { useAppTheme } from '../../../core/theme/ThemeProvider';
import {
  DEFAULT_BASE_COLOR,
  getThemeColors,
  type ThemeMode,
} from '../../../core/theme/colorUtils';
import type { RootStackParamList } from '../../../navigation/AppNavigator';
import { FONTS } from '../../../core/theme/fonts';

type Props = NativeStackScreenProps<RootStackParamList, 'Appearance'>;

const WHEEL_SIZE = 260;
const SEGMENTS = 90;

function hsvToHex(h: number, s: number, v: number): string {
  const hue = ((h % 360) + 360) % 360;
  const c = v * s;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = v - c;

  let r = 0;
  let g = 0;
  let b = 0;

  if (hue < 60) [r, g, b] = [c, x, 0];
  else if (hue < 120) [r, g, b] = [x, c, 0];
  else if (hue < 180) [r, g, b] = [0, c, x];
  else if (hue < 240) [r, g, b] = [0, x, c];
  else if (hue < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];

  const channel = (value: number) =>
    Math.round((value + m) * 255).toString(16).padStart(2, '0');

  return `#${channel(r)}${channel(g)}${channel(b)}`.toUpperCase();
}

function hexToHue(hex: string): number {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;

  if (delta === 0) return 0;

  let hue = 0;

  if (max === r) hue = 60 * (((g - b) / delta) % 6);
  else if (max === g) hue = 60 * ((b - r) / delta + 2);
  else hue = 60 * ((r - g) / delta + 4);

  return (hue + 360) % 360;
}

function createHueSegments(size: number) {
  const center = size / 2;
  const outerRadius = size * 0.45;
  const innerRadius = size * 0.28;

  return Array.from({ length: SEGMENTS }, (_, index) => {
    const startAngle = (index / SEGMENTS) * Math.PI * 2;
    const endAngle = ((index + 1) / SEGMENTS) * Math.PI * 2;
    const middleHue = ((index + 0.5) / SEGMENTS) * 360;

    const outerStartX = center + Math.cos(startAngle) * outerRadius;
    const outerStartY = center + Math.sin(startAngle) * outerRadius;
    const outerEndX = center + Math.cos(endAngle) * outerRadius;
    const outerEndY = center + Math.sin(endAngle) * outerRadius;

    const innerEndX = center + Math.cos(endAngle) * innerRadius;
    const innerEndY = center + Math.sin(endAngle) * innerRadius;
    const innerStartX = center + Math.cos(startAngle) * innerRadius;
    const innerStartY = center + Math.sin(startAngle) * innerRadius;

    const path = [
      `M ${outerStartX} ${outerStartY}`,
      `A ${outerRadius} ${outerRadius} 0 0 1 ${outerEndX} ${outerEndY}`,
      `L ${innerEndX} ${innerEndY}`,
      `A ${innerRadius} ${innerRadius} 0 0 0 ${innerStartX} ${innerStartY}`,
      'Z',
    ].join(' ');

    return {
      path,
      color: hsvToHex(middleHue, 1, 1),
    };
  });
}

export default function AppearanceScreen({ navigation }: Props) {
  const {
    mode,
    baseColor,
    colors,
    setMode,
    setBaseColor,
  } = useAppTheme();

  const [customizing, setCustomizing] = useState(false);
  const [draftMode, setDraftMode] = useState<ThemeMode>(mode);
  const [draftColor, setDraftColor] = useState(baseColor);
  const [saving, setSaving] = useState(false);

  const [wheelSize, setWheelSize] = useState(WHEEL_SIZE);

  const previewColors = useMemo(
    () => getThemeColors(draftMode, draftColor),
    [draftMode, draftColor],
  );

  const hue = hexToHue(draftColor);

  const wheelSegments = useMemo(
    () => createHueSegments(wheelSize),
    [wheelSize],
  );

  const indicator = useMemo(() => {
    const angle = (hue * Math.PI) / 180;
    const radius = wheelSize * 0.365;

    return {
      x: wheelSize / 2 + Math.cos(angle) * radius,
      y: wheelSize / 2 + Math.sin(angle) * radius,
    };
  }, [hue, wheelSize]);

  const selectFromPosition = (x: number, y: number) => {
    const center = wheelSize / 2;
    const dx = x - center;
    const dy = y - center;
    const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
    const selectedHue = (angle + 360) % 360;

    setDraftColor(hsvToHex(selectedHue, 0.88, 0.86));
  };

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: (event) => {
          selectFromPosition(
            event.nativeEvent.locationX,
            event.nativeEvent.locationY,
          );
        },
        onPanResponderMove: (event) => {
          selectFromPosition(
            event.nativeEvent.locationX,
            event.nativeEvent.locationY,
          );
        },
      }),
    [wheelSize],
  );

  const applyPreset = async (selectedMode: ThemeMode) => {
    setSaving(true);

    try {
      await Promise.all([
        setMode(selectedMode),
        setBaseColor(DEFAULT_BASE_COLOR),
      ]);

      setCustomizing(false);
    } finally {
      setSaving(false);
    }
  };

  const openCustomization = () => {
    setDraftMode(mode);
    setDraftColor(baseColor);
    setCustomizing(true);
  };

  const saveCustomization = async () => {
    setSaving(true);

    try {
      await Promise.all([
        setMode(draftMode),
        setBaseColor(draftColor),
      ]);

      setCustomizing(false);
    } finally {
      setSaving(false);
    }
  };

  const styles = useMemo(
    () =>
      StyleSheet.create({
        container: {
          flex: 1,
          backgroundColor: colors.background,
        },
        content: {
          paddingHorizontal: 22,
          paddingTop: 22,
          paddingBottom: 55,
        },
        backButton: {
          width: 42,
          height: 42,
          borderRadius: 14,
          backgroundColor: colors.surface,
          borderWidth: 1,
          borderColor: colors.border,
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: 22,
        },
        title: {
          color: colors.text,
          fontFamily: FONTS.title,
          fontSize: 31,
          letterSpacing: 0.5,
        },
        subtitle: {
          color: colors.muted,
          fontFamily: FONTS.body,
          fontSize: 13,
          lineHeight: 19,
          marginTop: 5,
          marginBottom: 25,
        },
        section: {
          backgroundColor: colors.surface,
          borderRadius: 20,
          borderWidth: 1,
          borderColor: colors.border,
          padding: 17,
          marginBottom: 17,
        },
        sectionTitle: {
          color: colors.text,
          fontFamily: FONTS.title,
          fontSize: 19,
          marginBottom: 5,
        },
        sectionDescription: {
          color: colors.muted,
          fontFamily: FONTS.body,
          fontSize: 12,
          lineHeight: 18,
          marginBottom: 16,
        },
        modeRow: {
          flexDirection: 'row',
          gap: 10,
        },
        modeOption: {
          flex: 1,
          borderRadius: 15,
          paddingVertical: 15,
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
          borderWidth: 1.5,
        },
        modeLabel: {
          fontFamily: FONTS.medium,
          fontSize: 13,
        },
        selectedLabel: {
          fontFamily: FONTS.bodyBold,
          fontSize: 9,
          letterSpacing: 0.7,
        },
        customizeButton: {
          marginTop: 14,
          borderRadius: 13,
          borderWidth: 1,
          borderColor: colors.primary,
          paddingVertical: 14,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 9,
        },
        customizeButtonText: {
          color: colors.primary,
          fontFamily: FONTS.bodyBold,
          fontSize: 13,
          letterSpacing: 0.5,
        },
        wheelContainer: {
          width: '100%',
          alignItems: 'center',
          justifyContent: 'center',
          paddingVertical: 8,
        },
        wheel: {
          width: WHEEL_SIZE,
          height: WHEEL_SIZE,
          alignItems: 'center',
          justifyContent: 'center',
        },
        colorCode: {
          color: previewColors.text,
          fontFamily: FONTS.medium,
          fontSize: 16,
          letterSpacing: 1,
          textAlign: 'center',
          marginTop: 9,
        },
        colorHint: {
          color: previewColors.muted,
          fontFamily: FONTS.body,
          fontSize: 11,
          textAlign: 'center',
          lineHeight: 17,
          marginTop: 5,
        },
        swatches: {
          flexDirection: 'row',
          gap: 8,
          marginTop: 12,
        },
        swatch: {
          flex: 1,
          height: 39,
          borderRadius: 10,
          borderWidth: 1,
          borderColor: previewColors.border,
        },
        previewCard: {
          backgroundColor: previewColors.surfaceDark,
          borderRadius: 15,
          padding: 15,
          marginTop: 16,
          borderWidth: 1,
          borderColor: previewColors.border,
        },
        previewTitle: {
          color: previewColors.text,
          fontFamily: FONTS.medium,
          fontSize: 14,
          marginBottom: 5,
        },
        previewDescription: {
          color: previewColors.muted,
          fontFamily: FONTS.body,
          fontSize: 11,
          lineHeight: 17,
          marginBottom: 13,
        },
        previewButton: {
          backgroundColor: previewColors.primary,
          borderRadius: 11,
          paddingVertical: 12,
          alignItems: 'center',
        },
        previewButtonText: {
          color: previewColors.white,
          fontFamily: FONTS.medium,
          fontSize: 13,
        },
        saveButton: {
          backgroundColor: previewColors.primary,
          borderRadius: 14,
          paddingVertical: 15,
          alignItems: 'center',
          justifyContent: 'center',
          flexDirection: 'row',
          gap: 9,
          marginTop: 15,
        },
        saveButtonText: {
          color: previewColors.white,
          fontFamily: FONTS.bodyBold,
          fontSize: 13,
          letterSpacing: 0.5,
        },
        cancelButton: {
          paddingVertical: 13,
          alignItems: 'center',
        },
        cancelButtonText: {
          color: colors.muted,
          fontFamily: FONTS.medium,
          fontSize: 12,
        },
        activeMode: {
          borderColor: previewColors.primary,
          borderWidth: 2,
        },
      }),
    [colors, previewColors],
  );

  const isDark = mode === 'dark';
  const palette = [
    previewColors.primary,
    previewColors.primaryDark,
    previewColors.primaryDeep,
    previewColors.surface,
    previewColors.background,
  ];

  return (
    <View style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <Pressable
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Lucide name="arrow-left" size={21} color={colors.text} />
        </Pressable>

        <Text style={styles.title}>APARIENCIA Y TEMA</Text>
        <Text style={styles.subtitle}>
          Elige los colores de tu espacio de estudio y adapta NOTIU a tu gusto.
        </Text>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>APARIENCIA PREDETERMINADA</Text>
          <Text style={styles.sectionDescription}>
            Selecciona una de las paletas originales de NOTIU.
          </Text>

          <View style={styles.modeRow}>
            <Pressable
              style={[
                styles.modeOption,
                {
                  backgroundColor: '#F9D1D7',
                  borderColor: !isDark && baseColor === DEFAULT_BASE_COLOR
                    ? '#800427'
                    : '#D8AEB5',
                },
              ]}
              onPress={() => applyPreset('light')}
              disabled={saving}
            >
              <Lucide name="sun" size={24} color="#800427" />
              <Text style={[styles.modeLabel, { color: '#260A13' }]}>
                Claro
              </Text>
              <View style={{ flexDirection: 'row', gap: 5 }}>
                {['#DB324C', '#800427', '#D8BFBC', '#FCE5E8'].map((color) => (
                  <View
                    key={color}
                    style={{
                      width: 17,
                      height: 17,
                      borderRadius: 9,
                      backgroundColor: color,
                    }}
                  />
                ))}
              </View>
              {!isDark && baseColor === DEFAULT_BASE_COLOR && (
                <Text style={[styles.selectedLabel, { color: '#800427' }]}>
                  SELECCIONADO
                </Text>
              )}
            </Pressable>

            <Pressable
              style={[
                styles.modeOption,
                {
                  backgroundColor: '#10060A',
                  borderColor: isDark && baseColor === DEFAULT_BASE_COLOR
                    ? '#AA0330'
                    : '#572033',
                },
              ]}
              onPress={() => applyPreset('dark')}
              disabled={saving}
            >
              <Lucide name="moon" size={24} color="#E9DDD3" />
              <Text style={[styles.modeLabel, { color: '#E9DDD3' }]}>
                Oscuro
              </Text>
              <View style={{ flexDirection: 'row', gap: 5 }}>
                {['#AA0330', '#800427', '#4E021A', '#2B1115'].map((color) => (
                  <View
                    key={color}
                    style={{
                      width: 17,
                      height: 17,
                      borderRadius: 9,
                      backgroundColor: color,
                    }}
                  />
                ))}
              </View>
              {isDark && baseColor === DEFAULT_BASE_COLOR && (
                <Text style={[styles.selectedLabel, { color: '#E9DDD3' }]}>
                  SELECCIONADO
                </Text>
              )}
            </Pressable>
          </View>

          <Pressable
            style={styles.customizeButton}
            onPress={customizing ? () => setCustomizing(false) : openCustomization}
          >
            <Lucide
              name={customizing ? 'chevron-up' : 'palette'}
              size={18}
              color={colors.primary}
            />
            <Text style={styles.customizeButtonText}>
              {customizing ? 'CERRAR PERSONALIZACIÓN' : 'PERSONALIZAR'}
            </Text>
          </Pressable>
        </View>

        {customizing && (
          <>
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>ELIGE TU MODO</Text>
              <Text style={styles.sectionDescription}>
                Primero selecciona si quieres personalizar la apariencia clara u oscura.
              </Text>

              <View style={styles.modeRow}>
                <Pressable
                  style={[
                    styles.modeOption,
                    {
                      backgroundColor: '#F9D1D7',
                      borderColor: draftMode === 'light'
                        ? previewColors.primary
                        : '#D8AEB5',
                    },
                    draftMode === 'light' && styles.activeMode,
                  ]}
                  onPress={() => setDraftMode('light')}
                >
                  <Lucide name="sun" size={23} color="#800427" />
                  <Text style={[styles.modeLabel, { color: '#260A13' }]}>
                    Claro
                  </Text>
                </Pressable>

                <Pressable
                  style={[
                    styles.modeOption,
                    {
                      backgroundColor: '#10060A',
                      borderColor: draftMode === 'dark'
                        ? previewColors.primary
                        : '#572033',
                    },
                    draftMode === 'dark' && styles.activeMode,
                  ]}
                  onPress={() => setDraftMode('dark')}
                >
                  <Lucide name="moon" size={23} color="#E9DDD3" />
                  <Text style={[styles.modeLabel, { color: '#E9DDD3' }]}>
                    Oscuro
                  </Text>
                </Pressable>
              </View>
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>RUEDA DE COLORES</Text>
              <Text style={styles.sectionDescription}>
                Desliza el selector por todo el círculo para elegir el color principal.
              </Text>

              <View style={styles.wheelContainer}>
                <View
                  style={styles.wheel}
                  onLayout={(event) => {
                    const { width, height } = event.nativeEvent.layout;
                    setWheelSize(Math.min(width, height));
                  }}
                  {...panResponder.panHandlers}
                >
                  <Svg width={wheelSize} height={wheelSize}>
                    {wheelSegments.map((segment, index) => (
                      <Path
                        key={index}
                        d={segment.path}
                        fill={segment.color}
                      />
                    ))}

                    <Circle
                      cx={wheelSize / 2}
                      cy={wheelSize / 2}
                      r={wheelSize * 0.275}
                      fill={previewColors.surface}
                    />

                    <Circle
                      cx={indicator.x}
                      cy={indicator.y}
                      r={12}
                      fill={draftColor}
                      stroke={previewColors.white}
                      strokeWidth={4}
                    />
                  </Svg>
                </View>
              </View>

              <Text style={styles.colorCode}>{draftColor}</Text>
              <Text style={styles.colorHint}>
                Puedes tocar o deslizar en cualquier dirección de la rueda.
              </Text>
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>VISTA PREVIA</Text>
              <Text style={styles.sectionDescription}>
                Así se verá la combinación de colores que estás creando.
              </Text>

              <View style={styles.swatches}>
                {palette.map((color, index) => (
                  <View
                    key={`${color}-${index}`}
                    style={[styles.swatch, { backgroundColor: color }]}
                  />
                ))}
              </View>

              <View style={styles.previewCard}>
                <Text style={styles.previewTitle}>Tu espacio NOTIU</Text>
                <Text style={styles.previewDescription}>
                  Una paleta adaptada a tu modo y al color que elegiste.
                </Text>
                <View style={styles.previewButton}>
                  <Text style={styles.previewButtonText}>Botón de ejemplo</Text>
                </View>
              </View>

              <Pressable
                style={[styles.saveButton, saving && { opacity: 0.6 }]}
                onPress={saveCustomization}
                disabled={saving}
              >
                <Lucide name="save" size={18} color={previewColors.white} />
                <Text style={styles.saveButtonText}>
                  {saving ? 'GUARDANDO...' : 'GUARDAR PERSONALIZACIÓN'}
                </Text>
              </Pressable>

              <Pressable
                style={styles.cancelButton}
                onPress={() => setCustomizing(false)}
                disabled={saving}
              >
                <Text style={styles.cancelButtonText}>Cancelar</Text>
              </Pressable>
            </View>
          </>
        )}
      </ScrollView>
    </View>
  );
}

