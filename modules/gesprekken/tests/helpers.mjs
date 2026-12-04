// Gedeelde hulpfuncties voor de tests van de gesprekkenmodule. Geen test zelf.

import { spawnSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, rmSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { deflateRawSync } from "node:zlib";
import { fileURLToPath } from "node:url";

export const MODULE_DIR = join(dirname(fileURLToPath(import.meta.url)), "..");
export const FIXTURES = join(MODULE_DIR, "tests", "fixtures");

export function fixture(naam) {
  return readFileSync(join(FIXTURES, naam), "utf8");
}

export function maakTmp(prefix = "gesprekken-") {
  return mkdtempSync(join(tmpdir(), prefix));
}

export function ruimOp(map) {
  try {
    rmSync(map, { recursive: true, force: true });
  } catch {
    // best effort
  }
}

/** Alle JSON-bestanden in inbox/gesprekken/<bron>/, op bestandsnaam gesorteerd. */
export function leesInbox(root, bron) {
  const map = join(root, "inbox", "gesprekken", bron);
  if (!existsSync(map)) return [];
  return readdirSync(map)
    .filter((n) => n.endsWith(".json"))
    .sort()
    .map((n) => JSON.parse(readFileSync(join(map, n), "utf8")));
}

/** Draait een script uit de module als kindproces. */
export function draai(scriptRelatief, args, env = {}) {
  return spawnSync(process.execPath, [join(MODULE_DIR, scriptRelatief), ...args], {
    encoding: "utf8",
    env: { ...process.env, ...env },
  });
}

/** Minimale zip-schrijver voor de tests: een bestand, gecomprimeerd of opgeslagen. */
export function maakZip(bestandsnaam, inhoud, { deflate = true } = {}) {
  const data = Buffer.from(inhoud, "utf8");
  const gecomprimeerd = deflate ? deflateRawSync(data) : data;
  const methode = deflate ? 8 : 0;
  const naam = Buffer.from(bestandsnaam, "utf8");
  const crc = crc32(data);

  const lokaal = Buffer.alloc(30);
  lokaal.writeUInt32LE(0x04034b50, 0);
  lokaal.writeUInt16LE(20, 4);
  lokaal.writeUInt16LE(0, 6);
  lokaal.writeUInt16LE(methode, 8);
  lokaal.writeUInt32LE(crc, 14);
  lokaal.writeUInt32LE(gecomprimeerd.length, 18);
  lokaal.writeUInt32LE(data.length, 22);
  lokaal.writeUInt16LE(naam.length, 26);

  const centraal = Buffer.alloc(46);
  centraal.writeUInt32LE(0x02014b50, 0);
  centraal.writeUInt16LE(20, 4);
  centraal.writeUInt16LE(20, 6);
  centraal.writeUInt16LE(methode, 10);
  centraal.writeUInt32LE(crc, 16);
  centraal.writeUInt32LE(gecomprimeerd.length, 20);
  centraal.writeUInt32LE(data.length, 24);
  centraal.writeUInt16LE(naam.length, 28);
  centraal.writeUInt32LE(0, 42);

  const lokaalDeel = Buffer.concat([lokaal, naam, gecomprimeerd]);
  const centraalDeel = Buffer.concat([centraal, naam]);
  const einde = Buffer.alloc(22);
  einde.writeUInt32LE(0x06054b50, 0);
  einde.writeUInt16LE(1, 8);
  einde.writeUInt16LE(1, 10);
  einde.writeUInt32LE(centraalDeel.length, 12);
  einde.writeUInt32LE(lokaalDeel.length, 16);
  return Buffer.concat([lokaalDeel, centraalDeel, einde]);
}

function crc32(buf) {
  let crc = 0xffffffff;
  for (const byte of buf) {
    crc ^= byte;
    for (let k = 0; k < 8; k++) crc = crc & 1 ? (crc >>> 1) ^ 0xedb88320 : crc >>> 1;
  }
  return (crc ^ 0xffffffff) >>> 0;
}
