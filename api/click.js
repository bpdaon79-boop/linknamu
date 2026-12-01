// /api/click
//   GET                누구나: 켜진 링크들의 클릭 수를 한 번에 {"clicks": {"링크 id": 숫자}}
//   POST {"id": "링크 id"}  방문자가 링크를 누를 때마다 그 링크의 클릭 수를 1 올린다.
const { getDb } = require('./_lib');

async function getClicks(res) {
  res.setHeader('Cache-Control', 'no-store');
  try {
    const db = await getDb();
    const [page, docs] = await Promise.all([
      db.collection('pages').findOne({ _id: 'main' }, { projection: { links: 1 } }),
      db.collection('clicks').find({}).toArray(),
    ]);
    // 꺼진 링크의 수는 관리 화면에서만 보이도록 켜진 링크만 내보낸다.
    const visible = page ? new Set(page.links.filter((l) => l.on).map((l) => l.id)) : null;
    const clicks = {};
    for (const d of docs) {
      if (!visible || visible.has(d._id)) clicks[d._id] = d.count || 0;
    }
    return res.status(200).json({ clicks });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: '클릭 수를 불러오지 못했습니다.' });
  }
}

async function addClick(req, res) {
  let body = req.body;
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch { body = {}; }
  }
  const id = String((body && body.id) || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40);
  if (!id) return res.status(400).end();
  try {
    const db = await getDb();
    // 실제로 있는 링크만 센다.
    const page = await db.collection('pages').findOne({ _id: 'main' }, { projection: { links: 1 } });
    const known = page ? page.links.some((l) => l.id === id) : true;
    if (known) {
      await db.collection('clicks').updateOne({ _id: id }, { $inc: { count: 1 } }, { upsert: true });
    }
    return res.status(204).end();
  } catch (err) {
    console.error(err);
    return res.status(500).end();
  }
}

module.exports = async (req, res) => {
  if (req.method === 'GET') return getClicks(res);
  if (req.method === 'POST') return addClick(req, res);
  res.setHeader('Allow', 'GET, POST');
  return res.status(405).end();
};
