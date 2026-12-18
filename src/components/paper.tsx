import { memo, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { C, type Metrics } from '@/lib/theme';

export type Side = 'L' | 'R';

/**
 * A sheet of graph paper. The fold (spine shadow and staples) sits on the left,
 * or on the right for the left-hand page of an open spread.
 */
export function Paper({ m, side = 'R', children }: { m: Metrics; side?: Side; children?: ReactNode }) {
  const left = side === 'L';
  return (
    <View
      style={[
        styles.sheet,
        {
          width: m.sw,
          height: m.sh,
          borderTopLeftRadius: left ? 7 : 2,
          borderBottomLeftRadius: left ? 7 : 2,
          borderTopRightRadius: left ? 2 : 7,
          borderBottomRightRadius: left ? 2 : 7,
          boxShadow: left
            ? '-1px 0 0 #e9e1cd, -3px 1px 0 #ddd3bc, -5px 2px 0 #cfc4ab, 0 14px 30px rgba(0,0,0,0.38)'
            : '1px 0 0 #e9e1cd, 3px 1px 0 #ddd3bc, 5px 2px 0 #cfc4ab, 0 14px 30px rgba(0,0,0,0.38)',
        },
      ]}>
      <Grid m={m} left={left} />
      {!left && <Staples m={m} />}
      {children}
    </View>
  );
}

const Grid = memo(function Grid({ m, left }: { m: Metrics; left: boolean }) {
  let d = '';
  for (let i = 1; i < m.cols; i++) d += `M${i * m.c + 0.5} 0V${m.sh}`;
  for (let j = 1; j < 37; j++) d += `M0 ${j * m.c + 0.5}H${m.sw}`;
  return (
    <Svg style={StyleSheet.absoluteFill} width={m.sw} height={m.sh} pointerEvents="none">
      <Defs>
        <LinearGradient id="spine" x1={left ? '1' : '0'} x2={left ? '0' : '1'} y1="0" y2="0">
          <Stop offset="0" stopColor="#3c280a" stopOpacity={0.22} />
          <Stop offset="0.4" stopColor="#3c280a" stopOpacity={0.05} />
          <Stop offset="1" stopColor="#3c280a" stopOpacity={0} />
        </LinearGradient>
      </Defs>
      <Path d={d} stroke={C.line} strokeWidth={1} />
      <Rect x={left ? m.sw - 24 : 0} y={0} width={24} height={m.sh} fill="url(#spine)" />
    </Svg>
  );
});

export function Staples({ m }: { m: Metrics }) {
  const h = m.c * 2.4;
  return (
    <>
      <View pointerEvents="none" style={[styles.staple, { height: h, top: m.sh * 0.18 }]} />
      <View pointerEvents="none" style={[styles.staple, { height: h, bottom: m.sh * 0.18 }]} />
    </>
  );
}

const styles = StyleSheet.create({
  sheet: { backgroundColor: C.paper, overflow: 'hidden' },
  staple: {
    position: 'absolute',
    left: 3,
    width: 4,
    borderRadius: 2,
    backgroundColor: '#b9bdc2',
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: '#878b90',
    boxShadow: '1px 1px 1px rgba(0,0,0,0.3)',
  },
});
