// 로지텍 벤더 ID
export const LOGITECH_VENDOR_ID = 0x046d;
export const LOGITECH_PRODUCT_ID = 0xc54d;

// HID++ 프로토콜 상수
export const DEVICE_INDEX = 0x01; // 유선 또는 첫 번째 무선 디바이스
export const SW_ID = 0x0a;

// HID++ Feature IDs
export const FEATURE_BATTERY_STATUS = 0x1000; // Battery Status
export const FEATURE_BATTERY_VOLTAGE = 0x1001; // Battery Voltage
export const FEATURE_UNIFIED_BATTERY = 0x1004; // Unified Battery
export const FEATURE_ADC_MEASUREMENT = 0x1f20; // ADC Measurement

// 배터리 상태 매핑
export const BATTERY_STATUS_MAP: Record<number, string> = {
  0: "방전 중",
  1: "재충전 중",
  2: "완충됨",
  3: "느린 충전",
  4: "잘못된 배터리",
  5: "열적 오류",
  6: "충전 오류",
  7: "충전 타임아웃",
};

// 배터리 레벨 근사치
export enum BatteryLevelApproximation {
  EMPTY = 0,
  CRITICAL = 1,
  LOW = 2,
  GOOD = 4,
  FULL = 8,
}

// 충전 타입
export enum ChargeType {
  STANDARD = "표준",
  FAST = "고속",
  SLOW = "저속",
}

// 충전 레벨
export enum ChargeLevel {
  CRITICAL = "위험",
  LOW = "낮음",
  GOOD = "양호",
  FULL = "완충",
  AVERAGE = "보통",
}
