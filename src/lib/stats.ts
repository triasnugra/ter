// Validasi statistik: protokol forward-test terkunci (150 trade, 20 minggu, CI95 batas bawah expectancy R > 0).
export function stats(j: { r: number; t: number }[]) {
  const n = j.length, z = { n, wr: 0, pf: 0, avg: 0, sqn: 0, ci: -Infinity, weeks: 0, gate: false, gN: false, gW: false, gC: false };
  if (!n) return z; const rs = j.map(x => x.r || 0), avg = rs.reduce((a, b) => a + b) / n, sd = Math.sqrt(rs.reduce((a, b) => a + (avg - b) ** 2, 0) / Math.max(n - 1, 1)) || 1e-9;
  const gw = rs.filter(x => x > 0).reduce((a, b) => a + b, 0), gl = -rs.filter(x => x < 0).reduce((a, b) => a + b, 0), ci = n > 1 ? avg - 1.96 * sd / Math.sqrt(n) : -Infinity, weeks = (Date.now() - Math.min(...j.map(x => x.t))) / 6048e5;
  const gN = n >= 150, gW = weeks >= 20, gC = ci > 0; return { n, wr: rs.filter(x => x > 0).length / n, pf: gl ? gw / gl : Infinity, avg, sqn: Math.sqrt(Math.min(n, 100)) * avg / sd, ci, weeks, gN, gW, gC, gate: gN && gW && gC };
}
