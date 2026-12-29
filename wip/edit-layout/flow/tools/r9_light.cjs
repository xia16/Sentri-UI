const V = require('./v1h.cjs');
(async () => {
  for (const b of process.argv.slice(2)) {
    const S = await V.open(b, 'lt'); const { page, close } = S; await page.waitForTimeout(6000);
    console.log(b, await page.evaluate(() => { const f = __flow, sc = f.scene, L = []; sc.traverse((o) => { if (o.isLight) L.push(o.type + ':' + (o.intensity || 0).toFixed(2) + ':' + (o.color ? o.color.getHexString() : '')); });
      let galv = null; sc.traverse((o) => { if (!galv && o.isMesh && o.material && o.material.name === 'galv') galv = o.material; });
      const any = []; sc.traverse((o) => { if (o.isMesh && o.material && o.material.color && any.length < 1 && o.geometry && o.geometry.type === 'CylinderGeometry') any.push(o.material.color.getHexString() + ' em ' + (o.material.emissive ? o.material.emissive.getHexString() : '-') + ' op ' + o.material.opacity); });
      return JSON.stringify({ lights: L, bg: sc.background && sc.background.getHexString ? sc.background.getHexString() : String(sc.background), fog: sc.fog ? sc.fog.color.getHexString() : null, tm: f.renderer.toneMapping, exp: f.renderer.toneMappingExposure, env: !!sc.environment, mat: any, ed: !!(f.FL && f.FL.ed) }); }));
    await close();
  }
})();
