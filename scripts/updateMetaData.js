const fs = require('fs');
const path = require('path');

const packageJsonPath = path.join(__dirname, '../package.json');
const metaJsonPath = path.join(__dirname, '../public/meta.json');

// Load package.json and meta.json files
const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf-8'));
const metaJson = JSON.parse(fs.readFileSync(metaJsonPath, 'utf-8'));

metaJson.version = packageJson.version;

fs.writeFileSync(metaJsonPath, JSON.stringify(metaJson, null, 2));

console.log(`meta.json version --> ${metaJson.version}`);
