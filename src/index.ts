import { close, exit, init, open } from "@/hid";
import { HIDPPDevice } from "@/hidpp";
import { LOGITECH_PRODUCT_ID, LOGITECH_VENDOR_ID } from "@/constants";

async function main() {
  const handle = open(LOGITECH_VENDOR_ID, LOGITECH_PRODUCT_ID);

  if (!handle || handle === 0) {
    console.log(JSON.stringify({
      success: false,
      error: "디바이스를 열 수 없습니다"
    }));
    return;
  }

  try {
    const device = new HIDPPDevice(handle);
    const battery = device.getBatteryStatus();

    if (battery) {
      console.log(JSON.stringify({
        success: true,
        battery: {
          percent: battery.percent,
          status: battery.status,
          charging: battery.charging
        }
      }));
    } else {
      console.log(JSON.stringify({
        success: false,
        error: "배터리 상태를 읽을 수 없습니다"
      }));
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
  console.log(JSON.stringify({
    success: false,
    error: e instanceof Error ? e.message : String(e)
  }));
} finally {
  exit();
}
