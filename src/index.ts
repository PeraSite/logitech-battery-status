import { close, exit, init, open } from "@/hid";
import { HIDPPDevice } from "@/hidpp";
import { LOGITECH_PRODUCT_ID, LOGITECH_VENDOR_ID } from "@/constants";

async function main() {
  const handle = open(LOGITECH_VENDOR_ID, LOGITECH_PRODUCT_ID);

  if (!handle || handle === 0) {
    console.error("❌ 디바이스를 열 수 없습니다");
    return;
  }

  console.log("✅ 디바이스 열기 성공\n");

  try {
    const device = new HIDPPDevice(handle);
    device.getBatteryStatus();
  } finally {
    close(handle);
    console.log("\n✅ 디바이스 닫기 완료");
  }
}

// 실행
try {
  init();
  await main();
} catch (e: unknown) {
  console.error(e);
} finally {
  exit();
}
