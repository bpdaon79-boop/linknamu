// /api/click  POST {"id": "링크 id"}
// 방문자가 링크를 누를 때마다 그 링크의 클릭 수를 1 올린다.
const { getDb } = require('./_lib');

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).end();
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
};
