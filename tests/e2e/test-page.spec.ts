import { readFileSync } from 'node:fs'
import { expect, test } from '@playwright/test'
import { pretendVoices, said } from './helpers'

test('counts what the app would have said, without speaking', async ({ page }) => {
  await pretendVoices(page, [{ lang: 'en-US', localService: true }])
  await page.goto('/#/test')
  await expect(page.getByText('Make this sign (1 / 10)')).toBeVisible()
  // The person in the test video always signs "girl".
  await expect(page.locator('.test__last')).toContainText('would say “girl”', { timeout: 60_000 })
  await expect(page.getByText('Make this sign (2 / 10)')).toBeVisible()

  await page.getByRole('button', { name: 'Skip to the movements' }).click()
  const spoke = page.locator('tr[data-name=spokeForNothing]')
  await expect(spoke).toContainText('1 of 1', { timeout: 60_000 })
  // One attempt says almost nothing, and the page admits it.
  await expect(spoke).toContainText('probably 21% to 100%')
  await page.getByRole('button', { name: 'Show the results' }).click()
  await expect(page.getByText('Finished. Here are your results.')).toBeVisible()

  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Save the results as a file' }).click()
  const result = JSON.parse(readFileSync(await (await download).path(), 'utf8'))
  expect(result.language).toBe('american')
  expect(result.attempts.at(-1)).toEqual({ wanted: null, spoke: true, answers: ['girl'] })
  expect(await said(page)).toEqual([])
})
