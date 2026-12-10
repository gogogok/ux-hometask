import { expect, test, type Page } from '@playwright/test';

const quote = 'A test quote from the API';
async function login(page: Page, name: string) {
  await page.getByLabel('Имя', { exact: true }).fill(name);
  await page.getByRole('button', { name: 'Войти в дневник' }).click();
  await expect(page.getByRole('heading', { name: /Что ты чувствуешь/ })).toBeVisible();
}
async function mockQuote(page: Page) {
  await page.route('https://dummyjson.com/quotes/random', route => route.fulfill({ json: { quote, author: 'Test Author' } }));
}

test('smoke: запись эмоций и цитаты сохраняется после перезагрузки', async ({ page }) => {
  await mockQuote(page);
  await page.goto('./');
  await login(page, 'Тестовый пользователь');
  const slider = page.getByRole('slider', { name: 'Радость' });
  await slider.focus();
  await page.keyboard.press('Home');
  await page.keyboard.press('ArrowRight');
  await expect(slider).toHaveAttribute('aria-valuenow', '1');
  await page.getByLabel('Что повлияло на это состояние?').fill('Тестовая запись');
  await page.getByRole('button', { name: 'Сохранить колбу за сегодня' }).click();
  await page.getByRole('button', { name: 'Цитаты', exact: true }).click();
  await expect(page.getByText(quote)).toBeVisible();
  await page.getByRole('button', { name: 'Сохранить цитату', exact: true }).click();
  await page.getByRole('button', { name: 'Календарь', exact: true }).click();
  await expect(page.locator('.calendar-detail')).toContainText('Тестовая запись');
  await expect(page.locator('.calendar-detail')).toContainText(quote);
  await page.reload();
  await expect(page.locator('.calendar-detail')).toContainText('Тестовая запись');
  await expect(page.locator('.calendar-detail')).toContainText(quote);
  await expect(page.locator('.calendar-detail')).toContainText('Комментарий не добавлен');
});

test('черновик восстанавливается, но не создаёт запись в календаре', async ({ page }) => {
  await page.goto('./');
  await login(page, 'Черновик');
  await page.getByLabel('Что повлияло на это состояние?').fill('Несохранённая мысль');
  await page.reload();
  await expect(page.getByLabel('Что повлияло на это состояние?')).toHaveValue('Несохранённая мысль');
  await page.getByRole('button', { name: 'Календарь', exact: true }).click();
  await expect(page.getByText('В этот день пока нет записи')).toBeVisible();
});

test('записи разных локальных профилей разделены', async ({ page }) => {
  await page.goto('./');
  await login(page, 'Первый');
  await page.getByLabel('Что повлияло на это состояние?').fill('Запись первого');
  await page.getByRole('button', { name: 'Сохранить колбу за сегодня' }).click();
  await page.getByRole('button', { name: 'Выйти из дневника' }).click();
  await login(page, 'Второй');
  await page.getByRole('button', { name: 'Календарь', exact: true }).click();
  await expect(page.getByText('В этот день пока нет записи')).toBeVisible();
  await expect(page.getByText('Запись первого')).toHaveCount(0);
  await page.getByRole('button', { name: 'Выйти из дневника' }).click();
  await login(page, 'Первый');
  await page.getByRole('button', { name: 'Календарь', exact: true }).click();
  await expect(page.locator('.calendar-detail')).toContainText('Запись первого');
});

test('ошибка API и повторная загрузка цитаты', async ({ page }) => {
  let requests = 0;
  await page.route('https://dummyjson.com/quotes/random', route => {
    requests += 1;
    return requests === 1 ? route.fulfill({ status: 503 }) : route.fulfill({ json: { quote, author: 'Test Author' } });
  });
  await page.goto('./');
  await login(page, 'API тест');
  await page.getByRole('button', { name: 'Цитаты', exact: true }).click();
  await expect(page.locator('blockquote')).toContainText('Не удалось загрузить мысль');
  await expect(page.getByRole('button', { name: 'Сохранить цитату' })).toBeDisabled();
  await page.getByRole('button', { name: 'Другая мысль' }).click();
  await expect(page.getByText(quote)).toBeVisible();
});
