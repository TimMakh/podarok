import { createDecipheriv } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync, copyFileSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(root, "_site");
const unlockAt = Date.parse("2026-12-31T00:00:00+05:00");
const forceUnlock = process.env.FORCE_UNLOCK === "1";

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
copyFileSync(join(root, "index.html"), join(out, "index.html"));
copyFileSync(join(root, "gift-box.png"), join(out, "gift-box.png"));
copyFileSync(join(root, ".nojekyll"), join(out, ".nojekyll"));

const unlocked = forceUnlock || Date.now() >= unlockAt;
if (!unlocked) {
  console.log("Gift stays locked: certificate image is not published.");
  process.exit(0);
}

const keyHex = process.env.GIFT_KEY || "";
if (!/^[0-9a-f]{64}$/i.test(keyHex)) {
  console.error("GIFT_KEY is missing or invalid.");
  process.exit(1);
}

const packed = readFileSync(join(root, "certificate.enc"));
const iv = packed.subarray(0, 12);
const tag = packed.subarray(12, 28);
const data = packed.subarray(28);
const decipher = createDecipheriv("aes-256-gcm", Buffer.from(keyHex, "hex"), iv);
decipher.setAuthTag(tag);
const image = Buffer.concat([decipher.update(data), decipher.final()]);
writeFileSync(join(out, "certificate.jpg"), image);
console.log("Gift unlocked: certificate image published.");
