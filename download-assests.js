// download-assets.js
const fs = require('fs');
const https = require('https');
const path = require('path');

const assetsDir = './assets';
if (!fs.existsSync(assetsDir)) {
  fs.mkdirSync(assetsDir);
}

const assets = {
  'icon.png': 'https://i.imgur.com/6VX0R9R.png',
  'splash.png': 'https://i.imgur.com/KjQ8W9B.png'
};

Object.entries(assets).forEach(([filename, url]) => {
  const filepath = path.join(assetsDir, filename);
  const file = fs.createWriteStream(filepath);
  
  https.get(url, (response) => {
    response.pipe(file);
    file.on('finish', () => {
      file.close();
      console.log(`✅ Downloaded: ${filename}`);
    });
  }).on('error', (err) => {
    console.error(`❌ Error downloading ${filename}:`, err.message);
  });
});