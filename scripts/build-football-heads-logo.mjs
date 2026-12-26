import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const headPath = "public/juegos/football-heads/cabezas/2026-27/real-aviles-industrial-2627-head-3-v2.png";
const outputPath = "public/juegos/football-heads/rai-heads-logo.svg";
const png = await readFile(path.join(root, headPath));
if (png.subarray(0, 8).toString("hex") !== "89504e470d0a1a0a") throw new Error("The Santamaria portrait must be a PNG.");
const width = png.readUInt32BE(16);
const height = png.readUInt32BE(20);
const boundsArgument = process.argv.find((argument) => argument.startsWith("--bounds="));
const bounds = boundsArgument ? boundsArgument.slice(9).split(",").map(Number) : [0, 0, width, height];
const [x, y, boundsWidth, boundsHeight] = bounds;
if (bounds.length !== 4 || bounds.some((value) => !Number.isFinite(value)) || x < 0 || y < 0 || boundsWidth <= 0 || boundsHeight <= 0 || x + boundsWidth > width || y + boundsHeight > height) {
  throw new Error("Use --bounds=x,y,width,height within the original PNG canvas.");
}

// Embed the original PNG unchanged. The nested viewBox removes only transparent
// margins at display time; the logo and in-game player share the same artwork.
const image = `data:image/png;base64,${png.toString("base64")}`;
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="760" height="252" viewBox="0 0 760 252" role="img" aria-labelledby="title desc">
<title id="title">RAI HEADS</title>
<desc id="desc">Santamaria's pixel-art head beside the RAI HEADS wordmark, in Aviles blue, white and burgundy.</desc>
<defs>
  <filter id="shadow" x="-12%" y="-12%" width="130%" height="135%"><feDropShadow dx="0" dy="5" stdDeviation="1" flood-color="#071931" flood-opacity=".7"/></filter>
  <linearGradient id="blue" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#3685dc"/><stop offset="1" stop-color="#214c9b"/></linearGradient>
</defs>
<g font-family="Arial Black, Impact, Arial, sans-serif" font-weight="900" font-style="italic" stroke-linejoin="round" filter="url(#shadow)">
  <text x="251" y="117" font-size="110" textLength="258" lengthAdjust="spacingAndGlyphs" fill="#fff" stroke="#071931" stroke-width="14" paint-order="stroke fill">RAI</text>
  <path d="M537 73H714L703 99H526Z" fill="#7c1833" stroke="#071931" stroke-width="5"/>
  <text x="244" y="222" font-size="106" textLength="477" lengthAdjust="spacingAndGlyphs" fill="none" stroke="#071931" stroke-width="19">HEADS</text>
  <text x="244" y="222" font-size="106" textLength="477" lengthAdjust="spacingAndGlyphs" fill="url(#blue)" stroke="#fff" stroke-width="7" paint-order="stroke fill">HEADS</text>
</g>
<svg x="8" y="10" width="222" height="232" viewBox="${bounds.join(" ")}" preserveAspectRatio="xMidYMid meet">
  <image width="${width}" height="${height}" href="${image}" image-rendering="pixelated"/>
</svg>
</svg>
`;
await writeFile(path.join(root, outputPath), svg, "utf8");
const metadata = {
  source: headPath,
  sourceSha256: createHash("sha256").update(png).digest("hex"),
  imageSize: { width, height },
  alphaBounds: { x, y, width: boundsWidth, height: boundsHeight },
  logo: outputPath,
  logoSha256: createHash("sha256").update(svg).digest("hex"),
  canvas: { width: 760, height: 252 },
  construction: "Unmodified portrait PNG embedded in transparent SVG, with Aviles-coloured vector wordmark.",
};
await writeFile(path.join(root, "public/juegos/football-heads/rai-heads-logo.provenance.json"), `${JSON.stringify(metadata, null, 2)}\n`, "utf8");
console.log(`Built ${outputPath}; portrait ${width}x${height}, visible bounds ${bounds.join(",")}.`);
