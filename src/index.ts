import { close, exit, init, open } from "@/hid";
import { HIDPPDevice } from "@/hidpp";
import { LOGITECH_PRODUCT_ID, LOGITECH_VENDOR_ID } from "@/constants";

async function main() {
  const handle = open(LOGITECH_VENDOR_ID, LOGITECH_PRODUCT_ID);

  if (!handle || handle === 0) {
    console.error("❌ 디바이스를 열 수 없습니다");
    return;
  }

  try {
    const device = new HIDPPDevice(handle);
    const battery = device.getBatteryStatus();

    if (battery) {
      console.log(`🔋 배터리: ${battery.percent}%`);
      console.log(`📊 상태: ${battery.status}`);
      console.log(`🔌 충전: ${battery.charging ? "충전 중" : "충전 안 함"}`);
    } else {
      console.error("❌ 배터리 상태를 읽을 수 없습니다");
    }
  } finally {
    close(handle);
  }
}

// 실행
try {
  init();
  await main();
} catch (e: unknown) {
  console.error(e instanceof Error ? e.message : String(e));
} finally {
  exit();
}
