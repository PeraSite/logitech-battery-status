import { enumerate, init, exit, openPath, close } from "@/hid";
import { HIDPPDevice } from "@/hidpp";
import { LOGITECH_VENDOR_ID, HIDPP_USAGE_PAGE } from "@/constants";
import type { HIDInfo } from "@/types";

/**
 * HID++ 인터페이스를 가진 로지텍 디바이스 찾기
 */
function findHIDPPDevice(): HIDInfo | null {
  console.log("🔍 로지텍 디바이스 검색 중...\n");

  const devices = enumerate(LOGITECH_VENDOR_ID, 0);

  console.log(`📱 발견된 로지텍 디바이스: ${devices.length}개\n`);

  // 모든 디바이스 정보 출력
  devices.forEach((device, index) => {
    console.log(`[${index + 1}] ${device.product || "Unknown"}`);
    console.log(`    Path: ${device.path}`);
    console.log(
      `    VID: 0x${device.vendorId.toString(16).toUpperCase().padStart(4, "0")} ` +
        `PID: 0x${device.productId.toString(16).toUpperCase().padStart(4, "0")}`,
    );
    console.log(`    제조사: ${device.manufacturer || "Unknown"}`);
    console.log(`    시리얼: ${device.serial || "없음"}`);
    console.log(
      `    Usage Page: 0x${device.usagePage.toString(16).toUpperCase()} ` +
        `Usage: 0x${device.usage.toString(16).toUpperCase()}`,
    );
    console.log(`    Interface: ${device.interface}`);
    console.log();
  });

  // HID++ 인터페이스 찾기 (usage_page: 0xFF00)
  const hidppDevice = devices.find(
    (device) => device.usagePage === HIDPP_USAGE_PAGE,
  );

  if (!hidppDevice) {
    console.error("❌ HID++ 인터페이스를 찾을 수 없습니다");
    console.error(
      `   (Usage Page가 0x${HIDPP_USAGE_PAGE.toString(16).toUpperCase()}인 디바이스 필요)`,
    );
    return null;
  }

  console.log("✅ HID++ 인터페이스 발견!");
  console.log(`   Device: ${hidppDevice.product || "Unknown"}`);
  console.log(`   Path: ${hidppDevice.path}\n`);

  return hidppDevice;
}

async function main() {
  console.log("═".repeat(60));
  console.log("🔋 Logitech 배터리 상태 확인");
  console.log("═".repeat(60));
  console.log();

  // HID++ 인터페이스 찾기
  const device = findHIDPPDevice();

  if (!device) {
    return;
  }

  // 디바이스 열기
  console.log("🔓 디바이스 열기 시도...");
  const handle = openPath(device.path);

  if (!handle || handle === 0) {
    console.error("❌ 디바이스를 열 수 없습니다");
    return;
  }

  console.log("✅ 디바이스 열기 성공\n");

  try {
    const hidpp = new HIDPPDevice(handle);

    // 배터리 상태 읽기
    const battery = hidpp.getBatteryStatus();

    if (battery) {
      console.log("\n" + "═".repeat(60));
      console.log("📊 최종 결과");
      console.log("═".repeat(60));
      console.log(`🔋 배터리: ${battery.percent}%`);
      console.log(`📊 상태: ${battery.status}`);
      console.log(`🔌 충전: ${battery.charging ? "충전 중" : "충전 중 아님"}`);
      console.log("═".repeat(60));
    } else {
      console.error("\n❌ 배터리 상태를 읽을 수 없습니다");
    }
  } finally {
    close(handle);
    console.log("\n✅ 디바이스 닫기 완료");
  }
}

// 실행
try {
  init();
  await main();
} finally {
  exit();
}
