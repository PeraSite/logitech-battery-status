// 로지텍 벤더 ID
export const LOGITECH_VENDOR_ID = 0x046d;

// HID++ 프로토콜 상수
export const DEVICE_INDEX = 0xff; // 유선 또는 첫 번째 무선 디바이스
export const SW_ID = 0x0a;
export const HIDPP_USAGE_PAGE = 0xff00;
export const HIDPP_SHORT_USAGE = 0x0001;

// HID++ Feature IDs
export const FEATURE_ROOT = 0x0000;
export const FEATURE_UNIFIED_BATTERY = 0x1000;
export const FEATURE_BATTERY_STATUS = 0x1004;

// 배터리 상태 코드
export const BATTERY_STATUS_MAP: Record<number, string> = {
  0: "방전 중",
  1: "충전 중 (재충전)",
  2: "충전 중",
  3: "완충",
  4: "충전 중 (느림)",
};
