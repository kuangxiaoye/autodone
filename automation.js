#!/usr/bin/env node
/**
 * Stripe-style secure form automation with stealth and human-like behavior.
 *
 * - Uses puppeteer-core + puppeteer-extra + stealth plugin.
 * - Targets secure iframes (e.g., __privateStripeFrame) and fills card/expiry/CVC.
 * - Adds random mouse moves, scrolls, and delays to mimic human actions.
 * - Reads checkout URLs from checkout_urls.txt (lines, ignoring #). Falls back to a default URL.
 * - Configurable Chromium path via CHROMIUM_PATH env var; designed for Ungoogled Chromium.
 * - Safe logging and error handling for production/batch use.
 *
 * Dependencies:
 *   npm i puppeteer-core puppeteer-extra puppeteer-extra-plugin-stealth
 */

const fs = require('fs/promises');
const path = require('path');
const { randomInt, randomUUID } = require('crypto');
const { addExtra } = require('puppeteer-extra');
const StealthPlugin = require('puppeteer-extra-plugin-stealth');
const puppeteer = require('puppeteer-core');

// ---------------- Config ----------------
const CHROMIUM_PATH =
  process.env.CHROMIUM_PATH ||
  '/Applications/Chromium.app/Contents/MacOS/Chromium'; // Update if your path differs.
const CHECKOUT_FILE =
  process.env.CHECKOUT_URLS_FILE || path.join(__dirname, 'checkout_urls.txt');
const HEADLESS = process.env.HEADLESS === 'true'; // Default: visible browser to monitor actions.
const LANG_HEADER = process.env.ACCEPT_LANGUAGE || 'en-US,en;q=0.9';

// Test payloads (replace with live data as needed).
const CARD_NUMBER = process.env.CARD_NUMBER || '5342711033599414';
const CARD_EXP = process.env.CARD_EXP || '0132'; // MMYY; slash added by input mask.
const CARD_CVC = process.env.CARD_CVC || '994';
const NAME = process.env.BILLING_NAME || 'Test User';
const EMAIL =
  process.env.BILLING_EMAIL ||
  `${randomUUID().replace(/-/g, '').slice(0, 10)}@gmail.com`;
const BILLING_LINE1 = process.env.BILLING_LINE1 || '55 South Forest Street';
const BILLING_CITY = process.env.BILLING_CITY || 'Denver';
const BILLING_POSTAL = process.env.BILLING_POSTAL || '80246';
const BILLING_COUNTRY = process.env.BILLING_COUNTRY || 'US';
const BILLING_STATE = process.env.BILLING_STATE || 'CO'; // two-letter code for US

// ---------------- Helpers ----------------
const waitMs = (min = 2000, max = 8000) =>
  new Promise((res) => setTimeout(res, randomInt(min, max + 1)));

const randomPoint = (width, height) => ({
  x: randomInt(10, Math.max(11, width - 10)),
  y: randomInt(10, Math.max(11, height - 10)),
});

async function humanMouse(page, moves = 8) {
  const vp = page.viewport() || { width: 1280, height: 720 };
  for (let i = 0; i < moves; i++) {
    const { x, y } = randomPoint(vp.width, vp.height);
    await page.mouse.move(x, y, { steps: randomInt(5, 15) });
    if (Math.random() > 0.6) {
      await page.mouse.wheel({ deltaY: randomInt(-200, 320) });
    }
    await waitMs(120, 420);
  }
}

async function ensureDir(dir) {
  await fs.mkdir(dir, { recursive: true });
  return dir;
}

async function loadTargets(filePath) {
  try {
    const raw = await fs.readFile(filePath, 'utf8');
    const list = raw
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line && !line.startsWith('#'));
    if (list.length) return list;
    throw new Error('No URLs found in checkout file');
  } catch (err) {
    console.warn(`[WARN] Using fallback URL (${err.message})`);
    return [
      'https://pay.openai.com/c/pay/cs_live_a1e4QlN2xoEvi8k0CgwXVm3g3R0PqFbfBBoFucjvgtgxagj6rs3wi1RtVd#fidnandhYHdWcXxpYCc%2FJ2FgY2RwaXEnKSdpamZkaWAnPyd%2FbScpJ3ZwZ3Zmd2x1cWxqa1BrbHRwYGtgdnZAa2RnaWBhJz9jZGl2YCknZHVsTmB8Jz8ndW5aaWxzYFowNE1Kd1ZyRjNtNGt9QmpMNmlRRGJXb1xTd38xYVA2Y1NKZGd8RmZOVzZ1Z0BPYnBGU0RpdEZ9YX1GUHNqV200XVJyV2RmU2xqc1A2bklOc3Vub20yTHRuUjU1bF1Udm9qNmsnKSdjd2poVmB3c2B3Jz9xd3BgKSdnZGZuYndqcGthRmppancnPycmY2NjY2NjJyknaWR8anBxUXx1YCc%2FJ3Zsa2JpYFpscWBoJyknYGtkZ2lgVWlkZmBtamlhYHd2Jz9xd3BgeCUl',
    ];
  }
}

function findStripeFrames(page) {
  return page.frames().filter((f) => /__privateStripeFrame/i.test(f.url()));
}

async function waitForStripeFrames(page, attempts = 12) {
  for (let i = 0; i < attempts; i++) {
    const frames = findStripeFrames(page);
    if (frames.length) return frames;
    await waitMs(300, 700);
  }
  throw new Error('Stripe secure iframes not detected');
}

async function fillFrameInput(frames, selectors, value) {
  for (const frame of frames) {
    for (const selector of selectors) {
      const handle = await frame.$(selector);
      if (!handle) continue;
      await handle.focus();
      await waitMs(150, 400);
      await handle.click({ clickCount: 3 });
      await waitMs(150, 400);
      await frame.type(selector, value, { delay: randomInt(40, 120) });
      return true;
    }
  }
  return false;
}

async function fillPageInput(page, selectors, value) {
  for (const selector of selectors) {
    const handle = await page.$(selector);
    if (!handle) continue;
    await handle.focus();
    await waitMs(120, 360);
    await handle.click({ clickCount: 3 });
    await waitMs(120, 360);
    await page.type(selector, value, { delay: randomInt(40, 120) });
    return true;
  }
  return false;
}

async function selectOption(page, selector, value) {
  const el = await page.$(selector);
  if (!el) return false;
  try {
    await page.select(selector, value);
    return true;
  } catch (e) {
    return false;
  }
}

async function clickButtonByText(page, texts = []) {
  const lowerTexts = texts.map((t) => t.toLowerCase());
  const handles = await page.$$('button');
  for (const handle of handles) {
    const txt = ((await page.evaluate((el) => el.textContent || '', handle)) || '')
      .trim()
      .toLowerCase();
    if (lowerTexts.some((t) => txt.includes(t))) {
      await handle.click();
      return true;
    }
  }
  return false;
}

async function clickSubmit(page) {
  const selectors = [
    'button[type="submit"]',
    'button[data-testid="hosted-payment-submit-button"]',
    'button:has-text("Pay")',
    'button:has-text("Submit")',
    'button:has-text("Confirm")',
    'button:has-text("确认")',
    'button:has-text("订阅")',
  ];
  for (const selector of selectors) {
    const el = await page.$(selector);
    if (el) {
      await el.hover();
      await waitMs(120, 360);
      await el.click();
      return true;
    }
  }
  const clicked = await page.evaluate(() => {
    const labels = ['pay', 'submit', 'confirm', '确认', '支付'];
    const buttons = Array.from(document.querySelectorAll('button'));
    const target = buttons.find((b) =>
      labels.some((t) => (b.textContent || '').toLowerCase().includes(t)),
    );
    if (target) {
      target.click();
      return true;
    }
    return false;
  });
  return clicked;
}

async function humanize(page) {
  await humanMouse(page, randomInt(5, 10));
  if (Math.random() > 0.5) {
    await page.evaluate(() => window.scrollBy({ top: 200, behavior: 'smooth' }));
  }
  await waitMs();
}

async function processCheckout(page, url) {
  console.log(`[INFO] Opening ${url}`);
  await page.goto(url, { waitUntil: 'networkidle2', timeout: 60000 });
  await humanize(page);

  let stripeFrames = [];
  try {
    stripeFrames = await waitForStripeFrames(page, 8);
  } catch (e) {
    console.warn('[WARN] Secure iframes not detected, will try top-level fields.');
  }

  let cardFilled = false;
  if (stripeFrames.length) {
    cardFilled = await fillFrameInput(
      stripeFrames,
      [
        'input[name="cardnumber"]',
        'input[autocomplete="cc-number"]',
        'input[data-elements-stable-field-name="cardNumber"]',
        'input[placeholder*="Card number"]',
      ],
      CARD_NUMBER,
    );
  }

  if (!cardFilled) {
    cardFilled = await fillPageInput(page, ['#cardNumber', 'input[name="cardNumber"]'], CARD_NUMBER);
  }

  if (!cardFilled) throw new Error('Card number field not found');

  await humanize(page);

  let expFilled = false;
  if (stripeFrames.length) {
    expFilled = await fillFrameInput(
      stripeFrames,
      [
        'input[name="exp-date"]',
        'input[autocomplete="cc-exp"]',
        'input[data-elements-stable-field-name="cardExpiry"]',
        'input[placeholder*="MM / YY"]',
        'input[placeholder*="MM/YY"]',
      ],
      CARD_EXP,
    );
  }
  if (!expFilled) {
    expFilled = await fillPageInput(page, ['#cardExpiry', 'input[name="cardExpiry"]'], CARD_EXP);
  }
  if (!expFilled) throw new Error('Expiry field not found');

  await humanize(page);

  let cvcFilled = false;
  if (stripeFrames.length) {
    cvcFilled = await fillFrameInput(
      stripeFrames,
      [
        'input[name="cvc"]',
        'input[autocomplete="cc-csc"]',
        'input[data-elements-stable-field-name="cardCvc"]',
        'input[placeholder*="CVC"]',
      ],
      CARD_CVC,
    );
  }
  if (!cvcFilled) {
    cvcFilled = await fillPageInput(page, ['#cardCvc', 'input[name="cardCvc"]'], CARD_CVC);
  }
  if (!cvcFilled) throw new Error('CVC field not found');

  await humanize(page);

  await fillPageInput(
    page,
    [
      'input[name="billingName"]',
      'input[name="name"]',
      'input[autocomplete="cc-name"]',
      'input[placeholder*="Name"]',
    ],
    NAME,
  );

  await fillPageInput(page, ['#email', 'input[type="email"]', 'input[name="email"]', 'input[autocomplete="email"]'], EMAIL);

  // Address (country, line1, city, postal, state)
  // Try to expose manual address fields if they are hidden by a toggle button.
  const manualClicked = await clickButtonByText(page, ['手动输入地址', 'enter address manually']);
  if (manualClicked) await waitMs(400, 800);

  // Ensure address fields are visible; if still not, attempt once more to click.
  const line1Visible = await page.$('#billingAddressLine1');
  if (!line1Visible) {
    const retried = await clickButtonByText(page, ['手动输入地址', 'enter address manually']);
    if (retried) await waitMs(400, 800);
  }

  await selectOption(page, '#billingCountry', BILLING_COUNTRY);
  await waitMs(200, 600);

  await fillPageInput(page, ['#billingAddressLine1', 'input[name="billingAddressLine1"]'], BILLING_LINE1);
  await fillPageInput(page, ['#billingLocality', 'input[name="billingLocality"]'], BILLING_CITY);
  await fillPageInput(page, ['#billingPostalCode', 'input[name="billingPostalCode"]'], BILLING_POSTAL);
  await selectOption(page, '#billingAdministrativeArea', BILLING_STATE);

  await humanize(page);

  // Terms checkbox if present
  const terms = await page.$('#termsOfServiceConsentCheckbox');
  if (terms) {
    const checked = await page.$eval('#termsOfServiceConsentCheckbox', (el) => el.checked);
    if (!checked) {
      await terms.click();
      await waitMs(150, 400);
    }
  }

  const submitted = await clickSubmit(page);
  if (!submitted) throw new Error('Submit button not found');

  console.log('[INFO] Submitted, waiting for completion...');
  const outcome =
    (await Promise.race([
      page
        .waitForNavigation({ waitUntil: 'networkidle2', timeout: 45000 })
        .then(() => 'navigated'),
      page.waitForSelector('text/Success', { timeout: 45000 }).then(() => 'success-text'),
      page.waitForSelector('text/Thank you', { timeout: 45000 }).then(() => 'thankyou-text'),
    ]).catch(() => 'timeout')) || 'timeout';

  console.log(`[INFO] Outcome for ${url}: ${outcome}`);
}

// ---------------- Main ----------------
async function main() {
  const targets = await loadTargets(CHECKOUT_FILE);
  if (!targets.length) {
    throw new Error('No checkout URLs to process');
  }

  const seed = randomInt(1, 2 ** 31 - 1);
  const profileDir = await ensureDir(path.join(__dirname, 'profiles', String(seed)));

  const puppeteerExtra = addExtra(puppeteer);
  puppeteerExtra.use(StealthPlugin());

  const browser = await puppeteerExtra.launch({
    headless: HEADLESS,
    executablePath: CHROMIUM_PATH,
    userDataDir: profileDir,
    defaultViewport: {
      width: randomInt(1280, 1440),
      height: randomInt(820, 980),
    },
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-blink-features=AutomationControlled',
      '--disable-features=IsolateOrigins,site-per-process',
      '--mute-audio',
      '--lang=en-US',
      `--fingerprint=${seed}`,
    ],
  });

  const [firstPage] = await browser.pages();
  const page = firstPage || (await browser.newPage());
  page.setDefaultNavigationTimeout(60000);
  page.setDefaultTimeout(30000);
  await page.setUserAgent(
    process.env.USER_AGENT ||
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  );
  await page.setExtraHTTPHeaders({ 'Accept-Language': LANG_HEADER });

  for (const url of targets) {
    try {
      await processCheckout(page, url);
    } catch (err) {
      console.error(`[ERROR] ${url}: ${err.message}`);
    }
    await waitMs();
  }

  await browser.close();
  console.log('[INFO] All tasks complete.');
}

main().catch((err) => {
  console.error('[FATAL]', err);
  process.exit(1);
});
