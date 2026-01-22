import fs from 'fs';

const filePath = 'app/projects/page.tsx';
const content = fs.readFileSync(filePath, 'utf-8');

const imgTagMatch = content.match(/<img/g);
const imgCount = imgTagMatch ? imgTagMatch.length : 0;

const imageComponentMatch = content.match(/<Image/g);
const imageCount = imageComponentMatch ? imageComponentMatch.length : 0;

const relativeClassMatch = content.match(/className="[^"]*relative[^"]*"/);
const hasRelativeClass = !!relativeClassMatch;

console.log(`Found ${imgCount} <img tags in ${filePath}`);
console.log(`Found ${imageCount} <Image components in ${filePath}`);
console.log(`Has 'relative' class: ${hasRelativeClass}`);

if (imgCount === 0 && imageCount > 0 && hasRelativeClass) {
    console.log("Optimization Verified: <img> replaced with <Image> and relative class present.");
} else {
    console.error("Error: Optimization Verification Failed.");
    if (imgCount > 0) console.error("Still found <img> tags.");
    if (imageCount === 0) console.error("Did not find <Image> component.");
    if (!hasRelativeClass) console.error("Did not find 'relative' class.");
    process.exit(1);
}
