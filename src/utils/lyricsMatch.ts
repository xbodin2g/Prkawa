export function normalizeFrenchText(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/['’`-]/g, ' ')
    .replace(/[^a-z0-9\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost
      );
    }
  }
  return dp[m][n];
}

export function checkLyricsAnswer(
  userInput: string,
  expected: string,
  acceptedAliases: string[] = []
): { isCorrect: boolean; isClose: boolean } {
  const normUser = normalizeFrenchText(userInput);
  if (!normUser) return { isCorrect: false, isClose: false };

  const candidates = [expected, ...acceptedAliases].map(normalizeFrenchText);
  for (const target of candidates) {
    if (normUser === target) {
      return { isCorrect: true, isClose: false };
    }
    const maxAllowed = Math.max(1, Math.floor(target.length * 0.18));
    if (levenshtein(normUser, target) <= maxAllowed) {
      return { isCorrect: true, isClose: true };
    }
  }
  return { isCorrect: false, isClose: false };
}
