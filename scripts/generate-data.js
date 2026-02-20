import { writeFileSync, mkdirSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

const merchants = [
  'TechCorp', 'GlobalMart', 'FoodHub', 'TravelPlus', 'MediCare',
  'EduLearn', 'AutoDrive', 'FashionX', 'HomeGoods', 'FinServ',
  'CloudSoft', 'RetailPro', 'LogiTrack', 'EcoGreen', 'UrbanEats',
  'PayStream', 'DataVault', 'NetShop', 'AeroTravel', 'BioHealth'
];

const categories = [
  'Electronics', 'Groceries', 'Travel', 'Healthcare', 'Education',
  'Automotive', 'Fashion', 'Home & Garden', 'Financial Services', 'Software',
  'Retail', 'Logistics', 'Environment', 'Food & Dining', 'Entertainment'
];

const statuses = ['Completed', 'Pending', 'Failed'];

const descriptions = [
  'Online purchase', 'In-store transaction', 'Subscription renewal',
  'Refund processed', 'Wire transfer', 'ACH payment', 'Card payment',
  'Invoice payment', 'Recurring charge', 'One-time purchase',
  'Service fee', 'Monthly bill', 'Annual subscription', 'Express delivery',
  'Premium upgrade'
];

const TOTAL = 1_000_000;
const OUTPUT_PATH = join(__dirname, '..', 'public', 'transactions.json');

console.log('Generating ' + TOTAL.toLocaleString() + ' records...');
const start = Date.now();

mkdirSync(join(__dirname, '..', 'public'), { recursive: true });

const CHUNK = 100_000;
let result = '[';

for (let i = 0; i < TOTAL; i++) {
  const date = new Date(
    2020 + Math.floor(Math.random() * 5),
    Math.floor(Math.random() * 12),
    1 + Math.floor(Math.random() * 28),
    Math.floor(Math.random() * 24),
    Math.floor(Math.random() * 60),
    Math.floor(Math.random() * 60)
  ).toISOString();

  const record = {
    id: i + 1,
    date,
    merchant: merchants[Math.floor(Math.random() * merchants.length)],
    category: categories[Math.floor(Math.random() * categories.length)],
    amount: Math.round((Math.random() * 9999.99 + 0.01) * 100) / 100,
    status: statuses[Math.floor(Math.random() * statuses.length)],
    description: descriptions[Math.floor(Math.random() * descriptions.length)]
  };

  result += JSON.stringify(record);
  if (i < TOTAL - 1) result += ',';

  if ((i + 1) % CHUNK === 0) {
    process.stdout.write('\r  Progress: ' + ((i + 1) / TOTAL * 100).toFixed(1) + '%');
  }
}

result += ']';
writeFileSync(OUTPUT_PATH, result, 'utf8');

const elapsed = ((Date.now() - start) / 1000).toFixed(2);
console.log('\nDone! Generated ' + TOTAL.toLocaleString() + ' records in ' + elapsed + 's');
console.log('Output: ' + OUTPUT_PATH);