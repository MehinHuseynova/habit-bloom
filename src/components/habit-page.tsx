import { memo, useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { GestureDetector, useTapGesture } from 'react-native-gesture-handler';
import Animated, { ZoomIn } from 'react-native-reanimated';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';

import { Blob, InkPaths } from '@/components/ink';
import { Paper, type Side } from '@/components/paper';
import { daysIn, dayKey, MONTHS, streaks, type Habit, type Today } from '@/lib/notebook';
import { C, F, type Metrics } from '@/lib/theme';
import type { Vine } from '@/lib/watercolor';

const clamp = (lo: number, v: number, hi: number) => Math.max(lo, Math.min(hi, v));

type Props = {
  habit: Habit;
  year: number;
  today: Today;
  m: Metrics;
  side: Side;
  /** Open (zoomed in): the squares take taps and the paint tray shows. */
  open: boolean;
  fresh: string | null;
  brush: string | null;
  onPaint: (key: string) => void;
  onBrush: (color: string | null) => void;
};

export const HabitPage = memo(function HabitPage({ habit, year, today, m, side, open, fresh, brush, onPaint, onBrush }: Props) {
  const { c, dw } = m;
  const gx = c + dw * c; // left edge of January
  const gy = 4 * c; // top edge of day 1

  // One tap target over the whole grid; the touch point says which square (works the same on iOS, Android and web).
  const tap = useTapGesture({
    runOnJS: true,
    enabled: open,
    onActivate: (e) => {
      const mo = Math.floor(e.x / c);
      const d = Math.floor(e.y / c) + 1;
      if (!(mo >= 0 && mo <= 11 && d >= 1 && d <= daysIn(year, mo))) return;
      onPaint(dayKey(year, mo, d));
    },
  });

  const freshColor = fresh ? habit.marks[fresh] : undefined;
  const freshPos = fresh ? { mo: +fresh.slice(5, 7) - 1, d: +fresh.slice(8, 10) } : null;

  return (
    <Paper m={m} side={side}>
      <View style={{ height: 2 * c, marginHorizontal: c, justifyContent: 'center' }}>
        <Text
          numberOfLines={2}
          adjustsFontSizeToFit
          minimumFontScale={0.4}
          style={{ fontFamily: F.script, fontSize: clamp(26, c * 1.65, 44), lineHeight: clamp(26, c * 1.65, 44) * 1.05, color: C.ink }}>
          {habit.name}
        </Text>
      </View>

      {MONTHS.map((name, mo) => (
        <View key={name} style={{ position: 'absolute', left: gx + mo * c, top: 2 * c, width: c, height: 2 * c }}>
          <Text
            style={[
              styles.month,
              { fontSize: clamp(12, c * 0.8, 18), left: c * 0.62, width: 2.4 * c, color: year === today.y && mo === today.m ? C.red : C.ink },
            ]}>
            {name}
          </Text>
        </View>
      ))}

      {Array.from({ length: 31 }, (_, i) => (
        <Text
          key={i}
          style={[
            styles.day,
            {
              left: c,
              top: gy + i * c,
              width: dw * c - c * 0.1,
              height: c,
              lineHeight: c,
              fontSize: clamp(12, c * 0.88, 21),
              color: year === today.y && i + 1 === today.d ? C.red : C.pencil,
            },
          ]}>
          {i + 1}
        </Text>
      ))}

      <PageInk habit={habit} year={year} today={today} m={m} skip={fresh} />

      {freshColor && freshPos && (
        <Animated.View
          key={fresh! + freshColor}
          entering={ZoomIn.duration(450)}
          pointerEvents="none"
          style={{ position: 'absolute', left: gx + freshPos.mo * c - c * 0.03, top: gy + (freshPos.d - 1) * c - c * 0.03 }}>
          <Svg width={c * 1.06} height={c * 1.06} viewBox="0 0 100 100">
            <InkPaths seed={habit.id + fresh + freshColor} color={freshColor} />
          </Svg>
        </Animated.View>
      )}

      {open && (
        <>
          <GestureDetector gesture={tap}>
            <View
              accessible
              accessibilityLabel="Calendar squares. Tap today's square to paint it."
              style={{ position: 'absolute', left: gx, top: gy, width: 12 * c, height: 31 * c }}
            />
          </GestureDetector>
          <Tray habit={habit} m={m} brush={brush} onBrush={onBrush} />
        </>
      )}
    </Paper>
  );
});

/** All the paint on a page in one drawing: blobs, crossed-out non-days, today's dashed box and streak vines. */
const PageInk = memo(function PageInk({ habit, year, today, m, skip }: { habit: Habit; year: number; today: Today; m: Metrics; skip: string | null }) {
  const { c, dw, sw, sh } = m;
  const gx = c + dw * c;
  const gy = 4 * c;
  const vines = useMemo(() => streaks(habit, year), [habit, year]);
  return (
    <Svg style={StyleSheet.absoluteFill} width={sw} height={sh} pointerEvents="none">
      {MONTHS.map((_, mo) => {
        // Each month redraws only when its own squares change.
        let sig = '';
        for (let d = 1; d <= daysIn(year, mo); d++) {
          const k = dayKey(year, mo, d);
          sig += (k === skip ? '' : habit.marks[k] ?? '') + ',';
        }
        const tk = today.key.startsWith(dayKey(year, mo, 1).slice(0, 8)) ? today.key : '';
        return <MonthInk key={mo} id={habit.id} year={year} mo={mo} sig={sig} todayKey={tk} c={c} x={gx + mo * c} y={gy} />;
      })}
      <G transform={`translate(${gx} ${gy}) scale(${c})`}>
        {vines.map((v, i) => (
          <VineArt key={i} v={v} />
        ))}
      </G>
    </Svg>
  );
});

const MonthInk = memo(function MonthInk(p: { id: string; year: number; mo: number; sig: string; todayKey: string; c: number; x: number; y: number }) {
  const { c, x } = p;
  const cols = p.sig.split(',');
  const n = daysIn(p.year, p.mo);
  const items: React.ReactNode[] = [];
  for (let d = 1; d <= 31; d++) {
    const y = p.y + (d - 1) * c;
    if (d > n) {
      items.push(<Path key={'x' + d} d={`M${x + 1} ${y + c - 1}L${x + c - 1} ${y + 1}`} stroke="rgba(111,106,96,0.35)" strokeWidth={c * 0.08} />);
      continue;
    }
    const k = dayKey(p.year, p.mo, d);
    const col = cols[d - 1];
    if (col)
      items.push(
        <G key={k} transform={`translate(${x - c * 0.03} ${y - c * 0.03}) scale(${(c * 1.06) / 100})`}>
          <InkPaths seed={p.id + k + col} color={col} />
        </G>,
      );
    if (k === p.todayKey)
      items.push(<Rect key="today" x={x + 1.8} y={y + 1.8} width={c - 3.6} height={c - 3.6} rx={3} fill="none" stroke={C.ink} strokeWidth={1.6} strokeDasharray="4 3" />);
  }
  return <G>{items}</G>;
});

function VineArt({ v }: { v: Vine }) {
  const { flower: fl } = v;
  return (
    <G>
      <Path d={v.stem} fill="none" stroke={v.color} strokeWidth={0.17} strokeLinecap="round" strokeLinejoin="round" opacity={0.6} />
      {v.leaves.map((l, i) => (
        <Ellipse key={i} cx={l.cx} cy={l.cy} rx={0.36} ry={0.14} fill={v.color} opacity={0.5} transform={`rotate(${l.rot} ${l.cx} ${l.cy})`} />
      ))}
      <G transform={`translate(${fl.x} ${fl.y}) scale(${fl.scale})`}>
        {fl.petals.map((r, i) => (
          <Ellipse key={i} cx={0} cy={-0.38} rx={0.25} ry={0.38} fill={v.color} opacity={0.6} transform={`rotate(${r})`} />
        ))}
        <Circle r={0.16} fill="#fdf6e3" stroke={v.color} strokeWidth={0.07} />
      </G>
    </G>
  );
}

/** The paint pots along the bottom of an open page, plus the eraser. */
function Tray({ habit, m, brush, onBrush }: { habit: Habit; m: Metrics; brush: string | null; onBrush: (c: string | null) => void }) {
  const s = m.c * 1.8;
  return (
    <View style={[styles.tray, { left: m.c, right: m.c, height: 2 * m.c }]}>
      {habit.colors.map((col, i) => (
        <Pressable
          key={col}
          accessibilityRole="button"
          accessibilityLabel={`Paint ${i + 1}`}
          accessibilityState={{ selected: brush === col }}
          onPress={() => onBrush(col)}
          style={{ width: s, height: s, alignItems: 'center', justifyContent: 'center' }}>
          <Blob seed={'pan' + col} color={col} size={s * 0.76} />
          {brush === col && <View style={styles.ring} />}
        </Pressable>
      ))}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Eraser"
        accessibilityState={{ selected: brush === null }}
        onPress={() => onBrush(null)}
        style={{ width: s, height: s, alignItems: 'center', justifyContent: 'center' }}>
        <View style={[styles.eraser, { width: s * 0.36, height: s * 0.64 }]}>
          <View style={{ flex: 48, backgroundColor: '#f2a7b5' }} />
          <View style={{ flex: 52, backgroundColor: '#3f6fb8' }} />
        </View>
        {brush === null && <View style={styles.ring} />}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  month: {
    position: 'absolute',
    bottom: 4,
    fontFamily: F.hand,
    transform: [{ rotate: '-80deg' }],
    transformOrigin: 'left bottom',
  },
  day: { position: 'absolute', textAlign: 'center', fontFamily: F.hand },
  tray: { position: 'absolute', bottom: 0, flexDirection: 'row', alignItems: 'center', gap: 2 },
  ring: {
    position: 'absolute',
    top: 1,
    left: 1,
    right: 1,
    bottom: 1,
    borderWidth: 2,
    borderColor: C.ink,
    borderTopLeftRadius: 999,
    borderTopRightRadius: 900,
    borderBottomLeftRadius: 950,
    borderBottomRightRadius: 999,
  },
  eraser: { borderRadius: 3, overflow: 'hidden', transform: [{ rotate: '-24deg' }], boxShadow: '0 1px 1px rgba(0,0,0,0.25)' },
});
