import { useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { Button, ColorPicker } from '@/components/pages';
import { MAX_NAME, type Habit } from '@/lib/notebook';
import { C, F } from '@/lib/theme';

type Props = {
  habit: Habit | null;
  onClose: () => void;
  onSave: (name: string, colors: string[]) => void;
  onDelete: () => void;
};

/** Rename a page, change its colors, or tear it out. */
export function EditSheet({ habit, onClose, onSave, onDelete }: Props) {
  return (
    <Modal visible={!!habit} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Close" />
        {habit && <EditForm key={habit.id} habit={habit} onClose={onClose} onSave={onSave} onDelete={onDelete} />}
      </KeyboardAvoidingView>
    </Modal>
  );
}

function EditForm({ habit, onClose, onSave, onDelete }: Props & { habit: Habit }) {
  const [name, setName] = useState(habit.name);
  const [colors, setColors] = useState(habit.colors);
  const [armed, setArmed] = useState(false);
  return (
    <View style={styles.card} accessibilityViewIsModal>
      <Text style={styles.title}>Edit page</Text>
      <Text style={styles.label}>Habit name</Text>
      <TextInput value={name} onChangeText={setName} maxLength={MAX_NAME} style={styles.input} />
      <Text style={styles.label}>Colors</Text>
      <ColorPicker value={colors} onChange={setColors} onMessage={() => {}} />
      <View style={styles.row}>
        <Button
          ghost
          danger
          label={armed ? 'Tap again to delete' : 'Delete page'}
          onPress={() => (armed ? onDelete() : setArmed(true))}
          style={{ marginRight: 'auto' }}
        />
        <Button ghost label="Cancel" onPress={onClose} />
        <Button label="Save" onPress={() => onSave(name.trim() || habit.name, colors)} />
      </View>
    </View>
  );
}

/* Thin line icons that match the page arrows. */
export function Icon({ name, size = 22, color = C.deskText }: { name: 'prev' | 'next' | 'undo' | 'edit'; size?: number; color?: string }) {
  const d = {
    prev: 'M15 5l-7 7 7 7',
    next: 'M9 5l7 7-7 7',
    undo: 'M9 14L4 9l5-5M4 9h10.5a5.5 5.5 0 0 1 0 11H11',
    edit: 'M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4zM14.5 5.5l3 3',
  }[name];
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d={d} fill="none" stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 16, backgroundColor: 'rgba(10,14,13,0.55)' },
  card: { width: '100%', maxWidth: 420, padding: 20, borderRadius: 4, backgroundColor: C.paper, boxShadow: '0 20px 50px rgba(0,0,0,0.5)' },
  title: { fontFamily: F.script, fontSize: 34, color: C.ink },
  label: { fontFamily: F.hand, fontSize: 18, color: C.ink, marginTop: 18, marginBottom: 6 },
  input: { fontFamily: F.script, fontSize: 30, color: C.ink, borderBottomWidth: 2, borderColor: C.ink, paddingVertical: 4 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'flex-end', marginTop: 22 },
});
