// UTF-8 디코딩 유틸리티
export const decodeUTF8 = (buffer: ArrayBuffer): string => {
  const decoder = new TextDecoder('utf-8');
  const view = new Uint8Array(buffer);

  // null 종료 문자 찾기
  let length = 0;
  while (length < view.length && view[length] !== 0) {
    length++;
  }

  return decoder.decode(view.slice(0, length));
};

// UTF-16 디코딩 유틸리티
export const decodeUTF16 = (buffer: ArrayBuffer): string => {
  const decoder = new TextDecoder('utf-16le');
  const view = new Uint16Array(buffer);

  // null 종료 문자 찾기
  let length = 0;
  while (length < view.length && view[length] !== 0) {
    length++;
  }

  const bytes = new Uint8Array(buffer, 0, length * 2);
  return decoder.decode(bytes);
};
