import { copyFile, mkdir, readFile, writeFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import path from "node:path";

const src =
  process.argv[2] ??
  String.raw`C:\Users\luanp\Downloads\Anuário PSJC 27- Construção - 05.12.2026.docx`;
const outTxt =
  process.argv[3] ??
  path.join(process.cwd(), "data", "calendario-2027-extract.txt");
const tmp = path.join(process.cwd(), ".data", "docx-tmp");
const zipPath = path.join(process.cwd(), ".data", "calendario-2027.zip");

await mkdir(tmp, { recursive: true });
await copyFile(src, zipPath);
execFileSync(
  "powershell.exe",
  [
    "-NoProfile",
    "-Command",
    `Expand-Archive -LiteralPath '${zipPath.replace(/'/g, "''")}' -DestinationPath '${tmp.replace(/'/g, "''")}' -Force`,
  ],
  { stdio: "inherit" },
);

const xml = await readFile(path.join(tmp, "word", "document.xml"), "utf8");
let text = xml.replace(/<\/w:p>/g, "\n");
text = text.replace(/<[^>]+>/g, "");
text = text
  .replace(/&amp;/g, "&")
  .replace(/&lt;/g, "<")
  .replace(/&gt;/g, ">")
  .replace(/&quot;/g, '"')
  .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)));
await mkdir(path.dirname(outTxt), { recursive: true });
await writeFile(outTxt, text, "utf8");
console.log(`wrote ${outTxt} (${text.length} chars)`);
console.log("--- preview ---");
console.log(text.slice(0, 3500));
