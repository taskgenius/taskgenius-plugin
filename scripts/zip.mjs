import {createReadStream, createWriteStream, readFileSync} from "fs";
import {readdir, rm} from "fs/promises";
import JSZip from "jszip";
import {join} from "path";
import {pipeline} from "stream/promises";

const assets = ["main.js", "styles.css", "manifest.json"];

const isDryRun = process.env.RELEASE_IT_DRY_RUN === '1' || process.env.RELEASE_IT === '1';

if (isDryRun) {
	console.log("[dry-run] skip zipping dist artifacts");
	process.exit(0);
}

const oldZips = (await readdir("dist", {withFileTypes: true}).catch(() => []))
	.filter(entry => entry.isFile() && !entry.name.startsWith(".") && entry.name.endsWith(".zip"))
await Promise.all(oldZips.map(entry => rm(join("dist", entry.name))))

const zip = new JSZip();
for (const filename of assets) {
	zip.file(filename, createReadStream(join("dist", filename)));
}
const version = JSON.parse(readFileSync(join("package.json"), "utf-8")).version;
const out = join("dist", `task-genius-${version}.zip`)
await pipeline(
	zip.generateNodeStream({type: "nodebuffer", streamFiles: true, compression: "DEFLATE"}),
	createWriteStream(out),
);
console.log(out + " written.");
