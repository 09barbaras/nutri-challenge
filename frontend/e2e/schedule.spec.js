import { expect, test } from '@playwright/test'

// Flow 1: a patient finds a nutritionist by service and asks for an
// appointment.
test('a patient searches and requests an appointment', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('searchbox', { name: 'Name or service' }).fill('follow')
  // The unfiltered list stays (dimmed, aria-busy) until the search
  // answers, so wait for that answer before picking a card.
  const searched = page.waitForResponse((response) =>
    response.url().includes('q=follow'),
  )
  await page.getByRole('button', { name: 'Search' }).click()
  await searched
  await expect(page.locator('[aria-busy="true"]')).toHaveCount(0)

  const card = page.getByRole('article').first()
  const nutritionist = await card.getByRole('heading').textContent()
  await card.getByRole('button', { name: 'Schedule appointment' }).click()

  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Name').fill('Ana Silva')
  await dialog.getByLabel('Email').fill('ana.e2e@example.com')
  // The first open day two months ahead: clear of every seeded request
  // (all within the next week), so this booking never joins the
  // overlapping group flow 2 accepts, whichever flow runs first.
  for (let month = 0; month < 2; month++) {
    await dialog.getByRole('button', { name: /next month/i }).click()
  }
  await dialog.locator('[role=grid] button:enabled').first().click()
  await dialog.getByLabel('Time').selectOption({ index: 1 })
  await dialog.getByRole('button', { name: 'Request appointment' }).click()

  await expect(
    dialog.getByRole('heading', { name: `Request sent to ${nutritionist}` }),
  ).toBeVisible()
  await expect(dialog).toContainText(
    "We'll email you at ana.e2e@example.com when it's answered.",
  )
})
