const { chromium } = require("playwright");
(async () => {
  const [wh, d, ...ids] = process.argv.slice(2);
  const [w, h] = wh.split("x").map(Number);
  const b = await chromium.launch({
    args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
  });
  const pg = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: +d });
  pg.on("pageerror", (e) => console.log("PE", e.message));
  await pg.goto("http://127.0.0.1:5210/#" + ids[0] + ",0.5");
  await pg.waitForFunction("window.pronto", null, { timeout: 60000 });
  await pg.waitForTimeout(1500);
  console.log(
    await pg.evaluate(async () => {
      const m =
        await import("/@fs/home/user/lava-jato-do-tadeu/src/components/site/visita/roteiro.ts");
      for (const c of Object.values(m.CAMERAS)) delete c.passeio;
      const { scene } = st();
      const gr = scene.children.find(
        (o) => o.isGroup && o.children.some((c) => c.isDirectionalLight),
      );
      const cs = gr.children,
        s = cs.findIndex((c) => c.geometry?.type === "PlaneGeometry");
      const f = cs.slice(s + 1);
      window.esconde = f.slice(2, 8);
      p.naMao = () => true;
      Math.exp = () => 0;
      window.q = 0;
      scene.onBeforeRender = () => {
        window.q++;
        esconde.forEach((o) => (o.visible = false));
      };
      return s + " de " + cs.length + " " + f.length;
    }),
  );
  for (const i of ids)
    for (const [nome, f] of [
      ["antes", i === "3" ? 0.42 : -0.6],
      ["depois", 1.6],
    ]) {
      for (const [l, k] of [
        [+i < 6 ? 9 : 4, 0.5],
        [+i, f],
      ]) {
        await pg.evaluate(
          ([l, k]) => {
            window.vai(l, k);
            window.q = 0;
          },
          [l, k],
        );
        await pg.waitForFunction(
          () => {
            if (q < 3) st().invalidate();
            return q >= 3;
          },
          null,
          { timeout: 30000, polling: 50 },
        );
      }
      await pg.waitForTimeout(150);
      await pg.screenshot({ path: `w-${wh}-${i}-${nome}.png`, timeout: 60000 });
    }
  await b.close();
})();
