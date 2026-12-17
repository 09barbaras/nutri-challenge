import { expect, test } from '@playwright/test'

// Flow 3: a patient switches the app to Portuguese from the footer, and
// a reload keeps it. Read-only: it changes nothing in the database.
test('a patient switches the app to Portuguese', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  await expect(page.getByRole('button', { name: 'Search' })).toBeVisible()

  await page
    .getByRole('contentinfo')
    .getByRole('combobox', { name: 'Language' })
    .selectOption('Português')

  await expect(page.locator('html')).toHaveAttribute('lang', 'pt')
  await expect(page.getByRole('button', { name: 'Pesquisar' })).toBeVisible()
  const card = page.getByRole('article').first()
  await expect(
    card.getByRole('button', { name: 'Pedir consulta' }),
  ).toBeVisible()
  // pt-PT prices: a decimal comma and the euro sign after the amount.
  await expect(card).toContainText(/\d+,\d{2}\s€/)

  await page.reload()

  await expect(page.locator('html')).toHaveAttribute('lang', 'pt')
  await expect(page.getByRole('combobox', { name: 'Idioma' })).toHaveValue('pt')
  await expect(page.getByRole('button', { name: 'Pesquisar' })).toBeVisible()
})
