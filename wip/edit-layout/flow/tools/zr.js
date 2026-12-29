(() => { const f = __flow; return JSON.stringify(f.M().zones.map((z) => ({ id: z.id, name: z.name, r: f.rectOf("zone", z.id) })).concat([{ road: f.pathRoad() }])); })()
