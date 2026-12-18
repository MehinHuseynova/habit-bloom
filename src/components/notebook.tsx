import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BackHandler, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { Easing, FadeIn, FadeOut, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { EditSheet, Icon } from '@/components/edit-sheet';
import { HabitPage } from '@/components/habit-page';
import { PageSlot, type Role } from '@/components/page-slot';
import { BlankPage, Cover, NewPage, Welcome } from '@/components/pages';
import { loadBook, saveBook, today as getToday, type Book, type Habit } from '@/lib/notebook';
import { C, F, metrics } from '@/lib/theme';

type View_ = string[]; // one page id (cover, welcome) or two (an open spread)
type Spot = 'one' | 'L' | 'R';
type Placed = { id: string; spot: Spot; side: 'L' | 'R'; role: Role; dim?: boolean; z: number };
type Turn = { e: number; l: number; fw: boolean };
type Undo = { id: string; k: string; prev: string | null };

const TOP_BAR = 46;

/** Cover, welcome page, then the habit pages and the "new page" form, two to a spread. */
function viewsOf(book: Book): View_[] {
  const inside = [...book.habits.map((h) => h.id), 'new'];
  if (inside.length % 2) inside.push('blank');
  const v: View_[] = [['cover'], ['welcome']];
  for (let i = 0; i < inside.length; i += 2) v.push([inside[i], inside[i + 1]]);
  return v;
}

export function Notebook() {
  const insets = useSafeAreaInsets();
  const win = useWindowDimensions();
  const [book, setBook] = useState<Book | null>(null);
  const [V, setV] = useState(0);
  const [Z, setZ] = useState<string | null>(null);
  const [turnState, setTurnState] = useState<Turn | null>(null);
  const [smooth, setSmooth] = useState(false);
  const [brushes, setBrushes] = useState<Record<string, string | 'erase'>>({});
  const [undo, setUndo] = useState<Undo[]>([]);
  const [fresh, setFresh] = useState<{ id: string; k: string } | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [editId, setEditId] = useState<string | null>(null);
  const [size, setSize] = useState({ w: win.width, h: win.height - insets.top - insets.bottom - TOP_BAR });
  const [today, setToday] = useState(getToday);
  const turn = useSharedValue(0);
  const turnRef = useRef<Turn | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  /* ---------- data ---------- */
  useEffect(() => {
    loadBook().then((b) => {
      setBook(b);
      setV(b.habits.length ? 2 : 1); // new notebooks open on the welcome page
    });
  }, []);
  useEffect(() => {
    if (book) saveBook(book);
  }, [book]);

  const views = useMemo(() => (book ? viewsOf(book) : []), [book]);
  const habitOf = useCallback((id: string | null) => book?.habits.find((h) => h.id === id) ?? null, [book]);

  /* ---------- geometry ---------- */
  const m = metrics(size.w, size.h);
  const s = Math.min(1, (size.w - 12) / (2 * m.sw), (size.h - 8) / m.sh);
  const spotXY = (spot: Spot): [number, number, number] =>
    spot === 'one'
      ? [(size.w - m.sw) / 2, Math.max(2, (size.h - m.sh) / 2), 1]
      : spot === 'L'
        ? [size.w / 2 - m.sw * s, (size.h - m.sh * s) / 2, s]
        : [size.w / 2, (size.h - m.sh * s) / 2, s];

  /* ---------- what is on the desk right now ---------- */
  const placed: Placed[] = [];
  if (views.length) {
    if (turnState) {
      const E = views[turnState.e];
      const L = views[turnState.l];
      if (L.length === 1) placed.push({ id: L[0], spot: 'one', side: 'R', role: 'still', z: 1 });
      else {
        // the later spread's left page rides on the back of the turning leaf
        placed.push({ id: L[0], spot: 'L', side: 'L', role: E.length === 2 ? 'back' : 'still', z: E.length === 2 ? 3 : 1 });
        placed.push({ id: L[1], spot: 'R', side: 'R', role: 'still', z: 1 });
      }
      if (E.length === 1) placed.push({ id: E[0], spot: 'one', side: 'R', role: 'leaf', z: 3 });
      else {
        placed.push({ id: E[0], spot: 'L', side: 'L', role: 'still', z: 1 });
        placed.push({ id: E[1], spot: 'R', side: 'R', role: 'leaf', z: 3 });
      }
    } else {
      const v = views[Math.min(V, views.length - 1)];
      if (v.length === 1) placed.push({ id: v[0], spot: 'one', side: 'R', role: 'still', z: 1 });
      else
        v.forEach((id, i) => {
          const side = i ? 'R' : 'L';
          placed.push(Z === id ? { id, spot: 'one', side, role: 'still', z: 3 } : { id, spot: side, side, role: 'still', dim: !!Z, z: 1 });
        });
    }
  }

  /* ---------- turning pages ---------- */
  const finishTurn = useCallback((target: number) => {
    const t = turnRef.current;
    turnRef.current = null;
    if (t) setV(target === 180 ? t.l : t.e);
    setTurnState(null);
  }, []);

  const startTurn = useCallback(
    (dir: number) => {
      const t = V + dir;
      if (Z || turnRef.current || t < 0 || t >= views.length) return false;
      const st: Turn = { e: Math.min(V, t), l: Math.max(V, t), fw: dir > 0 };
      turn.set(st.fw ? 0 : 180);
      turnRef.current = st;
      setTurnState(st);
      return true;
    },
    [V, Z, views.length, turn],
  );

  const endTurn = useCallback(
    (done: boolean) => {
      const t = turnRef.current;
      if (!t) return;
      const target = t.fw === done ? 180 : 0;
      turn.set(
        withTiming(target, { duration: 520, easing: Easing.bezier(0.25, 0.75, 0.35, 1) }, () => {
          scheduleOnRN(finishTurn, target);
        }),
      );
    },
    [turn, finishTurn],
  );

  const go = useCallback((d: number) => startTurn(d) && endTurn(true), [startTurn, endTurn]);

  const pan = usePanGesture({
    runOnJS: true,
    enabled: !Z && !editId,
    activeOffsetX: [-12, 12],
    failOffsetY: [-24, 24],
    onActivate: (e) => {
      startTurn(e.translationX < 0 ? 1 : -1);
    },
    onUpdate: (e) => {
      const t = turnRef.current;
      if (!t) return;
      const p = Math.max(0, Math.min(1, (-e.translationX * (t.fw ? 1 : -1)) / (size.w * 0.8)));
      turn.set(t.fw ? 180 * p : 180 * (1 - p));
    },
    onDeactivate: (e) => {
      const t = turnRef.current;
      if (!t) return;
      const p = (-e.translationX * (t.fw ? 1 : -1)) / (size.w * 0.8);
      const v = (-e.velocityX * (t.fw ? 1 : -1)) / 1000;
      endTurn(!e.canceled && (p > 0.3 || (v > 0.45 && p > 0.05)));
    },
  });

  /* ---------- opening a page ---------- */
  const withSmooth = (fn: () => void) => {
    setSmooth(true);
    fn();
    setTimeout(() => setSmooth(false), 480);
  };
  const zoomIn = (id: string) => withSmooth(() => setZ(id));
  const zoomOut = () => Z && withSmooth(() => setZ(null));
  const openPage = (b: Book, id: string) => {
    setV(viewsOf(b).findIndex((v) => v.includes(id)));
    setZ(id);
  };

  /* ---------- painting ---------- */
  const toast = (msg: string) => {
    setToastMsg(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToastMsg(null), 1600);
  };

  const brushFor = (h: Habit) => {
    const b = brushes[h.id];
    if (b === 'erase') return null;
    return b && h.colors.includes(b) ? b : h.colors[0];
  };

  const setMark = (id: string, k: string, color: string | null) =>
    setBook((b) =>
      b && {
        ...b,
        habits: b.habits.map((h) => {
          if (h.id !== id) return h;
          const marks = { ...h.marks };
          if (color) marks[k] = color;
          else delete marks[k];
          return { ...h, marks };
        }),
      },
    );

  const paint = (h: Habit, k: string) => {
    const t = getToday();
    if (t.key !== today.key) setToday(t);
    if (k < t.key) return toast('Past days are locked');
    const prev = h.marks[k] ?? null;
    let next = brushFor(h);
    if (next === prev) next = null; // painting the same color again lifts it off
    if (next === prev) return;
    setMark(h.id, k, next);
    setFresh(next ? { id: h.id, k } : null);
    setUndo((u) => [...u.slice(-199), { id: h.id, k, prev }]);
  };

  const doUndo = () => {
    const u = undo[undo.length - 1];
    if (!u || !book) return;
    if (u.k < getToday().key) {
      setUndo((list) => list.filter((x) => x.k >= getToday().key));
      return toast('Past days are locked');
    }
    setUndo((list) => list.slice(0, -1));
    setMark(u.id, u.k, u.prev);
    setFresh(u.prev ? { id: u.id, k: u.k } : null);
    if (Z !== u.id) openPage(book, u.id);
  };

  /* ---------- pages ---------- */
  const addHabit = (name: string, colors: string[]) => {
    if (!book) return;
    const h: Habit = { id: 'h' + book.next, name, colors, marks: {} };
    const nb = { ...book, next: book.next + 1, habits: [...book.habits, h] };
    setBook(nb);
    openPage(nb, h.id);
  };

  const editing = habitOf(editId);
  const saveEdit = (name: string, colors: string[]) => {
    setBook((b) => b && { ...b, habits: b.habits.map((h) => (h.id === editId ? { ...h, name, colors } : h)) });
    setEditId(null);
  };
  const deletePage = () => {
    if (!book) return;
    const nb = { ...book, habits: book.habits.filter((h) => h.id !== editId) };
    setUndo((u) => u.filter((x) => x.id !== editId));
    setEditId(null);
    setZ(null);
    setBook(nb);
    setV((v) => Math.min(v, viewsOf(nb).length - 1));
  };

  /* ---------- Android back button ---------- */
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (editId) return setEditId(null), true;
      if (Z) return zoomOut(), true;
      if (V > 0) return go(-1), true;
      return false;
    });
    return () => sub.remove();
  });

  if (!book) return <View style={styles.desk} />;

  const zHabit = habitOf(Z);
  const renderPage = (p: Placed) => {
    const open = Z === p.id;
    switch (p.id) {
      case 'cover':
        return <Cover m={m} />;
      case 'welcome':
        return <Welcome m={m} onStart={() => go(1)} />;
      case 'blank':
        return <BlankPage m={m} side={p.side} />;
      case 'new':
        return <NewPage m={m} side={p.side} first={!book.habits.length} open={open} onAdd={addHabit} />;
      default: {
        const h = habitOf(p.id);
        if (!h) return null;
        return (
          <HabitPage
            habit={h}
            year={book.year}
            today={today}
            m={m}
            side={p.side}
            open={open}
            fresh={fresh?.id === h.id ? fresh.k : null}
            brush={brushFor(h)}
            onPaint={(k) => paint(h, k)}
            onBrush={(c) => setBrushes((b) => ({ ...b, [h.id]: c ?? 'erase' }))}
          />
        );
      }
    }
  };

  const spread = !Z && !turnState;
  const nTotal = views.length;

  return (
    <View style={[styles.desk, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      <View style={[styles.top, { paddingHorizontal: Math.max(8, (size.w - m.sw) / 2) }]}>
        {Z ? (
          <Pressable onPress={zoomOut} hitSlop={8} accessibilityRole="button" style={styles.topBtn}>
            <Text style={styles.backText}>‹ both pages</Text>
          </Pressable>
        ) : (
          <View style={styles.row}>
            <TopIcon label="Previous year" onPress={() => setBook({ ...book, year: book.year - 1 })}>
              <Text style={styles.yearArrow}>‹</Text>
            </TopIcon>
            <Text style={styles.year}>{book.year}</Text>
            <TopIcon label="Next year" onPress={() => setBook({ ...book, year: book.year + 1 })}>
              <Text style={styles.yearArrow}>›</Text>
            </TopIcon>
          </View>
        )}
        {zHabit ? (
          <View style={styles.row}>
            <TopIcon label="Undo" disabled={!undo.length} onPress={doUndo}>
              <Icon name="undo" />
            </TopIcon>
            <TopIcon label="Edit page" onPress={() => setEditId(zHabit.id)}>
              <Icon name="edit" />
            </TopIcon>
          </View>
        ) : !Z ? (
          <View style={styles.row}>
            <TopIcon label="Previous page" disabled={V === 0} onPress={() => go(-1)}>
              <Icon name="prev" />
            </TopIcon>
            <TopIcon label="Next page" disabled={V === nTotal - 1} onPress={() => go(1)}>
              <Icon name="next" />
            </TopIcon>
          </View>
        ) : null}
      </View>

      <GestureDetector gesture={pan}>
        <View
          style={styles.book}
          onLayout={(e) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
          {/* tapping the desk around an open page closes it */}
          <Pressable style={StyleSheet.absoluteFill} onPress={zoomOut} accessible={false} />
          {placed.map((p) => {
            const [x, y, sc] = spotXY(p.spot);
            const canOpen = spread && placed.length === 2 && p.id !== 'blank';
            return (
              <PageSlot
                key={p.id}
                x={x}
                y={y}
                s={sc}
                w={m.sw}
                h={m.sh}
                side={p.side}
                role={p.role}
                turn={turn}
                dim={p.dim}
                z={p.z}
                smooth={smooth}>
                <View pointerEvents={canOpen ? 'none' : 'box-none'}>{renderPage(p)}</View>
                {canOpen && (
                  <Pressable
                    style={StyleSheet.absoluteFill}
                    onPress={() => zoomIn(p.id)}
                    accessibilityRole="button"
                    accessibilityLabel="Open this page"
                  />
                )}
              </PageSlot>
            );
          })}
        </View>
      </GestureDetector>

      {toastMsg && (
        <Animated.View entering={FadeIn.duration(150)} exiting={FadeOut.duration(200)} style={[styles.toast, { bottom: Math.max(18, insets.bottom + 8) }]} pointerEvents="none">
          <Text style={styles.toastText}>{toastMsg}</Text>
        </Animated.View>
      )}

      <EditSheet habit={editing} onClose={() => setEditId(null)} onSave={saveEdit} onDelete={deletePage} />
    </View>
  );
}

function TopIcon({ label, onPress, disabled, children }: { label: string; onPress: () => void; disabled?: boolean; children: React.ReactNode }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.icon, disabled && { opacity: 0.3 }, pressed && { opacity: 0.6 }]}>
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  desk: { flex: 1, backgroundColor: C.desk },
  top: { height: TOP_BAR, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  icon: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  year: { fontFamily: F.script, fontSize: 28, color: C.deskText },
  yearArrow: { fontSize: 28, lineHeight: 30, color: C.deskText },
  topBtn: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 8 },
  backText: { fontFamily: F.hand, fontSize: 18, color: C.deskText, textDecorationLine: 'underline', textDecorationStyle: 'dotted' },
  book: { flex: 1, overflow: 'hidden' },
  toast: {
    position: 'absolute',
    alignSelf: 'center',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 18,
    backgroundColor: C.label,
    boxShadow: '0 6px 18px rgba(0,0,0,0.35)',
  },
  toastText: { fontFamily: F.hand, fontSize: 17, color: C.ink },
});
