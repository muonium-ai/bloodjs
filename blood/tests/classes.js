class Meter {
    get value() { return this.raw * 2; }
    set value(n) { this.raw = n / 2; }
    constructor(raw) { this.raw = raw; }
    static from(raw) { return new Meter(raw); }
    reader() { return () => this.value; }
}
const m = Meter.from(2);
const read = m.reader();
print(m.value++, ++m.value, m.raw);
m.value *= 3;
print(read(), m instanceof Meter, m.constructor === Meter);
class Empty {}
new Empty() instanceof Empty
