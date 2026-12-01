// /api/visit  POST {"source": "instagram"}
// 링크 페이지가 열릴 때 어느 채널에서 왔는지 세어 둔다. 관리 화면에서 채널별 방문 수로 보인다.
const { getDb } = require('./_lib');

// 세는 채널 이름. 목록에 없는 값은 모두 "other"로 묶어 DB가 불어나지 않게 한다.
const SOURCES = new Set([
  'instagram', 'youtube', 'daangn', 'kakao', 'naver_place', 'naver_blog',
  'naver', 'facebook', 'google', 'direct', 'other',
]);

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).end();
  let body = req.body;
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch { body = {}; }
  }
  const raw = String((body && body.source) || '').toLowerCase().trim();
  const source = SOURCES.has(raw) ? raw : 'other';
  try {
    const db = await getDb();
    await db.collection('visits').updateOne(
      { _id: source },
      { $inc: { count: 1 }, $set: { lastAt: new Date() } },
      { upsert: true }
    );
    return res.status(204).end();
  } catch (err) {
    console.error(err);
    return res.status(500).end();
  }
};
