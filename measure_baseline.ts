import fs from 'fs';

const filePath = 'app/projects/page.tsx';
const content = fs.readFileSync(filePath, 'utf-8');

const imgTagMatch = content.match(/<img/g);
const count = imgTagMatch ? imgTagMatch.length : 0;

console.log(`Found ${count} <img tags in ${filePath}`);

if (count > 0) {
    console.log("Baseline established: <img> tag present.");
} else {
    console.error("Error: No <img> tag found in baseline.");
    process.exit(1);
}
