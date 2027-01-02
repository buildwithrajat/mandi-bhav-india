import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL("../../public/", import.meta.url));
const dataDir = path.join(root, "data");
export async function previousMetadata() {
  try {
    return JSON.parse(
      await fs.readFile(path.join(dataDir, "metadata.json"), "utf8"),
    );
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
    return null;
  }
}
export async function saveSnapshot({ metadata, hierarchy, districts }) {
  const stage = path.join(root, "data.tmp-" + Date.now()),
    old = path.join(root, "data.old-" + Date.now());
  const write = async (file, obj) => {
    const p = path.join(stage, file);
    await fs.mkdir(path.dirname(p), { recursive: true });
    await fs.writeFile(p, JSON.stringify(obj));
  };
  try {
    await write("metadata.json", metadata);
    await write("hierarchy.json", hierarchy);
    for (const d of districts) await write(d.file, d.records);
    // Replace only after the entire snapshot is built.
    await fs.rename(dataDir, old).catch((e) => {
      if (e.code !== "ENOENT") throw e;
    });
    try {
      await fs.rename(stage, dataDir);
    } catch (e) {
      await fs.rename(old, dataDir).catch(() => {});
      throw e;
    }
    await fs.rm(old, { recursive: true, force: true });
  } catch (e) {
    await fs.rm(stage, { recursive: true, force: true });
    throw e;
  }
}
