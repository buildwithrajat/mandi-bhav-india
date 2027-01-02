export const slug = (name) => encodeURIComponent(name).replace(/%/g, "~");
export function organize(rows) {
  const states = new Map();
  for (const r of rows) {
    if (!states.has(r.state)) states.set(r.state, new Map());
    const districts = states.get(r.state);
    if (!districts.has(r.district)) districts.set(r.district, []);
    districts.get(r.district).push(r);
  }
  const hierarchy = [],
    districts = [];
  for (const [state, groups] of [...states].sort((a, b) =>
    a[0].localeCompare(b[0]),
  )) {
    const entry = { name: state, districts: [] };
    for (const [district, records] of [...groups].sort((a, b) =>
      a[0].localeCompare(b[0]),
    )) {
      const file = "districts/" + slug(state) + "/" + slug(district) + ".json";
      entry.districts.push({
        name: district,
        file,
        markets: [...new Set(records.map((r) => r.market))].sort(),
        count: records.length,
      });
      districts.push({ file, records });
    }
    hierarchy.push(entry);
  }
  return { hierarchy, districts };
}
