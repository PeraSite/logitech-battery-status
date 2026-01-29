// UTF-8 디코딩 유틸리티
export const decodeUTF8 = (buffer: ArrayBuffer): string => {
  const decoder = new TextDecoder("utf-8");
  const view = new Uint8Array(buffer);

  // null 종료 문자 찾기
  let length = 0;
  while (length < view.length && view[length] !== 0) {
    length++;
  }

  return decoder.decode(view.slice(0, length));
};

// UTF-16 디코딩 유틸리티 (wchar_t* - UTF-16LE or UTF-32)
export const decodeUTF16 = (buffer: ArrayBuffer): string => {
  // macOS에서 wchar_t는 UTF-32 (4바이트)일 수 있습니다
  // 먼저 UTF-32로 시도
  const view32 = new Uint32Array(buffer);

  // null 종료 문자 찾기 (UTF-32)
  let length = 0;
  while (length < view32.length && view32[length] !== 0) {
    length++;
  }

  // UTF-32 배열을 문자열로 변환
  let result = "";
  for (let i = 0; i < length; i++) {
    result += String.fromCodePoint(view32[i]!);
  }

  return result;
};
