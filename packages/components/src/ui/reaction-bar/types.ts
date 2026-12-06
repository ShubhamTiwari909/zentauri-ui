export type ReactionBarItem = {
  id: string;
  emoji: string;
  label: string;
  /** Count from other people. The viewer's selection adds one. */
  count?: number;
};

export type ReactionBarProps = {
  reactions: readonly ReactionBarItem[];
  /** IDs selected by the current viewer. */
  value?: readonly string[];
  defaultValue?: readonly string[];
  onValueChange?: (ids: readonly string[]) => void;
  label?: string;
  className?: string;
};
