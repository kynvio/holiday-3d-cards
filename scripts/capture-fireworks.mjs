import assert from 'node:assert/strict';
import sharp from 'sharp';

const viewport = { width: 1600, height: 900 };

/** The lighthouse's twelfth audit image. Read the presented WebGL frame in its animation callback. */
export async function captureFireworks(browser, base, filename, watch) {
  const page = await browser.newPage({ viewport, deviceScaleFactor: 2 });
  try {
    watch(page);
    await page.goto(base + '/lighthouse.html?play=1&qa=1&newyear=1');
    await page.waitForFunction(() => window.__kynvioQA?.getDiagnostics().frame >= 2);
    const frame = await page.evaluate(async () => {
      const qa = window.__kynvioQA;
      const canvas = document.querySelector('.holiday-viewport canvas');
      // Select the exterior scene state, then place the wide review camera without its fly-through.
      qa.setCameraPreset('exterior');
      qa.setCamera([6.3, 3.85, 20.1], [0, .65, 0]);
      const next = () => new Promise(resolve => requestAnimationFrame(resolve));
      let previous = await next();
      let age = 0;
      qa.triggerFireworks();
      // The host clamps simulation dt to 50 ms. Use the same clock for hardware and software GL.
      while (age < 1.67) {
        const now = await next();
        age += Math.min((now - previous) / 1000, .05);
        previous = now;
      }
      return { data: canvas.toDataURL('image/png'), age, diagnostics: qa.getDiagnostics() };
    });
    const pixels = Buffer.from(frame.data.split(',')[1], 'base64');
    const input = sharp(pixels);
    const { width, height } = await input.metadata();
    assert(width >= viewport.width && height >= viewport.height,
      'Print capture lost native resolution: ' + width + '×' + height);
    assert(frame.diagnostics.splats >= 2520, 'Expected a live firework in the capture');
    assert(frame.diagnostics.drawCalls <= 260 && frame.diagnostics.triangles <= 180000);
    const png = await input.resize(viewport.width, viewport.height, { fit: 'fill' }).png().toBuffer();
    const luma = await sharp(await sharp(png).greyscale().png().toBuffer()).stats();
    assert(luma.channels[0].stdev > 12, 'Blank firework capture');
    await sharp(png).toFile(filename);
    await page.evaluate(() => window.__kynvioQA.dispose());
    return { name: '12_newyear_fireworks', ...viewport, framebuffer: [width, height],
      simulationSeconds: frame.age, lumaStdDev: luma.channels[0].stdev, diagnostics: frame.diagnostics };
  } finally {
    await page.close();
  }
}
