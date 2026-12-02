import { test, expect } from '@playwright/test';

test('reads the design-change handoff on mobile as a returning reader', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  // Model a returning reader who has already dismissed the welcome guide.
  await page.addInitScript(() => localStorage.setItem('flowops-welcome-dismissed', 'true'));
  await page.goto('/flows/design-change');
  const reader = page.getByRole('region', { name: '業務の手順' });
  await expect(reader).toBeVisible();
  await expect(page.getByRole('button', { name: '手順', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true'
  );
  const evidence = reader.locator('summary').filter({ hasText: '必須証跡はそろっているか' });
  await expect(evidence).toContainText('担当：設計リーダー');
  await evidence.click();
  const returnLink = reader.getByRole('link', { name: '差し戻し（不足証跡の追加依頼）' });
  await expect(returnLink).toBeVisible();
  await returnLink.click();
  await expect(page).toHaveURL(/#flow-step-return_to_requester$/);
  const returnStep = reader.locator('summary').filter({ hasText: '差し戻し（不足証跡の追加依頼）' });
  await expect(returnStep).toBeInViewport();
  await returnStep.click();
  await expect(reader.getByRole('link', { name: '設計変更申請', exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  await page.getByRole('button', { name: '全体図', exact: true }).click();
  await expect(page.locator('.react-flow').first()).toBeVisible();
  await expect(reader).toHaveCount(0);
});
