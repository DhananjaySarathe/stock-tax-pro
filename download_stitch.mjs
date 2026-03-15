import fs from 'fs';
import path from 'path';
import https from 'https';

const assets = [
  {
    name: 'Dashboard_Intelligence_1',
    image: 'https://lh3.googleusercontent.com/aida/AOfcidV_vXneK0GidEzuPSSM8d-6qMnk5Ip4xJGTFS489m-1IAmTiLmWVu_HZ2micSwoZHS1HOvj7QLzxQru_TJ7ldk8qink5771fCRZyg9fpxMvpi8JFvrPosBKZjlgHJ7DVhLjvYlSE9u5ze0rjXW5BB8PQK63yVentg5YzFLhyRLafJdwIU6BVp2jzQTaRibMjC6tqElRPQPChny284RdPF9m1VhDJ_wNuvxFBUP3NlazbjJ3G91dn24XsIjq',
    html: 'https://contribution.usercontent.google.com/download?c=CgthaWRhX2NvZGVmeBJ8Eh1hcHBfY29tcGFuaW9uX2dlbmVyYXRlZF9maWxlcxpbCiVodG1sXzI3NWM5ODlhMzkwNzQyNWI5OTQ2Njg1ZWZjZDBmOTY5EgsSBxD1odvSiRgYAZIBJAoKcHJvamVjdF9pZBIWQhQxNDg3MDE4MDQyMzE3NTQ5OTM3OQ&filename=&opi=89354086'
  },
  {
    name: 'Dashboard_Intelligence_2',
    image: 'https://lh3.googleusercontent.com/aida/ADBb0uhqK0c0VOi-vtVHzgGMwtC6-nQh6IuYlMhq_JoS1RGHdNzA5NbeP7SrX1QKPcyeoFRgyQkv98GGy7xK5JmXPDeRi_pc4-7lJ3EkWXDhCHYR1tprM8cn1RoD3wao7LIftWYJjyZ0Cdr6b32R2n8g4cOgMwlYsLV7GTJ9jBqngssxlMao9uJCGsQLbzFIiFVuGMKMqXvbFZOptRBiSjdHiM4_oLI50izCTxXElPWpqoC4K92khzx70eZB0wxV',
    html: 'https://contribution.usercontent.google.com/download?c=CgthaWRhX2NvZGVmeBJ8Eh1hcHBfY29tcGFuaW9uX2dlbmVyYXRlZF9maWxlcxpbCiVodG1sXzIxOGE5MTBkNmY0ODRkYWI4MzgxZGUwYmM1MjIxZWUwEgsSBxD1odvSiRgYAZIBJAoKcHJvamVjdF9pZBIWQhQxNDg3MDE4MDQyMzE3NTQ5OTM3OQ&filename=&opi=89354086'
  },
  {
    name: 'Strategy_Optimization',
    image: 'https://lh3.googleusercontent.com/aida/ADBb0ug-xLHuMvP5AbNF1p3BAL8iFXVZItyxZeWcq5wYJEl6TdoJnps4ppQYNM2AH9TOrlQ92dIbLYxev0t3KqpnIXMHo5vbTAqZQRICUBVkegzFo8IGcPIokN3GLXx8kjY7xXySx1YWqyWqY0mU00Lj_zTvywNp6oMXfTsGjJ2YF6bARUPH16LV_pNcuxGSexWvhAAgXG9xXP7D-V_VmqpUW5ayo-PJwzBrGBtzAaWA9f0v-7P0tjULSUu7JkoP',
    html: 'https://contribution.usercontent.google.com/download?c=CgthaWRhX2NvZGVmeBJ8Eh1hcHBfY29tcGFuaW9uX2dlbmVyYXRlZF9maWxlcxpbCiVodG1sXzdlMmNlOWJjMGNkYTQ5ZDg4YmYyNTc1MTY2MmMyZmQwEgsSBxD1odvSiRgYAZIBJAoKcHJvamVjdF9pZBIWQhQxNDg3MDE4MDQyMzE3NTQ5OTM3OQ&filename=&opi=89354086'
  },
  {
    name: 'Audit_Ready_Reports',
    image: 'https://lh3.googleusercontent.com/aida/ADBb0ugAHYp5a1B6JAWHLpXiwuONdeMZDvj52ywU74IfDR1PLd1UU1WIAiMVhYItBGZDe8Lu4PuMEKwdVMBWEpoNE23ce-2o7ohP-doUzV97D1tlgKM4pXQnM7DZkkTvlIlE9irbwXvpV9EAE6MFP6vpdRNapJbXmu2sf-de0PiuHkUgxCRK5jh5IWZTTWQbXRan8VQIVoyXeSbCz_FWXAWkld1Vg5gTQPCIjj7NhoCaM16p4OyFwODOwHPYUpyZ',
    html: 'https://contribution.usercontent.google.com/download?c=CgthaWRhX2NvZGVmeBJ8Eh1hcHBfY29tcGFuaW9uX2dlbmVyYXRlZF9maWxlcxpbCiVodG1sXzZlOTQyZGIwYzEwMDQzODliYzViY2I1MWI2NjkyNzA0EgsSBxD1odvSiRgYAZIBJAoKcHJvamVjdF9pZBIWQhQxNDg3MDE4MDQyMzE3NTQ5OTM3OQ&filename=&opi=89354086'
  },
  {
    name: 'Hero_Calculation_Demo',
    image: 'https://lh3.googleusercontent.com/aida/AOfcidXdsjLsgmEW1FBNlddmOlCn4oveUE0cRTNIs_x4usgifDBOVWGHXm_FUxwbwjSAwvgjWEFWFHaB-s2WACV8rIN6qpTMquNpzna5GVwhpRkuWji0iBCQy00jj-xC0gPZrshmbcQRTJWji671arCIfZ7P0o1ARnEKcLBBV_cPmCyzrvsIb6MBF8o6GKl4rn4QRv6pC9ci3IzA6tZdTDmGKMEvH26POSy-vjCqm87NJrT4-puL95iH8RZZK2P2',
    html: 'https://contribution.usercontent.google.com/download?c=CgthaWRhX2NvZGVmeBJ8Eh1hcHBfY29tcGFuaW9uX2dlbmVyYXRlZF9maWxlcxpbCiVodG1sXzIwM2JiOTNkZTExMTQxYWZhNGNkNTI0MTJjZjk4NmM1EgsSBxD1odvSiRgYAZIBJAoKcHJvamVjdF9pZBIWQhQxNDg3MDE4MDQyMzE3NTQ5OTM3OQ&filename=&opi=89354086'
  },
  {
    name: 'Harvesting_Simulator',
    image: 'https://lh3.googleusercontent.com/aida/AOfcidVMjvQZW0yJT5_ydKld77dJnzo4hYkqotJp8h7jU5eOXJ-9rNgpkKajRQRyN0Zwx7xbbL0ep01ELMHeI4LUh-oQXJFVX7KSov5K17heFTYpJ7XjapW0Uerl6NPA6q7I2RIjKg5fGInKzB9hU3quNv2LEy6j67lihy4r0GR_K4IjuIoyXaiBpVUFGHpGSkUb5lSRetRXd1T9Sp3r4OGMO8-9YxTJ-UPQk7C-ObIULEUoFx-Vp1ECByWSvh0q',
    html: 'https://contribution.usercontent.google.com/download?c=CgthaWRhX2NvZGVmeBJ8Eh1hcHBfY29tcGFuaW9uX2dlbmVyYXRlZF9maWxlcxpbCiVodG1sX2QwY2FiMWYyMDM1NzRmMmQ4OTE1ODBmNDFhNzE5ZmI4EgsSBxD1odvSiRgYAZIBJAoKcHJvamVjdF9pZBIWQhQxNDg3MDE4MDQyMzE3NTQ5OTM3OQ&filename=&opi=89354086'
  },
  {
    name: 'Tax_Breakdown_Dashboard',
    image: 'https://lh3.googleusercontent.com/aida/AOfcidX8NKgDROAO-XOoqO6WkBzNNeKU5XnOFpWuRpldiqewy6I1tESH0o-DCJqpevKxgnnS0uL9HEvvMvNJhG7I57ZQDXasY8S-htPtnRnmwj-9qb405wWh_1sbT2VQ6a9VONt5Kn2EU8xuvpq7Yr8jK8G-obr4QqEDv1ritj3RCiUmNqnP-HFHz5PJdmDrFFBX0eV0AS6jFZ7OhAijbNzRMvk7WDY1s0Ka4S8OjDs-MHr4fv7CjnIMwgi24u6a',
    html: 'https://contribution.usercontent.google.com/download?c=CgthaWRhX2NvZGVmeBJ8Eh1hcHBfY29tcGFuaW9uX2dlbmVyYXRlZF9maWxlcxpbCiVodG1sXzA3NWQ1ZmViOWNiOTRkYjhiY2QyM2IwMGQyMDc5OWQzEgsSBxD1odvSiRgYAZIBJAoKcHJvamVjdF9pZBIWQhQxNDg3MDE4MDQyMzE3NTQ5OTM3OQ&filename=&opi=89354086'
  },
  {
    name: 'Algorithm_Architecture_Flow',
    image: 'https://lh3.googleusercontent.com/aida/AOfcidV0c0uu5-QwuCjXqc7AV5Pbq3BKEo2qe2yM9mSKO-bpO9I6XXdDji5BqVz31RlJ0YH3KGcDZ4mHgwxDKVTadmbdDH2mvaDCPixeB0cqAl4wpHZi_vNgqAvFdLkxd6u4Obe9rZuoYXuU5exZr8PPahf0NZuWeP2LfDcCgVJMFburceMnda24SOoIu6MWJkHStFpQFymUmI5A15fuX4VPsBmlGUedg_IV62pW6jAd8rhMDtzoK89JfleqQO8',
    html: 'https://contribution.usercontent.google.com/download?c=CgthaWRhX2NvZGVmeBJ8Eh1hcHBfY29tcGFuaW9uX2dlbmVyYXRlZF9maWxlcxpbCiVodG1sXzA5ODIyMTU5Yjg4MTRiOGZiNGZlZmZhNDkzODExOWJhEgsSBxD1odvSiRgYAZIBJAoKcHJvamVjdF9pZBIWQhQxNDg3MDE4MDQyMzE3NTQ5OTM3OQ&filename=&opi=89354086'
  }
];

const imgDir = path.join(process.cwd(), 'public', 'stitch_assets');
const htmlDir = path.join(process.cwd(), 'src', 'stitch_html');

if (!fs.existsSync(imgDir)) fs.mkdirSync(imgDir, { recursive: true });
if (!fs.existsSync(htmlDir)) fs.mkdirSync(htmlDir, { recursive: true });

async function download(url, dest) {
  return new Promise((resolve, reject) => {
    https.get(url, (res) => {
      if (res.statusCode === 301 || res.statusCode === 302 || res.statusCode === 307 || res.statusCode === 308) {
        return resolve(download(res.headers.location, dest));
      }
      if (res.statusCode !== 200) {
        return reject(new Error(`Failed to get '${url}' (${res.statusCode})`));
      }
      const file = fs.createWriteStream(dest);
      res.pipe(file);
      file.on('finish', () => {
        file.close(resolve);
      });
      file.on('error', (err) => {
        fs.unlink(dest, () => reject(err));
      });
    }).on('error', reject);
  });
}

async function main() {
  for (const asset of assets) {
    console.log(`Downloading ${asset.name}...`);
    try {
      await download(asset.image, path.join(imgDir, `${asset.name}.png`));
      await download(asset.html, path.join(htmlDir, `${asset.name}.html`));
      console.log(`Downloaded ${asset.name} successfully.`);
    } catch (err) {
      console.error(`Error downloading ${asset.name}:`, err);
    }
  }
}

main();
