/**
 * Builds a clean, secret-free source zip you can upload to a host.
 *   npm run package   ->   shulekit-source.zip
 * The host then runs `npm install` and `npm run build` (see DEPLOYMENT.md).
 * Never includes node_modules, build output, or any .env file holding real values.
 */
import { execFileSync } from "node:child_process";
import { existsSync, rmSync } from "node:fs";
import { join } from "node:path";

const out = join(process.cwd(), "shulekit-source.zip");
if (existsSync(out)) rmSync(out);

const exclude = [
  "node_modules/*", ".next/*", ".git/*", ".vercel/*", "*.zip", "tsconfig.tsbuildinfo", "*.log", ".DS_Store",
  ".env", ".env.local", ".env.production", ".env.development", ".env.*.local",
];
try {
  execFileSync("zip", ["-rq", out, ".", "-x", ...exclude], { stdio: "inherit" });
} catch {
  console.error("\nCould not run the `zip` command. On Windows, delete node_modules, .next and any .env file, then right-click the folder and choose Send to > Compressed (zipped) folder.");
  process.exit(1);
}
console.log(`Created ${out}`);
