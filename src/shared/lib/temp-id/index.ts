let seq = 0;

/** 서버 응답 전 목록에 먼저 넣는 항목의 id. 서버 id(양수)와 겹치지 않게 음수로 만든다 */
export const tempId = () => --seq;

/** 아직 서버에 없는 항목인지. 이 id로 수정·삭제 요청을 보내면 실패하니 응답이 올 때까지 막는다 */
export const isTempId = (id: number) => id < 0;
