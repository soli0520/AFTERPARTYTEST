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

// 1라운드: 첫인상 키워드 (2개 선택)
export const IMPRESSIONS = [
  '강아지상', '고양이상', '다정해 보임', '시크해 보임', '술 잘 마실 것 같음', '운동 좋아할 것 같음',
  '반전 매력 있을 듯', '말 잘 통할 것 같음', '패션 센스 있음', '웃음이 예쁨', '리더 스타일', '집순이·집돌이일 듯',
];

// 2라운드 이심전심: 내 답은 프로필에서 미리 (한 번만), 게임에서는 상대 답 맞히기만
// id는 저장된 답과 연결되니 바꾸지 마세요. 문구는 바꿔도 됨
export const TELEPATHY = [
  { id: 'chicken', q: '치킨 하면?', o: ['교촌', 'BBQ', 'BHC', '동네 치킨'] },
  { id: 'trip', q: '여행 가면 제일 먼저', o: ['맛집 검색', '숙소 체크인', '사진 찍기', '일단 걷기'] },
  { id: 'karaoke', q: '노래방 18번 장르', o: ['발라드', '댄스', '힙합', '트로트'] },
  { id: 'date', q: '연애할 때 데이트', o: ['맛집 탐방', '카페·전시', '액티비티', '집 데이트'] },
  { id: 'ramen', q: '라면 끓일 때', o: ['꼬들면', '푹 익힌 면', '계란 필수', '파 필수'] },
  { id: 'vacation', q: '휴가 1순위', o: ['동남아 휴양', '유럽 여행', '국내 캠핑', '집에서 쉬기'] },
  { id: 'snack', q: '최애 야식', o: ['치킨', '족발·보쌈', '떡볶이', '라면'] },
  { id: 'stress', q: '스트레스 풀 때', o: ['운동', '먹기', '자기', '친구 만나기'] },
];
// 같은 지역끼리는 동네편 1문항 섞기
export const LOCAL_TELEPATHY = [
  { id: 'town_pride', q: '우리 동네 자랑 1순위', o: ['맛집', '교통', '공원·산책로', '조용함'] },
  { id: 'town_meet', q: '동네 약속 장소', o: ['역 앞', '단골 술집', '카페', '집 앞 편의점'] },
];
export const ALL_TELEPATHY = [...TELEPATHY, ...LOCAL_TELEPATHY];

// 2라운드 나를 맞혀봐 (남녀 쌍): 나에 대한 가벼운 질문을 프로필에서 미리 답하고, 게임에선 상대 답 맞히기. 답은 tp_answers에 함께 저장
export const ABOUT_ME = [
  { id: 'me_youtube', q: '요즘 제일 많이 보는 유튜브', o: ['먹방·요리', '브이로그', '예능·웃긴 영상', '지식·경제'] },
  { id: 'me_netflix', q: '넷플릭스에서 고르는 장르', o: ['로맨스', '스릴러·범죄', '예능', '다큐'] },
  { id: 'me_into', q: '요즘 빠져 있는 것', o: ['운동', '맛집 탐방', '게임', '재테크'] },
  { id: 'me_photos', q: '사진첩에 제일 많은 사진', o: ['음식', '풍경', '셀카·친구', '캡처'] },
  { id: 'me_alarm', q: '아침 알람 개수', o: ['1개면 충분', '2~3개', '5개 이상', '알람 없이 기상'] },
  { id: 'me_kakao', q: '카톡 안 읽은 메시지', o: ['0개 유지', '1~10개', '100개 이상', '999+'] },
  { id: 'me_pack', q: '여행 짐 싸는 시점', o: ['일주일 전', '하루 전', '당일 아침', '캐리어 상시 대기'] },
  { id: 'me_friday', q: '금요일 밤의 나', o: ['약속 있음', '넷플릭스', '운동', '일찍 잠'] },
];

// 2라운드 데이트 코스 궁합 (둘 다 솔로 참여 + 서로 관심 조건 맞을 때): 게임에서 직접 4단계 선택
export const DATE_COURSE = [
  { step: '점심', o: ['브런치 카페', '국밥·한식', '파스타', '줄 서는 맛집'] },
  { step: '낮 활동', o: ['전시·팝업', '한강 피크닉', '방탈출·보드게임', '쇼핑'] },
  { step: '저녁', o: ['오마카세', '삼겹살', '와인바', '동네 포차'] },
  { step: '2차', o: ['루프탑 바', '노래방', '야경 드라이브', '편의점 맥주 산책'] },
];

// 2라운드 60초 공통점 찾기: 대화하며 찾은 공통점을 각자 입력
export const COMMON_SECONDS = 60;
export const COMMON_MAX = 6;
export const COMMON_GOAL = 3;

export const TOKENS_TOTAL = 3;   // 한 사람에게 몰아줘도 됨
export const MATCH_MIN_TOKENS = 1; // 서로 이 개수 이상 줘야 매칭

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

// 하객에게 나가는 링크·QR의 기준 주소. 미리보기 주소(…-git-main-….vercel.app)는 Vercel 로그인을 요구하므로 항상 정식 주소를 씀.
// 나중에 도메인을 사면 Vercel 환경변수 NEXT_PUBLIC_SITE_URL 에 넣고 Redeploy.
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://afterpartytest.vercel.app').replace(/\/$/, '');
