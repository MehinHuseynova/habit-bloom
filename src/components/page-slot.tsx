import { useEffect, type ReactNode } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';

export type Role = 'still' | 'leaf' | 'back';

type Props = {
  x: number;
  y: number;
  s: number;
  w: number;
  h: number;
  /** Hinge side: 'L' pages turn around their right edge, the rest around their left edge. */
  side: 'L' | 'R';
  role: Role;
  /** Page-turn angle, 0 (flat, earlier spread) to 180 (turned, later spread). */
  turn: SharedValue<number>;
  dim?: boolean;
  z: number;
  /** Slide to a new spot instead of jumping (used when opening and closing a page). */
  smooth: boolean;
  children: ReactNode;
};

const ease = Easing.bezier(0.3, 0.8, 0.3, 1);

/**
 * Holds one page somewhere on the desk. The outer view places and scales it;
 * the inner view swings it around the spine during a page turn.
 */
export function PageSlot({ x, y, s, w, h, side, role, turn, dim, z, smooth, children }: Props) {
  const px = useSharedValue(x);
  const py = useSharedValue(y);
  const ps = useSharedValue(s);
  const op = useSharedValue(dim ? 0 : 1);

  useEffect(() => {
    const go = (v: number) => (smooth ? withTiming(v, { duration: 450, easing: ease }) : v);
    px.set(go(x));
    py.set(go(y));
    ps.set(go(s));
    op.set(smooth ? withTiming(dim ? 0 : 1, { duration: 350 }) : dim ? 0 : 1);
  }, [x, y, s, dim, smooth, px, py, ps, op]);

  const place = useAnimatedStyle(() => ({
    opacity: op.value,
    transform: [{ translateX: px.value }, { translateY: py.value }, { scale: ps.value }],
  }));

  const swing = useAnimatedStyle(() => {
    const a = role === 'leaf' ? -turn.value : role === 'back' ? 180 - turn.value : 0;
    return { transform: [{ perspective: 2200 }, { rotateY: `${a}deg` }] };
  });

  return (
    <Animated.View pointerEvents={dim ? 'none' : 'box-none'} style={[styles.slot, { width: w, height: h, zIndex: z }, place]}>
      <Animated.View style={[styles.fill, { transformOrigin: side === 'L' ? 'right center' : 'left center' }, swing]}>{children}</Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  slot: { position: 'absolute', left: 0, top: 0, transformOrigin: 'left top' },
  fill: { flex: 1, backfaceVisibility: 'hidden' },
});
