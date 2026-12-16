// Builds every app icon from one SVG: favicon, apple-touch, PWA 192/512 and maskable.
// Run: node scripts/make-icons.mjs
import { writeFileSync } from "node:fs";
import sharp from "sharp";

// A padel racket (white, with holes) and a lime ball on court-navy.
const art = (scale = 1) => {
  const t = (512 - 512 * scale) / 2;
  return `<g transform="translate(${t} ${t}) scale(${scale})">
    <g transform="translate(-24 12) rotate(-35 256 256)">
      <rect x="236" y="300" width="40" height="150" rx="16" fill="#ffffff"/>
      <rect x="230" y="395" width="52" height="64" rx="18" fill="#1f5fbf"/>
      <ellipse cx="256" cy="200" rx="118" ry="140" fill="#ffffff"/>
      <g fill="#0c1b2e">
        ${[[-50,-60],[0,-60],[50,-60],[-75,-10],[-25,-10],[25,-10],[75,-10],[-50,40],[0,40],[50,40],[-25,90],[25,90],[0,-110]]
          .map(([x, y]) => `<circle cx="${256 + x}" cy="${200 + y}" r="11"/>`).join("")}
      </g>
    </g>
    <circle cx="392" cy="128" r="64" fill="#d7f24a"/>
    <path d="M344 86 C 372 112, 372 144, 344 170" stroke="#ffffff" stroke-width="10" fill="none" stroke-linecap="round"/>
    <path d="M440 86 C 412 112, 412 144, 440 170" stroke="#ffffff" stroke-width="10" fill="none" stroke-linecap="round"/>
  </g>`;
};

const svg = ({ radius = 112, scale = 1 } = {}) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
    <rect width="512" height="512" rx="${radius}" fill="#0c1b2e"/>${art(scale)}</svg>`;

const png = (s, size) => sharp(Buffer.from(s)).resize(size, size).png().toBuffer();

writeFileSync("src/app/icon.svg", svg());
writeFileSync("public/icons/icon-192.png", await png(svg(), 192));
writeFileSync("public/icons/icon-512.png", await png(svg(), 512));
// Maskable: full-bleed background, art inside the 80% safe zone.
writeFileSync("public/icons/maskable-512.png", await png(svg({ radius: 0, scale: 0.72 }), 512));
// Apple adds its own rounded corners.
writeFileSync("src/app/apple-icon.png", await png(svg({ radius: 0, scale: 0.86 }), 180));

// favicon.ico holding 16, 32 and 48 px PNGs.
const sizes = [16, 32, 48];
const images = await Promise.all(sizes.map((s) => png(svg(), s)));
const header = Buffer.alloc(6 + 16 * sizes.length);
header.writeUInt16LE(0, 0);
header.writeUInt16LE(1, 2);
header.writeUInt16LE(sizes.length, 4);
let offset = header.length;
sizes.forEach((s, i) => {
  const e = 6 + 16 * i;
  header.writeUInt8(s, e);
  header.writeUInt8(s, e + 1);
  header.writeUInt16LE(1, e + 4);
  header.writeUInt16LE(32, e + 6);
  header.writeUInt32LE(images[i].length, e + 8);
  header.writeUInt32LE(offset, e + 12);
  offset += images[i].length;
});
writeFileSync("src/app/favicon.ico", Buffer.concat([header, ...images]));
console.log("✓ Icons written");
