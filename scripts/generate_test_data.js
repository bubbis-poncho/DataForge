
import fs from 'fs';
import path from 'path';

const dataDir = path.resolve(process.cwd(), 'data');

if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
}

const generateRandomData = (count) => {
    const data = [];
    for (let i = 0; i < count; i++) {
        data.push({
            id: `item-${i + 1}`,
            name: `Item ${i + 1}`,
            value: Math.floor(Math.random() * 1000),
            active: Math.random() > 0.5,
            createdAt: new Date().toISOString()
        });
    }
    return data;
};

console.log('Generating test data...');

for (let i = 1; i <= 45; i++) {
    const schemaName = `dataset_${i}`;
    const fileName = `${schemaName}.json`;
    const filePath = path.join(dataDir, fileName);

    const data = generateRandomData(Math.floor(Math.random() * 50) + 10); // 10-60 items

    fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
    console.log(`Created ${fileName} with ${data.length} items`);
}

console.log('Done!');
