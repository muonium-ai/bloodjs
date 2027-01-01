function counter(start) {
    let n = start;
    return {
        increment: function() { n++; return n; },
        read: function() { return n; }
    };
}
const a = counter(4), b = counter(12);
print(a.increment(), a.increment(), b.increment());
a.read() + b.read()
