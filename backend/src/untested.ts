// Deliberately untested: checks that the CI diff-coverage step fails. Do not merge.
export function untestedDouble(value: number): number {
  if (value > 1) {
    return value * 2;
  }
  return value;
}
