import { expect, test } from '@playwright/test'

const LETTERS = 'http://localhost:3000/letter_opener/'

// Flow 2: João Ferreira accepts one request of the seeded overlapping
// group. The seeds put that group (10:00, 10:00, 10:30) first, then a
// back-to-back pair (14:00, 15:00) on the same day.
test('a nutritionist accepts one of an overlapping group', async ({ page }) => {
  await page.goto('/nutritionists')
  await page.getByRole('link', { name: /João Ferreira/ }).click()

  const cards = page.getByRole('article')
  await expect(cards).toHaveCount(3)
  const group = await cards.getByRole('heading').allTextContents()
  await expect(cards.nth(2)).toContainText('10:30 am')

  await cards.first().getByRole('button', { name: 'Answer request' }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toContainText(
    'Accepting will reject 2 overlapping requests.',
  )
  await dialog.getByRole('button', { name: 'Accept' }).click()

  await expect(
    page.getByText('Request accepted · 2 overlapping requests rejected'),
  ).toBeVisible()
  // The group is gone; the back-to-back pair moved up and both stay.
  for (const name of group) {
    await expect(cards.getByRole('heading', { name })).toHaveCount(0)
  }
  await expect(cards.nth(0)).toContainText('2:00 pm')
  await expect(cards.nth(1)).toContainText('3:00 pm')

  // Sidekiq sends one email per answered request: 1 confirmed, 2 declined.
  await expect
    .poll(
      async () => {
        await page.goto(LETTERS)
        const subjects = await page.locator('body').innerText()
        return [
          subjects.match(/is confirmed/g)?.length ?? 0,
          subjects.match(/was declined/g)?.length ?? 0,
        ]
      },
      { timeout: 30_000 },
    )
    .toEqual([1, 2])
})
