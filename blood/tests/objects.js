const rows = [{name: "alice", score: 2}, {name: "bob", score: 4}];
let total = 0;
for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    row.score = row.score ** 2;
    total += row.score;
    console.log(row.name.toUpperCase(), row.score);
}
total
