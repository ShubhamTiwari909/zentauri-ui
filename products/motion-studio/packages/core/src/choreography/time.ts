// Positions are decimal ratios until the final write. A nested stretch must not
// quantize its children before the parent's speed has been applied.
function gcd(a: bigint, b: bigint) {
  while (b !== 0n) [a, b] = [b, a % b];
  return a < 0n ? -a : a;
}
export class Time {
  private readonly n: bigint;
  private readonly d: bigint;
  constructor(n: bigint, d = 1n) {
    if (!d) throw new RangeError("Zero time divisor");
    const g = gcd(n, d) * (d < 0n ? -1n : 1n);
    this.n = n / g;
    this.d = d / g;
  }
  plus(b: Time) {
    return new Time(this.n * b.d + b.n * this.d, this.d * b.d);
  }
  minus(b: Time) {
    return this.plus(new Time(-b.n, b.d));
  }
  times(b: Time) {
    return new Time(this.n * b.n, this.d * b.d);
  }
  over(b: Time) {
    return new Time(this.n * b.d, this.d * b.n);
  }
  compare(b: Time) {
    const n = this.n * b.d - b.n * this.d;
    return n > 0n ? 1 : n < 0n ? -1 : 0;
  }
  round() {
    if (this.n < 0n) throw new RangeError("Negative key time");
    return Number((2n * this.n + this.d) / (2n * this.d));
  }
}
export function ms(value: number) {
  const [decimal, exp] = String(value).split("e");
  const digits = (decimal!.split(".")[1]?.length ?? 0) - Number(exp ?? 0);
  const n = BigInt(decimal!.replace(".", ""));
  return digits >= 0 ? new Time(n, 10n ** BigInt(digits)) : new Time(n * 10n ** BigInt(-digits));
}
export const zero = ms(0);
export const one = ms(1);
