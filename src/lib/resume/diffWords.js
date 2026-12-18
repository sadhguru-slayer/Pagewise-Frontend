/**
 * Lightweight zero-dependency word-level diff (LCS) for coding-agent-style
 * inline resume edit highlighting.
 */

function stripHtmlTags(str) {
  return String(str || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

function tokenizeWords(str) {
  const clean = String(str || '');
  if (!clean) return [];
  // Split keeping whitespace attached cleanly as separate tokens
  return clean.match(/\S+|\s+/g) || [];
}

/**
 * Returns array of { type: 'same' | 'removed' | 'added', value: string }.
 */
export function computeWordDiff(beforeText, afterText) {
  const aRaw = stripHtmlTags(beforeText);
  const bRaw = stripHtmlTags(afterText);

  if (aRaw === bRaw) {
    return aRaw ? [{ type: 'same', value: aRaw }] : [];
  }
  if (!aRaw) return [{ type: 'added', value: bRaw }];
  if (!bRaw) return [{ type: 'removed', value: aRaw }];

  const a = tokenizeWords(aRaw);
  const b = tokenizeWords(bRaw);

  // Guard against quadratic blowup on very long paragraphs
  if (a.length > 180 || b.length > 180) {
    return [
      { type: 'removed', value: aRaw },
      { type: 'added', value: bRaw },
    ];
  }

  const m = a.length;
  const n = b.length;
  const dp = Array.from({ length: m + 1 }, () => new Uint16Array(n + 1));

  for (let i = m - 1; i >= 0; i -= 1) {
    for (let j = n - 1; j >= 0; j -= 1) {
      if (a[i] === b[j]) {
        dp[i][j] = dp[i + 1][j + 1] + 1;
      } else {
        dp[i][j] = dp[i + 1][j] >= dp[i][j + 1] ? dp[i + 1][j] : dp[i][j + 1];
      }
    }
  }

  const ops = [];
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (a[i] === b[j]) {
      ops.push({ type: 'same', value: a[i] });
      i += 1;
      j += 1;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      ops.push({ type: 'removed', value: a[i] });
      i += 1;
    } else {
      ops.push({ type: 'added', value: b[j] });
      j += 1;
    }
  }
  while (i < m) {
    ops.push({ type: 'removed', value: a[i] });
    i += 1;
  }
  while (j < n) {
    ops.push({ type: 'added', value: b[j] });
    j += 1;
  }

  // Merge adjacent tokens of the same type for clean rendering
  const merged = [];
  for (const op of ops) {
    const prev = merged[merged.length - 1];
    if (prev && prev.type === op.type) {
      prev.value += op.value;
    } else {
      merged.push({ ...op });
    }
  }
  return merged;
}
