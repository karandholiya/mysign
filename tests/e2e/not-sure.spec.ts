import { expect, test } from '@playwright/test'
import { pretendVoices, said, words } from './helpers'

// The camera shows a real person signing "touch", which the model takes for "snow".

test('asks instead of saying a wrong word, and speaks only after the choice', async ({ page }) => {
  await pretendVoices(page, [{ lang: 'en-US', localService: true }])
  await page.goto('/#/talk')
  const question = page.getByRole('group', { name: 'I’m not sure' })
  await expect(question).toBeVisible({ timeout: 45_000 })
  await expect(question.locator('.choice')).toHaveCount(3)
  expect(await said(page)).toEqual([])
  await expect(words(page)).toHaveCount(0)

  await question.getByRole('button', { name: 'touch' }).click()
  await expect(words(page)).toHaveText(['touch'])
  expect(await said(page)).toEqual(['touch'])
})

test('can be answered with the keyboard, also with "none of these"', async ({ page }) => {
  await pretendVoices(page, [{ lang: 'en-US', localService: true }])
  await page.goto('/#/talk')
  const question = page.locator('.question')
  await expect(question).toBeVisible({ timeout: 45_000 })
  await page.keyboard.press('Escape')
  await expect(question).toBeHidden()
  await expect(words(page)).toHaveCount(0)

  await expect(question).toBeVisible({ timeout: 45_000 }) // the video signs it again
  const second = await question.locator('.choice span').nth(1).textContent()
  await page.keyboard.press('2')
  await expect(words(page)).toHaveText([second!])
  expect(await said(page)).toEqual([second])
})
