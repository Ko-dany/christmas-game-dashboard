import {money} from './poker.js'
import {chip} from './poker-ui.js'
import {rows,esc} from './ui.js'
const hands=[
  ['로열 플러시','같은 무늬의 10부터 A까지','A♠ K♠ Q♠ J♠ 10♠'],
  ['스트레이트 플러시','같은 무늬로 연속된 5장','9♥ 8♥ 7♥ 6♥ 5♥'],
  ['포카드','같은 숫자 4장','8♠ 8♥ 8♦ 8♣ K♠'],
  ['풀하우스','트리플과 원 페어의 조합','Q♠ Q♥ Q♦ 5♣ 5♥'],
  ['플러시','같은 무늬 5장','A♦ J♦ 8♦ 5♦ 2♦'],
  ['스트레이트','무늬와 상관없이 연속된 5장','9♠ 8♥ 7♦ 6♣ 5♠'],
  ['트리플','같은 숫자 3장','7♠ 7♥ 7♦ K♣ 2♠'],
  ['투 페어','같은 숫자 두 쌍','J♠ J♥ 4♦ 4♣ A♠'],
  ['원 페어','같은 숫자 한 쌍','10♠ 10♥ K♦ 7♣ 2♠'],
  ['하이 카드','족보가 없으면 높은 카드부터 비교','A♠ J♥ 8♦ 5♣ 2♠']
]
export function pokerTV(page,c){
  if(page==='hands')return `<h2>포커 족보 · 강한 순서</h2><div class="hands">${rows(hands,([title,note,cards],i)=>
    `<div class="panel"><div>${i+1}. ${title}<small>${note}</small></div><div>${rows(cards.split(' '),card=>`<b class="playing ${/[♥♦]/.test(card)?'bad':''}">${card.slice(0,-1)}<br>${card.at(-1)}</b>`)}</div></div>`)}</div>`
  if(page==='holdem')return `<h2>텍사스 홀덤 게임 방법</h2><div class="panel holdem">
    내 카드 2장과 공용 카드 5장 중 가장 강한 5장으로 승부해요.<br>내 카드는 0장, 1장, 2장 모두 가능해요. 동점이면 판돈을 나눠요.
    <hr>블라인드 → 프리플랍 (개인 카드 2장) → 플랍 (공용 3장)<br>→ 턴 (1장) → 리버 (1장) → 쇼다운 (패 공개)
    <hr>프리플랍부터 리버까지 매 단계마다 베팅해요.<br>폴드: 포기 · 체크: 베팅 없이 넘기기 · 콜: 금액 맞추기<br>베팅: 먼저 걸기 · 레이즈: 금액 올리기
    <hr>딜러 버튼은 매 판 시계 방향으로 한 칸씩 이동해요.<br>딜러 왼쪽부터 스몰, 빅 블라인드 순서예요. 둘이 할 땐 딜러가 스몰!</div>`
  return `<h2>텍사스 홀덤 · CAD</h2><div>바이인 ${money(c.buy)} · 스몰 ${money(c.small)} · 빅 ${money(c.big)}</div>
    <div class="tilegrid">${rows(c.chips,x=>`<div class="panel">${chip(x)}${esc(x.name)}<b>${money(x.value)} × ${x.qty}개</b></div>`)}</div>
    <div class="panel holdem">강한 순서 · ${hands.map(h=>h[0]).join(' › ')}</div>`
}
