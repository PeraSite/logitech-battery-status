import { enumerate, exit, init } from "@/hid";

const LOGITECH_VENDOR_ID = 0x046d;

async function main() {
  const list = enumerate(LOGITECH_VENDOR_ID);
  console.log(list);
}

try {
  init();
  await main();
} finally {
  exit();
}
