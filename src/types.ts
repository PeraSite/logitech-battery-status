import type { ChargeLevel, ChargeType } from "@/constants";

export interface HIDInfo {
  path: string;
  vendorId: number;
  productId: number;
  serial: string;
  release: number;
  manufacturer: string;
  product: string;
  usagePage: number;
  usage: number;
  interface: number;
}

export interface BatteryStatus {
  percent: number | null; // 배터리 잔량 (%)
  nextLevel?: number | null; // 다음 레벨 (BATTERY_STATUS에서만)
  status: string; // 상태 문자열
  charging: boolean; // 충전 중 여부
  statusCode: number; // 상태 코드
  voltage?: number | null; // 전압 (mV) - VOLTAGE/ADC에서만
  chargeType?: ChargeType; // 충전 타입 - VOLTAGE에서만
  chargeLevel?: ChargeLevel; // 충전 레벨 - VOLTAGE에서만
  feature: string; // 사용된 Feature 이름
}

export interface FeatureInfo {
  featureId: number;
  featureIndex: number;
  name: string;
}
