import { multiply } from './multiply';

describe('multiply', () => {
  it.each([
    { value: 448, factor: undefined, expected: 896 },
    { value: 80, factor: 3, expected: 240 },
  ])(
    'multiplies $value by $factor, defaulting to 2',
    ({ value, factor, expected }) => {
      expect(multiply(value, factor)).toBe(expected);
    },
  );
});
