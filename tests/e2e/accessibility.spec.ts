import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

const screens = ['', 'talk', 'conversation', 'languages', 'test', 'camera']

for (const locale of ['en-GB', 'fr-FR']) {
  for (const width of [390, 1280]) {
    test(`every screen follows the accessibility rules (${locale}, ${width} wide)`, async ({ browser }) => {
      const context = await browser.newContext({ locale, viewport: { width, height: 844 }, permissions: ['camera'] })
      const page = await context.newPage()
      for (const screen of screens) {
        await page.goto(`/#/${screen}`)
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
        const { violations } = await new AxeBuilder({ page }).analyze()
        const found = violations.map(({ id, nodes }) => `${screen}: ${id} ${nodes.map((node) => node.html).join(' ')}`)
        expect(found).toEqual([])
        const tooWide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
        expect(tooWide, `${screen} is wider than the display`).toBeLessThanOrEqual(0)
      }
      await context.close()
    })
  }
}

test('a conversation can be started with the keyboard only', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  const link = page.getByRole('link', { name: 'Have a conversation' })
  for (let i = 0; i < 12 && !(await link.evaluate((element) => element === document.activeElement)); i++) {
    await page.keyboard.press('Tab')
  }
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/#\/conversation$/)
})
