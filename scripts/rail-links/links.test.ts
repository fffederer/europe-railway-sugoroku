import { describe, expect, it } from 'vitest';
import { buildRailGraph, findDirectLinks, linkKey, type OverpassElement, type Station } from './links';

// 緯度50度で経度0.1度は約7.2km。テストの線路は、緯度50度の上に東西に並べる。
const MAIN = { railway: 'rail', usage: 'main' };

/** 経度の並びから、点と1本の線路を作る。点の id は start から順に振る。 */
function line(wayId: number, start: number, lons: number[], tags: Record<string, string> = MAIN, lat = 50): OverpassElement[] {
  return wayThrough(wayId, lons.map((lon, i) => [start + i, lat, lon]), tags);
}

function station(name: string, lon: number, lat = 50): Station {
  return { name, lat, lon };
}

const OPTIONS = { radiusKm: 3, maxDetour: 1.25, nearMissKm: 8, maxViaRatio: 1.1 };

function pairs(links: { a: string; b: string }[]): string[] {
  return links.map(linkKey).sort();
}

describe('findDirectLinks', () => {
  it('1本の線路に並ぶ駅は、隣どうしだけがつながる', () => {
    const graph = buildRailGraph(line(1, 100, [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1.0]));
    const stations = [station('A', 0), station('B', 0.5), station('C', 1.0)];

    expect(pairs(findDirectLinks(graph, stations, OPTIONS))).toEqual(['A–B', 'B–C']);
  });

  it('ほかの駅を避ける道が、いちばん短い道より大きく遠回りなら、つながりとみなさない', () => {
    // A–B–C の本線と、A から北へ上がり C へ下りる遠回りの線(約180km、本線は約72km)。
    const graph = buildRailGraph([
      ...line(1, 100, [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1.0]),
      ...wayThrough(2, [[100, 50, 0], [200, 50.5, 0], [201, 50.5, 1.0], [110, 50, 1.0]]),
    ]);
    const stations = [station('A', 0), station('B', 0.5), station('C', 1.0)];

    expect(pairs(findDirectLinks(graph, stations, OPTIONS))).toEqual(['A–B', 'B–C']);
  });

  it('ほかの駅を経由してもほとんど遠くならない組は、つながりとみなさない', () => {
    // A–B–C の本線と、B の近くの円のすぐ外(北へ約4.4km)を通る A–C の別線。
    // 別線は本線より約1.14倍長いだけだが、B を経由する道と比べて短くはないので、A–C は B 経由とみなす。
    const graph = buildRailGraph([
      ...line(1, 100, [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1.0]),
      ...wayThrough(2, [[100, 50, 0], [200, 50.04, 0.1], [201, 50.04, 0.9], [110, 50, 1.0]]),
    ]);
    const stations = [station('A', 0), station('B', 0.5), station('C', 1.0)];

    expect(pairs(findDirectLinks(graph, stations, OPTIONS))).toEqual(['A–B', 'B–C']);
  });

  it('ほかの駅を経由すると十分に遠くなる組は、つながりとして残す', () => {
    // 三角形: A–C の本線(約72km)と、北の B を通る A–B–C の線(約49km+約49km)。
    const graph = buildRailGraph([
      ...line(1, 100, [0, 0.25, 0.5, 0.75, 1.0]),
      ...wayThrough(2, [[100, 50, 0], [200, 50.15, 0.25], [201, 50.3, 0.5], [202, 50.15, 0.75], [104, 50, 1.0]]),
    ]);
    const stations = [station('A', 0), station('B', 0.5, 50.3), station('C', 1.0)];

    const links = findDirectLinks(graph, stations, OPTIONS);

    expect(pairs(links)).toEqual(['A–B', 'A–C', 'B–C']);
    // 中心から中心で比べると、B 経由は (49+6)+(49+6)=約110km、A–C は 72+6=約78km: 比はおよそ1.41。
    const ac = links.find((l) => l.a === 'A' && l.b === 'C');
    expect(ac?.via).toBe('B');
    expect(ac?.viaRatio).toBeCloseTo(1.41, 1);
  });

  it('道が近くの円の外をかすめる駅を、すれすれの駅として挙げる', () => {
    // B は線路から北へ約6.7km。近くの円(3km)には入らないが、すれすれの範囲(8km)には入る。
    const graph = buildRailGraph(line(1, 100, [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1.0]));
    const stations = [station('A', 0), station('B', 0.5, 50.06), station('C', 1.0)];

    const links = findDirectLinks(graph, stations, OPTIONS);

    expect(links.map((l) => [l.a, l.b, l.nearMiss])).toEqual([['A', 'C', ['B']]]);
  });

  it('道が通る線路の名前を長い順に並べ、支線の割合を出す', () => {
    // A から東へ 0.6度は本線「Hauptbahn」、その先 0.4度は支線「Nebenbahn」。
    const graph = buildRailGraph([
      ...wayThrough(1, [[100, 50, 0], [101, 50, 0.3], [102, 50, 0.6]], { ...MAIN, name: 'Hauptbahn' }),
      ...wayThrough(2, [[102, 50, 0.6], [103, 50, 0.8], [104, 50, 1.0]], { railway: 'rail', usage: 'branch', name: 'Nebenbahn' }),
    ]);
    const stations = [station('A', 0), station('B', 1.0)];

    const [link] = findDirectLinks(graph, stations, OPTIONS);

    expect(link?.lines).toEqual(['Hauptbahn', 'Nebenbahn']);
    // 点から点までの約71.6kmのうち、支線は約28.6km。
    expect(link?.branchShare).toBeCloseTo(0.4, 2);
  });
});

describe('buildRailGraph が使う線路', () => {
  const stations = [station('A', 0), station('B', 0.5)];
  const linksOver = (tags: Record<string, string>) =>
    pairs(findDirectLinks(buildRailGraph(line(1, 100, [0, 0.1, 0.2, 0.3, 0.4, 0.5], tags)), stations, OPTIONS));

  it.each<Record<string, string>>([
    { usage: 'main' },
    { usage: 'branch' },
    { usage: 'main', highspeed: 'yes' },
  ])('本線・支線・高速新線はたどる: %o', (extra) => {
    expect(linksOver({ railway: 'rail', ...extra })).toEqual(['A–B']);
  });

  it.each<Record<string, string>>([
    { usage: 'main', service: 'siding' },
    { usage: 'main', service: 'yard' },
    { usage: 'branch', service: 'spur' },
    { usage: 'industrial' },
    { usage: 'freight' },
    { usage: 'military' },
    { usage: 'tourism' },
    { usage: 'main', 'railway:traffic_mode': 'freight' },
    { usage: 'main', railway: 'disused' },
  ])('側線・貨物線・観光鉄道・廃線はたどらない: %o', (extra) => {
    expect(linksOver({ railway: 'rail', ...extra })).toEqual([]);
  });
});

/** [id, 緯度, 経度] の並びで、点を共有できる線路を作る。 */
function wayThrough(wayId: number, points: [number, number, number][], tags: Record<string, string> = MAIN): OverpassElement[] {
  const nodes = points.map(([id, lat, lon]) => ({ type: 'node' as const, id, lat, lon }));
  return [...nodes, { type: 'way', id: wayId, nodes: nodes.map((n) => n.id), tags }];
}
