// 공용 코드: DB 연결, 기본값, 입력값 검사, 관리자 비밀번호 확인.
// 파일 이름이 _로 시작하므로 Vercel은 이 파일을 주소(API)로 열지 않는다.
const crypto = require('crypto');
const { MongoClient } = require('mongodb');

const DEFAULT_PAGE = {
  profile: {
    name: '부평다온재가복지센터',
    bio: '인천 부평 방문요양 · 매일 09:00–18:00',
    address: '인천 부평구 길주남로 155, 성진프라자 5층 502-1호',
  },
  links: [
    { id: 'tel', icon: '📞', title: '전화 상담 032-715-8242', url: 'tel:0327158242', on: true },
    { id: 'kakao', icon: '💬', title: '카카오톡으로 상담하기', url: 'https://pf.kakao.com/_xgsxmxnX/chat', on: true },
    { id: 'home', icon: '🏠', title: '센터 홈페이지', url: 'https://www.bpdaon.co.kr/', on: true },
    { id: 'insta', icon: '📷', title: '인스타그램 @bupyeongdaon', url: 'https://www.instagram.com/bupyeongdaon/', on: true },
    { id: 'blog', icon: '📝', title: '네이버 블로그', url: 'https://blog.naver.com/bupyeongdaon', on: true },
    { id: 'map', icon: '📍', title: '오시는 길 (네이버 지도)', url: 'https://map.naver.com/p/search/%EB%B6%80%ED%8F%89%EB%8B%A4%EC%98%A8%EC%9E%AC%EA%B0%80%EB%B3%B5%EC%A7%80%EC%84%BC%ED%84%B0', on: true },
  ],
};

// 서버리스 함수가 다시 불릴 때 연결을 재사용한다.
let clientPromise = null;
async function getDb() {
  // 붙여넣을 때 함께 들어가기 쉬운 공백, 줄바꿈, 따옴표, "MONGODB_URI=" 앞부분을 떼어 낸다.
  const uri = (process.env.MONGODB_URI || '')
    .replace(/\s+/g, '')
    .replace(/^MONGODB_URI=/i, '')
    .replace(/^["']+|["']+$/g, '');
  if (!uri) throw new Error('MONGODB_URI 환경 변수가 없습니다.');
  if (!/^mongodb(\+srv)?:\/\//.test(uri)) {
    // 값 자체는 로그에 남기지 않고 앞 몇 글자 모양만 알려 준다.
    const shape = uri.slice(0, 12).replace(/[A-Za-z0-9]/g, 'x');
    throw new Error(`MONGODB_URI가 mongodb+srv:// 로 시작하지 않습니다 (길이 ${uri.length}, 앞부분 모양 "${shape}")`);
  }
  if (!clientPromise) {
    clientPromise = new MongoClient(uri).connect().catch((err) => {
      clientPromise = null;
      throw err;
    });
  }
  const client = await clientPromise;
  return client.db('linknamu');
}

function str(value, max) {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

// http(s), 전화, 메일 주소만 허용한다. javascript: 같은 위험한 주소를 막는다.
function safeUrl(value) {
  const url = str(value, 2000);
  return /^(https?:\/\/|tel:|mailto:|sms:)/i.test(url) ? url : '';
}

// 관리 화면에서 보낸 값을 정리한다. 잘못된 링크는 빼고 최대 30개까지만 받는다.
function cleanPage(input) {
  const p = (input && input.profile) || {};
  const links = Array.isArray(input && input.links) ? input.links : [];
  const seen = new Set();
  return {
    profile: {
      name: str(p.name, 60) || DEFAULT_PAGE.profile.name,
      bio: str(p.bio, 200),
      address: str(p.address, 200),
    },
    links: links
      .map((l) => ({
        id: str(l && l.id, 40).replace(/[^a-zA-Z0-9_-]/g, ''),
        icon: str(l && l.icon, 8),
        title: str(l && l.title, 80),
        url: safeUrl(l && l.url),
        on: !(l && l.on === false),
      }))
      .filter((l) => l.id && l.title && l.url && !seen.has(l.id) && seen.add(l.id))
      .slice(0, 30),
  };
}

// 요청 머리글의 비밀번호가 ADMIN_PASSWORD와 같은지 확인한다.
function isAdmin(req) {
  const expected = process.env.ADMIN_PASSWORD;
  const given = req.headers['x-admin-password'];
  if (!expected || typeof given !== 'string') return false;
  const a = crypto.createHash('sha256').update(given).digest();
  const b = crypto.createHash('sha256').update(expected).digest();
  return crypto.timingSafeEqual(a, b);
}

module.exports = { DEFAULT_PAGE, getDb, cleanPage, isAdmin };
