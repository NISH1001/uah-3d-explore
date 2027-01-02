// Numbers that look thrown by dice, but are the same every time: whatever is strewn with them lies where it lay before. `n`: where the row begins.
export const lots = n => () => (n = n * 16807 % 2147483647) / 2147483647;
