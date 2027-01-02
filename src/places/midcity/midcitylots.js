// The car park between Starbucks and REI, the one of Topgolf, and Nunnuhsae Park Drive between them, drawn by hand over the satellite picture of 2026: in the laser scan the crowns of the street trees
// had bitten round pieces out of the black top, so that its edges ran in waves, and the bays were missing. Read off the picture to about a metre; how many bays a row has follows from their width of 2.7 m.
export const at = (L, z) => { let i = 1; while (i < L.length - 1 && L[i][1] < z) i++; const [a, b] = [L[i - 1], L[i]]; return a[0] + (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]); };
// Nunnuhsae Park Drive: its kerbs from north to south. On the east side bays lie between the lanes and the walk; ISLES are the beds that part them.
export const WEST = [[-2158.4, -1846], [-2154.6, -1822], [-2150.6, -1800], [-2146.8, -1780], [-2143.3, -1760], [-2138.9, -1740], [-2135.8, -1722], [-2134.6, -1705], [-2135.4, -1690], [-2137.6, -1676], [-2141, -1660], [-2145.6, -1640], [-2151.9, -1620], [-2157.4, -1605]],
  LANE = [[-2137.6, -1784.6], [-2131.6, -1754.4], [-2126.3, -1724]], EAST = [[-2136.4, -1804], [-2132.4, -1782], [-2128, -1760], [-2124.4, -1740], [-2121.6, -1724]], LOW = [[-2129.2, -1653], [-2132.6, -1640], [-2137.4, -1622], [-2144.6, -1603]];
const BLACK = '#000', TAR = '#f00', WALK = '#0f0', beside = (L, a, b, z0, z1) => { const zs = [z0, ...L.map(p => p[1]).filter(z => z > z0 && z < z1), z1]; return [...zs.map(z => [at(L, z) + a, z]), ...zs.reverse().map(z => [at(L, z) + b, z])]; };
const AREAS = [
  // the drive: walk on either side, then the black top
  [WALK, beside(WEST, -3.6, 0, -1843, -1606)], [WALK, beside(EAST, 0, 2.4, -1803, -1726)], [WALK, beside(LOW, 0, 2.6, -1651, -1605)],
  [TAR, [...WEST.filter(p => p[1] >= -1822), ...[...LOW].reverse(), [-2127, -1660], [-2125.8, -1664], [-2123.6, -1682], [-2123, -1700], [-2127.6, -1704], [-2127.4, -1712], [-2122, -1722], ...[...EAST].reverse(), [-2140.4, -1805.6], [-2143.4, -1822]]],
  [WALK, [[-2137.4, -1805.6], [-2140.4, -1805.6], [-2140.9, -1809.4], [-2136, -1810.6]]],
  ...[[-2134.9, -1784.6, -1780.6], [-2129.4, -1754, -1748.8]].map(([, a, b]) => [BLACK, [[at(EAST, a) - 5.2, a], [at(EAST, a) + .4, a], [at(EAST, b) + .4, b], [at(EAST, b) - 5.2, b]]]), [BLACK, [[at(LOW, -1631.4) - 5, -1631.4], [at(LOW, -1631.4) + .4, -1631.4], [at(LOW, -1628) + .4, -1628], [at(LOW, -1628) - 5, -1628]]],
  // the car park: all of it, the bare slab in its corner, beds
  [TAR, [[-2136.4, -1812], [-2108, -1818.6], [-2060.4, -1807], [-2060.4, -1801], [-2068.9, -1772], [-2068.9, -1723], [-2116, -1723], [-2127, -1785], [-2130, -1789]]],
  [WALK, [[-2135.6, -1810.8], [-2119, -1815], [-2116.4, -1802.6], [-2113.4, -1800.6], [-2113.4, -1792.6], [-2117.4, -1789.4], [-2128.6, -1787.6]]], [BLACK, [[-2119, -1815.4], [-2108.4, -1818], [-2106.4, -1815.6], [-2111, -1812.6], [-2116, -1801.2], [-2118.6, -1801.6], [-2119.4, -1806]]], [BLACK, [[-2131, -1789], [-2122, -1793], [-2121, -1790.4], [-2128, -1787]]],
  [BLACK, [[-2112.4, -1781.4], [-2109, -1782], [-2101.6, -1778.6], [-2101.6, -1775.6], [-2106.6, -1775], [-2106.6, -1760], [-2101.2, -1759.4], [-2101.2, -1757.2], [-2103.6, -1756.4], [-2103.6, -1742], [-2101.4, -1740.6], [-2101.4, -1724.4], [-2103.2, -1724.4]]],
  [BLACK, [[-2098, -1816], [-2087.6, -1812.8], [-2087.4, -1810], [-2089.4, -1808.8], [-2098.4, -1812]]], [BLACK, [[-2079.4, -1810], [-2069.6, -1807.6], [-2069, -1805], [-2071, -1804.4], [-2079.6, -1807]]], [BLACK, [[-2093.4, -1776.6], [-2083.2, -1774.4], [-2082.4, -1769.4], [-2085.4, -1768.8], [-2092.6, -1772.4]]], [BLACK, [[-2074.4, -1774.6], [-2069, -1775.4], [-2069, -1770.4], [-2073, -1769.6]]],
  // Topgolf: beds down its middle
  ...[[-2215.6, -1773.4, 5], [-2210.6, -1736.4, 6], [-2208.6, -1724.4, 5]].map(([x, z, l]) => [BLACK, [[-l, -1.6], [l, -1.6], [l + .8, 0], [l, 1.6], [-l, 1.6], [-l - .8, 0]].map(([u, v]) => [x + u, z + v + u * .1])])];
export function paintLots(q) { for (const [c, l] of AREAS) { q.fillStyle = c; q.beginPath(); l.forEach(([x, z], i) => q[i ? 'lineTo' : 'moveTo'](x, z)); q.closePath(); q.fill(); } }

// Rows of bays as row() in midcitystreets.js takes them: from one end of the kerb to the other with the kerb on the left hand, how many, how often taken; `two`: two rows nose to nose.
const e = (z, d = 0) => [at(EAST, z) + d, z], w = z => [at(LOW, z), z];
export const LOTS = [[e(-1803.4), e(-1786.6), 6, .5], [e(-1779.6), e(-1755), 9, .5], [e(-1748), e(-1726), 8, .5], [w(-1651.4), w(-1632.2), 7, .5], [w(-1627.4), w(-1605.6), 8, .5],
  [[-2108.6, -1846.4], [-2129.6, -1842.6], 8, .5], [[-2084.4, -1842.6], [-2104.6, -1846.6], 8, .5], [[-2139, -1827.4], [-2122.6, -1829.4], 6, .4, 'two'], [[-2105.4, -1829.6], [-2090.6, -1826.4], 5, .5], [[-2076, -1821.4], [-2063.4, -1818], 5, .6],
  [[-2115.2, -1801.4], [-2110.2, -1812.4], 4, .3], [[-2105, -1782.6], [-2095.4, -1807], 10, .3, 'two'], [[-2086.8, -1778], [-2077.4, -1804], 10, .35, 'two'], [[-2061.6, -1799.4], [-2068.6, -1776], 9, .4], [[-2069, -1768.6], [-2069, -1725.4], 16, .4],
  [[-2087.6, -1767.6], [-2087.6, -1727.4], 15, .4, 'two'], [[-2106.4, -1760.8], [-2106.4, -1774.4], 5, .4], [[-2101.4, -1726], [-2101.4, -1740], 5, .4], [[-2103.6, -1743], [-2103.6, -1756], 5, .4], [[-2116.6, -1725.4], [-2126.4, -1783], 21, .4],
  [[-2202.6, -1669], [-2225.4, -1821], 56, .25, 'two', [[-2215.6, -1773.4], [-2210.6, -1736.4], [-2208.6, -1724.4]]],
  // the old mall's lot east of Mid City Drive: rows from north to south between its aisles, slanting at first
  [[-2042.3, -1725.4], [-2042.3, -1735.6], 4, .5], [[-2017.6, -1786], [-2024.8, -1764.6], 8, .35, 'two'], [[-1999.4, -1780], [-2006.4, -1761.8], 7, .3, 'two'], [[-1980.8, -1773.4], [-1987, -1757.6], 6, .3, 'two'], [[-1961.6, -1768], [-1966.6, -1755], 5, .3, 'two'], [[-1941, -1768.6], [-1946.8, -1752], 6, .3, 'two'], [[-1920.8, -1768], [-1926.6, -1749.6], 7, .25, 'two'], [[-1901.4, -1764], [-1907.4, -1747], 6, .25, 'two'],
  ...[[-2024.4, -1758], [-2005.6, -1756], [-1986.6, -1751], [-1967.6, -1749.6], [-1948.4, -1746.4], [-1929.4, -1743.6], [-1910, -1741]].map(([x, z], i) => [[x, z], [x, -1726.4], Math.round((-1726.4 - z) / 2.7), .38 - i * .03, 'two'])];
// Sports cars that always stand there: row of LOTS (of a double one the second), bay, kind and paint
export const SPORTS = { 0: { 1: ['porsche', 0xa8060d], 2: ['huracan', 0x5fae1e], 4: ['corvette', 0x1f86d8] }, 1: { 4: ['mclaren', 0xe0600a] }, 2: { 3: ['corvette', 0xf2c200], 4: ['ferrari', 0xb4060c] }, 4: { 2: ['porsche', 0xa3a8ad] }, 9: { 1: ['corvette', 0xb00a0c], 2: ['porsche', 0xeeeeec] }, 10: { 1: ['porsche', 0x1f3c78] }, 13: { 3: ['corvette', 0xeeeeec], 4: ['mclaren', 0x1f86d8], 6: ['porsche', 0x101215] },
  20: { 9: ['ferrari', 0xa3a8ad], 10: ['porsche', 0xa8060d], 11: ['corvette', 0xf2c200], 12: ['huracan', 0xe0600a] }, 22: { 3: ['corvette', 0x101215], 4: ['huracan', 0xf0b400] }, 29: { 4: ['porsche', 0xeeeeec], 5: ['ferrari', 0xf2c200] } };
// A tree of the scan that would stand on the black top now: beside the drive it moves to the walk, in the car parks it goes, but for those in the beds.
const within = (P, x, z) => { let s = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > z !== P[j][1] > z && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) s = !s; return s; };
export function lotTree(t) {
  const [x, z] = t; let c = null; for (const [k, l] of AREAS) if (within(l, x, z)) c = k; if (c !== TAR) return false; if (z > -1822 && z < -1606) { const L = at(WEST, z), R = z < -1724 ? at(EAST, z) : z > -1653 ? at(LOW, z) : 0; if (x < L + 6 && x > L - 1) { t[0] = L - 1.3; return false; } if (R && x > R - 6 && x < R + 1) { t[0] = R + 1.3; return false; } } return true;
}
