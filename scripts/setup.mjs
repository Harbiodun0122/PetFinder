// Creates .env.local with a random admin password, if there isn't one yet.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";

if (existsSync(".env.local")) {
  console.log(".env.local already exists, so nothing was changed.");
} else {
  const password = randomBytes(12).toString("base64url");
  const env = readFileSync(".env.example", "utf8")
    .replace(/^ADMIN_EMAIL=$/m, "ADMIN_EMAIL=owner@petfinder.example")
    .replace(/^ADMIN_PASSWORD=$/m, `ADMIN_PASSWORD=${password}`)
    .replace(/^ADMIN_SESSION_SECRET=$/m, `ADMIN_SESSION_SECRET=${randomBytes(32).toString("hex")}`);
  writeFileSync(".env.local", env);
  console.log(`Created .env.local\n\nAdmin sign-in (http://localhost:3000/admin)\n  Email:    owner@petfinder.example\n  Password: ${password}\n`);
}
