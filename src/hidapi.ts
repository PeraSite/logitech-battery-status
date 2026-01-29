import { dlopen, FFIType } from "bun:ffi";

const path =
  Bun.env.HIDAPI_PATH ?? `/opt/homebrew/opt/hidapi/lib/libhidapi.dylib`;

const { symbols: hidapi } = dlopen(path, {
  // 초기화/종료
  hid_init: {
    args: [],
    returns: FFIType.i32,
  },
  hid_exit: {
    args: [],
    returns: FFIType.i32,
  },

  // 디바이스 열거
  hid_enumerate: {
    args: [FFIType.u16, FFIType.u16], // vendor_id, product_id
    returns: FFIType.ptr,
  },
  hid_free_enumeration: {
    args: [FFIType.ptr],
    returns: FFIType.void,
  },

  // 디바이스 열기/닫기
  hid_open: {
    args: [FFIType.u16, FFIType.u16, FFIType.ptr], // vendor_id, product_id, serial_number
    returns: FFIType.ptr,
  },
  hid_open_path: {
    args: [FFIType.cstring],
    returns: FFIType.ptr,
  },
  hid_close: {
    args: [FFIType.ptr],
    returns: FFIType.void,
  },

  // 읽기/쓰기
  hid_read: {
    args: [FFIType.ptr, FFIType.ptr, FFIType.u64], // device, data, length
    returns: FFIType.i32,
  },
  hid_write: {
    args: [FFIType.ptr, FFIType.ptr, FFIType.u64], // device, data, length
    returns: FFIType.i32,
  },
  hid_read_timeout: {
    args: [FFIType.ptr, FFIType.ptr, FFIType.u64, FFIType.i32], // device, data, length, timeout_ms
    returns: FFIType.i32,
  },

  // Feature reports
  hid_send_feature_report: {
    args: [FFIType.ptr, FFIType.ptr, FFIType.u64], // device, data, length
    returns: FFIType.i32,
  },
  hid_get_feature_report: {
    args: [FFIType.ptr, FFIType.ptr, FFIType.u64], // device, data, length
    returns: FFIType.i32,
  },

  // Report descriptor
  hid_get_report_descriptor: {
    args: [FFIType.ptr, FFIType.ptr, FFIType.u64], // device, data, length
    returns: FFIType.i32,
  },
});

export { hidapi };
