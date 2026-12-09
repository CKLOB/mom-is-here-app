import type { ChatMsg } from '@/entities/demo';

export type Persona = 'basic' | 'mom';

/** 데모 답변: 질문 키워드로 미리 정한 답을 고른다 */
export function reply(q: string, persona: Persona): Omit<ChatMsg, 'id' | 'from'> {
  const fam = persona === 'mom';
  if (/아파|아프|열 나|열나|어지러|숨|다쳤|피가|응급|가슴|약 먹|토해/.test(q))
    return {
      text: '몸이 안 좋을 땐 내가 판단하면 안 돼. 숨쉬기 힘들거나 가슴이 아프거나 의식이 흐리면 바로 119에 전화해. 그게 아니면 가까운 병원이나 약국에 먼저 물어보자.',
      sources: [{ type: 'common', label: '응급의료포털 · 보건복지부', checked: '26.11' }],
      safety: true,
    };
  if (/흰|누렇/.test(q))
    return {
      text: '과탄산소다 2스푼을 40~60℃ 물에 녹여서 30분 담갔다가 평소처럼 세탁하면 대부분 돌아와. 울이나 실크는 상하니까 라벨부터 확인해.',
      sources: [{ type: 'common', label: '한국소비자원 생활정보', checked: '26.10' }],
      actions: [
        { label: '단계별 가이드', to: '/knowhow/guide/g1' },
        { label: '장보기에 담기', to: '/shopping' },
      ],
    };
  if (/오늘|할 일/.test(q))
    return {
      text: '오늘은 두 개만 먼저 챙기자. 분리수거는 금요일 배출일이라 약속 가기 전에, 우산은 15시부터 비 오니까 꼭. 빨래는 마지막 세탁이 7일 전이라 돌릴 때가 된 것 같은데, 아직 괜찮으면 알려줘.',
      sources: [{ type: 'common', label: '캘린더 · 날씨 · 완료 기록' }],
      actions: [{ label: '오늘 할 일 보기', to: '/' }],
    };
  if (/이불/.test(q))
    return {
      text: '겨울 이불은 2~4주에 한 번이 적당해. 지난번 이불 빨래가 11월 10일쯤으로 짐작돼서 12월 10일로 잡아 뒀어. 날짜가 다르면 루틴에서 고쳐줘.',
      sources: [{ type: 'common', label: '생활 지식 베이스', checked: '26.11' }],
      actions: [{ label: '루틴에서 확인', to: '/?tab=routine' }],
    };
  if (/패딩/.test(q))
    return {
      text: fam
        ? '울 코스에 중성세제, 지퍼는 다 잠가. 말릴 때 테니스공 넣고 두드려 주면 숨이 살아나.'
        : '라벨에 물세탁 표시가 있으면 울 코스, 중성세제로 단독 세탁해. 지퍼를 잠그고, 건조할 때 두드려 주면 충전재가 살아나.',
      sources: fam
        ? [{ type: 'family', label: '엄마 답장 (11월 28일)' }]
        : [{ type: 'common', label: '한국소비자원 의류 관리', checked: '26.09' }],
    };
  if (/무생채/.test(q))
    return {
      text: '무를 채 썰어 소금에 10분쯤 절인 뒤 물기를 꽉 짜고 양념하면 물이 덜 생겨. 엄마가 승인한 무생채 방법은 아직 없어서 공통 방법으로 알려줬어.',
      sources: [{ type: 'common', label: '식품의약품안전처 레시피', checked: '26.08' }],
      askParent: true,
    };
  return {
    text: fam
      ? '그건 엄마가 알려준 내용에 없어서 공통 지식으로 먼저 답할게. 정확한 건 엄마한테 직접 물어보자.'
      : '공통 생활 지식에서 찾아볼게. 더 정확한 방법이 필요하면 가족에게 직접 물어볼 수도 있어.',
    sources: [{ type: 'common', label: '생활 지식 베이스', checked: '26.11' }],
    askParent: true,
  };
}
