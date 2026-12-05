const fs = require('fs');
const path = require('path');

const [source, destination] = process.argv.slice(2);

if (!source || !destination) {
    throw new Error('Expected upstream and destination data directories');
}

function readDictionary(file) {
    const data = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (!data || typeof data !== 'object' || Array.isArray(data) || !Object.keys(data).length) {
        throw new Error('Expected a populated data dictionary in ' + file);
    }
    return data;
}

const caches = ['herodata.json', 'artifactdata.json'];
for (const name of caches) {
    const relative = path.join('cache', name);
    const upstream = path.join(source, relative);
    readDictionary(upstream);
    fs.copyFileSync(upstream, path.join(destination, relative));
}

fs.cpSync(path.join(source, 'cachedimages'), path.join(destination, 'cachedimages'), {recursive: true});

for (const locale of ['zh', 'zh-TW']) {
    const relative = path.join('locales', locale, 'translation.json');
    const target = path.join(destination, relative);
    const bundled = readDictionary(target);
    const upstream = readDictionary(path.join(source, relative));
    fs.writeFileSync(target, JSON.stringify({...bundled, ...upstream}, null, 4) + '\n');
}
