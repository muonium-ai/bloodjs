const d = new Date("2000-02-29T23:59:59.999Z");
print(d, d.toUTCString(), d.getUTCDay(), d.getUTCMonth(), d.getUTCDate());
print(d.setUTCMilliseconds(1000), d.toISOString());
print(d.setUTCMonth(-1, 0), d.toJSON());
print(JSON.stringify([new Date(-1), new Date(NaN)]));
for (const t of [-8640000000000000, -1, 0, 8640000000000000]) {
    const stamp = new Date(t).toISOString();
    print(stamp, Date.parse(stamp) === t);
}
print(new Date(2001, 5, 1).getHours(), new Date(2001, 5, 1).getFullYear());
print(new Date("1970-01-01T00:00:00.001-02:30").getTime());
print(new Date("1999-12-31T23:59:59.999+01:00").toISOString());
print(typeof Date(), typeof Date.now(), new Date() instanceof Date);
try { new Date(Infinity).toISOString(); } catch (e) { print(e instanceof RangeError); }
