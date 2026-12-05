import type { MentionToken } from "./types";

export function findMentionQuery(
  text: string,
  caret: number,
  trigger: string,
  mentions: readonly MentionToken[],
) {
  const start = text.slice(0, caret).lastIndexOf(trigger);
  if (start < 0 || (start > 0 && !/[\s([{"']/u.test(text.charAt(start - 1))))
    return null;
  const query = text.slice(start + trigger.length, caret);
  if (
    mentions.some((mention) => mention.start === start) ||
    /[\s@#]/u.test(query)
  )
    return null;
  const following =
    /^[^\s@#,.:;!?()[\]{}]*/u.exec(text.slice(caret))?.[0] ?? "";
  return {
    start,
    end: caret + following.length,
    query,
    key: JSON.stringify([start, caret, query, trigger]),
  };
}

/** Retain tokens whose text and boundaries survived a native textarea edit. */
export function reconcileMentions(
  before: string,
  after: string,
  mentions: readonly MentionToken[],
) {
  if (before === after) return mentions;
  let start = 0;
  const sharedLength = Math.min(before.length, after.length);
  while (start < sharedLength && before[start] === after[start]) start++;
  let suffix = 0;
  while (
    suffix < sharedLength - start &&
    before[before.length - suffix - 1] === after[after.length - suffix - 1]
  )
    suffix++;
  const removedEnd = before.length - suffix;
  const shift = after.length - before.length;
  return mentions.flatMap((mention) => {
    if (mention.end <= start) return [mention];
    if (mention.start >= removedEnd)
      return [
        { ...mention, start: mention.start + shift, end: mention.end + shift },
      ];
    return [];
  });
}
