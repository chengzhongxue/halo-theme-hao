import { execFileSync } from "node:child_process";
import fs from "node:fs";

const themeYaml = fs.readFileSync("theme.yaml", "utf8");

function readSectionField(yamlText, section, field) {
  let inSection = false;
  for (const rawLine of yamlText.split(/\r?\n/)) {
    if (/^[A-Za-z0-9_-]+:\s*(?:#.*)?$/.test(rawLine)) {
      inSection = rawLine.startsWith(`${section}:`);
      continue;
    }
    if (!inSection) continue;
    const match = rawLine.match(new RegExp(`^  ${field}:\\s*["']?([^"'\\s#]+)["']?`));
    if (match) return match[1];
  }
  return null;
}

const name = readSectionField(themeYaml, "metadata", "name") || "theme-hao";
const version = readSectionField(themeYaml, "spec", "version") || "release";

const outDir = "dist";
const outFile = `${outDir}/${name}-${version}.zip`;

fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });

const entries = [
  "theme.yaml",
  "settings.yaml",
  "annotation-setting.yaml",
  "README.md",
  "LICENSE",
  "templates",
].filter((entry) => fs.existsSync(entry));

execFileSync("zip", ["-rq", outFile, ...entries, "-x", "*.DS_Store", "__MACOSX/*"], {
  stdio: "inherit",
});

const sizeKb = (fs.statSync(outFile).size / 1024).toFixed(1);
console.log(`Packed: ${outFile} (${sizeKb} KB)`);
