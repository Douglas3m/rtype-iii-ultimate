const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const www = path.join(root, 'www');
fs.rmSync(www, { recursive: true, force: true });
fs.mkdirSync(path.join(www, 'build'), { recursive: true });
fs.mkdirSync(path.join(www, 'assets', 'bg'), { recursive: true });
fs.mkdirSync(path.join(www, 'assets', 'sprites'), { recursive: true });
fs.mkdirSync(path.join(www, 'assets', 'fg'), { recursive: true });

const files = [
  'index.html', 'styles.css', 'audio.js', 'spacebg.js',
  'ship3d.js', 'enemies3d.js', 'stages.js', 'sprites.js', 'renderer.js', 'game.js',
  'build/icon.png', 'assets/logo_rtype.png'
];
for (const f of files) {
  fs.copyFileSync(path.join(root, f), path.join(www, f));
}
for (const sub of ['bg', 'sprites', 'fg']) {
  const dir = path.join(root, 'assets', sub);
  if (!fs.existsSync(dir)) continue;
  for (const f of fs.readdirSync(dir)) {
    if (f.endsWith('.jpg') || f.endsWith('.png')) {
      fs.copyFileSync(path.join(dir, f), path.join(www, 'assets', sub, f));
    }
  }
}
console.log('Web bundle copied to www/ successfully!');
