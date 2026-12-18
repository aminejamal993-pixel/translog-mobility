import React, { useEffect, useRef, useState } from 'react';
import { PanResponder, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { COLORS, RADIUS } from '@/theme/tokens';

interface SignaturePadProps {
  onChange: (svgPath: string) => void;
}

export const SignaturePad: React.FC<SignaturePadProps> = ({ onChange }) => {
  const [strokes, setStrokes] = useState<string[]>([]);
  const [activeStroke, setActiveStroke] = useState<string>('');
  const onChangeRef = useRef(onChange);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  const [panResponder] = useState(() => {
    let currentStroke = '';
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (evt) => {
        const ne = evt.nativeEvent as typeof evt.nativeEvent & { offsetX?: number; offsetY?: number };
        const x = Number.isFinite(ne.locationX) ? ne.locationX : (ne.offsetX ?? 0);
        const y = Number.isFinite(ne.locationY) ? ne.locationY : (ne.offsetY ?? 0);
        currentStroke = `M ${x.toFixed(1)} ${y.toFixed(1)}`;
        setActiveStroke(currentStroke);
      },
      onPanResponderMove: (evt) => {
        const ne = evt.nativeEvent as typeof evt.nativeEvent & { offsetX?: number; offsetY?: number };
        const x = Number.isFinite(ne.locationX) ? ne.locationX : (ne.offsetX ?? 0);
        const y = Number.isFinite(ne.locationY) ? ne.locationY : (ne.offsetY ?? 0);
        currentStroke += ` L ${x.toFixed(1)} ${y.toFixed(1)}`;
        setActiveStroke(currentStroke);
      },
      onPanResponderRelease: () => {
        if (currentStroke) {
          const finished = currentStroke;
          currentStroke = '';
          setStrokes((prev) => {
            const next = [...prev, finished];
            onChangeRef.current(next.join(' '));
            return next;
          });
          setActiveStroke('');
        }
      },
    });
  });

  const handleClear = () => {
    setStrokes([]);
    setActiveStroke('');
    onChange('');
  };

  return (
    <View style={styles.wrapper}>
      <View style={styles.header}>
        <Text style={styles.label}>Signature électronique du destinataire</Text>
        <Pressable onPress={handleClear}>
          <Text style={styles.clearText}>Effacer</Text>
        </Pressable>
      </View>
      <View style={styles.canvas} {...panResponder.panHandlers}>
        <Svg width="100%" height="100%">
          {strokes.map((d, idx) => (
            <Path
              key={idx}
              d={d}
              stroke={COLORS.navy}
              strokeWidth={2.5}
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ))}
          {activeStroke ? (
            <Path
              d={activeStroke}
              stroke={COLORS.primaryLight}
              strokeWidth={2.5}
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ) : null}
        </Svg>
        {strokes.length === 0 && !activeStroke && (
          <Text style={styles.placeholder}>Signez ici avec le doigt</Text>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    gap: 6,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.slate,
  },
  clearText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.danger,
  },
  canvas: {
    height: 120,
    backgroundColor: COLORS.surfaceAlt,
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: COLORS.border,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
  },
  placeholder: {
    position: 'absolute',
    color: COLORS.muted,
    fontSize: 13,
  },
});
