export const modes={full:'Full ranking',top:'Top placements',achievement:'Individual achievement',
  win:'Team victory',teams:'Team ranking',manual:'Manual points'}
export const isTeam=g=>['win','teams'].includes(g.mode)||(g.mode==='manual'&&g.team)
export const ranking=g=>['full','top','teams'].includes(g.mode)
export const recommend=g=>Math.max(1,Math.round(g.target/g.rounds))
export const suggestions=(mode,n)=>({
  full:[n,Math.max(0,n-1),Math.max(0,n-2)],top:[n,Math.round(n/2),Math.round(n/4)],
  achievement:[n,0],win:[n,0,0],teams:[n,Math.round(n/2),0],manual:[n]
})[mode]
export function explanation(g){
  const [a,b,c]=g.values
  if(g.mode==='manual')return '진행자가 결과에 따라 점수를 정해요.'
  if(g.mode==='win')return `한 명당 승리 ${a}점 · 패배 ${b}점 · 무승부 ${c}점`
  if(g.mode==='achievement')return `성공하면 ${a}점, 실패하면 ${b}점!`
  return (g.mode==='teams'?'팀원 한 명당 ':'')+g.values.map((n,i)=>`${i+1}위 ${n}점`).join(' · ')+' · 나머지 0점'
}
export function starters(){
  return [
    ['Netflix Pictionary','그림 맞히기','win',3,[4,0,0],'#D7263D','Guess the drawing.','그림을 보고 정답을 맞혀 보세요!'],
    ['Netflix Boggle','보글','top',3,[4,2,1],'#3A7BFF','Rank by the game score.','단어를 최대한 많이 찾아보세요! 게임 점수가 높을수록 순위가 올라가요.'],
    ['Who Am I?','나는 누구일까요?','achievement',3,[4,0],'#8E44AD','Ask yes/no questions to guess your identity.','예 또는 아니요로 답할 수 있는 질문을 해서 이마에 붙은 이름을 맞혀 보세요!'],
    ['Codenames','코드네임','win',2,[6,0,0],'#F28C28','Find your team’s words from the clues.','팀장의 힌트를 듣고 우리 팀의 단어를 찾아보세요!'],
    ['Jenga','젠가','achievement',3,[4,0],'#1FA99A','Score if you did not topple the tower.','블록을 하나씩 빼서 탑 위에 올려보세요. 탑을 무너뜨리지 않으면 성공!']
  ].map(([name,ko,mode,rounds,values,color,en,rules])=>({id:crypto.randomUUID(),name,ko,mode,rounds,values,color,en,rules,target:12,notes:'',team:mode==='win'}))
}
export function participation(current){
  const out=[],players=[],teams=current.game&&isTeam(current.game)?structuredClone(current.teams):[]
  for(const t of teams)t.members=[]
  for(const [k,v] of Object.entries(current.assign)){
    if(v==='out'){out.push(k);continue}
    players.push(k)
    if(teams.length)teams[Number(v)].members.push(k)
  }
  return {players,out,teams}
}
