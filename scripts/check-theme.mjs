import fs from "node:fs";
import path from "node:path";

const errors = [];

for (const required of ["theme.yaml", "settings.yaml", "templates"]) {
  if (!fs.existsSync(required)) {
    errors.push(`Missing required path: ${required}`);
  }
}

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

if (fs.existsSync("theme.yaml")) {
  const themeYaml = fs.readFileSync("theme.yaml", "utf8");

  if (!readSectionField(themeYaml, "metadata", "name")) {
    errors.push("theme.yaml: missing metadata.name");
  }
  if (!readSectionField(themeYaml, "spec", "version")) {
    errors.push("theme.yaml: missing spec.version");
  }
}

function walkHtml(dir) {
  const files = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...walkHtml(fullPath));
    } else if (entry.isFile() && entry.name.endsWith(".html")) {
      files.push(fullPath);
    }
  }
  return files;
}

if (fs.existsSync("templates")) {
  for (const file of walkHtml("templates")) {
    const content = fs.readFileSync(file, "utf8");
    const checks = [
      {
        label: "th:on* dynamic event attribute",
        regex: /th:on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*')/gis,
      },
      {
        label: "th:attr* assigning on* event attribute",
        regex: /th:attr(?:append|prepend)?\s*=\s*(?:"[^"]*\bon[a-z]+\s*=[^"]*"|'[^']*\bon[a-z]+\s*=[^']*')/gis,
      },
      {
        label: "inline expression inside HTML on* attribute",
        regex: /(?<!th:)\bon[a-z]+\s*=\s*(?:"[^"]*(?:\[\[|\[\()[^"]*"|'[^']*(?:\[\[|\[\()[^']*')/gis,
      },
      {
        label: "th:* attribute with javascript: URI",
        regex: /th:[a-z]+\s*=\s*(?:"[^"]*javascript:[^"]*"|'[^']*javascript:[^']*')/gis,
      },
      {
        label: "removed Thymeleaf 3.1 expression object",
        regex: /#(?:request|response|session|servletContext)\b/g,
      },
    ];

    for (const { label, regex } of checks) {
      for (const match of content.matchAll(regex)) {
        const line = content.slice(0, match.index).split("\n").length;
        errors.push(`${file}:${line} [${label}]: ${match[0].replace(/\s+/g, " ")}`);
      }
    }
  }
}

if (errors.length > 0) {
  console.error("Theme check failed:\n" + errors.map((e) => `  - ${e}`).join("\n"));
  process.exit(1);
}

console.log("Theme check passed.");
