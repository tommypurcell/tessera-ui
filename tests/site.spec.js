import { expect, test } from '@playwright/test'

test.describe('Next.js site', () => {
  test('copies the agent skill from the navigation', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write'])
    await page.goto('/')

    const copySkill = page.getByRole('button', { name: 'Copy SKILL.md' })
    await expect(copySkill).toBeVisible()
    await copySkill.click()
    await expect(copySkill).toContainText('Copied')
    await expect
      .poll(() => page.evaluate(() => navigator.clipboard.readText()))
      .toContain('name: tessera-ui')

    await expect(page.getByRole('link', { name: 'Open SKILL.md' })).toHaveAttribute(
      'href',
      '/SKILL.md',
    )
  })

  test('renders catalog pages with component previews', async ({ page }) => {
    await page.goto('/components/application/accordions')
    await expect(page).toHaveTitle('Free Tailwind CSS Accordions | Tessera UI')
    // Light and dark previews are both in the page; the light one shows in light mode.
    const previewFrame = page.locator('#component-1 iframe[title="Base"]')
    await expect(previewFrame).toBeVisible()
    await expect(previewFrame.contentFrame().locator('body')).toContainText(
      'What are the basic features?',
    )
    await expect
      .poll(async () =>
        Number.parseFloat(await previewFrame.evaluate((frame) => getComputedStyle(frame).height)),
      )
      .toBeGreaterThanOrEqual(250)
  })

  test('renders full blog content in the document', async ({ page }) => {
    await page.goto('/blog/how-agents-should-retrieve-ui-component-source-safely')
    await expect(
      page.getByRole('heading', { name: 'How Agents Should Retrieve UI Component Source Safely' }),
    ).toBeVisible()
    await expect(
      page.getByText(
        'Giving a coding agent access to component source should not mean allowing it to',
      ),
    ).toBeVisible()
  })

  test('offers HTML, JSX, and TSX code formats without changing the source preview', async ({
    page,
  }) => {
    await page.goto('/components/application/accordions')
    await page.locator('#component-1').getByRole('tab', { name: 'Code' }).click()

    const codeFormatTabs = page.getByRole('tablist', { name: 'Code format' }).first()
    await expect(codeFormatTabs.getByRole('tab', { name: 'HTML' })).toHaveAttribute(
      'aria-selected',
      'true',
    )
    await expect(page.getByRole('tabpanel').first()).toContainText('class=')

    await codeFormatTabs.getByRole('tab', { name: 'JSX' }).click()
    await expect(page.getByRole('tabpanel').first()).toContainText('className=')

    await codeFormatTabs.getByRole('tab', { name: 'TSX' }).click()
    await expect(page.getByRole('tabpanel').first()).toContainText('export type AccordionBaseProps')
  })

  test('uses a registry TSX source for components beyond accordions', async ({ page }) => {
    await page.goto('/components/application/modals')
    await page.locator('#component-1').getByRole('tab', { name: 'Code' }).click()
    await page.getByRole('tab', { name: 'TSX' }).first().click()

    await expect(page.getByRole('tabpanel').first()).toContainText(
      'export type ModalsVariant1Props',
    )
  })

  test('opens search with Command+K and searches on Enter', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByRole('button', { name: 'Open search' })).toBeVisible()
    await page.keyboard.press('Meta+k')
    const dialog = page.locator('[data-search-dialog]')
    await expect(dialog).toBeVisible()
    const dialogBox = await dialog.boundingBox()
    const viewport = page.viewportSize()
    expect(dialogBox).not.toBeNull()
    expect(viewport).not.toBeNull()
    expect(Math.abs(dialogBox.x + dialogBox.width / 2 - viewport.width / 2)).toBeLessThan(2)
    const input = dialog.getByPlaceholder('Search components, SwiftUI and pages')
    await expect(input).toBeFocused()
    await input.fill('pie')
    await expect(dialog.getByText('Charts', { exact: true })).toBeVisible()
    // Enter opens the top result, a component page (today Donut Chart for "pie").
    await input.press('Enter')
    await expect(page).toHaveURL(/\/components\/application\/[a-z-]+\/?$/)
  })

  test('generates a dark-mode result in the browser', async ({ page }) => {
    await page.goto('/tools/dark-mode-generator')
    const input = page.getByLabel('Source HTML')
    await input.fill('<div class="bg-white text-gray-900">Text</div>')
    await page.getByRole('button', { name: 'Generate dark-mode variant' }).click()
    await expect(page.getByLabel('Generated HTML')).toHaveValue(/dark:bg-black/)
  })

  test('theme playground restyles the preview, updates the CSS and shares the theme in the URL', async ({ page }) => {
    await page.goto('/tools/theme-playground')
    const preview = page.getByTestId('theme-preview')
    const codePanel = page.locator('#theme-code-panel')
    await expect(codePanel).toContainText('--color-brand: #4f46e5;')

    await page.getByRole('radiogroup', { name: 'Accent' }).getByRole('radio', { name: 'Rose' }).click()
    await expect(codePanel).toContainText('--color-brand: #e11d48;')
    await expect
      .poll(() => preview.evaluate((element) => element.style.getPropertyValue('--color-brand')))
      .toBe('#e11d48')
    await expect(page).toHaveURL(/accent=rose/)

    await page.getByRole('radiogroup', { name: 'Mode' }).getByRole('radio', { name: 'Ink' }).click()
    await expect(codePanel).toContainText('--color-surface: #0d0d0f;')

    await page.reload()
    await expect(codePanel).toContainText('--color-brand: #e11d48;')
    await expect(page.getByRole('radiogroup', { name: 'Mode' }).getByRole('radio', { name: 'Ink' })).toHaveAttribute('aria-checked', 'true')

    await page.getByRole('button', { name: 'Reset' }).click()
    await expect(codePanel).toContainText('--color-brand: #4f46e5;')
    await expect(page).not.toHaveURL(/accent=/)
  })
})

test('switches the site to persistent dark mode', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Switch to dark mode' }).click()

  await expect(page.locator('html')).toHaveClass(/dark/)
  await expect(page.getByRole('button', { name: 'Switch to light mode' })).toBeVisible()
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem('tessera-ui-theme')))
    .toBe('dark')
})

test('uses authored dark component variants when dark mode is active', async ({ page }) => {
  await page.goto('/components/application/accordions')
  // Each variant has a light and a dark section; the theme shows one of them.
  await expect(page.locator('#component-1')).toBeVisible()
  await expect(page.locator('#component-1-dark')).toBeHidden()

  await page.getByRole('button', { name: 'Switch to dark mode' }).click()

  await expect(page.locator('#component-1-dark')).toBeVisible()
  await expect(page.locator('#component-1')).toBeHidden()
})

test('links to the marketing collection and renders the signal marquee', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Components' }).click()
  await expect(page.getByRole('link', { name: /^Marketing / })).toHaveAttribute(
    'href',
    '/components/marketing/',
  )
  await page.goto('/components/marketing')
  await expect(page.getByRole('heading', { name: 'Marketing', exact: true }).first()).toBeVisible()

  // The sidebar links it too; check the card in the page.
  await expect(page.locator('#main-content').getByRole('link', { name: 'Signal Marquee', exact: true })).toHaveAttribute(
    'href',
    '/components/marketing/marquee/',
  )
  await page.goto('/components/marketing/marquee')
  await expect(page.getByRole('heading', { name: 'Signal ribbon' })).toBeVisible()
  await expect(page.locator('iframe[title="Signal ribbon"]')).toBeVisible()
})

test('renders original custom button variants', async ({ page }) => {
  await page.goto('/components/application/buttons')

  await expect(page.getByRole('heading', { name: 'Buttons' }).first()).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Primary actions' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Secondary actions' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Icon actions' })).toBeVisible()
  await expect(page.locator('iframe[title="Primary actions"]')).toBeVisible()
})

test('renders the original transcript ribbon', async ({ page }) => {
  await page.goto('/components/marketing/transcript-ribbon')

  await expect(page.getByRole('heading', { name: 'Transcript Ribbon' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Conversation flow' })).toBeVisible()
  await expect(
    page.locator('iframe[title="Conversation flow"]'),
  ).toBeVisible()
})

test('renders the original phone mockup', async ({ page }) => {
  await page.goto('/components/marketing/phone-mockup')

  await expect(page.getByRole('heading', { name: 'Phone Mockup' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Studio phone' })).toBeVisible()
  await expect(page.locator('iframe[title="Studio phone"]')).toBeVisible()
})

test('renders the original laptop mockup', async ({ page }) => {
  await page.goto('/components/marketing/laptop-mockup')

  await expect(page.getByRole('heading', { name: 'Laptop Mockup' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Studio laptop' })).toBeVisible()
  await expect(page.locator('iframe[title="Studio laptop"]')).toBeVisible()
})

test('links to Building Blocks and renders its Tailwind-first primitives', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Components' }).click()
  await page.getByRole('link', { name: /^Building Blocks / }).click()
  await expect(page.getByRole('heading', { name: 'Building Blocks' }).first()).toBeVisible()

  await page.locator('#main-content').getByRole('link', { name: 'Dots', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Color dot' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Status dot' })).toBeVisible()
  await expect(page.locator('iframe[title="Color dot"]')).toBeVisible()
})

test('renders the action building blocks', async ({ page }) => {
  await page.goto('/components/building-blocks/actions')
  await expect(page.getByRole('heading', { name: 'Button', exact: true })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Drag Handle' })).toBeVisible()
  await expect(page.locator('iframe[title="Button"]')).toBeVisible()
})

test('renders the atom library building blocks', async ({ page }) => {
  await page.goto('/components/building-blocks/atoms')
  await expect(page.getByRole('heading', { name: 'Signals', exact: true })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Inputs', exact: true })).toBeVisible()
  await expect(page.locator('iframe[title="Signals"]')).toBeVisible()
})

test('renders neobrutalism select previews without a nested 404 page', async ({ page }) => {
  await page.goto('/components/neobrutalism/selects')

  const previewFrame = page.locator('#component-1 iframe[title="Base"]')
  await expect(previewFrame).toBeVisible()
  await expect(previewFrame.contentFrame().getByLabel('Headliner')).toBeVisible()
  await expect(previewFrame.contentFrame().getByRole('heading', { name: 'Page not found' })).toHaveCount(
    0,
  )
})

test('sends Copy on a Pro piece in the quick look to pricing', async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() =>
    window.dispatchEvent(
      new CustomEvent('tessera:quicklook', { detail: { kind: 'web', slug: 'agent-swarm', category: 'application', from: 'hero' } }),
    ),
  )
  const panel = page.locator('.quick-panel')
  await expect(panel.locator('.quick-tag')).toHaveText('Pro')
  await panel.getByRole('button', { name: 'Copy install' }).click()
  await expect(page).toHaveURL(/\/pricing\/?$/)
})

test('serves the agent map: llms.txt, a section, a contract and the docs page', async ({ page, request }) => {
  const layerZero = await (await request.get('/llms.txt')).text()
  expect(layerZero).toContain('/context/charts.md')
  expect(layerZero).toContain('/context/form-inputs.md')

  const sectionMap = await (await request.get('/context/ai-and-agents.md')).text()
  expect(sectionMap).toContain('`application-agent-swarm`')

  const contract = await request.get('/context/ai-and-agents/application-agent-swarm.md')
  expect(contract.ok()).toBe(true)
  expect(await contract.text()).toContain('## Use when')

  await page.goto('/docs/agents')
  await expect(page.getByRole('heading', { name: 'Agent map', exact: true })).toBeVisible()
  await expect(page.getByRole('link', { name: /Charts and visualization/ })).toHaveAttribute('href', '/context/charts.md')
})

test('renders docs pages with their navigation and a Markdown version', async ({ page, request }) => {
  await page.goto('/docs/installation')
  await expect(page).toHaveTitle('Installation · Docs | Tessera UI')
  await expect(page.getByRole('heading', { level: 1, name: 'Installation' })).toBeVisible()
  await expect(page.getByRole('navigation', { name: 'Docs', exact: true }).getByRole('link', { name: 'Installation' })).toHaveAttribute(
    'aria-current',
    'page',
  )

  await page.getByRole('navigation', { name: 'More docs' }).getByRole('link', { name: /CLI reference/ }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'CLI reference' })).toBeVisible()

  const markdown = await request.get('/docs/installation/markdown.md')
  expect(await markdown.text()).toContain('# Installation')
})
