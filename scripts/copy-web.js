const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const www = path.join(root, 'www');
fs.rmSync(www, { recursive: true, force: true });
fs.mkdirSync(path.join(www, 'build'), { recursive: true });
fs.mkdirSync(path.join(www, 'assets', 'bg'), { recursive: true });

const files = [
  'index.html', 'styles.css', 'audio.js', 'spacebg.js',
  'ship3d.js', 'enemies3d.js', 'stages.js', 'renderer.js', 'game.js',
  'build/icon.png'
];
for (const f of files) {
  fs.copyFileSync(path.join(root, f), path.join(www, f));
}
const bgDir = path.join(root, 'assets', 'bg');
for (const f of fs.readdirSync(bgDir)) {
  if (f.endsWith('.jpg') || f.endsWith('.png')) {
    fs.copyFileSync(path.join(bgDir, f), path.join(www, 'assets', 'bg', f));
  }
}
console.log('Web bundle copied to www/ successfully!');
