export const C = {
  desk: '#3a4a43',
  deskText: '#efe8d6',
  paper: '#f8f3e7',
  label: '#f4eedf',
  line: 'rgba(60,110,160,0.2)',
  ink: '#26324a',
  pencil: '#6f6a60',
  red: '#c2362b',
  kraft: '#bf9258',
  kraftInk: '#3b2a16',
};

export const F = {
  hand: 'PatrickHand_400Regular',
  script: 'Caveat_700Bold',
  scriptSemi: 'Caveat_600SemiBold',
};

/**
 * Page geometry, all in multiples of one grid square (c).
 * A page is `cols` squares wide and 37 tall: 2 for the title, 2 for month names,
 * 31 days, 2 for the paint tray. The day-number column is `dw` squares wide.
 */
export type Metrics = { c: number; cols: number; dw: number; sw: number; sh: number };

export function metrics(width: number, height: number): Metrics {
  const W = Math.min(width, 680);
  const c = Math.max(12, Math.min(34, Math.floor((W - 16) / 15), Math.floor((height - 10) / 37)));
  const cols = Math.max(15, Math.min(16, Math.floor((W - 16) / c)));
  return { c, cols, dw: cols - 14, sw: cols * c, sh: 37 * c };
}
