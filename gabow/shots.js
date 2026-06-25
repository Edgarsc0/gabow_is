const { chromium } = require("playwright");

const OUT = "/tmp/claude-1000/-home-edgar-gabow/0e1d7ef0-5186-41ad-a00b-3e98961ed729/scratchpad/shots";
const BASE = "http://localhost:3001";

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

  // Mock geocoding: no hay internet en este entorno (Google API bloqueada)
  await page.route("**/api/geocode*", async (route) => {
    const url = new URL(route.request().url());
    const query = url.searchParams.get("query");
    if (query) {
      await route.fulfill({
        json: {
          results: [
            { placeId: "ChIJ_ESCOM_FAKE", name: "ESCOM IPN, Av. Juan de Dios Bátiz, Lindavista, CDMX", lat: 19.504476, lng: -99.147763 },
          ],
        },
      });
    } else {
      await route.fulfill({ json: { placeId: "ChIJ_ESCOM_FAKE" } });
    }
  });

  await page.route("**/api/places*", async (route) => {
    await route.fulfill({
      json: {
        placeId: "ChIJ_ESCOM_FAKE",
        name: "ESCOM IPN",
        address: "Av. Juan de Dios Bátiz, Lindavista, CDMX",
        types: ["school"],
        rating: 4.5,
        userRatingCount: 1200,
        priceLevel: null,
        phone: null,
        website: "https://www.escom.ipn.mx",
        openingHours: [],
        openNow: true,
        businessStatus: "OPERATIONAL",
        summary: "Escuela Superior de Cómputo del IPN",
        photos: [],
        reviews: [],
        takeout: null,
        delivery: null,
        dineIn: null,
      },
    });
  });

  // 1. Vista global
  await page.goto(BASE, { waitUntil: "networkidle" });
  await page.waitForTimeout(3500);
  await page.screenshot({ path: `${OUT}/1-global.png` });

  // 2. Buscar ESCOM por geocoding y entrar
  await page.fill('input[type="text"]', "ESCOM IPN");
  await page.waitForTimeout(2500);
  const firstSuggestion = page.locator("ul li").first();
  if (await firstSuggestion.count()) {
    await firstSuggestion.click();
    await page.waitForTimeout(3000);
    await page.screenshot({ path: `${OUT}/2-resultado-busqueda.png` });

    const enterBtn = page.locator("text=Ver interior").first();
    if (await enterBtn.count()) {
      await enterBtn.click();
      await page.waitForTimeout(4000);
      await page.screenshot({ path: `${OUT}/3-escom-restringido.png` });

      // 4. click en un polígono de edificio (probar varios puntos del canvas)
      const canvas = page.locator("canvas").first();
      const box = await canvas.boundingBox();
      if (box) {
        await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
        await page.waitForTimeout(2500);
        await page.screenshot({ path: `${OUT}/4-edificio.png` });
      }

      // 5. Buscar salón (modo restringido)
      const searchInput = page.locator('input[type="text"]').first();
      await searchInput.fill("");
      await searchInput.fill("10");
      await page.waitForTimeout(1500);
      await page.screenshot({ path: `${OUT}/5-busqueda-salon-sugerencias.png` });
      const roomSuggestion = page.locator("ul li").first();
      if (await roomSuggestion.count()) {
        await roomSuggestion.click();
        await page.waitForTimeout(2500);
        await page.screenshot({ path: `${OUT}/6-salon-resaltado.png` });
      }
    }
  } else {
    await page.screenshot({ path: `${OUT}/2-sin-sugerencias.png` });
  }

  await browser.close();
})();
