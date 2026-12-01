// /api/page
//   GET            누구나: 프로필과 켜진 링크
//   GET ?admin=1   관리자: 꺼진 링크와 클릭 수까지
//   PUT            관리자: 프로필·링크 저장
const { DEFAULT_PAGE, getDb, cleanPage, isAdmin } = require('./_lib');

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  try {
    const db = await getDb();
    const pages = db.collection('pages');

    if (req.method === 'GET') {
      const admin = req.query.admin === '1';
      if (admin && !isAdmin(req)) return res.status(401).json({ error: '비밀번호가 맞지 않습니다.' });

      const doc = (await pages.findOne({ _id: 'main' })) || DEFAULT_PAGE;
      const page = { profile: doc.profile, links: doc.links };
      if (!admin) {
        page.links = page.links.filter((l) => l.on);
        return res.status(200).json(page);
      }
      const clicks = await db.collection('clicks').find({}).toArray();
      page.clicks = Object.fromEntries(clicks.map((c) => [c._id, c.count]));
      const visits = await db.collection('visits').find({}).toArray();
      page.visits = Object.fromEntries(visits.map((v) => [v._id, v.count]));
      return res.status(200).json(page);
    }

    if (req.method === 'PUT') {
      if (!isAdmin(req)) return res.status(401).json({ error: '비밀번호가 맞지 않습니다.' });
      const page = cleanPage(req.body);
      await pages.updateOne(
        { _id: 'main' },
        { $set: { ...page, updatedAt: new Date() } },
        { upsert: true }
      );
      return res.status(200).json(page);
    }

    res.setHeader('Allow', 'GET, PUT');
    return res.status(405).json({ error: '지원하지 않는 요청입니다.' });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: '서버 오류가 났습니다. 잠시 뒤 다시 시도해 주세요.' });
  }
};
