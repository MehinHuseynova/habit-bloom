import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import { Blob, InkPaths } from '@/components/ink';
import { Paper, Staples, type Side } from '@/components/paper';
import { COLORS, MAX_COLORS, MAX_NAME } from '@/lib/notebook';
import { C, F, type Metrics } from '@/lib/theme';
import { vine } from '@/lib/watercolor';

/* ---------- cover ---------- */

export function Cover({ m }: { m: Metrics }) {
  return (
    <View style={[styles.cover, { width: m.sw, height: m.sh }]}>
      <Svg style={StyleSheet.absoluteFill} width={m.sw} height={m.sh}>
        <Defs>
          <RadialGradient id="glow" cx="70%" cy="20%" rx="120%" ry="80%">
            <Stop offset="0" stopColor="#fff0d2" stopOpacity={0.28} />
            <Stop offset="0.6" stopColor="#fff0d2" stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect width={m.sw} height={m.sh} fill="url(#glow)" />
        <Rect width={12} height={m.sh} fill="rgba(0,0,0,0.12)" />
      </Svg>
      <Staples m={m} />
      <View style={styles.label}>
        <Text style={styles.labelTitle}>Year in color</Text>
        <Text style={styles.labelSub}>habit notebook</Text>
      </View>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {COLORS.slice(0, 5).map((c) => (
          <Blob key={c} seed={'cv' + c} color={c} size={26} />
        ))}
      </View>
      <Text style={styles.hint}>Swipe to open →</Text>
    </View>
  );
}

/* ---------- welcome page ---------- */

const STEPS: { title: string; body: string; art: ReactNode }[] = [
  {
    title: 'One page, one habit',
    body: 'Write what you want to track at the top of a page.',
    art: (
      <Svg viewBox="0 0 40 48" width="100%" height="100%">
        <Rect x={2} y={2} width={36} height={44} rx={2} fill="#fbf7ec" stroke="#c9c1ad" />
        <Path d="M8 14V44M14 14V44M20 14V44M26 14V44M32 14V44M2 20H38M2 26H38M2 32H38M2 38H38" stroke="#c9c1ad" strokeWidth={0.6} />
        <Path d="M7 9q3-4 6 0t6 0 6 0 6 0" fill="none" stroke={C.ink} strokeWidth={1.8} strokeLinecap="round" />
      </Svg>
    ),
  },
  {
    title: 'Paint your day',
    body: "Pick a color and tap today's square. Green for good, yellow for so-so, red for rough, or any colors you like.",
    art: (
      <Svg viewBox="0 0 100 100" width="100%" height="100%">
        <InkPaths seed="ilA" color="#3fa34d" />
      </Svg>
    ),
  },
  {
    title: 'Grow a streak',
    body: 'Three days in a row of one color grow a little vine, and a flower blooms on top.',
    art: <StreakArt />,
  },
  {
    title: 'Ink dries',
    body: 'Past days are locked, so every page stays an honest record.',
    art: (
      <Svg viewBox="0 0 100 100" width="100%" height="100%">
        <InkPaths seed="ilL" color="#f2c230" />
        <G fill="none" stroke={C.ink} strokeWidth={5} strokeLinecap="round">
          <Rect x={56} y={60} width={32} height={26} rx={5} fill="#fbf7ec" />
          <Path d="M62 60v-9a10 10 0 0 1 20 0v9" />
        </G>
      </Svg>
    ),
  },
  {
    title: 'Flip through',
    body: 'Swipe to turn pages. Tap a page to open it, and tap “both pages” to step back.',
    art: (
      <Svg viewBox="0 0 60 48" width="100%" height="100%">
        <Rect x={3} y={6} width={26} height={36} rx={2} fill="#fbf7ec" stroke="#c9c1ad" />
        <Rect x={31} y={6} width={26} height={36} rx={2} fill="#fbf7ec" stroke="#c9c1ad" />
        <Path d="M30 6v36" stroke="#8a7f69" />
        <Path d="M48 2q-14-6-22 4M24 2l2 4 4-2" fill="none" stroke={C.ink} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
      </Svg>
    ),
  },
];

function StreakArt() {
  const v = vine('ill', 0, 1, 3, '#e2483d');
  return (
    <Svg viewBox="-0.2 -0.1 1.4 3.2" width="100%" height="100%">
      {[0, 1, 2].map((i) => (
        <G key={i} transform={`translate(0 ${i}) scale(0.01)`}>
          <InkPaths seed={'ilv' + i} color="#e2483d" />
        </G>
      ))}
      <Path d={v.stem} fill="none" stroke={v.color} strokeWidth={0.17} strokeLinecap="round" opacity={0.6} />
      {v.leaves.map((l, i) => (
        <Ellipse key={i} cx={l.cx} cy={l.cy} rx={0.36} ry={0.14} fill={v.color} opacity={0.5} transform={`rotate(${l.rot} ${l.cx} ${l.cy})`} />
      ))}
      <G transform={`translate(${v.flower.x} ${v.flower.y})`}>
        {v.flower.petals.map((r, i) => (
          <Ellipse key={i} cy={-0.38} rx={0.25} ry={0.38} fill={v.color} opacity={0.6} transform={`rotate(${r})`} />
        ))}
        <Circle r={0.16} fill="#fdf6e3" stroke={v.color} strokeWidth={0.07} />
      </G>
    </Svg>
  );
}

export function Welcome({ m, onStart }: { m: Metrics; onStart?: () => void }) {
  const c = m.c;
  const text = Math.max(14, Math.min(18, c * 0.8));
  return (
    <Paper m={m}>
      <View style={{ flex: 1, paddingTop: c, paddingHorizontal: c }}>
        <Text style={{ fontFamily: F.script, fontSize: Math.max(28, Math.min(44, c * 1.75)), lineHeight: Math.max(28, Math.min(44, c * 1.75)) * 1.05, color: C.ink }}>
          Hello, little notebook
        </Text>
        <View style={{ marginTop: c * 0.8, gap: c * 0.7 }}>
          {STEPS.map((s) => (
            <View key={s.title} style={{ flexDirection: 'row', alignItems: 'center', gap: c * 0.5 }}>
              <View style={{ width: c * 2.4, height: c * 2.4 }}>{s.art}</View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: F.script, fontSize: text * 1.35, lineHeight: text * 1.42, color: C.ink }}>{s.title}</Text>
                <Text style={{ fontFamily: F.hand, fontSize: text, lineHeight: text * 1.3, color: C.ink }}>{s.body}</Text>
              </View>
            </View>
          ))}
        </View>
        <View style={{ flex: 1 }} />
        <Button label="Start my first page" onPress={onStart} style={{ alignSelf: 'flex-start', marginBottom: c * 1.5 }} />
      </View>
    </Paper>
  );
}

/* ---------- new page form ---------- */

export function NewPage({
  m,
  side,
  first,
  open,
  onAdd,
}: {
  m: Metrics;
  side: Side;
  first: boolean;
  /** Only an open (zoomed-in) page takes typing. */
  open: boolean;
  onAdd: (name: string, colors: string[]) => void;
}) {
  const [name, setName] = useState('');
  const [colors, setColors] = useState<string[]>(['#3fa34d', '#f2c230', '#e2483d']);
  const [msg, setMsg] = useState('');
  const c = m.c;
  const add = () => {
    const n = name.trim();
    if (!n) return setMsg('Give your habit a name first.');
    onAdd(n.slice(0, MAX_NAME), colors);
    setName('');
    setMsg('');
    setColors(['#3fa34d', '#f2c230', '#e2483d']);
  };
  return (
    <Paper m={m} side={side}>
      <View style={{ paddingTop: c, paddingHorizontal: c }} pointerEvents={open ? 'auto' : 'none'}>
        <Text style={{ fontFamily: F.script, fontSize: Math.max(30, Math.min(40, c * 2)), color: C.ink }}>{first ? 'Your first page' : 'New page'}</Text>
        <Text style={[styles.formLabel, { marginTop: c }]}>What do you want to track?</Text>
        <TextInput
          value={name}
          onChangeText={setName}
          maxLength={MAX_NAME}
          placeholder={first ? 'Slept well' : 'Drank 8 glasses'}
          placeholderTextColor="rgba(111,106,96,0.6)"
          returnKeyType="done"
          onSubmitEditing={add}
          style={styles.input}
        />
        <Text style={[styles.formLabel, { marginTop: c }]}>Pick your colors, up to 5. The first one is already on your brush.</Text>
        <ColorPicker value={colors} onChange={setColors} onMessage={setMsg} size={Math.floor((m.sw - 2 * c - 40) / 6)} />
        <Text style={styles.msg}>{msg}</Text>
        <Button label="Add this page" onPress={add} style={{ alignSelf: 'flex-start', marginTop: c * 0.5 }} />
      </View>
    </Paper>
  );
}

export function BlankPage({ m, side }: { m: Metrics; side: Side }) {
  return <Paper m={m} side={side} />;
}

/* ---------- shared bits ---------- */

export function ColorPicker({ value, onChange, onMessage, size = 42 }: { value: string[]; onChange: (v: string[]) => void; onMessage: (m: string) => void; size?: number }) {
  const toggle = (c: string) => {
    onMessage('');
    if (value.includes(c)) {
      if (value.length > 1) onChange(value.filter((x) => x !== c));
      else onMessage('Keep at least one color.');
    } else if (value.length < MAX_COLORS) onChange([...value, c]);
    else onMessage('Up to 5 colors per page.');
  };
  return (
    <View style={styles.swatches}>
      {COLORS.map((c, i) => {
        const n = value.indexOf(c);
        return (
          <Pressable
            key={c}
            accessibilityRole="button"
            accessibilityLabel={`Color ${i + 1}`}
            accessibilityState={{ selected: n >= 0 }}
            onPress={() => toggle(c)}
            style={[styles.swatch, { width: size, height: size }, n >= 0 && styles.swatchOn]}>
            <Blob seed={'sw' + c} color={c} size={size * 0.72} />
            {n >= 0 && <Text style={styles.swatchNum}>{n + 1}</Text>}
          </Pressable>
        );
      })}
    </View>
  );
}

export function Button({ label, onPress, ghost, danger, style }: { label: string; onPress?: () => void; ghost?: boolean; danger?: boolean; style?: object }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.btn,
        ghost && { backgroundColor: 'transparent' },
        danger && { borderColor: C.red },
        pressed && { opacity: 0.75 },
        style,
      ]}>
      <Text style={[styles.btnText, ghost && { color: C.ink }, danger && { color: C.red }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  cover: {
    backgroundColor: C.kraft,
    borderTopRightRadius: 7,
    borderBottomRightRadius: 7,
    borderTopLeftRadius: 2,
    borderBottomLeftRadius: 2,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 28,
    boxShadow: '2px 1px 0 #8a6a3e, 0 14px 30px rgba(0,0,0,0.4)',
  },
  label: {
    backgroundColor: C.label,
    paddingTop: 20,
    paddingBottom: 16,
    paddingHorizontal: 28,
    borderRadius: 3,
    alignItems: 'center',
    transform: [{ rotate: '-1.5deg' }],
    boxShadow: '0 1px 3px rgba(0,0,0,0.3)',
  },
  labelTitle: { fontFamily: F.script, fontSize: 50, lineHeight: 52, color: C.ink },
  labelSub: { fontFamily: F.hand, fontSize: 17, color: C.pencil, marginTop: 6 },
  hint: { fontFamily: F.hand, fontSize: 19, color: C.kraftInk },
  formLabel: { fontFamily: F.hand, fontSize: 18, color: C.ink, marginBottom: 6 },
  input: { fontFamily: F.script, fontSize: 30, color: C.ink, borderBottomWidth: 2, borderColor: C.ink, paddingVertical: 4, paddingHorizontal: 2 },
  swatches: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  swatch: { borderRadius: 8, backgroundColor: 'rgba(255,255,255,0.35)', alignItems: 'center', justifyContent: 'center' },
  swatchOn: { borderWidth: 2, borderColor: C.ink },
  swatchNum: { position: 'absolute', top: 0, right: 4, fontFamily: F.script, fontSize: 16, color: C.ink },
  msg: { minHeight: 24, color: C.red, fontFamily: F.hand, fontSize: 16, marginTop: 6 },
  btn: {
    minHeight: 48,
    paddingHorizontal: 22,
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: C.ink,
    backgroundColor: C.ink,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 20,
    borderBottomRightRadius: 26,
    borderBottomLeftRadius: 18,
  },
  btnText: { fontFamily: F.hand, fontSize: 20, color: '#f8f3e7' },
});
