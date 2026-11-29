"""Live access regression: run with a fresh temporary player session.

Run lovable auth-session --json --create-test-user first, then this file.
Requires an existing shared message; never changes existing messages.
"""
import asyncio
import uuid
from playwright.async_api import async_playwright
from lovable_playwright_defaults import signed_in_context


async def read_messages(page):
    return await page.evaluate("""async () => {
      const {supabase} = await import('/src/integrations/supabase/client.ts');
      const {data,error} = await supabase.from('world_messages').select('id');
      if (error) throw new Error('Chat access request failed');
      return data.length;
    }""")


async def main():
    async with async_playwright() as playwright:
        browser = await playwright.chromium.launch(headless=True)
        context = await signed_in_context(browser)
        page = await context.new_page()
        await page.goto('http://localhost:8080', wait_until='networkidle')
        await page.get_by_label('YOUR NAME', exact=True).wait_for()
        assert await read_messages(page) == 0, 'Account without character exposed messages'
        print('PASS: signed-in account without character cannot read chat')

        name = 'Chat' + uuid.uuid4().hex[:10]
        await page.get_by_label('YOUR NAME', exact=True).fill(name)
        await page.get_by_role('button', name='Save & enter', exact=True).click()
        await page.get_by_role('button', name=f'Character {name}', exact=True).wait_for()
        assert await read_messages(page) > 0, 'Player cannot read existing shared messages'
        print('PASS: player can read messages from other players')

        for location in ['Cathedral', 'The Coven', 'Mail', 'Hall of Fame']:
            await page.get_by_role('button', name=location, exact=True).click()
            await page.get_by_role('button', name='World Chat', exact=True).click()
            await page.locator('.chat-messages p strong').first.wait_for()
            print(f'PASS: shared messages visible in {location}')
            await page.get_by_role('button', name='Close world chat').click()

        await page.reload(wait_until='networkidle')
        assert await read_messages(page) > 0, 'Player access did not survive reload'
        print('PASS: player access survives reload')
        await browser.close()


asyncio.run(main())