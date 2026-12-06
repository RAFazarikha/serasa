// pnpm dev:local — jalankan Next dev dengan env database lokal (.env.test.local).
import { spawn } from "node:child_process";

process.loadEnvFile(".env.test.local");
const child = spawn(process.execPath, ["./node_modules/next/dist/bin/next", "dev", ...process.argv.slice(2)], {
  stdio: "inherit",
  env: process.env,
});
child.on("exit", (code) => process.exit(code ?? 0));
