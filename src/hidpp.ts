import { write, readTimeout } from "@/hid";
import {
  DEVICE_INDEX,
  SW_ID,
  FEATURE_UNIFIED_BATTERY,
  FEATURE_BATTERY_STATUS,
  FEATURE_BATTERY_VOLTAGE,
  FEATURE_ADC_MEASUREMENT,
  BATTERY_STATUS_MAP,
  BatteryLevelApproximation,
  ChargeType,
  ChargeLevel,
} from "@/constants";
import type { BatteryStatus, FeatureInfo } from "@/types";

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
      [FEATURE_BATTERY_VOLTAGE]: "Battery Voltage",
      [FEATURE_ADC_MEASUREMENT]: "ADC Measurement",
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
   * 전압으로 배터리 퍼센트 추정
   */
  private estimateBatteryPercentage(voltageMillivolt: number): number {
    const voltageMap: [number, number][] = [
      [4186, 100],
      [4067, 90],
      [3989, 80],
      [3922, 70],
      [3859, 60],
      [3811, 50],
      [3778, 40],
      [3751, 30],
      [3717, 20],
      [3671, 10],
      [3646, 5],
      [3579, 2],
      [3500, 0],
    ];

    if (voltageMillivolt >= voltageMap[0][0]) return voltageMap[0][1];
    if (voltageMillivolt <= voltageMap[voltageMap.length - 1][0])
      return voltageMap[voltageMap.length - 1][1];

    // 선형 보간
    for (let i = 0; i < voltageMap.length - 1; i++) {
      const [vHigh, pHigh] = voltageMap[i];
      const [vLow, pLow] = voltageMap[i + 1];

      if (voltageMillivolt <= vHigh && voltageMillivolt >= vLow) {
        const percent =
          pLow + ((pHigh - pLow) * (voltageMillivolt - vLow)) / (vHigh - vLow);
        return Math.round(percent);
      }
    }

    return 0;
  }

  /**
   * 1. Battery Status (0x1000) - Feature Function 0x00
   */
  private readBatteryStatus(featureIndex: number): BatteryStatus | null {
    console.log("\n📊 Battery Status 읽기");
    const response = this.sendCommand(featureIndex, 0x00);

    if (!response) return null;

    const dischargeLevel = response[4] || null;
    const nextLevel = response[5] || null;
    const statusCode = response[6] || 0;

    const status = BATTERY_STATUS_MAP[statusCode] || "알 수 없음";
    const charging = statusCode === 1 || statusCode === 3;

    return {
      percent: dischargeLevel,
      nextLevel,
      status,
      charging,
      statusCode,
      feature: "Battery Status",
    };
  }

  /**
   * 2. Battery Voltage (0x1001) - Feature Function 0x00
   */
  private readBatteryVoltage(featureIndex: number): BatteryStatus | null {
    console.log("\n📊 Battery Voltage 읽기");
    const response = this.sendCommand(featureIndex, 0x00);

    if (!response) return null;

    // Big-endian으로 전압 읽기 (2바이트)
    const voltage = (response[4] << 8) | response[5];
    const flags = response[6];

    // 플래그 파싱
    const isRecharging = (flags & (1 << 7)) !== 0;
    const chargeStatus = flags & 0x03;
    const isFastCharging = (flags & (1 << 3)) !== 0;
    const isSlowCharging = (flags & (1 << 4)) !== 0;
    const isCritical = (flags & (1 << 5)) !== 0;

    let statusCode = 0; // 방전 중
    let chargeType = ChargeType.STANDARD;
    let chargeLevel = ChargeLevel.AVERAGE;

    if (isRecharging) {
      statusCode = 1; // 재충전 중
      if (chargeStatus === 3) {
        statusCode = 2; // 완충됨
        chargeLevel = ChargeLevel.FULL;
      }
    }

    if (isFastCharging) {
      chargeType = ChargeType.FAST;
    } else if (isSlowCharging) {
      chargeType = ChargeType.SLOW;
      statusCode = 3;
    }

    if (isCritical) {
      chargeLevel = ChargeLevel.CRITICAL;
    }

    const percent = this.estimateBatteryPercentage(voltage);
    const status = BATTERY_STATUS_MAP[statusCode] || "알 수 없음";

    return {
      percent,
      status,
      charging: isRecharging,
      statusCode,
      voltage,
      chargeType,
      chargeLevel,
      feature: "Battery Voltage",
    };
  }

  /**
   * 3. Unified Battery (0x1004) - Feature Function 0x10
   */
  private readUnifiedBattery(featureIndex: number): BatteryStatus | null {
    console.log("\n📊 Unified Battery 읽기");
    const response = this.sendCommand(featureIndex, 0x01); // Function 0x10 = 0x01

    if (!response) return null;

    const discharge = response[4];
    const level = response[5];
    const statusCode = response[6];

    // Level to approximate mapping
    let approxLevel: BatteryLevelApproximation;
    if (level === 8) approxLevel = BatteryLevelApproximation.FULL;
    else if (level === 4) approxLevel = BatteryLevelApproximation.GOOD;
    else if (level === 2) approxLevel = BatteryLevelApproximation.LOW;
    else if (level === 1) approxLevel = BatteryLevelApproximation.CRITICAL;
    else approxLevel = BatteryLevelApproximation.EMPTY;

    const percent = discharge > 0 ? discharge : approxLevel;
    const status = BATTERY_STATUS_MAP[statusCode] || "알 수 없음";
    const charging = statusCode === 1 || statusCode === 3;

    return {
      percent,
      status,
      charging,
      statusCode,
      feature: "Unified Battery",
    };
  }

  /**
   * 4. ADC Measurement (0x1F20) - Feature Function 0x00
   */
  private readADCMeasurement(featureIndex: number): BatteryStatus | null {
    console.log("\n📊 ADC Measurement 읽기");

    try {
      const response = this.sendCommand(featureIndex, 0x00);

      if (!response) return null;

      // Big-endian으로 ADC 전압 읽기
      const adcVoltage = (response[4] << 8) | response[5];
      const flags = response[6];

      const validData = (flags & 0x01) !== 0;
      if (!validData) {
        console.log("  ⚠️  유효하지 않은 ADC 데이터");
        return null;
      }

      const isRecharging = (flags & 0x02) !== 0;
      const percent = this.estimateBatteryPercentage(adcVoltage);

      const statusCode = isRecharging ? 1 : 0;
      const status = BATTERY_STATUS_MAP[statusCode] || "알 수 없음";

      return {
        percent,
        status,
        charging: isRecharging,
        statusCode,
        voltage: adcVoltage,
        feature: "ADC Measurement",
      };
    } catch (error) {
      console.log(
        "  ⚠️  ADC Measurement 읽기 실패 (헤드셋 비활성 상태일 수 있음)",
      );
      return null;
    }
  }

  /**
   * 배터리 상태 읽기 (4가지 방법 자동 시도)
   */
  getBatteryStatus(): BatteryStatus | null {
    console.log("\n🔋 배터리 상태 읽기");

    // 우선순위: Unified Battery > Battery Status > Battery Voltage > ADC Measurement
    const features = [
      {
        id: FEATURE_UNIFIED_BATTERY,
        reader: this.readUnifiedBattery.bind(this),
      },
      { id: FEATURE_BATTERY_STATUS, reader: this.readBatteryStatus.bind(this) },
      {
        id: FEATURE_BATTERY_VOLTAGE,
        reader: this.readBatteryVoltage.bind(this),
      },
      {
        id: FEATURE_ADC_MEASUREMENT,
        reader: this.readADCMeasurement.bind(this),
      },
    ];

    for (const { id, reader } of features) {
      const featureInfo = this.getFeatureIndex(id);

      if (featureInfo) {
        const result = reader(featureInfo.featureIndex);

        if (result) {
          this.printBatteryInfo(result);
          return result;
        }
      }
    }

    console.error("\n❌ 모든 배터리 기능을 사용할 수 없습니다");
    return null;
  }

  /**
   * 배터리 정보 출력
   */
  private printBatteryInfo(battery: BatteryStatus): void {
    console.log("\n✅ 배터리 정보:");
    console.log(`  - Feature: ${battery.feature}`);
    console.log(`  - 잔량: ${battery.percent}%`);

    if (battery.nextLevel !== undefined) {
      console.log(`  - 다음 레벨: ${battery.nextLevel}%`);
    }

    console.log(`  - 상태 코드: ${battery.statusCode}`);
    console.log(`  - 상태: ${battery.status}`);
    console.log(`  - 충전 중: ${battery.charging ? "예" : "아니오"}`);

    if (battery.voltage !== undefined) {
      console.log(`  - 전압: ${battery.voltage} mV`);
    }

    if (battery.chargeType !== undefined) {
      console.log(`  - 충전 타입: ${battery.chargeType}`);
    }

    if (battery.chargeLevel !== undefined) {
      console.log(`  - 충전 레벨: ${battery.chargeLevel}`);
    }
  }

  /**
   * 특정 Feature로 배터리 읽기 (디버깅용)
   */
  getBatteryStatusByFeature(featureId: number): BatteryStatus | null {
    const featureInfo = this.getFeatureIndex(featureId);

    if (!featureInfo) {
      console.error(`❌ Feature 0x${featureId.toString(16)} 없음`);
      return null;
    }

    let result: BatteryStatus | null = null;

    switch (featureId) {
      case FEATURE_BATTERY_STATUS:
        result = this.readBatteryStatus(featureInfo.featureIndex);
        break;
      case FEATURE_BATTERY_VOLTAGE:
        result = this.readBatteryVoltage(featureInfo.featureIndex);
        break;
      case FEATURE_UNIFIED_BATTERY:
        result = this.readUnifiedBattery(featureInfo.featureIndex);
        break;
      case FEATURE_ADC_MEASUREMENT:
        result = this.readADCMeasurement(featureInfo.featureIndex);
        break;
      default:
        console.error("❌ 지원하지 않는 Feature");
    }

    if (result) {
      this.printBatteryInfo(result);
    }

    return result;
  }
}
