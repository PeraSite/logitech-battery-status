import { hidapi } from "./hidapi";
import { type HIDInfo } from "./types";
import * as utils from "./utils";
import { CString, type Pointer, ptr, toArrayBuffer } from "bun:ffi";

const api = hidapi;

export const init = (): void => {
  api.hid_init();
};

export const exit = (): void => {
  api.hid_exit();
};

export const enumerate = (vendorId = 0, productId = 0): HIDInfo[] => {
  const devices: HIDInfo[] = [];
  const enumValue = api.hid_enumerate(vendorId, productId);

  // 포인터가 null인지 확인
  if (!enumValue || enumValue === 0) {
    if (enumValue) {
      api.hid_free_enumeration(enumValue);
    }
    return devices;
  }

  let devicePtr: number | null = enumValue;

  while (devicePtr && devicePtr !== 0) {
    // 현재 디바이스 구조체를 읽기 위해 ArrayBuffer로 변환
    const deviceBuffer = toArrayBuffer(devicePtr as Pointer, 0, 64);
    const view = new DataView(deviceBuffer);

    // hid_device_info 구조체 레이아웃 (64비트 시스템 기준):
    // - path: char* (8 bytes, offset 0)
    // - vendor_id: unsigned short (2 bytes, offset 8)
    // - product_id: unsigned short (2 bytes, offset 10)
    // - serial_number: wchar_t* (8 bytes, offset 12 + padding 4)
    // - release_number: unsigned short (2 bytes, offset 24)
    // - manufacturer_string: wchar_t* (8 bytes, offset 26 + padding 6)
    // - product_string: wchar_t* (8 bytes, offset 34 + padding 6)
    // - usage_page: unsigned short (2 bytes, offset 48)
    // - usage: unsigned short (2 bytes, offset 50)
    // - interface_number: int (4 bytes, offset 52)
    // - next: struct hid_device_info* (8 bytes, offset 56)

    // path 포인터 읽기
    const pathPtr = Number(view.getBigUint64(0, true));
    const path = String(new CString(pathPtr as Pointer));

    // vendor_id, product_id 읽기
    const vendorId = view.getUint16(8, true);
    const productId = view.getUint16(10, true);

    // serial_number 포인터 읽기 (offset 16)
    const serialPtr = Number(view.getBigUint64(16, true));
    const serial = serialPtr
      ? utils.decodeUTF16(toArrayBuffer(serialPtr as Pointer, 0, 512))
      : "";

    // release_number 읽기 (offset 24)
    const release = view.getUint16(24, true);

    // manufacturer_string 포인터 읽기 (offset 32)
    const manufacturerPtr = Number(view.getBigUint64(32, true));
    const manufacturer = manufacturerPtr
      ? utils.decodeUTF16(toArrayBuffer(manufacturerPtr as Pointer, 0, 512))
      : "";

    // product_string 포인터 읽기 (offset 40)
    const productPtr = Number(view.getBigUint64(40, true));
    const product = productPtr
      ? utils.decodeUTF16(toArrayBuffer(productPtr as Pointer, 0, 512))
      : "";

    // usage_page, usage 읽기 (offset 48, 50)
    const usagePage = view.getUint16(48, true);
    const usage = view.getUint16(50, true);

    // interface_number 읽기 (offset 52)
    const interfaceNum = view.getInt32(52, true);

    // 디바이스 정보 추가
    const hidInfo: HIDInfo = {
      path,
      vendorId,
      productId,
      serial,
      release,
      manufacturer,
      product,
      usagePage,
      usage,
      interface: interfaceNum,
    };
    devices.push(hidInfo);

    // next 포인터 읽기 (offset 56)
    const nextPtr = Number(view.getBigUint64(56, true));
    devicePtr = nextPtr !== 0 ? nextPtr : null;
  }

  api.hid_free_enumeration(enumValue);
  return devices;
};

export const open = (
  vendorId: number,
  productId: number,
  serialNumber: Uint8Array | null = null,
) => {
  // serialNumber를 wchar_t* 포인터로 변환
  const serialPtr = serialNumber ? ptr(serialNumber) : (0 as Pointer);

  return api.hid_open(vendorId, productId, serialPtr);
};

export const openPath = (path: string) => {
  const pathBuffer = new TextEncoder().encode(path + "\0");
  return api.hid_open_path(ptr(pathBuffer));
};

export const close = (device: number) => {
  api.hid_close(device as Pointer);
};

export const read = async (device: number, length: number) => {
  const data = new Uint8Array(length);
  const result = api.hid_read(device as Pointer, ptr(data), length);
  if (result < 0) {
    throw new Error("Failed to read from device");
  }
  return data;
};

export const readTimeout = (
  device: number,
  length: number,
  ms: number,
): Uint8Array | null => {
  const data = new Uint8Array(length);
  const result = api.hid_read_timeout(device as Pointer, ptr(data), length, ms);
  if (result < 0) {
    throw new Error("Failed to read from device");
  }
  return data;
};

export const write = (device: number, data: Uint8Array): number => {
  const result = api.hid_write(device as Pointer, ptr(data), data.length);
  if (result < 0) {
    throw new Error("Failed to write to device");
  }
  return result;
};

export const sendFeatureReport = (device: number, data: Uint8Array): number => {
  const result = api.hid_send_feature_report(
    device as Pointer,
    ptr(data),
    data.length,
  );
  return result;
};

export const getFeatureReport = (device: number, data: Uint8Array): number => {
  const result = api.hid_get_feature_report(
    device as Pointer,
    ptr(data),
    data.length,
  );
  if (result < 0) {
    throw new Error("Failed to get feature report from device");
  }
  return result;
};

export const getReportDescriptor = (
  device: number,
  data: Uint8Array,
): number => {
  const result = api.hid_get_report_descriptor(
    device as Pointer,
    ptr(data),
    data.length,
  );
  if (result < 0) {
    throw new Error("Failed to get report descriptor from device");
  }
  return result;
};
