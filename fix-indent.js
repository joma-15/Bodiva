const fs = require("fs");
const path = "D:\\bodiva\\server\\app\\infrastructure\\groq_recommendation_generator.py";
const lines = fs.readFileSync(path, "utf8").split("\n");
let start = -1;
for (let i = 0; i < lines.length; i++) {
  if (/^\s*@staticmethod$/.test(lines[i]) && /^\s*def _system_prompt\(/.test(lines[i + 1] || "")) {
    start = i;
    break;
  }
}
if (start < 0) throw new Error("not found");
const out = lines.map((line, i) => (i >= start && line !== "" ? "    " + line : line));
fs.writeFileSync(path, out.join("\n"));
console.log("fixed indentation from line", start);
