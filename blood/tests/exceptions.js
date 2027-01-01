function fail(value) { throw value; }
const token = {code: 7};
let trace = "";
function compute() {
    try {
        try {
            [1].map(() => fail(token));
        } catch (err) {
            print(err === token, err.code);
            throw new RangeError("invalid");
        } finally {
            trace += "a";
        }
    } catch (err) {
        print(err.name, err.message, err instanceof RangeError, err instanceof Error);
        return 12;
    } finally {
        trace += "b";
    }
}
print(compute(), trace);
try { missing(); } catch (e) { print(e instanceof ReferenceError); }
try { null.foo; } catch (e) { print(e instanceof TypeError); }
try { throw undefined; } catch (e) { print(e === undefined); }
try { throw 42; } catch { "handled"; } finally { 99; }
