let seen = "";
function test(n) { seen += n; return n; }
function select(n) {
    let text = "";
    switch (n) {
    case test(1): text += "a";
    default: text += "d";
    case test(2): text += "b"; break;
    case test(3): return "c";
    }
    return text;
}
print(select(1), select(2), select(3), select(0), seen);
let i = 0;
do {
    i++;
    switch (i) {
    case 1: continue;
    case 2: print("two"); break;
    default: print(i);
    }
} while (i < 3);
i
