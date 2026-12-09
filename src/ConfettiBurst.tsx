import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, StyleSheet, useWindowDimensions, View } from 'react-native';

const colors = ['#F6C85C', '#EF798A', '#51AB8C', '#6CA9DB', '#A48AD4', '#F29954'];
const pieces = Array.from({ length: 44 }, (_, i) => ({
  spread: ((i * 37) % 101) / 100 - 0.5,
  lift: 50 + (i * 19) % 120,
  fall: 0.5 + ((i * 23) % 50) / 100,
  turn: (i % 2 ? 1 : -1) * (240 + (i * 31) % 540),
  color: colors[i % colors.length],
  round: i % 4 === 0,
}));

/** A viewport overlay: it stays visible as the next question appears and never captures taps. */
export function ConfettiBurst({ trigger }: { trigger: number }) {
  const { width, height } = useWindowDimensions();
  const lastTrigger = useRef(trigger);
  const progress = useRef(new Animated.Value(0)).current;
  const [visible, setVisible] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(true);

  useEffect(() => {
    let mounted = true;
    void AccessibilityInfo.isReduceMotionEnabled().then(value => { if (mounted) setReduceMotion(value); }).catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    return () => { mounted = false; sub.remove(); };
  }, []);

  useEffect(() => {
    if (reduceMotion) { setVisible(false); return; }
    if (trigger === lastTrigger.current) return;
    lastTrigger.current = trigger;
    if (!trigger || reduceMotion) { setVisible(false); return; }
    let active = true;
    progress.setValue(0);
    setVisible(true);
    const animation = Animated.timing(progress, {
      toValue: 1, duration: 1800, easing: Easing.linear, useNativeDriver: Platform.OS !== 'web',
    });
    animation.start(({ finished }) => { if (active && finished) setVisible(false); });
    return () => { active = false; animation.stop(); };
  }, [trigger, reduceMotion, progress]);

  if (!visible) return null;
  return <View testID="success-confetti" pointerEvents="none" accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={s.overlay}>
    {pieces.map((piece, i) => <Animated.View key={i} style={[
      s.piece,
      { left: width / 2, top: height * 0.22, backgroundColor: piece.color, borderRadius: piece.round ? 8 : 2,
        width: piece.round ? 9 : 7, height: piece.round ? 9 : 14,
        opacity: progress.interpolate({ inputRange: [0, 0.05, 0.75, 1], outputRange: [0, 1, 1, 0] }),
        transform: [
          { translateX: progress.interpolate({ inputRange: [0, 1], outputRange: [0, piece.spread * width * 1.8] }) },
          { translateY: progress.interpolate({ inputRange: [0, 0.28, 1], outputRange: [0, -piece.lift, height * piece.fall] }) },
          { rotate: progress.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${piece.turn}deg`] }) },
        ],
      },
    ]} />)}
  </View>;
}
const s = StyleSheet.create({
  overlay: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, overflow: 'hidden', zIndex: 100 },
  piece: { position: 'absolute' },
});
