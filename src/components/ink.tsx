import { memo } from 'react';
import Svg, { G, Path } from 'react-native-svg';

import { wash } from '@/lib/watercolor';

/** One watercolor blob, drawn into a 100 x 100 box. Place it with a transform. */
export const InkPaths = memo(function InkPaths({ seed, color }: { seed: string; color: string }) {
  const [a, b, c] = wash(seed);
  return (
    <G>
      <Path d={a} fill={color} fillOpacity={0.52} stroke={color} strokeOpacity={0.7} strokeWidth={2.6} strokeLinejoin="round" />
      <Path d={b} fill={color} opacity={0.34} />
      <Path d={c} fill={color} opacity={0.3} />
    </G>
  );
});

/** A free-standing blob, for paint pots, swatches and the cover. */
export function Blob({ seed, color, size }: { seed: string; color: string; size: number }) {
  return (
    <Svg width={size} height={size} viewBox="-3 -3 106 106">
      <InkPaths seed={seed} color={color} />
    </Svg>
  );
}
