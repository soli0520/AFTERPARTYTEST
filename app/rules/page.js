import Link from 'next/link';
import { Nav } from '../ui';
import { TOKENS_TOTAL, MILESTONES } from '@/lib/data';
import './rules.css';

export const metadata = { title: '룰북 · After Party' };
export const dynamic = 'force-dynamic';

const kst = (iso, opt) => (iso ? new Date(iso).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul', ...opt }) : null);

const ROUND2 = [
  ['둘 다 프로필에 거짓말 문장을 썼다', '거짓말 탐지기', '상대의 문장 3개 중 거짓 1개를 찾아내기'],
  ['둘 다 솔로 참여 중인 남녀', '데이트 코스 궁합', '점심·활동·저녁·2차를 골라 궁합 % 확인'],
  ['남녀가 만났다', '나를 맞혀봐', '최애 유튜브 분야, 알람 개수, 안 읽은 카톡… 상대 취향 맞히기'],
  ['공개된 공통점이 0개다', '반응속도 대결', '초록불에 터치! 3번 중 최고 기록으로 승부'],
  ['먼 지역에서 왔다 (예: 서울 ↔ 부산)', '상대 지역 퀴즈', '상대 동네의 대표 먹거리·명소 맞히기'],
  ['그 밖의 경우 (무작위)', '이심전심 / 60초 공통점 찾기', '상대 답 맞히기 · 60초 동안 대화로 공통점 찾기'],
];
const SCORE = [
  ['게임 완료', '+1', '둘 다 받아요'],
  ['공개 공통점 0개인 사람과 완료', '+2', '낯선 사람일수록 이득'],
  ['다른 테이블 사람과 완료', '+1', '자리를 옮겨 다니세요'],
  ['숨은 취향 탐정 정답', '+1', '하나 맞힐 때마다, 나만'],
];
const FAQ = [
  ['QR이 안 찍혀요', 'QR 찍기 화면에서 "사진으로 찍기"를 쓰거나, 상대 이름표의 닉네임을 입력하세요.'],
  ['로그인이 풀렸어요', '첫 화면에서 닉네임 + 처음 정한 PIN 4자리로 들어오면 돼요.'],
  ['PIN을 잊었어요', '진행자에게 말해주세요. 확인해 드려요.'],
  ['"잠겼어요"라고 떠요', '10번 틀리면 3분간 잠겨요. 잠시 후 다시 해주세요.'],
  ['커플도 해도 돼요?', '물론이죠! 게임과 점수는 모두 참여, 호감 토큰만 솔로 참여자 전용이에요.'],
  ['상대 화면에 게임이 안 떠요', '상대가 사이트를 켜두면 3초 안에 떠요. 안 뜨면 상대의 "내 프로필 → 나를 기다리는 게임"에서 들어오거나, 상대가 내 QR을 찍으면 돼요.'],
];

export default function Rules() {
  const likeAt = kst(process.env.LIKE_OPEN_AT, { hour: 'numeric', minute: '2-digit' });
  const resultAt = kst(process.env.RESULT_OPEN_AT, { month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' });

  return (
    <div className="rb">
      <header className="rb-cover">
        <div className="rb-box">
          <p className="rb-kicker">파티 게임 · 룰북</p>
          <h1>After Party</h1>
          <p className="rb-tag">처음 보는 사람과 친해지는 가장 쉬운 방법</p>
          <dl className="rb-meta">
            <div><dt>인원</dt><dd>20~30명</dd></div>
            <div><dt>시간</dt><dd>약 90분</dd></div>
            <div><dt>준비물</dt><dd>휴대폰</dd></div>
          </dl>
        </div>
      </header>

      <main className="rb-body">
        <section>
          <h2><span>01</span>게임 목표</h2>
          <p className="rb-lead">최대한 <b>많은 사람과 미니게임을 끝내서</b> 점수를 모으세요. 솔로라면 마음에 든 사람에게 몰래 <b>호감 토큰</b>을 건네세요.</p>
        </section>

        <section>
          <h2><span>02</span>구성품</h2>
          <ul className="rb-parts">
            <li><b>이름표</b><span>닉네임 + 내 QR</span></li>
            <li><b>내 휴대폰</b><span>초대 링크로 접속</span></li>
            <li><b>호감 토큰 {TOKENS_TOTAL}개</b><span>솔로 참여자 전용 · 디지털</span></li>
            <li><b>랭킹 보드</b><span>현장 TV · 실시간</span></li>
          </ul>
        </section>

        <section>
          <h2><span>03</span>게임 준비</h2>
          <ol className="rb-steps">
            <li><b>초대 링크 열기</b>카톡으로 받은 링크를 누르면 바로 프로필 화면이 떠요.</li>
            <li><b>프로필 만들기</b>사진은 없어요. 얼굴은 현장에서! 관심사, MBTI, 한마디를 적어요.</li>
            <li><b>이심전심 · 나를 맞혀봐 미리 답하기</b>치킨, 노래방, 알람 개수, 최애 유튜브… 탭으로 골라둬요. 게임에서 상대가 이 답을 맞혀요.</li>
            <li><b>숨은 질문 답하기</b>좋아하는 음식, 주말 루틴. 아무에게도 공개되지 않고 탐정 게임에만 쓰여요.</li>
            <li><b>PIN 정하기</b>처음 저장할 때 숫자 4자리를 정해요. 로그인이 풀리면 닉네임 + PIN.</li>
            <li><b>(선택) 거짓말 문장 3개</b>나에 대한 문장 중 하나만 거짓으로. 둘 다 쓰면 거짓말 탐지기가 열려요.</li>
          </ol>
        </section>

        <section>
          <h2><span>04</span>한 판의 진행</h2>
          <ol className="rb-flow">
            <li><i>1</i><div><b>말 걸기</b>아무에게나 "게임 한 판 하실래요?"</div></li>
            <li><i>2</i><div><b>QR 찍기</b><em>한 명만</em> 상대 이름표를 찍으면 상대 화면에도 게임이 자동으로 떠요. 안 되면 닉네임 검색.</div></li>
            <li><i>3</i><div><b>공통점 확인</b>나와 겹치는 항목이 노란색으로 표시돼요. 대화 소재로!</div></li>
            <li><i>4</i><div><b>1라운드 · 첫인상 게임</b>상대의 첫인상 키워드 2개 고르고 MBTI 찍기.</div></li>
            <li><i>5</i><div><b>2라운드 · 상황별 게임</b>두 사람의 조합에 따라 자동으로 정해져요. ↓</div></li>
            <li><i>6</i><div><b>결과 공개</b>둘 다 끝내면 "상대가 본 나의 첫인상"과 승부 결과가 열려요.</div></li>
            <li><i>+</i><div><b>보너스 · 숨은 취향 탐정</b>대화로 상대의 비공개 답을 캐내서 3번 안에 맞히기.</div></li>
          </ol>

          <div className="rb-table">
            <div className="rb-th"><span>이럴 때</span><span>2라운드 게임</span></div>
            {ROUND2.map(([when, name, how]) => (
              <div className="rb-tr" key={name}>
                <span className="rb-when">{when}</span>
                <span><b>{name}</b><small>{how}</small></span>
              </div>
            ))}
            <p className="rb-note">위에서부터 먼저 맞는 조건 하나가 적용돼요.</p>
          </div>
        </section>

        <section>
          <h2><span>05</span>점수</h2>
          <div className="rb-score">
            {SCORE.map(([what, pt, note]) => (
              <div key={what}><b className="rb-pt">{pt}</b><span>{what}<small>{note}</small></span></div>
            ))}
          </div>
          <p className="rb-tip">팁: 이미 친한 사람보다 <b>처음 보는 사람</b>, <b>다른 테이블</b>로 갈수록 점수가 빨리 올라요.</p>
        </section>

        <section>
          <h2><span>06</span>보상</h2>
          <ul className="rb-rewards">
            {MILESTONES.map((m) => <li key={m.at}><span className="rb-what"><b>{m.at}명</b>과 게임 완료</span><span>{m.label}</span></li>)}
            <li><span className="rb-what"><b>TOP 3</b> 랭킹 상위</span><span>신랑신부가 직접 시상</span></li>
          </ul>
        </section>

        <section className="rb-token">
          <h2><span>07</span>호감 토큰 <small>솔로 참여자 전용</small></h2>
          <ul>
            <li>토큰은 <b>{TOKENS_TOTAL}개</b>. 함께 게임한 사람에게만 줄 수 있어요.</li>
            <li>한 사람에게 <b>몰아줘도</b>, 여러 명에게 <b>나눠줘도</b> 돼요.</li>
            <li><b>서로 토큰을 주고받은 경우에만</b> 연락처가 공개돼요{resultAt ? ` (${resultAt})` : ''}.</li>
            <li>누가 누구에게 줬는지는 <b>아무도 몰라요.</b> 한쪽만 줬다면 영원히 비밀.</li>
            <li>{likeAt ? `${likeAt}부터` : '진행자가 열면'} 줄 수 있고, 마감 전까지 언제든 바꿀 수 있어요.</li>
          </ul>
          <p className="rb-note">참여하려면 프로필에서 "솔로예요, 참여할게요"를 체크하고 연락처를 적어주세요.</p>
        </section>

        <section>
          <h2><span>08</span>매너 룰</h2>
          <ul className="rb-manners">
            <li>QR만 찍고 도망가기 금지. 점수는 <b>둘 다</b> 끝내야 들어와요.</li>
            <li>거짓말 탐지기는 대화로 캐묻는 게 반칙이 아니에요. 오히려 권장!</li>
            <li>다른 사람의 토큰이나 답을 캐묻지 않기.</li>
            <li>불편한 질문엔 "패스!"라고 말해도 괜찮아요.</li>
          </ul>
        </section>

        <section>
          <h2><span>09</span>자주 묻는 질문</h2>
          <dl className="rb-faq">
            {FAQ.map(([q, a]) => <div key={q}><dt>{q}</dt><dd>{a}</dd></div>)}
          </dl>
        </section>

        <div className="rb-cta">
          <Link className="btn" href="/me">내 프로필로</Link>
          <Link className="btn ghost" href="/scan">QR 찍으러 가기</Link>
        </div>
      </main>
      <div className="rb-nav"><Nav /></div>
    </div>
  );
}
