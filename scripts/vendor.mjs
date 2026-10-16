import fs from "node:fs/promises";
await fs.mkdir("frontend/vendor/core", { recursive: true });
await fs.mkdir("frontend/vendor/lang", { recursive: true });
for (const name of ["tesseract.min.js", "worker.min.js"])
  await fs.copyFile(
    `node_modules/tesseract.js/dist/${name}`,
    `frontend/vendor/${name}`,
  );
for (const file of await fs.readdir("node_modules/tesseract.js-core"))
  if (/\.wasm(\.js)?$/.test(file))
    await fs.copyFile(
      `node_modules/tesseract.js-core/${file}`,
      `frontend/vendor/core/${file}`,
    );
for (const lang of ["eng", "rus"]) {
  const target = `frontend/vendor/lang/${lang}.traineddata.gz`;
  try {
    await fs.access(target);
  } catch {
    const r = await fetch(
      `https://tessdata.projectnaptha.com/4.0.0/${lang}.traineddata.gz`,
    );
    if (!r.ok) throw Error(`Language download failed: ${lang} ${r.status}`);
    await fs.writeFile(target, Buffer.from(await r.arrayBuffer()));
  }
}
console.log("OCR assets ready. Recognition runs locally.");
