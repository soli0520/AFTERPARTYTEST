// 지역: zone이 같으면 "가까운 지역"
export const REGIONS = [
  { id: 'seoul', name: '서울', zone: 'capital' },
  { id: 'incheon', name: '인천', zone: 'capital' },
  { id: 'gg_south', name: '경기남부', zone: 'capital' },
  { id: 'gg_north', name: '경기북부', zone: 'capital' },
  { id: 'gangwon', name: '강원', zone: 'gangwon' },
  { id: 'chungbuk', name: '충북', zone: 'chungcheong' },
  { id: 'chungnam', name: '충남·대전·세종', zone: 'chungcheong' },
  { id: 'jeonbuk', name: '전북', zone: 'honam' },
  { id: 'jeonnam', name: '전남·광주', zone: 'honam' },
  { id: 'gyeongbuk', name: '경북·대구', zone: 'yeongnam' },
  { id: 'gyeongnam', name: '경남·부산·울산', zone: 'yeongnam' },
  { id: 'jeju', name: '제주', zone: 'jeju' },
  { id: 'abroad', name: '해외', zone: 'abroad' },
];

// 먼 지역끼리 만나면 나오는 "상대 지역 퀴즈" 문제은행 (자유롭게 수정)
export const REGION_QUIZ = {
  seoul: { food: '광장시장 빈대떡', place: '북촌 한옥마을' },
  incheon: { food: '차이나타운 짜장면', place: '월미도' },
  gg_south: { food: '수원 왕갈비', place: '수원 화성' },
  gg_north: { food: '의정부 부대찌개', place: '파주 임진각' },
  gangwon: { food: '춘천 닭갈비', place: '설악산' },
  chungbuk: { food: '올갱이국', place: '단양 도담삼봉' },
  chungnam: { food: '대전 튀김소보로', place: '공주 공산성' },
  jeonbuk: { food: '전주 비빔밥', place: '전주 한옥마을' },
  jeonnam: { food: '담양 떡갈비', place: '여수 밤바다' },
  gyeongbuk: { food: '대구 막창', place: '경주 불국사' },
  gyeongnam: { food: '부산 돼지국밥', place: '해운대' },
  jeju: { food: '흑돼지', place: '성산일출봉' },
};

// 같은 권역 / 해외 등 → 밸런스 게임
export const BALANCE = [
  { q: '여행 스타일', a: '계획 철저히', b: '발 닿는 대로' },
  { q: '쉬는 날 충전법', a: '집에서', b: '밖에서' },
  { q: '연락은', a: '전화', b: '카톡' },
  { q: '맛집 웨이팅', a: '1시간도 OK', b: '절대 안 함' },
  { q: '나는', a: '아침형', b: '저녁형' },
  { q: '계절', a: '여름', b: '겨울' },
  { q: '휴가지', a: '바다', b: '산' },
  { q: '중국집', a: '짜장', b: '짬뽕' },
  { q: '탕수육', a: '부먹', b: '찍먹' },
  { q: '영화는', a: '영화관', b: '집에서 OTT' },
  { q: '첫 만남엔', a: '밥', b: '술' },
  { q: '선물은', a: '실용적인 것', b: '감성적인 것' },
];

// 같은 지역끼리 → 동네 밸런스 + 추천 교환
export const LOCAL_BALANCE = [
  { q: '동네 약속', a: '집 근처', b: '핫플까지 원정' },
  { q: '동네 이동', a: '대중교통', b: '자차' },
  { q: '동네 주말', a: '산책', b: '카페' },
  { q: '이 지역에서 평생 살기', a: '가능', b: '불가능' },
];

export const AGE_BANDS = ['20대 중반', '20대 후반', '30대 초반', '30대 중반', '30대 후반', '40대 이상'];
export const RELATIONS = ['신랑 회사', '신부 회사', '신랑 학교', '신부 학교', '신랑 지인', '신부 지인', '가족·친척'];
export const TAGS = ['여행', '운동', '러닝', '등산', '골프', '캠핑', '맛집', '카페', '술', '요리', '게임', '영화·드라마', '음악·공연', '독서', '반려동물', '사진', '재테크', '패션'];
export const MBTIS = ['모름', 'ISTJ', 'ISFJ', 'INFJ', 'INTJ', 'ISTP', 'ISFP', 'INFP', 'INTP', 'ESTP', 'ESFP', 'ENFP', 'ENTP', 'ESTJ', 'ESFJ', 'ENFJ', 'ENTJ'];
export const HIDDEN_FOOD = ['한식', '중식', '일식', '양식', '고기', '분식', '해산물', '디저트'];
export const HIDDEN_WEEKEND = ['집콕', '운동', '카페·전시', '여행·나들이', '친구·술약속', '자기계발'];

export const MILESTONES = [
  { at: 5, label: '음료 1잔' },
  { at: 10, label: '경품 추첨권' },
];

export const regionName = (id) => REGIONS.find((r) => r.id === id)?.name || '';
