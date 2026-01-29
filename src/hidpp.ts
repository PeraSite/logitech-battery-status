import { write, readTimeout } from "@/hid";
import {
  DEVICE_INDEX,
  SW_ID,
  FEATURE_UNIFIED_BATTERY,
  FEATURE_BATTERY_STATUS,
  BATTERY_STATUS_MAP,
} from "@/constants";

export interface BatteryStatus {
  percent: number;
  status: string;
  charging: boolean;
  statusCode: number;
}

export interface FeatureInfo {
  featureId: number;
  featureIndex: number;
  name: string;
}

/**
 * HID++ 프로토콜 디바이스 클래스
 */
export class HIDPPDevice {
  constructor(private deviceHandle: number) {}

  /**
   * HID++ 명령 전송 및 응답 수신
   */
  private sendCommand(
    featureIndex: number,
    functionId: number,
    params: number[] = [],
  ): Uint8Array | null {
    const buffer = new Uint8Array([
      0x10, // Report ID (HID++ 2.0 short message)
      DEVICE_INDEX,
      featureIndex,
      (functionId << 4) | SW_ID,
      ...params,
      ...new Array(Math.max(0, 3 - params.length)).fill(0),
    ]);

    console.log(
      `  📤 전송: ${Array.from(buffer)
        .map((b) => b.toString(16).padStart(2, "0"))
        .join(" ")}`,
    );

    write(this.deviceHandle, buffer);

    const response = readTimeout(this.deviceHandle, 7, 500);

    if (response && response[0] !== 0) {
      console.log(
        `  📥 응답: ${Array.from(response)
          .map((b) => b.toString(16).padStart(2, "0"))
          .join(" ")}`,
      );
      return response;
    }

    console.log("  ⚠️  응답 없음");
    return null;
  }

  /**
   * Feature ID로 Feature Index 찾기
   */
  getFeatureIndex(featureId: number): FeatureInfo | null {
    console.log(`\n🔍 Feature 찾기: 0x${featureId.toString(16).toUpperCase()}`);

    const hi = (featureId >> 8) & 0xff;
    const lo = featureId & 0xff;

    const response = this.sendCommand(0x00, 0x00, [hi, lo, 0x00]);

    if (!response) return null;

    const index = response[4];

    if (index === 0 || index === undefined) {
      console.log(`  ❌ Feature를 찾을 수 없음`);
      return null;
    }

    const featureNames: Record<number, string> = {
      [FEATURE_UNIFIED_BATTERY]: "Unified Battery",
      [FEATURE_BATTERY_STATUS]: "Battery Status",
    };

    const featureInfo: FeatureInfo = {
      featureId,
      featureIndex: index,
      name: featureNames[featureId] || "Unknown",
    };

    console.log(
      `  ✅ Feature Index: 0x${index.toString(16).toUpperCase()} (${featureInfo.name})`,
    );

    return featureInfo;
  }

  /**
   * 배터리 상태 읽기
   */
  getBatteryStatus(): BatteryStatus | null {
    console.log("\n🔋 배터리 상태 읽기");

    // Feature 0x1000 (Unified Battery) 시도
    let featureInfo = this.getFeatureIndex(FEATURE_UNIFIED_BATTERY);

    // 실패하면 Feature 0x1004 (Battery Status) 시도
    if (!featureInfo) {
      console.log("\n⚠️  Unified Battery 미지원, Battery Status 시도...");
      featureInfo = this.getFeatureIndex(FEATURE_BATTERY_STATUS);
    }

    if (!featureInfo) {
      console.error("\n❌ 배터리 기능을 찾을 수 없습니다");
      return null;
    }

    // 배터리 상태 읽기 (Function 0x00)
    console.log(`\n📊 배터리 데이터 요청 (Feature Index: 0x${featureInfo.featureIndex.toString(16).toUpperCase()})`);
    const response = this.sendCommand(featureInfo.featureIndex, 0x00);

    if (!response) {
      console.error("\n❌ 배터리 상태를 읽을 수 없습니다");
      return null;
    }

    const percent = response[4] ?? 0;
    const statusCode = response[6] ?? 0;

    const status = BATTERY_STATUS_MAP[statusCode] ?? "알 수 없음";
    const charging = statusCode > 0 && statusCode !== 3;

    const batteryStatus: BatteryStatus = {
      percent,
      status,
      charging,
      statusCode,
    };

    console.log("\n✅ 배터리 정보:");
    console.log(`  - 잔량: ${percent}%`);
    console.log(`  - 상태 코드: ${statusCode}`);
    console.log(`  - 상태: ${status}`);
    console.log(`  - 충전 중: ${charging ? "예" : "아니오"}`);

    return batteryStatus;
  }
}
