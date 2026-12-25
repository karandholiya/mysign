import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'
import { SUMMARY_SIZE, writePack } from '../../src/languages/pack'
import { words } from './helpers'

/** A made-up language. All its signs are exactly the same, and it is sure when `chance` is 0. */
const smallPack = (id: string, signs = ['one'], chance = 0) =>
  writePack({
    id,
    name: { en: 'Tiny Sign Language', fr: 'Petite langue des signes' },
    speech: 'en-GB',
    limits: { score: -100, chance },
    credit: 'Made up for a test',
    signs: signs.map((text) => ({ text })),
    layer: {
      squeeze: new Float32Array(SUMMARY_SIZE).fill(1),
      middle: Float32Array.of(0),
      directions: new Float32Array(signs.length).fill(1),
      belongsTo: signs.map((_, index) => index),
    },
  })

const card = (page: Page, name: string) =>
  page.locator('.card').filter({ has: page.getByRole('heading', { name }) })

test('choosing a language, and finding a sign in it', async ({ page }) => {
  await page.goto('/#/languages')
  await expect(page.getByRole('heading', { name: 'Signs in American Sign Language' })).toBeVisible()
  await expect(card(page, 'Indian Sign Language')).toContainText('first guess right 88%')
  await card(page, 'Indian Sign Language').getByRole('button', { name: 'Use this language' }).click()
  await expect(page.getByRole('heading', { name: 'Signs in Indian Sign Language' })).toBeVisible()
  await page.getByLabel('Search').fill('THANK')
  await expect(page.locator('.sign-list li')).toHaveText(['thank you'])
  await expect(page.getByText('1 sign', { exact: true })).toBeVisible()
  await page.getByLabel('Search').fill('qqq')
  await expect(page.getByText('No sign found')).toBeVisible()

  await page.goto('/')
  await page.reload()
  await expect(page.locator('.home__language')).toContainText('Indian Sign Language')
})

test('warns about signs that are easy to mix up', async ({ page }) => {
  const sign = (word: string) =>
    page.locator('.sign-list li').filter({ hasText: new RegExp(`^${word}`) })
  await page.goto('/#/languages')
  await expect(sign('awake')).toContainText('looks like wake')
  await card(page, 'Indian Sign Language').getByRole('button', { name: 'Use this language' }).click()
  await expect(sign('cold')).toContainText('looks like winter')
  await expect(sign('laptop')).toHaveText('laptop')
})

test('finds words without their accents, and shows when there are several signs', async ({ page }) => {
  await page.goto('/#/languages')
  await card(page, 'French Belgian Sign Language').getByRole('button', { name: 'Use this language' }).click()
  await expect(page.getByText('2 ways to sign it').first()).toBeVisible()
  await page.getByLabel('Search').fill('ECOLE')
  await expect(page.locator('.sign-list li')).toContainText(['école'])
})

test('says so when it is not sure because two signs look alike', async ({ page }) => {
  await page.goto('/#/languages')
  await page.getByLabel('Choose a .mysign file').setInputFiles({
    name: 'twins.mysign',
    mimeType: '',
    buffer: Buffer.from(smallPack('twins', ['one', 'two'], 0.9)),
  })
  await expect(page.getByText('Tiny Sign Language was added')).toBeVisible()
  await page.goto('/#/talk')
  await expect(page.getByRole('group', { name: 'These signs look alike' })).toBeVisible({ timeout: 60_000 })
  await expect(page.locator('.choice')).toHaveCount(2)
})

for (const name of ['Indian Sign Language', 'French Belgian Sign Language']) {
  test(`recognises movements with the language pack: ${name}`, async ({ page }) => {
    await page.goto('/#/languages')
    await card(page, name).getByRole('button', { name: 'Use this language' }).click()
    await page.goto('/#/talk')
    await expect(page.getByRole('heading', { name })).toBeVisible()
    // The person in the test video makes an American sign, so either answer is fine here.
    await expect(words(page).or(page.locator('.choice')).first()).toBeVisible({ timeout: 60_000 })
  })
}

test('adding a language from a file, using it and removing it', async ({ page }) => {
  await page.goto('/#/languages')
  await page.getByLabel('Choose a .mysign file').setInputFiles({
    name: 'tiny.mysign',
    mimeType: '',
    buffer: Buffer.from(smallPack('tiny')),
  })
  await expect(page.getByText('Tiny Sign Language was added')).toBeVisible()

  await page.goto('/#/talk')
  await page.reload()
  await expect(words(page).first()).toHaveText('one', { timeout: 60_000 })

  await page.goto('/#/languages')
  await page.getByRole('button', { name: 'Remove' }).click()
  await expect(page.getByRole('heading', { name: 'Tiny Sign Language' })).toHaveCount(0)
  await expect(page.getByRole('heading', { name: 'Signs in American Sign Language' })).toBeVisible()
})

test('a language that was added before it came with the app is shown once', async ({ page }) => {
  await page.goto('/#/languages')
  await expect(card(page, 'Indian Sign Language')).toHaveCount(1)
  await page.evaluate(
    (bytes) =>
      new Promise<void>((done, fail) => {
        const request = indexedDB.open('mysign-packs', 1)
        request.onsuccess = () => {
          const transaction = request.result.transaction('packs', 'readwrite')
          transaction.objectStore('packs').put(Uint8Array.from(bytes).buffer, 'indian')
          transaction.oncomplete = () => done()
          transaction.onabort = () => fail(transaction.error)
        }
      }),
    [...new Uint8Array(smallPack('indian'))],
  )
  await page.reload()
  await expect(card(page, 'Indian Sign Language')).toHaveCount(1)
  await expect(page.getByRole('heading', { name: 'Tiny Sign Language' })).toHaveCount(0)
})

test('a saved pack is a real pack, and wrong files are refused', async ({ page }) => {
  await page.goto('/#/languages')
  const download = page.waitForEvent('download')
  await card(page, 'Indian Sign Language').getByRole('button', { name: 'Save as a file' }).click()
  const file = await download
  expect(file.suggestedFilename()).toBe('indian.mysign')
  const input = page.getByLabel('Choose a .mysign file')
  // Sent as bytes: the path of a download can be too long for Chrome on Windows.
  const buffer = readFileSync(await file.path())
  await input.setInputFiles({ name: 'indian.mysign', mimeType: '', buffer })
  await expect(page.getByText('already comes with MySign')).toBeVisible()

  await input.setInputFiles({ name: 'photo.mysign', mimeType: '', buffer: Buffer.from('not a pack') })
  await expect(page.getByText('not a MySign language pack')).toBeVisible()
})
